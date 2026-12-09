'use client';
import ReverseButton from './ReverseButton';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi } from '../lib/liveApi';
import { useTms } from '../lib/store';
import { Card, Pill } from './ui';
import { askConfirm } from '../lib/dialog';
import { readUpload, type Upload } from '../lib/files';
import type { Shipment } from '../lib/types';

/* Receiving depot checklist of one trip: damage / shortage check, charges, shipment costing closure, goods receipt (MIGO, posted from here), POD.
   The server works the steps out (backend/tmsSenderFlow.js receiverSteps). The receipt and POD forms are the cards below. */
interface GrLine { delivery: string; item: string; matnr: string; desc: string; pgiQty: number; uom: string; plant: string; stgeLoc: string }
interface GrRow extends GrLine { qtyEntry: string; qtyNote: string; sloc: string }
const MARK = { done: '✓', active: '●', todo: '○' } as const;
const TONE = { done: 'bg-green/10 text-green', active: 'bg-amber/10 text-amber', todo: 'bg-appBg text-inkSoft' } as const;

export default function ReceiverChecklist({ s, busy }: { s: Shipment; busy: boolean }) {
  const t = useTms();
  const [steps, setSteps] = useState<{ key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }[] | null>(null);
  const [wait, setWait] = useState(false);
  const [form, setForm] = useState<{ rows: GrRow[]; locs: { code: string; name: string }[]; plant: string } | null>(null);
  const [rcOpen, setRcOpen] = useState(false), [rc, setRc] = useState({ rec: '', dmg: '0', unl: '0', det: '0', misc: '0', remarks: '' }), [pod, setPod] = useState<Upload | undefined>();
  const stamp = `${s.status}|${s.log?.length ?? 0}|${s.receipt?.chargesApproval ?? ''}|${s.migo?.materialDocument ?? ''}|${s.costClosed?.at ?? ''}|${s.pod?.fileId ?? ''}`;
  const load = useCallback(() => { liveApi.tripSteps(s.sin).then((r) => setSteps(r.receiver)).catch(() => setSteps(null)); }, [s.sin]);
  useEffect(() => { if (!busy) load(); }, [load, busy, stamp]);
  if (!steps) return null;
  const done = steps.filter((x) => x.state === 'done').length;
  const ready = !!s.receipt && !['Pending', 'Rejected'].includes(s.receipt.chargesApproval);
  const dispatched = (s.deliveries ?? []).reduce((a, d) => a + (d.cartons || 0), 0), onTrip = ['In Transit', 'At Delivery'].includes(s.status), canWork = t.can('trip.manage');
  const needRc = !s.receipt || s.receipt.chargesApproval === 'Rejected';
  const run = async (c: Record<string, unknown>, ok: string) => { setWait(true); try { const r = await t.cmd(c) as { message?: string } | undefined; if (r !== undefined) t.toast(r?.message || ok); load(); } finally { setWait(false); } };
  /* goods receipt follows the invoice and refers to the OBD: both quantities start at the PGI quantity and can be changed, the storage location starts at the PO item's */
  const openGr = async () => {
    setWait(true);
    try {
      const r = await t.cmd({ type: 'migoPrep', sin: s.sin }) as { plant: string; lines: GrLine[]; storageLocations: { code: string; name: string }[] } | undefined;
      if (r) setForm({ plant: r.plant, locs: r.storageLocations, rows: r.lines.map((l) => ({ ...l, qtyEntry: String(l.pgiQty), qtyNote: String(l.pgiQty), sloc: l.stgeLoc })) });
    } finally { setWait(false); }
  };
  const migo = async (test: boolean) => {
    if (!form) return;
    if (!test && !(await askConfirm('Post the goods receipt (MIGO) against the OBD in SAP? This books the stock at the receiving depot.', { okLabel: 'Post goods receipt' }))) return;
    const items = form.rows.map((r) => ({ delivery: r.delivery, item: r.item, qtyEntry: Number(r.qtyEntry), qtyNote: Number(r.qtyNote), stgeLoc: r.sloc }));
    await run({ type: 'postGoodsReceipt', sin: s.sin, test, items }, test ? 'Check passed' : 'Goods receipt posted');
    if (!test) setForm(null);
  };
  const setRow = (i: number, k: 'qtyEntry' | 'qtyNote' | 'sloc', v: string) => form && setForm({ ...form, rows: form.rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)) });
  return (
    <Card title="Receiving depot checklist" right={<Pill tone={done === steps.length ? 'green' : 'amber'}>{done}/{steps.length}</Pill>}>
      <ol className="grid gap-1.5 md:grid-cols-2">
        {steps.map((x, k) => <li key={x.key} className={`rounded-lg px-2.5 py-1.5 text-xs ${TONE[x.state]}`}>
          <b>{MARK[x.state]} {k + 1}. {x.label}</b><div className="font-normal opacity-90">{x.detail}</div>
          {x.key === 'check' && needRc && canWork && (onTrip ? <button className="btn-primary mt-1 !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => { setRc({ ...rc, rec: rc.rec || String(dispatched || '') }); setRcOpen(true); }}>{s.receipt ? 'Enter receipt again' : 'Enter receipt and charges'}</button> : <div className="mt-1 hint">Open once the truck is in transit.</div>)}
          {x.key === 'charges' && s.receipt?.chargesApproval === 'Pending' && (t.can('charges.approve') ? <div className="mt-1 flex gap-2"><button className="btn-success !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void run({ type: 'approveCharges', sin: s.sin, approve: true }, 'Charges approved')}>Approve charges</button><button className="btn-danger !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void run({ type: 'approveCharges', sin: s.sin, approve: false }, 'Charges rejected')}>Reject</button></div> : <div className="mt-1 hint">The depot head approves the charges.</div>)}
          {x.key === 'charges' && !s.receipt && <div className="mt-1 hint">Entered together with the receipt in step 1.</div>}
          {x.key === 'costing' && x.state !== 'done' && ready && t.can('trip.manage') && <button className="btn-primary mt-1 !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void run({ type: 'closeCosting', sin: s.sin }, 'Shipment costing closed')}>Close shipment costing</button>}
          {x.key === 'migo' && x.state === 'done' && !!s.migo && t.can('trip.manage') && <ReverseButton sin={s.sin} type="reverseGoodsReceipt" label="Reverse goods receipt" warn={`Reverse goods receipt ${s.migo.materialDocument}/${s.migo.year}?`} onDone={load} disabled={busy || wait} />}
          {x.key === 'migo' && x.state !== 'done' && ready && t.can('trip.manage') && !form && (s.billing?.number ? <button className="btn-primary mt-1 !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void openGr()}>Enter goods receipt</button> : <div className="hint">Create the invoice first: the goods receipt follows it.</div>)}
          {x.key === 'pod' && x.state !== 'done' && s.receipt && canWork && <div className="mt-1 flex flex-wrap items-center gap-2"><input className="input !w-64 !py-0.5 text-xs" type="file" accept="application/pdf,image/png,image/jpeg" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setPod(await readUpload(f)); } catch (er) { t.toast((er as Error).message, 'err'); e.target.value = ''; } }} /><button className="btn-primary !px-2 !py-0.5 text-xs" disabled={busy || wait || !pod} onClick={() => void run({ type: 'vendorUploadPod', sin: s.sin, file: pod }, 'POD uploaded — trip closed')}>Upload POD</button></div>}
        </li>)}
      </ol>
      {rcOpen && needRc && <div className="mt-3 space-y-2 rounded-xl border border-border p-3">
        <div className="text-xs font-extrabold uppercase tracking-wide text-inkSoft">Receipt at the depot · dispatched {dispatched || '—'} cartons</div>
        {dispatched === 0 && <div className="hint">No cartons on the linked deliveries yet. <button className="font-bold underline" disabled={busy || wait} onClick={async () => { setWait(true); try { const r = await t.cmd({ type: 'refreshDeliveries', sin: s.sin }) as { cartons?: number } | undefined; if (r) { t.toast(`Deliveries refreshed from SAP: ${r.cartons ?? 0} cartons`); if (r.cartons) setRc((x) => ({ ...x, rec: String(r.cartons) })); } load(); } finally { setWait(false); } }}>Refresh from SAP</button></div>}
        {(s.deliveries ?? []).length > 0 && <div className="text-xs text-inkSoft">Delivery: {(s.deliveries ?? []).map((d) => `${d.no} · ${d.cartons || 0} cartons · ${d.weightKg ?? '—'} kg`).join('  |  ')}</div>}
        <div className="grid gap-2 md:grid-cols-6">
          <label className="block"><span className="mb-0.5 block text-[11px] font-bold text-inkSoft">Cartons received</span><input className="input w-full" inputMode="decimal" value={rc.rec} onChange={(e) => setRc({ ...rc, rec: e.target.value })} /></label>
          <label className="block"><span className="mb-0.5 block text-[11px] font-bold text-inkSoft">Damaged / short cartons</span><input className="input w-full" inputMode="decimal" value={rc.dmg} onChange={(e) => setRc({ ...rc, dmg: e.target.value })} /></label>
          <label className="block"><span className="mb-0.5 block text-[11px] font-bold text-inkSoft">Unloading charge (₹)</span><input className="input w-full" inputMode="decimal" value={rc.unl} onChange={(e) => setRc({ ...rc, unl: e.target.value })} /></label>
          <label className="block"><span className="mb-0.5 block text-[11px] font-bold text-inkSoft">Detention charge (₹)</span><input className="input w-full" inputMode="decimal" value={rc.det} onChange={(e) => setRc({ ...rc, det: e.target.value })} /></label>
          <label className="block"><span className="mb-0.5 block text-[11px] font-bold text-inkSoft">Other charges (₹)</span><input className="input w-full" inputMode="decimal" value={rc.misc} onChange={(e) => setRc({ ...rc, misc: e.target.value })} /></label>
          <label className="block"><span className="mb-0.5 block text-[11px] font-bold text-inkSoft">Remarks (needed with charges)</span><input className="input w-full" inputMode="decimal" value={rc.remarks} onChange={(e) => setRc({ ...rc, remarks: e.target.value })} /></label>
        </div>
        <div className="flex gap-2"><button className="btn-primary !px-2 !py-1 text-xs" disabled={busy || wait} onClick={async () => { setWait(true); try { const r = await t.cmd({ type: 'recordReceipt', sin: s.sin, cartonsReceived: Number(rc.rec), damagedQty: Number(rc.dmg), unloadingCharge: Number(rc.unl), detentionCharge: Number(rc.det), miscCharge: Number(rc.misc), remarks: rc.remarks }); if (r !== undefined) { t.toast('Receipt recorded'); setRcOpen(false); } load(); } finally { setWait(false); } }}>Record receipt</button><button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => setRcOpen(false)}>Cancel</button></div>
      </div>}
      {form && <div className="mt-3 space-y-2 rounded-xl border border-border p-3">
        <div className="text-xs font-extrabold uppercase tracking-wide text-inkSoft">Goods receipt against the OBD · plant {form.plant}</div>
        <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left text-inkSoft"><th className="px-1 py-1">OBD / item</th><th className="px-1">Material</th><th className="px-1 text-right">PGI qty</th><th className="px-1">Qty in unit of entry</th><th className="px-1">Qty in delivery note</th><th className="px-1">Storage location</th></tr></thead><tbody>
          {form.rows.map((r, i) => <tr key={`${r.delivery}-${r.item}`} className="border-t border-border">
            <td className="px-1 py-1 font-bold">{r.delivery} / {r.item}</td><td className="px-1">{r.matnr}<div className="hint">{r.desc}</div></td><td className="px-1 text-right">{r.pgiQty} {r.uom}</td>
            <td className="px-1"><input className="input !py-1" inputMode="decimal" value={r.qtyEntry} onChange={(e) => setRow(i, 'qtyEntry', e.target.value)} /></td>
            <td className="px-1"><input className="input !py-1" inputMode="decimal" value={r.qtyNote} onChange={(e) => setRow(i, 'qtyNote', e.target.value)} /></td>
            <td className="px-1"><select className="input !py-1" value={r.sloc} onChange={(e) => setRow(i, 'sloc', e.target.value)}>{!form.locs.some((l) => l.code === r.sloc) && <option value={r.sloc}>{r.sloc || '—'}</option>}{form.locs.map((l) => <option key={l.code} value={l.code}>{l.code} {l.name}</option>)}</select></td></tr>)}
        </tbody></table></div>
        <div className="flex flex-wrap gap-2"><button className="btn-ghost !px-2 !py-1 text-xs" disabled={busy || wait} onClick={() => void migo(true)}>Check in SAP</button><button className="btn-primary !px-2 !py-1 text-xs" disabled={busy || wait} onClick={() => void migo(false)}>Post goods receipt</button><button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => setForm(null)}>Cancel</button></div>
      </div>}
    </Card>
  );
}
