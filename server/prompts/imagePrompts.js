/**
 * Prompts for AI-generated website imagery (hero, categories, banners).
 * Run:  cd server && npm run gen:images        (creates client/public/images/*)
 *       npm run gen:images -- --force          (regenerate everything)
 *       npm run gen:images -- hero-1 cat-silk  (only these)
 * Every prompt is written to produce modest, elegant, editorial results and NO text/logos.
 */
const STYLE = 'Premium Indian fashion editorial photograph, soft natural lighting, shallow depth of field, rich fabric texture, elegant and modest, no text, no logos, no watermark.';

export const IMAGES = [
  { name: 'hero-1', ratio: 'portrait 3:4', prompt: `A graceful Indian woman model in a deep maroon Kanjivaram silk saree with a wide gold zari border, standing in a softly lit heritage courtyard with warm arches. ${STYLE}` },
  { name: 'hero-2', ratio: 'portrait 3:4', prompt: `An Indian woman model in an emerald green silk saree with a gold temple border, looking over her shoulder, pallu flowing, warm golden-hour light. ${STYLE}` },
  { name: 'hero-3', ratio: 'portrait 3:4', prompt: `An Indian woman model in a royal indigo blue silk saree with silver zari, seated elegantly on a carved wooden bench near a window with soft daylight. ${STYLE}` },
  { name: 'cat-silk', ratio: 'portrait 3:4', prompt: `Close-up editorial of a woman draping a rich red Kanjivaram silk saree, focus on the shimmering zari border and fabric folds. ${STYLE}` },
  { name: 'cat-cotton', ratio: 'portrait 3:4', prompt: `An Indian woman model in a crisp handloom cotton saree in soft mustard and white, relaxed daytime setting with plants and natural light. ${STYLE}` },
  { name: 'cat-wedding', ratio: 'portrait 3:4', prompt: `A bridal-style Indian woman model in a heavy red and gold Banarasi saree with traditional jewellery, ornate mandap-style backdrop with marigold flowers. ${STYLE}` },
  { name: 'cat-party', ratio: 'portrait 3:4', prompt: `An Indian woman model in a flowing pastel pink georgette party-wear saree with subtle sequins, elegant evening setting with warm bokeh lights. ${STYLE}` },
  { name: 'banner', ratio: 'wide 16:9', prompt: `A wide editorial scene of folded and draped silk sarees in jewel tones (maroon, emerald, indigo, mustard) arranged beautifully on a wooden table with brass lamps and flowers, no people. ${STYLE}` },
  { name: 'store', ratio: 'wide 16:9', prompt: `Warm interior of a boutique saree shop with shelves of colourful folded sarees, a smiling Indian saleswoman assisting a customer, welcoming atmosphere. ${STYLE}` },
];
