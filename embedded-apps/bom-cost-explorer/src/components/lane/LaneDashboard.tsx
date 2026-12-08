'use client';
/**
 * Budget > Lane wise shipments > Dashboard: the freight KPIs a CPG logistics team looks at, by business line, lane, CRS and truck type.
 * Everything comes from the rows of the run (LaneCrsSet), the truck / business / lane read (LaneTruckSet), the road km of the routes (hub
 * route-distance service) and the PPAC monthly diesel average (same source as the Freight analysis MIS). Read only.
 */
import { useEffect, useMemo, useState } from 'react';
import { Empty, cx } from '../ui';
import { ALL_LANES, fetchLaneTruck, fetchLaneVendor, monthsBetween, routeRows, type LaneCrs, type LaneSel, type TruckRow, type VendorRow } from '@/lib/lane/lane';
import { byBusiness, byCrs, byLaneType, byMonth, byTruck, byVendor, costliestRoutes, kpis, topShare, type GroupRow, type KmOf } from '@/lib/lane/dashboard';
import { kmOf, useDistances } from '@/lib/lane/useDistances';
import { dieselAverage, dieselRowsOf, fetchDieselMonthly } from '@/lib/freight/misReport';

const PALETTE = ['#4F46E5', '#0EA5E9', '#14B8A6', '#F59E0B', '#EC4899', '#8B5CF6', '#22C55E', '#94A3B8'];
const INK = '#1B1F3B', MUTED = '#5B6190';
const inr = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const d1 = (v: number | null) => (v === null ? '—' : v.toLocaleString('en-IN', { maximumFractionDigits: 1 }));
const d2 = (v: number | null) => (v === null ? '—' : v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const pc = (v: number | null) => (v === null ? '—' : `${(v * 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })} %`);
const crore = (v: number) => (v >= 1e7 ? `₹ ${(v / 1e7).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr` : `₹ ${(v / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 2 })} L`);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monName = (ym: string) => `${MON[Number(ym.slice(4, 6)) - 1] ?? ym.slice(4)}${ym.slice(2, 4) !== '' ? ` ${ym.slice(2, 4)}` : ''}`;

function Tile({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-4 shadow-card" style={{ borderTop: `5px solid ${color}` }}>
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="mt-1 text-2xl font-extrabold leading-tight" style={{ color }}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}
function Panel({ title, sub, children, className }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-2xl border border-line bg-panel p-5 shadow-card', className)}>
      <h3 className="text-sm font-bold">{title}</h3>
      {sub && <p className="mb-3 text-xs text-muted">{sub}</p>}
      {children}
    </section>
  );
}

/** bars = freight per month, line = freight per carton */
function MonthChart({ pts }: { pts: { month: string; freight: number; rate: number | null }[] }) {
  if (!pts.length) return <p className="py-6 text-center text-sm text-muted">No data.</p>;
  const W = 640, H = 230, left = 20, base = 188, top = 24;
  const step = (W - left - 10) / pts.length, bw = Math.min(34, step * 0.62);
  const maxF = Math.max(...pts.map((p) => p.freight), 1);
  const rates = pts.map((p) => p.rate).filter((r): r is number => r !== null);
  const minR = rates.length ? Math.min(...rates) : 0, maxR = rates.length ? Math.max(...rates) : 1;
  const ry = (r: number) => 40 + (maxR === minR ? 40 : (1 - (r - minR) / (maxR - minR)) * 90);
  const cx0 = (i: number) => left + step * i + step / 2;
  const line = pts.map((p, i) => (p.rate === null ? null : `${cx0(i)},${ry(p.rate)}`)).filter(Boolean).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Freight per month as bars and freight per carton as a line">
      <defs><linearGradient id="ldBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7C3AED" /><stop offset="1" stopColor="#4F46E5" /></linearGradient></defs>
      {[0, 1, 2, 3].map((i) => <line key={i} x1={left} x2={W - 10} y1={base - i * ((base - top) / 3)} y2={base - i * ((base - top) / 3)} stroke="#ECEEF8" />)}
      {pts.map((p, i) => { const h = (p.freight / maxF) * (base - top); return <rect key={p.month} x={cx0(i) - bw / 2} y={base - h} width={bw} height={Math.max(h, 1)} rx={6} fill="url(#ldBar)"><title>{`${monName(p.month)}: ${crore(p.freight)}`}</title></rect>; })}
      {line && <polyline fill="none" stroke="#EC4899" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" points={line} />}
      {pts.map((p, i) => (p.rate === null ? null : <circle key={p.month} cx={cx0(i)} cy={ry(p.rate)} r={4.5} fill="#EC4899" stroke="#fff" strokeWidth={2}><title>{`${monName(p.month)}: ₹ ${d2(p.rate)} per carton`}</title></circle>))}
      {pts.map((p, i) => <text key={p.month} x={cx0(i)} y={base + 18} textAnchor="middle" fontSize={11} fill={MUTED}>{monName(p.month)}</text>)}
    </svg>
  );
}

function Donut({ rows, total }: { rows: GroupRow[]; total: number }) {
  const R = 60, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <svg viewBox="0 0 160 160" width={190} height={190} role="img" aria-label="Share of freight by business line">
      <g transform="rotate(-90 80 80)" fill="none" strokeWidth={26}>
        {rows.slice(0, 8).map((r, i) => { const len = r.share * C; const el = <circle key={r.key} cx={80} cy={80} r={R} stroke={PALETTE[i % PALETTE.length]} strokeDasharray={`${len} ${C}`} strokeDashoffset={-acc}><title>{`${r.label}: ${pc(r.share)}`}</title></circle>; acc += len; return el; })}
      </g>
      <text x={80} y={78} textAnchor="middle" fontSize={15} fontWeight={800} fill={INK}>{crore(total).replace('₹ ', '₹')}</text>
      <text x={80} y={96} textAnchor="middle" fontSize={11} fill={MUTED}>freight</text>
    </svg>
  );
}

function TwoLines({ a, b, labels, aName, bName }: { a: (number | null)[]; b: (number | null)[]; labels: string[]; aName: string; bName: string }) {
  const W = 640, H = 215, left = 20, base = 178, top = 24;
  const step = labels.length > 1 ? (W - left - 20) / (labels.length - 1) : 0;
  const scale = (v: (number | null)[]) => { const x = v.filter((n): n is number => n !== null); const lo = x.length ? Math.min(...x) : 0, hi = x.length ? Math.max(...x) : 1; return (n: number) => base - ((hi === lo ? 0.5 : (n - lo) / (hi - lo)) * (base - top - 10)) - 6; };
  const sa = scale(a), sb = scale(b);
  const pts = (v: (number | null)[], s: (n: number) => number) => v.map((n, i) => (n === null ? null : `${left + 10 + step * i},${s(n)}`)).filter(Boolean).join(' ');
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${aName} and ${bName} by month`}>
        {[0, 1, 2, 3].map((i) => <line key={i} x1={left} x2={W - 10} y1={base - i * ((base - top) / 3)} y2={base - i * ((base - top) / 3)} stroke="#ECEEF8" />)}
        <polyline fill="none" stroke="#7C3AED" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" points={pts(a, sa)} />
        <polyline fill="none" stroke="#F59E0B" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" points={pts(b, sb)} />
        {a.map((n, i) => (n === null ? null : <circle key={`a${i}`} cx={left + 10 + step * i} cy={sa(n)} r={4} fill="#7C3AED" stroke="#fff" strokeWidth={2}><title>{`${labels[i]}: ${aName} ${d2(n)}`}</title></circle>))}
        {b.map((n, i) => (n === null ? null : <circle key={`b${i}`} cx={left + 10 + step * i} cy={sb(n)} r={4} fill="#F59E0B" stroke="#fff" strokeWidth={2}><title>{`${labels[i]}: ${bName} ${d2(n)}`}</title></circle>))}
        {labels.map((l, i) => <text key={l} x={left + 10 + step * i} y={base + 22} textAnchor="middle" fontSize={11} fill={MUTED}>{l}</text>)}
      </svg>
      <div className="flex gap-4 text-xs font-semibold"><span style={{ color: '#6D28D9' }}>● {aName}</span><span style={{ color: '#B45309' }}>● {bName}</span></div>
    </>
  );
}

function HBars({ rows, valueOf, text, colors }: { rows: GroupRow[]; valueOf: (r: GroupRow) => number; text: (r: GroupRow) => string; colors?: string[] }) {
  const max = Math.max(...rows.map(valueOf), 1);
  return (
    <div className="flex flex-col gap-2.5 text-xs">
      {rows.map((r, i) => {
        const c = (colors ?? PALETTE)[i % (colors ?? PALETTE).length];
        return (
          <div key={r.key} className="grid items-center gap-2.5" style={{ gridTemplateColumns: 'minmax(80px,140px) 1fr minmax(90px,auto)' }}>
            <span className="truncate font-semibold" title={`${r.key} ${r.label}`}>{r.label}</span>
            <div className="h-2.5 rounded-md" style={{ background: `${c}26` }}><div className="h-2.5 rounded-md" style={{ width: `${(valueOf(r) / max) * 100}%`, background: c }} /></div>
            <span className="text-right tabular-nums text-muted">{text(r)}</span>
          </div>
        );
      })}
    </div>
  );
}

export interface DashRun { from: string; to: string; lanes: LaneSel[]; business: string[] }

export default function LaneDashboard({ rows, run }: { rows: LaneCrs[]; run: DashRun }) {
  // truck / business / lane aggregate
  const [trk, setTrk] = useState<{ rows: TruckRow[]; busy: boolean; error: string }>({ rows: [], busy: true, error: '' });
  const sig = `${run.from}|${run.to}|${run.lanes.join(',')}|${run.business.join(',')}`;
  useEffect(() => {
    const ac = new AbortController();
    setTrk({ rows: [], busy: true, error: '' });
    fetchLaneTruck(run.from, run.to, run.lanes, ac.signal, run.business).then((r) => { if (!ac.signal.aborted) setTrk({ rows: r, busy: false, error: '' }); }, (e) => { if (!ac.signal.aborted) setTrk({ rows: [], busy: false, error: e instanceof Error ? e.message : String(e) }); });
    return () => ac.abort();
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  // vendor (transporter) wise
  const [vnd, setVnd] = useState<{ rows: VendorRow[]; busy: boolean; error: string }>({ rows: [], busy: true, error: '' });
  const [vAll, setVAll] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    setVnd({ rows: [], busy: true, error: '' });
    fetchLaneVendor(run.from, run.to, run.lanes, ac.signal, run.business).then((r) => { if (!ac.signal.aborted) setVnd({ rows: r, busy: false, error: '' }); }, (e) => { if (!ac.signal.aborted) setVnd({ rows: [], busy: false, error: e instanceof Error ? e.message : String(e) }); });
    return () => ac.abort();
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  // road km of the routes
  const cityPairs = useMemo(() => ALL_LANES.flatMap((l) => routeRows(rows, l.id)).concat(routeRows(rows, 'OTHER' as never)).map((r) => ({ from: r.fromCity, to: r.toCity })), [rows]);
  const { dist, busy: distBusy } = useDistances(cityPairs);
  const km: KmOf = useMemo(() => (a, b) => kmOf(dist, a, b), [dist]);

  // diesel (PPAC monthly average of the four metros), one request per month of the run
  const months = useMemo(() => monthsBetween(run.from, run.to), [run.from, run.to]);
  const [diesel, setDiesel] = useState<Map<string, number | null>>(new Map());
  const [dieselErr, setDieselErr] = useState('');
  useEffect(() => {
    const ac = new AbortController();
    setDiesel(new Map()); setDieselErr('');
    (async () => {
      let next = 0;
      const worker = async () => {
        while (next < months.length && !ac.signal.aborted) {
          const m = months[next++];
          try {
            const d = await fetchDieselMonthly(`${m.slice(0, 4)}-${m.slice(4, 6)}`, ac.signal);
            const v = Number(dieselAverage(dieselRowsOf(d)));
            if (!ac.signal.aborted) setDiesel((cur) => new Map(cur).set(m, Number.isFinite(v) && v > 0 ? v : null));
          } catch (e) { if (!ac.signal.aborted) { setDieselErr(e instanceof Error ? e.message : String(e)); setDiesel((cur) => new Map(cur).set(m, null)); } }
        }
      };
      await Promise.all([worker(), worker()]);
    })();
    return () => ac.abort();
  }, [months.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const k = useMemo(() => kpis(rows, trk.rows, km), [rows, trk.rows, km]);
  const monthly = useMemo(() => byMonth(rows, km), [rows, km]);
  const biz = useMemo(() => byBusiness(rows, km), [rows, km]);
  const lanes = useMemo(() => byLaneType(rows, km, (id) => ALL_LANES.find((l) => l.id === id)?.label ?? (id === 'OTHER' ? 'Other movements' : id)), [rows, km]);
  const crs = useMemo(() => byCrs(rows, km).slice(0, 8), [rows, km]);
  const trucks = useMemo(() => byTruck(trk.rows).slice(0, 8), [trk.rows]);
  const top = useMemo(() => costliestRoutes(rows, km, 10, 5), [rows, km]);
  const vendors = useMemo(() => byVendor(vnd.rows), [vnd.rows]);
  const dv = diesel.size ? [...diesel.values()].filter((v): v is number => v !== null) : [];
  const dieselAvg = dv.length ? dv.reduce((a, b) => a + b, 0) / dv.length : null;

  if (!rows.length) return <Empty title="No shipments">No shipment for the lanes and business lines chosen in this period.</Empty>;
  const maxRate = Math.max(...lanes.map((l) => l.rate ?? 0), 1);
  const gap = k.actDays !== null && k.stdDays !== null ? k.actDays - k.stdDays : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>
        <Tile label="Total freight cost" value={crore(k.freight)} sub={`${inr(k.shipments)} shipment lines`} color="#4F46E5" />
        <Tile label="Cartons shipped" value={inr(k.cartons)} sub={k.tonnes > 0 ? `${inr(k.tonnes)} tonnes` : undefined} color="#0E9E8E" />
        <Tile label="Freight per carton" value={`₹ ${d2(k.ratePerCarton)}`} color="#D6247F" />
        <Tile label="Freight per km" value={k.perKm === null ? (distBusy ? 'working…' : '—') : `₹ ${d1(k.perKm)}`} sub={k.perKm === null ? 'road km not available yet' : `average shipment · km known for ${pc(k.kmCoverage)} of the freight`} color="#B45309" />
        <Tile label="Cost per tonne" value={k.costPerTonne === null ? '—' : `₹ ${inr(k.costPerTonne)}`} sub="freight / gross weight of the cartons" color="#6D28D9" />
        <Tile label="Transit, actual vs standard" value={k.actDays === null ? '—' : `${d1(k.actDays)} days`} sub={k.stdDays === null ? undefined : `standard ${d1(k.stdDays)} days${gap === null ? '' : ` · ${gap >= 0 ? '+' : ''}${d1(gap)}`}`} color="#0369A1" />
        <Tile label="On-time shipments" value={pc(k.onTime)} sub="actual transit within the standard" color="#0F9D74" />
        <Tile label="Truck fill" value={trk.busy ? 'reading…' : pc(k.fill)} sub={trk.error ? 'truck data not available' : 'loaded volume / truck capacity'} color="#C2410C" />
        <Tile label="Average diesel price" value={dieselAvg === null ? (diesel.size < months.length ? 'reading…' : '—') : `₹ ${d1(dieselAvg)} / L`} sub="PPAC, four metros, monthly average" color="#7C3AED" />
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))' }}>
        <Panel title="Freight cost and cost per carton, by month" sub="Bars: freight · line: freight per carton (₹)"><MonthChart pts={monthly} /></Panel>
        <Panel title="Freight by business line" sub="Share of the freight · material master field Business (MARA-ZBUSINESS)">
          <div className="flex flex-wrap items-center gap-5">
            <Donut rows={biz} total={k.freight} />
            <div className="flex min-w-[220px] flex-1 flex-col gap-2 text-xs">
              {biz.slice(0, 8).map((r, i) => (
                <div key={r.key} className="flex items-center gap-2"><span className="h-3 w-3 rounded" style={{ background: PALETTE[i % PALETTE.length] }} /><span className="flex-1 truncate">{r.label}</span><b>{pc(r.share)}</b><span className="w-20 text-right text-muted">₹ {d1(r.rate)} / ctn</span></div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))' }}>
        <Panel title="Lane comparison" sub="Cost per carton, per km, transit and on-time, each lane">
          <div className="flex flex-col gap-4 text-xs">
            {lanes.map((l, i) => (
              <div key={l.key}>
                <div className="flex justify-between font-bold"><span>{l.label}</span><span style={{ color: PALETTE[i % PALETTE.length] }}>₹ {d1(l.rate)} / ctn</span></div>
                <div className="my-1.5 h-2.5 rounded-md" style={{ background: `${PALETTE[i % PALETTE.length]}26` }}><div className="h-2.5 rounded-md" style={{ width: `${((l.rate ?? 0) / maxRate) * 100}%`, background: PALETTE[i % PALETTE.length] }} /></div>
                <div className="text-muted">{l.perKm === null ? 'per km —' : `₹ ${d1(l.perKm)} per km`} · {inr(l.cartons)} cartons · transit {d1(l.actDays)} d{l.stdDays === null ? '' : ` (std ${d1(l.stdDays)})`} · on-time {pc(l.onTime)}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Top CRS by freight" sub="Freight and cost per carton">
          <HBars rows={crs} valueOf={(r) => r.freight} text={(r) => `${crore(r.freight)} · ₹ ${d1(r.rate)}`} />
        </Panel>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))' }}>
        <Panel title="Truck type performance" sub="Transit, on-time, fill and cost, by truck type (from the shipment details)">
          {trk.busy ? <p className="py-4 text-sm text-muted">Reading the truck data…</p> : trk.error ? <p role="alert" className="py-4 text-sm text-bad">{trk.error}</p> : !trucks.length ? <p className="py-4 text-sm text-muted">No truck data.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="text-left text-[10px] uppercase tracking-wide text-muted"><th className="px-2 py-1.5">Truck type</th><th className="px-2 py-1.5 text-right">Trips</th><th className="px-2 py-1.5 text-right">Transit (d)</th><th className="px-2 py-1.5 text-right">On-time</th><th className="px-2 py-1.5 text-right">Fill</th><th className="px-2 py-1.5 text-right">₹ / carton</th></tr></thead>
                <tbody>
                  {trucks.map((t, i) => (
                    <tr key={t.truck} className="border-t border-line/60">
                      <td className="px-2 py-2 font-semibold"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded" style={{ background: PALETTE[i % PALETTE.length] }} />{t.truck}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{inr(t.trips)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{d1(t.actDays)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{pc(t.onTime)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{t.fill === null ? '—' : <span title={t.fill > 1.2 ? 'above 120 %: check the carton volume (MARM) of the materials' : undefined} style={{ color: t.fill >= 0.8 ? '#0F9D74' : t.fill >= 0.6 ? '#B45309' : '#C2410C', fontWeight: 700 }}>{pc(t.fill)}</span>}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{d2(t.ratePerCarton)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel title="Diesel price vs freight per km" sub="Monthly average diesel (₹ per litre) against freight per km (₹)">
          <TwoLines a={monthly.map((m) => diesel.get(m.month) ?? null)} b={monthly.map((m) => m.perKm)} labels={monthly.map((m) => monName(m.month))} aName="Diesel ₹ / L" bName="Freight ₹ / km" />
          {dieselErr && <p className="mt-1 text-xs text-warn">Diesel prices: {dieselErr}</p>}
        </Panel>
      </div>

      <Panel title="Vendor wise analysis" sub="Transporter of the shipment (VTTK): freight, share, cost, transit, on-time and fill">
        {vnd.busy ? <p className="py-4 text-sm text-muted">Reading the transporter data…</p> : vnd.error ? <p role="alert" className="py-4 text-sm text-bad">{vnd.error}</p> : !vendors.length ? <p className="py-4 text-sm text-muted">No transporter data.</p> : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="rounded-full px-3 py-1 font-bold text-white" style={{ background: '#4F46E5' }}>{inr(vendors.length)} transporters</span>
              <span className="rounded-full px-3 py-1 font-bold text-white" style={{ background: '#EC4899' }}>Top 5 hold {pc(topShare(vendors, 5))} of the freight</span>
              <span className="rounded-full px-3 py-1 font-bold text-white" style={{ background: '#14B8A6' }}>Top 10 hold {pc(topShare(vendors, 10))}</span>
            </div>
            <HBars rows={vendors.slice(0, 8).map((v) => ({ key: v.vendor, label: v.name, freight: v.freight, cartons: v.cartons, rate: v.ratePerCarton, share: v.share, perKm: null, actDays: v.actDays, stdDays: null, onTime: v.onTime }))} valueOf={(r) => r.freight} text={(r) => `${crore(r.freight)} · ${pc(r.share)}`} />
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="sticky top-0 bg-panel text-left text-[10px] uppercase tracking-wide text-muted"><th className="px-2 py-1.5">Transporter</th><th className="px-2 py-1.5 text-right">Trips</th><th className="px-2 py-1.5 text-right">Cartons</th><th className="px-2 py-1.5 text-right">Freight (₹)</th><th className="px-2 py-1.5 text-right">Share</th><th className="px-2 py-1.5 text-right">₹ / carton</th><th className="px-2 py-1.5 text-right">₹ / tonne</th><th className="px-2 py-1.5 text-right">Transit (d)</th><th className="px-2 py-1.5 text-right">On-time</th><th className="px-2 py-1.5 text-right">Fill</th></tr></thead>
                <tbody>
                  {vendors.slice(0, vAll ? 300 : 15).map((v) => (
                    <tr key={v.vendor} className="border-t border-line/60">
                      <td className="px-2 py-2"><span className="font-semibold">{v.name}</span> <span className="font-mono text-muted">{v.vendor}</span></td>
                      <td className="px-2 py-2 text-right tabular-nums">{inr(v.trips)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{inr(v.cartons)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{inr(v.freight)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{pc(v.share)}</td>
                      <td className="px-2 py-2 text-right font-bold tabular-nums">{d2(v.ratePerCarton)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{v.costPerTonne === null ? '—' : inr(v.costPerTonne)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{d1(v.actDays)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{pc(v.onTime)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{pc(v.fill)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {vendors.length > 15 && <button type="button" className="self-start text-xs text-accent underline" onClick={() => setVAll((x) => !x)}>{vAll ? 'Show the top 15' : `Show all ${Math.min(vendors.length, 300)}`}</button>}
          </div>
        )}
      </Panel>

      <Panel title="Top 10 costliest routes" sub="Highest freight per carton, routes with at least 5 shipments">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead><tr className="text-left text-[10px] uppercase tracking-wide text-muted"><th className="px-2 py-1.5">#</th><th className="px-2 py-1.5">Route</th><th className="px-2 py-1.5">From → To</th><th className="px-2 py-1.5 text-right">Shipments</th><th className="px-2 py-1.5 text-right">Cartons</th><th className="px-2 py-1.5 text-right">Freight (₹)</th><th className="px-2 py-1.5 text-right">₹ / carton</th><th className="px-2 py-1.5 text-right">Km</th><th className="px-2 py-1.5 text-right">₹ / km</th><th className="px-2 py-1.5 text-right">Transit (d)</th></tr></thead>
            <tbody>
              {top.map((r, i) => (
                <tr key={`${r.route}|${r.from}|${r.to}`} className="border-t border-line/60">
                  <td className="px-2 py-2 font-bold" style={{ color: PALETTE[i % PALETTE.length] }}>{i + 1}</td>
                  <td className="px-2 py-2"><span className="font-mono font-semibold">{r.route || '—'}</span> <span className="text-muted">{r.text}</span></td>
                  <td className="px-2 py-2 font-mono">{r.from} → {r.to}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{inr(r.shipments)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{inr(r.cartons)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{inr(r.freight)}</td>
                  <td className="px-2 py-2 text-right font-bold tabular-nums">{d2(r.rate)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{r.km === null ? '—' : inr(r.km)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{d1(r.perKm)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{d1(r.actDays)}{r.stdDays === null ? '' : <span className="text-muted"> / {d1(r.stdDays)}</span>}</td>
                </tr>
              ))}
              {!top.length && <tr><td colSpan={10} className="px-2 py-5 text-center text-muted">No route with 5 or more shipments and a freight cost.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="text-xs text-muted">Freight per km and transit use the road distance between the plants&apos; places (OpenStreetMap, indicative) and the route master. Truck fill = carton volume (material master, unit KAR) / truck capacity (ZMM_TRUCK_DIMEN). On-time = actual transit not above the standard. Business line = MARA-ZBUSINESS.</p>
    </div>
  );
}
