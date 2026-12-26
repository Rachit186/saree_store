import { useEffect, useState } from 'react';
import http from '../api/http';
import ModelPhotoModal from '../components/ModelPhotoModal';

const EMPTY = { name: '', description: '', price: '', material: 'Silk', occasion: '', stock: '', barcode: '', supplier: '', saleEndsAt: '' };

export default function AdminProducts() {
  const [form, setForm] = useState(EMPTY);
  const [colors, setColors] = useState([{ name: '', hex: '#a81f3d' }]);
  const [image, setImage] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [newSupplier, setNewSupplier] = useState({ name: '', phone: '', gstin: '' });
  const [products, setProducts] = useState([]);
  const [msg, setMsg] = useState('');
  const [modelFor, setModelFor] = useState(null); // product whose model photo is being edited
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const loadProducts = () => http.get('/products', { params: { limit: 100 } }).then((r) => setProducts(r.data));
  useEffect(() => { http.get('/admin/suppliers').then((r) => setSuppliers(r.data)); loadProducts(); }, []);

  async function addSupplier(e) {
    e.preventDefault();
    const { data } = await http.post('/admin/suppliers', newSupplier);
    setSuppliers([...suppliers, data]); setForm({ ...form, supplier: data._id }); setNewSupplier({ name: '', phone: '', gstin: '' });
  }

  const [aiBusy, setAiBusy] = useState(false);
  /** Sends the facts (and photo, if chosen) to Gemini via POST /admin/ai/describe, then fills the description box. */
  async function writeWithAI() {
    setAiBusy(true); setMsg('');
    try {
      const fd = new FormData();
      ['name', 'material', 'occasion'].forEach((k) => form[k] && fd.append(k, form[k]));
      fd.append('colors', JSON.stringify(colors.filter((c) => c.name)));
      if (image) fd.append('image', image);
      const { data } = await http.post('/admin/ai/describe', fd);
      setForm((f) => ({ ...f, description: data.description }));
    } catch (err) { setMsg(err.response?.data?.message || 'AI description failed.'); }
    finally { setAiBusy(false); }
  }

  async function setStock(id, stock) {
    await http.put(`/admin/products/${id}`, { stock: Math.max(0, parseInt(stock, 10) || 0) });
    loadProducts();
  }
  async function setPrice(id, price) {
    const value = Math.max(0, parseInt(price, 10) || 0);
    if (!value) return loadProducts();
    await http.put(`/admin/products/${id}`, { price: value });
    loadProducts();
  }
  async function remove(p) {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    await http.delete(`/admin/products/${p._id}`);
    loadProducts();
  }

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    try {
      // FormData is required for file uploads. Non-string values (the colours array) are sent as JSON text;
      // the server JSON.parse()s it (see productController.createProduct).
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v !== '' && fd.append(k, v));
      fd.append('colors', JSON.stringify(colors.filter((c) => c.name)));
      fd.append('image', image);
      const { data: created } = await http.post('/admin/products', fd);
      setMsg('Product saved. Add a model photo below if you like.');
      setModelFor(created); // open the model-photo screen straight away for the new saree setForm(EMPTY); setImage(null); e.target.reset(); loadProducts();
    } catch (err) { setMsg(err.response?.data?.message || 'Could not save.'); }
  }

  const input = 'w-full rounded border px-3 py-2 text-sm';
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <form onSubmit={submit} className="space-y-3">
        <h1 className="font-display text-3xl">Add a saree</h1>
        <input required placeholder="Name" aria-label="Name" value={form.name} onChange={set('name')} className={input} />
        <textarea placeholder="Description" aria-label="Description" value={form.description} onChange={set('description')} className={input} rows={4} />
        <button type="button" onClick={writeWithAI} disabled={aiBusy || !form.name} className="text-sm underline disabled:opacity-40">
          {aiBusy ? 'Writing…' : 'Write description with AI (uses name, material, colours and photo)'}
        </button>
        <div className="grid grid-cols-2 gap-3">
          <input required type="number" min="0" placeholder="Price (₹)" aria-label="Price" value={form.price} onChange={set('price')} className={input} />
          <input required type="number" min="0" placeholder="Initial stock" aria-label="Stock" value={form.stock} onChange={set('stock')} className={input} />
          <select aria-label="Material" value={form.material} onChange={set('material')} className={input}>
            {['Silk', 'Cotton', 'Georgette', 'Chiffon', 'Linen', 'Banarasi'].map((m) => <option key={m}>{m}</option>)}
          </select>
          <input placeholder="Occasion (Wedding…)" aria-label="Occasion" value={form.occasion} onChange={set('occasion')} className={input} />
          <input placeholder="Barcode (scan or type)" aria-label="Barcode" value={form.barcode} onChange={set('barcode')} className={input} />
          <input type="datetime-local" aria-label="Offer ends" value={form.saleEndsAt} onChange={set('saleEndsAt')} className={input} />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Available colours (used for the colour-blend swatches)</legend>
          {colors.map((c, i) => (
            <div key={i} className="flex gap-2">
              <input type="color" aria-label="Colour" value={c.hex} onChange={(e) => setColors(colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="h-10 w-12" />
              <input placeholder="Colour name" aria-label="Colour name" value={c.name} onChange={(e) => setColors(colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className={input} />
              <button type="button" aria-label="Remove colour" onClick={() => setColors(colors.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <button type="button" onClick={() => setColors([...colors, { name: '', hex: '#1b2433' }])} className="text-sm underline">+ Add colour</button>
        </fieldset>

        <label className="block text-sm">Saree photo (transparent PNG/WebP works best for colour blending)
          <input required type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} className="mt-1 block" />
        </label>

        <select aria-label="Supplier" value={form.supplier} onChange={set('supplier')} className={input}>
          <option value="">No supplier</option>
          {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>

        <button className="rounded-full bg-kumkum px-8 py-2.5 text-white">Save product</button>
        <p role="status" className="text-sm">{msg}</p>

        <details className="rounded border p-3 text-sm">
          <summary className="cursor-pointer">Add a new supplier</summary>
          <div className="mt-2 grid gap-2">
            <input placeholder="Supplier name" value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} className={input} />
            <input placeholder="Phone" value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} className={input} />
            <input placeholder="GSTIN" value={newSupplier.gstin} onChange={(e) => setNewSupplier({ ...newSupplier, gstin: e.target.value })} className={input} />
            <button type="button" onClick={addSupplier} className="w-fit rounded bg-ink px-4 py-1.5 text-white">Add supplier</button>
          </div>
        </details>
      </form>

      <section>
        <h2 className="font-display text-3xl">Catalogue</h2>
        <p className="text-xs text-ink/50">Edit a price or stock number and click away to save. Stock turns red at 5 or fewer.</p>
        <ul className="mt-3 divide-y divide-ink/10">
          {products.map((p) => (
            <li key={p._id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
              <img src={p.imageUrl} alt="" className="h-14 w-10 rounded bg-silk object-contain" />
              <span className="min-w-0 flex-1">{p.name}<br /><span className="text-ink/50">{p.material} · ₹{p.price.toLocaleString('en-IN')} · {p.barcode || 'no barcode'}</span></span>
              <label className="flex items-center gap-1">
                <span className="text-xs text-ink/50">₹</span><span className="sr-only">Price for {p.name}</span>
                <input key={`price-${p.price}`} type="number" min="1" defaultValue={p.price} onBlur={(e) => +e.target.value !== p.price && setPrice(p._id, e.target.value)} className="w-24 rounded border px-2 py-1" />
              </label>
              <label className="flex items-center gap-1">
                <span className="sr-only">Stock for {p.name}</span>
                {/* key={p.stock} resets the input when the server value changes; onBlur saves */}
                <input key={p.stock} type="number" min="0" defaultValue={p.stock} onBlur={(e) => +e.target.value !== p.stock && setStock(p._id, e.target.value)}
                       className={`w-16 rounded border px-2 py-1 ${p.stock <= 5 ? 'border-kumkum text-kumkum' : ''}`} />
              </label>
              <button onClick={() => setModelFor(p)} className="rounded border px-2 py-1 text-xs hover:bg-ink hover:text-white">Model photo{p.modelImageUrl ? ' ✓' : ''}</button>
              <button onClick={() => remove(p)} className="text-kumkum underline">Delete</button>
            </li>
          ))}
        </ul>
      </section>
      {modelFor && <ModelPhotoModal product={modelFor} onClose={() => setModelFor(null)} onChanged={(updated) => { setProducts((list) => list.map((x) => (x._id === updated._id ? { ...x, ...updated } : x))); setModelFor(updated); }} />}
    </div>
  );
}
