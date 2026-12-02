'use client';

import React, { useEffect, useState } from 'react';
import { useTms } from '../../lib/store';
import { fmtDT } from '../../components/ui';

/** Printable loading sheet for the loading labourers: big print, what goes on this truck line by line (material, batch, cases), checkboxes, the Load Optimizer result and signatures. */
export default function LoadingSheet() {
  const t = useTms();
  const [sin, setSin] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { try { setSin(new URLSearchParams(window.location.search).get('sin') ?? ''); } catch { /* ignore */ } }, []);
  const s = t.db.shipments.find((x) => x.sin === sin);
  const carrier = t.db.carriers.find((c) => c.id === s?.carrierId), loc = (id?: string) => t.db.locs.find((l) => l.id === id)?.city ?? id ?? '';
  const ind = t.db.indents?.find((i) => i.id === s?.indentId);
  const dels = [...new Set([s?.obd?.number, ...(s?.deliveries ?? []).map((d) => d.no)].filter(Boolean))] as string[];
  const refresh = async () => { setBusy(true); try { await t.cmd({ type: 'loadList', sin }); } finally { setBusy(false); } };
  useEffect(() => { if (s && t.mode === 'live' && !s.loadList && dels.length) void refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [s?.sin, t.liveState.ready]);
  if (!sin) return <p className="p-4 text-sm">Open this page from a trip: it needs ?sin=&lt;trip&gt;.</p>;
  if (!s) return <p className="p-4 text-sm">Trip {sin} was not found.</p>;
  const L = s.loadList?.lines ?? [], tot = { qty: L.reduce((a, l) => a + l.qty, 0), cases: Math.round(L.reduce((a, l) => a + l.cases, 0) * 100) / 100, kg: Math.round(L.reduce((a, l) => a + l.kg, 0) * 10) / 10 };
  const lp = s.loadPlan;
  return (
    <div className="mx-auto max-w-4xl space-y-4 bg-white p-4 text-ink print:p-0">
      <style>{`@media print { aside, header, nav, .no-print { display: none !important; } body { background: #fff !important; } }`}</style>
      <div className="no-print flex gap-2"><button className="btn-primary" onClick={() => window.print()}>Print</button><button className="btn-ghost" disabled={busy || !dels.length} onClick={() => void refresh()}>{busy ? 'Reading SAP…' : 'Refresh list from SAP'}</button></div>
      <div className="border-b-2 border-ink pb-2"><div className="text-3xl font-extrabold">LOADING SHEET</div><div className="text-lg font-bold">{s.vehicleNo} · {s.sin}</div></div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-lg">
        <div><b>From:</b> {loc(s.fromLocId)}</div><div><b>To:</b> {loc(s.toLocId)}</div>
        <div><b>Transporter:</b> {carrier?.name}</div><div><b>Driver:</b> {s.driver} {s.phone}</div>
        <div><b>Indent:</b> {ind ? `${ind.id}${ind.poRef ? ` · PO ${ind.poRef.poNumber}` : ''}` : '—'}</div><div><b>OBD(s):</b> {dels.join(', ') || '—'}</div>
        <div><b>Printed:</b> {fmtDT(Date.now())}</div><div><b>Shipment (SAP):</b> {s.sapShipment?.number || s.eccShipmentNo || '—'}</div>
      </div>
      <table className="w-full border-collapse text-lg"><thead><tr className="bg-appBg text-left text-sm uppercase"><th className="border border-ink px-2 py-1">✓</th><th className="border border-ink px-2 py-1">Material</th><th className="border border-ink px-2 py-1">Batch</th><th className="border border-ink px-2 py-1 text-right">Cases</th><th className="border border-ink px-2 py-1 text-right">Pieces</th><th className="border border-ink px-2 py-1 text-right">kg</th><th className="border border-ink px-2 py-1">OBD</th></tr></thead><tbody>
        {L.map((l, i) => <tr key={i}><td className="border border-ink px-2 py-2 text-2xl">☐</td><td className="border border-ink px-2 py-2"><b>{l.matnr}</b><div className="text-base">{l.desc}</div></td><td className="border border-ink px-2 py-2 font-bold">{l.batch || '—'}</td><td className="border border-ink px-2 py-2 text-right text-2xl font-extrabold">{l.cases}</td><td className="border border-ink px-2 py-2 text-right">{l.qty}</td><td className="border border-ink px-2 py-2 text-right">{l.kg}</td><td className="border border-ink px-2 py-2">{l.delivery}</td></tr>)}
        <tr className="bg-appBg font-extrabold"><td className="border border-ink px-2 py-2" colSpan={3}>Total</td><td className="border border-ink px-2 py-2 text-right text-2xl">{tot.cases}</td><td className="border border-ink px-2 py-2 text-right">{tot.qty}</td><td className="border border-ink px-2 py-2 text-right">{tot.kg}</td><td className="border border-ink px-2 py-2" /></tr>
      </tbody></table>
      {L.length === 0 && <p className="text-sm">No loading list yet: {dels.length ? 'press Refresh list from SAP.' : 'put an OBD on this truck first.'}</p>}
      {lp && <div className="border-2 border-ink p-3"><div className="text-xl font-extrabold">Load plan (Load Optimizer, saved {fmtDT(lp.savedAt)})</div>
        <div className="text-lg">Truck {lp.truck.lengthCm}×{lp.truck.widthCm}×{lp.truck.heightCm} cm, max {lp.truck.maxWeightKg} kg · volume used <b>{Math.round(lp.utilizationPct)}%</b> · weight {Math.round(lp.weightKg)} kg ({Math.round(lp.weightPct)}%) · {lp.cartonsPlaced}/{lp.cartonsRequested} cartons placed · front {Math.round(lp.frontSharePct)}% / rear {Math.round(lp.rearSharePct)}%</div>
        <table className="mt-2 w-full border-collapse text-base"><thead><tr className="text-left text-sm uppercase"><th className="border border-ink px-2 py-1">Carton type</th><th className="border border-ink px-2 py-1 text-right">To load</th><th className="border border-ink px-2 py-1 text-right">Fits</th></tr></thead><tbody>
          {lp.byType.map((b, i) => <tr key={i}><td className="border border-ink px-2 py-1">{b.name}</td><td className="border border-ink px-2 py-1 text-right">{b.requested}</td><td className="border border-ink px-2 py-1 text-right font-bold">{b.placed}{b.reason ? ` (${b.reason})` : ''}</td></tr>)}</tbody></table>
        <div className="mt-1 text-sm">Heaviest cartons at the bottom and towards the cab; nothing on fragile cartons; follow the order in the 3D view of the Loading Optimizer.</div></div>}
      <div className="grid grid-cols-3 gap-6 pt-10 text-sm"><div className="border-t-2 border-ink pt-1">Loading supervisor</div><div className="border-t-2 border-ink pt-1">Driver</div><div className="border-t-2 border-ink pt-1">Security / gate</div></div>
    </div>
  );
}
