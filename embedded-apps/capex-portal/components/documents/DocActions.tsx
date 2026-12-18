'use client';
import { useState } from 'react';
import { Button, useToast } from '@/components/ui';
import { isExcelFile, removeDocument, saveDocument, type CapexDocument } from '@/lib/documents';
import DocPreviewModal from './DocPreviewModal';

/** View (in-app popup, not a separate browser tab) + Download for one saved document. SAP's message is shown when it refuses. */
export default function DocActions({ doc, onRemoved }: { doc: CapexDocument; onRemoved?: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<CapexDocument | null>(null);
  const go = async (f: (d: CapexDocument) => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await f(doc); } catch (e) { toast(e instanceof Error ? e.message : 'The document could not be opened.', 'error'); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (busy || !window.confirm(`Remove ${doc.Filename}?`)) return;
    setBusy(true);
    try { await removeDocument(doc); toast('Attachment removed.', 'success'); onRemoved?.(); }
    catch (e) { toast(e instanceof Error ? e.message : 'The attachment could not be removed.', 'error'); }
    finally { setBusy(false); }
  };
  // Browsers have no built-in Excel viewer - opening an .xlsx/.xls blob just silently downloads
  // it, which looks like View is broken next to the real preview PDFs/images get. Tell the person
  // plainly instead of letting that confusing silent download happen (DocPreviewModal still shows
  // this same message for any other non-previewable type - doc/docx/msg/zip).
  const view = () => {
    if (isExcelFile(doc)) { toast('Excel files can\'t be previewed in the browser. Use Download instead.', 'warning'); return; }
    setPreview(doc);
  };
  return (
    <span className="inline-flex gap-1.5">
      <Button disabled={busy} onClick={view} aria-label={`View ${doc.Filename}`}>View</Button>
      <Button disabled={busy} onClick={() => go(saveDocument)} aria-label={`Download ${doc.Filename}`}>Download</Button>
      {onRemoved && <Button disabled={busy} onClick={remove} aria-label={`Remove ${doc.Filename}`}>Remove</Button>}
      <DocPreviewModal doc={preview} onClose={() => setPreview(null)} />
    </span>
  );
}
