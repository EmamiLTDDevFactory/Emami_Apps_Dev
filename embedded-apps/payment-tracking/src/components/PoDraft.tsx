'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { fetchPoDraftPdf } from '../lib/paymentTrackingApi';
import { Button, Modal } from './ui';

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
      subtitle="Draft copy of the PO, as shown in PO Approval"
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
