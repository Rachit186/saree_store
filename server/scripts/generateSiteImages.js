// Generates website photos with Gemini and saves them in client/public/images/.
// Needs GEMINI_API_KEY and an image-capable model (GEMINI_IMAGE_MODEL). Free-tier limits apply, so we go slowly and skip files that exist.
import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateImage, firstImagePart } from '../services/gemini.js';
import { IMAGES } from '../prompts/imagePrompts.js';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'public', 'images');
await fs.mkdir(outDir, { recursive: true });

const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));
const exists = (f) => fs.access(f).then(() => true, () => false);

for (const img of IMAGES) {
  if (only.length && !only.includes(img.name)) continue;
  const base = path.join(outDir, img.name);
  if (!force && ((await exists(`${base}.png`)) || (await exists(`${base}.jpg`)))) { console.log('skip (exists):', img.name); continue; }
  try {
    const result = await generateImage([{ text: `${img.prompt}\nComposition: ${img.ratio}.` }]);
    const part = firstImagePart(result);
    if (!part) { console.log('no image returned for', img.name); continue; }
    const ext = part.mimeType.includes('jpeg') ? 'jpg' : 'png';
    await fs.writeFile(`${base}.${ext}`, Buffer.from(part.data, 'base64'));
    console.log('saved', `${img.name}.${ext}`);
  } catch (e) {
    console.log('failed', img.name, '-', e.message.slice(0, 120));
  }
  await new Promise((r) => setTimeout(r, 6000)); // be gentle with free-tier rate limits
}
console.log('Done. Refresh the website; missing images fall back to illustrated art.');
