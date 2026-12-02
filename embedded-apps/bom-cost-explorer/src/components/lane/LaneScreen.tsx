'use client';
/** Budget > Lane wise shipments: cartons shipped and freight value per lane (route) for a shipment date range. Read only. */
import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, FileSpreadsheet, Play } from 'lucide-react';
import PlanFrame from '../plan/PlanFrame';
import { Button, Card, Empty, Field, Stat, cx, inputCls } from '../ui';
import { exportTable } from '@/lib/client/export';
import { fetchLanes, laneTotals, sumLanes, type LaneDay } from '@/lib/lane/lane';
import { toDay } from '@/lib/wac/dates';

const th = 'sticky top-0 z-10 whitespace-nowrap bg-sunken px-2 py-1.5 text-left text-[10px] font-semibold tracking-wide text-muted';
const thN = `${th} text-right`;
const td = 'whitespace-nowrap px-2 py-1 align-middle';
const tdN = `${td} num text-right`;
const PAGE_ROWS = 300;
const int = (v: number) => v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const money = (v: number) => v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ago = (d: number) => { const x = new Date(); x.setDate(x.getDate() - d); return toDay(x); };

export default function LaneScreen() {
  const [from, setFrom] = useState(ago(30));
  const [to, setTo] = useState(ago(0));
  const [q, setQ] = useState('');
  const [state, setState] = useState<{ status: 'idle' | 'running' | 'done' | 'error'; days: LaneDay[]; ms: number; error: string; ran: string }>({ status: 'idle', days: [], ms: 0, error: '', ran: '' });
  const [limit, setLimit] = useState(PAGE_ROWS);
  const ctl = useRef<AbortController | null>(null);

  const run = async () => {
    ctl.current?.abort();
    const ac = new AbortController();
    ctl.current = ac;
    setState((s) => ({ ...s, status: 'running', error: '' }));
    try {
      const r = await fetchLanes(from, to, ac.signal);
      if (!ac.signal.aborted) { setState({ status: 'done', days: r.days, ms: r.ms, error: '', ran: `${from} to ${to}` }); setLimit(PAGE_ROWS); }
    } catch (e) {
      if (!ac.signal.aborted) setState((s) => ({ ...s, status: 'error', error: e instanceof Error ? e.message : String(e) }));
    }
  };

  const all = useMemo(() => sumLanes(state.days), [state.days]);
  const rows = useMemo(() => { const t = q.trim().toLowerCase(); return t ? all.filter((r) => `${r.route} ${r.text}`.toLowerCase().includes(t)) : all; }, [all, q]);
  const tot = useMemo(() => laneTotals(rows), [rows]);
  const noFreight = rows.length > 0 && tot.freight === 0;

  const doExport = (fmt: 'xlsx' | 'csv') => void exportTable({
    fmt, name: 'Lane wise shipments', count: rows.length,
    cols: [
      { header: 'Lane (route)', width: 12, get: (i) => rows[i].route },
      { header: 'Route name', width: 34, get: (i) => rows[i].text },
      { header: 'Shipments', width: 11, dp: 0, get: (i) => rows[i].shipments },
      { header: 'Deliveries', width: 11, dp: 0, get: (i) => rows[i].deliveries },
      { header: 'Cartons shipped', width: 16, dp: 0, get: (i) => rows[i].cartons },
      { header: 'Shipment value / freight (INR)', width: 22, dp: 2, curr: 'INR', get: (i) => Number(rows[i].freight.toFixed(2)) },
      { header: 'Freight per carton (INR)', width: 18, dp: 2, curr: 'INR', get: (i) => (rows[i].perCarton === null ? null : Number(rows[i].perCarton!.toFixed(2))) },
    ],
    extraParams: [['Report', 'Lane wise cartons shipped and shipment value (freight cost, ZVTTKJOIN counted once per freight item)'], ['Shipment date range', state.ran], ['Lanes', String(rows.length)]],
  });

  return (
    <PlanFrame active="lane-shipments">
      <div>
        <h1 className="text-lg font-semibold">Lane wise shipments</h1>
        <p className="text-xs text-muted">Cartons shipped and shipment value (freight cost) per lane, for the shipment date range. Shipment details as in ZMM_SHIPMENT_DTL_TRUCK_DTL, freight cost as in ZVTTKJOIN, each freight item counted once.</p>
      </div>
      <Card title="Selection" bodyClass="flex flex-wrap items-end gap-3">
        <Field label="Shipment date from">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-44')} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}</Field>
        <Field label="Shipment date to">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-44')} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />}</Field>
        <Button onClick={run} disabled={state.status === 'running' || !from || !to || from > to}><Play size={14} /> {state.status === 'running' ? 'Reading from SAP…' : 'Execute'}</Button>
        <span className="pb-2 text-xs text-faint">One request for the whole range; the lanes are totalled here.</span>
      </Card>

      {state.status === 'error' && <p role="alert" className="flex items-center gap-2 rounded-xl border border-bad/40 bg-bad/5 px-3 py-2 text-sm text-bad"><AlertTriangle size={15} /> {state.error}</p>}
      {state.status === 'idle' && <Empty title="No report yet">Choose the shipment dates and select Execute.</Empty>}
      {state.status === 'done' && !all.length && <Empty title="No shipments">SAP returned no shipment for {state.ran}.</Empty>}
      {state.status === 'done' && all.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat label="Lanes" value={tot.lanes} sub={`${state.ran} · ${(state.ms / 1000).toFixed(1)} s in SAP`} />
            <Stat label="Shipments" value={int(tot.shipments)} sub="distinct per lane and day" />
            <Stat label="Deliveries" value={int(tot.deliveries)} sub="outbound deliveries" />
            <Stat label="Cartons shipped" value={int(tot.cartons)} sub="UMREZ of the shipment items" />
            <Stat label="Shipment value (INR)" value={money(tot.freight)} sub="freight cost, once per freight item" />
          </div>
          {noFreight && <p role="status" className="rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-warn">No freight cost is posted for these shipments yet, so the value is 0.</p>}
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label="Search lanes" className={cx(inputCls, 'w-72')} placeholder="Search lane code or route name…" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE_ROWS); }} />
            <Button size="sm" onClick={() => doExport('xlsx')} disabled={!rows.length}><FileSpreadsheet size={14} /> Excel</Button>
            <Button size="sm" variant="ghost" onClick={() => doExport('csv')} disabled={!rows.length}>CSV</Button>
            <span className="ml-auto text-xs text-faint">Most cartons first.</span>
          </div>
          <div className="max-h-[70vh] overflow-auto rounded-2xl border border-line bg-panel shadow-card">
            <table className="w-full text-xs leading-tight">
              <caption className="sr-only">Lane wise cartons shipped and shipment value</caption>
              <thead><tr><th className={th}>Lane</th><th className={th}>Route name</th><th className={thN}>Shipments</th><th className={thN}>Deliveries</th><th className={thN}>Cartons shipped</th><th className={thN}>Shipment value (INR)</th><th className={thN} title="Freight value / cartons">Freight / carton (INR)</th></tr></thead>
              <tbody>
                {rows.slice(0, limit).map((r) => (
                  <tr key={r.route} className="border-t border-line/60 hover:bg-sunken/40">
                    <td className={cx(td, 'font-mono font-semibold')}>{r.route || '—'}</td>
                    <td className={td}>{r.text || '—'}</td>
                    <td className={tdN}>{int(r.shipments)}</td><td className={tdN}>{int(r.deliveries)}</td><td className={cx(tdN, 'font-semibold')}>{int(r.cartons)}</td>
                    <td className={cx(tdN, 'font-semibold')}>{r.freight ? money(r.freight) : <span className="text-faint">—</span>}</td>
                    <td className={tdN}>{r.perCarton === null ? '—' : money(r.perCarton)}</td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-muted">Nothing matches the search.</td></tr>}
              </tbody>
              <tfoot><tr className="border-t-2 border-line font-bold"><td className={td} colSpan={2}>Total</td><td className={tdN}>{int(tot.shipments)}</td><td className={tdN}>{int(tot.deliveries)}</td><td className={tdN}>{int(tot.cartons)}</td><td className={tdN}>{money(tot.freight)}</td><td className={tdN}>{tot.cartons && tot.freight ? money(tot.freight / tot.cartons) : '—'}</td></tr></tfoot>
            </table>
          </div>
          {rows.length > limit && (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-line bg-sunken/40 px-3 py-2 text-sm text-muted">
              <span>Showing {limit} of {rows.length} lanes (the export holds all).</span>
              <Button size="sm" variant="ghost" onClick={() => setLimit((l) => l + 500)}>Show 500 more</Button>
              <Button size="sm" variant="ghost" onClick={() => setLimit(rows.length)}>Show all</Button>
            </div>
          )}
        </div>
      )}
    </PlanFrame>
  );
}
