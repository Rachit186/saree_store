import Product from '../models/Product.js';

/**
 * "Vocabulary" = the real materials / occasions / colours / price range in the database.
 * It is injected into the chatbot prompt so Gemini speaks OUR catalogue's language.
 * Cached for 5 minutes: the catalogue changes rarely, but chat messages are frequent,
 * and we do not want 3 extra DB queries on every message.
 */
let cache = { at: 0, data: null };

export async function getVocabulary() {
  if (cache.data && Date.now() - cache.at < 5 * 60 * 1000) return cache.data;
  const [materials, occasions, colors, price] = await Promise.all([
    Product.distinct('material'),
    Product.distinct('occasion'),
    Product.distinct('colors.name'),
    Product.aggregate([{ $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } }]),
  ]);
  const clean = (arr) => [...new Set(arr.filter(Boolean))].sort();
  cache = {
    at: Date.now(),
    data: { materials: clean(materials), occasions: clean(occasions), colors: clean(colors),
            minPrice: price[0]?.min ?? 0, maxPrice: price[0]?.max ?? 0 },
  };
  return cache.data;
}

export const clearVocabularyCache = () => { cache = { at: 0, data: null }; };
