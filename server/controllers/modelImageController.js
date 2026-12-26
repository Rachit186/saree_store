import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { generateImage, geminiErrorResponse, firstImagePart } from '../services/gemini.js';
import { buildModelPhotoPrompt } from '../prompts/geminiPrompts.js';
import { publicDir, saveImage, removeLocalImage, sniffImage } from '../services/imageStore.js';

export const uploadModel = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const SUPPORTED = ['image/png', 'image/jpeg', 'image/webp'];

const findProduct = (req) => (mongoose.isValidObjectId(req.params.id) ? Product.findById(req.params.id) : null);

/** Load the saree photo as { mimeType, data(base64) } from Cloudinary (https) or this server's /assets folder. */
async function loadProductImage(url) {
  if (url.startsWith('/assets/')) {
    const file = path.join(publicDir, url.replace('/assets/', ''));
    if (!file.startsWith(publicDir)) throw new Error('Bad image path.'); // block ../ path tricks
    const buf = await fs.readFile(file);
    const kind = sniffImage(buf);
    if (!kind) throw new Error('The saree photo is not a PNG, JPG or WebP image.');
    return { mimeType: kind.mime, data: buf.toString('base64') };
  }
  if (new URL(url).protocol !== 'https:') throw new Error('Only https images can be used.');
  const resp = await fetch(url, { headers: { accept: SUPPORTED.join(',') } }); // ask for a format Gemini understands
  if (!resp.ok) throw new Error('Could not download the saree photo.');
  const buf = Buffer.from(await resp.arrayBuffer());
  if (buf.length > 10 * 1024 * 1024) throw new Error('The saree photo is too large.');
  const kind = sniffImage(buf);
  if (!kind) throw new Error('The saree photo must be a PNG, JPG or WebP image.');
  return { mimeType: kind.mime, data: buf.toString('base64') };
}

// GET /api/admin/products/:id/model-prompt : the same prompt as text, to paste into the free Gemini app together with the saree photo
export async function getModelPrompt(req, res) {
  const product = await findProduct(req);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ prompt: buildModelPhotoPrompt(product) });
}

/**
 * POST /api/admin/products/:id/model-image/generate
 * Sends the saree photo + the prompt to Gemini and returns the picture as a PREVIEW only. Nothing is saved or shown to shoppers
 * until the admin approves it (see saveModelPhoto): an AI can get a border or shade wrong, and customers must see the real saree.
 */
export async function generateModelPhoto(req, res) {
  const product = await findProduct(req);
  if (!product) return res.status(404).json({ message: 'Product not found.' });

  let saree;
  try { saree = await loadProductImage(product.imageUrl); }
  catch (e) { return res.status(422).json({ message: e.message }); }

  try {
    const result = await generateImage([{ text: buildModelPhotoPrompt(product) }, { inlineData: saree }]);
    const img = firstImagePart(result);
    if (!img) return res.status(422).json({ message: 'Gemini did not return a picture this time (it may have declined the image). Try again, or use the free manual method.', manualFallback: true });
    res.json({ image: `data:${img.mimeType};base64,${img.data}` });
  } catch (err) {
    const { code, message } = geminiErrorResponse(err);
    // Any Gemini failure: point the admin to the free manual route
    res.status(code).json({ message: `${message} You can still add a model photo using the free method below.`, manualFallback: true });
  }
}

/**
 * POST /api/admin/products/:id/model-image   (multipart: "image" file, optional "ai" = "true"/"false")
 * Saves the APPROVED picture (generated here, or made by the admin in the free Gemini app, or a real photo shoot).
 * `ai` decides whether shoppers see the label "AI-generated model photo".
 */
export async function saveModelPhoto(req, res) {
  const product = await findProduct(req);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  if (!req.file) return res.status(400).json({ message: 'Choose an image first.' });
  const kind = sniffImage(req.file.buffer);
  if (!kind) return res.status(400).json({ message: 'The file must be a PNG, JPG or WebP image.' });

  const old = product.modelImageUrl;
  product.modelImageUrl = await saveImage(req.file.buffer, { folder: 'models', name: `${product._id}-${Date.now()}`, ext: kind.ext });
  product.modelImageAI = req.body.ai !== 'false'; // default to labelling it AI-generated: the safe choice
  await product.save();
  await removeLocalImage(old);
  res.json(product);
}

// DELETE /api/admin/products/:id/model-image
export async function deleteModelPhoto(req, res) {
  const product = await findProduct(req);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  const old = product.modelImageUrl;
  product.modelImageUrl = undefined;
  await product.save();
  await removeLocalImage(old);
  res.json(product);
}
