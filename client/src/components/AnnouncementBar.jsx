// A slow scrolling ribbon. Only states things that are TRUE of the site (no invented offers).
const MESSAGES = ['See any saree in every colour', 'Pay securely online by UPI, cards or net banking', 'Ask Meera, our AI stylist, for a saree in your budget', 'Visit our store and feel the fabric', 'Silk · Cotton · Georgette · Chiffon · Banarasi'];
export default function AnnouncementBar() {
  const row = [...MESSAGES, ...MESSAGES]; // duplicated so the loop is seamless (animation moves -50%)
  return (
    <div className="overflow-hidden bg-maroon py-2 text-xs tracking-widest text-gold" role="region" aria-label="Announcements">
      <div className="flex w-max animate-marquee whitespace-nowrap">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
            {row.map((m, i) => <span key={`${k}-${i}`} className="mx-6 uppercase">{m}<span className="ml-12 text-gold/50">✦</span></span>)}
          </div>
        ))}
      </div>
    </div>
  );
}
