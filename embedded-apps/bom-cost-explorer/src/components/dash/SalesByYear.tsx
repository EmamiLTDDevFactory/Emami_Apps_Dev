'use client';
/** Year-wise sales (financial years, April to March) of the range chosen in the Sales view: totals per year with the growth over the year before,
 *  and a brand x year matrix of quantity, GSV, NSV, gross margin or GM %. The figures come from one SAP read per year (see fetchSalesByYear). */
import { Fragment, useMemo, useState } from 'react';
import { Card, Segmented, cx } from '../ui';
import { brandByYear, yearTotals, type FySegment, type YearMetric } from '@/lib/dash/yearly';
import type { SalesRow } from '@/lib/dash/types';
import { BAND, lakh, money, pct, tdCls, thCls } from './parts';
import { gmBand } from '@/lib/dash/logic';
import type Decimal from 'decimal.js';

const growthText = (g: Decimal | null, suffix = ' %') => (g === null ? '-' : `${g.gte(0) ? '+' : ''}${g.toFixed(1)}${suffix}`);
const growthCls = (g: Decimal | null) => (g === null ? 'text-muted' : g.gte(0) ? 'text-good' : 'text-bad');
const METRICS: { value: YearMetric; label: string }[] = [{ value: 'qty', label: 'Sold qty' }, { value: 'gsv', label: 'GSV' }, { value: 'nsv', label: 'NSV' }, { value: 'gm', label: 'Gross margin' }, { value: 'gmPct', label: 'GM %' }];

export default function SalesByYear({ years, bn }: { years: { seg: FySegment; rows: SalesRow[] }[]; bn: (c: string) => string }) {
  const [metric, setMetric] = useState<YearMetric>('nsv');
  const totals = useMemo(() => yearTotals(years), [years]);
  const matrix = useMemo(() => brandByYear(years, metric), [years, metric]);
  const fmt = (v: Decimal | null) => (v === null ? '-' : metric === 'qty' ? money(v, 0) : metric === 'gmPct' ? pct(v) : lakh(v));
  const unit = metric === 'qty' ? 'pc' : metric === 'gmPct' ? '%' : 'lakh';
  return (
    <Card className="p-3">
      <h3 className="mb-2 text-sm font-semibold">Year wise sales ({years.length} financial years, April to March)</h3>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[900px] border-collapse">
          <thead><tr>
            <th className={cx(thCls, '!text-left')}>Year</th><th className={thCls}>Sold qty (pc)</th><th className={thCls}>Qty growth</th><th className={thCls}>GSV (L)</th><th className={thCls}>Deductions (L)</th>
            <th className={thCls}>NSV (L)</th><th className={thCls}>NSV growth</th><th className={thCls}>COGM (L)</th><th className={thCls}>Gross margin (L)</th><th className={thCls}>GM %</th>
          </tr></thead>
          <tbody>
            {totals.map((y) => (
              <tr key={y.fy} className="border-t border-line/60">
                <td className="px-2.5 py-1.5 text-left text-xs font-semibold">{y.label}</td>
                <td className={tdCls}>{money(y.qty, 0)}</td><td className={cx(tdCls, growthCls(y.qtyGrowth))}>{growthText(y.qtyGrowth)}</td>
                <td className={tdCls}>{lakh(y.gsv)}</td><td className={tdCls}>{lakh(y.deductions)}</td><td className={tdCls}>{lakh(y.nsv)}</td><td className={cx(tdCls, growthCls(y.nsvGrowth))}>{growthText(y.nsvGrowth)}</td>
                <td className={tdCls}>{lakh(y.cogm)}</td><td className={tdCls}>{lakh(y.gm)}</td><td className={cx(tdCls, 'font-semibold', BAND[gmBand(y.gmPct)])}>{pct(y.gmPct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-2xs text-muted">Each year is costed at its own actual cost per piece; growth is against the year before. A part year (the range starts or ends inside it) shows its dates.</p>
      <div className="mb-2 mt-4 flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">Brand wise by year</h3>
        <Segmented size="sm" label="Metric" value={metric} onChange={setMetric} options={METRICS} />
        <span className="text-2xs text-muted">{unit === 'lakh' ? '₹ lakh' : unit}</span>
      </div>
      <div className="max-h-[50vh] overflow-auto rounded-xl border border-line">
        <table className="w-full border-collapse" style={{ minWidth: 220 + years.length * 190 }}>
          <thead className="sticky top-0"><tr>
            <th className={cx(thCls, '!text-left')}>Brand</th>
            {years.map((y) => <th key={y.seg.fy} colSpan={2} className={thCls}>{y.seg.fy}</th>)}
          </tr></thead>
          <tbody>
            {matrix.map((r) => (
              <tr key={r.brand || '-'} className="border-t border-line/60">
                <td className="px-2.5 py-1.5 text-left text-xs font-semibold">{bn(r.brand) || '(none)'}</td>
                {r.values.map((v, i) => (
                  <Fragment key={i}><td className={tdCls}>{fmt(v)}</td><td className={cx(tdCls, 'text-2xs', growthCls(r.growth[i]))}>{i === 0 ? '' : growthText(r.growth[i], metric === 'gmPct' ? ' pt' : ' %')}</td></Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
