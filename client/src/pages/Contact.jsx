import Seo from '../components/Seo';
import { STORE, MAP_SRC, MAP_LINK } from '../config/store';
import { Pin, Sparkle } from '../components/Icons';

export default function Contact() {
  const row = 'flex items-start gap-3';
  return (
    <>
      <Seo title={`Contact us | ${STORE.name}`} description={`Visit or contact ${STORE.name}: address, phone, email and opening hours.`} />
      <h1 className="font-display text-5xl">Contact us</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-5 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-ink/10">
          <p className={row}><Pin className="mt-1 h-5 w-5 shrink-0 text-kumkum" /><span><b className="block">Visit the store</b>{STORE.address}</span></p>
          <p><b className="block">Phone</b><a className="text-kumkum underline" href={`tel:${STORE.phone.replace(/\s/g, '')}`}>{STORE.phone}</a></p>
          <p><b className="block">Email</b><a className="text-kumkum underline" href={`mailto:${STORE.email}`}>{STORE.email}</a></p>
          <p><b className="block">Opening hours</b>{STORE.hours}</p>
          <p className="text-sm text-ink/60">Writing about an order? Please include your order number (shown on your order page).</p>
          <div className="flex flex-wrap gap-3">
            <a href={MAP_LINK} target="_blank" rel="noreferrer" className="rounded-full bg-kumkum px-6 py-2.5 text-white hover:bg-maroon">Get directions</a>
            <button onClick={() => window.dispatchEvent(new CustomEvent('open-chat'))} className="flex items-center gap-2 rounded-full border border-ink/25 px-6 py-2.5 hover:border-kumkum hover:text-kumkum"><Sparkle className="h-4 w-4" /> Ask Meera</button>
          </div>
        </div>
        <iframe title={`Map showing ${STORE.name}`} src={MAP_SRC} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full rounded-3xl border-0 shadow-sm ring-1 ring-ink/10 lg:h-full" />
      </div>
    </>
  );
}
