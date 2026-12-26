import Product from '../models/Product.js';

const site = () => (process.env.SITE_URL || process.env.CLIENT_URL || '').replace(/\/$/, '');
const PAGES = ['/', '/shop', '/about', '/contact', '/policies/shipping', '/policies/returns', '/policies/privacy', '/policies/terms'];

// GET /sitemap.xml : lists pages and every product so search engines can find them
export async function sitemap(_req, res) {
  const products = await Product.find({}).select('_id updatedAt').limit(5000);
  const url = (loc, lastmod) => `  <url><loc>${site()}${loc}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`;
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...PAGES.map((p) => url(p)), ...products.map((p) => url(`/product/${p._id}`, p.updatedAt))].join('\n')}\n</urlset>`);
}

// GET /robots.txt : keep private pages out of search results
export const robots = (_req, res) => res.type('text/plain').send(
  `User-agent: *\nDisallow: /cart\nDisallow: /checkout\nDisallow: /orders\nDisallow: /order/\nDisallow: /account\nDisallow: /wardrobe\nSitemap: ${site()}/sitemap.xml\n`);
