'use client';
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { liveApi, type MyTask } from '../../lib/liveApi';
import { useTms } from '../../lib/store';
import { Card, PageHead, Pill } from '../../components/ui';
import { TableWrap, Td, Th } from '../../components/dp/common';
import InvoiceCheck from '../../components/InvoiceCheck';
import { inr } from '../../components/ui';

/* My Tasks: the step of every created PO that is waiting for this user's role (role-wise flow). Depot roles see only their plants. */
const WHERE: Record<string, { href: string; text: string }> = {
  po: { href: '/distribution-planning/', text: 'Distribution Planning' }, mail: { href: '/distribution-planning/', text: 'Distribution Planning' },
  indent: { href: '/indents/', text: 'Indents' }, truck: { href: '/indents/', text: 'Indents' },
  obd: { href: '/shipments/', text: 'Shipments' }, shipment: { href: '/shipments/', text: 'Shipments' }, invoice: { href: '/shipments/', text: 'Shipments' },
  transit: { href: '/monitoring/', text: 'On-road Monitoring' }, delivered: { href: '/shipments/', text: 'Shipments' }, cost: { href: '/shipments/', text: 'Shipments' }, migo: { href: '/shipments/', text: 'Shipments' },
  tinv: { href: '/vehicle-invoices/', text: 'Vehicle Invoices' },
};
const TONE: Record<string, string> = { planner: 'violet', sender: 'blue', receiver: 'teal', transporter: 'amber', approver: 'gray' };

export default function Page() {
  const t = useTms();
  const [rows, setRows] = useState<MyTask[] | null>(null), [err, setErr] = useState(''), [plants, setPlants] = useState<string[]>([]), [by, setBy] = useState<string>('');
  const load = useCallback(() => { setErr(''); liveApi.planTasks().then((r) => { setRows(r.tasks); setPlants(r.plants); }).catch((e: Error) => { setErr(e.message); setRows([]); }); }, []);
  useEffect(() => { load(); }, [load]);
  const steps = [...new Map((rows ?? []).map((r) => [r.step, r.label])).entries()];
  const shown = (rows ?? []).filter((r) => !by || r.step === by);
  return (
    <div className="space-y-3">
      <PageHead title="My Tasks" sub="The step waiting for your role on each PO" right={<button className="btn-ghost" onClick={load}>Refresh</button>} />
      {!t.can('tasks.view') && <div className="card p-3 text-sm text-inkSoft">Your role has no task list.</div>}
      {err && <div className="card border-red p-3 text-sm text-red">{err}</div>}
      {plants.length > 0 && <div className="text-xs text-inkSoft">Your plants: <b>{plants.join(', ')}</b></div>}
      {steps.length > 1 && <div className="flex flex-wrap gap-1.5"><button onClick={() => setBy('')} className={`rounded-full border px-3 py-1 text-xs font-bold ${!by ? 'border-rust bg-rust/10 text-rust' : 'border-border text-inkSoft'}`}>All ({rows?.length})</button>
        {steps.map(([k, l]) => <button key={k} onClick={() => setBy(k)} className={`rounded-full border px-3 py-1 text-xs font-bold ${by === k ? 'border-rust bg-rust/10 text-rust' : 'border-border text-inkSoft'}`}>{l} ({rows?.filter((r) => r.step === k).length})</button>)}</div>}
      {t.can('invoice.review') && !t.me.roles.includes('Carrier Vendor') && (() => { const inv = t.db.invoices.filter((i) => i.invoiceNo && i.status === 'Pending (Logistics)' && !i.check); return inv.length > 0 && (
        <Card title={`Invoices to check (${inv.length})`}><div className="space-y-3">{inv.map((i) => <div key={i.id}><div className="mb-1 text-xs font-bold text-inkSoft">{i.invoiceNo} · trip {i.sin} · {i.vehicleNo} · {inr(i.amount)}</div><InvoiceCheck inv={i} /></div>)}</div></Card>); })()}
      <Card pad={false}>
        <TableWrap max="70vh"><thead><tr><Th>Plan</Th><Th>Date</Th><Th>PO</Th><Th>From</Th><Th>To</Th><Th>Waiting step</Th><Th>Status</Th><Th>Owner</Th><Th /></tr></thead><tbody>
          {shown.map((r) => <tr key={`${r.planId}-${r.poKey}`}>
            <Td><b>#{r.planId}</b>{r.planName ? ` · ${r.planName}` : ''}</Td><Td>{r.planDate}</Td><Td>{r.poNumber || '—'}</Td><Td><b>{r.from}</b></Td><Td><b>{r.to}</b></Td><Td><b>{r.label}</b></Td><Td className="text-inkSoft">{r.detail}{r.trips && r.trips.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{r.trips.map((x) => <span key={x.sin} className="rounded-full bg-appBg px-2 py-0.5 text-[11px] font-bold text-ink" title={`${x.done} of ${x.total} sender steps done`}>{x.vehicleNo || x.sin} · {x.done}/{x.total} · next: {x.next}</span>)}</div>}</Td>
            <Td><Pill tone={TONE[r.owner] ?? 'gray'}>{r.ownerLabel}</Pill></Td>
            <Td>{WHERE[r.step] && <Link className="btn-ghost !px-2 !py-0.5 !text-xs" href={WHERE[r.step].href}>Open {WHERE[r.step].text}</Link>}</Td></tr>)}
        </tbody></TableWrap>
        {rows && shown.length === 0 && !err && <div className="p-4 text-sm text-inkSoft">Nothing is waiting for you.</div>}
        {rows === null && <div className="p-4 text-sm text-inkSoft">Loading…</div>}
      </Card>
    </div>
  );
}
