'use client';
import React, { useState } from 'react';
import { useTms } from '../lib/store';
import { Pill, inr } from './ui';
import type { Invoice } from '../lib/types';

/* HO Invoice Approver: check a freight invoice against the costing (tolerance), decide with a comment, then prepare the mail to P2P with the invoice attached.
   The mail is only prepared (shown below), never sent from here. The server re-computes the costing at the time of the check. */
export default function InvoiceCheck({ inv }: { inv: Invoice }) {
  const t = useTms();
  const [comment, setComment] = useState(''), [busy, setBusy] = useState(false);
  const can = t.can('invoice.review') && !t.me.roles.includes('Carrier Vendor');
  const go = async (c: Record<string, unknown>, ok: string) => { setBusy(true); try { const r = await t.cmd(c); if (r !== undefined) t.toast(ok); } finally { setBusy(false); } };
  const tol = t.db.settings?.invoiceTolerancePct ?? 2;
  return (
    <div className="space-y-2 rounded-xl border border-border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2"><b>Check against costing</b>
        {inv.check ? <Pill tone={inv.check.decision === 'Approved' ? 'green' : 'red'}>{inv.check.decision}</Pill> : <Pill tone="amber">Not checked</Pill>}</div>
      <div className="grid gap-2 text-xs md:grid-cols-4">
        <div><div className="font-bold text-inkSoft">Invoice</div>{inr(inv.amount)}</div>
        <div><div className="font-bold text-inkSoft">Costing ({inv.check?.basis ?? inv.basis})</div>{inr(inv.check?.expected ?? inv.expected ?? 0)}</div>
        <div><div className="font-bold text-inkSoft">Variance</div>{inv.check?.variancePct ?? inv.variancePct}%</div>
        <div><div className="font-bold text-inkSoft">Tolerance</div>±{inv.check?.tolerancePct ?? tol}% · <Pill tone={(inv.check ? inv.check.withinTolerance : Math.abs(inv.variancePct ?? 0) <= tol) ? 'green' : 'red'}>{(inv.check ? inv.check.withinTolerance : Math.abs(inv.variancePct ?? 0) <= tol) ? 'within' : 'outside'}</Pill></div>
      </div>
      {inv.check && <div className="text-xs text-inkSoft">{inv.check.by}: {inv.check.comment}</div>}
      {!inv.check && can && inv.status === 'Pending (Logistics)' && <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-md" placeholder="Comment (required)" value={comment} onChange={(e) => setComment(e.target.value)} />
        <button className="btn-success" disabled={busy || comment.trim().length < 5} onClick={() => void go({ type: 'checkFreightInvoice', id: inv.id, decision: 'approve', comment }, 'Invoice checked')}>Approve</button>
        <button className="btn-danger" disabled={busy || comment.trim().length < 5} onClick={() => void go({ type: 'checkFreightInvoice', id: inv.id, decision: 'reject', comment }, 'Invoice rejected')}>Reject</button></div>}
      {inv.check?.decision === 'Approved' && can && !inv.p2p?.sent && <button className="btn-primary" disabled={busy} onClick={() => void go({ type: 'preparePaymentMail', id: inv.id }, 'Mail to P2P prepared (not sent)')}>{inv.p2p ? 'Prepare the mail again' : 'Prepare mail to P2P'}</button>}
      {inv.p2p && <details className="text-xs"><summary className="cursor-pointer font-bold text-inkSoft">Mail to {inv.p2p.to || 'P2P (no mailbox set)'} — prepared, not sent{inv.fileId ? ' · invoice attached' : ''}</summary><pre className="mt-1 whitespace-pre-wrap rounded-lg bg-appBg p-2 font-sans">{inv.p2p.subject}{'\n\n'}{inv.p2p.text}</pre></details>}
    </div>
  );
}
