'use client';
/**
 * Budget vs actual against the budget in force - like versioning (user decision 2026-12-22): the year's RB (revised budget)
 * once it has one, else its OB; the server puts it in the RB fields and meta.budgetBasis says which (labels follow).
 * Utilisation of the budget YTD, straight-line full-year projection, over / under-running products. PY budget = the
 * budget in force of fiscal year n-1 for the same periods (budget growth, PY utilisation). Mock until uploaded.
 */
import { useMemo, useState } from 'react';
import { CalendarClock, Gauge, Layers, PiggyBank, TrendingUp } from 'lucide-react';
import { useApp } from '@/lib/context';
import { budgetName, fmtDateTime, fyLabel, growth, pct, pctPlain, share, short } from '@/lib/format';
import { categoryOf, productOf, projectFY, rangeOf, rollup, total, type Roll } from '@/lib/model';
import { Meter } from '../charts';
import { Card, Kpi, Notice, Tabs, cx } from '../ui';

type By = 'header' | 'category' | 'range' | 'product';

export default function Budget() {
  const { rows, meta, fmt, filters, go, sel } = useApp();
  const [by, setBy] = useState<By>('header');
  const t = useMemo(() => total(rows), [rows]);
  const list = useMemo(() => {
    const src = by === 'range' || by === 'product' ? rows.filter((r) => r.SerialNo) : rows;
    const key = by === 'header' ? (r: (typeof rows)[number]) => r.HeaderGroup : by === 'category' ? categoryOf : by === 'range' ? rangeOf : productOf;
    const label = by === 'header' ? (r: (typeof rows)[number]) => r.HeaderLabel : key;
    return rollup(src, key, label).filter((r) => r.rba || r.cy || r.pyrba);
  }, [rows, by]);

  const util = (r: Roll) => (r.rby ? (r.cy / r.rby) * 100 : null);
  const products = useMemo(() => rollup(rows.filter((r) => r.SerialNo), productOf).filter((r) => r.rby > 0), [rows]);
  const over = products.filter((b) => b.cy > b.rby).sort((a, b) => (b.cy - b.rby) - (a.cy - a.rby)).slice(0, 8);
  const under = products.filter((b) => b.cy < b.rby * 0.8).sort((a, b) => (b.rby - b.cy) - (a.rby - a.cy)).slice(0, 8);
  const proj = projectFY(t.cy, sel.n);
  const u = t.rby ? (t.cy / t.rby) * 100 : null;
  const ytd = sel.cy; const fy = fyLabel(filters.fy); const pyFy = fyLabel(Number(filters.fy) - 1);
  const hasPy = t.pyrba !== 0 || t.pyrby !== 0;
  const pyU = t.pyrby ? (t.py / t.pyrby) * 100 : null;
  const B = budgetName(meta); const PB = budgetName(meta, 'py');
  const inForce = meta?.budgetVersions?.[B];
  const replaced = B === 'RB' ? meta?.budgetVersions?.OB : undefined;

  return (
    <div className="space-y-3">
      {meta?.budget === 'mock' && (
        <Notice tone="warn">The budget figures are <b>mock</b> until the budget table is joined in SAP (phase 2): seeded per product and header from the actual run-rate, phased straight-line. The screen switches to SAP budget values with no change here.</Notice>
      )}
      {meta?.pyBudget !== 'upload' && (
        <Notice tone="warn"><span data-testid="py-budget-dummy">PY budget ({pyFy}) is <b>dummy</b> until the budget of that year is uploaded: seeded from the PY spend, for the layout only.</span> Upload it in Settings &gt; Budget upload - the template has a Fiscal year column, so {pyFy} and {fy} can go in one file.</Notice>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi icon={Gauge} tone={u !== null && u > 100 ? 'bad' : 'good'} label={`Utilisation · ${ytd}`} value={u === null ? '–' : pctPlain(u)} sub={`CY ${short(t.cy)} of ${B} ${short(t.rby)} for the same periods`} />
        <Kpi icon={PiggyBank} label={`${B} ${fy} balance`} value={short(t.rba - t.cy)} sub={`${pctPlain(share(t.rba - t.cy, t.rba))} of ${B} FY ${short(t.rba)} left${sel.ytd || sel.n === 1 && sel.latest === 1 ? '' : ` after ${ytd} only`}`} />
        <Kpi icon={Layers} label="Budget in force" value={inForce ? `${B} v${inForce.version}` : B} data-testid="budget-in-force"
          sub={B === 'RB' ? `Revised budget - replaces the OB${replaced ? ` (v${replaced.version})` : ''}${inForce ? ` · ${fmtDateTime(inForce.uploadedAt)}` : ''}` : `Opening budget - no RB for ${fy} yet; an RB upload replaces it`} />
        <Kpi icon={TrendingUp} tone={proj > t.rba ? 'warn' : 'accent'} label="Projected full year" value={short(proj)} sub={`${proj > t.rba ? 'over' : 'under'} ${B} FY by ${short(Math.abs(proj - t.rba))}`} />
        <Kpi icon={CalendarClock} label={`${B} budget vs ${sel.py}`} value={hasPy ? pct(growth(t.rby, t.pyrby)) : '–'} sub={hasPy ? `${B} ${short(t.rby)} vs PY ${PB} ${short(t.pyrby)} (${pyFy}${meta?.pyBudget === 'upload' ? '' : ', dummy'}, same periods) · PY utilisation ${pyU === null ? '–' : pctPlain(pyU)}` : `No ${pyFy} budget`} />
      </div>
      <Card title="Budget vs actual" sub={`${ytd} · utilisation = CY / ${B} (budget in force) of the same periods; marker = 100 %; projected FY = average of the ${sel.n} period${sel.n === 1 ? '' : 's'} × 12`} actions={<Tabs label="By" value={by} onChange={setBy} tabs={[{ id: 'header', label: 'Header' }, { id: 'category', label: 'Category' }, { id: 'range', label: 'Brand family' }, { id: 'product', label: 'Product' }]} />} bodyClass="p-0">
        <div className="scroll-thin max-h-[30rem] overflow-auto">
          <table className="w-full min-w-[56rem] text-left text-[12px]">
            <thead className="sticky top-0 bg-panel">
              <tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
                <th className="px-3 py-2">Name</th><th className="px-2 text-right">{B} {fy}</th><th className="px-2 text-right">{B} {ytd}</th><th className="px-2 text-right" title={`Budget in force of ${pyFy} for the same periods (the upload of that year)`}>PY {PB} {sel.py}</th><th className="px-2 text-right">Budget growth</th><th className="px-2 text-right">CY {ytd}</th><th className="px-2 text-right">CY − {B}</th><th className="w-40 px-3">Utilised</th><th className="px-2 text-right">Projected FY</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((r) => {
                const v = util(r);
                return (
                  <tr key={r.key} className="cursor-pointer hover:bg-sunken" onClick={() => go('report', by === 'header' ? { groups: [r.key] } : by === 'category' ? { categories: [r.key] } : by === 'range' ? { brands: [r.key] } : { products: [r.key] })}>
                    <td className="max-w-[14rem] truncate px-3 py-1.5 font-semibold" title={r.label}>{r.label}</td>
                    <td className="num px-2 text-right">{fmt(r.rba)}</td>
                    <td className="num px-2 text-right">{fmt(r.rby)}</td>
                    <td className="num px-2 text-right text-muted">{fmt(r.pyrby)}</td>
                    <td className="num px-2 text-right text-2xs">{r.pyrby ? pct(growth(r.rby, r.pyrby)) : '–'}</td>
                    <td className="num px-2 text-right font-semibold">{fmt(r.cy)}</td>
                    <td className={cx('num px-2 text-right', r.cy > r.rby ? 'text-bad' : 'text-good')}>{fmt(r.cy - r.rby)}</td>
                    <td className="px-3"><div className="flex items-center gap-2"><div className="flex-1"><Meter value={r.cy} budget={r.rby} /></div><span className="num w-11 text-right text-2xs font-bold">{v === null ? '–' : pctPlain(v, 0)}</span></div></td>
                    <td className={cx('num px-2 text-right', projectFY(r.cy, sel.n) > r.rba ? 'text-warn' : '')}>{fmt(projectFY(r.cy, sel.n))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {([['Over-running products', `Spend above ${B} for ${ytd}, largest overrun first`, over, 'bad'], ['Under-utilised products', `Below 80 % of ${B} for ${ytd}, largest unspent first`, under, 'good']] as const).map(([title, sub, items, tone]) => (
          <Card key={title} title={title} sub={sub}>
            {items.length === 0 ? <p className="text-sm text-muted">None.</p> : (
              <ul className="divide-y divide-line">
                {items.map((b) => (
                  <li key={b.key}>
                    <button type="button" onClick={() => go('report', { products: [b.key] })} className="flex w-full items-center gap-3 py-2 text-left hover:bg-sunken">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{b.label}</span>
                      <span className="num text-2xs text-muted">{fmt(b.cy)} / {fmt(b.rby)}</span>
                      <span className={cx('num w-24 text-right text-xs font-bold', tone === 'bad' ? 'text-bad' : 'text-good')}>{tone === 'bad' ? '+' : '−'}{fmt(Math.abs(b.cy - b.rby))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
