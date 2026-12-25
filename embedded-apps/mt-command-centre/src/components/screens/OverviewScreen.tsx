'use client';
/**
 * Overview - the order-to-cash cockpit. Every KPI tile drills down to the list behind it (no dead numbers), each with
 * its formula on hover (APQC-style definitions). Below: the process-step board (how many documents wait at each step,
 * click = go there), the watch list (what is stuck and why), 14-day ordered vs invoiced trend, receivables ageing,
 * top open order book and service level by retailer.
 */
import { AlertTriangle, ArrowRight, ArrowRightLeft, BadgeIndianRupee, CircleAlert, ClipboardList, FileWarning, Gauge, HandCoins, Hourglass, Loader2, Receipt, RefreshCw, Scale, Wallet, type LucideIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { inr } from '@/lib/format';
import type { Me, OvKpi } from '@/lib/types';
import { BarList, TrendBars } from '../charts';
import { BasisSheet } from '../Basis';
import { Button, Card, ErrorBox, Kpi, Skeleton, cx, useLoad, useNav } from '../ui';
import { useState } from 'react';

const ICON: Record<string, LucideIcon> = {
  orderBook: ClipboardList, backorder: Hourglass, stuck: CircleAlert, fill: Gauge, invoiced: Receipt, overdue: HandCoins, unapplied: Wallet, claims: Scale,
  transit: ArrowRightLeft, compliance: FileWarning,
};
const val = (k: OvKpi) => (k.type === 'money' ? inr(k.value) : k.type === 'pct' ? `${k.value}%` : k.value.toLocaleString('en-IN'));

export default function OverviewScreen({ me }: { me: Me }) {
  const { go } = useNav();
  const { data, error, loading, reload } = useLoad(() => api.overview(), []);
  // a tile opens its basis: the rule, the working and the documents; the drawer's button goes to the screen to act
  const [how, setHow] = useState<{ title: string; load: () => ReturnType<typeof api.basisOverview>; key: string } | null>(null);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-[13px] text-muted">{me.demo ? 'Demo data · ' : ''}Click any number to see how it is calculated and the documents behind it.</p>
        <Button size="sm" variant="secondary" icon={loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} onClick={() => reload()}>Refresh</Button>
      </div>
      {error && <ErrorBox text={error} retry={reload} />}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {!data ? Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-[92px]" />) : data.kpis.map((k) => (
          <div key={k.id} title={k.formula}>
            <Kpi label={k.label} value={val(k)} sub={k.sub} icon={ICON[k.id] || BadgeIndianRupee} tone={k.tone} onClick={() => setHow({ title: k.label, key: `ov|${k.id}`, load: () => api.basisOverview(k.id) })} />
          </div>
        ))}
      </section>

      {data && (
        <>
          <Card title="Order to cash - where documents are waiting" sub="Click a step to work on it">
            <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {data.steps.map((s, i) => (
                <div key={s.id} className="flex min-w-[150px] flex-1 items-center gap-2">
                  <button type="button" onClick={() => go(s.to, s.query)} className={cx('flex-1 rounded-xl border p-3 text-left transition hover:border-accent/50 hover:bg-accent/5', s.count ? 'border-accent/30 bg-panel' : 'border-line bg-sunken/60')}>
                    <p className="text-2xs font-bold uppercase tracking-wide text-muted">Step {i + 1}</p>
                    <p className="num text-2xl font-extrabold">{s.count}</p>
                    <p className="text-[12px] font-semibold leading-tight">{s.label}</p>
                    {!!s.errors && <p className="mt-1 text-2xs font-bold text-bad">{s.errors} {s.errorsLabel || 'need a fix'}</p>}
                  </button>
                  {i < data.steps.length - 1 && <ArrowRight size={16} className="shrink-0 text-faint" aria-hidden />}
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card title="Watch list" sub="Stuck or at risk - open to act" className="lg:col-span-2">
              {data.watch.length === 0 ? <p className="py-6 text-center text-sm text-good">Nothing stuck right now.</p> : (
                <ul className="divide-y divide-line">
                  {data.watch.map((w, i) => (
                    <li key={i}>
                      <button type="button" onClick={() => go(w.to, w.query)} className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-sunken/60">
                        <AlertTriangle size={16} className={cx('mt-0.5 shrink-0', w.tone === 'bad' ? 'text-bad' : 'text-warn')} />
                        <span className="min-w-0 flex-1">
                          <span className={cx('text-2xs font-bold uppercase tracking-wide', w.tone === 'bad' ? 'text-bad' : 'text-warn')}>{w.kind}</span>
                          <span className="block truncate text-[13px] font-semibold">{w.title}</span>
                          <span className="block truncate text-2xs text-muted">{w.detail}</span>
                        </span>
                        <ArrowRight size={14} className="mt-1 shrink-0 text-faint" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Ordered vs invoiced - last 14 days" sub="Net value per day" className="lg:col-span-3">
              <TrendBars months={data.trend.map((t) => ({ label: new Date(t.day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), short: String(new Date(t.day).getDate()), cy: t.ordered, py: t.invoiced }))}
                fmt={(v) => inr(v)} names={{ cy: 'Ordered', py: 'Invoiced' }} />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Receivables ageing" sub="Days past due · click for open items">
              <BarList rows={data.ageing.map((a) => ({ key: a.label, label: a.label === 'Not due' ? 'Not yet due' : `${a.label} days`, value: a.value, color: a.label === 'Not due' ? 'rgb(var(--good))' : a.label === '1-30' ? 'rgb(var(--s3))' : 'rgb(var(--bad))' }))}
                fmt={(v) => inr(v)} onPick={() => go('receivables')} valueLabel="Open" />
            </Card>
            <Card title="Open order book by retailer" sub="Click to see the orders">
              <BarList rows={data.topCustomers.map((c) => ({ key: c.key, label: `${c.label} (${c.key})`, value: c.value }))} fmt={(v) => inr(v)} onPick={() => go('sales-orders', { filter: 'open' })} valueLabel="Open" />
            </Card>
            <Card title="Service level by retailer (30 days)" sub="OTIF against the retailer's target">
              {data.service.length === 0 ? <p className="py-6 text-center text-sm text-muted">No deliveries due in the last 30 days.</p> : (
                <ul className="space-y-2">
                  {data.service.slice(0, 8).map((s) => {
                    const ok = s.otif !== null && s.target !== undefined && s.otif >= s.target;
                    return (
                      <li key={s.key}>
                        <button type="button" onClick={() => setHow({ title: `OTIF · ${s.label}`, key: `otif|${s.key}`, load: () => api.basisScore('otif', 30, s.key) })} className="w-full text-left" title="How is this calculated?">
                          <div className="flex items-center gap-2 text-[12px]"><span className="min-w-0 flex-1 truncate font-semibold">{s.label} <span className="font-normal text-faint">({s.key})</span></span><span className={cx('num font-bold', ok ? 'text-good' : 'text-bad')}>{s.otif ?? '-'}%</span><span className="num text-faint">/ {s.target ?? '-'}%</span></div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken"><div className={cx('h-full rounded-full', ok ? 'bg-good' : 'bg-bad')} style={{ width: `${Math.min(100, s.otif ?? 0)}%` }} /></div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
      {how && <BasisSheet title={how.title} load={how.load} deps={[how.key]} onClose={() => setHow(null)} />}
    </div>
  );
}
