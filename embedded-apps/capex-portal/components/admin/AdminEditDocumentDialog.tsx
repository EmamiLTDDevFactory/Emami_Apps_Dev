'use client';
import { useState } from 'react';
import { Button, Field, Input, Select, TextArea, useAction, useToast } from '@/components/ui';
import ConfirmModal from '@/components/approvals/ConfirmModal';
import { act } from '@/components/approvals/actions';
import type { Option } from '@/components/budget/logic';

export interface AdminEditFields {
  title: string; category: string; classification: string; department: string; targetDate: string;
  /** BUD only */
  justification?: string; expectedBenefit?: string;
  /** CPE only */
  specs?: string; terms?: string; deliveryWeeks?: string; nonl1Justif?: string;
}

/**
 * AdminEditDocument (EDSK9B0F51, 2026-12-17 handoff §3.2): admin only, any status except CANCELLED.
 * Only the JSON keys the doc names are accepted - title/category/classification/department/
 * targetDate (both types), justification/expectedBenefit (BUD only), specs/terms/deliveryWeeks/
 * nonl1Justif (CPE only). Amount and type cannot be edited here. Only fields that actually changed
 * from their starting value are sent, per the doc's "only filled JSON fields change".
 */
export default function AdminEditDocumentDialog({ docType, docId, initial, categories, classifications, departments, onDone }: {
  docType: 'BUD' | 'CPE'; docId: string; initial: AdminEditFields;
  categories: Option[]; classifications: Option[]; departments: Option[]; onDone: () => void;
}) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<AdminEditFields>(initial);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');

  const start = () => { setF(initial); setReason(''); setErr(''); setOpen(true); };
  const set = <K extends keyof AdminEditFields>(k: K, v: AdminEditFields[K]) => setF((d) => ({ ...d, [k]: v }));

  const confirm = async () => {
    if (!reason.trim()) { setErr('A reason is required.'); return; }
    const changed: Record<string, string> = {};
    (Object.keys(f) as (keyof AdminEditFields)[]).forEach((k) => {
      const v = f[k];
      if (v !== undefined && v !== (initial[k] ?? '')) changed[k] = v;
    });
    if (!Object.keys(changed).length) { setErr('Change at least one field before saving.'); return; }
    const msg = await run(async () => {
      await act('AdminEditDocument', { DocType: docType, DocId: docId, Json: JSON.stringify(changed), Reason: reason.trim() });
      return `${docId} updated.`;
    });
    if (msg === undefined) return;
    setOpen(false);
    toast(msg, 'success');
    onDone();
  };

  return (
    <>
      <Button onClick={start}>Admin edit</Button>
      <ConfirmModal open={open} title={`Admin edit ${docId}`} confirmLabel="Save" busy={busy} onConfirm={confirm} onClose={() => setOpen(false)}>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
          <Field label="Title"><Input value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
          <Field label="Category">
            <Select value={f.category} onChange={(e) => set('category', e.target.value)}>
              {!categories.some((o) => o.key === f.category) && <option value={f.category}>{f.category}</option>}
              {categories.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
            </Select>
          </Field>
          <Field label="Classification">
            <Select value={f.classification} onChange={(e) => set('classification', e.target.value)} disabled={classifications.length === 0}>
              <option value="">{classifications.length ? 'Select…' : 'Not configured'}</option>
              {classifications.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
            </Select>
          </Field>
          <Field label="Department">
            <Select value={f.department} onChange={(e) => set('department', e.target.value)} disabled={departments.length === 0}>
              <option value="">{departments.length ? 'Select…' : 'Not configured'}</option>
              {departments.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
            </Select>
          </Field>
          <Field label="Target completion date"><Input type="date" value={f.targetDate} onChange={(e) => set('targetDate', e.target.value)} /></Field>
          {docType === 'BUD' && (
            <>
              <Field label="Justification"><TextArea rows={3} value={f.justification || ''} onChange={(e) => set('justification', e.target.value)} /></Field>
              <Field label="Expected Benefit"><TextArea rows={2} value={f.expectedBenefit || ''} onChange={(e) => set('expectedBenefit', e.target.value)} /></Field>
            </>
          )}
          {docType === 'CPE' && (
            <>
              <Field label="Specifications"><TextArea rows={3} value={f.specs || ''} onChange={(e) => set('specs', e.target.value)} /></Field>
              <Field label="Terms & conditions"><TextArea rows={2} value={f.terms || ''} onChange={(e) => set('terms', e.target.value)} /></Field>
              <Field label="Delivery (weeks)"><Input type="number" inputMode="numeric" min="0" value={f.deliveryWeeks || ''} onChange={(e) => set('deliveryWeeks', e.target.value)} /></Field>
              <Field label="Non-L1 justification"><TextArea rows={2} value={f.nonl1Justif || ''} onChange={(e) => set('nonl1Justif', e.target.value)} /></Field>
            </>
          )}
          <Field label="Reason *" error={err}>
            <TextArea rows={2} value={reason} onChange={(e) => { setReason(e.target.value); if (err) setErr(''); }} placeholder="Why is this being changed?" />
          </Field>
          <p className="text-[12px] text-sap-muted">Amount and type cannot be edited here. Only the fields you actually change are sent.</p>
        </div>
      </ConfirmModal>
    </>
  );
}
