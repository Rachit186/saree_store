import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import Product from '../models/Product.js';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Ask Cloudinary to serve a smaller, modern format (f_auto) at sensible quality (q_auto). Saves bandwidth on the free plan.
const optimise = (url) => url.replace('/upload/', '/upload/f_auto,q_auto/');

// Memory storage + 5 MB cap + image-only filter (photos are streamed to Cloudinary, never saved on the server's disk).
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = file.mimetype.startsWith('image/');
    cb(ok ? null : new Error('Images only'), ok);
  },
});

// GET /api/products?material=Silk,Cotton&minPrice=1000&maxPrice=5000&inStock=true
export async function listProducts(req, res) {
  const { material, minPrice, maxPrice, inStock, page = 1, q, occasion, sort } = req.query;
  const filter = {};
  // Free-text search over name / description / material (regex is fine at boutique scale;
  // switch to a MongoDB Atlas Search index if the catalogue grows to tens of thousands).
  if (q) {
    const rx = new RegExp(String(q).slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { material: rx }, { occasion: rx }];
  }
  if (material) filter.material = { $in: String(material).split(',') };
  if (minPrice || maxPrice) filter.price = { ...(minPrice && { $gte: +minPrice }), ...(maxPrice && { $lte: +maxPrice }) };
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (occasion) filter.occasion = new RegExp(`^${String(occasion).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const SORTS = { newest: { createdAt: -1 }, popular: { soldCount: -1 }, price_asc: { price: 1 }, price_desc: { price: -1 } };
  const limit = Math.min(+req.query.limit || 12, 100);
  const products = await Product.find(filter).sort(SORTS[sort] || SORTS.newest).skip((+page - 1) * limit).limit(limit);
  res.json(products);
}

export async function getProduct(req, res) {
  const product = await Product.findById(req.params.id).populate('supplier', 'name');
  if (!product) return res.status(404).json({ message: 'Not found' });
  res.json(product);
}

/** EXTRA FEATURE 1 - upselling: same material OR close price band, in stock, best sellers first. */
export async function relatedProducts(req, res) {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Not found' });
  const related = await Product.find({
    _id: { $ne: p._id }, stock: { $gt: 0 },
    $or: [{ material: p.material }, { price: { $gte: p.price * 0.7, $lte: p.price * 1.3 } }],
  }).sort({ soldCount: -1 }).limit(4);
  res.json(related);
}

// POST /api/admin/products (multipart: "image" + text fields; colors sent as a JSON string)
export async function createProduct(req, res) {
  try {
    if (!req.file) return res.status(400).json({ message: 'Product image required.' });
    // Stream the in-memory buffer to Cloudinary.
    const imageUrl = await new Promise((resolve, reject) =>
      cloudinary.uploader.upload_stream({ folder: 'sarees' }, (e, r) => (e ? reject(e) : resolve(optimise(r.secure_url)))).end(req.file.buffer));
    const { name, description, price, material, occasion, stock, barcode, supplier, colors, saleEndsAt } = req.body;
    const product = await Product.create({
      name, description, price, material, occasion, stock, barcode, supplier, saleEndsAt, imageUrl,
      colors: colors ? JSON.parse(colors) : [],
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

// PUT /api/admin/products/:id  (JSON for quick stock edits, or multipart when replacing the photo)
export async function updateProduct(req, res) {
  try {
    const allowed = ['name', 'description', 'price', 'material', 'occasion', 'stock', 'barcode', 'supplier', 'saleEndsAt'];
    const update = {};
    for (const k of allowed) if (req.body[k] !== undefined) update[k] = req.body[k] === '' ? undefined : req.body[k];
    if (req.body.colors) update.colors = typeof req.body.colors === 'string' ? JSON.parse(req.body.colors) : req.body.colors;
    if (req.file) {
      update.imageUrl = await new Promise((resolve, reject) =>
        cloudinary.uploader.upload_stream({ folder: 'sarees' }, (e, r) => (e ? reject(e) : resolve(optimise(r.secure_url)))).end(req.file.buffer));
    }
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

// DELETE /api/admin/products/:id
export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: 'Not found' });
  res.json({ deleted: true });
}
