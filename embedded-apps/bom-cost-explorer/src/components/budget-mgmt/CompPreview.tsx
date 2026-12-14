'use client';
import { useMemo, useState } from 'react';
import { Table2 } from 'lucide-react';
import { Button, Pill, Spinner, cx, inputCls } from '../ui';
import { ErrorBox, Panel, errorText, td, th } from './shared';
import { fetchCompPreview, fetchScenCompPreview } from '@/lib/budgetMgmt/api';
import { csvList, showDate, stripZeros } from '@/lib/budgetMgmt/rules';
import type { CompPreviewRow } from '@/lib/budgetMgmt/types';
import { fmtNum } from '@/lib/format';

const SHOW = 1500;
const FRT_LABEL: Record<string, string> = { HO: 'Consolidated (HO00)', OWN: 'Plant own', AVG: 'Consolidated' };

/**
 * The rates in the layout of ZCOMPONENT (India) / ZCOMPONENT_N (other countries), per material and plant, with the same logic as the approval:
 * Basic = the Derived rate (same for every plant), Freight = Delivery charges (the plant's own where it has one, else the consolidated charge;
 * HO00 = consolidated), India also plant HO00, freight and landed only with a basic rate. Read only; `from` / `to` / `year` (typed at the approval) override the validity and year.
 */
export default function CompPreview({ gjahr = '', land1 = '', status = '', scenId, matnrs, from, to, year, reloadKey }: {
  gjahr?: string; land1?: string; status?: string; /** packing budget: the scenario whose final approval is previewed (then gjahr / land1 / status are not used) */ scenId?: string;
  matnrs?: string; from?: string; to?: string; year?: string; reloadKey?: number;
}) {
  const [rows, setRows] = useState<CompPreviewRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [plant, setPlant] = useState('');
  const [loadedKey, setLoadedKey] = useState('');
  const key = `${gjahr}|${land1}|${status}|${scenId ?? ''}|${matnrs ?? ''}|${from ?? ''}|${to ?? ''}|${year ?? ''}|${reloadKey ?? 0}`;

  async function load() {
    if (!scenId && !/^\d{4}$/.test(gjahr)) return setErr('Year must be 4 digits');
    setLoading(true); setErr('');
    try {
      setRows(scenId ? await fetchScenCompPreview({ scenId, from, to, year }) : await fetchCompPreview({ gjahr, land1, status, matnr: csvList(matnrs ?? ''), from, to, year }));
      setLoadedKey(key);
    } catch (x) { setRows(null); setErr(errorText(x)); }
    setLoading(false);
  }

  const plants = useMemo(() => Array.from(new Set((rows ?? []).map((r) => r.Werks))).sort(), [rows]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => (!plant || r.Werks === plant) && (!t || stripZeros(r.Matnr).toLowerCase().includes(t) || r.Maktx.toLowerCase().includes(t)));
  }, [rows, q, plant]);
  const stale = rows !== null && loadedKey !== key;
  const table = scenId ? 'ZCOMPONENT / ZCOMPONENT_N' : land1 === 'IN' ? 'ZCOMPONENT' : 'ZCOMPONENT_N';

  return (
    <Panel title={<span className="flex items-center gap-2"><Table2 size={15} /> {table} layout (per material and plant)</span>} actions={
      <Button size="sm" variant="primary" disabled={loading} onClick={() => void load()}>{loading ? <Spinner /> : <Table2 size={13} />} {rows ? 'Refresh' : 'Show'}</Button>
    } bodyClass="p-0">
      {err && <div className="p-3"><ErrorBox>{err}</ErrorBox></div>}
      {!rows && !err && <p className="px-4 py-3 text-xs text-muted">Shows the rows an approval saves to {table} for {scenId ? 'this scenario' : `the rates with status ${status}`}: Basic is the Derived rate for every plant, Freight the delivery charges (plant's own, else consolidated; HO00 consolidated), landed = basic + freight.</p>}
      {rows && (
        <>
          <div className="flex flex-wrap items-center gap-2 px-3 py-2">
            <Pill tone="accent">{shown.length} of {rows.length} rows</Pill>
            <input className={cx(inputCls, 'w-56')} placeholder="Material or description" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter material" />
            <select className={cx(inputCls, 'w-32')} value={plant} onChange={(e) => setPlant(e.target.value)} aria-label="Plant filter"><option value="">All plants</option>{plants.map((p) => <option key={p}>{p}</option>)}</select>
            {stale && <Pill tone="warn">Inputs changed: press Refresh</Pill>}
            {shown.length > SHOW && <span className="text-xs text-muted">first {SHOW} shown, filter to narrow</span>}
          </div>
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="bm-thead sticky top-0 z-10"><tr>
                {['Material', 'Description', 'Plant', 'Year', 'Valid from', 'Valid to'].map((h) => <th key={h} className={th}>{h}</th>)}
                {['Basic', 'Freight', 'Landed'].map((h) => <th key={h} className={cx(th, 'text-right')}>{h}</th>)}
                {['UoM', 'Price unit', 'Curr', 'Freight basis'].map((h) => <th key={h} className={th}>{h}</th>)}
              </tr></thead>
              <tbody>
                {shown.slice(0, SHOW).map((r) => (
                  <tr key={`${r.Matnr}|${r.Land1}|${r.Werks}`} className={cx('border-t border-line', r.Werks === 'HO00' && 'bg-sunken')}>
                    <td className={td}>{stripZeros(r.Matnr)}</td><td className={cx(td, 'max-w-[18rem] truncate')} title={r.Maktx}>{r.Maktx}</td>
                    <td className={cx(td, 'font-semibold')}>{r.Werks}</td><td className={td}>{r.Gjahr}</td><td className={td}>{showDate(r.ValidFrom)}</td><td className={td}>{showDate(r.ValidTo)}</td>
                    <td className={cx(td, 'text-right')}>{r.Basic ? fmtNum(r.Basic, 3) : '—'}</td>
                    <td className={cx(td, 'text-right')}>{r.Basic ? fmtNum(r.Freight, 3) : '—'}</td>
                    <td className={cx(td, 'text-right font-semibold')}>{r.Basic ? fmtNum(r.Landed, 3) : '—'}</td>
                    <td className={td}>{r.Meins}</td><td className={td}>{fmtNum(r.Epein, 0)}</td><td className={td}>{r.Waers}</td>
                    <td className={td}>{r.Basic ? FRT_LABEL[r.FrtSrc] ?? r.FrtSrc : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Panel>
  );
}
