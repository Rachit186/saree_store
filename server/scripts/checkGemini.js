// Usage:  npm run check:gemini            -> lists models your key can use + tests the text model
//         npm run check:gemini -- --image -> also tests image generation (uses a little quota)
// Run this whenever Gemini errors appear: model names and free-tier rules change often.
import 'dotenv/config';
import { textModel, textModelNames, generateImage, imageModelNames, firstImagePart } from '../services/gemini.js';

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('GEMINI_API_KEY is missing in server/.env'); process.exit(1); }

// 1) Ask Google which models this key can call (ListModels).
const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${key}`);
if (!res.ok) { console.error('ListModels failed:', res.status, (await res.text()).slice(0, 300)); process.exit(1); }
const models = ((await res.json()).models || []).filter((m) => m.supportedGenerationMethods?.includes('generateContent')).map((m) => m.name.replace('models/', ''));
const isImage = (n) => /image|banana/i.test(n);
console.log('\nTEXT-capable models for your key:\n  ' + models.filter((m) => !isImage(m)).join('\n  '));
console.log('\nIMAGE-capable models for your key:\n  ' + (models.filter(isImage).join('\n  ') || '(none listed)'));

// 2) Do the configured names exist? Then test each text model with a tiny live request.
for (const m of textModelNames()) console.log(`Configured text model: ${m} -> ${models.includes(m) ? 'listed OK' : 'NOT LISTED: pick one from the list above'}`);
for (const m of imageModelNames()) console.log(`Configured image model: ${m} -> ${models.includes(m) ? 'listed OK' : 'NOT LISTED (only needed for npm run gen:images)'}`);
console.log('');
for (const name of textModelNames()) {
  try {
    const r = await textModel({ maxOutputTokens: 20 })({ model: name }).generateContent('Reply with the single word: ready');
    console.log(`Text test ${name}: OK ->`, r.response.text().trim().slice(0, 40));
  } catch (e) { console.log(`Text test ${name} FAILED:`, e.status || '', (e.message || '').slice(0, 220)); }
}

// 4) Optional live test of image generation
if (process.argv.includes('--image')) {
  try {
    const r = await generateImage([{ text: 'A simple red silk saree on a plain white background, product photo.' }]);
    console.log('Image test:', firstImagePart(r) ? 'OK (an image was returned)' : 'no image returned');
  } catch (e) { console.log('Image test FAILED:', e.status || '', (e.message || '').slice(0, 300)); }
} else console.log('\n(Run with -- --image to also test image generation.)');
