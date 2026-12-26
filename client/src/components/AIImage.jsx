import { useState } from 'react';

const TONES = {
  maroon: 'from-[#7a1632] via-[#a81f3d] to-[#e8a2b0]',
  emerald: 'from-[#0c4a37] via-[#186e52] to-[#9fd6c0]',
  indigo: 'from-[#1b2a5e] via-[#263a78] to-[#a9b6e8]',
  gold: 'from-[#8a5a12] via-[#c88c1e] to-[#f3dc9b]',
  rose: 'from-[#8e3550] via-[#c45a78] to-[#f6c9d6]',
  teal: 'from-[#0b4f55] via-[#147880] to-[#9fdce1]',
};

/**
 * Illustrated fallback used when an AI photo is not available yet:
 * a coloured gradient "arch" with a floating saree illustration on top.
 * `saree` is 1..6 (the demo PNGs the seed script serves from /assets/seed).
 */
export function ArtFrame({ tone = 'maroon', saree = 1, className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${TONES[tone]} ${className}`}>
      <div className="paisley absolute inset-0 opacity-70" />
      <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/15 blur-2xl" />
      <img src={`/assets/seed/saree${saree}.png`} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 m-auto h-[88%] w-auto object-contain drop-shadow-2xl" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
    </div>
  );
}

/**
 * Shows an AI-generated photo from /images/<name>.jpg or .png (made by `npm run gen:images` in /server).
 * If neither file exists, it shows the illustrated ArtFrame instead, so the site always looks finished.
 */
export default function AIImage({ name, alt, tone, saree, className = '', imgClassName = '' }) {
  const sources = [`/images/${name}.jpg`, `/images/${name}.png`];
  const [i, setI] = useState(0);
  if (i >= sources.length) return <ArtFrame tone={tone} saree={saree} className={className} />;
  return (
    <div className={`relative overflow-hidden bg-blush ${className}`}>
      <img src={sources[i]} alt={alt} loading="lazy" onError={() => setI(i + 1)} className={`h-full w-full object-cover ${imgClassName}`} />
    </div>
  );
}
