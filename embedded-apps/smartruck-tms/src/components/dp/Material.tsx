'use client';
import React, { useMemo, useState } from 'react';
import { dShort } from '../../lib/dp';
import { Bar, Seg, SProps, TableWrap, Td, Th, f0, small } from './common';

/* Material-wise detail of the SAP snapshot: stock, goods in transit, pending STO, open orders and sales, with a plant breakdown, the transit vehicles and the batches of a material.
   Reads the dataset arrays directly, so it also works when the plan is empty. All quantities are pieces in the dataset; "Cases" divides by the case pack. */
type Agg = { unr: number; git: number; qi: number; sto: number; oo: number; mtd: number; d14: number; transit: number };
const zero = (): Agg => ({ unr: 0, git: 0, qi: 0, sto: 0, oo: 0, mtd: 0, d14: 0, transit: 0 });
const COLS: [keyof Agg, string, string][] = [['unr', 'Stock', 'Unrestricted stock'], ['git', 'GIT', 'Goods in transit / transfer (SAP stock field)'], ['qi', 'Quality', 'In quality inspection'], ['sto', 'Pending STO', 'Open stock-transfer quantity coming to the plant'], ['transit', 'On the road', 'Goods-issued deliveries not yet received (Transit)'], ['oo', 'Open orders', 'Ordered, not yet invoiced'], ['mtd', 'Sales MTD', 'Invoiced this month'], ['d14', 'Sales 14 d', 'Invoiced in the last 14 days']];

export function Material({ s }: SProps) {
  const D = s.D as Record<string, any>;
  const [q, setQ] = useState(''), [div, setDiv] = useState(''), [site, setSite] = useState(''), [unit, setUnit] = useState<'cases' | 'pcs'>('cases'), [open, setOpen] = useState(-1), [all, setAll] = useState(false), [cap, setCap] = useState(300);
  const siteIdx = site === '' ? -1 : Number(site);

  const { byMat, byMatSite } = useMemo(() => {
    const byMat = new Map<number, Agg>(), byMatSite = new Map<number, Map<number, Agg>>();
    const add = (mi: number, si: number, k: keyof Agg, v: number) => {
      if (!v) return;
      if (siteIdx >= 0 && si !== siteIdx) return;
      const a = byMat.get(mi) ?? zero(); a[k] += v; byMat.set(mi, a);
      const m = byMatSite.get(mi) ?? new Map<number, Agg>(); const b = m.get(si) ?? zero(); b[k] += v; m.set(si, b); byMatSite.set(mi, m);
    };
    for (const r of D.stk ?? []) { add(r[0], r[1], 'unr', r[2]); add(r[0], r[1], 'git', r[3]); add(r[0], r[1], 'qi', r[4]); }
    for (const r of D.sto ?? []) add(r[0], r[2], 'sto', r[3]);
    for (const r of D.ship ?? []) add(r[0], r[2], 'transit', r[3]);
    for (const r of D.oo ?? []) add(r[0], r[1], 'oo', r[3]);
    for (const r of D.sale ?? []) add(r[0], r[1], 'mtd', r[3]);
    for (const r of D.trend ?? []) add(r[0], r[1], 'd14', r[3]);
    return { byMat, byMatSite };
  }, [D, siteIdx]);

  const mats: { code: string; desc: string; div: string; cp: number }[] = D.mats ?? [], sites: { code: string; name: string }[] = D.sites ?? [];
  const conv = (mi: number, v: number) => (unit === 'cases' ? v / (mats[mi]?.cp || 1) : v);
  const fmt = (mi: number, v: number) => (v ? f0(conv(mi, v)) : '');
  const rows = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return [...byMat.entries()].filter(([mi, a]) => {
      const m = mats[mi]; if (!m) return false;
      if (div && m.div !== div) return false;
      if (!all && !(a.unr || a.git || a.qi || a.sto || a.transit || a.oo || a.mtd || a.d14)) return false;
      const hay = `${m.code} ${m.desc}`.toLowerCase(); return words.every((w) => hay.includes(w));
    }).sort((x, y) => (y[1].unr + y[1].transit) / (mats[y[0]].cp || 1) - (x[1].unr + x[1].transit) / (mats[x[0]].cp || 1));
  }, [byMat, mats, q, div, all]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tot = useMemo(() => { const t = zero(); for (const [mi, a] of rows) for (const k of Object.keys(t) as (keyof Agg)[]) t[k] += conv(mi, a[k]); return t; }, [rows, unit]);   // eslint-disable-line react-hooks/exhaustive-deps
  const SN = (si: number) => (sites[si] ? `${sites[si].code} ${sites[si].name ?? ''}`.trim() : String(si));

  const detail = (mi: number) => {
    const per = [...(byMatSite.get(mi) ?? new Map<number, Agg>()).entries()].sort((a, b) => b[1].unr - a[1].unr);
    const ships = (D.ship ?? []).filter((r: any[]) => r[0] === mi && (siteIdx < 0 || r[2] === siteIdx));
    const lots = (D.lots ?? []).filter((r: any[]) => r[0] === mi && (siteIdx < 0 || r[1] === siteIdx)).sort((a: any[], b: any[]) => (a[3] < 0 ? 9 : a[3]) - (b[3] < 0 ? 9 : b[3]));
    return (
      <tr><td colSpan={COLS.length + 3} className="bg-appBg/50 p-3">
        <div className="mb-1 text-xs font-extrabold uppercase tracking-wide text-inkSoft">By plant</div>
        <TableWrap max="30vh"><thead><tr><Th>Plant</Th>{COLS.map(([k, h, tip]) => <Th key={k} n><span title={tip}>{h}</span></Th>)}</tr></thead><tbody>
          {per.map(([si, a]) => <tr key={si}><Td>{SN(si)}</Td>{COLS.map(([k]) => <Td key={k} n>{fmt(mi, a[k])}</Td>)}</tr>)}
        </tbody></TableWrap>
        <div className="mb-1 mt-3 text-xs font-extrabold uppercase tracking-wide text-inkSoft">In transit ({ships.length})</div>
        {ships.length ? <TableWrap max="30vh"><thead><tr><Th>Shipment</Th><Th>From</Th><Th>To</Th><Th>Posted</Th><Th n>Lane days</Th><Th n>{unit === 'cases' ? 'Cases' : 'Pieces'}</Th><Th>Transporter</Th><Th>Vehicle</Th></tr></thead><tbody>
          {ships.slice(0, 200).map((r: any[], i: number) => <tr key={i}><Td>{r[6]}</Td><Td>{r[1] >= 0 ? SN(r[1]) : ''}</Td><Td>{SN(r[2])}</Td><Td>{dShort(r[4])}</Td><Td n>{r[5] ?? ''}</Td><Td n>{fmt(mi, r[3])}</Td><Td>{r[7]}</Td><Td>{r[8]}</Td></tr>)}
        </tbody></TableWrap> : <div className="hint">Nothing on the road for this material.</div>}
        <div className="mb-1 mt-3 text-xs font-extrabold uppercase tracking-wide text-inkSoft">Batches ({lots.length})</div>
        {lots.length ? <TableWrap max="30vh"><thead><tr><Th>Plant</Th><Th n>{unit === 'cases' ? 'Cases' : 'Pieces'}</Th><Th n>Shelf life left</Th><Th>Manufactured</Th></tr></thead><tbody>
          {lots.slice(0, 200).map((r: any[], i: number) => <tr key={i}><Td>{SN(r[1])}</Td><Td n>{fmt(mi, r[2])}</Td><Td n>{r[3] < 0 ? 'no expiry' : `${Math.round(r[3] * 100)}%`}</Td><Td>{r[4] ? dShort(r[4]) : ''}</Td></tr>)}
        </tbody></TableWrap> : <div className="hint">No batch data for this material.</div>}
      </td></tr>
    );
  };

  return (
    <div>
      <Bar>
        <input type="search" className={small + ' w-64'} placeholder="Material code or description" value={q} onChange={(e) => { setQ(e.target.value); setCap(300); }} />
        <label>Division <select className={small} value={div} onChange={(e) => setDiv(e.target.value)}><option value="">All</option><option>CCD</option><option>HCD</option></select></label>
        <label>Plant <select className={small} value={site} onChange={(e) => { setSite(e.target.value); setOpen(-1); }}><option value="">All plants</option>{sites.map((x, i) => <option key={i} value={i}>{SN(i)}</option>)}</select></label>
        <Seg options={[['cases', 'Cases'], ['pcs', 'Pieces']]} value={unit} onChange={setUnit} />
        <label className="flex items-center gap-1"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Include materials with no data</label>
        <span className="hint">{rows.length.toLocaleString('en-IN')} materials</span>
      </Bar>
      <TableWrap max="70vh">
        <thead><tr><Th>Material</Th><Th>Description</Th><Th>Div</Th>{COLS.map(([k, h, tip]) => <Th key={k} n><span title={tip}>{h}</span></Th>)}</tr></thead>
        <tbody>
          <tr className="bg-appBg/60 font-extrabold"><Td>Total</Td><Td /><Td />{COLS.map(([k]) => <Td key={k} n>{f0(tot[k])}</Td>)}</tr>
          {rows.slice(0, cap).map(([mi, a]) => (
            <React.Fragment key={mi}>
              <tr className="cursor-pointer hover:bg-appBg/60" onClick={() => setOpen(open === mi ? -1 : mi)}>
                <Td><b>{mats[mi].code}</b></Td><Td>{mats[mi].desc}</Td><Td>{mats[mi].div}</Td>{COLS.map(([k]) => <Td key={k} n>{fmt(mi, a[k])}</Td>)}
              </tr>
              {open === mi && detail(mi)}
            </React.Fragment>))}
        </tbody>
      </TableWrap>
      {rows.length > cap && <button className="btn-ghost mt-2 !text-xs" onClick={() => setCap(cap + 500)}>Show 500 more ({rows.length - cap} left)</button>}
      {rows.length === 0 && <div className="hint mt-2">No materials match. If every number is empty, refresh from SAP first (Data tab shows each source&apos;s status).</div>}
    </div>
  );
}
