/**
 * Reusable version of the blend layer used inside ProductCard, for the big product-detail image.
 * See ProductCard.jsx for the full explanation of mask-image + mix-blend-mode: color.
 */
export default function ColorBlendImage({ src, alt, hex, className = '' }) {
  return (
    <div className={`relative isolate ${className}`}>
      <img src={src} alt={alt} className="h-full w-full object-contain" />
      {hex && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 transition-colors duration-300"
             style={{ backgroundColor: hex, mixBlendMode: 'color',
                      WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`,
                      WebkitMaskSize: 'contain', maskSize: 'contain',
                      WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                      WebkitMaskPosition: 'center', maskPosition: 'center' }} />
      )}
    </div>
  );
}
