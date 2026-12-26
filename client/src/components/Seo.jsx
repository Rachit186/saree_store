import { Helmet } from 'react-helmet-async';

/** Per-page <title>, description, Open Graph tags (link previews) and optional JSON-LD structured data. */
export default function Seo({ title, description, image, jsonLd }) {
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {image && <meta property="og:image" content={image} />}
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
}
