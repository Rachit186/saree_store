import { useEffect, useState } from 'react';
import http from '../api/http';
import ProductCard from '../components/ProductCard';
import Seo from '../components/Seo';

export default function Wardrobe() {
  const [items, setItems] = useState(null);
  useEffect(() => { http.get('/wishlist').then((r) => setItems(r.data)); }, []);
  return (
    <>
      <Seo title="My Wardrobe | AVR Group" description="Sarees you have saved." />
      <h1 className="font-display text-4xl">My Wardrobe</h1>
      {items && items.length === 0 && <p className="mt-6 text-ink/60">Nothing saved yet. Open a saree and choose “Save to My Wardrobe”.</p>}
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{items?.map((p) => <ProductCard key={p._id} product={p} isLoggedIn />)}</div>
    </>
  );
}
