'use client';
/** How each retailer (and each of its DCs) sees us: fill rate, on time, in full, OTIF, ASN timeliness, GRN shortage, penalties. */
import { useState } from 'react';
import { Named, named, useNames } from '../../lib/names';
import { Gauge, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import { inr } from '@/lib/format';
import type { Me, RetailerTerms, Scorecard, ScoreRow } from '@/lib/types';
import { BasisSheet } from '../Basis';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, Sheet, Tabs, ValuePicker, cx, inputCls, useAction, useLoad, useNav } from '../ui';

const tone = (v: number | null, target: number) => (v === null ? 'text-faint' : v >= target ? 'text-good' : v >= target - 10 ? 'text-warn' : 'text-bad');
const fmt = (v: number | null) => (v === null ? '-' : `${v}%`);
/** which basis metric a label opens */
const METRIC: Record<string, string> = { 'Case fill': 'fill', 'Line fill': 'line', 'On time': 'ontime', 'In full': 'infull', OTIF: 'otif' };
type How = { metric: string; label: string; soldTo?: string; shipTo?: string; who?: string };

export default function ScorecardScreen({ me }: { me: Me }) {
  const [days, setDays] = useState('30');
  const { data, error, loading, reload, setData } = useLoad(() => api.scorecard(Number(days)), [days]);
  const [open, setOpen] = useState<ScoreRow | null>(null);
  const [terms, setTerms] = useState(false);
  const [how, setHow] = useState<How | null>(null);
  const canSet = me.roles.includes('approver') || me.roles.includes('admin');
  const o = data?.overall;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold tracking-tight">Retailer scorecard</h1>
          <p className="text-sm text-muted">How each chain rates us. Orders count once they are due. Below target means penalties and a risk of delisting.</p>
        </div>
        {canSet && <Button icon={<SlidersHorizontal size={16} />} onClick={() => setTerms(true)}>Targets & tolerances</Button>}
      </div>
      <Tabs tabs={[{ key: '7', label: 'Last 7 days' }, { key: '30', label: 'Last 30 days' }, { key: '90', label: 'Last 90 days' }]} value={days} onChange={setDays} />
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {o && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[['Case fill', o.fillRate, 'cases delivered ÷ cases on the PO'], ['Line fill', o.lineFillRate, 'PO lines delivered in full ÷ PO lines'], ['On time', o.onTimePct, 'left the plant by the due date'], ['In full', o.inFullPct, 'orders shipped complete'], ['OTIF', o.otifPct, 'on time AND in full']].map(([l, v, h]) => (
            <Card key={l as string} className="p-3" onClick={() => setHow({ metric: METRIC[l as string], label: l as string })}>
              <p className="text-xs text-muted">{l}</p>
              <p className={cx('num text-2xl font-extrabold', tone(v as number | null, (data?.terms.default.otifTarget || 90)))}>{fmt(v as number | null)}</p>
              <p className="text-2xs text-faint">{h}</p>
              <p className="mt-1 text-2xs font-semibold text-accent">How is this calculated?</p>
            </Card>
          ))}
        </div>
      )}
      {o && o.missReasons.length > 0 && (
        <Card>
          <p className="mb-2 text-sm font-bold">Why orders missed</p>
          <div className="space-y-1.5">
            {o.missReasons.map((r) => (
              <div key={r.reason} className="flex items-center gap-2 text-sm">
                <span className="w-40 shrink-0">{r.reason}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-accent" style={{ width: `${(r.count / Math.max(...o.missReasons.map((x) => x.count))) * 100}%` }} /></div>
                <span className="num w-8 text-right text-muted">{r.count}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
      {data && !data.rows.length && <Empty icon={<Gauge />} title="No orders due in this period" />}
      {data?.rows.map((r) => (
        <Card key={r.soldTo} onClick={() => setOpen(r)}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex-1 font-semibold"><Named name={r.soldToName} code={r.soldTo} /></p>
            {r.below.length ? <Badge tone="bad">Below target</Badge> : <Badge tone="good">On target</Badge>}
            {r.penalties > 0 && <Badge tone="warn">{r.penalties} penalt{r.penalties > 1 ? 'ies' : 'y'} · {inr(r.penaltyValue)}</Badge>}
          </div>
          <div className="mt-2 grid grid-cols-5 gap-2 text-center">
            {[['Case fill', r.fillRate, r.targets.fillRate], ['Line fill', r.lineFillRate, r.targets.lineFill], ['On time', r.onTimePct, r.targets.otif], ['In full', r.inFullPct, r.targets.otif], ['OTIF', r.otifPct, r.targets.otif]].map(([l, v, t]) => (
              <button key={l as string} type="button" title="How is this calculated?" className="rounded-lg bg-sunken p-1.5 transition hover:bg-accent/10 hover:ring-1 hover:ring-accent/40"
                onClick={(e) => { e.stopPropagation(); setHow({ metric: METRIC[l as string], label: l as string, soldTo: r.soldTo, who: named(r.soldToName, r.soldTo) }); }}>
                <p className={cx('num text-base font-bold', tone(v as number | null, t as number))}>{fmt(v as number | null)}</p>
                <p className="text-2xs text-muted">{l}</p>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{r.orders} orders due{r.missReasons[0] ? ` · main miss: ${r.missReasons[0].reason.toLowerCase()} (${r.missReasons[0].count})` : ''}</p>
        </Card>
      ))}
      <p className="text-2xs text-faint">Tap any percentage to see how it is calculated and the orders behind it.</p>
      {open && <RetailerSheet r={open} onClose={() => setOpen(null)} onHow={setHow} />}
      {how && <BasisSheet title={`${how.label}${how.who ? ` · ${how.who}` : ''}`} deps={[how.metric, how.soldTo, how.shipTo, days]}
        load={() => api.basisScore(how.metric, Number(days), how.soldTo, how.shipTo)} onClose={() => setHow(null)} />}
      {terms && data && <TermsSheet sc={data} onClose={() => setTerms(false)} onSaved={(t) => { setData({ ...data, terms: t }); void reload(); }} />}
    </div>
  );
}

function RetailerSheet({ r, onClose, onHow }: { r: ScoreRow; onClose: () => void; onHow: (h: How) => void }) {
  const { go } = useNav();
  return (
    <Sheet open onClose={onClose} title={named(r.soldToName, r.soldTo)} subtitle={`${r.orders} orders due · case fill ${r.targets.fillRate}%, line fill ${r.targets.lineFill}%, OTIF ${r.targets.otif}%`}
      footer={<div className="flex gap-2">
        <Button className="flex-1" onClick={() => go('/bop', { tab: 'plans' })}>Run backorder processing</Button>
        <Button kind="primary" className="flex-1" onClick={() => go('/claims')}>Penalties & claims</Button>
      </div>}>
      <div className="space-y-4">
        {r.below.map((b) => <p key={b} className="rounded-xl bg-bad/10 px-3 py-2 text-sm text-bad">{b}</p>)}
        <div className="grid grid-cols-2 gap-2 text-sm">
          <button type="button" className="rounded-xl bg-sunken p-3 text-left hover:ring-1 hover:ring-accent/40" onClick={() => onHow({ metric: 'asn', label: 'ASN before the DC slot', soldTo: r.soldTo, who: named(r.soldToName, r.soldTo) })}>
            <p className="text-xs text-muted">ASN sent before the DC slot</p><p className="num text-lg font-bold">{fmt(r.asnOnTimePct)}</p><p className="text-2xs font-semibold text-accent">How?</p></button>
          <button type="button" className="rounded-xl bg-sunken p-3 text-left hover:ring-1 hover:ring-accent/40" onClick={() => onHow({ metric: 'grn', label: 'Short at GRN', soldTo: r.soldTo, who: named(r.soldToName, r.soldTo) })}>
            <p className="text-xs text-muted">Short at GRN</p><p className="num text-lg font-bold">{fmt(r.grnShortPct)}</p><p className="text-2xs font-semibold text-accent">How?</p></button>
        </div>
        <div>
          <p className="mb-2 text-sm font-bold">By DC</p>
          {r.dcs.map((d) => (
            <div key={d.shipTo} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 truncate"><Named name={d.shipToName} code={d.shipTo} /><span className="block text-2xs text-faint">{d.orders} orders{d.missReasons[0] ? ` · ${d.missReasons[0].reason.toLowerCase()}` : ''}</span></span>
              {([['fill', 'Case fill', d.fillRate, r.targets.fillRate], ['line', 'Line fill', d.lineFillRate, r.targets.lineFill], ['otif', 'OTIF', d.otifPct, r.targets.otif]] as const).map(([m, l, v, t]) => (
                <button key={m} type="button" title={`How is ${l.toLowerCase()} calculated?`} className={cx('num w-14 rounded-md py-0.5 text-right font-semibold hover:bg-accent/10', tone(v, t))}
                  onClick={() => onHow({ metric: m, label: l, soldTo: r.soldTo, shipTo: d.shipTo, who: `${named(r.soldToName, r.soldTo)} · DC ${named(d.shipToName, d.shipTo)}` })}>{fmt(v)}</button>
              ))}
            </div>
          ))}
          <p className="mt-1 text-right text-2xs text-faint">case fill · line fill · OTIF - tap a figure for its orders</p>
        </div>
        {r.missReasons.length > 0 && (
          <div>
            <p className="mb-1 text-sm font-bold">What to fix</p>
            {r.missReasons.map((m) => <p key={m.reason} className="text-sm">{m.count} × {m.reason.toLowerCase()} - {FIX[m.reason] || ''}</p>)}
          </div>
        )}
      </div>
    </Sheet>
  );
}

const FIX: Record<string, string> = {
  'Short stock': 'give this chain a higher priority in Backorder processing (BOP), or ask planning for supply',
  'Dispatched late': 'create deliveries earlier - see Outbound deliveries → Ready to deliver',
  'Not dispatched yet': 'due orders waiting - create the deliveries today',
  'Credit block': 'ask finance to release; match open payments first',
  'Delivery block': 'check the block reason on the order',
};

function TermsSheet({ sc, onClose, onSaved }: { sc: Scorecard; onClose: () => void; onSaved: (t: Scorecard['terms']) => void }) {
  const [customer, setCustomer] = useState<string[]>([]);
  const cust = customer[0] || '';
  const base: RetailerTerms = { ...sc.terms.default, ...(cust ? sc.terms.customers[cust] || {} : {}) } as RetailerTerms;
  const [t, setT] = useState<RetailerTerms>(base);
  const [shownFor, setShownFor] = useState('');
  if (shownFor !== cust) { setShownFor(cust); setT(base); }
  const { busy, run } = useAction();
  const F: [keyof RetailerTerms, string, string][] = [
    ['fillRateTarget', 'Case fill target (%)', 'Below this the chain shows red'], ['lineFillTarget', 'Line fill target (%)', 'PO lines delivered in full'], ['otifTarget', 'OTIF target (%)', ''],
    ['grnTolerancePct', 'GRN shortage tolerance (%)', 'Shortage up to this is written off; above it a dispute opens with proof'],
    ['transitDays', 'Transit days to the DC', 'Shelf life is judged on arrival - today + these days'], ['chaseDays', 'Chase disputes within (days)', ''],
  ];
  return (
    <Sheet open onClose={onClose} title="Targets & tolerances" subtitle="Set for everyone, or for one retailer (overrides)."
      footer={<Button kind="primary" className="w-full" busy={busy === 's'} onClick={() => void run('s', () => api.setTerms({ customer: cust || undefined, terms: t }), 'Saved').then((r) => r && onSaved(r.terms))}>Save {cust ? 'for this retailer' : 'for everyone'}</Button>}>
      <div className="space-y-3">
        <Field label="Retailer (empty = everyone)"><ValuePicker field="soldTo" label="Retailer" value={customer} onChange={setCustomer} multi={false} placeholder="Everyone" /></Field>
        {F.map(([k, label, hint]) => (
          <Field key={k} label={label} hint={hint}><input type="number" step="0.1" className={inputCls} value={t[k]} onChange={(e) => setT({ ...t, [k]: Number(e.target.value) })} /></Field>
        ))}
        {Object.keys(sc.terms.customers).length > 0 && <p className="text-xs text-muted">Own terms set for: {Object.keys(sc.terms.customers).join(', ')}</p>}
      </div>
    </Sheet>
  );
}
