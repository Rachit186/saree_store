import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import http from '../api/http';

/**
 * Offline-sale screen. Camera scans a barcode -> POST /admin/stock/barcode-sale ->
 * server atomically decrements stock -> the website shows the new stock instantly.
 * The manual input is the fallback when a label is torn or the camera is unavailable.
 */
export default function InStoreSale() {
  const [code, setCode] = useState('');
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState('');
  const lastScan = useRef(0);

  async function submit(barcode) {
    try {
      const { data } = await http.post('/admin/stock/barcode-sale', { barcode, quantity: qty });
      setMsg(`${data.product.name}: ${data.product.stock} left`);
      setCode('');
    } catch (e) {
      setMsg(e.response?.data?.message || 'Failed');
    }
  }

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('reader', { fps: 10, qrbox: 250 }, false);
    scanner.render((text) => {
      // Scanners fire repeatedly while the label is in view: ignore repeats within 2 seconds.
      if (Date.now() - lastScan.current < 2000) return;
      lastScan.current = Date.now();
      submit(text);
    }, () => {});
    return () => { scanner.clear().catch(() => {}); }; // cleanup: release the camera
    // eslint-disable-next-line
  }, [qty]);

  return (
    <section className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="font-display text-3xl">Record an in-store sale</h1>
      <div id="reader" />
      <form onSubmit={(e) => { e.preventDefault(); submit(code); }} className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Barcode or product ID"
               className="flex-1 rounded border px-3 py-2" />
        <input type="number" min="1" value={qty} onChange={(e) => setQty(+e.target.value)} className="w-16 rounded border px-2" />
        <button className="rounded bg-ink px-4 text-white">Deduct</button>
      </form>
      <p role="status">{msg}</p>
    </section>
  );
}
