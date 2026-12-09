'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi } from '../lib/liveApi';
import { useTms } from '../lib/store';
import { Card, Pill } from './ui';
import { askConfirm } from '../lib/dialog';
import Link from 'next/link';
import ReverseButton from './ReverseButton';
import type { Shipment } from '../lib/types';

/* Sender depot checklist of one trip, in working order: truck, OBD, shipment + costing, load plan and check, invoice, e-way bill, goods issue, dispatch notice to the transporter.
   The server works the steps out (backend/tmsSenderFlow.js); the work itself is done in the cards below. The notice is only prepared, never sent from here. */
const MARK = { done: '✓', active: '●', todo: '○' } as const;
const TONE = { done: 'bg-green/10 text-green', active: 'bg-amber/10 text-amber', todo: 'bg-appBg text-inkSoft' } as const;

export default function SenderChecklist({ s, busy }: { s: Shipment; busy: boolean }) {
  const t = useTms();
  const [steps, setSteps] = useState<{ key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }[] | null>(null);
  const [wait, setWait] = useState(false);
  const [reason, setReason] = useState('');
  const [hand, setHand] = useState({ inv: '', ewb: '', valid: '' });
  const [pricing, setPricing] = useState('');
  const stamp = `${s.status}|${s.vehicleNo}|${s.log?.length ?? 0}|${s.invoices?.length ?? 0}|${s.transporterNotice?.preparedAt ?? ''}`;
  const load = useCallback(() => { liveApi.tripSteps(s.sin).then((r) => setSteps(r.steps)).catch(() => setSteps(null)); }, [s.sin]);
  useEffect(() => { if (!busy) load(); }, [load, busy, stamp]);
  if (!steps) return null;
  const done = steps.filter((x) => x.state === 'done').length;
  const ok = (k: string) => steps.find((x) => x.key === k)?.state === 'done';
  /* Check in SAP runs SAP's own checks and keeps nothing; Create posts the document. Same commands as the SAP steps card below. */
  const check = async (type: string) => { setWait(true); try { const r = await t.cmd<{ message?: string }>({ type, sin: s.sin, test: true }); if (r) t.toast(r.message || 'Check passed'); } finally { setWait(false); } };
  const create = async (type: string, label: string) => { if (!(await askConfirm(`${label} in SAP now? This posts a real document.`, { title: `${label} in SAP`, okLabel: 'Create in SAP' }))) return; setWait(true); try { const r = await t.cmd({ type, sin: s.sin }); if (r !== undefined) t.toast(`${label}: done`); load(); } finally { setWait(false); } };
  const off = busy || wait, can = t.can('trip.manage');
  const costing = async (phase: 'pre' | 'post', test: boolean) => { setWait(true); try { const r = await t.cmd<{ message?: string }>({ type: 'shipmentCosting', sin: s.sin, phase, pricingProcedure: pricing || s.shipCost?.pricing, test }); if (r) { t.toast(r.message || (test ? 'Check passed' : 'Done')); if (!test) load(); } } finally { setWait(false); } };
  const sap = (type: string, label: string, enabled: boolean, why: string) => (
    <div className="mt-1 flex flex-wrap items-center gap-2"><button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={off || !enabled} onClick={() => void check(type)}>Check in SAP</button><button className="btn-primary !px-2 !py-0.5 text-xs" disabled={off || !enabled} onClick={() => void create(type, label)}>Create</button>{!enabled && <span className="hint">{why}</span>}</div>);
  const prepare = async () => { setWait(true); try { const r = await t.cmd({ type: 'intimateTransporter', sin: s.sin }); if (r !== undefined) t.toast('Dispatch notice prepared (not sent)'); load(); } finally { setWait(false); } };
  return (
    <Card title="Sender depot checklist" right={<Pill tone={done === steps.length ? 'green' : 'amber'}>{done}/{steps.length}</Pill>}>
      <ol className="grid gap-1.5 md:grid-cols-2">
        {steps.map((x, k) => <li key={x.key} className={`rounded-lg px-2.5 py-1.5 text-xs ${TONE[x.state]}`}>
          <b>{MARK[x.state]} {k + 1}. {x.label}</b><div className="font-normal opacity-90">{x.detail}</div>
          {can && x.state === 'done' && x.key === 'pgi' && !s.departedAt && !['In Transit', 'At Delivery', 'Completed'].includes(s.status) && <ReverseButton sin={s.sin} type="reversePgi" label="Reverse goods issue" warn="Reverse the goods issue of this truck's OBD(s)?" onDone={load} disabled={off || !!s.billing?.number || !!s.shipCost?.post} />}
          {can && x.state === 'done' && x.key === 'pgi' && !!s.billing?.number && <div className="mt-1 hint">Cancel the invoice first.</div>}
          {can && x.state === 'done' && x.key === 'invoice' && !!s.billing?.number && <ReverseButton sin={s.sin} type="cancelBilling" label="Cancel invoice" warn={`Cancel invoice ${s.billing.number}?`} onDone={load} disabled={off || !!s.migo} />}
          {can && x.state === 'done' && x.key === 'shipment' && !!s.sapShipment && !s.departedAt && !['In Transit', 'At Delivery', 'Completed'].includes(s.status) && <ReverseButton sin={s.sin} type="reverseShipment" label="Take off shipment" warn={`Take the deliveries off shipment ${s.sapShipment.number}? The empty shipment stays in SAP.`} onDone={load} disabled={off || !!s.billing?.number || !!s.pgi?.complete || !!s.shipCost?.pre} />}
          {can && x.state === 'done' && x.key === 'obd' && !!s.obd?.number && !s.sapShipment && !s.departedAt && !['In Transit', 'At Delivery', 'Completed'].includes(s.status) && <ReverseButton sin={s.sin} type="reverseObd" label="Delete OBD" warn={`Delete the outbound delivery ${s.obd.number}?`} onDone={load} disabled={off || !!s.billing?.number || !!s.pgi?.complete} />}
          {can && x.state !== 'done' && x.key === 'truck' && <div className="mt-1 hint">Assign the vehicle in the card below ("Assign vehicle and driver").</div>}
          {can && x.state !== 'done' && x.key === 'obd' && sap('createObd', 'OBD', ok('truck'), 'After the truck is assigned')}
          {can && x.state !== 'done' && x.key === 'shipment' && sap('createSapShipment', 'Shipment', ok('obd'), 'Needs the OBD')}
          {can && x.state !== 'done' && x.key === 'costing' && <div className="mt-1 flex flex-wrap items-end gap-2 text-xs">
            <label className="block"><span className="block text-[11px] font-bold text-inkSoft">Pricing procedure</span><input className="input !w-28 !py-0.5 text-xs uppercase" maxLength={6} placeholder="e.g. ZEM001" value={pricing} onChange={(e) => setPricing(e.target.value)} /></label>
            <button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={off || !ok('shipment') || !pricing.trim()} onClick={() => void costing('pre', true)}>Check in SAP</button>
            <button className="btn-primary !px-2 !py-0.5 text-xs" disabled={off || !ok('shipment') || !pricing.trim()} onClick={() => void costing('pre', false)}>Cost and set status</button>
            {!ok('shipment') && <span className="hint">After the shipment</span>}</div>}
          {can && x.state !== 'done' && x.key === 'shipstart' && <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={off || !ok('pgi')} onClick={() => void costing('post', true)}>Check in SAP</button>
            <button className="btn-primary !px-2 !py-0.5 text-xs" disabled={off || !ok('pgi')} onClick={() => void costing('post', false)}>Set loading end to shipment start</button>
            {!ok('pgi') && <span className="hint">After the goods issue (SAP posts loading end only once the goods issue is done)</span>}</div>}
          {can && x.state === 'done' && x.key === 'costing' && !!s.shipCost?.pre && !s.shipCost?.post && !(s.pgi?.complete) && <ReverseButton sin={s.sin} type="reverseShipmentStatus" extra={{ phase: 'pre' }} label="Reset status" warn="Reset planning, check-in and loading start of the shipment?" onDone={load} disabled={off} />}
          {can && x.state === 'done' && x.key === 'shipstart' && !!s.shipCost?.post && !s.billing?.number && <ReverseButton sin={s.sin} type="reverseShipmentStatus" extra={{ phase: 'post' }} label="Reset status" warn="Reset loading end, completion and shipment start of the shipment?" onDone={load} disabled={off} />}
          {can && x.state !== 'done' && x.key === 'loadplan' && <div className="mt-1 flex flex-wrap items-center gap-2"><Link className="btn-ghost !px-2 !py-0.5 text-xs" href="/loading-optimizer/">Open Loading Optimizer</Link>
            <input className="input !w-72 !py-0.5 text-xs" placeholder="Reason (needed only if the load is over 100%)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <button className="btn-primary !px-2 !py-0.5 text-xs" disabled={off || !ok('obd')} onClick={async () => { setWait(true); try { const r = await t.cmd({ type: 'loadingCheck', sin: s.sin, reason }); if (r !== undefined) t.toast('Loading checked'); load(); } finally { setWait(false); } }}>Run loading check</button>{!ok('obd') && <span className="hint">Needs the OBD</span>}</div>}
          {can && x.state !== 'done' && x.key === 'invoice' && sap('createBilling', 'Invoice', ok('shipstart'), 'After the goods issue and the shipment start')}
          {can && x.state !== 'done' && x.key === 'ewb' && <div className="mt-1 flex flex-wrap items-center gap-2"><button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={off || !(s.invoices?.length)} onClick={async () => { setWait(true); try { const r = await t.cmd({ type: 'refreshTripEway', sin: s.sin }); if (r !== undefined) t.toast('E-way bills refreshed from SAP'); load(); } finally { setWait(false); } }}>Refresh e-way bills</button>{!(s.invoices?.length) && <span className="hint">Put the invoice on the vehicle first (Invoices card below)</span>}
            {!!s.invoices?.length && <div className="mt-1 flex w-full flex-wrap items-end gap-2 text-xs">
              <span className="w-full font-bold text-inkSoft">Not in SAP? Enter it by hand</span>
              <label className="block"><span className="block text-[11px] font-bold text-inkSoft">Invoice</span><select className="input" value={hand.inv || (s.invoices ?? [])[0]?.no} onChange={(e) => setHand({ ...hand, inv: e.target.value })}>{(s.invoices ?? []).map((i) => <option key={i.no} value={i.no}>{i.no}{i.ewbNo ? ` (${i.ewbNo}${i.ewbManual ? ', by hand' : ''})` : ''}</option>)}</select></label>
              <label className="block"><span className="block text-[11px] font-bold text-inkSoft">E-way bill no. (12 digits)</span><input className="input" inputMode="numeric" value={hand.ewb} onChange={(e) => setHand({ ...hand, ewb: e.target.value })} /></label>
              <label className="block"><span className="block text-[11px] font-bold text-inkSoft">Valid till</span><input className="input" type="date" value={hand.valid} onChange={(e) => setHand({ ...hand, valid: e.target.value })} /></label>
              <button className="btn-primary !px-2 !py-1 text-xs" disabled={off || !hand.ewb || !hand.valid} onClick={async () => { setWait(true); try { const r = await t.cmd({ type: 'setManualEway', sin: s.sin, invoiceNo: hand.inv || (s.invoices ?? [])[0]?.no, ewbNo: hand.ewb, ewbValid: hand.valid }); if (r !== undefined) { t.toast('E-way bill saved'); setHand({ inv: '', ewb: '', valid: '' }); } load(); } finally { setWait(false); } }}>Save e-way bill</button>
            </div>}</div>}
          {can && x.state !== 'done' && x.key === 'pgi' && sap('postPgi', 'Goods issue (PGI)', ok('costing'), 'After the shipment costing, before the truck leaves (the loading check is optional)')}
          {x.key === 'intimate' && x.state === 'active' && t.can('trip.manage') && <button className="btn-primary mt-1 !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void prepare()}>Prepare notice to the transporter</button>}
        </li>)}
      </ol>
      {!!s.reversals?.length && <details className="mt-2 text-xs"><summary className="cursor-pointer font-bold text-inkSoft">Reversals in SAP ({s.reversals.length})</summary><ul className="mt-1 list-disc pl-5">{s.reversals.map((r, i) => <li key={i}>{r.what} {r.ref}{r.reversal ? ` (reversal ${r.reversal})` : ''} · {r.by} · {r.at.slice(0, 16).replace('T', ' ')} · {r.reason}</li>)}</ul></details>}
      {s.transporterNotice && <details className="mt-2 text-xs"><summary className="cursor-pointer font-bold text-inkSoft">Notice to {s.transporterNotice.to || s.transporterNotice.carrier || 'the transporter'} (prepared, not sent)</summary><pre className="mt-1 whitespace-pre-wrap rounded-lg bg-appBg p-2 font-sans">{s.transporterNotice.subject}{'\n\n'}{s.transporterNotice.text}</pre></details>}
    </Card>
  );
}
