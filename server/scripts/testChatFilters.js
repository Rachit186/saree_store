// Run: node scripts/testChatFilters.js   (no database or API key needed)
import assert from 'assert';
import { sanitizeIntent, toMongoFilter, activeKeys, publicFilters } from '../services/chatFilters.js';
import { buildChatSystemPrompt, buildChatUserTurn } from '../prompts/geminiPrompts.js';

import { STORE } from '../config/store.js';
const vocab = { materials: ['Silk', 'Cotton'], occasions: ['Wedding', 'Casual'], colors: ['Red', 'Green'], minPrice: 900, maxPrice: 15000 };

// 1. Canonicalises case + validates types
let i = sanitizeIntent({ intent: 'search', material: 'silk', color: 'RED', occasion: 'wedding', maxPrice: 5000, reply: 'Hi' }, vocab);
assert.deepEqual([i.material, i.color, i.occasion, i.maxPrice], ['Silk', 'Red', 'Wedding', 5000]);

// 2. Garbage is dropped, unknown intent -> other
i = sanitizeIntent({ intent: 'hack', material: { $ne: null }, maxPrice: 'lots', minPrice: -5 }, vocab);
assert.equal(i.intent, 'other'); assert.equal(i.material, undefined); assert.equal(i.maxPrice, undefined); assert.equal(i.minPrice, undefined);

// 3. Swapped price bounds are fixed
i = sanitizeIntent({ intent: 'search', minPrice: 5000, maxPrice: 1000 }, vocab);
assert.deepEqual([i.minPrice, i.maxPrice], [1000, 5000]);

// 4. Mongo filter: always in stock, regex-escaped (no regex injection)
const f = toMongoFilter({ material: 'Silk', color: '.*', maxPrice: 5000 });
assert.deepEqual(f.stock, { $gt: 0 }); assert.equal(f.price.$lte, 5000);
assert.equal(f['colors.name'].test('anything'), false); // '.*' was escaped, so it matches only a literal ".*"

// 5. Relaxation helper + echo filters
assert.deepEqual(activeKeys({ color: 'Red', maxPrice: 1 }), ['color', 'price']);
assert.deepEqual(publicFilters({ material: 'Silk', reply: 'x', sortBy: 'popular' }), { material: 'Silk' });
assert.deepEqual(Object.keys(toMongoFilter({ occasion: 'Wedding', color: 'Red' }, ['occasion'])), ['stock', 'colors.name']);

// 6. Prompt builders include the real vocabulary and fence the shopper text
assert.ok(buildChatSystemPrompt(vocab, STORE).includes('Materials: Silk, Cotton'));
assert.ok(buildChatSystemPrompt(vocab, STORE).includes(STORE.address));
// 7. New intents + follow-up chips
i = sanitizeIntent({ intent: 'faq', reply: 'We open at 10', followUps: ['A', 'x'.repeat(80), 5, 'B', 'C', 'D'] }, vocab);
assert.equal(i.intent, 'faq'); assert.deepEqual(i.followUps, ['A', 'B', 'C']);
assert.equal(sanitizeIntent({ intent: 'advice', material: 'georgette' }, { ...vocab, materials: ['Georgette'] }).material, 'Georgette');
assert.ok(buildChatUserTurn('hello', { color: 'Red' }).includes('<shopper_message>hello</shopper_message>'));
// 8. Gemini error mapping (quota-zero vs normal rate limit vs retired model)
import { geminiErrorResponse } from '../services/gemini.js';
const quiet = console.error; console.error = () => {};
assert.equal(geminiErrorResponse({ status: 429, message: 'Quota exceeded ... limit: 0, model: x' }).code, 503);
assert.equal(geminiErrorResponse({ status: 429, message: 'Too many requests' }).code, 429);
assert.equal(geminiErrorResponse({ status: 404, message: 'model not found' }).code, 502);
console.error = quiet;
console.log('All chat filter + prompt tests passed');
