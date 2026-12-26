/**
 * Pure functions (no DB, no network) that turn Gemini's JSON into a safe Mongo filter.
 * Keeping them pure makes them easy to unit-test: see scripts/testChatFilters.js.
 */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ci = (s) => String(s).trim().toLowerCase();

/** Return the vocabulary entry that matches `value` ignoring case, or the raw value if unknown. */
const canonical = (value, list) => list.find((x) => ci(x) === ci(value)) || String(value).trim();

/** Clean Gemini's output: right types, sane ranges, known sort keys. Anything odd is dropped. */
export function sanitizeIntent(raw, vocab) {
  const out = { intent: ['search', 'refine', 'advice', 'faq', 'greeting', 'other'].includes(raw?.intent) ? raw.intent : 'other' };
  const str = (v, max = 40) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : undefined);
  const num = (v) => (Number.isFinite(v) && v >= 0 && v < 10_000_000 ? Math.round(v) : undefined);

  const material = str(raw?.material); if (material) out.material = canonical(material, vocab.materials);
  const occasion = str(raw?.occasion); if (occasion) out.occasion = canonical(occasion, vocab.occasions);
  const color = str(raw?.color);       if (color) out.color = canonical(color, vocab.colors);
  out.minPrice = num(raw?.minPrice);
  out.maxPrice = num(raw?.maxPrice);
  if (out.minPrice != null && out.maxPrice != null && out.minPrice > out.maxPrice) [out.minPrice, out.maxPrice] = [out.maxPrice, out.minPrice];
  out.sortBy = ['relevance', 'price_asc', 'price_desc', 'popular'].includes(raw?.sortBy) ? raw.sortBy : 'relevance';
  out.reply = str(raw?.reply, 500);
  // Follow-up chips: at most 3 short strings
  if (Array.isArray(raw?.followUps)) {
    out.followUps = raw.followUps.filter((x) => typeof x === 'string' && x.trim() && x.length <= 45).slice(0, 3).map((x) => x.trim());
  }
  Object.keys(out).forEach((k) => out[k] === undefined && delete out[k]);
  return out;
}

/** Build the Mongo filter. `skip` lists filter names to drop (used when relaxing a failed search). */
export function toMongoFilter(f, skip = []) {
  const filter = { stock: { $gt: 0 } };
  if (f.material && !skip.includes('material')) filter.material = new RegExp(`^${escapeRegex(f.material)}$`, 'i');
  if (f.occasion && !skip.includes('occasion')) filter.occasion = new RegExp(escapeRegex(f.occasion), 'i');
  if (f.color && !skip.includes('color')) filter['colors.name'] = new RegExp(escapeRegex(f.color), 'i');
  if (!skip.includes('price') && (f.minPrice != null || f.maxPrice != null)) {
    filter.price = {};
    if (f.minPrice != null) filter.price.$gte = f.minPrice;
    if (f.maxPrice != null) filter.price.$lte = f.maxPrice;
  }
  return filter;
}

export const SORTS = {
  relevance: { soldCount: -1, createdAt: -1 },
  popular: { soldCount: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

/** Which filter keys are active (so we know what we can relax). */
export const activeKeys = (f) => ['material', 'occasion', 'color'].filter((k) => f[k]).concat(f.minPrice != null || f.maxPrice != null ? ['price'] : []);

/** Only keep the filter fields when echoing them back to the browser (it returns them next turn). */
export const publicFilters = (f) => {
  const { material, occasion, color, minPrice, maxPrice } = f;
  return Object.fromEntries(Object.entries({ material, occasion, color, minPrice, maxPrice }).filter(([, v]) => v != null));
};
