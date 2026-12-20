'use client';
import { AlertTriangle, ArrowRight, CheckCircle2, Info, Loader2, RefreshCw, Sparkles, Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { inr } from '@/lib/format';
import { getHubEmail, nameFromEmail } from '@/lib/hub';
import type { Insight, Me } from '@/lib/types';
import { Button, Card, ErrorBox, Skeleton, Stat, cx, useLoad, useNav } from '../ui';

const SEV = {
  critical: { icon: AlertTriangle, ring: 'border-bad/40 bg-bad/5', dot: 'bg-bad', label: 'Act now' },
  high: { icon: AlertTriangle, ring: 'border-warn/40 bg-warn/5', dot: 'bg-warn', label: 'Today' },
  medium: { icon: Info, ring: 'border-line bg-panel', dot: 'bg-accent', label: 'This week' },
  info: { icon: Sparkles, ring: 'border-line bg-panel', dot: 'bg-good', label: 'Good to know' },
} as const;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function InsightCard({ i }: { i: Insight }) {
  const { go } = useNav();
  const s = SEV[i.severity];
  return (
    <div className={cx('flex flex-col rounded-2xl border p-4 shadow-card', s.ring)}>
      <div className="flex items-center gap-2 text-2xs font-bold uppercase tracking-wide text-muted">
        <span className={cx('h-2 w-2 rounded-full', s.dot)} />{s.label}
        {i.impact > 0 && <span className="ml-auto rounded-full bg-panel px-2 py-0.5 normal-case tracking-normal text-ink">{inr(i.impact)} at stake</span>}
      </div>
      <p className="mt-2 font-bold leading-snug">{i.title}</p>
      <p className="mt-1 flex-1 text-sm text-muted">{i.detail}</p>
      <Button kind="primary" className="mt-3 w-full sm:w-auto sm:self-start" onClick={() => go(i.action.to, i.action.query || {})}>
        {i.action.label} <ArrowRight size={16} />
      </Button>
    </div>
  );
}

export default function HomeScreen({ me }: { me: Me }) {
  const { go } = useNav();
  const { data, error, loading, reload } = useLoad(() => api.home(), []);
  const k = data?.kpis;
  return (
    <div className="space-y-6">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <p className="text-sm text-muted">{greeting()}, {nameFromEmail(getHubEmail()).split(' ')[0]}</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Here is what needs you today</h1>
        </div>
        <Button kind="ghost" icon={loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} onClick={() => reload()} aria-label="Refresh">
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>

      {error && <ErrorBox text={error} retry={reload} />}

      {/* to-dos */}
      {data && data.todo.length > 0 && (
        <section className="space-y-2">
          {data.todo.map((t) => (
            <Card key={t.id} onClick={() => go(t.action.to, t.action.query || {})} className="flex items-center gap-3 border-accent/30 bg-accent/5">
              <div className="rounded-full bg-accent p-2 text-white"><Zap size={16} /></div>
              <p className="flex-1 text-sm font-semibold">{t.title}</p>
              <span className="text-sm font-bold text-accent">{t.action.label}</span>
            </Card>
          ))}
        </section>
      )}
      {data && data.running.length > 0 && (
        <section className="space-y-2">
          {data.running.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-2xl bg-plum px-4 py-3 text-sm text-white">
              <Loader2 size={16} className="animate-spin" />
              <span className="flex-1">{r.label} - sending to SAP</span>
              <span className="num font-semibold">{r.progress.done}/{r.progress.total}</span>
            </div>
          ))}
        </section>
      )}

      {/* numbers */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {!k ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20" />) : (
          <>
            <Stat label="Open orders" value={k.openOrders.toLocaleString('en-IN')} sub={inr(k.openValue)} onClick={() => go('/orders', { filter: 'open' })} />
            <Stat label="Order fill rate" value={`${k.fillRate}%`} sub="confirmed of what is ordered" tone={k.fillRate >= 95 ? 'good' : k.fillRate >= 85 ? 'warn' : 'bad'} onClick={() => go('/allocation')} />
            <Stat label="Dispatched today" value={k.dispatchedToday} sub={`${k.toInvoice} waiting for invoice`} onClick={() => go('/dispatch')} />
            <Stat label="Overdue from retailers" value={inr(k.overdue)} sub={`of ${inr(k.receivable)} due`} tone={k.overdue > 0 ? 'bad' : 'good'} onClick={() => go('/money', { tab: 'receivables' })} />
          </>
        )}
      </section>

      {/* AI insights */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles size={18} className="text-accent" />
          <h2 className="text-lg font-bold">Insights for you</h2>
          <span className="text-xs text-muted">from live orders, stock and payments</span>
        </div>
        {loading && !data && <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-40" />)}</div>}
        {data && !data.insights.length && (
          <Card className="flex items-center gap-3"><CheckCircle2 className="text-good" /><p className="text-sm">All clear - nothing needs attention right now.</p></Card>
        )}
        <div className="grid gap-3 md:grid-cols-2">{data?.insights.map((i) => <InsightCard key={i.id} i={i} />)}</div>
      </section>

      <p className="pb-2 text-center text-2xs text-faint">{me.system}</p>
    </div>
  );
}
