import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http';
import { Send, Close, Sparkle } from './Icons';

const START = [{ from: 'bot', text: 'Namaste! I am Meera, your saree stylist. Tell me the occasion, colour or budget, or ask me anything about the shop.' }];
const STARTER_CHIPS = ['Red silk wedding saree under 5000', 'Light cotton for office', 'What suits a summer wedding?', 'Where is your shop?'];

/**
 * AI shopping assistant (public: guests can use it).
 *  - `filters` = the structured search Gemini produced last turn. We send it back each message so
 *    "cheaper ones" / "same in green" refine the previous search. The server itself stays stateless.
 *  - The conversation is saved in sessionStorage so a page refresh does not wipe it.
 *  - Anywhere on the site, `window.dispatchEvent(new CustomEvent('open-chat', { detail: { message } }))` opens the chat.
 */
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [teaser, setTeaser] = useState(false);
  const [filters, setFilters] = useState(() => { try { return JSON.parse(sessionStorage.getItem('chat_filters')) || {}; } catch { return {}; } });
  const [msgs, setMsgs] = useState(() => { try { return JSON.parse(sessionStorage.getItem('chat_msgs')) || START; } catch { return START; } });
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { try { sessionStorage.setItem('chat_msgs', JSON.stringify(msgs.slice(-30))); sessionStorage.setItem('chat_filters', JSON.stringify(filters)); } catch { /* storage full: ignore */ } }, [msgs, filters]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, busy, open]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  // Gentle nudge after a few seconds, once per visit
  useEffect(() => {
    if (sessionStorage.getItem('chat_teased')) return;
    const id = setTimeout(() => { setTeaser(true); sessionStorage.setItem('chat_teased', '1'); }, 6000);
    return () => clearTimeout(id);
  }, []);

  async function send(message) {
    message = message.trim();
    if (!message || busy) return;
    setText(''); setTeaser(false);
    setMsgs((m) => [...m, { from: 'me', text: message }]);
    setBusy(true);
    try {
      const { data } = await http.post('/chat', { message, filters });
      setFilters(data.filters || {});
      setMsgs((m) => [...m, { from: 'bot', text: data.reply, products: data.products, followUps: data.followUps }]);
    } catch (err) {
      setMsgs((m) => [...m, { from: 'bot', text: err.response?.data?.message || 'Something went wrong. Please try again.' }]);
    } finally { setBusy(false); }
  }

  // Let other components (e.g. the home page) open the chat, optionally with a first message.
  useEffect(() => {
    const h = (e) => { setOpen(true); setTeaser(false); if (e.detail?.message) setTimeout(() => send(e.detail.message), 300); };
    window.addEventListener('open-chat', h);
    return () => window.removeEventListener('open-chat', h);
    // eslint-disable-next-line
  }, [filters, busy]);

  const reset = () => { setFilters({}); setMsgs(START); };
  const chips = Object.entries(filters).map(([k, v]) => (k === 'maxPrice' ? `Under ₹${v}` : k === 'minPrice' ? `Above ₹${v}` : v));
  const last = msgs[msgs.length - 1];

  return (
    <>
      {/* Launcher */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
        {teaser && !open && (
          <div className="animate-pop max-w-[15rem] rounded-2xl rounded-br-sm bg-white p-3 text-sm shadow-xl ring-1 ring-ink/10">
            <button onClick={() => setTeaser(false)} aria-label="Dismiss" className="float-right ml-2 text-ink/40"><Close className="h-4 w-4" /></button>
            Need help choosing? Ask Meera for a saree in your budget.
          </div>
        )}
        <button onClick={() => { setOpen(!open); setTeaser(false); }} aria-expanded={open} aria-label={open ? 'Close chat' : 'Chat with Meera, our AI stylist'}
                className="animate-pulse-ring flex items-center gap-2 rounded-full bg-gradient-to-r from-kumkum to-maroon px-5 py-3.5 font-medium text-white shadow-2xl transition hover:scale-105">
          {open ? <Close className="h-5 w-5" /> : <Sparkle className="h-5 w-5" />}
          <span className="text-sm">{open ? 'Close' : 'Ask Meera'}</span>
        </button>
      </div>

      {open && (
        <section aria-label="Chat with Meera" className="animate-pop fixed bottom-24 right-3 z-50 flex h-[36rem] max-h-[78vh] w-[calc(100vw-1.5rem)] max-w-[24rem] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-ink/10 sm:right-5">
          <header className="paisley relative flex items-center gap-3 bg-gradient-to-r from-maroon to-kumkum px-4 py-3 text-white">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/20 font-display text-xl">M
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-maroon" aria-hidden="true" /></span>
            <div className="flex-1 leading-tight"><b className="block">Meera</b><span className="text-xs text-white/80">AI saree stylist</span></div>
            <button onClick={reset} className="rounded-full bg-white/15 px-3 py-1 text-xs hover:bg-white/25">New chat</button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-silk to-white p-4" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === 'me' ? 'flex justify-end' : ''}>
                <div className={m.from === 'me' ? 'max-w-[85%]' : 'w-full'}>
                  <p className={`inline-block rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.from === 'me' ? 'rounded-br-sm bg-ink text-white' : 'rounded-bl-sm bg-white text-ink shadow-sm ring-1 ring-ink/5'}`}>{m.text}</p>
                  {m.products?.length > 0 && (
                    <ul className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
                      {m.products.map((p) => (
                        <li key={p._id} className="w-36 shrink-0 snap-start overflow-hidden rounded-xl bg-white shadow ring-1 ring-ink/10">
                          <Link to={`/product/${p._id}`} onClick={() => setOpen(false)}>
                            <img src={p.imageUrl} alt={p.name} className="aspect-[3/4] w-full bg-gradient-to-b from-blush to-white object-contain p-2" />
                            <span className="block px-2.5 pt-1 text-xs"><b className="line-clamp-1">{p.name}</b>₹{p.price.toLocaleString('en-IN')}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex gap-1.5 pl-2" aria-label="Meera is typing">
                {[0, 1, 2].map((d) => <span key={d} style={{ animationDelay: `${d * 0.16}s` }} className="h-2 w-2 animate-dot rounded-full bg-kumkum" />)}
              </div>
            )}
            {/* Tappable suggestions under the latest bot message */}
            {!busy && last?.from === 'bot' && (
              <div className="flex flex-wrap gap-2">
                {(msgs.length === 1 ? STARTER_CHIPS : last.followUps || []).map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-kumkum/30 bg-white px-3 py-1.5 text-xs text-kumkum transition hover:bg-kumkum hover:text-white">{s}</button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {chips.length > 0 && <p className="border-t border-ink/5 bg-blush/50 px-4 py-1.5 text-xs text-ink/60">Searching: {chips.join(' · ')}</p>}
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2 border-t border-ink/10 p-3">
            <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Ask in English, தமிழ் or हिन्दी" aria-label="Message to Meera" className="flex-1 rounded-full border border-ink/15 bg-silk px-4 py-2.5 text-sm" />
            <button disabled={busy || !text.trim()} aria-label="Send" className="rounded-full bg-kumkum p-2.5 text-white disabled:opacity-40"><Send className="h-5 w-5" /></button>
          </form>
        </section>
      )}
    </>
  );
}
