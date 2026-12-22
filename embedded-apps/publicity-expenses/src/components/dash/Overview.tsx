'use client';
/**
 * Executive overview - FMCG A&P KPIs on the expense side:
 * total A&P (GR Total LR) and MIS spend YTD with growth, ATL : BTL ratio and its shift, budget utilisation against the budget in force (RB, else OB) YTD,
 * month spend vs the same month last year, full-year run-rate against RB, monthly trend, header-group and product roll-ups.
 */
import { useEffect, useMemo, useState } from 'react';
import { CalendarRange, Gauge, IndianRupee, Megaphone, Percent, Scale, ShoppingCart, TrendingUp } from 'lucide-react';
import { api } from '@/lib/api';
import { useApp } from '@/lib/context';
import { budgetName, growth, pct, pctPlain, periodLabel, share, short } from '@/lib/format';
import { actuals, productOf, projectFY, rollup, total } from '@/lib/model';
import { apPct, nsvKeys, ppChange, ppText, ratioText } from '@/lib/nsv';
import type { TrendMonth } from '@/lib/types';
import { BarList, CLASS_COLOR, SERIES, SplitBar, TrendBars } from '../charts';
import { Card, Kpi, Notice, Pill, Skeleton } from '../ui';

export default function Overview() {
  const { rows, all, filters, fmt, go, q, sel, nsv, meta } = useApp();
  const [trend, setTrend] = useState<TrendMonth[] | null | 'error'>(null);

  useEffect(() => {
    let live = true;
    setTrend(null);
    api.trend(q).then((b) => live && setTrend(b.months)).catch(() => live && setTrend('error'));
    return () => { live = false; };
  }, [q]);

  const k = useMemo(() => {
    const all = total(rows);
    const mis = total(rows.filter((r) => r.InMIS));
    const cls = rollup(rows, (r) => r.SpendClass);
    const get = (c: string) => cls.find((x) => x.key === c) ?? { cy: 0, py: 0 };
    const atl = get('ATL'); const btl = get('BTL');
    const atlShare = share(atl.cy, atl.cy + btl.cy); const atlSharePy = share(atl.py, atl.py + btl.py);
    return { all, mis, atl, btl, other: get('OTHER'), unmapped: get('UNMAPPED'), atlShare, atlShift: atlShare - atlSharePy };
  }, [rows]);

  const groups = useMemo(() => rollup(rows, (r) => r.HeaderGroup, (r) => r.HeaderLabel), [rows]);
  const products = useMemo(() => rollup(rows.filter((r) => r.SerialNo), productOf), [rows]);
  const sites = useMemo(() => rollup(actuals(rows), (r) => r.Site), [rows]);
  const watch = useMemo(() => products.filter((b) => b.cy > k.all.cy * 0.005).map((b) => ({ ...b, g: growth(b.cy, b.py), u: b.rby ? (b.cy / b.rby) * 100 : null }))
    .filter((b) => (b.g !== null && Math.abs(b.g) >= 25) || (b.u !== null && b.u > 110)).slice(0, 8), [products, k.all.cy]);

  const dimFiltered = filters.site.length + filters.categories.length + filters.brands.length + filters.products.length > 0;
  const months = Array.isArray(trend) ? trend.map((m) => {
    const picked = filters.groups.length ? filters.groups : null;
    const pick = (f: 'cy' | 'py') => (picked ? picked.reduce((s, g) => s + (m.byGroup[g]?.[f] ?? 0), 0) : m[f]);
    return { label: periodLabel(filters.fy, m.period), cy: pick('cy'), py: pick('py'), dim: sel.n === sel.latest ? undefined : !sel.periods.includes(m.period) };
  }) : [];

  // Net sales next to the spend: A&P (GR Total MIS heads) as % of NSV, the FMCG headline ratio.
  const sales = useMemo(() => {
    if (nsv.kind !== 'ready') return null;
    const ks = nsvKeys(nsv.data, all, filters);
    const cy = ks.reduce((a, x) => a + x.cy, 0); const py = ks.reduce((a, x) => a + x.py, 0);
    const ap = apPct(k.mis.cy, cy); const apPy = apPct(k.mis.py, py);
    const gN = growth(cy, py); const gA = growth(k.mis.cy, k.mis.py);
    return { cy, py, ap, apPy, gN, gA, gap: gN === null || gA === null ? null : gA - gN };
  }, [nsv, all, filters, k.mis]);

  const util = k.all.rby ? (k.all.cy / k.all.rby) * 100 : null;
  const proj = projectFY(k.all.cy, sel.n);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi icon={IndianRupee} label={`Total A&P spend · ${sel.cy}`} value={short(k.all.cy)} sub={`PY ${short(k.all.py)} · ${pct(growth(k.all.cy, k.all.py))} YoY`} />
        <Kpi icon={Megaphone} label="MIS spend (ATL + BTL heads)" value={short(k.mis.cy)} sub={`${pctPlain(share(k.mis.cy, k.all.cy))} of A&P · ${pct(growth(k.mis.cy, k.mis.py))} YoY`} onClick={() => go('media')} />
        <Kpi icon={Scale} label="ATL : BTL" value={`${Math.round(k.atlShare)} : ${100 - Math.round(k.atlShare)}`} sub={`ATL share ${k.atlShift >= 0 ? '+' : ''}${k.atlShift.toFixed(1)} pp vs PY`} onClick={() => go('media')} />
        <Kpi icon={Gauge} tone={util !== null && util > 100 ? 'bad' : 'good'} label={`Budget utilisation (CY / ${budgetName(meta)})`} value={util === null ? '–' : pctPlain(util)} sub={`${budgetName(meta)} ${sel.cy} ${short(k.all.rby)} · ${util !== null && util > 100 ? 'over' : 'within'} budget`} onClick={() => go('budget')} />
        {sel.n > 1
          ? <Kpi icon={CalendarRange} label={`Spend in ${periodLabel(filters.fy, sel.latest)} (period ${sel.latest})`} value={short(k.all.cyP)} sub={`Same month PY ${short(k.all.pyP)} · ${pct(growth(k.all.cyP, k.all.pyP))}`} />
          : <Kpi icon={CalendarRange} tone={k.all.cy > k.all.py ? 'warn' : 'good'} label={`Change vs ${sel.py}`} value={`${k.all.cy - k.all.py >= 0 ? '+' : '−'}${short(Math.abs(k.all.cy - k.all.py))}`} sub={`${pct(growth(k.all.cy, k.all.py))} · ${k.all.cy > k.all.py ? 'more' : 'less'} than the same month last year`} />}
        <Kpi icon={TrendingUp} tone={k.all.rba && proj > k.all.rba ? 'warn' : 'accent'} label="Full-year run-rate" value={short(proj)} sub={`${sel.n === 1 ? 'this month' : `average of ${sel.n} periods`} × 12${k.all.rba ? ` · ${pctPlain(share(proj, k.all.rba))} of ${budgetName(meta)} FY ${short(k.all.rba)}` : ''}`} onClick={() => go('budget')} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" data-testid="overview-sales">
        {nsv.kind === 'loading' && [0, 1, 2].map((i) => <div key={i} className="h-[5.5rem] animate-pulse rounded-2xl border border-line bg-panel" />)}
        {nsv.kind === 'error' && <div className="sm:col-span-3"><Notice tone="warn">Net sales could not be read just now - the spend figures are complete. ({nsv.message})</Notice></div>}
        {sales && (
          <>
            <Kpi icon={ShoppingCart} label={`Net sales value · ${sel.cy}`} value={short(sales.cy)} sub={`PY ${short(sales.py)} · ${pct(sales.gN)} YoY${meta?.scoped && nsv.kind === 'ready' && nsv.data.company ? ` · ${pctPlain(share(sales.cy, nsv.data.company.cy))} of company NSV` : ''}`} onClick={() => go('sales')} />
            <Kpi icon={Percent} tone={(ppChange(sales.ap, sales.apPy) ?? 0) > 0.5 ? 'warn' : 'good'} label="A&P % of NSV (MIS heads)" value={ratioText(sales.ap)} sub={`PY ${ratioText(sales.apPy)} · ${ppText(ppChange(sales.ap, sales.apPy))}`} onClick={() => go('sales')} />
            <Kpi icon={TrendingUp} tone={sales.gap !== null && sales.gap > 15 ? 'warn' : 'good'} label="A&P growth vs NSV growth" value={ppText(sales.gap)}
              sub={`A&P ${pct(sales.gA)} · NSV ${pct(sales.gN)}${sales.gap !== null && sales.gap > 15 ? ' · spend outgrowing sales' : ''}`} onClick={() => go('sales')} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Monthly spend - current vs previous year" sub={`${dimFiltered ? 'Header filter applied; site / category / brand family / product / G/L filters do not apply to the trend' : 'All brands, by fiscal period'}${sel.n < sel.latest ? ' · faded = not in the selection' : ''}`}>
          {trend === null && <Skeleton rows={6} />}
          {trend === 'error' && <Notice>Could not load the monthly trend.</Notice>}
          {Array.isArray(trend) && <TrendBars months={months} fmt={fmt} />}
        </Card>
        <Card title="Spend class split" sub={`ATL / BTL by report header · CY ${sel.cy}`}>
          <SplitBar fmt={fmt} parts={[
            { label: 'ATL', value: k.atl.cy, color: CLASS_COLOR.ATL },
            { label: 'BTL', value: k.btl.cy, color: CLASS_COLOR.BTL },
            { label: 'DSR & other', value: k.other.cy, color: CLASS_COLOR.OTHER },
            { label: 'Unmapped header', value: k.unmapped.cy, color: CLASS_COLOR.UNMAPPED },
          ]} />
          <div className="mt-4 border-t border-line pt-3">
            <div className="mb-2 text-2xs font-bold uppercase tracking-wide text-muted">HO vs Units</div>
            <SplitBar fmt={fmt} parts={sites.map((s, i) => ({ label: s.key === 'UN' ? 'Units' : s.key, value: s.cy, color: SERIES[i === 0 ? 4 : 5] }))} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card title="By report header" sub={`CY ${sel.cy} · tick = PY ${sel.py}`}>
          <BarList rows={groups.map((g) => ({ key: g.key, label: g.label, value: g.cy, compare: g.py, detail: `${pct(growth(g.cy, g.py))} YoY` }))} fmt={fmt} compareLabel="PY" onPick={(key) => go('report', { groups: [key] })} />
        </Card>
        <Card title="Top 10 products" sub={`Product · CY ${sel.cy} · tick = PY`} actions={<button type="button" className="text-2xs font-bold text-accent hover:underline" onClick={() => go('brands')}>All products</button>}>
          <BarList rows={products.slice(0, 10).map((b) => ({ key: b.key, label: b.label, value: b.cy, compare: b.py, detail: `${pctPlain(share(b.cy, meta?.company?.lr.cy ?? k.all.cy))} of spend · ${pct(growth(b.cy, b.py))} YoY` }))} fmt={fmt} compareLabel="PY" onPick={(key) => go('report', { products: [key] })} />
        </Card>
      </div>

      {watch.length > 0 && (
        <Card title="Watch list" sub={`Products above 0.5 % of spend with YoY growth beyond ±25 % or more than 110 % of ${budgetName(meta)} for ${sel.cy} used`}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {watch.map((b) => (
              <button key={b.key} type="button" onClick={() => go('report', { products: [b.key] })} className="rounded-xl border border-line p-3 text-left transition hover:border-accent/40 hover:bg-sunken">
                <div className="truncate text-sm font-bold">{b.label}</div>
                <div className="num text-2xs text-muted">{fmt(b.cy)} CY · {fmt(b.py)} PY</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {b.g !== null && Math.abs(b.g) >= 25 && <Pill tone={b.g > 0 ? 'warn' : 'accent'}>{pct(b.g)} YoY</Pill>}
                  {b.u !== null && b.u > 110 && <Pill tone="bad">{pctPlain(b.u)} of {budgetName(meta)}</Pill>}
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
