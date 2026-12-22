'use client';
/**
 * "How is this calculated?" - opens from any KPI tile or percentage. Shows the rule in plain words, the working with the
 * real numbers (parts -> result), and the documents behind it, misses first, each opening the SAP document.
 * Same look everywhere so nobody needs training: rule, sum, list, Excel, and a button to the screen where it is fixed.
 */
import { useMemo, useState } from 'react';
import { Calculator, Download, ListFilter } from 'lucide-react';
import { day, inr, qty } from '@/lib/format';
import { writeBook, type Cell } from '@/lib/excel';
import type { Basis } from '@/lib/types';
import { DocLink, StatusBadge, type DocRef } from './Documents';
import { Badge, Button, Drawer, ErrorBox, ListSkeleton, SearchBox, cx, useLoad, useNav, useToast } from './ui';

const fmt = (type: string, v: unknown) => {
  if (v === null || v === undefined || v === '') return '-';
  if (type === 'money') return inr(Number(v), true);
  if (type === 'num') return qty(Number(v));
  if (type === 'pct') return `${v}%`;
  if (type === 'date') return day(String(v));
  if (type === 'datetime') return new Date(String(v)).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return String(v);
};
const DOCS = new Set(['sales', 'delivery', 'billing', 'sto']);

/** The drawer. `load` fetches the basis; `title` shows while it loads. */
export function BasisSheet({ title, load, deps, onClose }: { title: string; load: () => Promise<Basis>; deps: unknown[]; onClose: () => void }) {
  const { go } = useNav();
  const toast = useToast();
  const { data: b, error, reload } = useLoad<Basis>(load, deps);
  const [q, setQ] = useState('');
  const [missOnly, setMissOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const misses = b?.rows.filter((r) => r.miss).length || 0;
  const rows = useMemo(() => {
    let r = b?.rows || [];
    if (missOnly) r = r.filter((x) => x.miss);
    const Q = q.trim().toUpperCase();
    if (Q) r = r.filter((x) => Object.values(x).some((v) => String(v ?? '').toUpperCase().includes(Q)));
    return r;
  }, [b, q, missOnly]);
  const total = b?.total ? rows.reduce((a, r) => a + (Number(r[b.total!]) || 0), 0) : null;

  const toExcel = async () => {
    if (!b) return;
    setBusy(true);
    try {
      const head: Cell[] = [...b.columns.map((c) => c.label), 'Flag'];
      const body: Cell[][] = rows.map((r) => [...b.columns.map((c) => { const v = r[c.key]; return v === null || v === undefined ? '' : ['num', 'money'].includes(c.type) ? Number(v) : String(v); }), r.miss ? 'Yes' : '']);
      await writeBook(`Basis ${b.title.replace(/[^\w -]/g, '')}.xlsx`, [{ name: 'Basis', widths: b.columns.map((c) => (c.type === 'text' ? 28 : 14)), freeze: { rows: 6 },
        rows: [[b.title], [`Rule: ${b.rule}`], [`Working: ${b.equation}`], [b.period || ''], [], head, ...body] }]);
      toast('ok', `Exported ${rows.length.toLocaleString('en-IN')} rows`);
    } catch (e) { toast('error', e instanceof Error ? e.message : 'Export failed'); } finally { setBusy(false); }
  };

  return (
    <Drawer open onClose={onClose} width={980}
      title={<div><p className="text-2xs font-bold uppercase tracking-wide text-accent">How is this calculated?</p><h2 className="truncate text-base font-extrabold">{b?.title || title}</h2></div>}
      footer={b?.action ? <Button variant="primary" className="w-full" onClick={() => { onClose(); go(`/${b.action!.to}`, b.action!.query); }}>{b.action.label}</Button> : undefined}>
      {error && <ErrorBox text={error} retry={reload} />}
      {!b && !error && <ListSkeleton rows={5} />}
      {b && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-accent/25 bg-accent/5 p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent"><Calculator size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm">{b.rule}</p>
                {b.period && <p className="mt-0.5 text-2xs text-muted">{b.period}</p>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-stretch gap-2">
              {b.parts.map((p, i) => (
                <div key={p.label} className="flex items-center gap-2">
                  {i > 0 && b.result.type === 'pct' && <span className="text-lg font-bold text-muted">÷</span>}
                  <div className="rounded-xl border border-line bg-panel px-3 py-2">
                    <p className="text-2xs text-muted">{p.label}</p>
                    <p className="num text-base font-bold">{fmt(p.type, p.value)}</p>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-muted">{b.result.type === 'pct' ? '=' : '→'}</span>
                <div className="rounded-xl bg-accent px-3 py-2 text-white">
                  <p className="text-2xs opacity-80">{b.result.label}</p>
                  <p className="num text-base font-extrabold">{fmt(b.result.type, b.result.value)}</p>
                </div>
              </div>
            </div>
            <p className="num mt-2 text-xs text-muted">{b.equation}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-[180px] flex-1"><SearchBox value={q} onChange={setQ} placeholder="Search in these documents" /></div>
            {misses > 0 && (
              <Button size="sm" variant={missOnly ? 'primary' : 'secondary'} icon={<ListFilter size={14} />} onClick={() => setMissOnly((x) => !x)}>
                {missOnly ? 'Show all' : `Only the ${misses} flagged`}
              </Button>
            )}
            <Button size="sm" icon={<Download size={14} />} busy={busy} disabled={!rows.length} onClick={() => void toExcel()}>Excel</Button>
          </div>
          <p className="text-2xs text-muted">{b.count.toLocaleString('en-IN')} documents{misses ? ` · ${misses} flagged (listed first)` : ''}{b.note ? ` · ${b.note}` : ''}{b.truncated ? ' · first 2,000 shown, Excel has the same' : ''}</p>

          {/* phones: one card per document */}
          <div className="space-y-2 sm:hidden">
            {rows.slice(0, 300).map((r, i) => (
              <div key={i} className={cx('rounded-xl border bg-panel p-3 text-[13px]', r.miss ? 'border-bad/40' : 'border-line')}>
                {b.columns.map((c) => <Row key={c.key} c={c} r={r} label />)}
              </div>
            ))}
          </div>
          <div className="scroll-thin hidden max-h-[60vh] overflow-auto rounded-2xl border border-line bg-panel sm:block">
            <table className="w-full text-left text-[12.5px]">
              <thead className="sticky top-0 z-10 bg-panel"><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
                {b.columns.map((c) => <th key={c.key} className={cx('whitespace-nowrap px-3 py-2 font-bold', ['num', 'money'].includes(c.type) && 'text-right')}>{c.label}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-line">
                {rows.slice(0, 1000).map((r, i) => (
                  <tr key={i} className={cx(r.miss && 'bg-bad/5')}>
                    {b.columns.map((c) => <td key={c.key} className={cx('whitespace-nowrap px-3 py-1.5', ['num', 'money'].includes(c.type) && 'num text-right')}><Row c={c} r={r} /></td>)}
                  </tr>
                ))}
              </tbody>
              {total !== null && (
                <tfoot className="sticky bottom-0 bg-sunken"><tr className="border-t-2 border-line font-bold">
                  {b.columns.map((c, i) => <td key={c.key} className={cx('whitespace-nowrap px-3 py-2', ['num', 'money'].includes(c.type) && 'num text-right')}>{i === 0 ? `Total (${rows.length})` : c.key === b.total ? fmt(c.type, total) : ''}</td>)}
                </tr></tfoot>
              )}
            </table>
          </div>
          {!rows.length && <p className="py-6 text-center text-sm text-muted">No documents{q || missOnly ? ' for this filter' : ''}.</p>}
        </div>
      )}
    </Drawer>
  );
}

function Row({ c, r, label }: { c: Basis['columns'][number]; r: Basis['rows'][number]; label?: boolean }) {
  const v = r[c.key];
  const kind = (c.doc === 'auto' ? String(r.doc || '') : c.doc || '') as DocRef['kind'];
  const body = DOCS.has(kind) && v ? <DocLink kind={kind} no={String(v)} />
    : c.type === 'status' && v ? <StatusBadge s={String(v)} />
      : c.key === 'missReason' && v ? <Badge tone="bad">{String(v)}</Badge>
        : (v === 'No' && ['onTime', 'inFull'].includes(c.key)) ? <span className="font-semibold text-bad">No</span>
          : fmt(c.type, v);
  if (!label) return body;
  if (v === null || v === undefined || v === '') return null;
  return <p className="flex justify-between gap-3 py-0.5"><span className="text-muted">{c.label}</span><span className="num text-right font-medium">{body}</span></p>;
}

/** A small "how?" link for places where the figure itself is not a button. */
export function HowLink({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} className={cx('inline-flex items-center gap-1 text-2xs font-semibold text-accent hover:underline', className)}>
      <Calculator size={11} /> How?
    </button>
  );
}
