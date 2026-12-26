import { useEffect, useState } from 'react';

/**
 * EXTRA FEATURE 3 - urgency: live countdown to `endsAt` + "only N left" badge.
 * setInterval re-renders once a second; the cleanup function in useEffect's return
 * stops the timer when the component unmounts (otherwise: memory leak).
 */
export default function UrgencyTimer({ endsAt, stock }) {
  const [left, setLeft] = useState(() => (endsAt ? new Date(endsAt) - Date.now() : 0));

  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setLeft(new Date(endsAt) - Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  const pad = (n) => String(Math.floor(n)).padStart(2, '0');
  const h = left / 3.6e6, m = (left % 3.6e6) / 6e4, s = (left % 6e4) / 1e3;

  return (
    <div className="flex flex-wrap gap-2 text-xs">
      {endsAt && left > 0 && (
        <span className="rounded bg-kumkum/10 px-2 py-1 font-medium text-kumkum">
          Offer ends in {pad(h)}:{pad(m)}:{pad(s)}
        </span>
      )}
      {stock > 0 && stock <= 5 && (
        <span className="rounded bg-zari/10 px-2 py-1 font-medium text-zari">Only {stock} left</span>
      )}
    </div>
  );
}
