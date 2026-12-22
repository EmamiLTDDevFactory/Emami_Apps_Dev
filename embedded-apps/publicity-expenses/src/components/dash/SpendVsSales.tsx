'use client';
/**
 * Spend vs sales - marketing effectiveness on net sales value (NSV, ZFI_NSV through ZC_ATLBTL_NSV), the FMCG standard set:
 *  - A&P % of NSV (A&P intensity; A&P = GR Total MIS heads), ATL % and BTL % of NSV, working vs non-working media % NSV
 *  - NSV growth against A&P growth (gap in pp), incremental A&P ratio (extra spend per extra rupee of sales)
 *  - rolling 12-month A&P % (smooths seasonality), full-year NSV run-rate and the A&P % the RB implies on it
 *  - investment index (share of A&P / share of NSV x 100) and the spend-vs-sales quadrant per product
 *  - share of spend next to share of sales, NSV by channel and sales organisation (names from SAP), unallocated sales
 * Ratios: ratio of sums, the same periods and filters on both sides, "n/m" below NSV_MIN. Every NSV figure opens the
 * PRODHA lines behind it (NsvDrawer), to be checked in SE16N ZFI_NSV.
 */
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownUp, CalendarClock, Download, Gauge, IndianRupee, Layers, Percent, Repeat, Scale, ShoppingCart, TrendingUp } from 'lucide-react';
import { api, type ApiError } from '@/lib/api';
import { useApp } from '@/lib/context';
import { budgetName, growth, pct, pctPlain, periodLabel, range, share, short, UNIT_DIV, UNIT_LABEL } from '@/lib/format';
import { categoryOf, lineOf, productOf, projectFY, rangeOf } from '@/lib/model';
import { apPct, nsvCategory, nsvKeys, nsvProduct, nsvRange, NSV_MIN, ppChange, ppText, ratioText, UNALLOCATED } from '@/lib/nsv';
import type { NsvDrillResult, NsvKey, SummaryRow, TrendMonth } from '@/lib/types';
import { writeBook, type Cell as XCell } from '@/lib/excel';
import { BarList, Quadrant, RatioLines, TrendBars } from '../charts';
import NsvDrawer, { type NsvCell } from '../NsvDrawer';
import { Card, Empty, Kpi, Notice, Pill, Skeleton, Tabs, cx } from '../ui';

type Level = 'category' | 'range' | 'product' | 'row';
/** Production work, not reaching consumers: the non-working part of A&P (industry standard split). */
const NON_WORKING = new Set(['FILM PROD', 'MODELLING', 'CREATIVE']);
const SPEND_KEY: Record<Level, (r: SummaryRow) => string> = { category: categoryOf, range: rangeOf, product: productOf, row: (r) => r.ReportingKey };
const NSV_KEY: Record<Level, (k: NsvKey) => string> = { category: nsvCategory, range: nsvRange, product: nsvProduct, row: (k) => k.key };
type SortKey = 'label' | 'spend' | 'nsv' | 'nsvG' | 'spG' | 'gap' | 'ap' | 'apPy' | 'dpp' | 'shS' | 'shN' | 'idx';
const ZONES = { tl: 'Review: heavy spend, weak sales', tr: 'Investing for growth', bl: 'Under-supported?', br: 'Efficient growth' };
const zoneOf = (g: number | null, a: number | null, mg: number, ma: number) => (g === null || a === null ? '' : g >= mg ? (a >= ma ? ZONES.tr : ZONES.br) : a >= ma ? ZONES.tl : ZONES.bl);

export default function SpendVsSales() {
  const { rows, all, filters, fmt, unit, sel, q, nsv, config, go, meta } = useApp();
  const [level, setLevel] = useState<Level>('range');
  const [sort, setSort] = useState<{ k: SortKey; desc: boolean }>({ k: 'nsv', desc: true });
  const [cell, setCell] = useState<NsvCell | null>(null);
  const [year, setYear] = useState<TrendMonth[] | null | 'error'>(null);
  const [unalloc, setUnalloc] = useState<NsvDrillResult | null | 'error'>(null);
  const data = nsv.kind === 'ready' ? nsv.data : null;

  // Spend of all 12 months (CY and PY) for the monthly ratio and the rolling 12 months; one cached read on the server.
  useEffect(() => {
    let live = true; setYear(null);
    api.trend({ ...q, periods: range(1, 12) }).then((b) => live && setYear(b.months)).catch(() => live && setYear('error'));
    return () => { live = false; };
  }, [q]);
  // Why sales are unallocated (by reason), for the data-quality card.
  useEffect(() => {
    let live = true; setUnalloc(null);
    if (!data || !data.unallocated.cy && !data.unallocated.py) return;
    api.nsvDetail(q, { keys: [UNALLOCATED], salesOrgs: filters.salesOrgs }).then((b) => live && setUnalloc(b)).catch(() => live && setUnalloc('error'));
    return () => { live = false; };
  }, [q, data, filters.salesOrgs]);

  const misIds = useMemo(() => new Set(config.groups.filter((g) => g.mis).map((g) => g.id)), [config]);
  const keys = useMemo(() => (data ? nsvKeys(data, all, filters) : []), [data, all, filters]);
  const filteredNsv = filters.categories.length + filters.brands.length + filters.products.length > 0;

  const k = useMemo(() => {
    const sum = (rs: SummaryRow[], f: 'CYYTDAmount' | 'PYYTDAmount') => rs.reduce((s, r) => s + r[f], 0);
    const mis = rows.filter((r) => r.InMIS && !r.IsBudget);
    const cls = (c: string) => mis.filter((r) => r.SpendClass === c);
    const work = mis.filter((r) => !NON_WORKING.has(r.HeaderGroup));
    const nCy = keys.reduce((s, x) => s + x.cy, 0); const nPy = keys.reduce((s, x) => s + x.py, 0);
    const aCy = sum(mis, 'CYYTDAmount'); const aPy = sum(mis, 'PYYTDAmount');
    const un = keys.find((x) => x.key === UNALLOCATED) ?? { cy: 0, py: 0 };
    const rba = rows.filter((r) => r.InMIS).reduce((s, r) => s + r.RBAnnualAmount, 0);
    return {
      nCy, nPy, aCy, aPy, un, rba,
      ap: apPct(aCy, nCy), apPy: apPct(aPy, nPy),
      atl: apPct(sum(cls('ATL'), 'CYYTDAmount'), nCy), btl: apPct(sum(cls('BTL'), 'CYYTDAmount'), nCy),
      atlPy: apPct(sum(cls('ATL'), 'PYYTDAmount'), nPy), btlPy: apPct(sum(cls('BTL'), 'PYYTDAmount'), nPy),
      work: apPct(sum(work, 'CYYTDAmount'), nCy), nonWork: apPct(aCy - sum(work, 'CYYTDAmount'), nCy), workPy: apPct(sum(work, 'PYYTDAmount'), nPy),
      gN: growth(nCy, nPy), gA: growth(aCy, aPy),
      incr: nCy - nPy > NSV_MIN ? (aCy - aPy) / (nCy - nPy) : null,
    };
  }, [rows, keys]);

  // Monthly A&P % (MIS groups, or the header groups picked) and the rolling 12 months up to the latest selected period.
  const monthly = useMemo(() => {
    if (!data || !Array.isArray(year)) return null;
    const groups = filters.groups.length ? new Set(filters.groups) : misIds;
    const spend = (m: TrendMonth, f: 'cy' | 'py') => Object.entries(m.byGroup).reduce((s, [g, v]) => s + (groups.has(g) ? v[f] : 0), 0);
    const byP = new Map(year.map((m) => [m.period, m]));
    const pts = data.months.map((nm) => {
      const m = byP.get(nm.period);
      const future = nm.period > sel.latest;
      return { label: periodLabel(filters.fy, nm.period), cy: future || !m ? null : apPct(spend(m, 'cy'), nm.cy), py: m ? apPct(spend(m, 'py'), nm.py) : null, dim: sel.n === sel.latest ? nm.period > sel.latest : !sel.periods.includes(nm.period), sCy: m ? spend(m, 'cy') : 0, sPy: m ? spend(m, 'py') : 0, nCy: nm.cy, nPy: nm.py };
    });
    // Rolling 12 months to the latest selected period: CY P01..Pn + PY P(n+1)..P12.
    const L = sel.latest;
    const rs = pts.reduce((s, p, i) => s + (i < L ? p.sCy : p.sPy), 0);
    const rn = pts.reduce((s, p, i) => s + (i < L ? p.nCy : p.nPy), 0);
    return { pts, rolling: apPct(rs, rn), rollingNsv: rn };
  }, [data, year, filters.groups, filters.fy, misIds, sel]);

  // Spend (MIS, brand rows) and NSV per level, with the industry ratios.
  const table = useMemo(() => {
    const brandSpend = rows.filter((r) => r.SerialNo && r.InMIS && !r.IsBudget);
    const brandNsv = keys.filter((x) => x.key !== UNALLOCATED);
    const m = new Map<string, { key: string; label: string; spend: number; spendPy: number; nsv: number; nsvPy: number; keys: string[] }>();
    const get = (key: string, label: string) => { let o = m.get(key); if (!o) { o = { key, label, spend: 0, spendPy: 0, nsv: 0, nsvPy: 0, keys: [] }; m.set(key, o); } return o; };
    for (const r of brandSpend) { const o = get(SPEND_KEY[level](r), level === 'row' ? lineOf(r) : SPEND_KEY[level](r)); o.spend += r.CYYTDAmount; o.spendPy += r.PYYTDAmount; }
    for (const x of brandNsv) { const o = get(NSV_KEY[level](x), level === 'row' ? (x.MISHeading || x.Product || x.key) : NSV_KEY[level](x)); o.nsv += x.cy; o.nsvPy += x.py; o.keys.push(x.key); }
    // Shares against the company's brand totals (every brand, whatever the user's brand access - industry practice: a
    // brand's share of sales is of the total sales), so they read the same for every user.
    const tS = meta?.company?.brandMis.cy ?? [...m.values()].reduce((s, o) => s + o.spend, 0);
    const tN = data?.company?.brandCy ?? [...m.values()].reduce((s, o) => s + o.nsv, 0);
    const list = [...m.values()].map((o) => {
      const ap = apPct(o.spend, o.nsv); const apPy = apPct(o.spendPy, o.nsvPy);
      const nsvG = o.nsvPy >= NSV_MIN ? growth(o.nsv, o.nsvPy) : null; const spG = growth(o.spend, o.spendPy);
      const shS = share(o.spend, tS); const shN = share(o.nsv, tN);
      return { ...o, ap, apPy, dpp: ppChange(ap, apPy), nsvG, spG, gap: nsvG === null || spG === null ? null : spG - nsvG, shS, shN, idx: shN >= 0.05 ? (shS / shN) * 100 : null };
    });
    const covered = list.filter((o) => o.nsv >= NSV_MIN).reduce((s, o) => s + o.spend, 0);
    return { list, tS, tN, coverage: share(covered, tS), noSales: list.filter((o) => o.spend > 0 && o.nsv < NSV_MIN).length, noSpend: list.filter((o) => o.spend <= 0 && o.nsv >= NSV_MIN).length };
  }, [rows, keys, level, meta, data]);

  const sorted = useMemo(() => {
    const v = (x: (typeof table.list)[number]) => (sort.k === 'label' ? x.label : (x[sort.k] as number | null) ?? -Infinity);
    return [...table.list].sort((a, b) => { const x = v(a); const y = v(b); const c = x < y ? -1 : x > y ? 1 : 0; return sort.desc ? -c : c; });
  }, [table, sort]);

  if (nsv.kind === 'loading') return <div className="space-y-3"><Card><Skeleton rows={4} /></Card><Card><Skeleton rows={8} /></Card></div>;
  if (nsv.kind === 'error') return <Card><Empty icon={ShoppingCart} title="Net sales could not be read"><Notice>{nsv.message}</Notice><p className="mt-2 text-2xs text-muted">The spend screens work as before.</p></Empty></Card>;
  if (!data) return null;
  if (!keys.length) {
    return (
      <Card><Empty icon={ShoppingCart} title="No net sales for this selection">
        {data.otherCompanies.cy ? <>Net sales are booked in company code {data.otherCompanies.companies.join(', ')} (SAP: sales organisation → company, TVKO). Add it to the company filter.</> : 'SAP returned no NSV for these periods.'}
      </Empty></Card>
    );
  }

  const levelName = level === 'category' ? 'categories' : level === 'range' ? 'brand families' : level === 'product' ? 'products' : 'report rows';
  const allKeys = keys.map((x) => x.key);
  const drill = (c: NsvCell) => setCell(c);
  const quad = sorted.filter((o) => o.nsv >= NSV_MIN && o.ap !== null && o.nsvG !== null).sort((a, b) => b.nsv - a.nsv).slice(0, 40);
  const totalG = k.gN ?? 0; const totalAp = k.ap ?? 0;
  const projN = projectFY(k.nCy, sel.n);
  const reasons = unalloc && unalloc !== 'error' && !unalloc.meta.detailFallback ? Object.values(unalloc.rows.reduce<Record<string, { s: string; t: string; cy: number; n: number }>>((o, l) => {
    const s = l.MapStatus ?? '?'; (o[s] ||= { s, t: l.MapStatusText ?? s, cy: 0, n: 0 }); o[s].cy += l.CY; o[s].n += 1; return o;
  }, {})).sort((a, b) => b.cy - a.cy) : [];

  async function exportXlsx() {
    const div = UNIT_DIV[unit];
    const v = (x: number) => Math.round((x / div) * 100) / 100;
    const n1 = (x: number | null) => (x === null ? 'n/m' : Math.round(x * 10) / 10);
    const head = [level === 'row' ? 'Report row' : level === 'category' ? 'Category' : level === 'range' ? 'Brand family' : 'Product', `A&P (MIS) CY ${sel.cy}`, `A&P PY ${sel.py}`, `NSV CY ${sel.cy}`, `NSV PY ${sel.py}`,
      'NSV growth %', 'A&P growth %', 'Gap (A&P - NSV growth) pp', 'A&P % NSV CY', 'A&P % NSV PY', 'Change pp', 'Share of A&P %', 'Share of NSV %', 'Investment index', 'Zone'];
    await writeBook(`Spend-vs-sales-${levelName.replace(/ /g, '-')}-${sel.cy.replace(/[^A-Za-z0-9'-]+/g, '-')}.xlsx`, [{
      name: 'Spend vs sales',
      rows: [[`Marketing Spend Analysis - spend vs sales · ${sel.cy} vs ${sel.py} · ${UNIT_LABEL[unit]}`],
        [`A&P = GR Total MIS heads, product rows; NSV = ZFI_NSV (CDS ZC_ATLBTL_NSV), mapped on PRODHA; n/m = NSV below Rs 1 lakh. Company codes: ${q.companies.join(', ') || 'all'}${filters.salesOrgs.length ? ` · NSV of sales org ${filters.salesOrgs.join(', ')}` : ''}${meta?.glExcluded ? ` · A&P without G/L ${meta.glExcluded.gls.join(', ')} (provisional spend)` : ''}`], [], head,
        ...sorted.map((o) => [o.label, v(o.spend), v(o.spendPy), v(o.nsv), v(o.nsvPy), n1(o.nsvG), n1(o.spG), n1(o.gap), n1(o.ap), n1(o.apPy), n1(o.dpp), n1(o.shS), n1(o.shN), n1(o.idx), zoneOf(o.nsvG, o.ap, totalG, totalAp)]),
        [], ['Unallocated sales (not in any product)', '', '', v(k.un.cy), v(k.un.py)], ['Total NSV', '', '', v(k.nCy), v(k.nPy)]] as XCell[][],
      widths: [30, 13, 13, 14, 14, 10, 10, 12, 10, 10, 9, 10, 10, 10, 28], freeze: { rows: 4 },
    }]);
  }

  const Th = ({ k: key, children, right = true, title }: { k: SortKey; children: React.ReactNode; right?: boolean; title?: string }) => (
    <th className={cx('whitespace-nowrap px-2 py-2 font-bold', right && 'text-right')} title={title}>
      <button type="button" className={cx('inline-flex items-center gap-1 hover:text-ink', sort.k === key && 'text-accent')} onClick={() => setSort((s) => ({ k: key, desc: s.k === key ? !s.desc : key !== 'label' }))}>
        {children}{sort.k === key && <ArrowDownUp size={10} />}
      </button>
    </th>
  );
  const NsvBtn = ({ c, children }: { c: NsvCell; children: React.ReactNode }) => (
    <button type="button" className="rounded px-0.5 hover:bg-accent/10 hover:text-accent hover:underline" title="Sales lines (PRODHA) behind this figure" onClick={(e) => { e.stopPropagation(); drill(c); }}>{children}</button>
  );

  return (
    <div className="space-y-3" data-testid="spend-vs-sales">
      {data.otherCompanies.cy !== 0 && (
        <Notice tone="warn">{fmt(data.otherCompanies.cy)} of net sales belong to company code {data.otherCompanies.companies.join(', ')}, outside the company filter, and are left out.</Notice>
      )}
      {filteredNsv && <p className="text-2xs text-muted">Category / brand family / product filter applied to sales as well. Site, header group and G/L filters apply to the spend only (sales have none of them).</p>}
      {filters.salesOrgs.length > 0 && <p className="text-2xs text-muted" data-testid="sales-org-note">Net sales of sales organisation {filters.salesOrgs.join(', ')} only (shares of company NSV too). SAP spend carries no sales organisation, so the A&amp;P stays the spend of the company codes picked.</p>}
      {meta?.glExcluded && <p className="text-2xs text-muted" data-testid="gl-excluded-note">A&amp;P here leaves out {meta.glExcluded.gls.length} G/L account{meta.glExcluded.gls.length === 1 ? '' : 's'} excluded for you (provisional spend: {meta.glExcluded.gls.join(', ')}){meta.glExcluded.cy ? ` - ${fmt(meta.glExcluded.cy)} CY, ${fmt(meta.glExcluded.py)} PY` : ''}.</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={IndianRupee} label={`Net sales value · ${sel.cy}`} value={short(k.nCy)} sub={`PY ${short(k.nPy)} · ${pct(k.gN)} YoY${meta?.scoped && data.company ? ` · ${pctPlain(share(k.nCy, data.company.cy))} of company NSV` : ''}`} onClick={() => drill({ label: 'Net sales value (total)', keys: allKeys, value: k.nCy })} />
        <Kpi icon={Percent} tone={(ppChange(k.ap, k.apPy) ?? 0) > 0.5 ? 'warn' : 'accent'} label="A&P % of NSV" value={ratioText(k.ap)} sub={`PY ${ratioText(k.apPy)} · ${ppText(ppChange(k.ap, k.apPy))}`} />
        <Kpi icon={Scale} label="ATL / BTL % of NSV" value={`${ratioText(k.atl)} / ${ratioText(k.btl)}`} sub={`PY ${ratioText(k.atlPy)} / ${ratioText(k.btlPy)}`} />
        <Kpi icon={Layers} label="Working media % of NSV" value={ratioText(k.work)} sub={`non-working (film, modelling, creative) ${ratioText(k.nonWork)} · PY ${ratioText(k.workPy)}`} />
        <Kpi icon={TrendingUp} tone={k.gA !== null && k.gN !== null && k.gA - k.gN > 15 ? 'warn' : 'good'} label="A&P growth vs NSV growth"
          value={k.gA === null || k.gN === null ? '–' : ppText(k.gA - k.gN)} sub={`A&P ${pct(k.gA)} · NSV ${pct(k.gN)}${k.gA !== null && k.gN !== null && k.gA - k.gN > 15 ? ' · spend outgrowing sales' : ''}`} />
        <Kpi icon={Repeat} label="Incremental A&P ratio" value={k.incr === null ? 'n/m' : `₹ ${k.incr.toFixed(2)}`} sub={k.incr === null ? 'NSV did not grow - no incremental sales to compare' : 'extra A&P per ₹ 1 of extra NSV vs PY'} />
        <Kpi icon={CalendarClock} label={`Rolling 12 months A&P % · to ${periodLabel(filters.fy, sel.latest)}`} value={monthly ? ratioText(monthly.rolling) : year === 'error' ? '–' : '…'} sub={monthly ? `NSV last 12 months ${short(monthly.rollingNsv)}${filteredNsv ? ' · all products' : ''}` : 'reading the 12 months…'} />
        <Kpi icon={Gauge} label="Full-year NSV run-rate" value={short(projN)} sub={k.rba ? `${budgetName(meta)} FY A&P ${short(k.rba)} = ${ratioText(apPct(k.rba, projN))} of it` : `${sel.n === 1 ? 'this month' : `average of ${sel.n} periods`} × 12`} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card title="Net sales by month - current vs previous year" sub={`NSV, fiscal year ${filters.fy}${filteredNsv ? ' · all products' : ''}`}>
          <TrendBars months={data.months.map((m) => ({ label: periodLabel(filters.fy, m.period), cy: m.cy, py: m.py, dim: sel.n === sel.latest ? m.period > sel.latest : !sel.periods.includes(m.period) }))} fmt={fmt} />
        </Card>
        <Card title="A&P % of NSV by month" sub={`${filters.groups.length ? 'Header groups picked' : 'GR Total MIS heads'} ÷ NSV of the same month${filteredNsv ? ' · all products' : ''}`}>
          {year === null && <Skeleton rows={5} />}
          {year === 'error' && <Notice>Could not read the monthly spend.</Notice>}
          {monthly && <RatioLines months={monthly.pts} />}
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs label="Level" value={level} onChange={setLevel} tabs={[{ id: 'category', label: 'Category' }, { id: 'range', label: 'Brand family' }, { id: 'product', label: 'Product' }, { id: 'row', label: 'Report row' }]} />
        <p className="text-2xs text-muted">Brand rows only: non-brand spend (Misc HO, Units, IBD) has no brand sales and counts in the total ratio only. {pctPlain(table.coverage)} of brand A&P has sales on its row.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Spend vs sales quadrant" sub={`Top ${quad.length} ${levelName} by NSV · x = NSV growth, y = A&P % of NSV, size = NSV · dashed = company total · click a dot for its sales lines`}>
          {quad.length ? <Quadrant points={quad.map((o) => ({ key: o.key, label: o.label, x: o.nsvG ?? 0, y: o.ap ?? 0, size: o.nsv, detail: <div className="num">NSV {fmt(o.nsv)} · A&amp;P {fmt(o.spend)} · index {o.idx === null ? 'n/m' : o.idx.toFixed(0)}</div> }))}
            cx={totalG} cy={totalAp} zones={ZONES} onPick={(key) => { const o = quad.find((x) => x.key === key); if (o) drill({ label: o.label, keys: o.keys, value: o.nsv }); }} />
            : <Empty title="Not enough sales to compare">No {levelName} with NSV above ₹ 1 lakh in both years.</Empty>}
        </Card>
        <Card className="lg:col-span-2" title="Share of A&P vs share of NSV" sub={`Top 12 by A&P · of the company's product totals · bar = share of A&P, tick = share of NSV · over-invested where the bar passes the tick`}>
          <BarList rows={[...table.list].sort((a, b) => b.spend - a.spend).slice(0, 12).map((o) => ({ key: o.key, label: o.label, value: o.shS, compare: o.shN, detail: `index ${o.idx === null ? 'n/m' : o.idx.toFixed(0)} · A&P ${ratioText(o.ap)} of NSV` }))}
            fmt={(v) => `${v.toFixed(1)}%`} valueLabel="A&P share" compareLabel="NSV share" onPick={(key) => { const o = table.list.find((x) => x.key === key); if (o) drill({ label: o.label, keys: o.keys, value: o.nsv }); }} />
        </Card>
      </div>

      <Card title={`Effectiveness table · ${table.list.length} ${levelName}`} sub={`A&P = GR Total MIS heads · investment index = share of A&P ÷ share of NSV × 100 (above 100 = more support than sales weight) · n/m = NSV below ₹ 1 lakh · click NSV for its sales lines`} bodyClass="p-0"
        actions={<button type="button" onClick={exportXlsx} className="inline-flex items-center gap-1 text-2xs font-bold text-accent hover:underline"><Download size={12} /> Excel</button>}>
        <div className="scroll-thin max-h-[34rem] overflow-auto">
          <table className="w-full text-left text-[12px]" data-testid="sales-table">
            <thead className="sticky top-0 z-10 bg-panel">
              <tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
                <Th k="label" right={false}>Name</Th><Th k="spend">A&amp;P CY</Th><Th k="nsv">NSV CY</Th><Th k="nsvG">NSV growth</Th><Th k="spG">A&amp;P growth</Th>
                <Th k="gap" title="A&P growth minus NSV growth, percentage points">Gap pp</Th><Th k="ap">A&amp;P % NSV</Th><Th k="apPy">PY</Th><Th k="dpp">Δ pp</Th>
                <Th k="shS">Share A&amp;P</Th><Th k="shN">Share NSV</Th><Th k="idx">Index</Th><th className="px-2 py-2 font-bold">Zone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sorted.map((o) => {
                const zone = zoneOf(o.nsvG, o.ap, totalG, totalAp);
                return (
                  <tr key={o.key} className="hover:bg-sunken">
                    <td className="max-w-[16rem] truncate px-2 py-1.5 font-semibold" title={o.label}>
                      {level === 'row' ? o.label : <button type="button" className="truncate hover:text-accent hover:underline" title="Open in the MIS report" onClick={() => (level === 'category' ? go('report', { categories: [o.key] }) : level === 'range' ? go('report', { brands: [o.key] }) : go('report', { products: [o.key] }))}>{o.label}</button>}
                    </td>
                    <td className="num px-2 py-1.5 text-right">{fmt(o.spend)}</td>
                    <td className="num px-2 py-1.5 text-right font-semibold">{o.keys.length ? <NsvBtn c={{ label: o.label, keys: o.keys, value: o.nsv }}>{fmt(o.nsv)}</NsvBtn> : fmt(o.nsv)}</td>
                    <td className="num px-2 py-1.5 text-right">{pct(o.nsvG)}</td>
                    <td className="num px-2 py-1.5 text-right">{pct(o.spG)}</td>
                    <td className={cx('num px-2 py-1.5 text-right', o.gap !== null && o.gap > 15 && 'font-bold text-warn')}>{o.gap === null ? '–' : ppText(o.gap)}</td>
                    <td className="num px-2 py-1.5 text-right font-semibold">{ratioText(o.ap)}</td>
                    <td className="num px-2 py-1.5 text-right text-muted">{ratioText(o.apPy)}</td>
                    <td className="num px-2 py-1.5 text-right">{ppText(o.dpp)}</td>
                    <td className="num px-2 py-1.5 text-right">{pctPlain(o.shS)}</td>
                    <td className="num px-2 py-1.5 text-right">{pctPlain(o.shN)}</td>
                    <td className={cx('num px-2 py-1.5 text-right', o.idx !== null && o.idx > 150 && 'font-bold text-warn')}>{o.idx === null ? 'n/m' : o.idx.toFixed(0)}</td>
                    <td className="px-2 py-1.5">{zone && <Pill tone={zone === ZONES.tl ? 'warn' : zone === ZONES.br ? 'good' : 'neutral'}>{zone}</Pill>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {[['Net sales by distribution channel', 'Channel names from SAP (TVTWT)', data.channels, 'channels'] as const, ['Net sales by sales organisation', 'Names from SAP (TVKOT)', data.salesOrgs, 'salesOrgs'] as const].map(([title, sub, list, kind]) => {
          const tot = list.reduce((s, c) => s + c.cy, 0);
          return (
            <Card key={kind} title={title} sub={`${sub} · ${sel.cy}${filteredNsv ? ' · all products' : ''} · click for the sales lines`} bodyClass="p-0">
              <table className="w-full text-left text-[12px]" data-testid={`nsv-${kind}`}>
                <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted"><th className="px-3 py-2">Code · name</th><th className="px-2 py-2 text-right">NSV CY</th><th className="px-2 py-2 text-right">Growth</th><th className="px-3 py-2 text-right">Share</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {list.map((c) => (
                    <tr key={c.code} className="hover:bg-sunken">
                      <td className="px-3 py-1.5"><span className="font-semibold">{c.code || '–'}</span> <span className="text-muted">{c.name || '(no name in SAP)'}</span></td>
                      <td className="num px-2 py-1.5 text-right"><NsvBtn c={{ label: `${kind === 'channels' ? 'Channel' : 'Sales org'} ${c.code} ${c.name}`.trim(), keys: [], [kind]: [c.code], value: c.cy }}>{fmt(c.cy)}</NsvBtn></td>
                      <td className="num px-2 py-1.5 text-right">{pct(growth(c.cy, c.py))}</td>
                      <td className="num px-3 py-1.5 text-right">{pctPlain(share(c.cy, tot))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          );
        })}
        <Card title="Sales mapping (data quality)" sub="NSV is mapped on PRODHA → ZPROD_HIERARCHY → ZNET_SALE_MASTER; the rest is Unallocated sales">
          <div className="space-y-2 text-[12px]">
            <div className="flex justify-between"><span>Mapped to a product row</span><b className="num">{fmt(k.nCy - k.un.cy)}</b></div>
            <div className="flex justify-between"><span className="inline-flex items-center gap-1">{k.un.cy ? <AlertTriangle size={12} className="text-warn" /> : null}Unallocated sales</span>
              <b className="num">{k.un.cy ? <NsvBtn c={{ label: 'Unallocated sales', keys: [UNALLOCATED], value: k.un.cy }}>{fmt(k.un.cy)}</NsvBtn> : fmt(0)}</b></div>
            <div className="flex justify-between border-t border-line pt-2 font-bold"><span>Total NSV (= ZFI_NSV)</span><span className="num">{fmt(k.nCy)}</span></div>
            <p className="text-2xs text-muted">{pctPlain(share(k.un.cy, k.nCy))} unallocated in {sel.cy}. Fixing ZPROD_HIERARCHY / ZNET_SALE_MASTER moves these sales to their product without any change in the app.</p>
            {unalloc === 'error' && <p className="text-2xs text-warn">The reasons could not be read just now.</p>}
            {unalloc && unalloc !== 'error' && unalloc.meta.detailFallback && <p className="text-2xs text-warn">Reasons appear once the SAP detail service ZC_ATLBTL_NSV_DETAIL_CDS is available.</p>}
            {reasons.length > 0 && (
              <div className="space-y-1 border-t border-line pt-2" data-testid="unalloc-reasons">
                {reasons.map((r) => (
                  <div key={r.s} className="flex items-center justify-between gap-2">
                    <span className="truncate text-2xs" title={r.t}>{r.t.replace(/^Unallocated - /, '')} · {r.n} line{r.n === 1 ? '' : 's'}</span>
                    <span className="num text-2xs font-semibold"><NsvBtn c={{ label: `Unallocated sales - ${r.t.replace(/^Unallocated - /, '')}`, keys: [UNALLOCATED], mapStatus: [r.s as never], value: r.cy }}>{fmt(r.cy)}</NsvBtn></span>
                  </div>
                ))}
              </div>
            )}
            <p className="text-2xs text-muted">{table.noSales} {levelName} with A&amp;P but no sales on their row; {table.noSpend} with sales but no A&amp;P.</p>
          </div>
        </Card>
      </div>
      <p className="text-2xs text-faint">Source: {data.meta.source === 'sap' ? `SAP ${data.meta.system}` : 'mock data'} · ZFI_NSV through CDS ZC_ATLBTL_NSV · amounts in {UNIT_LABEL[unit]} · exclusion rules apply to the spend only.</p>
      {cell && <NsvDrawer cell={cell} onClose={() => setCell(null)} />}
    </div>
  );
}
