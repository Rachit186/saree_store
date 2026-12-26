import { SchemaType } from '@google/generative-ai';
import Product from '../models/Product.js';
import { STORE } from '../config/store.js';
import { generateText, geminiErrorResponse } from '../services/gemini.js';
import { getVocabulary } from '../services/catalog.js';
import { buildChatSystemPrompt, buildChatUserTurn } from '../prompts/geminiPrompts.js';
import { sanitizeIntent, toMongoFilter, SORTS, activeKeys, publicFilters } from '../services/chatFilters.js';

/** Structured output: Gemini must return exactly this JSON shape. */
const RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    intent: { type: SchemaType.STRING, format: 'enum', enum: ['search', 'refine', 'advice', 'faq', 'greeting', 'other'] },
    material: { type: SchemaType.STRING },
    color: { type: SchemaType.STRING },
    occasion: { type: SchemaType.STRING },
    minPrice: { type: SchemaType.NUMBER },
    maxPrice: { type: SchemaType.NUMBER },
    sortBy: { type: SchemaType.STRING, format: 'enum', enum: ['relevance', 'price_asc', 'price_desc', 'popular'] },
    reply: { type: SchemaType.STRING },
    followUps: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
  },
  required: ['intent', 'reply'],
};

const DEFAULT_CHIPS = ['Red silk wedding saree', 'Light cotton for office', 'Where is your shop?'];

/**
 * POST /api/chat   body: { message, filters? }   (public)
 * 1. Gemini turns the message into {intent, filters, reply, followUps} using the catalogue vocabulary + store facts.
 * 2. We sanitise it (never trust model output) and, for search/refine/advice intents, query MongoDB.
 * 3. Zero results -> relax filters step by step so the shopper still sees near matches.
 */
export async function chat(req, res) {
  try {
    const message = String(req.body.message || '').trim().slice(0, 500);
    if (!message) return res.status(400).json({ message: 'Say something first.' });
    const previous = typeof req.body.filters === 'object' && req.body.filters ? req.body.filters : {};

    const vocab = await getVocabulary();
    const result = await generateText(buildChatUserTurn(message, previous), {
      config: { responseMimeType: 'application/json', responseSchema: RESPONSE_SCHEMA, temperature: 0.3 },
      systemInstruction: buildChatSystemPrompt(vocab, STORE),
    });

    let raw = {};
    try { raw = JSON.parse(result.response.text()); } catch { /* malformed -> intent "other" */ }
    const intent = sanitizeIntent(raw, vocab);
    const followUps = intent.followUps?.length ? intent.followUps : DEFAULT_CHIPS;

    const wantsProducts = ['search', 'refine', 'advice'].includes(intent.intent);
    const hasFilters = activeKeys(intent).length > 0;
    if (!wantsProducts || !hasFilters) {
      // advice/faq/greeting/other without a product query: just the reply (carry old filters forward).
      return res.json({
        reply: intent.reply || 'I can help you find a saree. What occasion or budget do you have in mind?',
        products: [], filters: publicFilters(previous), followUps: intent.intent === 'other' ? DEFAULT_CHIPS : followUps,
      });
    }

    const sort = SORTS[intent.sortBy] || SORTS.relevance;
    const run = (skip) => Product.find(toMongoFilter(intent, skip)).sort(sort).limit(8).select('name price imageUrl material colors stock');
    let products = await run([]);
    const relaxed = [];
    // Relaxation ladder: drop the least important constraint first.
    if (products.length === 0) {
      const active = activeKeys(intent);
      for (const key of ['occasion', 'color', 'price', 'material']) {
        if (!active.includes(key)) continue;
        relaxed.push(key);
        products = await run(relaxed);
        if (products.length) break;
      }
    }

    let reply = intent.reply || 'Here are some sarees you might love.';
    if (products.length === 0) reply = 'I could not find a match right now. Try a different colour, material or budget.';
    else if (relaxed.length && intent.intent !== 'advice') reply = `No exact match, so I relaxed the ${relaxed.join(' and ').replace('price', 'budget')}. These are the closest sarees.`;

    res.json({ reply, products, filters: publicFilters(intent), relaxed, followUps });
  } catch (err) {
    const { code, message } = geminiErrorResponse(err);
    res.status(code).json({ message });
  }
}
