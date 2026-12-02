'use client';

import { useEffect, useRef, useState } from 'react';
import { fetchCrsFile } from '@/lib/phApi';

const EXT: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  txt: 'text/plain', csv: 'text/plain', log: 'text/plain',
};

/** Type to preview with: the file extension first (SAP keeps a short mime type), else the stored mime type. Only types that cannot run code. */
const previewType = (name: string, type: string): string => {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  const t = EXT[ext] ?? String(type || '').toLowerCase().split(';')[0];
  return t === 'application/pdf' || /^image\/(png|jpe?g|gif|webp)$/.test(t) || t === 'text/plain' ? t : '';
};

function toBlob(b64: string, type: string): Blob {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: type || 'application/octet-stream' });
}

/** Preview of the document attached to a CRS request (read from SAP on demand). PDF, image and text show inline; other types can be downloaded. */
export default function AttachmentPreview({ transId, name, type }: { transId: string; name: string; type: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [kind, setKind] = useState('');
  const blobRef = useRef('');

  useEffect(() => () => { if (blobRef.current) URL.revokeObjectURL(blobRef.current); }, []);
  useEffect(() => { setState('idle'); setUrl(''); setText(''); }, [transId]);

  async function load() {
    setState('loading'); setError('');
    try {
      const f = await fetchCrsFile(transId);
      const pt = previewType(f.name || name, f.type || type);
      const blob = toBlob(f.data, pt || f.type || type);
      if (blobRef.current) URL.revokeObjectURL(blobRef.current);
      blobRef.current = URL.createObjectURL(blob);
      setKind(pt);
      setUrl(blobRef.current);
      setText(pt === 'text/plain' ? (await blob.text()).slice(0, 20000) : '');
      setState('ready');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The document could not be loaded.');
      setState('error');
    }
  }

  return (
    <div className="att-preview">
      {state !== 'ready' && (
        <button type="button" className="btn btn-ghost btn-sm" disabled={state === 'loading'} onClick={load}>
          {state === 'loading' ? 'Loading…' : 'Preview'}
        </button>
      )}
      {state === 'error' && <p className="err small" role="alert">{error}</p>}
      {state === 'ready' && (
        <>
          {kind === 'application/pdf' && <iframe title={`Preview of ${name}`} src={url} sandbox="" style={{ width: '100%', height: 480, border: '1px solid var(--line, #e3e7ef)', borderRadius: 8 }} />}
          {kind.startsWith('image/') && /* eslint-disable-next-line @next/next/no-img-element */ <img alt={name} src={url} style={{ maxWidth: '100%', maxHeight: 480, border: '1px solid var(--line, #e3e7ef)', borderRadius: 8 }} />}
          {kind === 'text/plain' && <pre style={{ maxHeight: 360, overflow: 'auto', whiteSpace: 'pre-wrap', border: '1px solid var(--line, #e3e7ef)', borderRadius: 8, padding: 10 }}>{text}</pre>}
          {!kind && <p className="muted small">This file type has no inline preview.</p>}
          <p style={{ marginTop: 6 }}>
            <a className="btn btn-ghost btn-sm" href={url} download={name}>Download</a>{' '}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setState('idle'); setUrl(''); }}>Hide</button>
          </p>
        </>
      )}
    </div>
  );
}
