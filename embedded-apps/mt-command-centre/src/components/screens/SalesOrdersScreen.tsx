'use client';
/**
 * Sales orders - the VA01 / VA02 / VA03 of the app, without the SAP GUI:
 *   Orders            all sales orders (open / waiting for stock / PO expiring / on hold); click = display + change
 *   Memos & returns   credit / debit memo requests and returns with their approval state (four-eyes: billing block
 *                     until a second person approves, then billed with IRN)
 *   Create            one form for a sales order, credit or debit memo request - "Check in SAP" (simulation) then
 *                     create; the new document opens at once. A return always starts from the invoice it reverses
 *                     (ReturnFromInvoice: SAP return order with reference to the billing document).
 */
import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { day, inr } from '@/lib/format';
import { Named, named, useNames } from '@/lib/names';
import type { Me } from '@/lib/types';
import { DocLink, SapAction, StatusBadge, useDoc } from '../Documents';
import { Button, Card, Empty, ErrorBox, Field, ListSkeleton, SearchBox, Tabs, ValuePicker, cx, inputCls, textareaCls, useLoad, useNav } from '../ui';
import OrdersScreen from './OrdersScreen';
import ReturnFromInvoice from './ReturnFromInvoice';

type Tab = 'orders' | 'memos' | 'create';
const CATS = [
  { id: 'ORDER', label: 'Sales order', hint: 'MT sales order (ZOD1) - stock is confirmed, then delivered and invoiced' },
  { id: 'RETURN', label: 'Return against an invoice', hint: 'Goods coming back (damaged, expiry, recall) - copied from the invoice, credit after the goods are received' },
  { id: 'CREDIT_REQ', label: 'Credit memo request', hint: 'Price difference, scheme, short supply claim - needs a second person to approve' },
  { id: 'DEBIT_REQ', label: 'Debit memo request', hint: 'Under-billing, freight or other charge to the retailer - needs approval' },
] as const;
const CAT_LABEL: Record<string, string> = Object.fromEntries(CATS.map((c) => [c.id, c.label]));

export default function SalesOrdersScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const tab = (['orders', 'memos', 'create'].includes(route.query.tab) ? route.query.tab : 'orders') as Tab;
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ id: 'orders' as Tab, label: 'Sales orders' }, { id: 'memos' as Tab, label: 'Memos & returns' }, { id: 'create' as Tab, label: 'Create' }]} value={tab}
        onChange={(t) => go('/sales-orders', { tab: t })} />
      {tab === 'orders' && <OrdersScreen me={me} section="orders" />}
      {tab === 'memos' && <MemoList />}
      {tab === 'create' && <CreateDocument me={me} />}
    </div>
  );
}

// ---------------------------------------------------------------- memos & returns

export function MemoList({ pending }: { pending?: boolean } = {}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('MEMO');
  const { data, error, loading, reload } = useLoad(() => api.salesDocuments(cat), [cat]);
  const reasons = useNames('orderReason');
  const open = useDoc();
  const rows = useMemo(() => {
    const Q = q.trim().toUpperCase();
    return (data || []).filter((o) => (!pending || !['BILLED', 'CREDITED'].includes(o.status)) && (!Q || `${o.salesOrder} ${o.soldTo} ${o.soldToName} ${o.customerPo}`.toUpperCase().includes(Q)));
  }, [data, q, pending]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="min-w-[220px] flex-1"><SearchBox value={q} onChange={setQ} placeholder="Search document, customer or reference" /></div>
        {[['MEMO', 'All'], ['CREDIT_REQ', 'Credit'], ['DEBIT_REQ', 'Debit'], ['RETURN', 'Returns']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setCat(k)} className={cx('h-9 rounded-full px-3 text-sm font-medium', cat === k ? 'bg-accent text-white' : 'border border-line bg-panel')}>{l}</button>
        ))}
      </div>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !rows.length && <Empty title={pending ? 'Nothing to approve or bill' : 'No memos or returns'} text="Create one under Sales orders > Create." />}
      {rows.length > 0 && (
        <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Document', 'Type', 'Customer', 'Reason', 'Reference', 'Created', 'Value', 'Status'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {rows.slice(0, 300).map((o) => (
                <tr key={o.salesOrder} className="cursor-pointer hover:bg-sunken/60" onClick={() => open({ kind: 'sales', no: o.salesOrder })}>
                  <td className="px-3 py-2"><DocLink kind="sales" no={o.salesOrder} /></td>
                  <td className="px-3 py-2">{CAT_LABEL[o.category || ''] || '-'}</td>
                  <td className="px-3 py-2"><Named name={o.soldToName} code={o.soldTo} /></td>
                  <td className="px-3 py-2">{o.orderReason ? named(reasons[o.orderReason], o.orderReason) : '-'}</td>
                  <td className="px-3 py-2"><DocLink kind="billing" no={o.referenceDoc || null} /></td>
                  <td className="px-3 py-2">{day(o.createdOn)}</td>
                  <td className="num px-3 py-2">{inr(o.netValue, true)}</td>
                  <td className="px-3 py-2"><StatusBadge s={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- create order / memo / return

type ItemRow = { material: string; plant: string; quantity: string; price: string };
const blank = (): ItemRow => ({ material: '', plant: '', quantity: '', price: '' });
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

function CreateDocument({ me }: { me: Me }) {
  const open = useDoc();
  const { route } = useNav();
  const [cat, setCat] = useState<(typeof CATS)[number]['id']>(CATS.some((c) => c.id === route.query.type) ? route.query.type as (typeof CATS)[number]['id'] : 'ORDER');
  const [soldTo, setSoldTo] = useState<string[]>([]);
  const [soldToName, setSoldToName] = useState('');
  const [shipTo, setShipTo] = useState<string[]>([]);
  const [salesOrg, setSalesOrg] = useState<string[]>(['EM01']);
  const [channel, setChannel] = useState<string[]>(['30']);
  const [division, setDivision] = useState<string[]>(['10']);
  const [po, setPo] = useState('');
  const [poValidTo, setPoValidTo] = useState('');
  const [reqDate, setReqDate] = useState(inDays(2));
  const [reason, setReason] = useState<string[]>([]);
  const [refDoc, setRefDoc] = useState('');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<ItemRow[]>([blank()]);
  const isOrder = cat === 'ORDER';
  const setItem = (i: number, k: keyof ItemRow, v: string) => setItems((rows) => rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const filled = items.filter((r) => r.material && r.plant && Number(r.quantity) > 0);

  const missing = !soldTo[0] ? 'Choose the customer first' : !filled.length ? 'Add at least one item with material, plant and quantity'
    : isOrder && !po.trim() ? 'Give the customer PO number' : !isOrder && !reason[0] ? 'Choose the order reason' : '';

  const body = () => isOrder
    ? { salesOrg: salesOrg[0], distChannel: channel[0], division: division[0], soldTo: soldTo[0], shipTo: shipTo[0] || soldTo[0], customerPo: po.trim(), poValidTo: poValidTo || undefined,
      requestedDate: reqDate, source: 'MANUAL', items: filled.map((r) => ({ material: r.material, plant: r.plant, quantity: Number(r.quantity) })) }
    : { category: cat, salesOrg: salesOrg[0], distChannel: channel[0], division: division[0], soldTo: soldTo[0], orderReason: reason[0], referenceDoc: refDoc.trim(), customerPo: po.trim(), note,
      items: filled.map((r) => ({ material: r.material, plant: r.plant, quantity: Number(r.quantity), price: Number(r.price) || 0 })) };

  const reset = () => { setItems([blank()]); setPo(''); setRefDoc(''); setNote(''); setPoValidTo(''); };
  const chooser = (
    <Card title="What do you want to create?">
      <div className="grid gap-2 sm:grid-cols-2">
        {CATS.map((c) => (
          <button key={c.id} type="button" onClick={() => setCat(c.id)} className={cx('rounded-xl border p-3 text-left transition', cat === c.id ? 'border-accent bg-accent/5 ring-1 ring-accent' : 'border-line hover:border-accent/40')}>
            <p className="text-sm font-bold">{c.label}</p><p className="text-2xs text-muted">{c.hint}</p>
          </button>
        ))}
      </div>
    </Card>
  );
  if (cat === 'RETURN') return <div className="space-y-4">{chooser}<ReturnFromInvoice me={me} initialInvoice={route.query.invoice || ''} /></div>;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {chooser}
        <Card title="Customer and sales area">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Sold-to party" required><ValuePicker field="soldTo" label="Sold-to party" value={soldTo} multi={false} onName={(_, n) => setSoldToName(n)} onChange={(v) => { setSoldTo(v); setShipTo([]); }} /></Field>
            {isOrder && <Field label="Ship-to party" hint="Retailer DC - empty = same as sold-to"><ValuePicker field="shipTo" label="Ship-to party" value={shipTo} multi={false} ctx={soldTo[0] ? { soldTo: soldTo[0] } : undefined} onChange={setShipTo} /></Field>}
            <Field label="Sales organisation" required><ValuePicker field="salesOrg" label="Sales organisation" value={salesOrg} multi={false} onChange={setSalesOrg} /></Field>
            <Field label="Distribution channel" required><ValuePicker field="distChannel" label="Distribution channel" value={channel} multi={false} onChange={setChannel} /></Field>
            <Field label="Division" required><ValuePicker field="division" label="Division" value={division} multi={false} onChange={setDivision} /></Field>
            <Field label={isOrder ? 'Customer PO number' : 'Retailer reference (debit note no.)'} required={isOrder}><input className={inputCls} value={po} onChange={(e) => setPo(e.target.value)} maxLength={35} /></Field>
            {isOrder && <Field label="Requested delivery date" required><input type="date" className={inputCls} min={inDays(0)} value={reqDate} onChange={(e) => setReqDate(e.target.value)} /></Field>}
            {isOrder && <Field label="PO valid to" hint="Retailer PO expiry date"><input type="date" className={inputCls} value={poValidTo} onChange={(e) => setPoValidTo(e.target.value)} /></Field>}
            {!isOrder && <Field label="Order reason" required><ValuePicker field="orderReason" label="Order reason" value={reason} multi={false} onChange={setReason} /></Field>}
            {!isOrder && <Field label="Reference invoice" hint="The invoice this corrects (recommended)"><input className={inputCls} value={refDoc} onChange={(e) => setRefDoc(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="90xxxxxxxx" /></Field>}
            {!isOrder && <Field label="Note" className="sm:col-span-2"><textarea className={textareaCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={255} /></Field>}
          </div>
        </Card>
        <Card title="Items" actions={<Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => setItems((r) => [...r, blank()])} disabled={items.length >= 50}>Add item</Button>}>
          <div className="space-y-3">
            {items.map((r, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[2fr_1.2fr_0.8fr_auto] sm:items-end">
                <Field label={`Item ${(i + 1) * 10} · material`}><ValuePicker field="material" label="Material" value={r.material ? [r.material] : []} multi={false} onChange={(v) => setItem(i, 'material', v[0] || '')} /></Field>
                <Field label="Plant"><ValuePicker field="plant" label="Plant" value={r.plant ? [r.plant] : []} multi={false} onChange={(v) => setItem(i, 'plant', v[0] || '')} /></Field>
                <Field label="Quantity (CS)"><input type="number" min={1} className={inputCls} value={r.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} /></Field>
                <button type="button" onClick={() => setItems((rows) => (rows.length > 1 ? rows.filter((_, j) => j !== i) : [blank()]))} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-bad/10 hover:text-bad" aria-label={`Remove item ${i + 1}`}><Trash2 size={16} /></button>
                {!isOrder && <Field label="Amount per case (₹)" hint="Empty = SAP pricing" className="sm:col-span-4"><input type="number" min={0} step="0.01" className={cx(inputCls, 'sm:max-w-[200px]')} value={r.price} onChange={(e) => setItem(i, 'price', e.target.value)} /></Field>}
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <Card title="Check and create" sub="SAP checks prices, credit, stock and master data first">
          <ul className="mb-4 space-y-1.5 text-[13px]">
            <li className="flex justify-between"><span className="text-muted">Type</span><b>{CAT_LABEL[cat]}</b></li>
            <li className="flex justify-between gap-2"><span className="text-muted">Customer</span><b className="truncate">{soldTo[0] ? named(soldToName, soldTo[0]) : '-'}</b></li>
            <li className="flex justify-between"><span className="text-muted">Items</span><b>{filled.length}</b></li>
            {isOrder && <li className="flex justify-between"><span className="text-muted">Requested</span><b>{day(reqDate)}</b></li>}
          </ul>
          <SapAction me={me} size="md" action={isOrder ? 'CREATE_SO' : 'CREATE_MEMO'} doc={body} label={`Create ${CAT_LABEL[cat].toLowerCase()}`} why={missing || false}
            confirm={isOrder ? `Create a sales order for ${named(soldToName, soldTo[0])} with ${filled.length} item(s), requested for ${day(reqDate)}. Run "Check in SAP" first to see price and confirmed quantity.`
              : `Create a ${CAT_LABEL[cat].toLowerCase()} for ${named(soldToName, soldTo[0])} with ${filled.length} item(s). It is saved with a billing block: a second person (finance) approves it before it is billed.`}
            onDone={(r) => { reset(); if (r.salesOrder) open({ kind: 'sales', no: r.salesOrder }); }} />
          <p className="mt-3 text-2xs text-faint">Every create carries a one-time key: a double click or a network retry never makes a second document.</p>
        </Card>
      </div>
    </div>
  );
}
