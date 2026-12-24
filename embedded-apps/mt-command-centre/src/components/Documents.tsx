'use client';
/**
 * SAP documents inside the app: one drawer shows any sales document, delivery, billing document or stock transport
 * order (header, items, flow) with the actions that are allowed in its current state.
 *
 * Every SAP write follows the same three steps (pattern taken from Logistic Hub):
 *   1. "Check in SAP"  - test run, nothing saved, SAP's messages shown as a list;
 *   2. confirm dialog  - says what will be posted (reversals and cancellations ask for a reason);
 *   3. create          - one Idempotency-Key per dialog, so a double click or a retry never posts twice.
 * A step that is not possible yet says why instead of a dead button.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Circle, CircleDot, FileText, Info, ShieldCheck, Truck, XCircle } from 'lucide-react';
import { api, newKey } from '@/lib/api';
import { day, inr, qty } from '@/lib/format';
import { Named, named, useNames } from '@/lib/names';
import type { AnyDoc, CreditExposure, DocResult, Me, Sto } from '@/lib/types';
import { Badge, Button, ErrorBox, Field, ListSkeleton, Modal, Sheet, Tabs, cx, inputBase, inputCls, textareaCls, useLoad, useNav, useToast } from './ui';

// ---------------------------------------------------------------- open a document from anywhere

export type DocRef = { kind: 'sales' | 'delivery' | 'billing' | 'sto'; no: string };
const DocContext = createContext<(ref: DocRef) => void>(() => {});
export const useDoc = () => useContext(DocContext);
/** Called after any successful SAP write, so the screen behind the drawer reloads when the drawer closes. */
const ChangedContext = createContext<() => void>(() => {});
/** Closes every open drawer (used before jumping to another screen from a document). */
const CloseAllContext = createContext<() => void>(() => {});

export function DocHost({ me, children }: { me: Me; children: ReactNode }) {
  const [stack, setStack] = useState<DocRef[]>([]);
  const [rev, setRev] = useState(0);
  const { route, go } = useNav();
  const dirty = useRef(false);
  const changed = useCallback(() => { dirty.current = true; }, []);
  const open = useCallback((ref: DocRef) => setStack((s) => [...s.filter((x) => !(x.kind === ref.kind && x.no === ref.no)), ref].slice(-4)), []);
  const closeAll = useCallback(() => setStack([]), []);
  const top = stack[stack.length - 1];
  return (
    <DocContext.Provider value={open}>
      <ChangedContext.Provider value={changed}>
       <CloseAllContext.Provider value={closeAll}>
        <div key={rev}>{children}</div>
        {top && <DocDrawer key={`${top.kind}-${top.no}`} me={me} doc={top} onClose={() => {
          setStack((s) => s.slice(0, -1));
          if (stack.length <= 1) {
            if (route.query.doc) { const { doc: _doc, ...rest } = route.query; void _doc; go(route.to, rest); } // closing must not reopen it from the URL
            if (dirty.current) { dirty.current = false; setRev((r) => r + 1); }
          }
        }} />}
       </CloseAllContext.Provider>
      </ChangedContext.Provider>
    </DocContext.Provider>
  );
}

/** A document number that opens the document. */
export function DocLink({ kind, no, children }: { kind: DocRef['kind']; no: string | null | undefined; children?: ReactNode }) {
  const open = useDoc();
  if (!no) return <span className="text-faint">-</span>;
  return <button type="button" onClick={(e) => { e.stopPropagation(); open({ kind, no }); }} className="font-semibold text-accent hover:underline">{children ?? no}</button>;
}

// ---------------------------------------------------------------- SAP messages + the check / confirm / create button

export function Messages({ list }: { list?: { type: string; text: string }[] }) {
  if (!list?.length) return null;
  return (
    <ul className="space-y-1">
      {list.map((m, i) => (
        <li key={i} className={cx('flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[13px]', m.type === 'E' || m.type === 'A' ? 'bg-bad/10 text-bad' : m.type === 'W' ? 'bg-warn/10 text-warn' : 'bg-good/10 text-good')}>
          {m.type === 'E' || m.type === 'A' ? <XCircle size={15} className="mt-0.5 shrink-0" /> : m.type === 'W' ? <AlertTriangle size={15} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={15} className="mt-0.5 shrink-0" />}
          <span>{m.text}</span>
        </li>
      ))}
    </ul>
  );
}

const roleOf: Record<string, string> = {
  CREATE_SO: 'operator', CHANGE_SO: 'operator', CREATE_DELIVERY: 'operator', POST_GI: 'operator', REVERSE_GI: 'operator', DELETE_DELIVERY: 'operator', CREATE_BILLING: 'finance',
  CANCEL_BILLING: 'finance', CREATE_MEMO: 'finance', BILL_MEMO: 'finance', CREATE_STO: 'operator', CHANGE_STO: 'operator', STO_DELIVERY: 'operator', STO_DELETE_DELIVERY: 'operator',
  STO_GI: 'operator', STO_REVERSE_GI: 'operator', STO_INVOICE: 'finance', STO_RECEIVE: 'operator', APPROVE: 'finance', RECEIVE_RETURN: 'operator',
};
export const can = (me: Me, action: string) => me.roles.includes('admin') || me.roles.includes(roleOf[action] || 'operator') || (action === 'CREATE_BILLING' && me.roles.includes('operator'));

/**
 * One SAP action. `why` = the reason it is not possible yet (shown instead of the button). `reason` = ask for a reason
 * in the confirm dialog (reversals, cancellations). `doc` may be a function so a form's latest values are sent.
 */
export function SapAction({ me, action, doc, label, confirm, why, reason, danger, size = 'sm', onDone, extra }: {
  me: Me; action: string; doc: Record<string, unknown> | (() => Record<string, unknown>); label: string; confirm: string; why?: string | false; reason?: boolean; danger?: boolean;
  size?: 'sm' | 'md'; onDone?: (r: DocResult) => void; extra?: ReactNode;
}) {
  const toast = useToast();
  const changed = useContext(ChangedContext);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<'' | 'check' | 'post'>('');
  const [result, setResult] = useState<DocResult | null>(null);
  const [why2, setWhy2] = useState('');
  const key = useRef('');
  const body = () => ({ ...(typeof doc === 'function' ? doc() : doc), ...(reason ? { reason: why2 } : {}) });
  const allowed = can(me, action === 'CHANGE_SO' && (doc as Record<string, unknown>).billingBlock === '' ? 'APPROVE' : action);
  if (why) return <span className="inline-flex items-center gap-1 text-2xs text-muted"><Info size={12} /> {why}</span>;
  if (!allowed) return <span className="inline-flex items-center gap-1 text-2xs text-muted" title={`Needs the ${roleOf[action] || 'operator'} role`}><ShieldCheck size={12} /> {label}: needs the {roleOf[action] || 'operator'} role</span>;
  const run = async (testRun: boolean) => {
    setBusy(testRun ? 'check' : 'post');
    try {
      if (!testRun && !key.current) key.current = newKey();
      const r = await api.sapDoc(action, body(), testRun ? newKey() : key.current, testRun);
      setResult(r);
      if (!testRun && r.ok) {
        toast('ok', r.messages?.find((m) => m.type === 'S')?.text || `${label}: done`);
        setOpen(false); key.current = '';
        changed();
        onDone?.(r);
      } else if (!testRun && !r.ok) key.current = ''; // refused: a corrected retry is a new request
    } catch (e) {
      setResult({ ref: '1', ok: false, messages: [{ type: 'E', text: e instanceof Error ? e.message : String(e) }] });
    } finally { setBusy(''); }
  };
  return (
    <>
      <Button size={size} variant={danger ? 'danger' : 'primary'} onClick={() => { setResult(null); setWhy2(''); key.current = ''; setOpen(true); }}>{label}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={label} width={560}>
        <div className="space-y-3">
          <p className="text-[13px]">{confirm}</p>
          {extra}
          {reason && (
            <Field label="Reason" required hint="Kept in the audit trail.">
              <textarea className={textareaCls} rows={2} value={why2} onChange={(e) => setWhy2(e.target.value)} placeholder="Why is this needed?" />
            </Field>
          )}
          {result && <div className="space-y-1.5"><p className="text-2xs font-bold uppercase tracking-wide text-muted">{result.ok ? 'SAP says' : 'SAP refused'}</p><Messages list={result.messages} /></div>}
          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt3 pt-3">
            <Button size="md" variant="secondary" busy={busy === 'check'} disabled={!!busy || (reason && why2.trim().length < 5)} onClick={() => run(true)}>Check in SAP</Button>
            <Button size="md" posts variant={danger ? 'danger' : 'primary'} busy={busy === 'post'} disabled={!!busy || (reason && why2.trim().length < 5)} onClick={() => run(false)}>{danger ? label : `${label} in SAP`}</Button>
          </div>
          <p className="text-2xs text-faint">&quot;Check in SAP&quot; runs SAP&apos;s own checks without saving. The second button posts a real document{me.demo ? ' (demo data now)' : ''}.</p>
        </div>
      </Modal>
    </>
  );
}

// ---------------------------------------------------------------- step checklist (done / next / to do)

export function Steps({ steps, children }: { steps: { key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }[]; children?: (key: string) => ReactNode }) {
  const done = steps.filter((s) => s.state === 'done').length;
  return (
    <div>
      <p className="mb-2 text-2xs font-bold uppercase tracking-wide text-muted">Where this document is · {done}/{steps.length} done</p>
      <ol className="space-y-1.5">
        {steps.map((s) => (
          <li key={s.key} className={cx('flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2', s.state === 'done' ? 'border-good/30 bg-good/5' : s.state === 'active' ? 'border-accent/40 bg-accent/5' : 'border-line bg-panel')}>
            {s.state === 'done' ? <CheckCircle2 size={18} className="text-good" /> : s.state === 'active' ? <CircleDot size={18} className="text-accent" /> : <Circle size={18} className="text-faint" />}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold">{s.label}</p>
              <p className="truncate text-2xs text-muted">{s.detail.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (d) => day(d))}</p>
            </div>
            {children?.(s.key)}
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------- the drawer

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0"><p className="text-2xs font-bold uppercase tracking-wide text-muted">{label}</p><div className="truncate text-[13px] font-semibold">{children || '-'}</div></div>
);
const STATUS_TONE: Record<string, 'good' | 'warn' | 'bad' | 'info' | 'muted'> = {
  DELIVERED: 'good', BILLED: 'good', COMPLETED: 'good', GOODS_ISSUED: 'info', CONFIRMED: 'info', RELEASED: 'info', IN_TRANSIT: 'info', PARTIAL: 'warn', PART_CONFIRMED: 'warn',
  UNCONFIRMED: 'bad', APPROVAL: 'warn', PICKED: 'warn', DELIVERY_CREATED: 'warn', OPEN: 'muted', PARTIALLY_RECEIVED: 'warn', DELETED: 'muted', CANCELLED: 'bad', ACTIVE: 'good',
  AWAITING_RETURN: 'warn', PART_RECEIVED: 'warn', TO_CREDIT: 'info', CREDITED: 'good',
};
export const StatusBadge = ({ s }: { s: string }) => <Badge tone={STATUS_TONE[s] || 'muted'}>{String(s || '-').replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase())}</Badge>;
const TITLE: Record<DocRef['kind'], string> = { sales: 'Sales document', delivery: 'Outbound delivery', billing: 'Billing document', sto: 'Stock transport order' };
const CATEGORY: Record<string, string> = { ORDER: 'Sales order', CREDIT_REQ: 'Credit memo request', DEBIT_REQ: 'Debit memo request', RETURN: 'Return order' };

function DocDrawer({ me, doc, onClose }: { me: Me; doc: DocRef; onClose: () => void }) {
  const { data, error, loading, reload } = useLoad<AnyDoc | Sto>(() => (doc.kind === 'sto' ? api.sto(doc.no).then((r) => r.sto) : api.document(doc.kind, doc.no)), [doc.kind, doc.no]);
  const sub = doc.kind === 'sales' && data ? CATEGORY[(data as AnyDoc).category] || 'Sales document' : TITLE[doc.kind];
  return (
    <Sheet open onClose={onClose} wide title={`${sub} ${doc.no}`} subtitle={me.demo ? 'Demo data - the same screen reads SAP once ZMT_O2C_SRV is live' : `Live from SAP ${me.system}`}>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton rows={5} />}
      {data && doc.kind === 'sales' && <SalesDoc me={me} d={data as AnyDoc} reload={reload} />}
      {data && doc.kind === 'delivery' && <DeliveryDoc me={me} d={data as AnyDoc} reload={reload} />}
      {data && doc.kind === 'billing' && <BillingDoc me={me} d={data as AnyDoc} reload={reload} />}
      {data && doc.kind === 'sto' && <StoDoc me={me} t={data as Sto} reload={reload} />}
    </Sheet>
  );
}

// ---------------------------------------------------------------- sales document

function SalesDoc({ me, d, reload }: { me: Me; d: AnyDoc; reload: () => void }) {
  // credit position of the customer, loaded only for a credit-blocked order: the release is decided on these numbers
  const creditLoad = useLoad<CreditExposure | null>(() => (d.creditBlocked && d.soldTo ? api.credit(d.soldTo) : Promise.resolve(null)), [d.creditBlocked, d.soldTo]);
  const credit = creditLoad.data;
  const [tab, setTab] = useState<'items' | 'flow' | 'change'>('items');
  const rej = useNames('rejectionReason');
  const otypes = useNames('orderType');
  const dblk = useNames('deliveryBlock');
  const reasons = useNames('orderReason');
  const plants = useNames('plant');
  const isMemo = d.category && d.category !== 'ORDER';
  const delivered = d.deliveredQty > 0;
  if (d.category === 'RETURN') return <ReturnDoc me={me} d={d} reload={reload} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge s={d.status} />
        {d.creditBlocked && <Badge tone="bad">Credit block</Badge>}
        {d.deliveryBlock && <Badge tone="bad">Delivery block: {named(dblk[d.deliveryBlock], d.deliveryBlock)}</Badge>}
        {d.billingBlock && <Badge tone="warn">Billing block {d.billingBlock} - waiting for approval</Badge>}
        {d.createdInApp && <Badge tone="muted">Created in app by {d.createdInApp}</Badge>}
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-panel p-4 sm:grid-cols-4">
        <Fact label="Sold-to"><Named name={d.soldToName} code={d.soldTo} /></Fact>
        <Fact label="Ship-to"><Named name={d.shipToName} code={d.shipTo} /></Fact>
        <Fact label="Customer PO">{d.customerPo}{d.poValidTo ? <span className="text-faint"> · valid to {day(d.poValidTo)}</span> : null}</Fact>
        <Fact label="Document type"><Named name={otypes[d.orderType]} code={d.orderType} /></Fact>
        <Fact label="Created">{day(d.createdOn)}</Fact>
        <Fact label="Net value">{inr(d.netValue, true)}</Fact>
        <Fact label="Tax (GST)">{inr(d.tax, true)}</Fact>
        {isMemo ? <Fact label="Order reason"><Named name={reasons[d.orderReason]} code={d.orderReason} /></Fact> : <Fact label="Source">{d.source}</Fact>}
        {isMemo && <Fact label="Reference invoice"><DocLink kind="billing" no={d.referenceDoc} /></Fact>}
      </div>

      {!isMemo && d.creditBlocked && (creditLoad.error ? <ErrorBox text={creditLoad.error} /> : credit ? <CreditPanel c={credit} current={d.salesOrder} /> : <ListSkeleton rows={2} />)}

      <div className="flex flex-wrap gap-2">
        {isMemo && d.billingBlock && (
          <SapAction me={me} action="CHANGE_SO" doc={{ salesOrder: d.salesOrder, billingBlock: '' }} label="Approve (release billing block)"
            why={d.createdInApp === me.email ? 'You created this request - a second person approves it' : false}
            confirm={`Approve ${CATEGORY[d.category].toLowerCase()} ${d.salesOrder} for ${inr(d.netValue, true)}? The billing block ${d.billingBlock} is removed and the memo can be billed.`} onDone={reload} />
        )}
        {isMemo && !d.billingBlock && !d.billingDoc && (
          <SapAction me={me} action="BILL_MEMO" doc={{ salesOrder: d.salesOrder }} label={d.category === 'DEBIT_REQ' ? 'Create debit memo' : 'Create credit memo'}
            confirm={`Bill ${d.salesOrder}: a ${d.category === 'DEBIT_REQ' ? 'debit' : 'credit'} memo with IRN is posted to the customer account.`} onDone={reload} />
        )}
        {!isMemo && d.creditBlocked && (
          <SapAction me={me} action="CHANGE_SO" doc={{ salesOrder: d.salesOrder, releaseCredit: true, expectedEtag: d.etag }} label="Release credit block"
            confirm={`Release the credit block on order ${d.salesOrder} (${inr(d.netValue, true)}) for ${named(d.soldToName, d.soldTo)}?${credit ? ` Exposure ${inr(credit.totals.exposure, true)}${credit.limit !== null ? ` against a limit of ${inr(credit.limit, true)} (${credit.headroom! < 0 ? `${inr(-credit.headroom!, true)} over` : `${inr(credit.headroom!, true)} headroom`})` : ''}.` : ''} Finance decision, kept in the audit trail.`} onDone={reload} />
        )}
        {!isMemo && d.deliveryBlock && (
          <SapAction me={me} action="CHANGE_SO" doc={{ salesOrder: d.salesOrder, deliveryBlock: '', expectedEtag: d.etag }} label="Remove delivery block"
            confirm={`Remove delivery block ${named(dblk[d.deliveryBlock], d.deliveryBlock)} from order ${d.salesOrder}? The order can then be delivered.`} onDone={reload} />
        )}
      </div>

      <Tabs tabs={[{ id: 'items', label: `Items (${d.items.length})` }, ...(isMemo ? [] : [{ id: 'flow' as const, label: 'Document flow' }]), ...(!isMemo && d.status !== 'DELIVERED' ? [{ id: 'change' as const, label: 'Change order' }] : [])]} value={tab} onChange={setTab} />
      {tab === 'items' && (
        <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Item', 'Material', 'Plant', 'Ordered', 'Confirmed', 'Delivered', 'Price', 'Net value', 'Requested', 'Status'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {d.items.map((i) => (
                <tr key={i.item} className={cx(i.rejection && 'opacity-60')}>
                  <td className="px-3 py-2">{Number(i.item)}</td>
                  <td className="px-3 py-2"><Named name={i.materialText} code={i.material} /></td>
                  <td className="px-3 py-2"><Named name={plants[i.plant]} code={i.plant} /></td>
                  <td className="num px-3 py-2">{qty(i.qty)} {i.uom}</td>
                  <td className={cx('num px-3 py-2', i.confirmedQty < i.qty && !i.rejection && 'font-bold text-warn')}>{qty(i.confirmedQty)}</td>
                  <td className="num px-3 py-2">{qty(i.deliveredQty)}</td>
                  <td className="num px-3 py-2">{inr(i.unitPrice, true)}</td>
                  <td className="num px-3 py-2">{inr(i.netValue, true)}</td>
                  <td className="px-3 py-2">{day(i.requestedDate)}</td>
                  <td className="px-3 py-2">{isMemo ? (d.billingDoc ? <Badge tone="good">Billed</Badge> : <Badge tone="warn">To bill</Badge>) : i.rejection ? <Badge tone="muted">Rejected: {named(rej[i.rejection], i.rejection)}</Badge> : i.openQty ? <Badge tone="info">Open {qty(i.openQty)}</Badge> : <Badge tone="good">Done</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === 'flow' && (
        <div className="space-y-2 rounded-2xl border border-line bg-panel p-4 text-[13px]">
          <p className="flex items-center gap-2"><FileText size={15} className="text-accent" /> Sales order <b>{d.salesOrder}</b></p>
          {(d.deliveries || []).length === 0 && <p className="pl-6 text-muted">No delivery yet.</p>}
          {(d.deliveries || []).map((x: AnyDoc) => (
            <p key={x.delivery} className="flex flex-wrap items-center gap-2 pl-6"><Truck size={14} className="text-faint" /> Delivery <DocLink kind="delivery" no={x.delivery} /> · {day(x.createdOn)} · {x.billed ? <Badge tone="good">Billed</Badge> : x.goodsIssued ? <Badge tone="info">Goods issued</Badge> : <Badge tone="warn">Goods issue pending</Badge>}</p>
          ))}
          {(d.invoices || []).map((x: AnyDoc) => (
            <p key={x.billingDoc} className="flex flex-wrap items-center gap-2 pl-12"><FileText size={14} className="text-faint" /> Invoice <DocLink kind="billing" no={x.billingDoc} /> · {day(x.billingDate)} · {inr(x.netValue, true)} {x.cancelled && <Badge tone="bad">Cancelled</Badge>}</p>
          ))}
        </div>
      )}
      {tab === 'change' && <ChangeOrder me={me} d={d} delivered={delivered} reload={reload} rejectNames={rej} />}
    </div>
  );
}

function ChangeOrder({ me, d, reload, rejectNames }: { me: Me; d: AnyDoc; delivered: boolean; reload: () => void; rejectNames: Record<string, string> }) {
  const live = d.items.filter((i) => !i.rejection);
  const [edits, setEdits] = useState<Record<string, { qty?: string; reject?: string; date?: string }>>({});
  const [po, setPo] = useState<string>(d.customerPo || '');
  const [validTo, setValidTo] = useState<string>(d.poValidTo || '');
  const set = (item: string, k: 'qty' | 'reject' | 'date', v: string) => setEdits((e) => ({ ...e, [item]: { ...e[item], [k]: v } }));
  const body = () => {
    const items = Object.entries(edits).map(([item, e]) => ({ item, ...(e.qty ? { qty: Number(e.qty) } : {}), ...(e.reject ? { reject: e.reject } : {}), ...(e.date ? { requestedDate: e.date } : {}) }))
      .filter((x) => Object.keys(x).length > 1);
    return { salesOrder: d.salesOrder, expectedEtag: d.etag, items, ...(po !== (d.customerPo || '') ? { customerPo: po } : {}), ...(validTo !== (d.poValidTo || '') ? { poValidTo: validTo } : {}) };
  };
  const changed = Object.values(edits).some((e) => e.qty || e.reject || e.date) || po !== (d.customerPo || '') || validTo !== (d.poValidTo || '');
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-panel p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Customer PO"><input className={inputCls} value={po} onChange={(e) => setPo(e.target.value)} maxLength={35} /></Field>
        <Field label="PO valid to" hint="Retailer PO expiry - drives the expiry alerts"><input type="date" className={inputCls} value={validTo} onChange={(e) => setValidTo(e.target.value)} /></Field>
      </div>
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Item', 'Material', 'Quantity', 'New quantity', 'New date', 'Reject with reason'].map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-bold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {live.map((i) => (
              <tr key={i.item}>
                <td className="px-2 py-2">{Number(i.item)}</td>
                <td className="px-2 py-2"><Named name={i.materialText} code={i.material} /></td>
                <td className="num px-2 py-2">{qty(i.qty)} (delivered {qty(i.deliveredQty)})</td>
                <td className="px-2 py-2"><input type="number" min={i.deliveredQty} className={cx(inputCls, 'w-24')} value={edits[i.item]?.qty || ''} onChange={(e) => set(i.item, 'qty', e.target.value)} placeholder={String(i.qty)} /></td>
                <td className="px-2 py-2"><input type="date" className={cx(inputCls, 'w-36')} value={edits[i.item]?.date || ''} onChange={(e) => set(i.item, 'date', e.target.value)} /></td>
                <td className="px-2 py-2">
                  <select className={cx(inputCls, 'w-56')} value={edits[i.item]?.reject || ''} disabled={i.deliveredQty > 0} onChange={(e) => set(i.item, 'reject', e.target.value)} title={i.deliveredQty > 0 ? 'Partly delivered - reduce the quantity instead' : ''}>
                    <option value="">Keep</option>
                    {Object.entries(rejectNames).map(([c, t]) => <option key={c} value={c}>{named(t, c)}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end">
        <SapAction me={me} action="CHANGE_SO" doc={body} label="Save changes" why={!changed && 'Change a field above first'} size="md"
          confirm={`Save the changes to order ${d.salesOrder} in SAP (BAPI_SALESORDER_CHANGE). If someone changed the order meanwhile, SAP refuses and you reload.`} onDone={() => { setEdits({}); reload(); }} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- delivery

function DeliveryDoc({ me, d, reload }: { me: Me; d: AnyDoc; reload: () => void }) {
  const plants = useNames('plant');
  const steps = [
    { key: 'PICK', label: 'Picked with batch', state: 'done' as const, detail: `${d.items.length} lines, batches by the batch selection rules` },
    { key: 'GI', label: 'Goods issue (601)', state: d.goodsIssued ? 'done' as const : 'active' as const, detail: d.goodsIssued ? `${d.materialDoc || ''} on ${day(d.goodsIssueDate)}` : 'Post when the truck is loaded' },
    { key: 'ASN', label: 'ASN & DC appointment', state: d.asn ? 'done' as const : d.goodsIssued ? 'active' as const : 'todo' as const, detail: d.asn ? `${d.asn.id} · ${d.asn.status}${d.asn.appointmentAt ? ` · slot ${day(d.asn.appointmentAt)}` : ''}` : 'Send to the retailer after goods issue' },
    { key: 'BILL', label: 'Invoice + IRN', state: d.billed ? 'done' as const : d.goodsIssued ? 'active' as const : 'todo' as const, detail: d.billed ? `${d.billingDoc || 'billed'}` : 'After goods issue' },
    { key: 'GRN', label: 'GRN at retailer', state: d.asn?.grn ? 'done' as const : 'todo' as const, detail: d.asn?.grn ? `GRN ${d.asn.grn.no}${d.asn.grn.shortQty ? ` · short ${d.asn.grn.shortQty}` : ''}` : 'Recorded on the ASN' },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2"><StatusBadge s={d.status} /></div>
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-panel p-4 sm:grid-cols-4">
        <Fact label="Ship-to"><Named name={d.shipToName} code={d.shipTo} /></Fact>
        <Fact label="Sold-to"><Named name={d.soldToName} code={d.soldTo} /></Fact>
        <Fact label="Plant"><Named name={plants[d.plant]} code={d.plant} /></Fact>
        <Fact label="Customer PO">{d.customerPo}</Fact>
        <Fact label="Created">{day(d.createdOn)}</Fact>
        <Fact label="Quantity">{qty(d.totalQty)} CS</Fact>
        <Fact label="Gross weight">{qty(d.weightKg)} kg</Fact>
        <Fact label="Sales orders"><span className="flex flex-wrap gap-1">{(d.salesOrders || []).map((s: string) => <DocLink key={s} kind="sales" no={s} />)}</span></Fact>
      </div>
      <Steps steps={steps}>
        {(k) => (
          <>
            {k === 'GI' && !d.goodsIssued && <SapAction me={me} action="POST_GI" doc={{ delivery: d.delivery }} label="Post goods issue" confirm={`Post goods issue for delivery ${d.delivery}? Stock leaves plant ${named(plants[d.plant], d.plant)}.`} onDone={reload} />}
            {k === 'GI' && d.goodsIssued && <SapAction me={me} action="REVERSE_GI" doc={{ delivery: d.delivery }} label="Reverse goods issue" reason danger why={d.billed && 'Cancel the invoice first'} confirm={`Reverse the goods issue of ${d.delivery} (movement 602)? Stock returns to the plant.`} onDone={reload} />}
            {k === 'BILL' && d.goodsIssued && !d.billed && <SapAction me={me} action="CREATE_BILLING" doc={{ deliveries: [d.delivery] }} label="Create invoice" confirm={`Create the invoice for delivery ${d.delivery}? IRN is generated by the GSP.`} onDone={reload} />}
            {k === 'BILL' && d.billed && d.billingDoc && <DocLink kind="billing" no={d.billingDoc}>Open invoice</DocLink>}
          </>
        )}
      </Steps>
      {!d.goodsIssued && (
        <div className="flex justify-end"><SapAction me={me} action="DELETE_DELIVERY" doc={{ delivery: d.delivery }} label="Delete delivery" reason danger confirm={`Delete delivery ${d.delivery}? The order lines become open again and the batches are released.`} onDone={reload} /></div>
      )}
      <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
        <table className="w-full text-left text-[13px]">
          <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Item', 'Material', 'EAN', 'Quantity', 'Batch', 'Mfg date', 'Expiry', 'MRP', 'Order'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {d.items.map((i) => (
              <tr key={i.item}>
                <td className="px-3 py-2">{Number(i.item)}</td><td className="px-3 py-2"><Named name={i.materialText} code={i.material} /></td><td className="px-3 py-2 font-mono text-2xs">{i.ean}</td>
                <td className="num px-3 py-2">{qty(i.qty)} {i.uom}</td><td className="px-3 py-2 font-mono text-2xs">{i.batch || '-'}</td><td className="px-3 py-2">{day(i.mfgDate)}</td><td className="px-3 py-2">{day(i.expiryDate)}</td>
                <td className="num px-3 py-2">{i.mrp ? inr(i.mrp, true) : '-'}</td><td className="px-3 py-2"><DocLink kind="sales" no={i.salesOrder} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- customer return (with reference to an invoice)

const STEP_ICON = { done: <CheckCircle2 size={16} className="text-good" />, active: <CircleDot size={16} className="text-accent" />, todo: <Circle size={16} className="text-faint" /> };

/** Return order: invoice reference, goods receipt, four-eyes approval of the credit, credit only for what came back. */
function ReturnDoc({ me, d, reload }: { me: Me; d: AnyDoc; reload: () => void }) {
  const reasons = useNames('orderReason');
  const plants = useNames('plant');
  const live = d.items.filter((i) => !i.rejection);
  const total = live.reduce((a, i) => a + i.qty, 0);
  const rcv = live.reduce((a, i) => a + (i.receivedQty || 0), 0);
  const cr = live.reduce((a, i) => a + (i.creditedQty || 0), 0);
  const toCredit = rcv - cr;
  const steps: { label: string; state: keyof typeof STEP_ICON; detail: string }[] = [
    { label: 'Return order', state: 'done', detail: `Against invoice ${d.referenceDoc}` },
    { label: 'Goods received', state: rcv >= total ? 'done' : 'active', detail: `${qty(rcv)} of ${qty(total)} cases` },
    { label: 'Credit approved', state: !d.billingBlock ? 'done' : rcv > 0 ? 'active' : 'todo', detail: d.billingBlock ? 'Second person (finance)' : 'Billing block released' },
    { label: 'Credit note', state: cr >= total ? 'done' : cr > 0 || (toCredit > 0 && !d.billingBlock) ? 'active' : 'todo', detail: cr ? `${qty(cr)} cases credited` : 'For the cases received' },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge s={d.status} />
        {d.billingBlock && <Badge tone="warn">Billing block {d.billingBlock} - credit waits for approval</Badge>}
        {d.createdInApp && <Badge tone="muted">Created in app by {d.createdInApp}</Badge>}
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Return progress">
        {steps.map((s) => (
          <li key={s.label} className={cx('flex items-start gap-2 rounded-xl border p-2.5', s.state === 'active' ? 'border-accent/50 bg-accent/5' : 'border-line bg-panel')}>
            <span className="mt-0.5 shrink-0">{STEP_ICON[s.state]}</span>
            <span className="min-w-0"><span className="block text-[13px] font-bold">{s.label}</span><span className="block text-2xs text-muted">{s.detail}</span></span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-panel p-4 sm:grid-cols-4">
        <Fact label="Customer"><Named name={d.soldToName} code={d.soldTo} /></Fact>
        <Fact label="Reference invoice"><DocLink kind="billing" no={d.referenceDoc} /></Fact>
        <Fact label="Return reason"><Named name={reasons[d.orderReason]} code={d.orderReason} /></Fact>
        <Fact label="Retailer reference">{d.customerPo}</Fact>
        <Fact label="Created">{day(d.createdOn)}</Fact>
        <Fact label="Return value (net)">{inr(d.netValue, true)}</Fact>
        <Fact label="Received">{qty(rcv)} / {qty(total)} CS</Fact>
        <Fact label="Credited">{qty(cr)} CS</Fact>
      </div>

      <div className="flex flex-wrap gap-2">
        {rcv < total && <ReceiveReturn me={me} d={d} reload={reload} />}
        {d.billingBlock && (
          <SapAction me={me} action="CHANGE_SO" doc={{ salesOrder: d.salesOrder, billingBlock: '' }} label="Approve the credit"
            why={d.createdInApp === me.email ? 'You created this return - a second person approves the credit' : false}
            confirm={`Approve the credit for return ${d.salesOrder} (${inr(d.netValue, true)} if everything comes back)? The billing block ${d.billingBlock} is removed; the credit note is still only for the cases received.`} onDone={reload} />
        )}
        {!d.billingBlock && toCredit > 0 && (
          <SapAction me={me} action="BILL_MEMO" doc={{ salesOrder: d.salesOrder }} label={`Create returns credit (${qty(toCredit)} CS)`}
            confirm={`Credit ${qty(toCredit)} received cases of return ${d.salesOrder} against invoice ${d.referenceDoc}: a returns credit with IRN is posted to the customer account.`} onDone={reload} />
        )}
        {rcv === 0 && !d.billingBlock && <span className="inline-flex items-center gap-1 text-2xs text-muted"><Info size={12} /> The credit follows the goods receipt</span>}
      </div>

      <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
        <table className="w-full text-left text-[13px]">
          <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Item', 'Product', 'Batch', 'Invoice item', 'Plant', 'Return qty', 'Received', 'Credited', 'Price', 'Net value'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {d.items.map((i) => (
              <tr key={i.item} className={cx(i.rejection && 'opacity-60')}>
                <td className="px-3 py-2">{Number(i.item)}</td>
                <td className="px-3 py-2"><Named name={i.materialText} code={i.material} /></td>
                <td className="px-3 py-2 font-mono text-2xs">{i.batch || '-'}</td>
                <td className="px-3 py-2">{i.refItem ? Number(i.refItem) : '-'}</td>
                <td className="px-3 py-2"><Named name={plants[i.plant]} code={i.plant} /></td>
                <td className="num px-3 py-2">{qty(i.qty)} {i.uom}</td>
                <td className={cx('num px-3 py-2', (i.receivedQty || 0) < i.qty && 'text-warn')}>{qty(i.receivedQty)}</td>
                <td className="num px-3 py-2">{qty(i.creditedQty)}</td>
                <td className="num px-3 py-2">{inr(i.unitPrice, true)}</td>
                <td className="num px-3 py-2">{inr(i.netValue, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {((d.returnDeliveries || []).length > 0 || (d.invoices || []).length > 0) && (
        <div className="space-y-2 rounded-2xl border border-line bg-panel p-4 text-[13px]">
          <p className="text-2xs font-bold uppercase tracking-wide text-muted">Goods receipts and credits</p>
          {(d.returnDeliveries || []).map((x: AnyDoc) => (
            <p key={x.delivery} className="flex flex-wrap items-center gap-2"><Truck size={14} className="text-faint" /> Returns delivery <b>{x.delivery}</b> · {day(x.date)} · {qty(x.qty)} CS into storage location {x.storageLocation} (blocked returns stock) · material document {x.materialDoc}</p>
          ))}
          {(d.invoices || []).map((x: AnyDoc) => (
            <p key={x.billingDoc} className="flex flex-wrap items-center gap-2"><FileText size={14} className="text-faint" /> Returns credit <DocLink kind="billing" no={x.billingDoc} /> · {day(x.billingDate)} · {inr(x.netValue, true)} {x.cancelled && <Badge tone="bad">Cancelled</Badge>}</p>
          ))}
        </div>
      )}
    </div>
  );
}

/** Returns delivery + goods receipt: the user enters what physically arrived (defaults to what is still open). */
function ReceiveReturn({ me, d, reload }: { me: Me; d: AnyDoc; reload: () => void }) {
  const open = d.items.filter((i) => !i.rejection && i.qty - (i.receivedQty || 0) > 0);
  const [got, setGot] = useState<Record<string, string>>(() => Object.fromEntries(open.map((i) => [i.item, String(i.qty - (i.receivedQty || 0))])));
  return (
    <SapAction me={me} action="RECEIVE_RETURN" label="Receive returned goods"
      doc={() => ({ salesOrder: d.salesOrder, lines: open.map((i) => ({ item: i.item, qty: Number(got[i.item]) || 0 })) })}
      confirm={`Post the goods receipt for return ${d.salesOrder}: SAP creates the returns delivery and books the cases into blocked returns stock (movement 651). Enter what physically arrived - the credit will be for these cases.`}
      extra={(
        <div className="space-y-2 rounded-xl border border-line p-3">
          {open.map((i) => (
            <label key={i.item} className="flex items-center justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate"><Named name={i.materialText} code={i.material} /> <span className="text-faint">· open {qty(i.qty - (i.receivedQty || 0))} {i.uom}</span></span>
              <input type="number" min={0} max={i.qty - (i.receivedQty || 0)} className={cx('h-9 w-24 shrink-0', inputBase)} value={got[i.item] ?? ''} onChange={(e) => setGot((g) => ({ ...g, [i.item]: e.target.value }))} aria-label={`Cases received for item ${Number(i.item)}`} />
            </label>
          ))}
        </div>
      )}
      onDone={reload} />
  );
}

// ---------------------------------------------------------------- billing document

function BillingDoc({ me, d, reload }: { me: Me; d: AnyDoc; reload: () => void }) {
  const types = useNames('billingType');
  const closeAll = useContext(CloseAllContext);
  const { go } = useNav();
  const returnable = d.billingType === 'ZBI1' && !d.cancelled && (d.items || []).length > 0;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {d.cancelled ? <Badge tone="bad">Cancelled by {d.cancellationDoc}</Badge> : <Badge tone="good">Active</Badge>}
        {d.cancels && <Badge tone="muted">Cancels {d.cancels}</Badge>}
        {d.billingType === 'ZBRE' && d.reference && <span className="inline-flex items-center gap-1 text-2xs text-muted">Returns credit against invoice <DocLink kind="billing" no={d.reference} /></span>}
        {d.cleared ? <Badge tone="good">Paid (cleared)</Badge> : d.openAmount ? <Badge tone="warn">Open {inr(d.openAmount, true)} · due {day(d.dueDate)}</Badge> : null}
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-panel p-4 sm:grid-cols-4">
        <Fact label="Billing type"><Named name={types[d.billingType]} code={d.billingType} /></Fact>
        <Fact label="Payer"><Named name={d.payerName} code={d.payer} /></Fact>
        <Fact label="Date">{day(d.billingDate)}</Fact>
        <Fact label="Customer PO">{d.customerPo}</Fact>
        <Fact label="Net value">{inr(d.netValue, true)}</Fact>
        <Fact label="GST">{inr(d.tax, true)}</Fact>
        <Fact label="Gross">{inr((d.netValue || 0) + (d.tax || 0), true)}</Fact>
        <Fact label="Accounting doc">{d.accountingDoc}</Fact>
      </div>
      <div className="rounded-2xl border border-line bg-panel p-4">
        <p className="mb-2 text-2xs font-bold uppercase tracking-wide text-muted">GST compliance</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Fact label="E-invoice (IRN)">{d.irnStatus === 'GENERATED' ? <span className="text-good">Generated {day(d.ackDate)}</span> : d.irnStatus === 'PENDING' ? <span className="text-bad">Pending - report within 30 days</span> : 'Not required'}</Fact>
          <Fact label="E-way bill">{d.ewayBill ? <>{d.ewayBill} <span className="text-faint">· valid to {day(d.ewbValidTo)}</span></> : 'Not required / not issued'}</Fact>
          <Fact label="Distance">{d.distanceKm ? `${d.distanceKm} km (1 day per 200 km)` : '-'}</Fact>
        </div>
        {d.irn && <p className="mt-2 break-all font-mono text-2xs text-faint">IRN {d.irn}</p>}
      </div>
      {(d.returns || []).length > 0 && (
        <div className="space-y-1.5 rounded-2xl border border-line bg-panel p-4 text-[13px]">
          <p className="text-2xs font-bold uppercase tracking-wide text-muted">Returns against this invoice</p>
          {(d.returns as AnyDoc[]).map((x) => (
            <p key={x.salesOrder} className="flex flex-wrap items-center gap-2">Return <DocLink kind="sales" no={x.salesOrder} /> · {day(x.createdOn)} · {qty(x.qty)} CS <StatusBadge s={x.status} /></p>
          ))}
        </div>
      )}
      {!d.cancelled && d.billingType !== 'S1' && (
        <div className="flex flex-wrap justify-end gap-2">
          {returnable && can(me, 'CREATE_MEMO') && (
            <Button size="sm" onClick={() => { closeAll(); go('/sales-orders', { tab: 'create', type: 'RETURN', invoice: d.billingDoc }); }}>Return goods</Button>
          )}
          <SapAction me={me} action="CANCEL_BILLING" doc={{ billingDoc: d.billingDoc }} label="Cancel invoice" reason danger why={(d.cleared && 'Paid - reset the clearing in Finance first') || ((d.returns || []).length > 0 && 'A return refers to this invoice - settle the return first')}
            confirm={`Cancel ${d.billingDoc}? SAP posts a cancellation (S1) and the IRN must be cancelled within 24 hours (no active e-way bill may remain).`} onDone={reload} />
        </div>
      )}
      <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
        <table className="w-full text-left text-[13px]">
          <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Item', 'Material', 'HSN', 'Quantity', 'Batch', 'Price', 'Net', 'GST', 'Delivery', 'Order'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {d.items.map((i, k) => (
              <tr key={k}>
                <td className="px-3 py-2">{Number(i.item)}</td><td className="px-3 py-2"><Named name={i.materialText} code={i.material} /></td><td className="px-3 py-2 font-mono text-2xs">{i.hsn}</td>
                <td className="num px-3 py-2">{qty(i.qty)} {i.uom}</td><td className="px-3 py-2 font-mono text-2xs">{i.batch || '-'}</td><td className="num px-3 py-2">{inr(i.unitPrice, true)}</td>
                <td className="num px-3 py-2">{inr(i.netValue, true)}</td><td className="num px-3 py-2">{inr(i.tax, true)}</td><td className="px-3 py-2"><DocLink kind="delivery" no={i.delivery} /></td><td className="px-3 py-2"><DocLink kind="sales" no={i.salesOrder} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- stock transport order

export function StoDoc({ me, t, reload }: { me: Me; t: Sto; reload: () => void }) {
  const plants = useNames('plant');
  const [rec, setRec] = useState<Record<string, string>>({});
  const [closeShort, setCloseShort] = useState(false);
  const recBody = useMemo(() => () => ({ po: t.po, closeShort, items: t.items.filter((i) => i.inTransit > 0).map((i) => ({ item: i.item, qty: rec[i.item] !== undefined && rec[i.item] !== '' ? Number(rec[i.item]) : i.inTransit })).filter((x) => x.qty > 0) }), [t, rec, closeShort]);
  const from = named(plants[t.supplyingPlant], t.supplyingPlant);
  const to = named(plants[t.receivingPlant], t.receivingPlant);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge s={t.status} />
        <Badge tone="muted">{t.docType} · {t.gstTreatment === 'TAX_INVOICE' ? 'inter-state, tax invoice' : 'same state, delivery challan'}</Badge>
        {t.late && <Badge tone="bad">Late - expected {day(t.dueDate)}</Badge>}
        {t.transitLoss > 0 && <Badge tone="bad">Transit loss {qty(t.transitLoss)} {t.items[0]?.uom || ''}</Badge>}
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-panel p-4 sm:grid-cols-4">
        <Fact label="From (supplying)">{from}</Fact>
        <Fact label="To (receiving)">{to}</Fact>
        <Fact label="Created">{day(t.createdOn)}</Fact>
        <Fact label="Delivery date">{day(t.deliveryDate)}</Fact>
        <Fact label="Transfer value">{inr(t.netValue, true)}</Fact>
        <Fact label="Lead time">{t.leadTimeDays} days · {t.distanceKm} km</Fact>
        <Fact label="E-way bill">{t.ewayBill ? `${t.ewayBill} · to ${day(t.ewbValidTo)}` : t.ewbStatus === 'NOT_REQUIRED' ? 'Not required' : 'Pending'}</Fact>
        <Fact label="Expected arrival">{day(t.dueDate)}</Fact>
      </div>
      {t.status !== 'DELETED' && (
        <Steps steps={t.steps}>
          {(k) => (
            <>
              {k === 'DELIVERY' && !t.delivery && <SapAction me={me} action="STO_DELIVERY" doc={{ po: t.po }} label="Create delivery" confirm={`Create the replenishment delivery (NL) for STO ${t.po} at ${from}?`} onDone={reload} />}
              {k === 'DELIVERY' && t.delivery && !t.giDoc && <SapAction me={me} action="STO_DELETE_DELIVERY" doc={{ po: t.po }} label="Delete delivery" reason danger confirm={`Delete delivery ${t.delivery} of STO ${t.po}?`} onDone={reload} />}
              {k === 'GI' && t.delivery && !t.giDoc && <SapAction me={me} action="STO_GI" doc={{ po: t.po }} label="Post goods issue" confirm={`Post goods issue (641) for STO ${t.po}? Stock leaves ${from} and is in transit to ${to}.`} onDone={reload} />}
              {k === 'GI' && t.giDoc && t.status === 'IN_TRANSIT' && <SapAction me={me} action="STO_REVERSE_GI" doc={{ po: t.po }} label="Reverse" reason danger why={t.billingDoc ? 'Cancel the STO invoice first' : false} confirm={`Reverse the goods issue of STO ${t.po} (642)?`} onDone={reload} />}
              {k === 'INVOICE' && t.gstTreatment === 'TAX_INVOICE' && t.giDoc && !t.billingDoc && <SapAction me={me} action="STO_INVOICE" doc={{ po: t.po }} label="Create tax invoice" confirm={`Create the STO tax invoice (ZSTI) for ${t.po}: IRN${t.ewbStatus !== 'NOT_REQUIRED' ? ' and e-way bill' : ''} are generated.`} onDone={reload} />}
            </>
          )}
        </Steps>
      )}
      {['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(t.status) && (
        <div className="space-y-3 rounded-2xl border border-accent/30 bg-accent/5 p-4">
          <p className="text-sm font-bold">Goods receipt at {to}</p>
          <div className="space-y-2">
            {t.items.filter((i) => i.inTransit > 0).map((i) => (
              <div key={i.item} className="flex flex-wrap items-center gap-3 text-[13px]">
                <span className="min-w-0 flex-1"><Named name={i.materialText} code={i.material} /> <span className="text-faint">· in transit {qty(i.inTransit)} CS</span></span>
                <input type="number" min={0} max={i.inTransit} className={cx(inputCls, 'w-28')} placeholder={String(i.inTransit)} value={rec[i.item] ?? ''} onChange={(e) => setRec((r) => ({ ...r, [i.item]: e.target.value }))} aria-label={`Received quantity ${i.material}`} />
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={closeShort} onChange={(e) => setCloseShort(e.target.checked)} /> Close short - the rest is lost in transit (opens a claim task for finance)</label>
          <div className="flex justify-end">
            <SapAction me={me} action="STO_RECEIVE" doc={recBody} label="Post goods receipt" size="md" why={t.gstTreatment === 'TAX_INVOICE' && !t.billingDoc ? 'Create the STO tax invoice first' : false}
              confirm={`Post the goods receipt (101) for STO ${t.po} at ${to}${closeShort ? ' and close the rest as transit loss' : ''}?`} onDone={reload} />
          </div>
        </div>
      )}
      {t.status === 'OPEN' && (
        <div className="flex justify-end">
          <SapAction me={me} action="CHANGE_STO" doc={{ po: t.po, delete: true }} label="Delete STO" reason danger confirm={`Set the deletion flag on STO ${t.po}? Nothing has been delivered yet.`} onDone={reload} />
        </div>
      )}
      <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
        <table className="w-full text-left text-[13px]">
          <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Item', 'Material', 'Ordered', 'Issued', 'Received', 'In transit', 'Transfer price'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {t.items.map((i) => (
              <tr key={i.item}><td className="px-3 py-2">{Number(i.item)}</td><td className="px-3 py-2"><Named name={i.materialText} code={i.material} /></td><td className="num px-3 py-2">{qty(i.qty)}</td><td className="num px-3 py-2">{qty(i.issued)}</td><td className="num px-3 py-2">{qty(i.received)}</td><td className="num px-3 py-2">{qty(i.inTransit)}</td><td className="num px-3 py-2">{inr(i.transferPrice, true)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Credit position before a credit release (FD32 view): limit, what makes up the exposure, and the documents behind it. */
export function CreditPanel({ c, current }: { c: CreditExposure; current?: string }) {
  const [open, setOpen] = useState<'' | 'orders' | 'deliveries' | 'invoices'>('');
  const over = c.headroom !== null && c.headroom < 0;
  const pct = c.usedPct === null ? null : Math.min(100, c.usedPct);
  const parts: { id: 'invoices' | 'deliveries' | 'orders'; label: string; value: number; n: number; hint: string }[] = [
    { id: 'invoices', label: 'Open invoices', value: c.totals.receivables, n: c.openInvoices.length, hint: c.totals.overdue > 0 ? `${inr(c.totals.overdue, true)} overdue` : 'none overdue' },
    { id: 'deliveries', label: 'Delivered, not billed', value: c.totals.deliveries, n: c.openDeliveries.length, hint: 'deliveries not yet invoiced' },
    { id: 'orders', label: 'Ordered, not delivered', value: c.totals.orders, n: c.openOrders.length, hint: 'includes the blocked orders' },
  ];
  return (
    <div className={cx('rounded-xl border p-3', over ? 'border-bad/40 bg-bad/5' : 'border-line bg-sunken/40')}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-bold">Credit position of <Named name={c.customerName} code={c.customer} /></p>
        <p className="text-2xs text-muted">{c.creditArea ? `Credit area ${c.creditArea}` : ''}{c.riskCategory ? ` · risk ${c.riskCategory}` : ''}</p>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
        <div><p className="text-2xs text-muted">Credit limit</p><p className="text-sm font-bold">{c.limit === null ? 'Not set' : inr(c.limit, true)}</p></div>
        <div><p className="text-2xs text-muted">Exposure</p><p className="text-sm font-bold">{inr(c.totals.exposure, true)}</p></div>
        <div><p className="text-2xs text-muted">{over ? 'Over limit by' : 'Headroom'}</p><p className={cx('text-sm font-bold', over ? 'text-bad' : 'text-good')}>{c.headroom === null ? '-' : inr(Math.abs(c.headroom), true)}</p></div>
      </div>
      {pct !== null && (
        <div className="mt-2" role="img" aria-label={`${c.usedPct}% of the credit limit used`}>
          <div className="h-2 overflow-hidden rounded-full bg-line"><div className={cx('h-full rounded-full', over ? 'bg-bad' : pct > 85 ? 'bg-warn' : 'bg-good')} style={{ width: `${pct}%` }} /></div>
          <p className="mt-1 text-2xs text-muted">{c.usedPct}% of the limit used</p>
        </div>
      )}
      <div className="mt-2 space-y-1">
        {parts.map((p) => (
          <div key={p.id}>
            <button type="button" onClick={() => setOpen(open === p.id ? '' : p.id)} className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-[13px] hover:bg-panel" aria-expanded={open === p.id}>
              <span><b>{p.label}</b> <span className="text-muted">· {p.n} · {p.hint}</span></span>
              <span className="font-semibold">{inr(p.value, true)}</span>
            </button>
            {open === p.id && (
              <div className="mb-1 ml-2 space-y-1 border-l border-line pl-3 text-[13px]">
                {p.id === 'orders' && c.openOrders.map((o) => (
                  <p key={o.salesOrder} className="flex flex-wrap justify-between gap-2"><span><DocLink kind="sales" no={o.salesOrder} />{o.salesOrder === current ? ' (this order)' : ''}{o.creditBlocked ? <span className="text-bad"> · credit block</span> : ''} <span className="text-muted">· {day(o.createdOn)}{o.customerPo ? ` · PO ${o.customerPo}` : ''}</span></span><span>{inr(o.openValue, true)}</span></p>
                ))}
                {p.id === 'deliveries' && c.openDeliveries.map((x) => (
                  <p key={x.delivery} className="flex flex-wrap justify-between gap-2"><span><DocLink kind="delivery" no={x.delivery} /> <span className="text-muted">· {day(x.createdOn)} · {x.goodsIssued ? 'goods issued' : 'not yet shipped'}</span></span><span>{inr(x.value, true)}</span></p>
                ))}
                {p.id === 'invoices' && c.openInvoices.map((x) => (
                  <p key={x.document} className="flex flex-wrap justify-between gap-2"><span><DocLink kind="billing" no={x.document} /> <span className={cx(x.overdueDays > 0 ? 'text-bad' : 'text-muted')}>· due {day(x.dueDate)}{x.overdueDays > 0 ? ` · ${x.overdueDays} days overdue` : ''}</span></span><span>{inr(x.amount, true)}</span></p>
                ))}
                {p.id === 'invoices' && c.totals.credits < 0 && <p className="text-muted">Less credit notes / payments on account {inr(c.totals.credits, true)}</p>}
                {p.n === 0 && <p className="text-muted">None.</p>}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-2xs text-muted">{c.rule}</p>
    </div>
  );
}
