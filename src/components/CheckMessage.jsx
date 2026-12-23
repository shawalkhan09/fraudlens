import { useRef, useState } from 'react';
import { compressImage } from '../imageUtils.js';
import ResultCard from './ResultCard.jsx';

const MAX_TEXT = 2000;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function CheckMessage() {
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const fileRef = useRef(null);

  async function handleFile(file) {
    if (!file) return;
    setError('');
    if (!TYPES.includes(file.type)) {
      setError('Please choose a JPEG, PNG or WebP image.');
      return;
    }
    try {
      setImage(await compressImage(file));
    } catch (e) {
      setError(e.message);
    }
  }

  async function check() {
    setError('');
    setResult(null);
    if (!text.trim() && !image) {
      setError('Please paste a message or upload a screenshot first.');
      return;
    }
    setLoading(true);
    try {
      const body = {};
      if (text.trim()) body.text = text;
      if (image) body.image = { data: image.data, mimeType: image.mimeType };
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 504) throw new Error(data.error || 'This is taking too long. Please try again, or paste the text instead of a screenshot.');
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setResult(data);
      setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (e) {
      setError(e.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function clearAll() {
    setText('');
    setImage(null);
    setResult(null);
    setError('');
  }

  return (
    <section>
      <div className="card">
        <label htmlFor="msg" className="label">Paste the message here</label>
        <textarea
          id="msg"
          value={text}
          maxLength={MAX_TEXT}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the SMS, WhatsApp or email text…"
          rows={6}
        />
        <div className="counter">{text.length} / {MAX_TEXT}</div>

        <div className="label">…or upload a screenshot</div>
        <div
          className={drag ? 'drop drag' : 'drop'}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files?.[0]); }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
        >
          {image ? (
            <img src={image.preview} alt="Screenshot preview" className="preview" />
          ) : (
            <p>📷 Tap to choose a screenshot, or drag it here</p>
          )}
        </div>
        <input ref={fileRef} type="file" accept={TYPES.join(',')} hidden onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />
        {image && <button className="link-btn" onClick={() => setImage(null)}>Remove screenshot</button>}

        {error && <div className="error" role="alert">{error}</div>}

        <div className="row">
          <button className="primary" onClick={check} disabled={loading}>
            {loading ? (<><span className="spinner" /> Checking…</>) : 'Check'}
          </button>
          {(text || image || result) && !loading && <button className="secondary" onClick={clearAll}>Clear</button>}
        </div>
      </div>

      {result && <ResultCard result={result} />}
    </section>
  );
}
