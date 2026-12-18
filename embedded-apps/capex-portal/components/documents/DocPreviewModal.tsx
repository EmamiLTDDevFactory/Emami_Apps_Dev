'use client';
import { useEffect, useState } from 'react';
import { Button, Modal } from '@/components/ui';
import { downloadDocument, previewKind, saveDocument, type CapexDocument } from '@/lib/documents';

/**
 * In-app PDF/image preview (was `window.open(url, '_blank')` - a separate Chrome tab, not a popup
 * in the app). Fetches the same blob `openDocument` used to hand to the browser tab and renders it
 * inline instead; object URL is revoked on close/unmount so it doesn't leak across repeated opens.
 */
export default function DocPreviewModal({ doc, onClose }: { doc: CapexDocument | null; onClose: () => void }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!doc) { setUrl(''); setError(''); return; }
    let live = true;
    downloadDocument(doc).then((blob) => {
      if (!live) return;
      setUrl(URL.createObjectURL(blob));
    }).catch((e) => { if (live) setError(e instanceof Error ? e.message : 'The document could not be opened.'); });
    return () => { live = false; };
  }, [doc]);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  if (!doc) return null;
  const kind = previewKind(doc);

  return (
    <Modal open={!!doc} wide title={doc.Filename} onClose={onClose}
      footer={<Button onClick={() => void saveDocument(doc)}>Download</Button>}>
      {error ? (
        <p className="text-[13px] text-red-600">{error}</p>
      ) : !url ? (
        <p className="text-[13px] text-sap-muted">Loading preview…</p>
      ) : kind === 'image' ? (
        <img src={url} alt={doc.Filename} className="mx-auto max-h-[75vh] max-w-full object-contain" />
      ) : kind === 'pdf' ? (
        <iframe src={url} title={doc.Filename} className="h-[75vh] w-full rounded-lg border border-sap-line" />
      ) : (
        <p className="text-[13px] text-sap-muted">This file type can&apos;t be previewed in the browser. Use Download instead.</p>
      )}
    </Modal>
  );
}
