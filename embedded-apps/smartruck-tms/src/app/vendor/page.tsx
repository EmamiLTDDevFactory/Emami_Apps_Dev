'use client';

import React, { useState } from 'react';
import { useTms } from '../../lib/store';
import TripPanel from '../../components/TripPanel';
import { Card, Kpi, Modal, PageHead, Pill, StatusPill, Table, Tabs, fmtDT, inr, rateText } from '../../components/ui';
import { PendingRequests, RequestHistory } from '../../components/indent/VendorRequests';
import { vendorView } from '../../lib/indentModel';
import { carrierLabel } from '../../lib/labels';
import type { Indent, IndentItem } from '../../lib/types';
import { askText } from '../../lib/dialog';

const TABS = ['Indent inbox', 'My trips', 'Invoices'] as const;

/** The carrier's own workspace: offers addressed to them, and the trips they run. Staff see the same lists for a chosen carrier (read only here). */
export default function VendorPortal() {
  const t = useTms();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Indent inbox');
  const [open, setOpen] = useState('');
  const vendor = t.me.roles.includes('Carrier Vendor');
  const city = (id: string) => t.db.locs.find((l) => l.id === id)?.city ?? id;
  // legacy single-offer indents (no items) keep the Accept / Reject cards
  const indents = (t.db.indents ?? []).filter((i) => !i.items?.length && i.status === 'Open' && i.offers.some((o) => o.response === 'Pending'));
  // Phase 1 items: a transporter sees only the items addressed to its own carrier (the server already filters; this makes demo mode behave the same). Staff see all pending items read-only.
  const own: Indent[] = vendor ? vendorView(t.db.indents ?? [], t.me.carrierId) : (t.db.indents ?? []).filter((i) => i.items?.length);
  const entries = own.flatMap((i) => (i.items ?? []).map((item: IndentItem) => ({ indent: i, item })));
  const pendingItems = entries.filter((e) => e.item.status === 'Pending');
  const answered = entries.filter((e) => e.item.status !== 'Pending');
  const trips = t.db.shipments.filter((s) => s.indentId && (!vendor || s.carrierId === t.me.carrierId));
  const invs = t.db.invoices.filter((i) => i.invoiceNo && (!vendor || i.carrierId === t.me.carrierId));

  const respond = async (id: string, response: 'accept' | 'reject') => {
    let reason: string | undefined;
    if (response === 'reject') { reason = (await askText('Reason for rejecting (required)', { title: 'Reject indent', required: true, okLabel: 'Reject' })) ?? ''; if (!reason.trim()) return; }
    const r = await t.cmd({ type: 'vendorRespond', id, response, reason });
    if (r) t.toast(response === 'accept' ? 'Indent accepted — assign a vehicle under My trips' : 'Indent rejected');
  };
  return (
    <div className="space-y-4">
      <PageHead title="Vendor Portal" sub={vendor ? carrierLabel(t.db.carriers.find((c) => c.id === t.me.carrierId) ?? t.db.carriers[0]) : 'Carrier view'} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Requests waiting" value={indents.length + pendingItems.length} tone="amber" /><Kpi label="Need a vehicle" value={trips.filter((s) => s.status === 'Accepted').length} tone="red" />
        <Kpi label="In transit" value={trips.filter((s) => s.status === 'In Transit').length} tone="blue" /><Kpi label="POD / invoice due" value={trips.filter((s) => s.status === 'Completed' && !invs.some((i) => i.sin === s.sin)).length + trips.filter((s) => s.receipt && !s.pod).length} tone="violet" />
      </div>
      <Tabs tabs={TABS} value={tab} onChange={setTab} counts={{ 'Indent inbox': indents.length + pendingItems.length }} />
      {tab === 'Indent inbox' && <div className="space-y-4">
        <div><h2 className="mb-2 text-sm font-extrabold">Pending requests</h2><PendingRequests entries={pendingItems} editable={vendor} /></div>
        {indents.length > 0 && <div className="grid gap-3 md:grid-cols-2">{indents.map((i) => { const o = i.offers.find((x) => x.response === 'Pending')!; return (
        <Card key={i.id} title={`${city(i.fromLocId)} → ${city(i.toLocId)}`} right={<Pill tone="amber">Reply by {fmtDT(o.expiresAt)}</Pill>}>
          <div className="space-y-1 text-sm"><div><b>{i.vehicleType}</b> · {i.material} {i.qty} MT</div><div>Needed {fmtDT(i.requiredAt)}</div><div>Rate <b>{rateText(o)}</b>{o.per === 'KG' ? <span className="hint"> (≈ {inr(o.rate * i.qty * 1000)} on {i.qty} MT)</span> : null}</div></div>
          {vendor && <div className="mt-3 flex gap-2"><button className="btn-success" onClick={() => void respond(i.id, 'accept')}>Accept</button><button className="btn-danger" onClick={() => void respond(i.id, 'reject')}>Reject</button></div>}
        </Card>); })}</div>}
        <RequestHistory entries={answered} />
      </div>}
      {tab === 'My trips' && <Card pad={false}><Table rows={trips} rowKey={(s) => s.sin} onRow={(s) => setOpen(s.sin)} empty="No trips yet" cols={[
        { h: 'Trip', r: (s) => <b>{s.sin}</b> }, { h: 'Lane', r: (s) => `${city(s.fromLocId)} → ${city(s.toLocId)}` }, { h: 'Vehicle', r: (s) => s.vehicleNo }, { h: 'Status', r: (s) => <StatusPill s={s.status} /> },
        { h: 'Next step', r: (s) => s.status === 'Accepted' ? 'Assign vehicle' : s.status === 'Assigned' ? (s.loading ? (['NotNeeded', 'Approved'].includes(s.loading.approval) ? 'Depart' : 'Waiting for approval') : 'Waiting for loading check') : s.status === 'In Transit' ? 'Tracking' : s.receipt && !s.pod ? 'Upload POD' : s.pod && !invs.some((i) => i.sin === s.sin) ? 'Submit invoice' : '' },
        { h: 'ETA', r: (s) => (s.etaAt ? fmtDT(s.etaAt) : '—') },
      ]} /></Card>}
      {tab === 'Invoices' && <Card pad={false}><Table rows={invs} rowKey={(i) => i.id} empty="No invoices yet" cols={[
        { h: 'Invoice', r: (i) => <b>{i.invoiceNo}</b> }, { h: 'Trip', r: (i) => i.sin }, { h: 'Amount', r: (i) => inr(i.amount), align: 'right' }, { h: 'Variance', r: (i) => `${i.variancePct}%` },
        { h: 'Review', r: (i) => <Pill tone={i.review === 'Under Review' ? 'amber' : i.review === 'Rejected' ? 'red' : 'green'}>{i.review}</Pill> }, { h: 'Status', r: (i) => <StatusPill s={i.status} /> },
      ]} /></Card>}
      {open && (() => { const s = trips.find((x) => x.sin === open); return s ? <Modal wide title={`Trip ${s.sin}`} onClose={() => setOpen('')}><TripPanel s={s} /></Modal> : null; })()}
    </div>
  );
}
