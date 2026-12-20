'use client';
import { useMemo, useState } from 'react';
import { Named, named, useNames } from '../../lib/names';
import { Boxes, CalendarClock, CheckCircle2, FlaskConical, PackageCheck, Plus, ShieldCheck, Trash2, Truck } from 'lucide-react';
import { api, newKey } from '@/lib/api';
import { day, inr, plural, qty, time } from '@/lib/format';
import type { Asn, Condition, Delivery, Me, ReadyGroup, StockPreview, StockRule, StockRuleInput, StockRuleMeta, DocResult } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, Sheet, Tabs, cx, inputCls, useAction, useLoad, useNav } from '../ui';
import { ConditionGroups, ConditionList, describe, type FieldMeta } from '../Conditions';
import BatchSheet, { ResultList } from '../BatchSheet';

type Tab = 'ready' | 'gi' | 'asn' | 'rules';

export default function DispatchScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const tab = (['ready', 'gi', 'asn', 'rules'].includes(route.query.tab) ? route.query.tab : 'ready') as Tab;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Dispatch</h1>
        <p className="text-sm text-muted">Create deliveries in bulk, post goods issue, send the ASN for the DC appointment.</p>
      </div>
      <Tabs tabs={[{ key: 'ready', label: 'Ready to ship' }, { key: 'gi', label: 'Goods issue' }, { key: 'asn', label: 'ASN & appointments' }, { key: 'rules', label: 'Stock pick rules' }]}
        value={tab} onChange={(k) => go('/dispatch', { tab: k })} />
      {tab === 'ready' && <Ready me={me} />}
      {tab === 'gi' && <GoodsIssue me={me} />}
      {tab === 'asn' && <Asns me={me} />}
      {tab === 'rules' && <StockRules me={me} />}
    </div>
  );
}

const canOp = (me: Me) => me.roles.includes('operator') || me.roles.includes('admin');

// ---------------------------------------------------------------- ready to ship

function Ready({ me }: { me: Me }) {
  const plants = useNames('plant');
  const { route } = useNav();
  const { data, error, loading, reload } = useLoad(() => api.ready(), []);
  const [sel, setSel] = useState<string[]>([]);
  const [check, setCheck] = useState<DocResult[] | null>(null);
  const [batch, setBatch] = useState('');
  const { busy, run } = useAction();
  const groups = useMemo(() => (data || []).filter((g) => route.query.filter !== 'appointment' || g.lines.some((l) => l.appointmentAt)), [data, route.query.filter]);
  const docs = (ids: string[]) => groups.filter((g) => ids.includes(g.key)).map((g) => ({ ref: g.key, lines: g.lines.map((l) => ({ salesOrder: l.salesOrder, item: l.item, qty: l.qty, plant: l.plant })) }));
  const name = (ref: string) => { const g = groups.find((x) => x.key === ref); return g ? `${named(g.shipToName, g.shipTo)} · plant ${named(plants[g.plant], g.plant)}` : ref; };
  const all = sel.length === groups.length && groups.length > 0;

  return (
    <div className="space-y-3">
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !groups.length && <Empty icon={<Truck />} title="Nothing ready to ship" text="Orders appear here as soon as SAP confirms stock for them." />}
      {groups.length > 0 && canOp(me) && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">{plural(groups.length, 'delivery', 'deliveries')} possible · one per DC and plant</span>
          <button type="button" className="ml-auto font-semibold text-accent" onClick={() => setSel(all ? [] : groups.map((g) => g.key))}>{all ? 'Clear' : 'Select all'}</button>
        </div>
      )}
      {groups.map((g) => <ReadyCard key={g.key} g={g} selected={sel.includes(g.key)} onSelect={canOp(me) ? () => setSel((s) => (s.includes(g.key) ? s.filter((x) => x !== g.key) : [...s, g.key])) : undefined} />)}
      {sel.length > 0 && (
        <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-2 rounded-2xl bg-plum p-3 text-white shadow-pop md:bottom-4">
          <p className="flex-1 text-sm font-semibold">{plural(sel.length, 'delivery', 'deliveries')} · {inr(groups.filter((g) => sel.includes(g.key)).reduce((a, g) => a + g.value, 0))}</p>
          <Button kind="secondary" icon={<ShieldCheck size={16} />} busy={busy === 'chk'} onClick={() => void run('chk', () => api.batch('CREATE_DELIVERY', docs(sel), newKey(), true)).then((r) => r?.results && setCheck(r.results))}>Check batches</Button>
          <Button kind="good" busy={busy === 'go'} onClick={() => void run('go', () => api.batch('CREATE_DELIVERY', docs(sel), newKey())).then((r) => { if (r?.batch) { setBatch(r.batch.id); setSel([]); } else if (r?.results) setCheck(r.results); })}>
            Create {plural(sel.length, 'delivery', 'deliveries')}
          </Button>
        </div>
      )}
      {check && (
        <Sheet open onClose={() => setCheck(null)} title="Check before creating" subtitle="Batches chosen by your stock pick rules - nothing is saved yet."
          footer={<Button kind="primary" className="w-full" onClick={() => setCheck(null)}>OK</Button>}>
          <ResultList action="CREATE_DELIVERY" results={check} label={name} />
        </Sheet>
      )}
      {batch && <BatchSheet id={batch} label={name} onClose={() => { setBatch(''); void reload(); }} />}
    </div>
  );
}

function ReadyCard({ g, selected, onSelect }: { g: ReadyGroup; selected: boolean; onSelect?: () => void }) {
  const [more, setMore] = useState(false);
  const plants = useNames('plant');
  const appt = g.lines.find((l) => l.appointmentAt)?.appointmentAt;
  return (
    <div className={cx('rounded-2xl border bg-panel p-4 shadow-card', selected ? 'border-accent ring-2 ring-accent/20' : 'border-line')}>
      <div className="flex items-start gap-3">
        {onSelect && <input type="checkbox" aria-label={`Select ${g.shipToName}`} checked={selected} onChange={onSelect} className="mt-1 h-5 w-5" />}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold"><Named name={g.shipToName} code={g.shipTo} /></p>
          <p className="text-xs text-muted">{g.soldToName} · plant {named(plants[g.plant], g.plant)} · {plural(g.lines.length, 'line')} · due {day(g.earliest)}</p>
          {appt && <Badge tone="warn" className="mt-1"><CalendarClock size={12} /> DC slot {time(appt)}</Badge>}
        </div>
        <p className="num font-bold">{inr(g.value)}</p>
      </div>
      <button type="button" className="mt-2 text-sm font-semibold text-accent" onClick={() => setMore((m) => !m)}>{more ? 'Hide lines' : 'Show lines'}</button>
      {more && g.lines.map((l) => (
        <div key={`${l.salesOrder}/${l.item}`} className="mt-1 flex gap-2 rounded-xl bg-sunken px-3 py-2 text-sm">
          <span className="flex-1">{l.materialText}<span className="block text-2xs text-faint">Order {l.salesOrder} · PO {l.customerPo || '-'}</span></span>
          <span className="num">{qty(l.qty)} {l.uom}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- goods issue

function GoodsIssue({ me }: { me: Me }) {
  const { data, error, loading, reload } = useLoad(() => api.deliveries(), []);
  const [sel, setSel] = useState<string[]>([]);
  const [batch, setBatch] = useState('');
  const { busy, run } = useAction();
  const open = (data?.deliveries || []).filter((d) => !d.goodsIssued);
  const plants = useNames('plant');
  return (
    <div className="space-y-3">
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !open.length && <Empty icon={<PackageCheck />} title="No deliveries waiting for goods issue" text="Deliveries you create appear here until the goods leave the plant." />}
      {open.map((d) => (
        <Card key={d.delivery} className="flex items-start gap-3">
          {canOp(me) && <input type="checkbox" aria-label={`Select delivery ${d.delivery}`} className="mt-1 h-5 w-5" checked={sel.includes(d.delivery)} onChange={() => setSel((s) => (s.includes(d.delivery) ? s.filter((x) => x !== d.delivery) : [...s, d.delivery]))} />}
          <div className="min-w-0 flex-1">
            <p className="font-semibold"><Named name={d.shipToName} code={d.shipTo} /></p>
            <p className="text-xs text-muted">Delivery {d.delivery} · plant {named(plants[d.plant], d.plant)} · created {day(d.createdOn)} · {plural(d.items.length, 'item')}</p>
            <p className="mt-1 text-xs text-faint">{d.items.map((i) => `${i.materialText} ${qty(i.qty)}${i.batch ? ` (batch ${i.batch}, exp ${day(i.expiryDate)})` : ''}`).join(' · ')}</p>
          </div>
        </Card>
      ))}
      {sel.length > 0 && (
        <div className="sticky bottom-20 z-10 flex items-center gap-2 rounded-2xl bg-plum p-3 text-white shadow-pop md:bottom-4">
          <p className="flex-1 text-sm font-semibold">{plural(sel.length, 'delivery', 'deliveries')}</p>
          <Button kind="good" busy={busy === 'gi'} onClick={() => void run('gi', () => api.batch('POST_GI', sel.map((d) => ({ ref: d, delivery: d })), newKey())).then((r) => { if (r?.batch) { setBatch(r.batch.id); setSel([]); } })}>Post goods issue</Button>
        </div>
      )}
      {batch && <BatchSheet id={batch} onClose={() => { setBatch(''); void reload(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------- ASN

const ASN_TONE: Record<string, 'good' | 'info' | 'warn' | 'bad' | 'muted'> = { READY: 'muted', SENT: 'info', ACKNOWLEDGED: 'info', RECEIVED: 'good', CANCELLED: 'bad' };
const ASN_LABEL: Record<string, string> = { READY: 'Ready to send', SENT: 'Sent to retailer', ACKNOWLEDGED: 'Retailer confirmed slot', RECEIVED: 'Received at DC (GRN)', CANCELLED: 'Cancelled' };

function Asns({ me }: { me: Me }) {
  const { data, error, loading, reload } = useLoad(() => Promise.all([api.deliveries(), api.asns()]), []);
  const [make, setMake] = useState<Delivery | null>(null);
  const [grn, setGrn] = useState<Asn | null>(null);
  const { run } = useAction();
  const need = (data?.[0].deliveries || []).filter((d) => d.goodsIssued && !d.asn);
  const asns = data?.[1] || [];
  const set = (a: Asn, status: string, extra: Record<string, unknown> = {}) => run(status, () => api.setAsn(a.id, { status, version: a.version, ...extra }), (r) => r.outcome?.text || `ASN ${a.id}: ${ASN_LABEL[status]}`).then(() => reload());
  return (
    <div className="space-y-4">
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {need.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-bold">Dispatched, ASN not sent <Badge tone="warn">{need.length}</Badge></h2>
          {need.map((d) => (
            <Card key={d.delivery} className="flex items-center gap-3">
              <div className="min-w-0 flex-1"><p className="truncate font-semibold"><Named name={d.shipToName} code={d.shipTo} /></p><p className="text-xs text-muted">Delivery {d.delivery} · PO {d.customerPo || '-'} · left plant {day(d.goodsIssueDate)}</p></div>
              {canOp(me) && <Button kind="primary" onClick={() => setMake(d)}>Make ASN</Button>}
            </Card>
          ))}
        </section>
      )}
      <section className="space-y-2">
        <h2 className="font-bold">ASNs</h2>
        {data && !asns.length && <Empty icon={<Truck />} title="No ASNs yet" text="Make one for each dispatched delivery - retailers book the receiving slot against it." />}
        {asns.map((a) => (
          <Card key={a.id}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{a.shipToName}</p><Badge tone={ASN_TONE[a.status]}>{ASN_LABEL[a.status] || a.status}</Badge></div>
                <p className="text-xs text-muted">{a.id} · delivery {a.delivery} · PO {a.customerPo || '-'} · {qty(a.totalQty)} cases{a.vehicleNo ? ` · ${a.vehicleNo}` : ''}</p>
                {a.appointmentAt && <p className="mt-1 text-xs font-semibold text-warn"><CalendarClock size={12} className="mr-1 inline" />DC slot {time(a.appointmentAt)}</p>}
                {a.grn && <p className="mt-1 text-xs">GRN {a.grn.no} · {a.grn.outcome?.text || (a.grn.shortQty ? `${a.grn.shortQty} short` : 'full quantity')}</p>}
              </div>
            </div>
            {canOp(me) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {a.status === 'READY' && <Button kind="primary" onClick={() => void set(a, 'SENT')}>Mark as sent</Button>}
                {a.status === 'SENT' && <Button onClick={() => void set(a, 'ACKNOWLEDGED')}>Retailer confirmed</Button>}
                {['SENT', 'ACKNOWLEDGED'].includes(a.status) && <Button kind="good" onClick={() => setGrn(a)}>Goods received (GRN)</Button>}
              </div>
            )}
          </Card>
        ))}
      </section>
      {make && <AsnMake d={make} onClose={() => setMake(null)} onDone={() => { setMake(null); void reload(); }} />}
      {grn && <GrnSheet a={grn} onClose={() => setGrn(null)} onSave={(g) => void set(grn, 'RECEIVED', { grn: g }).then(() => setGrn(null))} />}
    </div>
  );
}

function AsnMake({ d, onClose, onDone }: { d: Delivery; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ appointmentAt: '', vehicleNo: '', transporter: '', lrNo: '' });
  const { busy, run } = useAction();
  return (
    <Sheet open onClose={onClose} title={`ASN for ${d.shipToName}`} subtitle={`Delivery ${d.delivery} · ${plural(d.items.length, 'item')}`}
      footer={<Button kind="primary" className="w-full" busy={busy === 'asn'} onClick={() => void run('asn', () => api.createAsn({ delivery: d.delivery, ...f, appointmentAt: f.appointmentAt ? new Date(f.appointmentAt).toISOString() : undefined }, newKey()), 'ASN made').then((r) => r && onDone())}>Make ASN</Button>}>
      <div className="space-y-3">
        <Field label="DC appointment (slot)"><input type="datetime-local" className={inputCls} value={f.appointmentAt} onChange={(e) => setF({ ...f, appointmentAt: e.target.value })} /></Field>
        <Field label="Vehicle number"><input className={inputCls} value={f.vehicleNo} onChange={(e) => setF({ ...f, vehicleNo: e.target.value.toUpperCase() })} placeholder="MH04AB1234" /></Field>
        <Field label="Transporter"><input className={inputCls} value={f.transporter} onChange={(e) => setF({ ...f, transporter: e.target.value })} /></Field>
        <Field label="LR / docket number"><input className={inputCls} value={f.lrNo} onChange={(e) => setF({ ...f, lrNo: e.target.value })} /></Field>
        <div className="rounded-xl bg-sunken p-3 text-xs">
          {d.items.map((i) => <p key={i.item}>{i.materialText} · {qty(i.qty)} {i.uom} · batch {i.batch || '-'} · expiry {day(i.expiryDate)}</p>)}
        </div>
      </div>
    </Sheet>
  );
}

function GrnSheet({ a, onClose, onSave }: { a: Asn; onClose: () => void; onSave: (g: { no: string; date: string; shortQty: number; note: string }) => void }) {
  const [g, setG] = useState({ no: '', date: new Date().toISOString().slice(0, 10), shortQty: 0, note: '' });
  return (
    <Sheet open onClose={onClose} title="Goods received at the DC" subtitle={`${a.shipToName} · ASN ${a.id}`}
      footer={<Button kind="good" className="w-full" disabled={!g.no.trim()} onClick={() => onSave(g)}>Save GRN</Button>}>
      <div className="space-y-3">
        <Field label="GRN number"><input className={inputCls} value={g.no} onChange={(e) => setG({ ...g, no: e.target.value })} /></Field>
        <Field label="GRN date"><input type="date" className={inputCls} value={g.date} onChange={(e) => setG({ ...g, date: e.target.value })} /></Field>
        <Field label="Cases short (0 if full)"><input type="number" className={inputCls} value={g.shortQty} onChange={(e) => setG({ ...g, shortQty: Number(e.target.value) })} /></Field>
        <Field label="Remarks"><input className={inputCls} value={g.note} onChange={(e) => setG({ ...g, note: e.target.value })} /></Field>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- stock pick rules (batch determination)

const BLANK_RULE: StockRuleInput = {
  name: '', description: '', priority: 100, active: true, validFrom: '', validTo: '', scope: [],
  requirements: [{ field: 'batchStatus', op: 'in', values: ['UNRESTRICTED'] }, { field: 'remainingShelfLifePct', op: 'gte', values: [60] }],
  sortMode: 'FEFO', sort: [], split: { maxBatches: 3, minQtyPerBatch: 0, wholeCases: false, allowPartial: true }, options: { matchPoMrp: false, noOlderThanLastShipped: false },
};

function StockRules({ me }: { me: Me }) {
  const meta = useLoad(() => api.stockRuleMeta(), []);
  const { data, error, loading, reload } = useLoad(() => api.stockRules(), []);
  const [edit, setEdit] = useState<StockRule | StockRuleInput | null>(null);
  const can = me.roles.includes('approver') || me.roles.includes('admin');
  const m = meta.data;
  return (
    <div className="space-y-3">
      <Card className="bg-accent/5">
        <div className="flex gap-3">
          <FlaskConical className="shrink-0 text-accent" />
          <p className="text-sm">These rules decide <b>which batches</b> go to which customer when a delivery is made - e.g. &quot;key accounts get at least 75% shelf life&quot;. The batches are sent to SAP with the delivery, so SAP never picks a near-expiry batch on its own. The first rule (top) that fits the order line is used.</p>
        </div>
      </Card>
      {can && <Button kind="primary" icon={<Plus size={16} />} onClick={() => setEdit({ ...BLANK_RULE })}>New stock pick rule</Button>}
      {(error || meta.error) && <ErrorBox text={error || meta.error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {m && (data?.rules || []).map((r) => (
        <Card key={r.id} onClick={can ? () => setEdit(r) : undefined}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-plum px-1.5 text-2xs font-bold text-white">{r.priority}</span>
            <p className="flex-1 font-semibold">{r.name}</p>
            {!r.active && <Badge>Off</Badge>}
            <Badge tone="info">{m.sortModes[r.sortMode]?.split(' (')[0] || r.sortMode}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted"><b>Applies to:</b> {r.scope.length ? r.scope.map((g) => g.map((c) => describe(c, m.scopeFields as Record<string, FieldMeta>, data?.texts)).join(' and ')).join(' OR ') : 'every order'}</p>
          <p className="text-xs text-muted"><b>Batches must have:</b> {r.requirements.map((c) => describe(c, m.batchFields as Record<string, FieldMeta>, data?.texts)).join(' · ') || 'no limit'}
            {r.options.matchPoMrp ? ' · MRP same as PO' : ''}{r.options.noOlderThanLastShipped ? ' · never older than last shipped' : ''}</p>
          <p className="text-xs text-faint">Up to {r.split.maxBatches} batches per line · {r.split.allowPartial ? 'ship what qualifies' : 'hold the line if not enough'}</p>
        </Card>
      ))}
      {m && <p className="rounded-xl bg-sunken px-3 py-2 text-xs text-muted">If no rule fits: unrestricted stock only, not expired, earliest expiry first.</p>}
      {edit && m && <StockRuleEdit rule={edit} meta={m} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); void reload(); }} />}
    </div>
  );
}

function StockRuleEdit({ rule, meta, onClose, onSaved }: { rule: StockRule | StockRuleInput; meta: StockRuleMeta; onClose: () => void; onSaved: () => void }) {
  const [r, setR] = useState<StockRuleInput>({ ...BLANK_RULE, ...rule, split: { ...BLANK_RULE.split, ...rule.split }, options: { ...BLANK_RULE.options, ...rule.options } });
  const [lineKey, setLineKey] = useState('');
  const [pv, setPv] = useState<StockPreview | null>(null);
  const ready = useLoad(() => api.ready(), []);
  const { busy, run } = useAction();
  const id = 'id' in rule ? rule.id : undefined;
  const lines = (ready.data || []).flatMap((g) => g.lines.map((l) => ({ key: `${l.salesOrder}/${l.item}`, text: `${g.shipToName} · ${l.materialText} · ${qty(l.qty)}` }))).slice(0, 200);
  const batchFields = meta.batchFields as Record<string, FieldMeta>;
  const scopeFields = meta.scopeFields as Record<string, FieldMeta>;
  const try_ = () => { const [so, it] = lineKey.split('/'); return run('pv', () => api.previewStockRule({ salesOrder: so, item: it, rule: r }).then(setPv)); };
  return (
    <Sheet open onClose={onClose} wide title={id ? 'Change stock pick rule' : 'New stock pick rule'}
      footer={<div className="flex gap-2">
        {id && <Button kind="ghost" icon={<Trash2 size={16} />} onClick={() => void run('del', () => api.deleteStockRule(id), 'Rule deleted').then((x) => { if (x) onSaved(); })}>Delete</Button>}
        <Button kind="primary" className="flex-1" busy={busy === 'save'} onClick={() => void run('save', () => api.saveStockRule({ ...r, ...(id ? { version: (rule as StockRule).version } : {}) } as StockRuleInput, id), 'Rule saved').then((x) => { if (x) onSaved(); })}>Save rule</Button>
      </div>}>
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <Field label="Rule name"><input className={inputCls} value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="e.g. Key accounts: 75% shelf life" /></Field>
          <Field label="Checked in order" hint="1 = checked first"><input type="number" className={inputCls} value={r.priority} onChange={(e) => setR({ ...r, priority: Number(e.target.value) })} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={r.active} onChange={(e) => setR({ ...r, active: e.target.checked })} /> Rule is on</label>

        <section>
          <p className="mb-1 text-sm font-bold">1. Which orders does it apply to?</p>
          <ConditionGroups groups={r.scope} fields={scopeFields} ops={meta.scopeOps} onChange={(g) => setR({ ...r, scope: g })} emptyText="Every order line (leave empty for a general rule)." />
        </section>

        <section>
          <p className="mb-1 text-sm font-bold">2. A batch can be picked only if...</p>
          <ConditionList list={r.requirements} fields={batchFields} ops={meta.ops} onChange={(l: Condition[]) => setR({ ...r, requirements: l })} addLabel="Add a batch condition" firstField="remainingShelfLifePct" />
          <div className="mt-2 space-y-2 rounded-xl bg-sunken p-3">
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={r.options.matchPoMrp} onChange={(e) => setR({ ...r, options: { ...r.options, matchPoMrp: e.target.checked } })} />
              <span>Batch MRP must equal the MRP on the customer PO <span className="block text-xs text-muted">DCs reject a different MRP at GRN (Legal Metrology).</span></span></label>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={r.options.noOlderThanLastShipped} onChange={(e) => setR({ ...r, options: { ...r.options, noOlderThanLastShipped: e.target.checked } })} />
              <span>Never send a batch older than the last one this customer received <span className="block text-xs text-muted">Retailers refuse a &quot;freshness reversal&quot;.</span></span></label>
          </div>
        </section>

        <section>
          <p className="mb-1 text-sm font-bold">3. Which batch goes first?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(meta.sortModes).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setR({ ...r, sortMode: k, sort: k === 'CUSTOM' && !r.sort.length ? [{ field: 'expiryDate', dir: 'asc' }] : r.sort })}
                className={cx('min-h-[44px] rounded-xl border px-3 text-left text-sm font-semibold', r.sortMode === k ? 'border-accent bg-accent/10 text-accent' : 'border-line bg-panel')}>{label}</button>
            ))}
          </div>
          {r.sortMode === 'CUSTOM' && r.sort.map((s, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <select className={inputCls} value={s.field} onChange={(e) => setR({ ...r, sort: r.sort.map((x, j) => (j === i ? { ...x, field: e.target.value } : x)) })}>
                {Object.entries(meta.sortFields).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select className={inputCls} value={s.dir} onChange={(e) => setR({ ...r, sort: r.sort.map((x, j) => (j === i ? { ...x, dir: e.target.value as 'asc' | 'desc' } : x)) })}>
                <option value="asc">Earliest / lowest first</option><option value="desc">Latest / highest first</option>
              </select>
            </div>
          ))}
        </section>

        <section>
          <p className="mb-1 text-sm font-bold">4. Splitting</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Most batches per order line"><input type="number" min={1} max={20} className={inputCls} value={r.split.maxBatches} onChange={(e) => setR({ ...r, split: { ...r.split, maxBatches: Number(e.target.value) } })} /></Field>
            <Field label="Least quantity from one batch" hint="0 = no minimum"><input type="number" min={0} className={inputCls} value={r.split.minQtyPerBatch} onChange={(e) => setR({ ...r, split: { ...r.split, minQtyPerBatch: Number(e.target.value) } })} /></Field>
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={r.split.wholeCases} onChange={(e) => setR({ ...r, split: { ...r.split, wholeCases: e.target.checked } })} /> Whole cases only</label>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={r.split.allowPartial} onChange={(e) => setR({ ...r, split: { ...r.split, allowPartial: e.target.checked } })} /> If not enough stock qualifies, ship what qualifies (otherwise hold the line)</label>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Valid from (optional)"><input type="date" className={inputCls} value={r.validFrom || ''} onChange={(e) => setR({ ...r, validFrom: e.target.value })} /></Field>
          <Field label="Valid to (optional)"><input type="date" className={inputCls} value={r.validTo || ''} onChange={(e) => setR({ ...r, validTo: e.target.value })} /></Field>
        </div>

        <section className="rounded-2xl border border-accent/30 bg-accent/5 p-3">
          <p className="mb-2 flex items-center gap-2 text-sm font-bold"><Boxes size={16} /> Try it on an order line</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select className={inputCls} value={lineKey} onChange={(e) => { setLineKey(e.target.value); setPv(null); }}>
              <option value="">Choose an order line that is ready to ship</option>
              {lines.map((l) => <option key={l.key} value={l.key}>{l.text}</option>)}
            </select>
            <Button kind="secondary" busy={busy === 'pv'} disabled={!lineKey} onClick={() => void try_()}>Try</Button>
          </div>
          {pv && !pv.available && <p className="mt-2 text-sm text-muted">{pv.note}</p>}
          {pv?.keyDate && <p className="mt-2 text-xs text-muted">Shelf life judged on expected arrival at the DC: {day(pv.keyDate)}</p>}
          {pv?.pick && (
            <div className="mt-3 space-y-2 text-sm">
              <p className={cx('font-semibold', pv.pick.ok ? 'text-good' : 'text-bad')}>{pv.pick.ok ? <CheckCircle2 size={14} className="mr-1 inline" /> : null}{pv.pick.explanation}</p>
              {pv.pick.picks.map((b) => <p key={b.batch} className="rounded-lg bg-good/10 px-2 py-1">Pick {qty(b.qty)} from <b>{b.batch}</b> · expiry {day(b.expiryDate)} · {b.remainingShelfLifePct}% life · MRP ₹{b.mrp}</p>)}
              {pv.pick.excluded.map((b) => <p key={b.batch} className="rounded-lg bg-bad/5 px-2 py-1 text-muted">Skip <b>{b.batch}</b> ({qty(b.qty)}, {b.remainingShelfLifePct}% life): {b.reasons.join('; ')}</p>)}
            </div>
          )}
        </section>
      </div>
    </Sheet>
  );
}
