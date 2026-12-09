'use client';
import React, { useState } from 'react';
import { useTms } from '../lib/store';
import { askConfirm } from '../lib/dialog';

/* Reverse / cancel a posting in SAP from the step that made it: a reason is required, "Check in SAP" tests it and keeps nothing, "Reverse in SAP" posts the reversal. */
export default function ReverseButton({ sin, type, label, warn, onDone, disabled, extra }: { sin: string; type: string; label: string; warn: string; onDone: () => void; disabled?: boolean; extra?: Record<string, unknown> }) {
  const t = useTms();
  const [open, setOpen] = useState(false), [reason, setReason] = useState(''), [wait, setWait] = useState(false);
  const run = async (test: boolean) => {
    if (!test && !(await askConfirm(`${warn} This posts a real reversal in SAP.`, { title: label, okLabel: 'Reverse in SAP', danger: true }))) return;
    setWait(true);
    try { const r = await t.cmd<{ message?: string }>({ type, sin, reason, test, ...(extra ?? {}) }); if (r) { t.toast(r.message || (test ? 'Check passed' : 'Reversed')); if (!test) { setOpen(false); setReason(''); onDone(); } } } finally { setWait(false); }
  };
  if (!open) return <button className="btn-ghost mt-1 !px-2 !py-0.5 text-xs" disabled={disabled} onClick={() => setOpen(true)}>{label}</button>;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <input className="input !w-64 !py-0.5 text-xs" placeholder="Reason (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
      <button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={wait || reason.trim().length < 5} onClick={() => void run(true)}>Check in SAP</button>
      <button className="btn-danger !px-2 !py-0.5 text-xs" disabled={wait || reason.trim().length < 5} onClick={() => void run(false)}>Reverse in SAP</button>
      <button className="btn-ghost !px-2 !py-0.5 text-xs" onClick={() => setOpen(false)}>Close</button>
    </div>
  );
}
