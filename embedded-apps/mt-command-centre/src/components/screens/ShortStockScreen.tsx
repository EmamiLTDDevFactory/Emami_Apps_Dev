'use client';
/**
 * Short stock (backorder processing, like S/4HANA aATP BOP): segments say WHICH orders, a variant says in WHICH ORDER
 * and HOW (strategy), a plan is a simulation the maker submits and a second person approves before it goes to SAP.
 */
import { useEffect, useMemo, useState } from 'react';
import { Named, named, useNames } from '../../lib/names';
import { ArrowDown, ArrowUp, CheckCircle2, ChevronRight, Layers, Play, Plus, Send, Trash2, XCircle } from 'lucide-react';
import { api, newKey } from '@/lib/api';
import { ago, inr, plural, qty, time } from '@/lib/format';
import { getHubEmail } from '@/lib/hub';
import type { BopMeta, Me, Run, RunLine, Segment, SegmentInput, SegmentPreview, Variant, VariantInput } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, Sheet, Tabs, ValuePicker, cx, inputCls, useAction, useLoad, useNav } from '../ui';
import { ConditionGroups, describe, type FieldMeta } from '../Conditions';
import { OTHER, SERIES, SplitBar } from '../charts';
import BopFlow from '../BopFlow';

export const STRATEGY: Record<string, { label: string; text: string; tone: 'good' | 'info' | 'warn' | 'bad' | 'muted' }> = {
  // SAP BOP confirmation strategy name first (as in S/4HANA Configure BOP Variant), then what it means
  WIN: { label: 'Win', text: 'must get it all - confirmed in full first', tone: 'good' },
  GAIN: { label: 'Gain', text: 'keeps what it has, gets more if stock allows', tone: 'info' },
  REDISTRIBUTE: { label: 'Redistribute', text: 'shares fairly - may give some back, may gain', tone: 'muted' },
  FILL: { label: 'Fill', text: 'keeps what it has at most - may give back, never gains', tone: 'warn' },
  LOSE: { label: 'Lose', text: 'gives all its stock back to others', tone: 'bad' },
};
const RUN_STATUS: Record<string, { label: string; tone: 'good' | 'info' | 'warn' | 'bad' | 'muted' }> = {
  SIMULATED: { label: 'Draft plan', tone: 'muted' }, PENDING_APPROVAL: { label: 'Waiting for approval', tone: 'warn' }, APPROVED: { label: 'Approved - send to SAP', tone: 'info' },
  EXECUTING: { label: 'Sending to SAP', tone: 'info' }, RECONCILED: { label: 'Done in SAP', tone: 'good' }, PARTIAL: { label: 'Partly done', tone: 'warn' },
  FAILED: { label: 'Failed', tone: 'bad' }, STALE: { label: 'Out of date', tone: 'bad' }, REJECTED: { label: 'Rejected', tone: 'bad' }, CANCELLED: { label: 'Cancelled', tone: 'muted' },
};

export default function ShortStockScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const tab = (['plans', 'segments', 'variants', 'how'].includes(route.query.tab) ? route.query.tab : 'plans') as 'plans' | 'segments' | 'variants' | 'how';
  const meta = useLoad(() => api.bopMeta(), []);
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ key: 'plans', label: 'BOP runs' }, { key: 'segments', label: 'BOP segments' }, { key: 'variants', label: 'BOP variants (Win / Gain / Redistribute / Fill / Lose)' }, { key: 'how', label: 'How stock is shared' }]}
        value={tab} onChange={(k) => go('/bop', { tab: k })} />
      {meta.error && <ErrorBox text={meta.error} retry={meta.reload} />}
      {meta.data && tab === 'plans' && <Plans me={me} />}
      {meta.data && tab === 'segments' && <Segments meta={meta.data} me={me} />}
      {meta.data && tab === 'variants' && <Variants me={me} />}
      {tab === 'how' && <BopFlow />}
    </div>
  );
}

// ---------------------------------------------------------------- plans

function Plans({ me }: { me: Me }) {
  const { route } = useNav();
  const variants = useLoad(() => api.variants(), []);
  const runs = useLoad(() => api.runs(), []);
  const [variantId, setVariantId] = useState('');
  const [plants, setPlants] = useState<string[]>(route.query.plant ? [route.query.plant] : []);
  const [materials, setMaterials] = useState<string[]>(route.query.material ? [route.query.material] : []);
  const [open, setOpen] = useState<string>('');
  const { busy, run } = useAction();
  const canRun = me.roles.includes('operator') || me.roles.includes('admin');
  useEffect(() => { if (!variantId && variants.data?.length) setVariantId(variants.data[0].id); }, [variants.data, variantId]);

  const simulate = () => run('sim', () => api.simulate({ variantId, plants, materials }, newKey()), (r) => `Plan ${r.id} ready: ${plural(r.totals.changed, 'line')} would change.`)
    .then((r) => { if (r) { setOpen(r.id); void runs.reload(); } });

  return (
    <div className="space-y-4">
      {canRun && (
        <Card className="space-y-3">
          <p className="font-bold">Make a new plan</p>
          {variants.data && !variants.data.length ? (
            <p className="text-sm text-muted">First set up a BOP variant in the &quot;BOP variants&quot; tab.</p>
          ) : (
            <>
              <Field label="Priority rule">
                <select className={inputCls} value={variantId} onChange={(e) => setVariantId(e.target.value)}>
                  {(variants.data || []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Plants" hint="Empty = all your plants"><ValuePicker field="plant" label="Plants" value={plants} onChange={setPlants} placeholder="All plants" /></Field>
                <Field label="Products" hint="Empty = every product that is short"><ValuePicker field="material" label="Products" value={materials} onChange={setMaterials} placeholder="All products" /></Field>
              </div>
              <Button kind="primary" icon={<Play size={16} />} busy={busy === 'sim'} disabled={!variantId} onClick={() => void simulate()} className="w-full sm:w-auto">
                Show me the plan
              </Button>
              <p className="text-xs text-muted">Nothing changes in SAP yet - you will see who gains and who gives back first.</p>
            </>
          )}
        </Card>
      )}
      {runs.error && <ErrorBox text={runs.error} retry={runs.reload} />}
      {runs.loading && !runs.data && <ListSkeleton />}
      {runs.data && !runs.data.length && <Empty icon={<Layers />} title="No plans yet" text="Make your first plan above - it takes a few seconds." />}
      <div className="space-y-2">
        {(runs.data || []).map((r) => {
          const st = RUN_STATUS[r.status] || { label: r.status, tone: 'muted' as const };
          return (
            <Card key={r.id} onClick={() => setOpen(r.id)} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{r.variantName}</p><Badge tone={st.tone}>{st.label}</Badge>{r.totals.approval === 'ELEVATED' && <Badge tone="bad">Senior approval</Badge>}</div>
                <p className="text-xs text-muted">{r.id} · {plural(r.totals.changed, 'change')} · +{qty(r.totals.gained)} / -{qty(r.totals.lost)} cases · {ago(r.createdAt)} by {r.createdBy.split('@')[0]}</p>
              </div>
              <ChevronRight size={18} className="text-faint" />
            </Card>
          );
        })}
      </div>
      {open && <RunSheet id={open} me={me} onClose={() => setOpen('')} onChanged={() => void runs.reload()} />}
    </div>
  );
}

function RunSheet({ id, me, onClose, onChanged }: { id: string; me: Me; onClose: () => void; onChanged: () => void }) {
  const plants = useNames('plant');
  const { data: run, error, reload, setData } = useLoad(() => api.run(id), [id]);
  const [note, setNote] = useState('');
  const [ack, setAck] = useState(false);
  const [onlyChanged, setOnlyChanged] = useState(true);
  const [group, setGroup] = useState('');
  const [outcomeF, setOutcomeF] = useState<Outcome | ''>('');
  const [stratF, setStratF] = useState('');
  const { busy, run: act } = useAction();
  const email = getHubEmail().toLowerCase();

  useEffect(() => {
    if (run?.status !== 'EXECUTING') return;
    const t = setInterval(() => void reload(), 1500);
    return () => clearInterval(t);
  }, [run?.status, reload]);

  const doIt = (name: 'submit' | 'decide' | 'execute' | 'cancel', body: Record<string, unknown>, ok: string) =>
    act(name, () => api.runAction(id, name, { version: run?.version, ...body }), ok).then((r) => { if (r) { setNote(''); onChanged(); void reload(); setData((d) => (d ? { ...d, ...r, lines: d.lines, groups: d.groups } : d)); } });

  const lines = useMemo(() => (run?.lines || []).filter((l) => (!onlyChanged || outcomeF || l.delta !== 0) && (!group || `${l.plant}|${l.material}` === group)
    && (!outcomeF || outcomeOf(l) === outcomeF) && (!stratF || (l.strategy || '-') === stratF)), [run, onlyChanged, group, outcomeF, stratF]);
  const mine = run?.createdBy?.toLowerCase() === email;
  const isOp = me.roles.includes('operator') || me.roles.includes('admin');
  const isAp = me.roles.includes('approver') || me.roles.includes('admin');
  const st = run ? RUN_STATUS[run.status] || { label: run.status, tone: 'muted' as const } : null;

  const footer = run && (
    <div className="space-y-2">
      {run.status === 'SIMULATED' && mine && isOp && (
        <>
          <input className={inputCls} placeholder="Why this plan? (e.g. Diwali key-account priority)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2">
            <Button kind="secondary" onClick={() => void doIt('cancel', {}, 'Plan cancelled')} busy={busy === 'cancel'}>Discard</Button>
            <Button kind="primary" className="flex-1" icon={<Send size={16} />} busy={busy === 'submit'} disabled={note.trim().length < 8 || !run.totals.changed} onClick={() => void doIt('submit', { reason: note }, 'Sent for approval')}>Send for approval</Button>
          </div>
        </>
      )}
      {run.status === 'PENDING_APPROVAL' && isAp && !mine && (
        <>
          <input className={inputCls} placeholder="Your note (needed)" value={note} onChange={(e) => setNote(e.target.value)} />
          {run.totals.approval === 'ELEVATED' && (
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              I have seen that {plural(run.totals.elevated, 'line')} are cut above the fairness limit or by a high value.</label>
          )}
          <div className="flex gap-2">
            <Button kind="danger" icon={<XCircle size={16} />} busy={busy === 'decide'} disabled={note.trim().length < 8} onClick={() => void doIt('decide', { approve: false, note }, 'Plan rejected')}>Reject</Button>
            <Button kind="good" className="flex-1" icon={<CheckCircle2 size={16} />} busy={busy === 'decide'} disabled={note.trim().length < 8 || (run.totals.approval === 'ELEVATED' && !ack)}
              onClick={() => void doIt('decide', { approve: true, note, elevatedAck: ack }, 'Approved')}>Approve</Button>
          </div>
        </>
      )}
      {run.status === 'PENDING_APPROVAL' && mine && <p className="text-center text-sm text-muted">Waiting for a second person to approve.</p>}
      {run.status === 'APPROVED' && isOp && (
        <Button kind="primary" className="w-full" icon={<Send size={16} />} busy={busy === 'execute'} onClick={() => void doIt('execute', {}, 'Sending to SAP - this takes a moment')}>
          Send to SAP{run.approvalExpiresAt ? ` (approval valid until ${time(run.approvalExpiresAt)})` : ''}
        </Button>
      )}
    </div>
  );

  return (
    <Sheet open onClose={onClose} wide title={run ? `${run.variantName}` : 'Plan'} subtitle={run ? `${run.id} · ${st?.label}` : ''} footer={footer}>
      {error && <ErrorBox text={error} />}
      {!run && !error && <ListSkeleton />}
      {run && (
        <div className="space-y-4">
          {run.staleReason && <ErrorBox text={run.staleReason} />}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Card className="p-3"><p className="text-xs text-muted">Lines changing</p><p className="num text-xl font-bold">{run.totals.changed}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted">Cases gained</p><p className="num text-xl font-bold text-good">+{qty(run.totals.gained)}</p><p className="text-2xs text-faint">{inr(run.totals.benefit)}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted">Cases given back</p><p className="num text-xl font-bold text-bad">-{qty(run.totals.lost)}</p><p className="text-2xs text-faint">{inr(run.totals.harm)}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted">Products</p><p className="num text-xl font-bold">{run.totals.groups}</p>{run.totals.infeasible > 0 && <p className="text-2xs text-bad">{run.totals.infeasible} not enough stock to protect</p>}</Card>
          </div>
          <Monitor run={run} group={group} outcome={outcomeF} strategy={stratF} onOutcome={setOutcomeF} onStrategy={setStratF} />
          {run.outcome && <p className="rounded-xl bg-sunken px-3 py-2 text-sm">SAP: {run.outcome.applied} applied, {run.outcome.failed} failed.</p>}
          <div>
            <p className="mb-2 text-sm font-bold">By product</p>
            <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <button type="button" onClick={() => setGroup('')} className={cx('shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold', !group ? 'bg-plum text-white' : 'border border-line bg-panel')}>All</button>
              {(run.groups || []).filter((g) => g.changed || g.status !== 'OK').map((g) => (
                <button key={g.key} type="button" onClick={() => setGroup(g.key)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold', group === g.key ? 'bg-plum text-white' : 'border border-line bg-panel')}>
                  {named(g.materialText, g.material)} · {named(plants[g.plant], g.plant)} <span className={g.fillAfter >= g.fillBefore ? 'text-good' : 'text-bad'}>{g.fillBefore}%→{g.fillAfter}%</span>
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} className="h-4 w-4" /> Only lines that change</label>
          <div className="space-y-2">
            {lines.slice(0, 300).map((l) => (
              <div key={l.key} className="rounded-xl border border-line bg-panel p-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold"><Named name={l.soldToName} code={l.soldTo} /></p>
                    <p className="truncate text-xs text-muted">{l.materialText} · order {l.salesOrder}/{l.item.replace(/^0+/, '')}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-sm font-bold">{qty(l.baseline)} → {qty(l.proposed)}</p>
                    <p className={cx('num text-xs font-semibold', l.delta > 0 ? 'text-good' : l.delta < 0 ? 'text-bad' : 'text-muted')}>{l.delta > 0 ? `+${qty(l.delta)}` : l.delta < 0 ? qty(l.delta) : 'no change'} of {qty(l.demand)}</p>
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {l.strategy && <Badge tone={STRATEGY[l.strategy]?.tone}>{STRATEGY[l.strategy]?.label}</Badge>}
                  {l.flags.includes('ABOVE_FAIRNESS_CAP') && <Badge tone="bad">Above fairness limit</Badge>}
                  {l.flags.includes('HIGH_VALUE_IMPACT') && <Badge tone="bad">High value cut</Badge>}
                  {l.protection && <Badge tone="info">Supply protection</Badge>}
                  {l.outcome && <Badge tone={l.outcome === 'APPLIED' ? 'good' : 'bad'}>{l.outcome === 'APPLIED' ? 'Done in SAP' : l.sapMessage || l.outcome}</Badge>}
                </div>
                <p className="mt-1 text-xs text-muted">{l.explanation}</p>
              </div>
            ))}
            {!lines.length && <p className="py-6 text-center text-sm text-muted">Nothing changes here.</p>}
          </div>
          <div>
            <p className="mb-1 text-sm font-bold">History</p>
            {run.history.map((h, i) => <p key={i} className="text-xs text-muted">{time(h.at)} · {h.by.split('@')[0]} · {h.what}</p>)}
          </div>
        </div>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- run monitor (S/4HANA "Monitor BOP Run")

type Outcome = 'IMPROVED' | 'WORSENED' | 'UNCHANGED' | 'NOT_PROCESSED' | 'FAILED';
const OUTCOME: Record<Outcome, { label: string; hint: string; tone: 'good' | 'bad' | 'muted' | 'warn' }> = {
  IMPROVED: { label: 'Improved', hint: 'confirmed more than before', tone: 'good' },
  WORSENED: { label: 'Worsened', hint: 'gives some stock back', tone: 'bad' },
  UNCHANGED: { label: 'Unchanged', hint: 'same confirmation', tone: 'muted' },
  NOT_PROCESSED: { label: 'Not processed', hint: 'frozen, or in no priority group', tone: 'warn' },
  FAILED: { label: 'Failed in SAP', hint: 'SAP refused the change', tone: 'bad' },
};
function outcomeOf(l: RunLine): Outcome {
  if (l.outcome && l.outcome !== 'APPLIED') return 'FAILED';
  if (l.status !== 'ELIGIBLE') return 'NOT_PROCESSED';
  return l.delta > 0 ? 'IMPROVED' : l.delta < 0 ? 'WORSENED' : 'UNCHANGED';
}
const STRAT_ORDER = ['WIN', 'GAIN', 'REDISTRIBUTE', 'FILL', 'LOSE'];

/** How the stock was allocated: outcome counts, results per strategy, and where each product's stock went. */
function Monitor({ run, group, outcome, strategy, onOutcome, onStrategy }: { run: Run; group: string; outcome: Outcome | ''; strategy: string;
  onOutcome: (o: Outcome | '') => void; onStrategy: (s: string) => void }) {
  const all = useMemo(() => (run.lines || []).filter((l) => !group || `${l.plant}|${l.material}` === group), [run, group]);
  const counts = useMemo(() => { const c = {} as Record<Outcome, number>; for (const l of all) c[outcomeOf(l)] = (c[outcomeOf(l)] || 0) + 1; return c; }, [all]);
  const byStrat = useMemo(() => [...STRAT_ORDER, '-'].map((s) => {
    const ls = all.filter((l) => (s === '-' ? l.status !== 'ELIGIBLE' : l.status === 'ELIGIBLE' && l.strategy === s));
    return { s, lines: ls.length, full: ls.filter((l) => l.proposed >= l.demand).length, part: ls.filter((l) => l.proposed > 0 && l.proposed < l.demand).length,
      none: ls.filter((l) => l.proposed <= 0).length, before: ls.reduce((a, l) => a + l.baseline, 0), after: ls.reduce((a, l) => a + l.proposed, 0), demand: ls.reduce((a, l) => a + l.demand, 0) };
  }).filter((r) => r.lines), [all]);
  const groups = (run.groups || []).filter((g) => !group || g.key === group);
  const pool = groups.reduce((a, g) => a + (g.pool ?? g.baseline + g.freeAtp), 0);
  const used = byStrat.reduce((a, r) => a + r.after, 0);
  const colorOf = (st: string) => (st === '-' ? OTHER : SERIES[STRAT_ORDER.indexOf(st)]);
  const parts = byStrat.map((r) => ({ label: r.s === '-' ? 'Not processed (kept as is)' : STRATEGY[r.s]?.label || r.s, value: r.after, color: colorOf(r.s) }));
  const open = all.reduce((a, l) => a + l.demand, 0);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {(Object.keys(OUTCOME) as Outcome[]).map((k) => (
          <button key={k} type="button" onClick={() => onOutcome(outcome === k ? '' : k)} aria-pressed={outcome === k}
            className={cx('rounded-xl border p-2 text-left', outcome === k ? 'border-accent bg-accent/5' : 'border-line bg-panel')}>
            <p className="text-2xs text-muted">{OUTCOME[k].label}</p>
            <p className={cx('num text-lg font-bold', counts[k] && OUTCOME[k].tone === 'good' ? 'text-good' : counts[k] && OUTCOME[k].tone === 'bad' ? 'text-bad' : '')}>{counts[k] || 0}</p>
            <p className="text-2xs text-faint">{OUTCOME[k].hint}</p>
          </button>
        ))}
      </div>
      <div>
        <p className="mb-1 text-sm font-bold">Where the stock went{group ? '' : ' (all products in this run)'}</p>
        <p className="mb-2 text-xs text-muted">After the plan {qty(used)} of {qty(open)} open cases are confirmed, split by priority below. {qty(Math.max(0, pool - used))} cases stay free in stock{group ? '' : ' across these products'}.</p>
        <SplitBar parts={parts} fmt={(v) => `${qty(v)} cases`} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <caption className="sr-only">Result per strategy</caption>
          <thead><tr className="text-left text-2xs uppercase text-muted"><th className="py-1 font-semibold">Strategy</th><th className="text-right font-semibold">Lines</th>
            <th className="text-right font-semibold">In full</th><th className="text-right font-semibold">Part</th><th className="text-right font-semibold">None</th><th className="text-right font-semibold">Cases before → after</th></tr></thead>
          <tbody>{byStrat.map((r) => (
            <tr key={r.s} onClick={() => onStrategy(strategy === r.s ? '' : r.s)} className={cx('cursor-pointer border-t border-line', strategy === r.s && 'bg-accent/5')}>
              <td className="py-1.5"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: colorOf(r.s) }} />{r.s === '-' ? <span className="text-muted">Not processed</span> : STRATEGY[r.s]?.label}</span></td>
              <td className="num text-right">{r.lines}</td><td className="num text-right">{r.full}</td><td className="num text-right">{r.part}</td><td className="num text-right">{r.none}</td>
              <td className="num text-right">{qty(r.before)} → <b>{qty(r.after)}</b> <span className="text-2xs text-faint">of {qty(r.demand)}</span></td>
            </tr>))}</tbody>
        </table>
        <p className="mt-1 text-2xs text-faint">Tap a box or a row to list only those lines below.{(outcome || strategy) ? ' ' : ''}{(outcome || strategy) && <button type="button" className="font-semibold text-accent" onClick={() => { onOutcome(''); onStrategy(''); }}>Clear</button>}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- segments

function Segments({ meta, me }: { meta: BopMeta; me: Me }) {
  const { data, error, loading, reload } = useLoad(() => api.segmentsWithTexts(), []);
  const [edit, setEdit] = useState<Segment | SegmentInput | null>(null);
  const can = me.roles.includes('operator') || me.roles.includes('admin');
  const fields = meta.fields as Record<string, FieldMeta>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">A segment is a group of order lines, e.g. &quot;Key accounts with a promotion&quot;. Values come live from SAP.</p>
      {can && <Button kind="primary" icon={<Plus size={16} />} onClick={() => setEdit({ name: '', groups: [], sort: [{ field: 'requestedDate', dir: 'asc' }] })}>New segment</Button>}
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {(data?.segments || []).map((s) => (
        <Card key={s.id} onClick={can ? () => setEdit(s) : undefined}>
          <p className="font-semibold">{s.name}</p>
          {s.description && <p className="text-sm text-muted">{s.description}</p>}
          <p className="mt-1 text-xs text-faint">{s.groups.map((g) => g.map((c) => describe(c, fields, data?.texts)).join(' and ')).join(' OR ')}</p>
        </Card>
      ))}
      {edit && <SegmentEdit seg={edit} meta={meta} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); void reload(); }} />}
    </div>
  );
}

function SegmentEdit({ seg, meta, onClose, onSaved }: { seg: Segment | SegmentInput; meta: BopMeta; onClose: () => void; onSaved: () => void }) {
  const [s, setS] = useState<SegmentInput>({ name: seg.name, description: seg.description || '', groups: seg.groups, sort: seg.sort });
  const [pv, setPv] = useState<SegmentPreview | null>(null);
  const { busy, run } = useAction();
  const id = 'id' in seg ? seg.id : undefined;
  const fields = meta.fields as Record<string, FieldMeta>;
  const groups = s.groups.length ? s.groups : [];
  const save = () => run('save', () => api.saveSegment({ ...s, groups, ...(id ? { version: (seg as Segment).version } : {}) } as SegmentInput, id), 'Segment saved').then((r) => { if (r) onSaved(); });
  return (
    <Sheet open onClose={onClose} wide title={id ? 'Change segment' : 'New segment'}
      footer={<div className="flex gap-2">
        {id && <Button kind="ghost" icon={<Trash2 size={16} />} busy={busy === 'del'} onClick={() => void run('del', () => api.deleteSegment(id), 'Segment deleted').then((r) => { if (r) onSaved(); })}>Delete</Button>}
        <Button kind="secondary" busy={busy === 'pv'} disabled={!groups.length} onClick={() => void run('pv', () => api.previewSegment({ groups }).then(setPv))}>How many orders?</Button>
        <Button kind="primary" className="flex-1" busy={busy === 'save'} onClick={() => void save()}>Save</Button>
      </div>}>
      <div className="space-y-4">
        <Field label="Name"><input className={inputCls} value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} placeholder="e.g. Key accounts - promotion orders" /></Field>
        <Field label="Note (optional)"><input className={inputCls} value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} /></Field>
        <div>
          <p className="mb-2 text-sm font-bold">Which order lines belong here?</p>
          <ConditionGroups groups={groups} fields={fields} ops={meta.ops} onChange={(g) => { setS({ ...s, groups: g }); setPv(null); }} emptyText="Add at least one condition - e.g. Customer group is one of Key accounts." />
        </div>
        {pv && <p className="rounded-xl bg-good/10 px-3 py-2 text-sm text-good">{plural(pv.count, 'open line')} · {plural(pv.orders, 'order')} · {plural(pv.customers, 'customer')} · {inr(pv.value)}</p>}
        <div>
          <p className="mb-2 text-sm font-bold">Inside this segment, who goes first?</p>
          {s.sort.map((x, i) => (
            <div key={i} className="mb-2 flex gap-2">
              <select className={inputCls} value={x.field} onChange={(e) => setS({ ...s, sort: s.sort.map((y, j) => (j === i ? { ...y, field: e.target.value } : y)) })}>
                {Object.entries(meta.sortable).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select className={inputCls} value={x.dir} onChange={(e) => setS({ ...s, sort: s.sort.map((y, j) => (j === i ? { ...y, dir: e.target.value as 'asc' | 'desc' } : y)) })}>
                <option value="asc">Earliest / lowest first</option><option value="desc">Latest / highest first</option>
              </select>
              <Button kind="ghost" aria-label="Remove" icon={<Trash2 size={16} />} onClick={() => setS({ ...s, sort: s.sort.filter((_, j) => j !== i) })} />
            </div>
          ))}
          {s.sort.length < 5 && <Button kind="ghost" icon={<Plus size={16} />} onClick={() => setS({ ...s, sort: [...s.sort, { field: 'score', dir: 'desc' }] })}>Add a tie-breaker</Button>}
        </div>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- variants

function Variants({ me }: { me: Me }) {
  const { data, error, loading, reload } = useLoad(() => Promise.all([api.variants(), api.segments()]), []);
  const [edit, setEdit] = useState<Variant | VariantInput | null>(null);
  const can = me.roles.includes('operator') || me.roles.includes('admin');
  const segName = (id: string) => data?.[1].find((s) => s.id === id)?.name || id;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">A BOP variant (as in S/4HANA) puts segments in order and gives each a strategy: <b>Win</b> (gets everything), <b>Gain</b> (keeps and may gain), <b>Redistribute</b> (shares), <b>Fill</b> (keeps at most) or <b>Lose</b> (gives back).</p>
      {can && <Button kind="primary" icon={<Plus size={16} />} onClick={() => setEdit({ name: '', steps: [], settings: { maxReductionPct: 100, fairnessCapPct: 20, highValueImpact: 200000, protectAppointmentHours: 24, freezeExpiredPo: true } })}>New BOP variant</Button>}
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {(data?.[0] || []).map((v) => (
        <Card key={v.id} onClick={can ? () => setEdit(v) : undefined}>
          <p className="font-semibold">{v.name}</p>
          <ol className="mt-2 space-y-1">
            {v.steps.map((s, i) => <li key={s.segmentId} className="flex items-center gap-2 text-sm"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-sunken text-2xs font-bold">{i + 1}</span>{segName(s.segmentId)}<Badge tone={STRATEGY[s.strategy]?.tone} className="ml-auto">{STRATEGY[s.strategy]?.label}</Badge></li>)}
          </ol>
        </Card>
      ))}
      {edit && data && <VariantEdit v={edit} segments={data[1]} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); void reload(); }} />}
    </div>
  );
}

function VariantEdit({ v, segments, onClose, onSaved }: { v: Variant | VariantInput; segments: Segment[]; onClose: () => void; onSaved: () => void }) {
  const [x, setX] = useState<VariantInput>({ name: v.name, description: v.description || '', steps: v.steps, settings: v.settings });
  const { busy, run } = useAction();
  const id = 'id' in v ? v.id : undefined;
  const unused = segments.filter((s) => !x.steps.some((t) => t.segmentId === s.id));
  const move = (i: number, d: number) => { const s = [...x.steps]; const [it] = s.splice(i, 1); s.splice(i + d, 0, it); setX({ ...x, steps: s }); };
  const set = (k: keyof VariantInput['settings'], val: number | boolean) => setX({ ...x, settings: { ...x.settings, [k]: val } });
  return (
    <Sheet open onClose={onClose} wide title={id ? 'Change BOP variant' : 'New BOP variant'}
      footer={<div className="flex gap-2">
        {id && <Button kind="ghost" icon={<Trash2 size={16} />} onClick={() => void run('del', () => api.deleteVariant(id), 'Deleted').then((r) => { if (r) onSaved(); })}>Delete</Button>}
        <Button kind="primary" className="flex-1" busy={busy === 'save'} onClick={() => void run('save', () => api.saveVariant({ ...x, ...(id ? { version: (v as Variant).version } : {}) } as VariantInput, id), 'Priority rule saved').then((r) => { if (r) onSaved(); })}>Save</Button>
      </div>}>
      <div className="space-y-4">
        <Field label="Name"><input className={inputCls} value={x.name} onChange={(e) => setX({ ...x, name: e.target.value })} placeholder="e.g. MT daily plan" /></Field>
        <div>
          <p className="mb-2 text-sm font-bold">Order of segments (top goes first)</p>
          <div className="space-y-2">
            {x.steps.map((s, i) => (
              <div key={s.segmentId} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel p-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-plum text-xs font-bold text-white">{i + 1}</span>
                <span className="min-w-[8rem] flex-1 text-sm font-semibold">{segments.find((g) => g.id === s.segmentId)?.name || s.segmentId}</span>
                <select aria-label="What may this segment do" className={cx(inputCls, 'w-auto')} value={s.strategy} onChange={(e) => setX({ ...x, steps: x.steps.map((t, j) => (j === i ? { ...t, strategy: e.target.value } : t)) })}>
                  {Object.entries(STRATEGY).map(([k, d]) => <option key={k} value={k}>{d.label} - {d.text}</option>)}
                </select>
                <Button kind="ghost" aria-label="Move up" disabled={!i} icon={<ArrowUp size={16} />} onClick={() => move(i, -1)} />
                <Button kind="ghost" aria-label="Move down" disabled={i === x.steps.length - 1} icon={<ArrowDown size={16} />} onClick={() => move(i, 1)} />
                <Button kind="ghost" aria-label="Remove" icon={<Trash2 size={16} />} onClick={() => setX({ ...x, steps: x.steps.filter((_, j) => j !== i) })} />
              </div>
            ))}
          </div>
          {unused.length > 0 && (
            <select className={cx(inputCls, 'mt-2')} value="" onChange={(e) => e.target.value && setX({ ...x, steps: [...x.steps, { segmentId: e.target.value, strategy: 'REDISTRIBUTE' }] })}>
              <option value="">+ Add a segment</option>
              {unused.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Fairness limit (%)" hint="Cutting one order by more than this needs senior approval"><input type="number" className={inputCls} value={x.settings.fairnessCapPct} onChange={(e) => set('fairnessCapPct', Number(e.target.value))} /></Field>
          <Field label="Most an order can give back (%)" hint="For 'Share fairly' and 'Keep what it has'"><input type="number" className={inputCls} value={x.settings.maxReductionPct} onChange={(e) => set('maxReductionPct', Number(e.target.value))} /></Field>
          <Field label="High value cut (₹)" hint="A cut worth more than this needs senior approval"><input type="number" className={inputCls} value={x.settings.highValueImpact} onChange={(e) => set('highValueImpact', Number(e.target.value))} /></Field>
          <Field label="Protect DC appointments within (hours)"><input type="number" className={inputCls} value={x.settings.protectAppointmentHours} onChange={(e) => set('protectAppointmentHours', Number(e.target.value))} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={x.settings.freezeExpiredPo} onChange={(e) => set('freezeExpiredPo', e.target.checked)} /> Leave orders with an expired customer PO untouched</label>
      </div>
    </Sheet>
  );
}
