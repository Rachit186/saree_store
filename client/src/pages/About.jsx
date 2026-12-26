import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import AIImage from '../components/AIImage';
import { STORE } from '../config/store';

// ✏️ EDIT: replace this text with your real story (family business, weavers you work with, years in business...).
export default function About() {
  return (
    <>
      <Seo title={`About ${STORE.name}`} description={`${STORE.name} sells silk, cotton and designer sarees online and in our store.`} />
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-kumkum">Our story · Since {STORE.since}</p>
          <h1 className="font-display text-5xl md:text-6xl">About {STORE.name}</h1>
          <p className="mt-5 leading-relaxed text-ink/75">Serving customers since {STORE.since}, we sell silk, cotton, georgette and designer sarees, online and from our store. Our aim is simple: help you find a saree you love, see it properly before you buy, and have it reach you safely.</p>
          <p className="mt-4 leading-relaxed text-ink/75">Our AI stylist, Meera, can suggest sarees for your occasion and budget, and every saree page lets you preview the colour options. And you are always welcome to visit the store and feel the fabric yourself.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link to="/shop" className="rounded-full bg-kumkum px-7 py-3 text-white hover:bg-maroon">Shop the collection</Link><Link to="/contact" className="rounded-full border border-ink/25 px-7 py-3 hover:border-kumkum hover:text-kumkum">Visit us</Link></div>
        </div>
        <AIImage name="store" alt="Inside our saree store" tone="gold" saree={4} className="aspect-[4/3] rounded-3xl shadow-xl" />
      </div>
    </>
  );
}
