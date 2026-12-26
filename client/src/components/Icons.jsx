// Tiny inline SVG icons (no icon library needed). All take a className for size/colour.
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
export const Bag = (p) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 016 0v2" /></svg>);
export const Heart = ({ filled, ...p }) => (<svg viewBox="0 0 24 24" {...base} {...p} fill={filled ? 'currentColor' : 'none'}><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /></svg>);
export const Eye = (p) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>);
export const Sparkle = (p) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /></svg>);
export const Close = (p) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>);
export const Send = (p) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M4 12l16-8-6 16-3-7z" /></svg>);
export const Menu = (p) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
export const Pin = (p) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>);
