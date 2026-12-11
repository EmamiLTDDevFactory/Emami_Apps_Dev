'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import { fetchPoDraftPdf } from '../lib/paymentTrackingApi';
import { Banner, Button, Modal } from './ui';

/** Draft copy of a PO (the PO Approval app's printform) in an in-app preview with a Download
 * action. `usePoDraft` owns the fetch + modal state; render `draftModal` once per screen and call
 * `openDraft(ebeln)` from any row's button. */
export function usePoDraft() {
  const [loadingPo, setLoadingPo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ blobUrl: string; filename: string } | null>(null);
  const urlRef = useRef<string | null>(null);

  const close = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setPreview(null);
  }, []);
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  const openDraft = useCallback(async (ebeln: string) => {
    setError(null);
    setLoadingPo(ebeln);
    try {
      const blob = await fetchPoDraftPdf(ebeln);
      if (!blob) {
        setError(`No draft copy is available for PO ${ebeln} yet.`);
        return;
      }
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = URL.createObjectURL(blob);
      setPreview({ blobUrl: urlRef.current, filename: `PO_${ebeln}_draft.pdf` });
    } catch {
      setError(`Could not load the draft copy of PO ${ebeln}. Please try again or contact support.`);
    } finally {
      setLoadingPo(null);
    }
  }, []);

  const draftModal = preview ? <PoDraftModal blobUrl={preview.blobUrl} filename={preview.filename} onClose={close} /> : null;
  return { openDraft, loadingPo, error, clearError: () => setError(null), draftModal };
}

function PoDraftModal({ blobUrl, filename, onClose }: { blobUrl: string; filename: string; onClose: () => void }) {
  const download = () => {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  return (
    <Modal
      title={filename}
      subtitle="PO copy from SAP, as shown in PO Approval: draft until the PO is released, final after"
      onClose={onClose}
      size="xl"
      centered
      footer={<Button variant="primary" icon={Download} onClick={download}>Download</Button>}
    >
      <iframe src={blobUrl} title={filename} className="h-[70vh] w-full rounded-lg border border-border bg-appBg" />
    </Modal>
  );
}

/** The small "Draft copy" button used on PO rows. */
export function PoDraftButton({ ebeln, loading, onOpen }: { ebeln: string; loading: boolean; onOpen: (ebeln: string) => void }) {
  return (
    <Button size="sm" variant="secondary" icon={FileText} loading={loading} disabled={loading} onClick={() => onOpen(ebeln)}>
      Draft copy
    </Button>
  );
}


/** One PO-copy viewer for the whole app: Shell mounts it once, any screen can drop a `PoCopyButton`
 * next to a PO number without carrying its own modal or error state. */
const PoCopyContext = createContext<{ open: (ebeln: string) => void; loadingPo: string | null } | null>(null);

export function PoCopyProvider({ children }: { children: React.ReactNode }) {
  const d = usePoDraft();
  return (
    <PoCopyContext.Provider value={{ open: d.openDraft, loadingPo: d.loadingPo }}>
      {children}
      {d.draftModal}
      {d.error && (
        <div className="fixed inset-x-0 top-3 z-[60] mx-auto w-[min(520px,calc(100vw-24px))]">
          <Banner type="error" onClose={d.clearError}>{d.error}</Banner>
        </div>
      )}
    </PoCopyContext.Provider>
  );
}

/** Small icon button that opens the PO's draft/final copy (PDF) in the shared preview. */
export function PoCopyButton({ ebeln }: { ebeln: string | null | undefined }) {
  const ctx = useContext(PoCopyContext);
  const po = (ebeln || '').trim();
  if (!ctx || !po) return null;
  const busy = ctx.loadingPo === po;
  return (
    <button
      type="button"
      title={`View PO ${po} copy (draft / final)`}
      aria-label={`View PO copy for PO ${po}`}
      disabled={busy}
      onClick={(e) => { e.stopPropagation(); ctx.open(po); }}
      className="ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md align-middle text-rust hover:bg-rust/10 disabled:opacity-60"
    >
      {busy ? <Loader2 size={12} className="animate-spin" /> : <FileText size={13} />}
    </button>
  );
}
