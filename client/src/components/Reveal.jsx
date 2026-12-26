import { useEffect, useRef, useState } from 'react';

/**
 * Scroll-reveal wrapper: content fades up when it enters the viewport.
 * IntersectionObserver is the efficient browser API for "is this on screen?" (no scroll listeners).
 * `delay` (ms) staggers siblings so grids animate one after another.
 */
export default function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setShown(true);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} style={{ animationDelay: `${delay}ms` }} className={`${shown ? 'animate-fade-up' : 'opacity-0'} ${className}`}>
      {children}
    </Tag>
  );
}
