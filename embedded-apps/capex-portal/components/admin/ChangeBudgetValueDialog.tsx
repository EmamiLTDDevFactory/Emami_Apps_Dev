'use client';
import { useState } from 'react';
import { Button, Field, Input, TextArea, useAction, useToast } from '@/components/ui';
import { sanitizeAmountInput } from '@/lib/format';
import ConfirmModal from '@/components/approvals/ConfirmModal';
import { act } from '@/components/approvals/actions';

/**
 * ChangeBudgetValue (EDSK9B0F51, 2026-12-17 handoff §3): admin only, APPROVED budgets only. SAP
 * refuses below committed + spent + carried, and moves the pool block when the budget points to one
 * - both enforced server-side, not re-derived here.
 */
export default function ChangeBudgetValueDialog({ budgetId, currentAmount, onDone }: {
  budgetId: string; currentAmount: string; onDone: () => void;
}) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [amountErr, setAmountErr] = useState('');
  const [reasonErr, setReasonErr] = useState('');

  const start = () => { setAmount(currentAmount); setReason(''); setAmountErr(''); setReasonErr(''); setOpen(true); };

  const confirm = async () => {
    const ae = Number(amount) > 0 ? '' : 'Enter an amount greater than zero.';
    const re = reason.trim() ? '' : 'A reason is required.';
    setAmountErr(ae); setReasonErr(re);
    if (ae || re) return;
    const msg = await run(async () => {
      await act('ChangeBudgetValue', { BudgetId: budgetId, NewAmount: amount, Reason: reason.trim() });
      return `${budgetId}'s value has been changed.`;
    });
    if (msg === undefined) return;
    setOpen(false);
    toast(msg, 'success');
    onDone();
  };

  return (
    <>
      <Button onClick={start}>Change value</Button>
      <ConfirmModal open={open} title={`Change ${budgetId}'s amount`} confirmLabel="Save" busy={busy} onConfirm={confirm} onClose={() => setOpen(false)}>
        <Field label="New amount (₹) *" error={amountErr}>
          <Input type="text" inputMode="decimal" value={amount} onChange={(e) => { setAmount(sanitizeAmountInput(e.target.value)); if (amountErr) setAmountErr(''); }} />
        </Field>
        <Field label="Reason *" error={reasonErr}>
          <TextArea rows={3} value={reason} onChange={(e) => { setReason(e.target.value); if (reasonErr) setReasonErr(''); }} placeholder="Why is this amount changing?" />
        </Field>
        <p className="mt-2 text-[12px] text-sap-muted">Cannot go below what is already committed, spent and carried. If this budget draws from a common pool, the pool's blocked amount moves with it.</p>
      </ConfirmModal>
    </>
  );
}
