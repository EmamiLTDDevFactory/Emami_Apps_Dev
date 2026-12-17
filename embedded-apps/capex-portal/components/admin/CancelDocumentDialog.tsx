'use client';
import { useState } from 'react';
import { Button, Field, TextArea, useAction, useToast } from '@/components/ui';
import ConfirmModal from '@/components/approvals/ConfirmModal';
import { act } from '@/components/approvals/actions';

/**
 * CancelDocument (EDSK9B0F51, 2026-12-17 handoff §3): a DRAFT is really deleted; any other status
 * becomes CANCELLED and the record is kept. Reason is mandatory. SAP refuses when dependents exist
 * (CPEs under a budget, budgets pointing to it, an internal order or SAP rows, a PO/PR on a CPE, or
 * a CAPITALIZED/COMPLETED CPE) - its message names the cause, shown as is.
 */
export default function CancelDocumentDialog({ docType, docId, isDraft, onDone }: {
  docType: 'BUD' | 'CPE'; docId: string; isDraft: boolean; onDone: () => void;
}) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');

  const start = () => { setReason(''); setErr(''); setOpen(true); };

  const confirm = async () => {
    if (!reason.trim()) { setErr('A reason is required.'); return; }
    const msg = await run(async () => {
      await act('CancelDocument', { DocType: docType, DocId: docId, Reason: reason.trim() });
      return isDraft ? `${docId} deleted.` : `${docId} cancelled.`;
    });
    if (msg === undefined) return;
    setOpen(false);
    toast(msg, 'success');
    onDone();
  };

  return (
    <>
      <Button variant="danger" onClick={start}>{isDraft ? 'Delete draft' : 'Cancel'}</Button>
      <ConfirmModal open={open} title={isDraft ? `Delete draft ${docId}` : `Cancel ${docId}`} confirmLabel={isDraft ? 'Delete' : 'Cancel document'} danger busy={busy} onConfirm={confirm} onClose={() => setOpen(false)}>
        <Field label="Reason *" error={err}>
          <TextArea rows={3} value={reason} onChange={(e) => { setReason(e.target.value); if (err) setErr(''); }} placeholder={isDraft ? 'Why is this draft being deleted?' : 'Why is this document being cancelled?'} />
        </Field>
        <p className="mt-2 text-[12px] text-sap-muted">
          {isDraft ? 'A draft is permanently deleted - this cannot be undone.'
            : 'SAP refuses this if the document has dependents (linked CPEs, budgets, a PO/PR, or it is already capitalised/completed) - the message will say which.'}
        </p>
      </ConfirmModal>
    </>
  );
}
