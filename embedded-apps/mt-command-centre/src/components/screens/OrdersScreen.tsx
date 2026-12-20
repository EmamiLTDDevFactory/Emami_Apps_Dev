'use client';
import { useMemo, useRef, useState } from 'react';
import { Named, named, useNames } from '../../lib/names';
import { AlertTriangle, CheckCircle2, ClipboardList, Download, FileSpreadsheet, Pencil, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { api, newKey } from '@/lib/api';
import { day, inr, plural, qty } from '@/lib/format';
import type { CustomerPo, Me, Order } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, SearchBox, Sheet, Tabs, ValuePicker, cx, inputCls, useAction, useLoad, useNav } from '../ui';

const STATUS: Record<string, { label: string; tone: 'good' | 'warn' | 'bad' | 'info' | 'muted' }> = {
  DELIVERED: { label: 'Delivered', tone: 'good' }, PARTIAL: { label: 'Part delivered', tone: 'info' }, CONFIRMED: { label: 'Stock confirmed', tone: 'good' },
  PART_CONFIRMED: { label: 'Part stock', tone: 'warn' }, UNCONFIRMED: { label: 'Waiting for stock', tone: 'bad' },
};

export default function OrdersScreen({ me }: { me: Me }) {
  const { route, go } = useNav();
  const tab = route.query.tab === 'po' ? 'po' : 'orders';
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold tracking-tight">Orders</h1>
      <Tabs tabs={[{ key: 'orders', label: 'Customer orders' }, { key: 'po', label: 'Upload customer POs' }]} value={tab} onChange={(k) => go('/orders', k === 'po' ? { tab: 'po' } : {})} />
      {tab === 'orders' ? <OrderList /> : <PoUpload me={me} />}
    </div>
  );
}

// ---------------------------------------------------------------- orders

const FILTERS = [{ key: 'open', label: 'Open' }, { key: 'short', label: 'Waiting for stock' }, { key: 'po-expiring', label: 'PO expiring' }, { key: 'blocked', label: 'On hold' }, { key: '', label: 'All' }];

function OrderList() {
  const { route, go } = useNav();
  const filter = route.query.filter ?? 'open';
  const [q, setQ] = useState('');
  const { data, error, loading, reload } = useLoad(() => api.orders(filter), [filter]);
  const [open, setOpen] = useState<Order | null>(null);
  const rows = useMemo(() => {
    const Q = q.trim().toUpperCase();
    return (data?.orders || []).filter((o) => !Q || `${o.salesOrder} ${o.customerPo} ${o.soldToName} ${o.soldTo}`.toUpperCase().includes(Q));
  }, [data, q]);
  return (
    <>
      <SearchBox value={q} onChange={setQ} placeholder="Search customer, PO or order number" />
      <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" onClick={() => go('/orders', f.key ? { filter: f.key } : { filter: 'all' })}
            className={cx('min-h-[36px] shrink-0 rounded-full px-3 text-sm font-medium', (filter === f.key || (filter === 'all' && !f.key)) ? 'bg-accent text-white' : 'border border-line bg-panel')}>{f.label}</button>
        ))}
      </div>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !rows.length && <Empty icon={<ClipboardList />} title="No orders here" text="Try another filter, or upload customer POs to create orders." action={<Button onClick={() => go('/orders', { tab: 'po' })}>Upload customer POs</Button>} />}
      <div className="grid gap-3 md:grid-cols-2">
        {rows.slice(0, 200).map((o) => {
          const st = STATUS[o.status] || { label: o.status, tone: 'muted' as const };
          const conf = o.orderedQty ? Math.min(100, (o.confirmedQty / o.orderedQty) * 100) : 0;
          const dlv = o.orderedQty ? Math.min(100, (o.deliveredQty / o.orderedQty) * 100) : 0;
          return (
            <Card key={o.salesOrder} onClick={() => setOpen(o)}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold"><Named name={o.soldToName} code={o.soldTo} /></p>
                  <p className="text-xs text-muted">PO {o.customerPo || '-'} · Order {o.salesOrder} · {day(o.createdOn)}</p>
                </div>
                <p className="num font-bold">{inr(o.netValue)}</p>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-sunken" aria-hidden>
                <div className="relative h-full">
                  <div className="absolute inset-y-0 left-0 rounded-full bg-accent/30" style={{ width: `${conf}%` }} />
                  <div className="absolute inset-y-0 left-0 rounded-full bg-good" style={{ width: `${dlv}%` }} />
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge tone={st.tone}>{st.label}</Badge>
                {o.creditBlocked && <Badge tone="bad">Credit hold</Badge>}
                {o.deliveryBlock && <Badge tone="warn">Delivery block {o.deliveryBlock}</Badge>}
                {data?.orders && <span className="ml-auto text-2xs text-faint">{qty(o.deliveredQty)} of {qty(o.orderedQty)} delivered</span>}
              </div>
            </Card>
          );
        })}
      </div>
      {rows.length > 200 && <p className="text-center text-xs text-muted">Showing 200 of {rows.length} - search to narrow down.</p>}
      <OrderFlow order={open} onClose={() => setOpen(null)} />
    </>
  );
}

function OrderFlow({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const { data, error, loading } = useLoad(() => (order ? api.flow(order.salesOrder) : Promise.resolve(null)), [order?.salesOrder]);
  const steps = data ? [
    { label: 'Order received', done: true, text: `Order ${data.order?.salesOrder} · PO ${data.order?.customerPo || '-'}` },
    { label: 'Delivery created', done: data.deliveries.length > 0, text: data.deliveries.map((d) => d.delivery).join(', ') || 'Not yet' },
    { label: 'Goods left the plant', done: data.deliveries.some((d) => d.goodsIssued), text: data.deliveries.filter((d) => d.goodsIssued).map((d) => `${d.delivery} on ${day(d.goodsIssueDate)}`).join(', ') || 'Not yet' },
    { label: 'Invoiced', done: data.billing.length > 0, text: data.billing.map((b) => `${b.billingDoc} · ${inr(b.netValue + b.tax)}`).join(', ') || 'Not yet' },
    { label: 'Paid', done: data.accounting.length > 0 && data.accounting.every((a) => a.cleared), text: data.accounting.length ? (data.accounting.every((a) => a.cleared) ? 'Payment received' : 'Waiting for payment') : '-' },
  ] : [];
  return (
    <Sheet open={!!order} onClose={onClose} title={order ? named(order.soldToName, order.soldTo) : ''} subtitle={order ? `Order ${order.salesOrder} · ${inr(order.netValue)}` : ''}>
      {error && <ErrorBox text={error} />}
      {loading && <ListSkeleton rows={3} />}
      {data && (
        <div className="space-y-5">
          <ol className="relative ml-3 border-l-2 border-line">
            {steps.map((s) => (
              <li key={s.label} className="mb-4 ml-5">
                <span className={cx('absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full', s.done ? 'bg-good' : 'border-2 border-line bg-panel')} />
                <p className={cx('text-sm font-semibold', !s.done && 'text-muted')}>{s.label}</p>
                <p className="text-xs text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          <div>
            <p className="mb-2 text-sm font-bold">Products</p>
            {(data.items || []).map((i) => (
              <div key={i.item} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0">
                <span className="flex-1">{i.materialText}<span className="block text-2xs text-faint">{i.material}</span></span>
                <span className="num text-right text-xs">{qty(i.qty)} ordered<br /><span className={i.confirmed < i.qty ? 'text-warn' : 'text-good'}>{qty(i.confirmed)} confirmed</span></span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- customer PO upload

const SAMPLE = () => {
  const d = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  return [
    { 'PO Number': 'RA-PO-50021', 'Customer Code': '300010', 'DC Code': '400101', 'Article No': '4910001', EAN: '', Description: 'Navratna Cool Oil 200ml', 'Order Qty': 40, 'Unit Price': 3960, 'Delivery Date': d, 'PO Expiry': '' },
    { 'PO Number': 'RA-PO-50021', 'Customer Code': '300010', 'DC Code': '400101', 'Article No': '', EAN: '8901248102001', Description: 'Boroplus Antiseptic Cream 80ml', 'Order Qty': 25, 'Unit Price': 5880, 'Delivery Date': d, 'PO Expiry': '' },
    { 'PO Number': 'RB-77810', 'Customer Code': '300020', 'DC Code': '400202', 'Article No': 'RB30001', EAN: '', Description: 'Zandu Balm 8ml', 'Order Qty': 60, 'Unit Price': 2880, 'Delivery Date': d, 'PO Expiry': '' },
  ];
};

async function readFile(file: File): Promise<Record<string, unknown>[]> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  // the sheet with the most rows (portals often put a cover sheet first)
  const sheets = wb.SheetNames.map((n) => XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[n], { defval: '', raw: true }));
  return sheets.sort((a, b) => b.length - a.length)[0] || [];
}

async function downloadSample() {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(SAMPLE());
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'PO');
  XLSX.writeFile(wb, 'MT-PO-sample.xlsx');
}

const PO_TONE: Record<string, 'good' | 'warn' | 'bad' | 'info' | 'muted'> = { READY: 'good', ERROR: 'bad', ORDERING: 'info', ORDERED: 'good', FAILED: 'bad' };
const PO_LABEL: Record<string, string> = { READY: 'Ready', ERROR: 'Needs a fix', ORDERING: 'Creating in SAP', ORDERED: 'Order created', FAILED: 'SAP refused' };

function PoUpload({ me }: { me: Me }) {
  const { route } = useNav();
  const { data, error, loading, reload, setData } = useLoad(() => api.pos(), []);
  const [soldTo, setSoldTo] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [edit, setEdit] = useState<CustomerPo | null>(null);
  const { busy, run } = useAction();
  const fileRef = useRef<HTMLInputElement>(null);
  const canWrite = me.roles.includes('operator') || me.roles.includes('admin');
  const view = route.query.filter === 'error' ? 'ERROR' : '';

  const pos = data || [];
  const groups = [
    { key: 'ERROR', title: 'Needs a fix', list: pos.filter((p) => p.status === 'ERROR' || p.status === 'FAILED') },
    { key: 'READY', title: 'Ready to create', list: pos.filter((p) => p.status === 'READY') },
    { key: 'DONE', title: 'Sent to SAP', list: pos.filter((p) => p.status === 'ORDERED' || p.status === 'ORDERING') },
  ].filter((g) => !view || g.key === view);
  const ready = pos.filter((p) => p.status === 'READY');
  const chosen = sel.filter((id) => ready.some((p) => p.id === id));

  const upload = async (file: File) => {
    await run('upload', async () => {
      const rows = await readFile(file);
      const r = await api.uploadPo({ fileName: file.name, rows, defaults: soldTo[0] ? { soldTo: soldTo[0] } : {} }, newKey());
      await reload();
      setSel(r.pos.filter((p) => p.status === 'READY').map((p) => p.id));
      return r;
    }, (r) => `${plural(r.pos.length, 'PO')} read: ${r.ready} ready${r.errors ? `, ${r.errors} need a fix` : ''}.`);
  };
  const check = () => run('check', async () => { const out = await api.checkPos(chosen); setData((d) => (d || []).map((p) => out.find((x) => x.id === p.id) || p)); return out; },
    (out) => `SAP checked ${plural(out.length, 'PO')}. ${out.some((p) => p.warnings.length) ? 'Look at the amber notes before creating.' : 'All good.'}`);
  const create = () => run('create', async () => { const r = await api.createFromPos(chosen, newKey()); setSel([]); await reload(); setTimeout(() => void reload(), 2500); return r; },
    (r) => `Creating ${plural(r.count, 'sales order')} in SAP - you can keep working.`);

  return (
    <div className="space-y-4">
      {canWrite && (
        <Card className="space-y-3">
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) void upload(f); }}
            className={cx('flex flex-col items-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition', drag ? 'border-accent bg-accent/5' : 'border-line')}>
            <FileSpreadsheet className="text-accent" size={36} />
            <p className="mt-2 font-semibold">Drop the retailer&apos;s PO file here</p>
            <p className="mt-1 max-w-md text-sm text-muted">Excel or CSV straight from the retailer portal - any layout. We recognise columns like PO No, Article, EAN, Qty, Rate and DC, map them to SAP and check everything before an order is made.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button kind="primary" icon={<Upload size={16} />} busy={busy === 'upload'} onClick={() => fileRef.current?.click()}>Choose file</Button>
              <Button kind="ghost" icon={<Download size={16} />} onClick={() => void downloadSample()}>Sample file</Button>
            </div>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ''; }} />
          </div>
          <Field label="Customer (only if the file has no customer column)">
            <ValuePicker field="soldTo" label="Customer" value={soldTo} onChange={setSoldTo} multi={false} placeholder="Read from the file" />
          </Field>
        </Card>
      )}

      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {data && !pos.length && <Empty icon={<FileSpreadsheet />} title="No customer POs uploaded yet" text="Upload a PO file above - or try the sample file to see how it works." />}

      {groups.map((g) => g.list.length > 0 && (
        <section key={g.key} className="space-y-2">
          <div className="flex items-center gap-2">
            <h2 className="font-bold">{g.title}</h2><Badge>{g.list.length}</Badge>
            {g.key === 'READY' && canWrite && (
              <button type="button" className="ml-auto text-sm font-semibold text-accent" onClick={() => setSel(chosen.length === ready.length ? [] : ready.map((p) => p.id))}>
                {chosen.length === ready.length ? 'Clear' : 'Select all'}
              </button>
            )}
          </div>
          {g.list.map((p) => <PoCard key={p.id} po={p} selected={sel.includes(p.id)} onSelect={g.key === 'READY' && canWrite ? () => setSel((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id])) : undefined}
            onEdit={canWrite && ['READY', 'ERROR'].includes(p.status) ? () => setEdit(p) : undefined}
            onRemove={canWrite && ['READY', 'ERROR'].includes(p.status) ? () => run('rm', async () => { await api.removePo(p.id); await reload(); }, 'PO removed') : undefined}
            onRound={canWrite && ['READY', 'ERROR'].includes(p.status) ? () => void run('round', () => api.savePo(p.id, { version: p.version, lines: roundedLines(p) }), 'Rounded to full cases - checked again')
              .then((n) => { if (n) setData((d) => (d || []).map((x) => (x.id === n.id ? n : x))); }) : undefined} />)}
        </section>
      ))}

      {chosen.length > 0 && (
        <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-2 rounded-2xl bg-plum p-3 text-white shadow-pop md:bottom-4">
          <p className="flex-1 text-sm font-semibold">{plural(chosen.length, 'PO')} · {inr(ready.filter((p) => chosen.includes(p.id)).reduce((a, p) => a + p.value, 0))}</p>
          <Button kind="secondary" icon={<ShieldCheck size={16} />} busy={busy === 'check'} onClick={() => void check()}>Check with SAP</Button>
          <Button kind="good" busy={busy === 'create'} onClick={() => void create()}>Create {plural(chosen.length, 'order')}</Button>
        </div>
      )}
      {edit && <PoEdit po={edit} onClose={() => setEdit(null)} onSaved={(p) => { setData((d) => (d || []).map((x) => (x.id === p.id ? p : x))); setEdit(null); }} />}
    </div>
  );
}

/** Lines in pieces that are not whole cases: DCs refuse broken cases, so offer to round to the nearest full case. */
const offPack = (po: CustomerPo) => po.lines.filter((l) => (l.casePack || 0) > 1 && l.uom === 'EA' && l.qty % (l.casePack || 1) !== 0);
const roundedLines = (po: CustomerPo) => po.lines.map((l) => ((l.casePack || 0) > 1 && l.uom === 'EA' && l.qty % (l.casePack || 1) !== 0
  ? { ...l, qty: Math.max(1, Math.round(l.qty / (l.casePack || 1))) * (l.casePack || 1) } : l));

function PoCard({ po, selected, onSelect, onEdit, onRemove, onRound }: { po: CustomerPo; selected: boolean; onSelect?: () => void; onEdit?: () => void; onRemove?: () => void; onRound?: () => void }) {
  const [more, setMore] = useState(false);
  return (
    <div className={cx('rounded-2xl border bg-panel p-4 shadow-card', selected ? 'border-accent ring-2 ring-accent/20' : 'border-line')}>
      <div className="flex items-start gap-3">
        {onSelect && <input type="checkbox" aria-label={`Select PO ${po.poNumber}`} checked={selected} onChange={onSelect} className="mt-1 h-5 w-5 accent-[rgb(var(--accent))]" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">PO {po.poNumber || '(no number)'}</p>
            <Badge tone={PO_TONE[po.status] || 'muted'}>{PO_LABEL[po.status] || po.status}</Badge>
            {po.salesOrder && <Badge tone="info">Order {po.salesOrder}</Badge>}
          </div>
          <p className="text-xs text-muted">Customer {named(po.soldToName, po.soldTo)} · Deliver to {named(po.shipToName, po.shipTo)}{po.shipToFrom ? ` (file: ${po.shipToFrom})` : ''} · by {day(po.deliveryDate)} · {plural(po.lineCount, 'product')}</p>
        </div>
        <p className="num font-bold">{inr(po.sapValue ?? po.value)}</p>
      </div>
      {[...po.issues, ...(po.sapIssues || [])].filter((x, i, a) => a.indexOf(x) === i).map((t) => <p key={t} className="mt-2 flex items-start gap-1.5 text-sm text-bad"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{t}</p>)}
      {po.warnings.map((t) => <p key={t} className="mt-1 flex items-start gap-1.5 text-sm text-warn"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{t}</p>)}
      {onRound && offPack(po).length > 0 && <Button kind="secondary" className="mt-2" onClick={onRound}>Round {plural(offPack(po).length, 'line')} to full cases</Button>}
      {po.checkedAt && !po.issues.length && <p className="mt-1 flex items-center gap-1.5 text-xs text-good"><CheckCircle2 size={14} /> Checked with SAP</p>}
      <div className="mt-2 flex items-center gap-1">
        <button type="button" className="text-sm font-semibold text-accent" onClick={() => setMore((m) => !m)}>{more ? 'Hide products' : 'Show products'}</button>
        <span className="flex-1" />
        {onEdit && <Button kind="ghost" icon={<Pencil size={16} />} onClick={onEdit}>Fix</Button>}
        {onRemove && <Button kind="ghost" icon={<Trash2 size={16} />} onClick={onRemove} aria-label="Remove PO" />}
      </div>
      {more && (
        <div className="mt-2 space-y-1">
          {po.lines.map((l) => (
            <div key={l.row} className={cx('rounded-xl px-3 py-2 text-sm', l.issues.length ? 'bg-bad/5' : 'bg-sunken')}>
              <div className="flex gap-2">
                <span className="flex-1">{l.materialText || l.article || l.ean}<span className="block text-2xs text-faint">{l.material ? `${l.material} · matched by ${l.matchedBy}` : `row ${l.row}`}{l.plant ? ` · plant ${l.plant}` : ''}</span></span>
                <span className="num text-right">{qty(l.qty)} {l.uom || 'CS'}<span className="block text-2xs text-faint">{l.price ? `PO ${inr(l.price, true)}` : ''}{l.sapPrice ? ` · SAP ${inr(l.sapPrice, true)}` : ''}</span></span>
              </div>
              {l.variancePct !== undefined && l.variancePct !== null && Math.abs(l.variancePct) > 2 && <p className="text-xs font-semibold text-warn">Price differs by {l.variancePct}%</p>}
              {l.confirmedQty !== undefined && l.confirmedQty < l.qty && <p className="text-xs text-warn">SAP can confirm {qty(l.confirmedQty)} now</p>}
              {l.issues.map((t) => <p key={t} className="text-xs font-semibold text-bad">{t}</p>)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PoEdit({ po, onClose, onSaved }: { po: CustomerPo; onClose: () => void; onSaved: (p: CustomerPo) => void }) {
  const [p, setP] = useState(po);
  const { busy, run } = useAction();
  const setLine = (i: number, patch: Partial<CustomerPo['lines'][number]>) => setP((x) => ({ ...x, lines: x.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));
  const save = () => run('save', () => api.savePo(po.id, { version: po.version, poNumber: p.poNumber, soldTo: p.soldTo, shipTo: p.shipTo, deliveryDate: p.deliveryDate, poValidTo: p.poValidTo, lines: p.lines }),
    (r) => (r.status === 'READY' ? 'Fixed - the PO is ready.' : 'Saved - some points still need a fix.')).then((r) => { if (r) onSaved(r); });
  return (
    <Sheet open onClose={onClose} wide title={`Fix PO ${po.poNumber}`} subtitle="Change what is marked in red, then save - everything is checked again."
      footer={<Button kind="primary" className="w-full" busy={busy === 'save'} onClick={() => void save()}>Save and check again</Button>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="PO number"><input className={inputCls} value={p.poNumber} onChange={(e) => setP({ ...p, poNumber: e.target.value })} /></Field>
        <Field label="Deliver by"><input type="date" className={inputCls} value={p.deliveryDate} onChange={(e) => setP({ ...p, deliveryDate: e.target.value })} /></Field>
        <Field label="Customer"><ValuePicker field="soldTo" label="Customer" value={p.soldTo ? [p.soldTo] : []} onChange={(v) => setP({ ...p, soldTo: v[0] || '' })} multi={false} /></Field>
        <Field label="Deliver to (DC)"><ValuePicker field="shipTo" label="Deliver to" ctx={p.soldTo ? { soldTo: p.soldTo } : undefined} value={p.shipTo ? [p.shipTo] : []} onChange={(v) => setP({ ...p, shipTo: v[0] || '' })} multi={false} /></Field>
      </div>
      <p className="mb-2 mt-5 text-sm font-bold">Products</p>
      <div className="space-y-3">
        {p.lines.map((l, i) => (
          <div key={l.row} className={cx('rounded-2xl border p-3', l.issues.length ? 'border-bad/40 bg-bad/5' : 'border-line bg-panel')}>
            <p className="text-xs text-muted">Row {l.row}{l.article ? ` · retailer article ${l.article}` : ''}{l.ean ? ` · EAN ${l.ean}` : ''}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]">
              <ValuePicker field="material" label="Product" value={l.material ? [l.material] : []} onChange={(v) => setLine(i, { material: v[0] || '', issues: [] })} multi={false} placeholder="Choose the SAP product" />
              <input type="number" aria-label="Quantity" className={inputCls} value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value) })} />
              <input type="number" aria-label="PO price" placeholder="PO price" className={inputCls} value={l.price ?? ''} onChange={(e) => setLine(i, { price: e.target.value === '' ? null : Number(e.target.value) })} />
              <Button kind="ghost" aria-label="Remove product" icon={<Trash2 size={16} />} onClick={() => setP((x) => ({ ...x, lines: x.lines.filter((_, j) => j !== i) }))} />
            </div>
            {l.issues.map((t) => <p key={t} className="mt-1 text-xs font-semibold text-bad">{t}</p>)}
          </div>
        ))}
      </div>
    </Sheet>
  );
}
