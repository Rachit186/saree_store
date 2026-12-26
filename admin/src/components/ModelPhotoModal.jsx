import { useEffect, useState } from 'react';
import http from '../api/http';

/**
 * Admin screen for the "model wearing this saree" photo shoppers see on the shop.
 *
 * TWO WAYS to get the picture:
 *  A) "Generate with AI": the server sends the saree photo + a strict prompt to Gemini. Needs a Gemini plan with image
 *     billing (Google's API has no free tier for image output).
 *  B) FREE method: copy the prompt, paste it with the saree photo into the free Gemini app / AI Studio website,
 *     download the picture, then "Upload a photo" here.
 * Either way the picture is only a PREVIEW until you approve it. AI can get a border or colour wrong, so you must check it.
 */
/** Turn "data:image/png;base64,...." into a File we can upload. Done by hand (not fetch) so it works under any content-security policy. */
function dataUrlToFile(dataUrl, name = 'model.png') {
  const [head, b64] = dataUrl.split(',');
  const mime = /data:(.*?);base64/.exec(head)?.[1] || 'image/png';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], name, { type: mime });
}

export default function ModelPhotoModal({ product, onClose, onChanged }) {
  const [current, setCurrent] = useState(product.modelImageUrl || '');
  const [preview, setPreview] = useState(null); // { url, file }
  const [busy, setBusy] = useState('');         // '' | 'generate' | 'save'
  const [msg, setMsg] = useState({ text: '', error: false });
  const [showFree, setShowFree] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [ai, setAi] = useState(true);
  const [checked, setChecked] = useState(false);

  // Escape closes; page behind does not scroll
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const say = (text, error = false) => setMsg({ text, error });

  async function generate() {
    setBusy('generate'); say(''); setChecked(false);
    try {
      const { data } = await http.post(`/admin/products/${product._id}/model-image/generate`);
      setPreview({ url: data.image, file: dataUrlToFile(data.image) }); // kept as a file, ready to upload once approved
      setAi(true);
    } catch (e) {
      say(e.response?.data?.message || 'Could not generate a photo.', true);
      if (e.response?.data?.manualFallback) openFree(true);
    } finally { setBusy(''); }
  }

  async function openFree(open = true) {
    setShowFree(open);
    if (open && !prompt) { try { setPrompt((await http.get(`/admin/products/${product._id}/model-prompt`)).data.prompt); } catch { /* ignore */ } }
  }
  async function copyPrompt() {
    try { await navigator.clipboard.writeText(prompt); say('Prompt copied. Paste it into Gemini together with the saree photo.'); }
    catch { say('Could not copy automatically. Select the text in the box and copy it.', true); }
  }
  function pick(e) {
    const f = e.target.files[0]; if (!f) return;
    setPreview({ url: URL.createObjectURL(f), file: f }); setChecked(false); say('');
  }

  async function save() {
    setBusy('save');
    try {
      const fd = new FormData(); fd.append('image', preview.file); fd.append('ai', String(ai));
      const { data } = await http.post(`/admin/products/${product._id}/model-image`, fd);
      setCurrent(data.modelImageUrl); setPreview(null); setChecked(false); onChanged(data);
      say('Saved. Shoppers can now see this photo on the shop.');
    } catch (e) { say(e.response?.data?.message || 'Could not save the photo.', true); }
    finally { setBusy(''); }
  }
  async function remove() {
    if (!window.confirm('Remove the model photo from the shop?')) return;
    try { const { data } = await http.delete(`/admin/products/${product._id}/model-image`); setCurrent(''); onChanged(data); say('Removed.'); }
    catch (e) { say(e.response?.data?.message || 'Could not remove it.', true); }
  }

  const frame = 'aspect-[3/4] w-full rounded-xl bg-silk object-contain ring-1 ring-ink/10';
  const btn = 'rounded-full px-5 py-2.5 text-sm font-medium transition disabled:opacity-40';
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={`Model photo for ${product.name}`} className="max-h-[96vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div><h2 className="font-display text-3xl">Model photo</h2><p className="text-sm text-ink/60">{product.name}</p></div>
          <button onClick={onClose} aria-label="Close" className="rounded-full px-3 py-1 text-xl hover:bg-ink/5">✕</button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <figure><img src={product.imageUrl} alt="Saree photo" className={frame} /><figcaption className="mt-1 text-center text-xs text-ink/50">Saree photo (the source)</figcaption></figure>
          <figure>{current ? <img src={current} alt="Current model photo" className={`${frame} object-cover`} /> : <div className={`${frame} flex items-center justify-center text-sm text-ink/40`}>None yet</div>}<figcaption className="mt-1 text-center text-xs text-ink/50">Live on the shop now</figcaption></figure>
          <figure>{preview ? <img src={preview.url} alt="New photo preview" className={`${frame} object-cover`} /> : <div className={`${frame} flex items-center justify-center p-3 text-center text-sm text-ink/40`}>{busy === 'generate' ? 'Generating… this can take up to a minute' : 'New photo preview'}</div>}<figcaption className="mt-1 text-center text-xs text-ink/50">New photo (not live yet)</figcaption></figure>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button onClick={generate} disabled={!!busy} className={`${btn} bg-ink text-white`}>{busy === 'generate' ? 'Generating…' : 'Generate with AI'}</button>
          <label className={`${btn} cursor-pointer border border-ink/30`}>Upload a photo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pick} /></label>
          <button onClick={() => openFree(!showFree)} className={`${btn} border border-ink/30`}>{showFree ? 'Hide' : 'Show'} the free method</button>
          {current && <button onClick={remove} className={`${btn} text-kumkum underline`}>Remove current photo</button>}
        </div>
        {msg.text && <p role={msg.error ? 'alert' : 'status'} className={`mt-3 rounded-xl p-3 text-sm ${msg.error ? 'bg-kumkum/10 text-kumkum' : 'bg-emerald-50 text-emerald-800'}`}>{msg.text}</p>}

        {preview && (
          <div className="mt-4 space-y-3 rounded-2xl border border-zari/40 bg-zari/5 p-4">
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              <span><b>I checked this photo against the real saree.</b> The body colour, border and pallu match. (AI can change a shade or invent a border, and customers will return sarees that look different.)</span></label>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={ai} onChange={(e) => setAi(e.target.checked)} />
              <span>This picture was made with AI. Shoppers will see the label “AI-generated model photo”. Untick only for a real photo shoot.</span></label>
            <button onClick={save} disabled={!checked || !!busy} className={`${btn} bg-kumkum text-white`}>{busy === 'save' ? 'Saving…' : 'Use this photo on the shop'}</button>
          </div>
        )}

        {showFree && (
          <div className="mt-4 rounded-2xl bg-silk p-4 text-sm ring-1 ring-ink/10">
            <h3 className="font-display text-2xl">Free method (Gemini app)</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Click <b>Copy prompt</b> below.</li>
              <li>Open the free Gemini app (gemini.google.com) or Google AI Studio and choose to create an image. <a href={product.imageUrl} target="_blank" rel="noreferrer" className="underline">Open the saree photo</a>, save it, and <b>attach it</b> to your message.</li>
              <li>Paste the prompt and send. Download the picture you like best, and check it against the real saree.</li>
              <li>Click <b>Upload a photo</b> above and choose it.</li>
            </ol>
            <textarea readOnly value={prompt || 'Loading…'} rows={7} onFocus={(e) => e.target.select()} className="mt-3 w-full rounded-xl border bg-white p-3 text-xs" aria-label="Prompt to paste into Gemini" />
            <button onClick={copyPrompt} className={`${btn} mt-2 bg-ink text-white`}>Copy prompt</button>
            <p className="mt-2 text-xs text-ink/50">Google changes what the free app can do and its daily limits, so this may not always be available. Automatic generation (the AI button) needs a Gemini plan with image billing.</p>
          </div>
        )}
      </div>
    </div>
  );
}
