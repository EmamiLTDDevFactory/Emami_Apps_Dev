'use client';
/**
 * Stock transfers (intra-company STO, ME21N -> VL10B -> VL02N 641 -> billing for inter-state -> MIGO 101), the same chain
 * Logistic Hub runs on ZTMS_SRV / ZCL_TMS_STO, here in one place:
 *   Suggested      depots short of stock for open MT orders, with the best supplying plant (lead time, free stock,
 *                  stock already in transit counted) -> create the STO in one click
 *   Orders         every STO with a step checklist (delivery -> goods issue -> tax invoice / e-way bill -> receipt);
 *                  click = the STO with its next step, reversals and goods receipt / close short
 *   Create         manual STO: lane check (same state = delivery challan ZUB, inter-state = tax invoice ZST)
 *   Lanes          plant to plant lanes from SAP: document type, GST treatment, lead time, distance, e-way bill limit
 */
import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { day, inr, qty } from '@/lib/format';
import { Named, named, useNames } from '@/lib/names';
import { SortTh, sortRows, type Sort } from '@/lib/sort';
import { Pager } from '../Pager';
import type { Me, StoProposal } from '@/lib/types';
import { DocLink, SapAction, StatusBadge, useDoc } from '../Documents';
import { Badge, Card, Empty, ErrorBox, Field, ListSkeleton, SearchBox, Tabs, ValuePicker, cx, inputCls, textareaCls, useLoad, useNav } from '../ui';

type Tab = 'suggested' | 'orders' | 'create' | 'lanes';
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export default function StockTransfersScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const tab = (['suggested', 'orders', 'create', 'lanes'].includes(route.query.tab) ? route.query.tab : 'orders') as Tab;
  const open = useDoc();
  useEffect(() => { if (route.query.doc) open({ kind: 'sto', no: route.query.doc }); }, [route.query.doc, open]);
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ id: 'orders' as Tab, label: 'Stock transport orders' }, { id: 'suggested' as Tab, label: 'Suggested transfers' }, { id: 'create' as Tab, label: 'Create STO' }, { id: 'lanes' as Tab, label: 'Lanes' }]}
        value={tab} onChange={(t) => go('/stock-transfers', { tab: t })} />
      {tab === 'orders' && <StoList initial={route.query.status || ''} />}
      {tab === 'suggested' && <Suggested me={me} />}
      {tab === 'create' && <CreateSto me={me} />}
      {tab === 'lanes' && <Lanes />}
    </div>
  );
}

const FILTERS = [['', 'All'], ['OPEN', 'Open'], ['DELIVERY_CREATED', 'Delivery created'], ['IN_TRANSIT', 'In transit'], ['PARTIALLY_RECEIVED', 'Part received'], ['COMPLETED', 'Completed']];

function StoList({ initial }: { initial: string }) {
  const { data, error, loading, reload } = useLoad(() => api.stos(), []);
  const plants = useNames('plant');
  const open = useDoc();
  const [status, setStatus] = useState(initial);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>(null);
  const [pg, setPg] = useState(1);
  const rows = useMemo(() => {
    const Q = q.trim().toUpperCase();
    const hit = (data || []).filter((t) => (!status || t.status === status) && (!Q || `${t.po} ${t.supplyingPlant} ${t.receivingPlant} ${plants[t.supplyingPlant] || ''} ${plants[t.receivingPlant] || ''} ${t.items.map((i) => `${i.material} ${i.materialText}`).join(' ')}`.toUpperCase().includes(Q)));
    return sortRows(hit, sort, (t, k) => (k === 'progress' ? t.steps.filter((s) => s.state === 'done').length : k === 'from' ? plants[t.supplyingPlant] || t.supplyingPlant
      : k === 'to' ? plants[t.receivingPlant] || t.receivingPlant : (t as unknown as Record<string, unknown>)[k]));
  }, [data, status, q, plants, sort]);
  useEffect(() => setPg(1), [status, q, sort]);
  return (
    <div className="space-y-3">
      <SearchBox value={q} onChange={setQ} placeholder="Search STO, plant or material" />
      <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1">
        {FILTERS.map(([k, l]) => {
          const n = (data || []).filter((t) => !k || t.status === k).length;
          return <button key={k} type="button" onClick={() => setStatus(k)} className={cx('min-h-[36px] shrink-0 rounded-full px-3 text-sm font-medium', status === k ? 'bg-accent text-white' : 'border border-line bg-panel')}>{l}{data ? ` (${n})` : ''}</button>;
        })}
      </div>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !rows.length && <Empty title="No stock transport orders here" text="Create one from Suggested transfers or Create STO." />}
      {rows.length > 0 && (
        <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
              {([['STO', 'po'], ['From', 'from'], ['To', 'to'], ['Created', 'createdOn'], ['Expected', 'dueDate'], ['Value', 'netValue'], ['Progress', 'progress'], ['Status', 'status']] as const)
                .map(([h, k]) => <SortTh key={k} label={h} k={k} sort={sort} onSort={setSort} />)}
            </tr></thead>
            <tbody className="divide-y divide-line">
              {rows.slice((pg - 1) * 100, pg * 100).map((t) => {
                const done = t.steps.filter((s) => s.state === 'done').length;
                return (
                  <tr key={t.po} className="cursor-pointer hover:bg-sunken/60" onClick={() => open({ kind: 'sto', no: t.po })}>
                    <td className="px-3 py-2"><DocLink kind="sto" no={t.po} /><span className="block text-2xs text-faint">{t.docType} · {t.items.length} item{t.items.length > 1 ? 's' : ''}</span></td>
                    <td className="px-3 py-2"><Named name={plants[t.supplyingPlant]} code={t.supplyingPlant} /></td>
                    <td className="px-3 py-2"><Named name={plants[t.receivingPlant]} code={t.receivingPlant} /></td>
                    <td className="px-3 py-2">{day(t.createdOn)}</td>
                    <td className={cx('px-3 py-2', t.late && 'font-bold text-bad')}>{day(t.dueDate)}{t.late ? ' · late' : ''}</td>
                    <td className="num px-3 py-2">{inr(t.netValue)}</td>
                    <td className="px-3 py-2"><div className="flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-accent" style={{ width: `${(done / t.steps.length) * 100}%` }} /></div><span className="text-2xs text-muted">{done}/{t.steps.length}</span></div></td>
                    <td className="px-3 py-2"><StatusBadge s={t.status} />{t.ewbStatus === 'PENDING' && <Badge tone="bad" className="ml-1">E-way bill</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pager page={pg} pages={Math.max(1, Math.ceil(rows.length / 100))} total={rows.length} size={100} onPage={setPg} what="transfers" />
        </div>
      )}
    </div>
  );
}

function Suggested({ me }: { me: Me }) {
  const { data, error, loading, reload } = useLoad(() => api.stoProposals(), []);
  const plants = useNames('plant');
  const open = useDoc();
  const [edit, setEdit] = useState<Record<string, string>>({});
  const lanes = useMemo(() => {
    const m = new Map<string, StoProposal[]>();
    for (const p of data || []) { const k = `${p.supplyingPlant}>${p.receivingPlant}`; m.set(k, [...(m.get(k) || []), p]); }
    return [...m.entries()];
  }, [data]);
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-muted">Depots short of stock for open Modern Trade orders. Stock already in transit is counted; the supplying plant is the fastest lane with free stock. Change a quantity if needed, then create the STO per lane.</p>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !data.length && <Empty title="No transfer needed" text={me.demo ? 'Every depot has enough stock (or it is already in transit).' : 'No proposals from SAP right now.'} />}
      {lanes.map(([k, list]) => {
        const [from, to] = k.split('>');
        const items = list.map((p) => ({ material: p.material, quantity: Number(edit[`${k}|${p.material}`] ?? p.proposedQty) || 0 })).filter((i) => i.quantity > 0);
        return (
          <Card key={k} title={`${named(plants[from], from)}  to  ${named(plants[to], to)}`} sub={`${list[0].docType} · lead time ${list[0].leadTimeDays} days · ${list.length} material${list.length > 1 ? 's' : ''}`}
            actions={<SapAction me={me} action="CREATE_STO" label="Create STO" why={!items.length && 'Set a quantity first'}
              doc={() => ({ supplyingPlant: from, receivingPlant: to, deliveryDate: inDays(list[0].leadTimeDays), note: 'Suggested by MT Command Centre (short for open MT orders)', items })}
              confirm={`Create a stock transport order from ${named(plants[from], from)} to ${named(plants[to], to)} for ${items.length} material(s), arriving in about ${list[0].leadTimeDays} days.`}
              onDone={(r) => { reload(); const po = r.po; if (po) open({ kind: 'sto', no: po }); }} />}>
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Material', 'Short for orders', 'In transit', 'Free at supplier', 'Transfer qty', 'Value'].map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-bold">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {list.map((p) => (
                    <tr key={p.material}>
                      <td className="px-2 py-2"><Named name={p.materialText} code={p.material} /></td>
                      <td className="num px-2 py-2 font-bold text-bad">{qty(p.shortQty)}</td>
                      <td className="num px-2 py-2">{qty(p.inTransit)}</td>
                      <td className="num px-2 py-2">{qty(p.supplierFree)}</td>
                      <td className="px-2 py-2"><input type="number" min={0} max={p.supplierFree} className={cx(inputCls, 'w-24')} value={edit[`${k}|${p.material}`] ?? String(p.proposedQty)} onChange={(e) => setEdit((x) => ({ ...x, [`${k}|${p.material}`]: e.target.value }))} aria-label={`Transfer quantity ${p.material}`} /></td>
                      <td className="num px-2 py-2">{inr(p.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

type Row = { material: string; quantity: string };
function CreateSto({ me }: { me: Me }) {
  const open = useDoc();
  const { data: lanes } = useLoad(() => api.stoLanes(), []);
  const plants = useNames('plant');
  const [from, setFrom] = useState<string[]>([]);
  const [to, setTo] = useState<string[]>([]);
  const [date, setDate] = useState(inDays(3));
  const [note, setNote] = useState('');
  const [items, setItems] = useState<Row[]>([{ material: '', quantity: '' }]);
  const lane = (lanes || []).find((l) => l.supplyingPlant === from[0] && l.receivingPlant === to[0]);
  const filled = items.filter((i) => i.material && Number(i.quantity) > 0);
  const why = !from[0] || !to[0] ? 'Choose both plants' : from[0] === to[0] ? 'Supplying and receiving plant must differ' : lanes && !lane ? 'No lane between these plants in SAP - ask logistics to set it up' : !filled.length ? 'Add a material and quantity' : '';
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="Stock transport order" className="lg:col-span-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Supplying plant" required><ValuePicker field="plant" label="Supplying plant" value={from} multi={false} onChange={setFrom} /></Field>
          <Field label="Receiving plant" required><ValuePicker field="plant" label="Receiving plant" value={to} multi={false} onChange={setTo} /></Field>
          <Field label="Delivery date" required><input type="date" className={inputCls} min={inDays(0)} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Note"><textarea className={textareaCls} rows={1} value={note} onChange={(e) => setNote(e.target.value)} maxLength={255} /></Field>
        </div>
        <div className="mt-4 space-y-2">
          {items.map((r, i) => (
            <div key={i} className="grid items-end gap-2 sm:grid-cols-[2fr_1fr_auto]">
              <Field label={`Item ${(i + 1) * 10} · material`}><ValuePicker field="material" label="Material" value={r.material ? [r.material] : []} multi={false} onChange={(v) => setItems((x) => x.map((y, j) => (j === i ? { ...y, material: v[0] || '' } : y)))} /></Field>
              <Field label="Quantity (CS)"><input type="number" min={1} className={inputCls} value={r.quantity} onChange={(e) => setItems((x) => x.map((y, j) => (j === i ? { ...y, quantity: e.target.value } : y)))} /></Field>
              <button type="button" onClick={() => setItems((x) => (x.length > 1 ? x.filter((_, j) => j !== i) : [{ material: '', quantity: '' }]))} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-bad/10 hover:text-bad" aria-label={`Remove item ${i + 1}`}><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" onClick={() => setItems((x) => [...x, { material: '', quantity: '' }])} className="inline-flex items-center gap-1 text-sm font-semibold text-accent"><Plus size={14} /> Add item</button>
        </div>
      </Card>
      <Card title="Lane check" sub="From SAP lane settings">
        {!lane ? <p className="text-[13px] text-muted">{from[0] && to[0] ? 'No lane found between these plants.' : 'Choose the plants to see the lane.'}</p> : (
          <ul className="space-y-1.5 text-[13px]">
            <li className="flex justify-between"><span className="text-muted">Document type</span><b>{lane.docType}</b></li>
            <li className="flex justify-between gap-2"><span className="text-muted">GST</span><b className="text-right">{lane.gstTreatment === 'TAX_INVOICE' ? 'Inter-state: tax invoice + IRN' : 'Same state: delivery challan'}</b></li>
            <li className="flex justify-between"><span className="text-muted">Lead time</span><b>{lane.leadTimeDays} days</b></li>
            <li className="flex justify-between"><span className="text-muted">Distance</span><b>{lane.distanceKm ? `${lane.distanceKm} km` : '-'}</b></li>
            {lane.route && <li className="flex justify-between"><span className="text-muted">Route</span><b>{lane.route}</b></li>}
            <li className="flex justify-between"><span className="text-muted">E-way bill above</span><b>{inr(lane.ewbThreshold, true)}</b></li>
          </ul>
        )}
        <div className="mt-4">
          <SapAction me={me} size="md" action="CREATE_STO" label="Create STO" why={why || false}
            doc={() => ({ supplyingPlant: from[0], receivingPlant: to[0], deliveryDate: date, note, items: filled.map((i) => ({ material: i.material, quantity: Number(i.quantity) })) })}
            confirm={`Create a stock transport order from ${named(plants[from[0]], from[0])} to ${named(plants[to[0]], to[0])} with ${filled.length} item(s), delivery ${day(date)}.`}
            onDone={(r) => { setItems([{ material: '', quantity: '' }]); setNote(''); const po = r.po; if (po) open({ kind: 'sto', no: po }); }} />
        </div>
      </Card>
    </div>
  );
}

function Lanes() {
  const { data, error, loading, reload } = useLoad(() => api.stoLanes(), []);
  const [sort, setSort] = useState<Sort>(null);
  const [pg, setPg] = useState(1);
  const lanes = useMemo(() => sortRows(data || [], sort, (l, k) => (l as unknown as Record<string, unknown>)[k]), [data, sort]);
  useEffect(() => setPg(1), [sort]);
  const plants = useNames('plant');
  return (
    <div className="space-y-3">
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && (
        <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
              {([['From', 'supplyingPlant'], ['To', 'receivingPlant'], ['Document type', 'docType'], ['GST treatment', 'gstTreatment'], ['Lead time', 'leadTimeDays'], ['Distance', 'distanceKm'],
                ['Route', 'route'], ['STOs', 'orderCount'], ['Last used', 'lastUsed'], ['E-way bill above', 'ewbThreshold']] as const)
                .map(([h, k]) => <SortTh key={k} label={h} k={k} sort={sort} onSort={setSort} />)}
            </tr></thead>
            <tbody className="divide-y divide-line">
              {lanes.slice((pg - 1) * 100, pg * 100).map((l) => (
                <tr key={`${l.supplyingPlant}-${l.receivingPlant}`}>
                  <td className="px-3 py-2"><Named name={plants[l.supplyingPlant]} code={l.supplyingPlant} />{l.supplyingState && <span className="block text-2xs text-faint">{l.supplyingState}</span>}</td>
                  <td className="px-3 py-2"><Named name={plants[l.receivingPlant]} code={l.receivingPlant} />{l.receivingState && <span className="block text-2xs text-faint">{l.receivingState}</span>}</td>
                  <td className="px-3 py-2">{l.docType}</td>
                  <td className="px-3 py-2">{l.gstTreatment === 'TAX_INVOICE' ? <Badge tone="warn">Tax invoice (inter-state)</Badge> : <Badge tone="muted">Delivery challan</Badge>}</td>
                  <td className="num px-3 py-2">{l.leadTimeDays} d</td>
                  <td className="num px-3 py-2">{l.distanceKm ? `${l.distanceKm} km` : '-'}</td>
                  <td className="px-3 py-2">{l.route || '-'}</td>
                  <td className="num px-3 py-2">{l.orderCount ?? '-'}</td>
                  <td className="whitespace-nowrap px-3 py-2">{l.lastUsed ? day(l.lastUsed) : '-'}</td>
                  <td className="num px-3 py-2">{inr(l.ewbThreshold, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={pg} pages={Math.max(1, Math.ceil(lanes.length / 100))} total={lanes.length} size={100} onPage={setPg} what="lanes" />
        </div>
      )}
    </div>
  );
}
