'use client';
/**
 * Reports - one register/analysis engine on the server (backend/mtCommandCentre/reports.js), one viewer here:
 * catalogue by business area -> filters (date range, customer, plant, search) -> KPI tiles -> sortable table with
 * totals -> Excel export. Document numbers in a report open the document drawer (drill-through), so a report is never a
 * dead end. ReportView is reused inside other screens (e.g. Billing -> Invoice register).
 */
import CustomerLedger from './CustomerLedger';
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, FileSpreadsheet, Loader2, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { writeBook, type Cell } from '@/lib/excel';
import { day, inr, qty } from '@/lib/format';
import type { Me, Report, ReportCol } from '@/lib/types';
import { DocLink, StatusBadge } from '../Documents';
import { Button, Card, Empty, ErrorBox, Field, ListSkeleton, SearchBox, ValuePicker, cx, inputCls, useLoad, useNav, useToast } from '../ui';

export default function ReportsScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const { data, error, reload } = useLoad(() => api.reports(), []);
  const id = route.query.id || '';
  const groups = useMemo(() => {
    const m = new Map<string, NonNullable<typeof data>>();
    for (const r of data || []) m.set(r.group, [...(m.get(r.group) || []), r]);
    return [...m.entries()];
  }, [data]);
  const ops = me.roles.includes('operator') || me.roles.includes('admin');
  return (
    <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
      <Card title="Report catalogue" className="h-fit xl:sticky xl:top-0">
        {error && <ErrorBox text={error} retry={reload} />}
        {!data && !error && <ListSkeleton rows={6} />}
        <div className="space-y-3">
          {groups.map(([g, list]) => (
            <div key={g}>
              <p className="pb-1 text-[10.5px] font-bold uppercase tracking-wider text-faint">{g}</p>
              {list.filter((r) => ops || !['bop-runs', 'po-exceptions'].includes(r.id)).map((r) => (
                <button key={r.id} type="button" onClick={() => go('/reports', { id: r.id })} title={r.hint}
                  className={cx('block w-full rounded-lg px-2.5 py-1.5 text-left text-[13px]', id === r.id ? 'bg-accent/10 font-bold text-accent' : 'hover:bg-sunken')}>{r.title}</button>
              ))}
            </div>
          ))}
        </div>
      </Card>
      <div className="min-w-0">
        {id === 'customer-ledger' ? <CustomerLedger initialCustomer={route.query.customer || ''} /> : id ? <ReportView key={id} id={id} /> : (
          <Empty icon={<FileSpreadsheet />} title="Choose a report" text="Registers for orders, deliveries, ASNs, invoices, memos, stock transfers, receivables and cash - each with filters, totals, drill-down to the SAP document and Excel export - and the customer ledger in T format." />
        )}
      </div>
    </div>
  );
}

const fmtCell = (c: ReportCol, v: unknown) => {
  if (v === null || v === undefined || v === '') return '-';
  if (c.type === 'money') return inr(Number(v), true);
  if (c.type === 'num') return qty(Number(v));
  if (c.type === 'date') return day(String(v));
  return String(v);
};
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export function ReportView({ id, compact }: { id: string; compact?: boolean }) {
  const toast = useToast();
  const [from, setFrom] = useState(inDays(-30));
  const [to, setTo] = useState(inDays(0));
  const [customer, setCustomer] = useState<string[]>([]);
  const [plant, setPlant] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [busy, setBusy] = useState(false);
  // a tapped tile shows only the rows it is made of (its basis)
  const [tile, setTile] = useState<string | null>(null);
  const { data, error, loading, reload } = useLoad<Report>(() => api.report(id, { from, to, customer: customer[0], plant: plant[0] }), [id, from, to, customer[0], plant[0]]);

  const picked = data?.kpis.find((k) => k.label === tile && k.basis) || null;
  const rows = useMemo(() => {
    let r = data?.rows || [];
    if (picked?.basis) { const keep = new Set(picked.basis.rows.map((i) => data!.rows[i])); r = r.filter((x) => keep.has(x)); }
    const Q = q.trim().toUpperCase();
    if (Q) r = r.filter((x) => Object.values(x).some((v) => String(v ?? '').toUpperCase().includes(Q)));
    if (sort) {
      const col = data?.columns.find((c) => c.key === sort.key);
      const numeric = col && ['num', 'money'].includes(col.type);
      r = [...r].sort((a, b) => (numeric ? (Number(a[sort.key]) || 0) - (Number(b[sort.key]) || 0) : String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''))) * sort.dir);
    }
    return r;
  }, [data, q, sort, picked]);
  const totals = useMemo(() => Object.fromEntries((data?.columns || []).filter((c) => c.type === 'money' || (c.type === 'num' && !/pct|%|rate|days|score/i.test(c.key + c.label)))
    .map((c) => [c.key, rows.reduce((a, r) => a + (Number(r[c.key]) || 0), 0)])), [data, rows]);

  const exportXlsx = async () => {
    if (!data) return;
    setBusy(true);
    try {
      // SheetJS writes typed cells: text stays text (never evaluated as a formula), numbers stay numbers
      const head: Cell[] = data.columns.map((c) => c.label);
      const body: Cell[][] = rows.map((r) => data.columns.map((c) => { const v = r[c.key]; return v === null || v === undefined ? '' : ['num', 'money'].includes(c.type) ? Number(v) : String(v); }));
      const tot: Cell[] = data.columns.map((c, i) => (i === 0 ? 'Total' : totals[c.key] !== undefined ? Math.round(totals[c.key] * 100) / 100 : ''));
      const filt = [`Filters: ${data.dateField ? `${from} to ${to}` : 'all dates'}${customer[0] ? `, customer ${customer[0]}` : ''}${plant[0] ? `, plant ${plant[0]}` : ''}${q ? `, search "${q}"` : ''}`];
      await writeBook(`${data.title.replace(/[^\w -]/g, '')} ${inDays(0)}.xlsx`, [{ name: data.title, rows: [[data.title], filt, [], head, ...body, tot], widths: data.columns.map((c) => (c.type === 'text' ? 28 : 14)), freeze: { rows: 4 } }]);
      toast('ok', `Exported ${rows.length.toLocaleString('en-IN')} rows`);
    } catch (e) { toast('error', e instanceof Error ? e.message : 'Export failed'); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-3">
      {!compact && data && (
        <div><h3 className="text-lg font-extrabold">{data.title}</h3><p className="text-[13px] text-muted">{data.hint}</p></div>
      )}
      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-panel p-3 shadow-card">
        {(!data || data.dateField) && <>
          <Field label="From"><input type="date" className={cx(inputCls, 'w-40')} value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" className={cx(inputCls, 'w-40')} value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
        </>}
        <div className="w-56"><Field label="Customer"><ValuePicker field="soldTo" label="Customer" value={customer} multi={false} onChange={setCustomer} placeholder="All customers" /></Field></div>
        <div className="w-48"><Field label="Plant"><ValuePicker field="plant" label="Plant" value={plant} multi={false} onChange={setPlant} placeholder="All plants" /></Field></div>
        {(customer[0] || plant[0]) && <Button size="sm" variant="ghost" onClick={() => { setCustomer([]); setPlant([]); }}>Clear</Button>}
        <div className="min-w-[180px] flex-1"><SearchBox value={q} onChange={setQ} placeholder="Search in the result" /></div>
        <Button size="sm" variant="secondary" icon={loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} onClick={() => reload()}>Refresh</Button>
        <Button size="sm" variant="primary" icon={<Download size={14} />} busy={busy} disabled={!rows.length} onClick={exportXlsx}>Excel</Button>
      </div>
      {error && <ErrorBox text={error} retry={reload} />}
      {data && data.kpis.length > 0 && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
          {data.kpis.map((k) => (
            <button key={k.label} type="button" disabled={!k.basis} onClick={() => setTile((t) => (t === k.label ? null : k.label))} title={k.basis ? `${k.basis.text} - tap to see these rows` : undefined}
              className={cx('rounded-xl border bg-panel p-3 text-left shadow-card transition', tile === k.label ? 'border-accent ring-2 ring-accent/20' : 'border-line', k.basis && 'hover:border-accent/40')}>
              <p className="text-2xs font-bold uppercase tracking-wide text-muted">{k.label}</p>
              <p className={cx('num text-lg font-extrabold', k.tone === 'good' && 'text-good', k.tone === 'warn' && 'text-warn', k.tone === 'bad' && 'text-bad')}>{k.type === 'money' ? inr(k.value) : k.type === 'pct' ? `${k.value}%` : k.value.toLocaleString('en-IN')}</p>
              {k.basis && <p className="text-2xs text-faint">{tile === k.label ? 'Showing these rows' : 'Tap for the rows'}</p>}
            </button>
          ))}
        </div>
      )}
      {picked?.basis && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/30 bg-accent/5 px-3 py-2 text-[13px]">
          <span className="flex-1"><b>{picked.label}</b> = {picked.basis.text}{picked.basis.how !== 'count' && picked.basis.field ? ` (see the ${picked.basis.field} column and the total below)` : ''}.</span>
          <Button size="sm" variant="ghost" onClick={() => setTile(null)}>Show all rows</Button>
        </div>
      )}
      {loading && !data && <ListSkeleton rows={6} />}
      {data && !rows.length && <Empty title="No rows" text="Widen the date range or clear the filters." />}
      {data && rows.length > 0 && (
        <div className="scroll-thin max-h-[70vh] overflow-auto rounded-2xl border border-line bg-panel shadow-card">
          <table className="w-full text-left text-[12.5px]">
            <thead className="sticky top-0 z-10 bg-panel">
              <tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
                {data.columns.map((c) => (
                  <th key={c.key} className={cx('whitespace-nowrap px-3 py-2 font-bold', ['num', 'money'].includes(c.type) && 'text-right')}>
                    <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-accent" onClick={() => setSort((s) => (s?.key === c.key ? (s.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 }))}>
                      {c.label}{sort?.key === c.key && (sort.dir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.slice(0, 1000).map((r, i) => (
                <tr key={i} className="hover:bg-sunken/50">
                  {data.columns.map((c) => (
                    <td key={c.key} className={cx('whitespace-nowrap px-3 py-1.5', ['num', 'money'].includes(c.type) && 'num text-right')}>
                      {c.doc && r[c.key] ? <DocLink kind={c.doc} no={String(r[c.key])} /> : c.type === 'status' && r[c.key] ? <StatusBadge s={String(r[c.key])} /> : fmtCell(c, r[c.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {Object.keys(totals).length > 0 && (
              <tfoot className="sticky bottom-0 bg-sunken">
                <tr className="border-t-2 border-line font-bold">
                  {data.columns.map((c, i) => <td key={c.key} className={cx('whitespace-nowrap px-3 py-2', ['num', 'money'].includes(c.type) && 'num text-right')}>{i === 0 ? `Total (${rows.length.toLocaleString('en-IN')})` : totals[c.key] !== undefined ? fmtCell(c, totals[c.key]) : ''}</td>)}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      {data && (rows.length > 1000 || data.total > data.rows.length) && <p className="text-center text-2xs text-muted">Showing {Math.min(1000, rows.length).toLocaleString('en-IN')} of {data.total.toLocaleString('en-IN')} rows on screen - the Excel export has {rows.length.toLocaleString('en-IN')}{data.total > data.rows.length ? ' (server limit 5,000: narrow the dates for more)' : ''}.</p>}
    </div>
  );
}
