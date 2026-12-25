'use client';
/**
 * Retailer POs - EDI / bot / manual POs in the SAP staging tables ZB2B_PO_HEADER / ZB2B_PO_ITEM become sales orders.
 * The conversion runs in SAP (ZCL_MT_B2B_SO_ENGINE: job ZMT_B2B_SO_CREATE every hour + midnight, or "Run now" here);
 * this screen shows every PO with the reason for each line, and the exception queues with one-tap decisions:
 *   Price       PO price beyond the customer's tolerance (rejected 12): accept the PO price (second person approves,
 *               then SAP removes the rejection and applies ZDO5), keep the rejection, or ask the retailer to amend
 *   MRP / stock no stock at the PO MRP (M3) or not fresh enough at arrival (M4): pick a substitute with the same MRP
 *               (same CRS, then authorised CRS) until the line is in a delivery
 *   Not mapped  retailer article missing in the RD master: map it (super user), the line joins the order
 *   Blocked     ZXL1 exclusion (M1) / sales status (M2): information, remove the rejection only by super user
 *   Customer rules  MRP check, price mode (Emami price / zero tolerance / tolerance per piece), freshness, transit days
 */
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Clock, FlaskConical, Play, Search, XCircle } from 'lucide-react';
import { api, newKey } from '@/lib/api';
import { day, inr, plural, qty, time } from '@/lib/format';
import { Named, useNames } from '@/lib/names';
import type { B2bLine, B2bList, B2bPo, B2bQueue, B2bRule, B2bRun, B2bSubstitute, Me } from '@/lib/types';
import { DocLink } from '../Documents';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, Modal, Notice, SearchBox, Tabs, ValuePicker, cx, inputCls, textareaCls, useAction, useLoad, useNav } from '../ui';

type Tab = 'all' | 'price' | 'stock' | 'mapping' | 'blocked' | 'rules';
const has = (me: Me, r: string) => me.roles.includes(r) || me.roles.includes('admin');
const HEAD: Record<string, { label: string; tone: 'good' | 'warn' | 'bad' | 'muted' }> = {
  S: { label: 'Order created', tone: 'good' }, O: { label: 'Order created - some lines rejected', tone: 'warn' }, E: { label: 'No order', tone: 'bad' },
  '': { label: 'Waiting for the next run', tone: 'muted' }, R: { label: 'To reprocess', tone: 'muted' },
};
const STATE: Record<string, { label: string; tone: 'good' | 'warn' | 'bad' | 'muted' | 'info' }> = {
  OPEN: { label: 'To decide', tone: 'bad' }, WAITING_APPROVAL: { label: 'Waiting for approval', tone: 'warn' }, WAITING_RETAILER: { label: 'Waiting for retailer', tone: 'info' },
  CLOSED: { label: 'Kept rejected', tone: 'muted' }, RESOLVED: { label: 'Resolved', tone: 'good' },
};
const OUTCOME = { ON_ORDER: { label: 'On the order', tone: 'good' }, REJECTED: { label: 'Rejected', tone: 'warn' }, NOT_ON_ORDER: { label: 'Not on the order', tone: 'bad' } } as const;

export default function RetailerPosScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const tab = (['all', 'price', 'stock', 'mapping', 'blocked', 'rules'].includes(route.query.tab) ? route.query.tab : 'all') as Tab;
  const days = [45, 90, 180, 0].includes(Number(route.query.days)) && route.query.days !== '' ? Number(route.query.days) : 45;
  const { data, error, loading, reload } = useLoad(() => api.b2bPos(false, days), [days]);
  const c = data?.counts;
  return (
    <div className="space-y-4">
      <RunBar me={me} data={data} onDone={() => reload()} />
      <Tabs value={tab} onChange={(t) => go('/retailer-pos', { tab: t })} tabs={[
        { id: 'all' as Tab, label: 'All POs', count: data?.pos.length },
        { id: 'price' as Tab, label: 'Price exceptions', count: c ? c.price + c.approvals : undefined },
        { id: 'stock' as Tab, label: 'MRP / stock', count: c?.stock },
        { id: 'mapping' as Tab, label: 'Article not mapped', count: c?.mapping },
        { id: 'blocked' as Tab, label: 'Excluded / blocked', count: c?.blocked },
        { id: 'rules' as Tab, label: 'Customer rules' },
      ]} />
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && tab === 'all' && <PoList me={me} data={data} focus={route.query.po || ''} onChanged={reload} days={days} onDays={(d) => go('/retailer-pos', { ...route.query, tab: 'all', days: String(d) })} />}
      {data && ['price', 'stock', 'mapping', 'blocked'].includes(tab) && <Queue me={me} data={data} queue={tab.toUpperCase() as B2bQueue} onChanged={reload} />}
      {tab === 'rules' && <Rules me={me} />}
    </div>
  );
}

// ---------------------------------------------------------------- last run + run now (check first)

function RunBar({ me, data, onDone }: { me: Me; data: B2bList | null; onDone: () => void }) {
  const { busy, run } = useAction();
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof api.b2bRun>> | null>(null);
  const waiting = (data?.pos || []).filter((p) => p.status === '' || p.status === 'R');
  const last = data?.runs[0];
  const key = useMemo(() => newKey(), [preview]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{waiting.length ? `${plural(waiting.length, 'PO')} waiting to become sales orders` : 'All POs are converted'}</p>
          <p className="text-2xs text-muted"><Clock size={11} className="mr-1 inline" />{last ? `Last run ${time(last.at)} by ${last.by}: ${plural(last.created, 'order')} created or updated, ${last.partial} with rejected lines, ${plural(last.errors, 'PO')} without an order. ` : ''}{data?.schedule}</p>
        </div>
        {has(me, 'operator') && (
          <Button variant="primary" icon={<Play size={14} />} disabled={!waiting.length} busy={busy === 'check'}
            onClick={() => run('check', () => api.b2bRun(waiting.map((p) => p.poNo), true, newKey())).then((r) => r && setPreview(r))}>Run now</Button>
        )}
      </div>
      <Modal open={!!preview} onClose={() => setPreview(null)} title="Check before creating orders" width={760}>
        {preview && (
          <div className="space-y-3">
            <p className="text-[13px] text-muted">Nothing is saved yet. This is what SAP will do with each PO line{preview.runs.some((r) => r.simulated) ? ', with SAP\u2019s own order simulation (price, tax, confirmed quantity)' : ''}:</p>
            <SimRuns runs={preview.runs} />
            <div className="flex justify-end gap-2">
              <Button onClick={() => setPreview(null)}>Cancel</Button>
              <Button variant="primary" posts busy={busy === 'run'} onClick={() => run('run', () => api.b2bRun(preview.runs.map((r) => r.poNo), false, key),
                (r) => `${r.runs.filter((x) => x.ok).length} sales order(s) created or updated`).then((r) => { if (r) { setPreview(null); onDone(); } })}>Create sales orders</Button>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}

// ---------------------------------------------------------------- all POs

const match = (p: B2bPo, k: string) => !k || (k === 'X' ? !!p.missing?.length : k === 'W' ? p.status === '' || p.status === 'R' : p.status === k);
/** Filter value for "field is blank in SAP" (a PO whose EDI file did not fill it). */
const NONE = '__none';
const PERIOD_LABEL = (d: number) => (d ? `Last ${d} days` : 'All POs');

function PoList({ me, data, focus, onChanged, days, onDays }: { me: Me; data: B2bList; focus: string; onChanged: () => void; days: number; onDays: (d: number) => void }) {
  const [q, setQ] = useState(focus);
  const [status, setStatus] = useState('');
  // the filters SD asked for (ZB2B.docx 4.1): sales org, channel, customer, PO validity; sorted by PO number and line
  const [f, setF] = useState({ salesOrg: '', channel: '', soldTo: '', valid: '' });
  const orgs = useNames('salesOrg');
  const chans = useNames('distChannel');
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const opts = useMemo(() => {
    const u = (k: (p: B2bPo) => string, always: string[] = []) => [...new Set([...always, ...data.pos.map(k).filter(Boolean)])].sort();
    const blank = (k: (p: B2bPo) => string) => (data.pos.some((p) => !k(p)) ? [[NONE, 'Not set'] as const] : []);
    const names = new Map(data.pos.map((p) => [p.soldTo, p.soldToName]));
    const chanNames = new Map((data.channels || []).map((c) => [c.code, c.name]));
    return {
      salesOrg: [...u((p) => p.salesOrg).map((v) => [v, orgs[v] || v] as const), ...blank((p) => p.salesOrg)],
      // the MT channels are always offered (even with no PO in the period), names from SAP (TVTWT)
      channel: [...u((p) => p.channel, (data.channels || []).map((c) => c.code)).map((v) => [v, chans[v] || chanNames.get(v) || v] as const), ...blank((p) => p.channel)],
      soldTo: [...u((p) => p.soldTo).map((c) => [c, names.get(c) || c] as const), ...blank((p) => p.soldTo)],
    };
  }, [data, orgs, chans]);
  const is = (v: string, want: string) => !want || (want === NONE ? !v : v === want);
  const validOk = (p: B2bPo) => !f.valid || (f.valid === 'expired' ? !!p.validTo && p.validTo < today : f.valid === 'soon' ? !!p.validTo && p.validTo >= today && p.validTo <= soon : !p.validTo || p.validTo >= today);
  const rows = useMemo(() => {
    const Q = q.trim().toUpperCase();
    return data.pos.filter((p) => match(p, status) && is(p.salesOrg, f.salesOrg) && is(p.channel, f.channel) && is(p.soldTo, f.soldTo) && validOk(p)
      && (!Q || `${p.poNo} ${p.soldTo} ${p.soldToName} ${p.salesOrder} ${p.lines.map((l) => `${l.article} ${l.material} ${l.materialText}`).join(' ')}`.toUpperCase().includes(Q)))
      .sort((a, b) => a.poNo.localeCompare(b.poNo, 'en', { numeric: true }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, q, status, f]);
  const sel = (k: keyof typeof f, label: string, list: readonly (readonly [string, string])[]) => (
    <label className="min-w-0 flex-1 basis-40 text-2xs text-muted">{label}
      <select className={cx(inputCls, 'mt-1')} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
        <option value="">All</option>
        {list.map(([v, t]) => <option key={v} value={v}>{t === v ? v : `${t} (${v})`}</option>)}
      </select>
    </label>
  );
  const active = Object.values(f).some(Boolean);
  return (
    <div className="space-y-3">
      <SearchBox value={q} onChange={setQ} placeholder="Search PO, customer, article, material or sales order" />
      <div className="flex flex-wrap gap-2">
        <label className="min-w-0 flex-1 basis-40 text-2xs text-muted">Period
          <select className={cx(inputCls, 'mt-1')} value={days} onChange={(e) => onDays(Number(e.target.value))}>
            {(data.periods || [45, 90, 180, 0]).map((d) => <option key={d} value={d}>{PERIOD_LABEL(d)}</option>)}
          </select>
        </label>
        {sel('salesOrg', 'Sales org', opts.salesOrg)}
        {sel('channel', 'Channel', opts.channel)}
        {sel('soldTo', 'Customer', opts.soldTo)}
        {sel('valid', 'PO validity', [['open', 'Still valid'], ['soon', 'Expires in 3 days'], ['expired', 'Expired']])}
        {active && <button type="button" onClick={() => setF({ salesOrg: '', channel: '', soldTo: '', valid: '' })} className="min-h-[40px] self-end rounded-lg px-3 text-sm font-medium text-accent">Clear filters</button>}
      </div>
      <p className="text-2xs text-muted">{data.pos.length} PO{data.pos.length === 1 ? '' : 's'}: {days ? `open ones, plus all received in the last ${days} days` : 'every PO in SAP'}.</p>
      <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1">
        {[['', 'All'], ['S', 'Order created'], ['O', 'Some lines rejected'], ['E', 'No order'], ['W', 'Waiting'], ['X', 'Data incomplete']].map(([k, l]) => {
          const n = data.pos.filter((p) => match(p, k)).length;
          return <button key={k || 'all'} type="button" onClick={() => setStatus(k)} className={cx('min-h-[36px] shrink-0 rounded-full px-3 text-sm font-medium', status === k ? 'bg-accent text-white' : 'border border-line bg-panel')}>{l} ({n})</button>;
        })}
      </div>
      {!rows.length && <Empty icon={<Search />} title="No POs here" text={days ? 'Try another filter, or a longer period.' : 'Try another filter.'} />}
      {rows.map((p) => <PoCard key={p.poNo} me={me} po={p} open={p.poNo === focus} onChanged={onChanged} />)}
    </div>
  );
}

// ---------------------------------------------------------------- check / simulation result (rules + SAP order simulation)

const rs2 = (n: number) => `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function SimRuns({ runs }: { runs: B2bRun[] }) {
  return (
    <div className="space-y-3">
      {runs.map((r) => (
        <div key={r.poNo} className="rounded-xl border border-line p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex-1 text-sm font-bold">PO {r.poNo}</p>
            {r.simulated && (r.sapOk
              ? <Badge tone="good">SAP order value {rs2(r.sapNetValue || 0)} + tax {rs2(r.sapTax || 0)}</Badge>
              : <Badge tone="bad">SAP would refuse this order</Badge>)}
          </div>
          <ul className="mt-1 space-y-1.5 text-[13px]">
            {(r.lines || []).map((l) => (
              <li key={l.poItem} className="flex flex-wrap gap-2">
                <span className="w-12 shrink-0 text-faint">{l.poItem}</span>
                <Badge tone={OUTCOME[l.outcome].tone}>{OUTCOME[l.outcome].label}{l.reason ? ` ${l.reason.code}` : ''}</Badge>
                <span className="min-w-0 flex-1 text-muted">
                  {l.checks[l.checks.length - 1]?.detail}{l.createMrpRecord ? ' · ZMRP record will be created for this PO' : ''}
                  {l.sapNetValue ? <span className="block text-ink">SAP{l.outcome === 'REJECTED' ? ' (if accepted)' : ''}: {rs2(l.sapNetValue)} + tax {rs2(l.sapTax || 0)} · confirms {qty(l.sapConfirmed || 0)}{l.sapConfDate ? ` on ${day(l.sapConfDate)}` : ''}</span> : null}
                </span>
              </li>
            ))}
          </ul>
          {!!r.messages?.length && <ul className="mt-2 space-y-0.5 rounded-lg bg-sunken px-3 py-2 text-2xs text-muted">{r.messages.map((m, k) => <li key={k}>{m}</li>)}</ul>}
        </div>
      ))}
    </div>
  );
}

/** Simulate a PO again (converted ones too): all lines as a new order, rules + SAP's order simulation. Saves nothing. */
function SimulateModal({ po, onClose }: { po: B2bPo; onClose: () => void }) {
  const { data, error, loading } = useLoad(() => api.b2bSimulate([po.poNo]), [po.poNo]);
  return (
    <Modal open onClose={onClose} title={`Simulate PO ${po.poNo} in SAP`} width={760}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">Every line of the PO as if it were a new order today: the same rules as the job, then SAP&rsquo;s own order simulation. Nothing is saved{po.salesOrder ? ` and order ${Number(po.salesOrder)} is not touched` : ''}.</p>
        {error && <ErrorBox text={error} />}
        {loading && <ListSkeleton rows={3} />}
        {data?.runs && <SimRuns runs={data.runs} />}
        {data && !data.ok && <ErrorBox text={(data.messages || []).map((m) => m.text).join(' ') || 'SAP did not answer.'} />}
        <div className="flex justify-end"><Button onClick={onClose}>Close</Button></div>
      </div>
    </Modal>
  );
}

function PoCard({ me, po, open: open0, onChanged }: { me: Me; po: B2bPo; open: boolean; onChanged: () => void }) {
  const [open, setOpen] = useState(open0);
  const [sim, setSim] = useState(false);
  const h = HEAD[po.status] || HEAD[''];
  const n = (o: string) => po.lines.filter((l) => l.result?.outcome === o).length;
  return (
    <div className="rounded-2xl border border-line bg-panel shadow-card">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left">
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">PO {po.poNo} <span className="font-normal text-muted">· {po.source} · {day(po.poDate)}{po.validTo ? ` · valid till ${day(po.validTo)}` : ''}</span></p>
          <p className="text-[13px] text-muted"><Named name={po.soldToName} code={po.soldTo} /> · to <Named name={po.shipToName} code={po.shipTo} /></p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-2xs">
          {po.salesOrder && <span>Order <DocLink kind="sales" no={po.salesOrder} /></span>}
          <Badge tone={h.tone}>{h.label}</Badge>
          {!!po.missing?.length && <Badge tone="warn">Data incomplete</Badge>}
          {po.status && <span className="text-muted">{n('ON_ORDER')} on order · {n('REJECTED')} rejected · {n('NOT_ON_ORDER')} left out</span>}
        </div>
      </button>
      {open && (
        <div className="space-y-2 border-t border-line px-4 py-3">
          {!!po.missing?.length && (
            <p className="rounded-lg bg-warn/10 px-3 py-2 text-[13px] text-warn">
              SAP cannot make an order of this PO: it has no {po.missing.join(', ')}. The retailer&rsquo;s file did not fill {po.missing.length === 1 ? 'it' : 'them'}: check this retailer&rsquo;s customer mapping.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" icon={<FlaskConical size={14} />} onClick={() => setSim(true)}>Simulate in SAP</Button>
            <span className="text-2xs text-muted">Rules + SAP order simulation for every line - nothing is saved</span>
          </div>
          {sim && <SimulateModal po={po} onClose={() => setSim(false)} />}
          <p className="text-2xs text-muted">Rule: {po.rule?.source === 'default' ? 'no customer rule - default' : 'customer rule'} · MRP check {po.rule?.mrpCheck ? 'on' : 'off'} · price {po.rule?.priceMode === 'T' ? `tolerance ±₹${po.rule.tolPerPc}/PC` : po.rule?.priceMode === 'Z' ? 'must match' : 'Emami price final'}
            {po.cust ? ` · freshness ${po.cust.freshness}% at arrival (${po.cust.transitDays} days transit)` : ''}{po.processedAt ? ` · processed ${time(po.processedAt)} by ${po.processedBy}` : ''}</p>
          {[...po.lines].sort((a, b) => a.poItem.localeCompare(b.poItem)).map((l) => <LineRow key={l.poItem} me={me} po={po} l={l} onChanged={onChanged} />)}
        </div>
      )}
    </div>
  );
}

function LineRow({ me, po, l, onChanged }: { me: Me; po: B2bPo; l: B2bLine; onChanged: () => void }) {
  const [why, setWhy] = useState(false);
  const r = l.result;
  const o = r ? OUTCOME[r.outcome] : null;
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="flex flex-wrap items-start gap-3">
        <span className="w-12 shrink-0 text-2xs text-faint">{l.poItem}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold">{l.material ? <Named name={l.materialText} code={l.material} /> : <span className="text-bad">{l.description || l.article} (article {l.article})</span>}</p>
          <p className="text-2xs text-muted">{qty(l.qty)} {l.uom} · PO MRP ₹{l.mrp} · PO value {inr(l.netValue)} · plant {l.plant}{l.salesItem ? ` · SO item ${Number(l.salesItem)}` : ''}</p>
          <p className="mt-1 text-[13px]">{l.remarks || 'Not processed yet'}</p>
          {l.resolution && <p className="mt-1 text-2xs font-semibold text-good">Resolved: {l.resolution.type === 'PRICE_ACCEPTED' ? `PO price accepted (ZDO5 ${inr(l.resolution.zdo5)}, approved by ${l.resolution.approvedBy})` : l.resolution.type === 'SUBSTITUTED' ? `substituted by ${l.resolution.to}` : l.resolution.type === 'MAPPED' ? 'article mapped' : 'rejection removed'} · {l.resolution.by}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {o && <Badge tone={o.tone}>{o.label}{r?.reason ? ` · ${r.reason.code}` : ''}</Badge>}
          {l.queueState && <Badge tone={STATE[l.queueState].tone}>{STATE[l.queueState].label}</Badge>}
          {r && <Button size="sm" variant="ghost" onClick={() => setWhy(!why)}>{why ? 'Hide checks' : 'Why?'}</Button>}
        </div>
      </div>
      {why && r && <Checks l={l} />}
      {l.queueState && ['OPEN', 'WAITING_APPROVAL', 'WAITING_RETAILER'].includes(l.queueState) && <div className="mt-2"><Decide me={me} po={po} l={l} onChanged={onChanged} /></div>}
    </div>
  );
}

function Checks({ l }: { l: B2bLine }) {
  const r = l.result!;
  return (
    <div className="mt-2 space-y-1 rounded-lg bg-sunken/60 p-2 text-[13px]">
      {r.checks.map((c) => (
        <p key={c.id} className="flex gap-2">{c.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-good" /> : <XCircle size={15} className="mt-0.5 shrink-0 text-bad" />}<span><b>{c.label}:</b> {c.detail}</span></p>
      ))}
      {r.warnings.map((w) => <p key={w} className="flex gap-2 text-warn"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{w}</p>)}
      {r.price && r.price.zcmt !== null && <p className="text-2xs text-muted">ZSLP ₹{r.price.zslp}/PC · ZCMT ₹{r.price.zcmt}/PC · ZMDF {inr(r.price.zmdfAmount)} · ZDO5 {inr(r.price.zdo5Amount)}</p>}
      {r.fefo.length > 0 && <p className="text-2xs text-muted">Batches in FEFO order: {r.fefo.map((b) => `${b.batch} (${b.remainingPct}% · MRP ₹${b.mrp} · ${qty(b.freeQty)} PC)`).join(', ')}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- exception queues

function Queue({ me, data, queue, onChanged }: { me: Me; data: B2bList; queue: B2bQueue; onChanged: () => void }) {
  const [showDone, setShowDone] = useState(false);
  const rows = data.pos.flatMap((p) => p.lines.filter((l) => l.result?.queue === queue && (showDone || ['OPEN', 'WAITING_APPROVAL', 'WAITING_RETAILER'].includes(l.queueState || ''))).map((l) => ({ p, l })));
  const intro: Record<B2bQueue, string> = {
    PRICE: 'The PO price is outside the customer\'s tolerance, so SAP rejected the line (reason 12). Accept the PO price (a second person approves; SAP then removes the rejection and gives the difference as ZDO5), keep it rejected, or ask the retailer to amend the PO.',
    STOCK: 'No stock at the MRP printed on the PO (M3), or the stock at that MRP will not be fresh enough when it reaches the retailer (M4). Pick a substitute with the same MRP - possible until the line is in a delivery.',
    MAPPING: 'The retailer\'s article is not in the RD master (ZSD_MT_RD_MASTER), so the line could not go on the order. Map it to the SAP material and the line joins the order.',
    BLOCKED: 'Excluded for this customer (ZXL1, M1) or blocked for sales (M2). These are on the order as rejected lines for the record.',
  };
  return (
    <div className="space-y-3">
      <Notice tone="info">{intro[queue]}</Notice>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />Show decided lines too</label>
      {!rows.length && <Empty icon={<CheckCircle2 />} title="Nothing to decide" text="Every line in this queue is handled." />}
      {rows.map(({ p, l }) => (
        <Card key={`${p.poNo}-${l.poItem}`} title={<span>PO {p.poNo} · item {Number(l.poItem)} {p.salesOrder && <span className="text-2xs font-normal">· order <DocLink kind="sales" no={p.salesOrder} /></span>}</span>}
          sub={<span><Named name={p.soldToName} code={p.soldTo} /> · {l.material ? <Named name={l.orderItem?.material && l.orderItem.material !== l.material ? l.orderItem.material : l.materialText} code={l.orderItem?.material || l.material} /> : `${l.description} (article ${l.article})`} · {qty(l.qty)} PC · PO MRP ₹{l.mrp}</span>}
          actions={l.queueState && <Badge tone={STATE[l.queueState].tone}>{STATE[l.queueState].label}</Badge>}>
          <p className="text-[13px]">{l.result?.checks[l.result.checks.length - 1]?.detail}</p>
          {queue === 'PRICE' && l.result?.price && (
            <div className="mt-2 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-4">
              <Mini label="Emami price / PC (ZSLP)" value={`₹${l.result.price.zslp}`} /><Mini label="PO price / PC (ZCMT)" value={`₹${l.result.price.zcmt}`} />
              <Mini label="Difference / PC" value={`₹${l.result.price.diff}`} tone="bad" /><Mini label="Line impact if accepted" value={inr(Math.max(0, l.result.price.zmdfAmount || 0))} />
            </div>
          )}
          {l.notes.length > 0 && <ul className="mt-2 space-y-0.5 text-2xs text-muted">{l.notes.slice(0, 4).map((n) => <li key={n.id}>{time(n.at)} · {n.by}: {n.type.replace(/_/g, ' ').toLowerCase()} ({n.status.toLowerCase()}){n.reason ? ` - ${n.reason}` : ''}{n.decidedBy ? ` · decided by ${n.decidedBy}` : ''}</li>)}</ul>}
          <div className="mt-3"><Decide me={me} po={p} l={l} onChanged={onChanged} /></div>
        </Card>
      ))}
    </div>
  );
}
const Mini = ({ label, value, tone }: { label: string; value: string; tone?: 'bad' }) => (
  <div className="rounded-lg bg-sunken/60 px-2 py-1.5"><p className="text-2xs text-muted">{label}</p><p className={cx('font-bold', tone === 'bad' && 'text-bad')}>{value}</p></div>
);

type Ask = { type: string; title: string; text: string; reason: boolean; material?: boolean; danger?: boolean };

function Decide({ me, po, l, onChanged }: { me: Me; po: B2bPo; l: B2bLine; onChanged: () => void }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const [subs, setSubs] = useState(false);
  const q = l.result?.queue;
  const st = l.queueState;
  const op = has(me, 'operator');
  const sup = has(me, 'approver');
  const pending = l.notes.find((n) => n.type === 'ACCEPT_PO_PRICE' && n.status === 'PENDING');
  const btns: Ask[] = [];
  if (q === 'PRICE' && st === 'OPEN' && op) btns.push({ type: 'ACCEPT_PO_PRICE', title: 'Accept the PO price', text: `SAP will bill this line at the PO price after a second person approves (ZDO5 ${inr(Math.max(0, l.result?.price?.zmdfAmount || 0))}). Why is the PO price right?`, reason: true });
  if (q === 'PRICE' && st === 'WAITING_APPROVAL' && sup && pending && pending.by !== me.email) {
    btns.push({ type: 'APPROVE', title: 'Approve', text: `${pending.by} asks to accept the PO price: "${pending.reason}". SAP removes the rejection and applies ZDO5 ${inr(Math.max(0, l.result?.price?.zmdfAmount || 0))}.`, reason: false });
    btns.push({ type: 'DECLINE', title: 'Decline', text: 'The line stays rejected. Why?', reason: true, danger: true });
  }
  if (q === 'MAPPING' && sup && st === 'OPEN') btns.push({ type: 'MAP_ARTICLE', title: 'Map to SAP material', text: `Article ${l.article} (${l.description}) of ${po.soldToName} will be added to the RD master; the line is then converted.`, reason: false, material: true });
  if (q === 'STOCK' && sup && st !== 'WAITING_APPROVAL') btns.push({ type: 'SUBSTITUTE_MANUAL', title: 'Use another material', text: 'Super user: change the material on the order line without the MRP / freshness check. Why?', reason: true, material: true });
  if (['STOCK', 'BLOCKED', 'PRICE'].includes(q || '') && sup && l.orderItem?.rejection && st !== 'WAITING_APPROVAL') btns.push({ type: 'REMOVE_REJECTION', title: 'Remove the rejection', text: 'Super user: the line becomes deliverable as it is. Why?', reason: true, danger: true });
  if (['PRICE', 'STOCK'].includes(q || '') && op && ['OPEN', 'WAITING_RETAILER'].includes(st || '')) {
    if (st === 'OPEN') btns.push({ type: 'ASK_AMEND', title: 'Ask retailer to amend', text: 'The line waits for an amended PO. What did you ask?', reason: true });
    btns.push({ type: 'KEEP_REJECTION', title: 'Keep rejected', text: 'Close this exception; the line stays rejected. Why?', reason: true, danger: true });
  }
  if (!btns.length && !(q === 'STOCK' && op)) return st === 'WAITING_APPROVAL' ? <p className="text-2xs text-muted">Waiting for a second person with the approver role{pending ? ` (asked by ${pending.by})` : ''}.</p>
    : q === 'MAPPING' && st === 'OPEN' ? <p className="text-2xs text-muted">A super user (approver role) maps the article, or SD maintains the RD master and runs the PO again.</p> : null;
  return (
    <div className="flex flex-wrap gap-2">
      {q === 'STOCK' && op && ['OPEN', 'WAITING_RETAILER'].includes(st || '') && <Button size="sm" variant="primary" onClick={() => setSubs(true)}>Find a substitute</Button>}
      {btns.map((b) => <Button key={b.type} size="sm" variant={b.type === 'APPROVE' || b.type === 'ACCEPT_PO_PRICE' || b.type === 'MAP_ARTICLE' ? 'primary' : b.danger ? 'danger' : 'secondary'} onClick={() => setAsk(b)}>{b.title}</Button>)}
      {ask && <AskModal ask={ask} po={po} l={l} onClose={() => setAsk(null)} onDone={() => { setAsk(null); onChanged(); }} />}
      {subs && <SubstituteModal po={po} l={l} onClose={() => setSubs(false)} onDone={() => { setSubs(false); onChanged(); }} />}
    </div>
  );
}

function AskModal({ ask, po, l, onClose, onDone }: { ask: Ask; po: B2bPo; l: B2bLine; onClose: () => void; onDone: () => void }) {
  const { busy, run } = useAction();
  const [reason, setReason] = useState('');
  const [mat, setMat] = useState<string[]>([]);
  const key = useMemo(() => newKey(), []);
  const ok = (!ask.reason || reason.trim().length >= 8) && (!ask.material || mat.length === 1);
  return (
    <Modal open onClose={onClose} title={`${ask.title} - PO ${po.poNo} item ${Number(l.poItem)}`}>
      <div className="space-y-3">
        <p className="text-[13px]">{ask.text}</p>
        {ask.material && <ValuePicker field="material" label="SAP material" value={mat} onChange={setMat} multi={false} />}
        {ask.reason && <Field label="Reason" required hint="At least 8 characters - kept in the audit trail"><textarea className={textareaCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant={ask.danger ? 'danger' : 'primary'} disabled={!ok} busy={!!busy} onClick={() => run('go', () => api.b2bAction({ poNo: po.poNo, poItem: l.poItem, type: ask.type, reason: reason.trim() || undefined, material: mat[0] }, key),
            (r) => r.message || (r.result?.messages || []).map((m) => m.text).join(' ') || 'Done').then((r) => { if (r && (!r.result || r.result.ok)) onDone(); })}>{ask.title}</Button>
        </div>
      </div>
    </Modal>
  );
}

function SubstituteModal({ po, l, onClose, onDone }: { po: B2bPo; l: B2bLine; onClose: () => void; onDone: () => void }) {
  const { data, error, loading } = useLoad(() => api.b2bSubstitutes(po.poNo, l.poItem), [po.poNo, l.poItem]);
  const { busy, run } = useAction();
  const key = useMemo(() => newKey(), []);
  const pick = (s: B2bSubstitute) => run(s.material, () => api.b2bAction({ poNo: po.poNo, poItem: l.poItem, type: 'SUBSTITUTE', material: s.material }, key),
    (r) => (r.result?.messages || []).map((m) => m.text).join(' ') || 'Substituted').then((r) => { if (r?.result?.ok) onDone(); });
  return (
    <Modal open onClose={onClose} title={`Substitute for ${l.materialText || l.material} - MRP ₹${l.mrp}`} width={680}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">Materials of the same CRS first, then the CRS codes authorised for it (ZSD_CRS_AUTH). Each has stock at MRP ₹{l.mrp} that is fresh enough for {po.soldToName} on arrival.</p>
        {error && <ErrorBox text={error} />}
        {loading && <ListSkeleton rows={2} />}
        {data && !data.length && <Empty title="No substitute in stock" text="No material of this CRS has fresh stock at this MRP. Ask the retailer to amend the PO, or keep the line rejected." />}
        {data?.map((s) => (
          <div key={s.material} className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold"><Named name={s.text} code={s.material} /></p>
              <p className="text-2xs text-muted">{s.level === 'SAME_CRS' ? 'Same CRS' : 'Authorised CRS'} {s.crs} · {qty(s.freshQty)} PC fresh · first batch {s.batch} ({s.remainingPct}% shelf life at arrival)</p>
            </div>
            {!s.enough && <Badge tone="warn">Covers part</Badge>}
            <Button size="sm" variant="primary" busy={busy === s.material} onClick={() => pick(s)}>Use this</Button>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- customer rules (ZMT_B2B_RULE + ZMT_CUST freshness / transit days, kept in SAP)

function Rules({ me }: { me: Me }) {
  const { data, error, loading, reload } = useLoad(() => api.b2bRules(), []);
  const [edit, setEdit] = useState<B2bRule | null>(null);
  const admin = me.roles.includes('admin');
  if (!has(me, 'operator')) return <Empty title="Not available" text="You need the operator role to see the customer rules." />;
  return (
    <div className="space-y-3">
      <Notice tone="info">How each retailer&apos;s POs are checked. Kept in SAP (ZMT_B2B_RULE and ZMT_CUST), so the night job and this app use the same settings. Customers without a rule: MRP check on, Emami price is final.</Notice>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {admin && <Button variant="primary" onClick={() => setEdit({ soldTo: '', channel: '30', mrpCheck: true, priceMode: 'T', tolPerPc: 0.3, poInclGst: false, validFrom: new Date().toISOString().slice(0, 10), validTo: '9999-12-31', freshness: 60, transitDays: 2 })}>Add customer rule</Button>}
      {data && (
        <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Customer', 'Channel', 'MRP check', 'Price', 'PO value has GST', 'Freshness at arrival', 'Transit days', 'Valid', 'Changed', ''].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {data.rules.map((r) => (
                <tr key={r.soldTo}>
                  <td className="px-3 py-2"><Named name={r.soldToName} code={r.soldTo} /></td>
                  <td className="px-3 py-2">{r.channel || 'any'}</td>
                  <td className="px-3 py-2">{r.mrpCheck ? 'On' : 'Off'}</td>
                  <td className="px-3 py-2">{r.hasRule ? (r.priceMode === 'T' ? `Tolerance ±₹${r.tolPerPc}/PC` : data.priceModes[r.priceMode]) : <span className="text-faint">Default (Emami price)</span>}</td>
                  <td className="px-3 py-2">{r.poInclGst ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2">{r.freshness ?? '-'}%</td>
                  <td className="px-3 py-2">{r.transitDays ?? '-'}</td>
                  <td className="px-3 py-2 text-2xs">{r.validFrom ? `${day(r.validFrom)} - ${r.validTo === '9999-12-31' ? 'open' : day(r.validTo)}` : '-'}</td>
                  <td className="px-3 py-2 text-2xs text-muted">{r.changedBy ? `${r.changedBy} · ${day(r.changedOn)}` : ''}</td>
                  <td className="px-3 py-2">{admin && <Button size="sm" onClick={() => setEdit({ ...r, priceMode: r.hasRule ? r.priceMode : 'E' })}>Change</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <RuleModal rule={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); reload(); }} />}
    </div>
  );
}

function RuleModal({ rule, onClose, onDone }: { rule: B2bRule; onClose: () => void; onDone: () => void }) {
  const [r, setR] = useState<B2bRule>(rule);
  const { busy, run } = useAction();
  const set = (p: Partial<B2bRule>) => setR((x) => ({ ...x, ...p }));
  const save = (del = false) => run(del ? 'del' : 'save', () => api.b2bSaveRule({ ...r, delete: del }), del ? 'Rule removed' : 'Rule saved in SAP').then((x) => { if (x) onDone(); });
  return (
    <Modal open onClose={onClose} title={rule.soldTo ? `Rule for ${rule.soldToName || rule.soldTo}` : 'New customer rule'} width={600}>
      <div className="grid gap-3 sm:grid-cols-2">
        {!rule.soldTo && <Field label="Customer (sold-to)" required className="sm:col-span-2"><ValuePicker field="soldTo" value={r.soldTo ? [r.soldTo] : []} onChange={(v) => set({ soldTo: v[0] || '' })} multi={false} /></Field>}
        <Field label="Distribution channel" hint="30 Modern Trade, 55 eCommerce; empty = any"><input className={inputCls} value={r.channel} maxLength={2} onChange={(e) => set({ channel: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="MRP check"><select className={inputCls} value={r.mrpCheck ? 'X' : ''} onChange={(e) => set({ mrpCheck: e.target.value === 'X' })}><option value="X">On - supply only batches with the PO MRP</option><option value="">Off - any MRP</option></select></Field>
        <Field label="Price" className="sm:col-span-2"><select className={inputCls} value={r.priceMode} onChange={(e) => set({ priceMode: e.target.value as B2bRule['priceMode'] })}>
          <option value="E">Emami price is final (PO price ignored)</option><option value="Z">Zero tolerance - PO price must equal Emami price</option><option value="T">Tolerance per piece - difference given as discount ZDO5</option></select></Field>
        {r.priceMode === 'T' && <Field label="Tolerance (₹ per piece, ±)"><input type="number" step="0.01" min={0} className={inputCls} value={r.tolPerPc} onChange={(e) => set({ tolPerPc: Number(e.target.value) })} /></Field>}
        <Field label="PO value includes GST"><select className={inputCls} value={r.poInclGst ? 'X' : ''} onChange={(e) => set({ poInclGst: e.target.value === 'X' })}><option value="">No (net value)</option><option value="X">Yes - remove 18% before comparing</option></select></Field>
        <Field label="Freshness at arrival (%)" hint="ZMT_CUST-ZFRSHN"><input type="number" min={0} max={100} className={inputCls} value={r.freshness ?? ''} onChange={(e) => set({ freshness: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
        <Field label="Transit days to the retailer DC" hint="ZMT_CUST-ZTRANS_DY"><input type="number" min={0} max={30} className={inputCls} value={r.transitDays ?? ''} onChange={(e) => set({ transitDays: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
        <Field label="Valid from"><input type="date" className={inputCls} value={r.validFrom} onChange={(e) => set({ validFrom: e.target.value })} /></Field>
        <Field label="Valid to"><input type="date" className={inputCls} value={r.validTo} onChange={(e) => set({ validTo: e.target.value })} /></Field>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {rule.hasRule && <Button variant="danger" busy={busy === 'del'} onClick={() => save(true)}>Remove rule</Button>}
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!r.soldTo} busy={busy === 'save'} onClick={() => save(false)}>Save in SAP</Button>
      </div>
    </Modal>
  );
}
