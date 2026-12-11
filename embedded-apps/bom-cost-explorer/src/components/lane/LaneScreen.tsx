'use client';
/**
 * Budget > Lane wise shipments (logistics budget): this year's cartons and freight of the two lanes (MFG unit -> Mother godown, Mother godown
 * -> Selling depot) by route and CRS, the ratio of each lane's quantity against the overall quantity, the shipments behind them, and a
 * driver-based simulation of next year's freight (CRS cartons x carton rate). Read only; the simulation stays in this browser.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FileSpreadsheet, Play, RotateCcw } from 'lucide-react';
import PlanFrame from '../plan/PlanFrame';
import { Button, Card, Empty, Field, Segmented, Stat, cx, inputCls } from '../ui';
import { exportTable, type XCol } from '@/lib/client/export';
import {
  DEFAULT_DRIVERS, LANE_TYPES, MAX_SHIPMENT_ROWS, crsRows, ALL_LANE_IDS, BUSINESS_LINES, SELECTABLE_LANES, clearLaneCache, fetchLaneCrs, fetchShipments, fyLabel, fyMonths, fyStartYear, laneTotals, monthEnd, monthStart, monthsWithData,
  ALL_LANES, EXTRA_LANES, freightPerKm, laneTotal, routeRows, simulate, type CrsRow, type Drivers, type LaneCrs, type LaneKey, type LaneSel, type LaneType, type Overrides, type ShipmentRow, type SimLane, type Totals,
} from '@/lib/lane/lane';
import { toDay } from '@/lib/wac/dates';
import LaneDashboard from './LaneDashboard';
import { kmOf, useDistances } from '@/lib/lane/useDistances';
import type { Dist } from '@/lib/freight/distance';

const th = 'sticky top-0 z-10 whitespace-nowrap bg-sunken px-2 py-1.5 text-left text-[10px] font-semibold tracking-wide text-muted';
const thN = `${th} text-right`;
const td = 'whitespace-nowrap px-2 py-1 align-middle';
const tdN = `${td} num text-right`;
const PAGE_ROWS = 200;
const int = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
/** Cartons = quantity / pieces per carton, so shipment-level values are fractional. */
const ctn = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 2 });
const money = (v: number) => v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lakh = (v: number) => (v / 100000).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (v: number | null) => (v === null ? '—' : `${(v * 100).toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`);
const rate = (v: number | null) => (v === null ? '—' : money(v));
const monthInput = (ym: string) => `${ym.slice(0, 4)}-${ym.slice(4, 6)}`;
const fromInput = (v: string) => v.replace('-', '');
const laneLabel = (id: string) => ALL_LANES.find((l) => l.id === id)?.label ?? id;

type Tab = 'dashboard' | 'analysis' | 'between' | 'breakup' | 'budget';
interface Run { rows: LaneCrs[]; ms: number; range: string; from: string; to: string; lanes: LaneSel[]; business: string[]; cached: number }

function More({ shown, total, onMore }: { shown: number; total: number; onMore: (n: number) => void }) {
  if (total <= shown) return null;
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 border-t border-line bg-sunken/40 px-3 py-2 text-xs text-muted">
      <span>Showing {shown.toLocaleString()} of {total.toLocaleString()} rows (the export holds all).</span>
      <Button size="sm" variant="ghost" onClick={() => onMore(shown + 500)}>Show 500 more</Button>
      <Button size="sm" variant="ghost" onClick={() => onMore(total)}>Show all</Button>
    </div>
  );
}

const days = (v: number | null) => (v === null ? '—' : v.toLocaleString('en-IN', { maximumFractionDigits: 1 }));
const kmText = (v: number | null) => (v === null ? '—' : Math.round(v).toLocaleString('en-IN'));

export default function LaneScreen() {
  const today = toDay(new Date());
  const [fy, setFy] = useState(fyStartYear(today));
  const [fromM, setFromM] = useState(fyMonths(fyStartYear(today))[0]);
  const [toM, setToM] = useState(`${today.slice(0, 4)}${today.slice(5, 7)}`);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [run, setRun] = useState<Run | null>(null);
  const [state, setState] = useState<{ busy: boolean; error: string; progress?: string }>({ busy: false, error: '' });
  const [lanesSel, setLanesSel] = useState<LaneSel[]>(ALL_LANE_IDS);
  const [bizSel, setBizSel] = useState<string[]>([]);
  const ctl = useRef<AbortController | null>(null);
  // breakup tab
  const [bLane, setBLane] = useState<LaneKey | ''>('');
  const [bRoute, setBRoute] = useState('');
  const [bFromP, setBFromP] = useState('');
  const [bToP, setBToP] = useState('');
  // analysis selection: lane and supplying -> receiving plant
  const [sLane, setSLane] = useState<LaneKey | ''>('');
  const [sFromP, setSFromP] = useState('');
  const [sToP, setSToP] = useState('');
  const [bFrom, setBFrom] = useState('');
  const [bTo, setBTo] = useState('');
  const [ship, setShip] = useState<{ rows: ShipmentRow[]; ms: number; cut: boolean; busy: boolean; error: string; asked: string } | null>(null);
  const shipCtl = useRef<AbortController | null>(null);

  const pickFy = (y: number) => { setFy(y); const m = fyMonths(y); setFromM(m[0]); setToM(m[11]); };
  const execute = async () => {
    ctl.current?.abort();
    const ac = new AbortController(); ctl.current = ac;
    setState({ busy: true, error: '', progress: '' });
    try {
      const r = await fetchLaneCrs(fromM, toM, lanesSel, ac.signal, (d, n) => !ac.signal.aborted && setState({ busy: true, error: '', progress: `${d} of ${n} months` }), bizSel);
      if (ac.signal.aborted) return;
      const range = `${monthInput(fromM)} to ${monthInput(toM)}`;
      setRun({ rows: r.rows, ms: r.ms, range, from: fromM, to: toM, lanes: lanesSel, business: bizSel, cached: r.cached });
      setBFrom(monthStart(fromM)); setBTo(monthEnd(toM));
      setShip(null);
      setState({ busy: false, error: '' });
    } catch (e) { if (!ac.signal.aborted) setState({ busy: false, error: e instanceof Error ? e.message : String(e) }); }
  };

  const runShip = async (lane: LaneKey | '' = bLane, route = bRoute, from = bFrom, to = bTo, fp = bFromP, tp = bToP, biz: string[] = run?.business ?? []) => {
    shipCtl.current?.abort();
    const ac = new AbortController(); shipCtl.current = ac;
    setShip((s) => ({ rows: s?.rows ?? [], ms: 0, cut: false, busy: true, error: '', asked: '' }));
    try {
      const r = await fetchShipments(from, to, lane, route, fp, tp, ac.signal, biz);
      if (!ac.signal.aborted) setShip({ rows: r.rows, ms: r.ms, cut: r.cut, busy: false, error: '', asked: `${from} to ${to}${lane ? ` · ${laneLabel(lane)}` : ''}${route ? ` · route ${route.toUpperCase()}` : ''}${fp ? ` · from ${fp.toUpperCase()}` : ''}${tp ? ` · to ${tp.toUpperCase()}` : ''}` });
    } catch (e) { if (!ac.signal.aborted) setShip({ rows: [], ms: 0, cut: false, busy: false, error: e instanceof Error ? e.message : String(e), asked: '' }); }
  };
  const openBreakup = (lane: LaneKey, route: string) => { setBLane(lane); setBRoute(route); setBFromP(sFromP); setBToP(sToP); setTab('breakup'); void runShip(lane, route, bFrom, bTo, sFromP, sToP); };

  const all = run?.rows ?? [];
  const tot = useMemo(() => laneTotals(all), [all]);
  const crs = useMemo(() => crsRows(all), [all]);
  const fp = sFromP.trim().toUpperCase(); const tp = sToP.trim().toUpperCase();
  const view = useMemo(() => (!sLane && !fp && !tp ? all : all.filter((r) => (!sLane || r.lane === sLane) && (!fp || r.from === fp) && (!tp || r.to === tp))), [all, sLane, fp, tp]);
  const vTot = useMemo(() => laneTotals(view), [view]);
  const vCrs = useMemo(() => crsRows(view), [view]);
  const months = useMemo(() => monthsWithData(all), [all]);

  return (
    <PlanFrame active="lane-shipments">
      <div>
        <h1 className="text-lg font-semibold">Lane wise shipments · logistics budget</h1>
        <p className="text-xs text-muted">Freight cost is the shipment value. Carton rate = freight / cartons. Lanes: MFG unit → Mother godown and Mother godown → Selling depot (mother godowns from ZMGD_DEPOT). Shipment details as in ZMM_SHIPMENT_DTL_TRUCK_DTL, freight from the shipment cost items (ZVTTKJOIN), counted once per delivery and shared over its items by cartons.</p>
      </div>
      <Card title="Base period (this year)" bodyClass="flex flex-wrap items-end gap-3">
        <Field label="Financial year">{(id) => (
          <select id={id} className={cx(inputCls, 'w-36')} value={fy} onChange={(e) => pickFy(Number(e.target.value))}>
            {[0, 1, 2, 3].map((i) => { const y = fyStartYear(today) - i; return <option key={y} value={y}>{fyLabel(y)}</option>; })}
          </select>)}</Field>
        <Field label="From month">{(id) => <input id={id} type="month" className={cx(inputCls, 'w-40')} value={monthInput(fromM)} max={monthInput(toM)} onChange={(e) => e.target.value && setFromM(fromInput(e.target.value))} />}</Field>
        <Field label="To month">{(id) => <input id={id} type="month" className={cx(inputCls, 'w-40')} value={monthInput(toM)} min={monthInput(fromM)} onChange={(e) => e.target.value && setToM(fromInput(e.target.value))} />}</Field>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-xs font-medium text-muted">Lanes</legend>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {SELECTABLE_LANES.map((l) => (
              <label key={l.id} className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={lanesSel.includes(l.id)} onChange={(e) => setLanesSel((cur) => (e.target.checked ? ALL_LANE_IDS.filter((x) => x === l.id || cur.includes(x)) : cur.filter((x) => x !== l.id)))} /> {l.label}
              </label>
            ))}
            <button type="button" className="text-xs text-accent underline" onClick={() => setLanesSel(lanesSel.length === ALL_LANE_IDS.length ? [] : ALL_LANE_IDS)}>{lanesSel.length === ALL_LANE_IDS.length ? 'Clear' : 'All lanes'}</button>
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-xs font-medium text-muted">Business line (MARA-ZBUSINESS)</legend>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {BUSINESS_LINES.map((b) => (
              <label key={b.id} className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={bizSel.includes(b.id)} onChange={(e) => setBizSel((cur) => (e.target.checked ? [...cur, b.id] : cur.filter((x) => x !== b.id)))} /> {b.label}
              </label>
            ))}
            <button type="button" className="text-xs text-accent underline" onClick={() => setBizSel(bizSel.length ? [] : BUSINESS_LINES.map((b) => b.id))}>{bizSel.length ? 'All business lines' : 'Choose all'}</button>
            <span className="text-xs text-faint">{bizSel.length ? `${bizSel.length} chosen` : 'none ticked = every business line'}</span>
          </div>
        </fieldset>
        <Button variant="run" onClick={execute} disabled={state.busy || fromM > toM || !lanesSel.length}><Play size={14} /> {state.busy ? `Reading from SAP… ${state.progress ?? ''}` : 'Execute'}</Button>
        <span className="pb-2 text-xs text-faint">One small read per month, a few at a time (finished months are kept for 30 minutes); only the lanes ticked are read. The shipments are read when you open the breakup.</span>
      </Card>
      {state.error && <p role="alert" className="flex items-center gap-2 rounded-xl border border-bad/40 bg-bad/5 px-3 py-2 text-sm text-bad"><AlertTriangle size={15} /> {state.error}</p>}
      {!run && !state.busy && !state.error && <Empty title="No report yet">Choose the base period and select Execute.</Empty>}
      {run && (
        <>
          <div className="w-[56rem] max-w-full"><Segmented<Tab> size="sm" label="Report" value={tab} onChange={setTab} options={[{ value: 'dashboard', label: 'Dashboard' }, { value: 'analysis', label: 'Lane and CRS analysis' }, { value: 'between', label: 'Unit ↔ unit, depot ↔ depot' }, { value: 'breakup', label: 'Shipment breakup' }, { value: 'budget', label: 'Budget simulation' }]} /></div>
          {run.business.length > 0 && <p role="status" className="rounded-xl border border-accent/30 bg-accent/5 px-3 py-2 text-xs text-accent">Business line: {run.business.map((b) => BUSINESS_LINES.find((x) => x.id === b)?.label ?? b).join(', ')}. Every figure below is for these business lines only.</p>}
          {(run.lanes.length < ALL_LANE_IDS.length) && <p role="status" className="rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-xs text-warn">Only these lanes were read: {run.lanes.map((l) => SELECTABLE_LANES.find((x) => x.id === l)?.label).join(', ')}. "Overall" means these lanes{run.lanes.includes('MFG2MG') && run.lanes.includes('MG2DEP') ? '' : '; the budget simulation needs both budget lanes (MFG unit → Mother godown and Mother godown → Selling depot)'}.</p>}
          {tab === 'analysis' && (
            <>
              <Card title="Selection" bodyClass="flex flex-wrap items-end gap-3">
                <Field label="Lane">{(id) => (
                  <select id={id} className={cx(inputCls, 'w-64')} value={sLane} onChange={(e) => setSLane(e.target.value as LaneKey | '')}>
                    <option value="">All movements</option>{ALL_LANES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                  </select>)}</Field>
                <Field label="Supplying plant">{(id) => <input id={id} className={cx(inputCls, 'w-28')} value={sFromP} maxLength={4} placeholder="e.g. UN13" onChange={(e) => setSFromP(e.target.value.toUpperCase())} />}</Field>
                <Field label="Receiving plant">{(id) => <input id={id} className={cx(inputCls, 'w-28')} value={sToP} maxLength={4} placeholder="e.g. DP29" onChange={(e) => setSToP(e.target.value.toUpperCase())} />}</Field>
                {(sLane || fp || tp) && <Button onClick={() => { setSLane(''); setSFromP(''); setSToP(''); }}>Clear</Button>}
                <span className="pb-2 text-xs text-faint">Narrows the tables below ("overall" then means the selected movements). Lane 1 = plants UN… / 3P… to a mother godown; Lane 2 = mother godown to selling depot.</span>
              </Card>
              <Analysis run={run} tot={vTot} crs={vCrs} all={view} onBreakup={openBreakup} />
            </>
          )}
          {tab === 'dashboard' && <LaneDashboard rows={all} run={{ from: run.from, to: run.to, lanes: run.lanes, business: run.business }} />}
          {tab === 'between' && <Between all={view} onBreakup={openBreakup} />}
          {tab === 'breakup' && (
            <Breakup fromP={bFromP} setFromP={setBFromP} toP={bToP} setToP={setBToP} lane={bLane} setLane={setBLane} route={bRoute} setRoute={setBRoute} from={bFrom} setFrom={setBFrom} to={bTo} setTo={setBTo} ship={ship} onRun={() => void runShip()} />
          )}
          {tab === 'budget' && <Budget key={fy} fy={fy} run={run} tot={tot} crs={crs} months={months} />}
        </>
      )}
    </PlanFrame>
  );
}

/* ------------------------------------------------------------ analysis ------------------------------------------------------------ */
function LaneCards({ tot }: { tot: ReturnType<typeof laneTotals> }) {
  const share = (c: number) => (tot.overall.cartons > 0 ? c / tot.overall.cartons : null);
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {LANE_TYPES.map((l) => { const t = tot.lanes[l.id]; return <Stat key={l.id} label={l.label} value={`${int(t.cartons)} cartons`} sub={`INR ${lakh(t.freight)} lakh · ${rate(t.rate)} / carton · ${pct(share(t.cartons))} of overall qty`} />; })}
      <Stat label="Other movements" value={`${int(tot.other.cartons)} cartons`} sub={`plants outside the two lanes · ${pct(share(tot.other.cartons))} of overall qty`} />
      <Stat label="Overall" value={`${int(tot.overall.cartons)} cartons`} sub={`INR ${lakh(tot.overall.freight)} lakh · all shipments of the period`} />
    </div>
  );
}

function Analysis({ run, tot, crs, all, onBreakup }: { run: Run; tot: ReturnType<typeof laneTotals>; crs: CrsRow[]; all: LaneCrs[]; onBreakup: (lane: LaneKey, route: string) => void }) {
  const [limit, setLimit] = useState(PAGE_ROWS);
  const cityPairs = useMemo(() => LANE_TYPES.flatMap((l) => routeRows(all, l.id)).map((r) => ({ from: r.fromCity, to: r.toCity })), [all]);
  const { dist, busy: distBusy, error: distError } = useDistances(cityPairs);
  if (!all.length) return <Empty title="No shipments">SAP returned no shipment for {run.range}.</Empty>;
  const noLane = tot.lanes.MFG2MG.cartons === 0 && tot.lanes.MG2DEP.cartons === 0;
  const exportAnalysis = (fmt: 'xlsx' | 'csv') => {
    const cols: XCol[] = [
      { header: 'CRS code', width: 18, get: (i) => crs[i].crs }, { header: 'CRS', width: 36, get: (i) => crs[i].text },
      { header: 'Overall cartons', width: 14, dp: 0, get: (i) => crs[i].overall.cartons },
      { header: 'MFG→MG cartons', width: 14, dp: 0, get: (i) => crs[i].mfg.cartons }, { header: 'MFG→MG % of overall', width: 14, dp: 4, get: (i) => crs[i].mfgOfOverall },
      { header: 'MFG→MG freight (INR)', width: 18, dp: 2, curr: 'INR', get: (i) => crs[i].mfg.freight }, { header: 'MFG→MG rate / carton', width: 14, dp: 2, curr: 'INR', get: (i) => crs[i].mfg.rate },
      { header: 'MG→Depot cartons', width: 14, dp: 0, get: (i) => crs[i].dep.cartons }, { header: 'MG→Depot % of overall', width: 14, dp: 4, get: (i) => crs[i].depOfOverall },
      { header: 'MG→Depot freight (INR)', width: 18, dp: 2, curr: 'INR', get: (i) => crs[i].dep.freight }, { header: 'MG→Depot rate / carton', width: 14, dp: 2, curr: 'INR', get: (i) => crs[i].dep.rate },
      { header: 'Depot qty / MFG qty', width: 14, dp: 4, get: (i) => crs[i].depToMfg },
    ];
    const routes = LANE_TYPES.flatMap((l) => routeRows(all, l.id).map((r) => ({ l, r })));
    void exportTable({
      fmt, name: 'Lane and CRS freight', count: crs.length, cols,
      extraSheets: [{ name: 'Lanes and routes', count: routes.length, cols: [
        { header: 'Lane', width: 28, get: (i) => routes[i].l.label }, { header: 'Route', width: 10, get: (i) => routes[i].r.route }, { header: 'Route name', width: 30, get: (i) => routes[i].r.text },
        { header: 'From', width: 8, get: (i) => routes[i].r.from }, { header: 'To', width: 8, get: (i) => routes[i].r.to },
        { header: 'Shipments', width: 10, dp: 0, get: (i) => routes[i].r.shipments }, { header: 'Cartons', width: 12, dp: 0, get: (i) => routes[i].r.cartons },
        { header: '% of lane cartons', width: 12, dp: 4, get: (i) => routes[i].r.share }, { header: 'Freight (INR)', width: 16, dp: 2, curr: 'INR', get: (i) => routes[i].r.freight }, { header: 'Rate / carton (INR)', width: 14, dp: 2, curr: 'INR', get: (i) => routes[i].r.rate },
        { header: 'Standard transit (days)', width: 12, dp: 1, get: (i) => routes[i].r.stdDays }, { header: 'Actual transit (days)', width: 12, dp: 1, get: (i) => routes[i].r.actDays },
        { header: 'Actual distance (km)', width: 12, dp: 0, get: (i) => kmOf(dist, routes[i].r.fromCity, routes[i].r.toCity) }, { header: 'Freight per km (avg shipment, INR)', width: 16, dp: 2, curr: 'INR', get: (i) => freightPerKm(routes[i].r.freight, routes[i].r.shipments, kmOf(dist, routes[i].r.fromCity, routes[i].r.toCity)) },
      ] }],
      extraParams: [['Report', 'Logistics budget base: cartons and freight by lane, route and CRS'], ['Period', run.range], ['Carton rate', 'freight / cartons; freight of a delivery shared over its items by cartons']],
    });
  };
  return (
    <div className="flex flex-col gap-3">
      <LaneCards tot={tot} />
      {noLane && <p role="status" className="rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-warn">No shipment of this period falls in the two lanes: the plants are not in ZMGD_DEPOT as mother godowns / depots. Everything is shown under Other movements.</p>}
      <Card title="Quantity ratio against the overall quantity, by CRS" actions={<span className="flex gap-1"><Button size="sm" onClick={() => exportAnalysis('xlsx')} disabled={!crs.length}><FileSpreadsheet size={14} /> Excel</Button><Button size="sm" variant="ghost" onClick={() => exportAnalysis('csv')} disabled={!crs.length}>CSV</Button></span>} bodyClass="p-0">
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full text-xs leading-tight">
            <caption className="sr-only">Cartons by CRS: overall, MFG to mother godown, mother godown to depot, with ratios and carton rates</caption>
            <thead><tr><th className={th}>CRS</th><th className={thN}>Overall cartons</th><th className={thN}>MFG→MG cartons</th><th className={thN} title="MFG→MG cartons / overall cartons of the CRS">% of overall</th><th className={thN} title="share of the lane's cartons">% of lane</th><th className={thN}>Freight (INR)</th><th className={thN}>Rate / carton</th>
              <th className={thN}>MG→Depot cartons</th><th className={thN} title="MG→Depot cartons / overall cartons of the CRS">% of overall</th><th className={thN}>% of lane</th><th className={thN}>Freight (INR)</th><th className={thN}>Rate / carton</th><th className={thN} title="MG→Depot cartons / MFG→MG cartons: the ratio the budget uses">Depot / MFG</th></tr></thead>
            <tbody>
              {crs.slice(0, limit).map((r) => (
                <tr key={r.crs} className="border-t border-line/60 hover:bg-sunken/40">
                  <td className={cx(td, 'max-w-[20rem] truncate')} title={`${r.crs} ${r.text}`}><span className="font-mono text-accent">{r.crs}</span> <span className="text-muted">{r.text}</span></td>
                  <td className={tdN}>{int(r.overall.cartons)}</td>
                  <td className={cx(tdN, 'font-semibold')}>{int(r.mfg.cartons)}</td><td className={tdN}>{pct(r.mfgOfOverall)}</td><td className={tdN}>{pct(r.mfgShare)}</td><td className={tdN}>{r.mfg.freight ? money(r.mfg.freight) : '—'}</td><td className={tdN}>{rate(r.mfg.rate)}</td>
                  <td className={cx(tdN, 'font-semibold')}>{int(r.dep.cartons)}</td><td className={tdN}>{pct(r.depOfOverall)}</td><td className={tdN}>{pct(r.depShare)}</td><td className={tdN}>{r.dep.freight ? money(r.dep.freight) : '—'}</td><td className={tdN}>{rate(r.dep.rate)}</td>
                  <td className={tdN}>{r.depToMfg === null ? '—' : r.depToMfg.toLocaleString('en-IN', { maximumFractionDigits: 3 })}</td>
                </tr>
              ))}
              {!crs.length && <tr><td colSpan={13} className="px-3 py-6 text-center text-muted">No CRS movement in the two lanes.</td></tr>}
            </tbody>
            <tfoot><tr className="border-t-2 border-line font-bold"><td className={td}>Total</td><td className={tdN}>{int(tot.overall.cartons)}</td>
              <td className={tdN}>{int(tot.lanes.MFG2MG.cartons)}</td><td className={tdN}>{pct(tot.overall.cartons ? tot.lanes.MFG2MG.cartons / tot.overall.cartons : null)}</td><td className={tdN}>{tot.lanes.MFG2MG.cartons ? '100.0 %' : '—'}</td><td className={tdN}>{money(tot.lanes.MFG2MG.freight)}</td><td className={tdN}>{rate(tot.lanes.MFG2MG.rate)}</td>
              <td className={tdN}>{int(tot.lanes.MG2DEP.cartons)}</td><td className={tdN}>{pct(tot.overall.cartons ? tot.lanes.MG2DEP.cartons / tot.overall.cartons : null)}</td><td className={tdN}>{tot.lanes.MG2DEP.cartons ? '100.0 %' : '—'}</td><td className={tdN}>{money(tot.lanes.MG2DEP.freight)}</td><td className={tdN}>{rate(tot.lanes.MG2DEP.rate)}</td>
              <td className={tdN}>{tot.lanes.MFG2MG.cartons ? (tot.lanes.MG2DEP.cartons / tot.lanes.MFG2MG.cartons).toLocaleString('en-IN', { maximumFractionDigits: 3 }) : '—'}</td></tr></tfoot>
          </table>
        </div>
        <More shown={Math.min(limit, crs.length)} total={crs.length} onMore={setLimit} />
      </Card>
      {LANE_TYPES.map((l) => <LaneRoutes key={l.id} lane={l.id} label={l.label} all={all} t={tot.lanes[l.id]} onBreakup={onBreakup} dist={dist} />)}
      {(distBusy || distError) && <p role={distError ? 'alert' : 'status'} className={cx('rounded-xl border px-3 py-2 text-xs', distError ? 'border-bad/40 bg-bad/5 text-bad' : 'border-line bg-sunken text-muted')}>{distError ? `Distances not available: ${distError}` : 'Working out the road distances between the plants (kept after the first time)…'}</p>}
    </div>
  );
}

/** Shipments between two plants of the same kind (MFG unit -> MFG unit, selling depot -> selling depot): kept out of the two budget lanes */
function Between({ all, onBreakup }: { all: LaneCrs[]; onBreakup: (lane: LaneKey, route: string) => void }) {
  const cityPairs = useMemo(() => EXTRA_LANES.flatMap((l) => routeRows(all, l.id)).map((r) => ({ from: r.fromCity, to: r.toCity })), [all]);
  const { dist, busy: distBusy, error: distError } = useDistances(cityPairs);
  const tots = EXTRA_LANES.map((l) => ({ l, t: laneTotal(all, l.id) }));
  if (!tots.some((x) => x.t.cartons > 0 || x.t.shipments > 0)) return <Empty title="No such movement">No MFG unit to MFG unit or selling depot to selling depot shipment in this period.</Empty>;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tots.map(({ l, t }) => <Stat key={l.id} label={l.label} value={`${ctn(t.cartons)} cartons`} sub={`INR ${lakh(t.freight)} lakh · ${rate(t.rate)} / carton · ${int(t.shipments)} shipments`} />)}
      </div>
      {tots.map(({ l, t }) => <LaneRoutes key={l.id} lane={l.id} label={l.label} all={all} t={t} onBreakup={onBreakup} dist={dist} />)}
      {(distBusy || distError) && <p role={distError ? 'alert' : 'status'} className={cx('rounded-xl border px-3 py-2 text-xs', distError ? 'border-bad/40 bg-bad/5 text-bad' : 'border-line bg-sunken text-muted')}>{distError ? `Distances not available: ${distError}` : 'Working out the road distances between the plants…'}</p>}
      <p className="text-xs text-muted">These movements are not part of the two budget lanes (MFG → Mother godown, Mother godown → Depot). MFG unit = plant starting UN or 3P; selling depot = ZMGD_DEPOT-WERKS. Use Shipments on a route for the shipment breakup.</p>
    </div>
  );
}

function LaneRoutes({ lane, label, all, t, onBreakup, dist }: { lane: LaneKey; label: string; all: LaneCrs[]; t: Totals; onBreakup: (lane: LaneKey, route: string) => void; dist: Map<string, Dist> }) {
  const rows = useMemo(() => routeRows(all, lane), [all, lane]);
  const [limit, setLimit] = useState(PAGE_ROWS);
  return (
    <Card title={`${label}: lanes (routes)`} bodyClass="p-0">
      <div className="max-h-[50vh] overflow-auto">
        <table className="w-full text-xs leading-tight">
          <thead><tr><th className={th}>Route</th><th className={th}>Route name</th><th className={th}>From</th><th className={th}>To</th><th className={thN}>Shipments</th><th className={thN}>Cartons</th><th className={thN}>% of lane</th><th className={thN}>Freight (INR)</th><th className={thN}>Rate / carton</th><th className={thN} title="Route master transit time (TVRO-TRAZTD, as in ZVTTKJOIN)">Std transit (days)</th><th className={thN} title="Shipment end date - start date (VTTK DATEN - DATBG), weighted by cartons">Actual transit (days)</th><th className={thN} title="Road distance between the two plants' places (OpenStreetMap / OSRM), indicative">Actual distance (km)</th><th className={thN} title="Freight of an average shipment of the route / actual distance">Freight / km (INR)</th><th className={th} /></tr></thead>
          <tbody>
            {rows.slice(0, limit).map((r) => (
              <tr key={`${r.route}|${r.from}|${r.to}`} className="border-t border-line/60 hover:bg-sunken/40">
                <td className={cx(td, 'font-mono font-semibold')}>{r.route || '—'}</td><td className={td}>{r.text || '—'}</td><td className={cx(td, 'font-mono')}>{r.from}</td><td className={cx(td, 'font-mono')}>{r.to}</td>
                <td className={tdN}>{int(r.shipments)}</td><td className={cx(tdN, 'font-semibold')}>{int(r.cartons)}</td><td className={tdN}>{pct(r.share)}</td><td className={tdN}>{r.freight ? money(r.freight) : '—'}</td><td className={tdN}>{rate(r.rate)}</td>
                <td className={tdN}>{days(r.stdDays)}</td><td className={tdN}>{days(r.actDays)}</td>{(() => { const km = kmOf(dist, r.fromCity, r.toCity); return <><td className={tdN} title={`${r.fromCity || '—'} → ${r.toCity || '—'}`}>{kmText(km)}</td><td className={tdN}>{rate(freightPerKm(r.freight, r.shipments, km))}</td></>; })()}
                <td className={td}><Button size="sm" variant="ghost" onClick={() => onBreakup(lane, r.route)}>Shipments</Button></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={14} className="px-3 py-5 text-center text-muted">No shipment in this lane for the period.</td></tr>}
          </tbody>
          {rows.length > 0 && <tfoot><tr className="border-t-2 border-line font-bold"><td className={td} colSpan={4}>Lane total</td><td className={tdN}>{int(t.shipments)}</td><td className={tdN}>{int(t.cartons)}</td><td className={tdN}>100.0 %</td><td className={tdN}>{money(t.freight)}</td><td className={tdN}>{rate(t.rate)}</td><td colSpan={5} /></tr></tfoot>}
        </table>
      </div>
      <More shown={Math.min(limit, rows.length)} total={rows.length} onMore={setLimit} />
    </Card>
  );
}

/* ------------------------------------------------------------ shipment breakup ------------------------------------------------------------ */
function Breakup({ fromP, setFromP, toP, setToP, lane, setLane, route, setRoute, from, setFrom, to, setTo, ship, onRun }: {
  fromP: string; setFromP: (v: string) => void; toP: string; setToP: (v: string) => void;
  lane: LaneKey | ''; setLane: (v: LaneKey | '') => void; route: string; setRoute: (v: string) => void; from: string; setFrom: (v: string) => void; to: string; setTo: (v: string) => void;
  ship: { rows: ShipmentRow[]; ms: number; cut: boolean; busy: boolean; error: string; asked: string } | null; onRun: () => void;
}) {
  const [limit, setLimit] = useState(PAGE_ROWS);
  const [q, setQ] = useState('');
  useEffect(() => setLimit(PAGE_ROWS), [ship, q]);
  const rows = useMemo(() => { const s = q.trim().toLowerCase(); return (ship?.rows ?? []).filter((r) => !s || `${r.shipment} ${r.delivery} ${r.route} ${r.routeText} ${r.from} ${r.to}`.toLowerCase().includes(s)); }, [ship, q]);
  const tot = useMemo(() => rows.reduce((a, r) => ({ c: a.c + r.cartons, f: a.f + r.freight }), { c: 0, f: 0 }), [rows]);
  // freight of a whole shipment (all its deliveries read) against the road km between its two plants' places
  const shipFreight = useMemo(() => { const m = new Map<string, number>(); for (const r of ship?.rows ?? []) m.set(r.shipment, (m.get(r.shipment) ?? 0) + r.freight); return m; }, [ship]);
  const cityPairs = useMemo(() => (ship?.rows ?? []).map((r) => ({ from: r.fromCity, to: r.toCity })), [ship]);
  const { dist, busy: distBusy, error: distError } = useDistances(cityPairs);
  const perKm = (r: ShipmentRow) => { const km = kmOf(dist, r.fromCity, r.toCity); const f = shipFreight.get(r.shipment) ?? 0; return km && f > 0 ? f / km : null; };
  const doExport = (fmt: 'xlsx' | 'csv') => void exportTable({
    fmt, name: 'Shipment breakup', count: rows.length,
    cols: [
      { header: 'Shipment', width: 12, get: (i) => rows[i].shipment }, { header: 'Delivery', width: 12, get: (i) => rows[i].delivery }, { header: 'Shipment date', width: 13, get: (i) => rows[i].date },
      { header: 'Lane', width: 28, get: (i) => laneLabel(rows[i].lane) }, { header: 'Route', width: 9, get: (i) => rows[i].route }, { header: 'Route name', width: 28, get: (i) => rows[i].routeText },
      { header: 'From', width: 8, get: (i) => rows[i].from }, { header: 'To', width: 8, get: (i) => rows[i].to }, { header: 'Truck type', width: 11, get: (i) => rows[i].truck },
      { header: 'Items', width: 8, dp: 0, get: (i) => rows[i].items }, { header: 'Cartons', width: 11, dp: 2, get: (i) => rows[i].cartons },
      { header: 'Freight (INR)', width: 16, dp: 2, curr: 'INR', get: (i) => rows[i].freight }, { header: 'Rate / carton (INR)', width: 14, dp: 2, curr: 'INR', get: (i) => (rows[i].cartons > 0 && rows[i].freight > 0 ? Number((rows[i].freight / rows[i].cartons).toFixed(2)) : null) },
      { header: 'Standard transit (days)', width: 12, dp: 1, get: (i) => rows[i].stdDays }, { header: 'Actual transit (days)', width: 12, dp: 1, get: (i) => rows[i].actDays },
      { header: 'Actual distance (km)', width: 12, dp: 0, get: (i) => kmOf(dist, rows[i].fromCity, rows[i].toCity) }, { header: 'Shipment freight per km (INR)', width: 16, dp: 2, curr: 'INR', get: (i) => { const v = perKm(rows[i]); return v === null ? null : Number(v.toFixed(2)); } },
    ],
    extraParams: [['Report', 'Shipments behind a lane: cartons and freight per shipment and delivery'], ['Selection', ship?.asked ?? '']],
  });
  return (
    <div className="flex flex-col gap-3">
      <Card title="Shipments" bodyClass="flex flex-wrap items-end gap-3">
        <Field label="Lane">{(id) => (
          <select id={id} className={cx(inputCls, 'w-64')} value={lane} onChange={(e) => setLane(e.target.value as LaneKey | '')}>
            <option value="">Both lanes and other</option>{ALL_LANES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>)}</Field>
        <Field label="Route code (optional)">{(id) => <input id={id} className={cx(inputCls, 'w-36')} value={route} placeholder="e.g. ZAMJPR" onChange={(e) => setRoute(e.target.value.toUpperCase())} />}</Field>
        <Field label="Supplying plant">{(id) => <input id={id} className={cx(inputCls, 'w-28')} value={fromP} maxLength={4} placeholder="e.g. UN13" onChange={(e) => setFromP(e.target.value.toUpperCase())} />}</Field>
        <Field label="Receiving plant">{(id) => <input id={id} className={cx(inputCls, 'w-28')} value={toP} maxLength={4} placeholder="e.g. DP29" onChange={(e) => setToP(e.target.value.toUpperCase())} />}</Field>
        <Field label="Shipment date from">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-40')} value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
        <Field label="to">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-40')} value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
        <Button variant="run" onClick={onRun} disabled={ship?.busy || !from || !to || from > to}><Play size={14} /> {ship?.busy ? 'Reading from SAP…' : 'Show shipments'}</Button>
        <span className="pb-2 text-xs text-faint">Pick a lane or route to keep it quick; at most {MAX_SHIPMENT_ROWS.toLocaleString()} shipments are read, newest first.</span>
      </Card>
      {ship?.error && <p role="alert" className="flex items-center gap-2 rounded-xl border border-bad/40 bg-bad/5 px-3 py-2 text-sm text-bad"><AlertTriangle size={15} /> {ship.error}</p>}
      {!ship && <Empty title="No shipments read yet">Choose a lane and select Show shipments, or use the Shipments button of a route on the analysis tab.</Empty>}
      {ship && !ship.error && (
        <>
          {ship.cut && <p role="status" className="rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-warn">Only the newest {MAX_SHIPMENT_ROWS.toLocaleString()} shipments were read; narrow the lane, route or dates.</p>}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Shipment lines" value={int(rows.length)} sub={`${ship.asked} · ${(ship.ms / 1000).toFixed(1)} s in SAP`} />
            <Stat label="Cartons" value={ctn(tot.c)} /><Stat label="Freight (INR)" value={money(tot.f)} /><Stat label="Rate / carton (INR)" value={rate(tot.c > 0 && tot.f > 0 ? tot.f / tot.c : null)} />
          </div>
          {(distBusy || distError) && <p role={distError ? 'alert' : 'status'} className={cx('rounded-xl border px-3 py-2 text-xs', distError ? 'border-bad/40 bg-bad/5 text-bad' : 'border-line bg-sunken text-muted')}>{distError ? `Distances not available: ${distError}` : 'Working out the road distances between the plants (kept after the first time)…'}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label="Search shipments" className={cx(inputCls, 'w-72')} placeholder="Search shipment, delivery, route or plant…" value={q} onChange={(e) => setQ(e.target.value)} />
            <Button size="sm" onClick={() => doExport('xlsx')} disabled={!rows.length}><FileSpreadsheet size={14} /> Excel</Button><Button size="sm" variant="ghost" onClick={() => doExport('csv')} disabled={!rows.length}>CSV</Button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-card">
            <div className="max-h-[65vh] overflow-auto">
              <table className="w-full text-xs leading-tight">
                <thead><tr><th className={th}>Shipment</th><th className={th}>Delivery</th><th className={th}>Date</th><th className={th}>Lane</th><th className={th}>Route</th><th className={th}>From</th><th className={th}>To</th><th className={th}>Truck</th><th className={thN}>Items</th><th className={thN}>Cartons</th><th className={thN}>Freight (INR)</th><th className={thN}>Rate / carton</th><th className={thN} title="Route master transit time (TVRO-TRAZTD)">Std transit (days)</th><th className={thN} title="VTTK end date - start date">Actual transit (days)</th><th className={thN} title="Road distance between the plants' places (OpenStreetMap / OSRM), indicative">Distance (km)</th><th className={thN} title="Freight of the whole shipment / distance">Shipment freight / km</th></tr></thead>
                <tbody>
                  {rows.slice(0, limit).map((r) => (
                    <tr key={`${r.shipment}|${r.delivery}|${r.from}|${r.to}`} className="border-t border-line/60 hover:bg-sunken/40">
                      <td className={cx(td, 'font-mono font-semibold')}>{r.shipment}</td><td className={cx(td, 'font-mono')}>{r.delivery}</td><td className={td}>{r.date}</td><td className={td}>{ALL_LANES.find((l) => l.id === r.lane)?.short ?? 'Other'}</td>
                      <td className={td} title={r.routeText}><span className="font-mono">{r.route}</span> <span className="text-muted">{r.routeText}</span></td><td className={cx(td, 'font-mono')}>{r.from}</td><td className={cx(td, 'font-mono')}>{r.to}</td><td className={td}>{r.truck || '—'}</td>
                      <td className={tdN}>{int(r.items)}</td><td className={cx(tdN, 'font-semibold')}>{ctn(r.cartons)}</td><td className={tdN}>{r.freight ? money(r.freight) : <span className="text-faint" title="No freight cost posted for this delivery">—</span>}</td><td className={tdN}>{rate(r.cartons > 0 && r.freight > 0 ? r.freight / r.cartons : null)}</td>
                      <td className={tdN}>{days(r.stdDays)}</td><td className={tdN}>{days(r.actDays)}</td><td className={tdN} title={`${r.fromCity || '—'} → ${r.toCity || '—'}`}>{kmText(kmOf(dist, r.fromCity, r.toCity))}</td><td className={tdN}>{rate(perKm(r))}</td>
                    </tr>
                  ))}
                  {!rows.length && <tr><td colSpan={18} className="px-3 py-6 text-center text-muted">No shipment for this selection.</td></tr>}
                </tbody>
              </table>
            </div>
            <More shown={Math.min(limit, rows.length)} total={rows.length} onMore={setLimit} />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ budget simulation ------------------------------------------------------------ */
interface Saved { drivers: Drivers; over: Overrides }
const storeKey = (fy: number) => `lane-budget-${fy}`;
function loadSaved(fy: number): Saved | null { try { const v = window.localStorage.getItem(storeKey(fy)); return v ? (JSON.parse(v) as Saved) : null; } catch { return null; } }
function saveSaved(fy: number, s: Saved) { try { window.localStorage.setItem(storeKey(fy), JSON.stringify(s)); } catch { /* private window: the simulation just is not remembered */ } }

/** a number box that keeps what is typed and reports a number (or nothing when empty) */
function NumBox({ value, placeholder, onChange, className, signed }: { value: number | undefined; placeholder: string; onChange: (v: number | undefined) => void; className?: string; signed?: boolean }) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  useEffect(() => { setText(value === undefined ? '' : String(value)); }, [value]);
  return (
    <input className={cx(inputCls, 'h-7 w-24 px-1.5 text-right text-xs', value !== undefined && 'border-accent bg-accent/5', className)} inputMode="decimal" value={text} placeholder={placeholder}
      aria-label={placeholder}
      onChange={(e) => { const s = e.target.value.replace(signed ? /[^0-9.-]/g : /[^0-9.]/g, ''); setText(s); const n = s === '' || s === '-' ? undefined : Number(s); onChange(n !== undefined && Number.isFinite(n) ? n : undefined); }} />
  );
}

function Budget({ fy, run, tot, crs, months }: { fy: number; run: Run; tot: ReturnType<typeof laneTotals>; crs: CrsRow[]; months: number }) {
  const partYear = months > 0 && months < 12;
  const [drivers, setDrivers] = useState<Drivers>(() => loadSaved(fy)?.drivers ?? { ...DEFAULT_DRIVERS, annualise: partYear ? 12 / months : 1 });
  const [over, setOver] = useState<Overrides>(() => loadSaved(fy)?.over ?? {});
  const [limit, setLimit] = useState(PAGE_ROWS);
  useEffect(() => saveSaved(fy, { drivers, over }), [fy, drivers, over]);
  const sim = useMemo(() => simulate(crs, tot.lanes, drivers, over), [crs, tot.lanes, drivers, over]);
  const baseFreight = sim.mfg.baseFreight + sim.dep.baseFreight;
  const setO = (key: keyof Overrides, id: string, v: number | undefined) => setOver((o) => { const m = { ...(o[key] ?? {}) }; if (v === undefined) delete m[id]; else m[id] = v; return { ...o, [key]: m }; });
  const reset = () => { setOver({}); setDrivers({ ...DEFAULT_DRIVERS, annualise: partYear ? 12 / months : 1 }); };
  const change = baseFreight > 0 ? sim.freight / baseFreight - 1 : null;
  const edits = Object.values(over).reduce((a, m) => a + Object.keys(m ?? {}).length, 0);

  const doExport = (fmt: 'xlsx' | 'csv') => {
    const L = (pick: (r: (typeof sim.rows)[number]) => SimLane) => pick;
    const mf = L((r) => r.mfg); const dp = L((r) => r.dep);
    void exportTable({
      fmt, name: `Logistics budget simulation ${fyLabel(fy + 1)}`, count: sim.rows.length,
      cols: [
        { header: 'CRS code', width: 18, get: (i) => sim.rows[i].crs }, { header: 'CRS', width: 36, get: (i) => sim.rows[i].text },
        { header: 'MFG→MG this year cartons', width: 14, dp: 0, get: (i) => mf(sim.rows[i]).baseQty }, { header: 'MFG→MG budget cartons', width: 14, dp: 0, get: (i) => Math.round(mf(sim.rows[i]).qty) }, { header: 'MFG→MG cartons +% entered', width: 12, dp: 2, get: (i) => over.qtyPct?.[sim.rows[i].crs] ?? null },
        { header: 'MFG→MG this year rate', width: 12, dp: 2, curr: 'INR', get: (i) => mf(sim.rows[i]).baseRate }, { header: 'MFG→MG budget rate', width: 12, dp: 2, curr: 'INR', get: (i) => mf(sim.rows[i]).rate },
        { header: 'MFG→MG budget freight (INR)', width: 18, dp: 2, curr: 'INR', get: (i) => Number(mf(sim.rows[i]).freight.toFixed(2)) },
        { header: 'MG→Depot this year cartons', width: 14, dp: 0, get: (i) => dp(sim.rows[i]).baseQty }, { header: 'MG→Depot budget cartons', width: 14, dp: 0, get: (i) => Math.round(dp(sim.rows[i]).qty) }, { header: 'MG→Depot cartons +% entered', width: 12, dp: 2, get: (i) => over.qty2Pct?.[sim.rows[i].crs] ?? null },
        { header: 'MG→Depot this year rate', width: 12, dp: 2, curr: 'INR', get: (i) => dp(sim.rows[i]).baseRate }, { header: 'MG→Depot budget rate', width: 12, dp: 2, curr: 'INR', get: (i) => dp(sim.rows[i]).rate },
        { header: 'MG→Depot budget freight (INR)', width: 18, dp: 2, curr: 'INR', get: (i) => Number(dp(sim.rows[i]).freight.toFixed(2)) },
        { header: 'Total budget freight (INR)', width: 18, dp: 2, curr: 'INR', get: (i) => Number(sim.rows[i].freight.toFixed(2)) },
      ],
      extraParams: [
        ['Report', 'Logistics freight budget simulation (CRS cartons x carton rate, per lane)'], ['Base period', run.range], ['Growth % (where no CRS qty is entered)', String(drivers.growthPct)],
        ['Rate change % MFG→MG', String(drivers.ratePct.MFG2MG)], ['Rate change % MG→Depot', String(drivers.ratePct.MG2DEP)], ['Annualise factor', drivers.annualise.toFixed(4)],
        ['Entered values', String(edits)], ['Budget freight total (INR)', sim.freight.toFixed(2)], ['This year freight total (INR)', baseFreight.toFixed(2)],
      ],
    });
  };
  const dnum = (k: 'growthPct', v: string) => setDrivers((d) => ({ ...d, [k]: v === '' || v === '-' ? 0 : Number(v) || 0 }));

  return (
    <div className="flex flex-col gap-3">
      <Card title="Drivers" bodyClass="flex flex-wrap items-end gap-3">
        <Field label="Growth in cartons, %" hint="where no CRS qty is entered">{(id) => <input id={id} className={cx(inputCls, 'w-28 text-right')} inputMode="decimal" value={drivers.growthPct} onChange={(e) => dnum('growthPct', e.target.value.replace(/[^0-9.-]/g, ''))} />}</Field>
        {LANE_TYPES.map((l) => (
          <Field key={l.id} label={`Carton rate change %, ${l.short}`}>{(id) => <input id={id} className={cx(inputCls, 'w-28 text-right')} inputMode="decimal" value={drivers.ratePct[l.id]} onChange={(e) => setDrivers((d) => ({ ...d, ratePct: { ...d.ratePct, [l.id]: Number(e.target.value.replace(/[^0-9.-]/g, '')) || 0 } }))} />}</Field>
        ))}
        <label className="flex items-center gap-2 pb-2 text-sm" title={`This year has ${months} month(s) of shipments; the figures are multiplied by 12 / ${months}`}>
          <input type="checkbox" checked={drivers.annualise !== 1} disabled={!partYear} onChange={(e) => setDrivers((d) => ({ ...d, annualise: e.target.checked && months ? 12 / months : 1 }))} /> Annualise this year ({months} of 12 months)
        </label>
        <Button size="sm" variant="ghost" onClick={reset}><RotateCcw size={14} /> Reset</Button>
        <Button size="sm" onClick={() => doExport('xlsx')} disabled={!sim.rows.length}><FileSpreadsheet size={14} /> Excel</Button><Button size="sm" variant="ghost" onClick={() => doExport('csv')} disabled={!sim.rows.length}>CSV</Button>
        <p className="w-full text-xs text-muted">Enter the CRS cartons for the MFG → Mother godown lane when they are known (blue boxes), or a % increase on this year's cartons per CRS (Cartons +%; blank = the growth driver above); the Mother godown → Depot cartons follow from this year&apos;s Depot / MFG ratio unless you type them. Where a CRS has no freight yet, the lane&apos;s average rate is used (marked). Kept in this browser.</p>
      </Card>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="This year freight (INR lakh)" value={lakh(baseFreight)} sub={`${run.range}${drivers.annualise !== 1 ? ' · not annualised here' : ''}`} />
        <Stat label="Budget freight (INR lakh)" value={lakh(sim.freight)} sub={change === null ? '' : `${change >= 0 ? '+' : ''}${(change * 100).toFixed(1)} % vs this year`} tone={change !== null && change > 0 ? 'bad' : 'good'} />
        <Stat label="MFG → MG budget" value={`${int(sim.mfg.qty)} cartons`} sub={`INR ${lakh(sim.mfg.freight)} lakh · ${rate(sim.mfg.rate)} / carton`} />
        <Stat label="MG → Depot budget" value={`${int(sim.dep.qty)} cartons`} sub={`INR ${lakh(sim.dep.freight)} lakh · ${rate(sim.dep.rate)} / carton`} />
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-card">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full text-xs leading-tight">
            <caption className="sr-only">Budget simulation by CRS: cartons and carton rate of both lanes</caption>
            <thead>
              <tr><th className={th} rowSpan={2}>CRS</th><th className={cx(th, 'text-center')} colSpan={6}>{LANE_TYPES[0].label}</th><th className={cx(th, 'text-center')} colSpan={6}>{LANE_TYPES[1].label}</th><th className={thN} rowSpan={2}>Total budget freight (INR)</th></tr>
              <tr><th className={thN}>This yr cartons</th><th className={thN}>Budget cartons</th><th className={thN} title="% increase on this year's cartons of the CRS (negative = decrease). Used when no budget cartons are typed; blank = the growth driver">Cartons +%</th><th className={thN}>This yr rate</th><th className={thN}>Budget rate</th><th className={thN}>Freight (INR)</th>
                <th className={thN}>This yr cartons</th><th className={thN}>Budget cartons</th><th className={thN} title="% increase on this year's cartons of the CRS (negative = decrease). Used when no budget cartons are typed; blank = the growth driver">Cartons +%</th><th className={thN}>This yr rate</th><th className={thN}>Budget rate</th><th className={thN}>Freight (INR)</th></tr>
            </thead>
            <tbody>
              {sim.rows.slice(0, limit).map((r) => (
                <tr key={r.crs} className="border-t border-line/60 hover:bg-sunken/40">
                  <td className={cx(td, 'max-w-[18rem] truncate')} title={`${r.crs} ${r.text}`}><span className="font-mono text-accent">{r.crs}</span> <span className="text-muted">{r.text}</span></td>
                  <td className={tdN}>{int(r.mfg.baseQty)}</td>
                  <td className={tdN}><NumBox value={over.qty?.[r.crs]} placeholder={int(r.mfg.qty)} onChange={(v) => setO('qty', r.crs, v)} /></td>
                  <td className={tdN}><NumBox signed value={over.qtyPct?.[r.crs]} placeholder={`${drivers.growthPct}`} onChange={(v) => setO('qtyPct', r.crs, v)} className={cx('w-16', over.qty?.[r.crs] !== undefined && 'opacity-40')} /></td>
                  <td className={tdN}>{rate(r.mfg.baseRate)}</td>
                  <td className={tdN}><NumBox value={over.rate?.[`${r.crs}|MFG2MG`]} placeholder={rate(r.mfg.rate)} onChange={(v) => setO('rate', `${r.crs}|MFG2MG`, v)} className={r.mfg.rateFromLane ? 'border-warn' : ''} /></td>
                  <td className={tdN}>{money(r.mfg.freight)}</td>
                  <td className={tdN}>{int(r.dep.baseQty)}</td>
                  <td className={tdN}><NumBox value={over.qty2?.[r.crs]} placeholder={int(r.dep.qty)} onChange={(v) => setO('qty2', r.crs, v)} /></td>
                  <td className={tdN}><NumBox signed value={over.qty2Pct?.[r.crs]} placeholder="ratio" onChange={(v) => setO('qty2Pct', r.crs, v)} className={cx('w-16', over.qty2?.[r.crs] !== undefined && 'opacity-40')} /></td>
                  <td className={tdN}>{rate(r.dep.baseRate)}</td>
                  <td className={tdN}><NumBox value={over.rate?.[`${r.crs}|MG2DEP`]} placeholder={rate(r.dep.rate)} onChange={(v) => setO('rate', `${r.crs}|MG2DEP`, v)} className={r.dep.rateFromLane ? 'border-warn' : ''} /></td>
                  <td className={tdN}>{money(r.dep.freight)}</td>
                  <td className={cx(tdN, 'font-semibold')}>{money(r.freight)}</td>
                </tr>
              ))}
              {!sim.rows.length && <tr><td colSpan={12} className="px-3 py-6 text-center text-muted">No CRS movement in the two lanes for the base period.</td></tr>}
            </tbody>
            <tfoot><tr className="border-t-2 border-line font-bold"><td className={td}>Total</td>
              <td className={tdN}>{int(sim.mfg.baseQty)}</td><td className={tdN}>{int(sim.mfg.qty)}</td><td className={tdN} /><td className={tdN}>{rate(sim.mfg.baseRate)}</td><td className={tdN}>{rate(sim.mfg.rate)}</td><td className={tdN}>{money(sim.mfg.freight)}</td>
              <td className={tdN}>{int(sim.dep.baseQty)}</td><td className={tdN}>{int(sim.dep.qty)}</td><td className={tdN} /><td className={tdN}>{rate(sim.dep.baseRate)}</td><td className={tdN}>{rate(sim.dep.rate)}</td><td className={tdN}>{money(sim.dep.freight)}</td><td className={tdN}>{money(sim.freight)}</td></tr></tfoot>
          </table>
        </div>
        <More shown={Math.min(limit, sim.rows.length)} total={sim.rows.length} onMore={setLimit} />
      </div>
    </div>
  );
}
