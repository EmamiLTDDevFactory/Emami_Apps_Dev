'use client';
/**
 * Drill-down of a net sales figure - the basis behind it, to check against SAP: the lines of ZC_ATLBTL_NSV_DETAIL
 * (company x sales organisation x distribution channel x product hierarchy PRODHA, ZFI_NSV added up) with the amount of
 * every selected period next to the selection total. Every line can be checked in SE16N ZFI_NSV with PRODHA + VKORG +
 * VTWEG + FISCPER (year + 3-digit period). The screen checks that the lines add up to the figure clicked. Views: sales
 * lines, by PRODHA, by channel, by sales organisation, by report row, by mapping status (why sales are unallocated).
 * Channel and sales organisation names come from SAP (TVTWT / TVKOT).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, Search } from 'lucide-react';
import { api, type ApiError } from '@/lib/api';
import { useApp } from '@/lib/context';
import { writeBook, type Cell as XCell } from '@/lib/excel';
import { fmtDateTime, growth, pct, periodLabel, UNIT_DIV, UNIT_LABEL } from '@/lib/format';
import { UNALLOCATED } from '@/lib/nsv';
import type { MapStatus, NsvDrillResult, NsvLine } from '@/lib/types';
import { Button, Drawer, Empty, Notice, Pill, Skeleton, Tabs, cx, inputBase } from './ui';

export interface NsvCell {
  label: string;
  /** Reporting keys under the figure; empty = every key (grand total). */
  keys: string[];
  channels?: string[];
  salesOrgs?: string[];
  mapStatus?: MapStatus[];
  measure?: 'cy' | 'py';
  /** The figure clicked (INR); the lines are checked against it. */
  value?: number;
}

type View = 'lines' | 'prodha' | 'channel' | 'org' | 'row' | 'status';
const PAGE = 200;
const P = (p: number) => `P${String(p).padStart(2, '0')}`;
const STATUS_TEXT: Record<string, string> = {
  MAPPED: 'Mapped', NO_PRODHA: 'PRODHA blank in ZFI_NSV', NOT_IN_PH: 'PRODHA not in ZPROD_HIERARCHY', NO_SKUGRP: 'SKU group not in ZNET_SALE_MASTER',
};
const rowLabel = (l: NsvLine) => (l.ReportingKey === UNALLOCATED ? 'Unallocated sales' : l.MISHeading || l.Product || l.ReportingKey);
interface Agg { key: string; title: string; sub: string; lines: number; cy: number[]; CY: number; PY: number }

function totals(lines: NsvLine[], n: number) {
  const cy = Array<number>(n).fill(0); let CY = 0; let PY = 0;
  for (const l of lines) { for (let i = 0; i < n; i++) cy[i] += l.cy[i] ?? 0; CY += l.CY; PY += l.PY; }
  return { cy, CY, PY };
}
function aggregate(lines: NsvLine[], view: Exclude<View, 'lines'>, n: number): Agg[] {
  const m = new Map<string, NsvLine[]>();
  const keyOf = (l: NsvLine) => (view === 'prodha' ? l.ProductHierarchy ?? '' : view === 'channel' ? l.DistributionChannel ?? '' : view === 'org' ? l.SalesOrganization ?? '' : view === 'row' ? l.ReportingKey : l.MapStatus ?? '');
  for (const l of lines) { const k = keyOf(l); const g = m.get(k); if (g) g.push(l); else m.set(k, [l]); }
  return [...m.entries()].map(([key, ls]) => {
    const f = ls[0];
    const head = view === 'prodha' ? { title: key || '(blank)', sub: f.SalesBrand || rowLabel(f) }
      : view === 'channel' ? { title: key || '–', sub: f.DistributionChannelName ?? '' }
        : view === 'org' ? { title: key || '–', sub: f.SalesOrganizationName ?? '' }
          : view === 'row' ? { title: rowLabel(f), sub: key }
            : { title: STATUS_TEXT[key] ?? key, sub: key };
    return { key, ...head, lines: ls.length, ...totals(ls, n) };
  }).sort((a, b) => Math.abs(b.CY) - Math.abs(a.CY));
}

export default function NsvDrawer({ cell, onClose }: { cell: NsvCell; onClose: () => void }) {
  const { filters, fmt, unit, q, sel } = useApp();
  const [state, setState] = useState<NsvDrillResult | { error: string } | null>(null);
  const [view, setView] = useState<View>('lines');
  const [find, setFind] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const box = useRef<HTMLDivElement>(null);
  const orgsKey = filters.salesOrgs.join(',');
  const orgs = useMemo(() => (orgsKey ? orgsKey.split(',') : []), [orgsKey]);

  useEffect(() => {
    let live = true;
    setState(null); setLimit(PAGE);
    // The Sales org filter applies to every drill-down; a figure of one sales org (its own list) narrows it further.
    api.nsvDetail(q, { keys: cell.keys, channels: cell.channels, salesOrgs: cell.salesOrgs?.length ? cell.salesOrgs : orgs, mapStatus: cell.mapStatus })
      .then((b) => live && setState(b)).catch((e: ApiError) => live && setState({ error: e.message }));
    return () => { live = false; };
  }, [cell, q, orgs]);

  const ready = state && 'rows' in state ? state : null;
  const periods = ready?.periods ?? sel.periods;
  const n = periods.length;
  const multiP = n > 1;
  const lines = useMemo(() => ready?.rows ?? [], [ready]);
  const shown = useMemo(() => {
    const t = find.trim().toLowerCase();
    if (!t) return lines;
    return lines.filter((l) => [l.ProductHierarchy, l.SalesBrand, l.SkuGroupKey, l.SalesOrganization, l.SalesOrganizationName, l.DistributionChannel, l.DistributionChannelName, l.ReportingKey, rowLabel(l), l.ProductRange, l.MapStatusText]
      .some((x) => (x ?? '').toLowerCase().includes(t)));
  }, [lines, find]);
  const all = useMemo(() => totals(lines, n), [lines, n]);
  const part = useMemo(() => totals(shown, n), [shown, n]);
  const aggs = useMemo(() => (view === 'lines' ? [] : aggregate(shown, view, n)), [shown, view, n]);
  const multiRow = cell.keys.length !== 1;
  const hasUnalloc = lines.some((l) => l.MapStatus && l.MapStatus !== 'MAPPED');
  useEffect(() => { if (lines.length) box.current?.focus({ preventScroll: true }); }, [lines.length]);

  const target = cell.value;
  const got = cell.measure === 'py' ? all.PY : all.CY;
  const matches = target === undefined ? null : Math.abs(got - target) < 1;
  const companies = q.companies.length ? q.companies.join(', ') : 'all companies';
  const source = ready ? (ready.meta.source === 'sap' ? `SAP ${ready.meta.system}` : 'Mock data') : '';
  const fiscper = (p: number) => `${filters.fy}${String(p).padStart(3, '0')}`;
  const scope = [
    multiRow ? (cell.keys.length ? `${cell.keys.length} report rows` : 'all report rows') : cell.keys[0],
    cell.channels?.length ? `channel ${cell.channels.join(', ')}` : '', (cell.salesOrgs?.length ? cell.salesOrgs : orgs).length ? `sales org ${(cell.salesOrgs?.length ? cell.salesOrgs : orgs).join(', ')}` : '',
    cell.mapStatus?.length ? cell.mapStatus.map((s) => STATUS_TEXT[s]).join(', ') : '',
  ].filter(Boolean);

  async function exportXlsx() {
    if (!ready) return;
    const div = UNIT_DIV[unit];
    const v = (x: number) => Math.round((x / div) * 100) / 100;
    const per = periods.map((p) => `${P(p)} ${periodLabel(filters.fy, p)}`);
    const filtered = !!find.trim();
    const info: XCell[][] = [
      ['Marketing Spend Analysis - net sales drill-down (the sales lines behind a figure)'],
      ['Figure', cell.label], ['Scope', scope.join(' · ')],
      ['Periods', `${sel.cy} (fiscal year ${filters.fy}, FISCPER ${periods.map(fiscper).join(', ')})`], ['Compared with', sel.py],
      ['Company codes', companies],
      ['Source', `${source} · ZFI_NSV through CDS ZC_ATLBTL_NSV_DETAIL (company x sales org x channel x PRODHA)`],
      ['Check in SAP', 'SE16N table ZFI_NSV: PRODHA + VKORG + VTWEG + FISCPER, sum of field NSV'],
      ['Lines', filtered ? `${shown.length} of ${lines.length} lines matching "${find.trim()}"` : `all ${lines.length} lines`],
      ['Amounts in', UNIT_LABEL[unit]], ['Read at', fmtDateTime(ready.meta.fetchedAt)], [],
    ];
    const head = ['Company code', 'Sales org', 'Sales org name', 'Channel', 'Channel name', 'PRODHA', 'Sales brand', 'SKU group key', 'Reporting key', 'Report row', 'Brand family', 'Mapping',
      ...(multiP ? per.map((x) => `CY ${x}`) : []), `CY ${sel.cy}`, `PY ${sel.py}`];
    const body = shown.map((l) => [l.CompanyCode ?? '', l.SalesOrganization ?? '', l.SalesOrganizationName ?? '', l.DistributionChannel ?? '', l.DistributionChannelName ?? '', l.ProductHierarchy ?? '', l.SalesBrand ?? '',
      l.SkuGroupKey ?? '', l.ReportingKey, rowLabel(l), l.ProductRange ?? '', l.MapStatusText ?? l.MapStatus ?? '', ...(multiP ? l.cy.map(v) : []), v(l.CY), v(l.PY)]);
    const tot = ['Total', ...Array<string>(11).fill(''), ...(multiP ? part.cy.map(v) : []), v(part.CY), v(part.PY)];
    const agg = (name: string, kind: Exclude<View, 'lines'>, cols: string[]) => ({
      name, rows: [[`${cell.label} · ${sel.cy} · ${UNIT_LABEL[unit]}`], [], [...cols, 'Lines', ...(multiP ? per.map((x) => `CY ${x}`) : []), `CY ${sel.cy}`, `PY ${sel.py}`],
        ...aggregate(shown, kind, n).map((a) => [a.title, a.sub, a.lines, ...(multiP ? a.cy.map(v) : []), v(a.CY), v(a.PY)])] as XCell[][],
      widths: [22, 34, 7, ...periods.map(() => 12), 13, 13], freeze: { rows: 3 },
    });
    await writeBook(`NSV-drilldown-${cell.label.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 60)}-${sel.cy.replace(/[^A-Za-z0-9'-]+/g, '-')}${filtered ? '-filtered' : ''}.xlsx`, [
      { name: 'Sales lines', rows: [...info, head, ...body, tot] as XCell[][], widths: [9, 9, 22, 8, 22, 13, 20, 11, 12, 28, 18, 30, ...Array<number>(n + 2).fill(13)], freeze: { rows: info.length + 1 } },
      agg('By PRODHA', 'prodha', ['PRODHA', 'Sales brand']), agg('By channel', 'channel', ['Channel', 'Name']), agg('By sales org', 'org', ['Sales org', 'Name']),
      ...(multiRow ? [agg('By report row', 'row', ['Report row', 'Reporting key'])] : []),
      ...(hasUnalloc ? [agg('By mapping status', 'status', ['Mapping status', 'Code'])] : []),
    ]);
  }

  const amountHeads = (
    <>
      {multiP && periods.map((p) => <th key={p} className="whitespace-nowrap px-2 py-2 text-right font-bold"><div>{P(p)}</div><div className="text-[10px] font-medium normal-case text-faint">{periodLabel(filters.fy, p)}</div></th>)}
      <th className="whitespace-nowrap px-2 py-2 text-right font-bold"><div>CY</div><div className="text-[10px] font-medium normal-case text-faint">{sel.cy}</div></th>
      <th className="whitespace-nowrap px-2 py-2 text-right font-bold"><div>PY</div><div className="text-[10px] font-medium normal-case text-faint">{sel.py}</div></th>
    </>
  );
  const amountCells = (t: { cy: number[]; CY: number; PY: number }, bold = false, testid = false) => (
    <>
      {multiP && t.cy.map((x, i) => <td key={periods[i]} className="num whitespace-nowrap px-2 py-1.5 text-right">{fmt(x)}</td>)}
      <td className={cx('num whitespace-nowrap px-2 py-1.5 text-right', bold ? 'font-extrabold' : 'font-semibold')} data-testid={testid ? 'nsv-drill-total-cy' : undefined}>{fmt(t.CY)}</td>
      <td className="num whitespace-nowrap px-2 py-1.5 text-right text-muted">{fmt(t.PY)}</td>
    </>
  );
  const textCols = view === 'lines' ? 4 + (multiRow ? 1 : 0) : 3;

  return (
    <Drawer open onClose={onClose} width={Math.min(1600, 1180 + Math.max(0, n - 3) * 72)} title={
      <div>
        <div className="text-2xs font-bold uppercase tracking-wide text-muted">Net sales drill-down · {sel.cy} · {UNIT_LABEL[unit]}</div>
        <div className="text-base font-extrabold">{cell.label}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {scope.map((s) => <Pill key={s}>{s}</Pill>)}
          <Pill>{q.companies.length ? `Co. ${q.companies.join(', ')}` : 'All companies'}</Pill>
          {cell.measure === 'py' && <Pill tone="warn">PY figure</Pill>}
        </div>
      </div>
    }>
      {!state && <Skeleton rows={8} />}
      {state && 'error' in state && <Notice>{state.error}</Notice>}
      {ready && !lines.length && <Empty title="No sales lines behind this figure">SAP returned no net sales for this selection.</Empty>}
      {ready && lines.length > 0 && (
        <div className="space-y-3" data-testid="nsv-drill">
          {ready.meta.detailFallback && <Notice tone="warn"><span data-testid="nsv-drill-fallback">PRODHA lines are not available yet (SAP service ZC_ATLBTL_NSV_DETAIL_CDS is not active), so these are the summary lines: sales org × channel × report row. They add up to the same figure.</span></Notice>}
          {matches === true && (
            <div className="flex items-start gap-2 rounded-xl border border-good/30 bg-good/10 px-3 py-2 text-[13px] font-medium text-good" data-testid="nsv-drill-check">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{lines.length} sales line{lines.length === 1 ? '' : 's'} add up to <b className="num">{fmt(target!)}</b> - the {cell.measure === 'py' ? 'PY ' : ''}figure clicked.</span>
            </div>
          )}
          {matches === false && <Notice tone="warn">The lines add up to <b className="num">{fmt(got)}</b>; the figure shows <b className="num">{fmt(target!)}</b> (difference {fmt(got - target!)}). Press Refresh if SAP changed since the figure was read.</Notice>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[[`NSV CY ${sel.cy}`, fmt(all.CY), ''], [`NSV PY ${sel.py}`, fmt(all.PY), ''], ['Growth', pct(growth(all.CY, all.PY)), 'CY vs PY'],
              ['Sales lines', String(lines.length), `${new Set(lines.map((l) => l.ProductHierarchy ?? '')).size} PRODHA`]].map(([l, v, s]) => (
              <div key={l} className="rounded-xl border border-line bg-panel p-3">
                <div className="truncate text-2xs font-bold uppercase text-muted" title={l}>{l}</div>
                <div className="num truncate text-lg font-extrabold">{v}</div>
                {s && <div className="truncate text-2xs text-muted">{s}</div>}
              </div>
            ))}
          </div>
          <p className="text-2xs text-muted" data-testid="nsv-drill-basis">
            <b className="text-ink">Basis:</b> {source} · ZFI_NSV through CDS ZC_ATLBTL_NSV_DETAIL (company × sales org × channel × PRODHA) · fiscal year {filters.fy} · {companies}.
            {' '}Check a line in SE16N table ZFI_NSV with PRODHA + VKORG + VTWEG + FISCPER ({periods.length > 3 ? `${fiscper(periods[0])} … ${fiscper(periods[periods.length - 1])}` : periods.map(fiscper).join(', ')}), sum of NSV.
            {' '}NSV is mapped on PRODHA only (ZPROD_HIERARCHY → SKU group key → ZNET_SALE_MASTER); unmapped sales are in &quot;Unallocated sales&quot; with the reason.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs<View> label="Show" value={view} onChange={(v) => { setView(v); setLimit(PAGE); }} tabs={[
              { id: 'lines', label: 'Sales lines' }, { id: 'prodha', label: 'By PRODHA' }, { id: 'channel', label: 'By channel' }, { id: 'org', label: 'By sales org' },
              ...(multiRow ? [{ id: 'row' as const, label: 'By report row' }] : []), ...(hasUnalloc ? [{ id: 'status' as const, label: 'By reason' }] : []),
            ]} />
            <label className={cx('flex h-8 min-w-[10rem] flex-1 items-center gap-1.5 sm:max-w-[16rem]', inputBase)}>
              <Search size={13} className="text-faint" />
              <input value={find} onChange={(e) => { setFind(e.target.value); setLimit(PAGE); }} placeholder="Find PRODHA, product, channel…" aria-label="Find in the net sales drill-down" className="h-full min-w-0 flex-1 bg-transparent text-xs outline-none" />
            </label>
            <div className="flex-1" />
            <Button size="sm" onClick={exportXlsx}><Download size={14} /> Excel</Button>
          </div>
          {find && <p className="text-2xs text-muted">{shown.length} of {lines.length} lines match “{find}”; the total row is for the matching lines.</p>}
          <div ref={box} tabIndex={0} role="region" aria-label="Net sales lines (arrow keys scroll)" className="scroll-thin max-h-[max(18rem,calc(100dvh-22rem))] overflow-auto rounded-xl border border-line bg-panel outline-none focus-visible:ring-2 focus-visible:ring-accent/40">
            <table className="w-full border-separate border-spacing-0 text-left text-[12px]" data-testid="nsv-drill-table">
              <thead className="[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:border-b [&_th]:border-line [&_th]:bg-panel">
                <tr className="align-bottom text-2xs uppercase tracking-wide text-muted">
                  {(view === 'lines' ? ['PRODHA', 'Sales org', 'Channel', ...(multiRow ? ['Report row'] : []), 'Mapping']
                    : view === 'prodha' ? ['PRODHA', 'Sales brand', 'Lines'] : view === 'channel' ? ['Channel', 'Name', 'Lines'] : view === 'org' ? ['Sales org', 'Name', 'Lines']
                      : view === 'row' ? ['Report row', 'Key', 'Lines'] : ['Reason', 'Code', 'Lines']).map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-bold">{h}</th>)}
                  {amountHeads}
                </tr>
              </thead>
              <tbody className="[&>tr:not(:last-child)>td]:border-b [&>tr>td]:border-line">
                {view === 'lines' ? shown.slice(0, limit).map((l, i) => (
                  <tr key={i} className="align-top hover:bg-sunken">
                    <td className="px-2 py-1.5"><div className="font-mono font-semibold">{l.ProductHierarchy || '(blank)'}</div><div className="max-w-[14rem] truncate text-2xs text-muted" title={l.SalesBrand}>{l.SalesBrand}{l.SkuGroupKey ? ` · SKU grp ${l.SkuGroupKey}` : ''}</div></td>
                    <td className="px-2 py-1.5"><div className="font-semibold">{l.SalesOrganization || '–'}</div><div className="max-w-[12rem] truncate text-2xs text-muted">{l.SalesOrganizationName}</div></td>
                    <td className="px-2 py-1.5"><div className="font-semibold">{l.DistributionChannel || '–'}</div><div className="max-w-[12rem] truncate text-2xs text-muted">{l.DistributionChannelName}</div></td>
                    {multiRow && <td className="px-2 py-1.5"><div className="max-w-[14rem] truncate" title={rowLabel(l)}>{rowLabel(l)}</div><div className="text-2xs text-muted">{l.ReportingKey}</div></td>}
                    <td className="px-2 py-1.5"><Pill tone={l.MapStatus && l.MapStatus !== 'MAPPED' ? 'warn' : 'good'} title={l.MapStatusText}>{STATUS_TEXT[l.MapStatus ?? ''] ?? l.MapStatus ?? '–'}</Pill></td>
                    {amountCells(l)}
                  </tr>
                )) : aggs.slice(0, limit).map((a) => (
                  <tr key={a.key} className="align-top hover:bg-sunken">
                    <td className="whitespace-nowrap px-2 py-1.5 font-semibold">{a.title}</td>
                    <td className="max-w-[18rem] truncate px-2 py-1.5 text-muted" title={a.sub}>{a.sub}</td>
                    <td className="num px-2 py-1.5 text-right">{a.lines}</td>
                    {amountCells(a)}
                  </tr>
                ))}
                <tr className="font-bold [&>td]:sticky [&>td]:bottom-0 [&>td]:z-10 [&>td]:border-t [&>td]:border-line [&>td]:bg-sunken" data-testid="nsv-drill-total-row">
                  <td colSpan={textCols} className="px-2 py-1.5">Total{find ? ` (${shown.length} matching lines)` : ''}</td>
                  {amountCells(part, true, true)}
                </tr>
              </tbody>
            </table>
          </div>
          {(view === 'lines' ? shown.length : aggs.length) > limit && (
            <div className="flex items-center justify-center gap-2 text-xs">
              <span className="text-muted">Showing {limit} of {view === 'lines' ? shown.length : aggs.length} (the total row and the Excel file cover all)</span>
              <Button size="sm" onClick={() => setLimit((x) => x + PAGE * 5)}>Show more</Button>
              <Button size="sm" variant="ghost" onClick={() => setLimit(Infinity)}>Show all</Button>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
