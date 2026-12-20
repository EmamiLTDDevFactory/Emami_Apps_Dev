'use client';
/** How each retailer (and each of its DCs) sees us: fill rate, on time, in full, OTIF, ASN timeliness, GRN shortage, penalties. */
import { useState } from 'react';
import { Named, named, useNames } from '../../lib/names';
import { Gauge, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import { inr } from '@/lib/format';
import type { Me, RetailerTerms, Scorecard, ScoreRow } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, Sheet, Tabs, ValuePicker, cx, inputCls, useAction, useLoad, useNav } from '../ui';

const tone = (v: number | null, target: number) => (v === null ? 'text-faint' : v >= target ? 'text-good' : v >= target - 10 ? 'text-warn' : 'text-bad');
const fmt = (v: number | null) => (v === null ? '-' : `${v}%`);

export default function ScorecardScreen({ me }: { me: Me }) {
  const [days, setDays] = useState('30');
  const { data, error, loading, reload, setData } = useLoad(() => api.scorecard(Number(days)), [days]);
  const [open, setOpen] = useState<ScoreRow | null>(null);
  const [terms, setTerms] = useState(false);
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
            <Card key={l as string} className="p-3">
              <p className="text-xs text-muted">{l}</p>
              <p className={cx('num text-2xl font-extrabold', tone(v as number | null, (data?.terms.default.otifTarget || 90)))}>{fmt(v as number | null)}</p>
              <p className="text-2xs text-faint">{h}</p>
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
              <div key={l as string} className="rounded-lg bg-sunken p-1.5">
                <p className={cx('num text-base font-bold', tone(v as number | null, t as number))}>{fmt(v as number | null)}</p>
                <p className="text-2xs text-muted">{l}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{r.orders} orders due{r.missReasons[0] ? ` · main miss: ${r.missReasons[0].reason.toLowerCase()} (${r.missReasons[0].count})` : ''}</p>
        </Card>
      ))}
      {open && <RetailerSheet r={open} onClose={() => setOpen(null)} />}
      {terms && data && <TermsSheet sc={data} onClose={() => setTerms(false)} onSaved={(t) => { setData({ ...data, terms: t }); void reload(); }} />}
    </div>
  );
}

function RetailerSheet({ r, onClose }: { r: ScoreRow; onClose: () => void }) {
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
          <div className="rounded-xl bg-sunken p-3"><p className="text-xs text-muted">ASN sent before the DC slot</p><p className="num text-lg font-bold">{fmt(r.asnOnTimePct)}</p></div>
          <div className="rounded-xl bg-sunken p-3"><p className="text-xs text-muted">Short at GRN</p><p className="num text-lg font-bold">{fmt(r.grnShortPct)}</p></div>
        </div>
        <div>
          <p className="mb-2 text-sm font-bold">By DC</p>
          {r.dcs.map((d) => (
            <div key={d.shipTo} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 truncate"><Named name={d.shipToName} code={d.shipTo} /><span className="block text-2xs text-faint">{d.orders} orders{d.missReasons[0] ? ` · ${d.missReasons[0].reason.toLowerCase()}` : ''}</span></span>
              <span className={cx('num w-14 text-right font-semibold', tone(d.fillRate, r.targets.fillRate))}>{fmt(d.fillRate)}</span>
              <span className={cx('num w-14 text-right font-semibold', tone(d.lineFillRate, r.targets.lineFill))}>{fmt(d.lineFillRate)}</span>
              <span className={cx('num w-14 text-right font-semibold', tone(d.otifPct, r.targets.otif))}>{fmt(d.otifPct)}</span>
            </div>
          ))}
          <p className="mt-1 text-right text-2xs text-faint">case fill · line fill · OTIF</p>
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
