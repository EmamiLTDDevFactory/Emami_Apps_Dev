'use client';
import React, { useMemo, useState } from 'react';
import { Bar, Seg, SProps, TableWrap, Td, Th, f0, f1, small } from './common';

/* Depot-wise and mother-godown-wise view of the SAP snapshot. Hierarchy = ZMGD_DEPOT (depot -> mother godown -> region) when the snapshot carries it (D.depots),
   else the planning config's MWH assignment. Quantities per depot: stock, goods in transit, pending STO, on the road, open orders, sales (MTD and daily average of the last
   days), and cover in days (stock / daily sales). Pieces are converted to cases per material. A click on a depot lists its materials. */
type Agg = { unr: number; git: number; qi: number; sto: number; transit: number; oo: number; mtd: number; d14: number; skus: number; out: number };
const zero = (): Agg => ({ unr: 0, git: 0, qi: 0, sto: 0, transit: 0, oo: 0, mtd: 0, d14: 0, skus: 0, out: 0 });
const COLS: [keyof Agg, string, string][] = [['unr', 'Stock', 'Unrestricted stock'], ['git', 'GIT', 'Goods in transit / transfer (SAP stock field)'], ['qi', 'Quality', 'In quality inspection'], ['sto', 'Pending STO', 'Open stock-transfer quantity coming to the depot'],
  ['transit', 'On the road', 'Goods-issued deliveries not yet received'], ['oo', 'Open orders', 'Ordered, not yet invoiced (MT / Ecom)'], ['mtd', 'Sales MTD', 'Invoiced this month (internal transfers excluded)'], ['d14', 'Sales 14 d', 'Invoiced in the last 14 days']];

export function Depot({ s }: SProps) {
  const D = s.D as Record<string, any>;
  const [unit, setUnit] = useState<'cases' | 'pcs'>('cases'), [div, setDiv] = useState(''), [region, setRegion] = useState(''), [q, setQ] = useState(''), [open, setOpen] = useState(''), [shut, setShut] = useState<Record<string, boolean>>({});
  const mats: { code: string; desc: string; div: string; cp: number }[] = D.mats ?? [], sites: { code: string; name: string; zone?: string; mwh?: string }[] = D.sites ?? [];
  const trendDays = Number(D.meta?.trendDays) || 14;
  const sapMap = (D.depots ?? []).length > 0;

  // hierarchy: site index -> { mwh code, region }
  const hier = useMemo(() => {
    const idx = new Map(sites.map((x, i) => [x.code, i] as const)), out = new Map<number, { mwh: string; region: string; subdivision: string }>();
    if (sapMap) for (const [w, m, r, sub] of D.depots) { const i = idx.get(w); if (i !== undefined && !out.has(i)) out.set(i, { mwh: m, region: r, subdivision: sub }); }
    sites.forEach((x, i) => { if (!out.has(i)) out.set(i, { mwh: x.mwh || '', region: (x.zone || '').toUpperCase(), subdivision: '' }); });
    // a mother godown belongs to its own group and takes the region of its depots
    const mwhRegion = new Map<string, string>(); out.forEach((h) => { if (h.mwh && h.region && !mwhRegion.has(h.mwh)) mwhRegion.set(h.mwh, h.region); });
    sites.forEach((x, i) => { const h = out.get(i)!; if (!h.mwh && mwhRegion.has(x.code)) out.set(i, { mwh: x.code, region: mwhRegion.get(x.code)!, subdivision: '' }); });
    return out;
  }, [D, sites, sapMap]);

  const per = useMemo(() => {
    const m = new Map<number, Agg>(), perMat = new Map<number, Map<number, Agg>>();
    const get = (si: number) => m.get(si) ?? (m.set(si, zero()), m.get(si)!);
    const add = (mi: number, si: number, k: keyof Agg, v: number) => {
      const mt = mats[mi]; if (!mt || !v || (div && mt.div !== div)) return;
      const c = unit === 'cases' ? v / (mt.cp || 1) : v;
      get(si)[k] += c;
      const pm = perMat.get(si) ?? new Map<number, Agg>(); const a = pm.get(mi) ?? zero(); a[k] += c; pm.set(mi, a); perMat.set(si, pm);
    };
    for (const r of D.stk ?? []) { add(r[0], r[1], 'unr', r[2]); add(r[0], r[1], 'git', r[3]); add(r[0], r[1], 'qi', r[4]); }
    for (const r of D.sto ?? []) add(r[0], r[2], 'sto', r[3]);
    for (const r of D.ship ?? []) add(r[0], r[2], 'transit', r[3]);
    for (const r of D.oo ?? []) add(r[0], r[1], 'oo', r[3]);
    for (const r of D.sale ?? []) add(r[0], r[1], 'mtd', r[3]);
    for (const r of D.trend ?? []) add(r[0], r[1], 'd14', r[3]);
    perMat.forEach((pm, si) => { const a = get(si); pm.forEach((x) => { if (x.unr > 0) a.skus++; if (x.unr <= 0 && x.d14 > 0) a.out++; }); });   // SKUs in stock; SKUs selling with no stock left
    return { m, perMat };
  }, [D, mats, unit, div]);

  const SN = (si: number) => `${sites[si].code} ${sites[si].name && sites[si].name !== sites[si].code ? sites[si].name : ''}`.trim();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = useMemo(() => {
    const g = new Map<string, { mwh: string; region: string; sites: number[] }>();
    for (const [si, a] of per.m) {
      const h = hier.get(si) ?? { mwh: '', region: '' };
      if (!(a.unr || a.git || a.qi || a.sto || a.transit || a.oo || a.mtd || a.d14)) continue;
      if (region && h.region !== region) continue;
      if (words.length && !words.every((w) => `${SN(si)} ${h.mwh} ${h.region}`.toLowerCase().includes(w))) continue;
      const key = h.mwh || '—';
      const e = g.get(key) ?? { mwh: key, region: h.region, sites: [] }; e.sites.push(si); g.set(key, e);
    }
    return [...g.values()].sort((a, b) => (a.region || 'ZZ').localeCompare(b.region || 'ZZ') || a.mwh.localeCompare(b.mwh));
  }, [per, hier, region, q]);   // eslint-disable-line react-hooks/exhaustive-deps
  const sum = (list: number[]) => { const t = zero(); for (const si of list) { const a = per.m.get(si); if (a) (Object.keys(t) as (keyof Agg)[]).forEach((k) => { t[k] += a[k]; }); } return t; };
  const regions = [...new Set([...hier.values()].map((h) => h.region).filter(Boolean))].sort();
  const cover = (a: Agg) => (a.d14 > 0 ? a.unr / (a.d14 / trendDays) : null);
  const all = sum(groups.flatMap((g) => g.sites));
  const byRegion = regions.map((r) => ({ r, a: sum(groups.filter((g) => g.region === r).flatMap((g) => g.sites)) })).filter((x) => x.a.unr || x.a.d14 || x.a.mtd);

  const numCells = (a: Agg, strong = false) => <>
    {COLS.map(([k]) => <Td key={k} n className={strong ? 'font-extrabold' : ''}>{f0(a[k])}</Td>)}
    <Td n className={strong ? 'font-extrabold' : ''}>{f1(a.d14 / trendDays)}</Td>
    <Td n className={strong ? 'font-extrabold' : ''}>{cover(a) == null ? '' : f0(cover(a))}</Td>
    <Td n className={strong ? 'font-extrabold' : ''}>{f0(a.skus)}</Td><Td n className={`${strong ? 'font-extrabold ' : ''}${a.out ? 'text-red' : ''}`}>{f0(a.out)}</Td>
  </>;

  const mat = (si: number) => {
    const pm = [...(per.perMat.get(si) ?? new Map<number, Agg>()).entries()].sort((x, y) => y[1].unr - x[1].unr).slice(0, 60);
    return <tr><td colSpan={COLS.length + 6} className="bg-appBg/50 p-3">
      <div className="mb-1 text-xs font-extrabold uppercase tracking-wide text-inkSoft">Materials at {SN(si)} (top 60 by stock)</div>
      <TableWrap max="34vh"><thead><tr><Th>Material</Th><Th>Description</Th>{COLS.map(([k, h, tip]) => <Th key={k} n><span title={tip}>{h}</span></Th>)}</tr></thead><tbody>
        {pm.map(([mi, a]) => <tr key={mi}><Td><b>{mats[mi].code}</b></Td><Td>{mats[mi].desc}</Td>{COLS.map(([k]) => <Td key={k} n>{f0(a[k])}</Td>)}</tr>)}
      </tbody></TableWrap></td></tr>;
  };

  return (
    <div>
      <Bar>
        <input type="search" className={small + ' w-56'} placeholder="Depot, mother godown or region" value={q} onChange={(e) => setQ(e.target.value)} />
        <label>Region <select className={small} value={region} onChange={(e) => setRegion(e.target.value)}><option value="">All</option>{regions.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Division <select className={small} value={div} onChange={(e) => setDiv(e.target.value)}><option value="">All</option><option>CCD</option><option>HCD</option></select></label>
        <Seg options={[['cases', 'Cases'], ['pcs', 'Pieces']]} value={unit} onChange={setUnit} />
        <span className="hint">{groups.length} mother godowns · {groups.reduce((n, g) => n + g.sites.length, 0)} locations · hierarchy from {sapMap ? 'SAP table ZMGD_DEPOT' : 'the planning config (refresh from SAP once the depot set is live)'}</span>
      </Bar>
      {byRegion.length > 0 && <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">{byRegion.map(({ r, a }) => (
        <button key={r} className={`card p-3 text-left ${region === r ? 'ring-2 ring-rust' : ''}`} onClick={() => setRegion(region === r ? '' : r)}>
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-inkSoft">{r}</div>
          <div className="text-lg font-extrabold tabular-nums">{f0(a.unr)}</div><div className="hint">stock · {cover(a) == null ? 'no sales' : `${f0(cover(a))} d cover`}</div>
        </button>))}</div>}
      <TableWrap max="70vh">
        <thead><tr><Th>Mother godown / depot</Th><Th>Region</Th>{COLS.map(([k, h, tip]) => <Th key={k} n><span title={tip}>{h}</span></Th>)}<Th n><span title="Average daily sales of the last days">Daily avg</span></Th><Th n><span title="Stock divided by the daily average (days)">Cover (d)</span></Th><Th n><span title="Materials with stock">SKUs</span></Th><Th n><span title="Materials selling in the last days but with no stock">Stock-outs</span></Th></tr></thead>
        <tbody>
          <tr className="bg-appBg/70"><Td className="font-extrabold">All shown</Td><Td />{numCells(all, true)}</tr>
          {groups.map((g) => {
            const list = g.sites.slice().sort((a, b) => (sites[a].code === g.mwh ? -1 : sites[b].code === g.mwh ? 1 : (per.m.get(b)?.unr ?? 0) - (per.m.get(a)?.unr ?? 0)));
            const closed = !!shut[g.mwh], mi = sites.findIndex((x) => x.code === g.mwh);
            return (
              <React.Fragment key={g.mwh}>
                <tr className="cursor-pointer bg-cream" onClick={() => setShut({ ...shut, [g.mwh]: !closed })}>
                  <Td className="font-extrabold">{closed ? '▸' : '▾'} {g.mwh === '—' ? 'No mother godown' : mi >= 0 ? SN(mi) : g.mwh} <span className="hint">· {list.length} locations</span></Td><Td>{g.region}</Td>{numCells(sum(g.sites), true)}
                </tr>
                {!closed && list.map((si) => (
                  <React.Fragment key={si}>
                    <tr className="cursor-pointer hover:bg-appBg/60" onClick={() => setOpen(open === sites[si].code ? '' : sites[si].code)}>
                      <Td className="pl-6">{SN(si)}{sites[si].code === g.mwh ? <span className="hint"> · mother godown</span> : null}</Td><Td>{hier.get(si)?.region}</Td>{numCells(per.m.get(si) ?? zero())}
                    </tr>
                    {open === sites[si].code && mat(si)}
                  </React.Fragment>))}
              </React.Fragment>);
          })}
        </tbody>
      </TableWrap>
      {groups.length === 0 && <div className="hint mt-2">Nothing to show. Refresh from SAP first (Data tab shows the status of each source).</div>}
    </div>
  );
}
