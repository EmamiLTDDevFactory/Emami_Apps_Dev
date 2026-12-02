'use client';

import React, { useEffect, useState } from 'react';
import { PageHead, Card } from '../../components/ui';
import LoadingOptimizer from '../../components/LoadingOptimizer';
import type { PackResult } from '../../lib/packer';
import { useTms } from '../../lib/store';

const BASE = '/apps/smartruck-tms';
type Row = { id: string; name: string; l: string; w: string; h: string; kg: string; qty: string; fragile: boolean; tip: boolean; layers: string; source?: string };

/** Loading Optimizer. With ?sin=<trip> it loads what is on that truck from SAP (its OBDs), lets the planner size the cartons, and saves the result on the trip for the loading sheet. */
export default function LoadingOptimizerPage() {
  const t = useTms();
  const [sin, setSin] = useState('');
  const [rows, setRows] = useState<Row[] | undefined>();
  const [truck, setTruck] = useState<{ l: number; w: number; h: number; kg: number } | undefined>();
  const [last, setLast] = useState<{ r: PackResult; truck: { lengthCm: number; widthCm: number; heightCm: number; maxWeightKg: number } } | null>(null);
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const [pickSin, setPickSin] = useState('');
  const trip = t.db.shipments.find((x) => x.sin === sin);
  // the truck that is drawn: the trip of this page, or any trip chosen below. Its vehicle number is the plate, its indent / PO / transporter the label on the body.
  const shown = t.db.shipments.find((x) => x.sin === (sin || pickSin));
  const shownInd = t.db.indents?.find((i) => i.id === shown?.indentId);
  const plate = shown?.vehicleNo && shown.vehicleNo !== '—' ? shown.vehicleNo : '';
  const tag = shown ? [shownInd ? `Indent ${shownInd.id}${shownInd.poRef ? ` · PO ${shownInd.poRef.poNumber}` : ''}` : `Trip ${shown.sin}`, t.db.carriers.find((c) => c.id === shown.carrierId)?.name ?? '', shown.driver ? `Driver ${shown.driver}` : ''].filter(Boolean) : [];
  const liveTrips = t.db.shipments.filter((x) => x.vehicleNo && x.vehicleNo !== '—' && !['Cancelled', 'Completed'].includes(x.status));

  useEffect(() => { try { setSin(new URLSearchParams(window.location.search).get('sin') ?? ''); } catch { /* ignore */ } }, []);
  useEffect(() => {
    if (!sin || !t.liveState.ready || t.mode !== 'live') return;
    const s = t.db.shipments.find((x) => x.sin === sin); if (!s) return;
    const vt = (t.db.vehicleTypes ?? []).find((v) => v.code === s.vehicleType);
    if (vt?.lengthCm && vt.widthCm && vt.heightCm) setTruck({ l: vt.lengthCm, w: vt.widthCm, h: vt.heightCm, kg: vt.maxWeightKg });
    void (async () => {
      const r = await t.cmd<{ lines: { matnr: string; desc: string; batch: string; qty: number; cases: number; kg: number }[] }>({ type: 'loadList', sin });
      if (!r) return;
      const by = new Map<string, { name: string; cases: number; kg: number; batches: Set<string> }>();
      for (const l of r.lines) { const k = l.matnr; const e = by.get(k) ?? { name: `${l.matnr} ${l.desc}`, cases: 0, kg: 0, batches: new Set<string>() }; e.cases += l.cases; e.kg += l.kg; if (l.batch) e.batches.add(l.batch); by.set(k, e); }
      setRows([...by.values()].map((e, i) => { const n = Math.max(1, Math.round(e.cases)); return { id: `T${i + 1}`, name: `${e.name}${e.batches.size ? ` · batch ${[...e.batches].join(', ')}` : ''}`, l: '', w: '', h: '', kg: String(Math.round((e.kg / n) * 100) / 100), qty: String(n), fragile: false, tip: false, layers: '' }; }));
      setNote('Cartons are the cases of each material on this truck. SAP does not hold the carton size for most materials, so enter length, width and height (cm) for each row, then press Optimize.');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sin, t.liveState.ready]);

  const save = async () => {
    if (!last || !sin) return; setBusy(true);
    try { const r = last.r; const x = await t.cmd({ type: 'saveLoadPlan', sin, plan: { truck: last.truck, utilizationPct: r.utilizationPct, weightKg: r.totalWeightKg, weightPct: r.weightPct, cartonsPlaced: r.cartonsPlaced, cartonsRequested: r.cartonsRequested, status: r.status, frontSharePct: r.frontSharePct, rearSharePct: r.rearSharePct, byType: r.byType } }); if (x) t.toast('Load plan saved on the trip'); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <PageHead title="Loading Optimizer" sub={sin ? `For trip ${sin}${trip ? ` · ${trip.vehicleNo}` : ''}: what is on the truck, how to stack it` : 'Enter the truck and carton sizes, press Optimize loading and watch how the cartons should be stacked'} />
      {sin && <Card title={`Trip ${sin}`}>
        <p className="mb-2 text-sm text-inkSoft">{note || (t.mode === 'live' ? 'Reading the truck\'s deliveries from SAP…' : 'Trip mode needs the live site.')}</p>
        <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={!last || busy} onClick={() => void save()}>Save load plan on the trip</button>
          <a className="btn-ghost" href={`${BASE}/loading-sheet/?sin=${encodeURIComponent(sin)}`} target="_blank" rel="noreferrer">Open the loading sheet (print)</a></div>
        {!last && <p className="hint mt-2">Press Optimize first; the result can then be saved.</p>}
      </Card>}
      {!sin && liveTrips.length > 0 && <Card title="Number plate and indent on the truck"><div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-inkSoft">Show the truck of:</span>
        <select className="input !w-auto !py-1.5 text-xs" value={pickSin} onChange={(e) => setPickSin(e.target.value)} aria-label="Trip"><option value="">No trip (blank plate)</option>
          {liveTrips.map((x) => { const i = t.db.indents?.find((n) => n.id === x.indentId); return <option key={x.sin} value={x.sin}>{x.vehicleNo} · {x.sin}{i ? ` · ${i.id}` : ''}</option>; })}</select>
        <span className="hint">The plate on the truck is that vehicle&apos;s registration number; the label on its side shows the indent, PO and transporter.</span></div></Card>}
      <LoadingOptimizer plate={plate} tag={tag} initialRows={rows} initialTruck={truck} onResult={(r, tr) => setLast(r ? { r, truck: tr } : null)} />
    </div>
  );
}
