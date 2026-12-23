'use client';
/**
 * Finished goods stock (FERT + scheme material FRT2) of a plant, the way MMBE / MB52 / MB5M show it in SAP, in one screen:
 *   By material  - every stock type, what is already held for customers (open deliveries per batch, confirmed open
 *                  orders per plant), free to sell, nearest expiry, value; tap a row for its batches and the
 *                  orders / deliveries holding it.
 *   Batches      - one row per storage location + batch with manufacture / expiry date, days left, shelf life %, MRP.
 *   Material ledger - T form: Dr "To" opening stock and receipts, Cr "By" issues and closing stock; every movement type
 *                  incl. Emami's own 9xx, material-to-material, physical inventory, stock type changes.
 * Excel export with the app's own xlsx writer, PDF through the browser's print (print stylesheet prints the ledger only).
 */
import { useEffect, useMemo, useState } from 'react';
import { BookOpenText, Boxes, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { writeBook, type Cell } from '@/lib/excel';
import { inr, qty } from '@/lib/format';
import { Named, named } from '@/lib/names';
import { SortTh, sortRows, type Sort } from '@/lib/sort';
import type { ExpiryBand, FgBatch, FgBatchPage, FgMaterial, FgStock, Me, StockLedger, StockMoveLine } from '@/lib/types';
import { DocLink } from '../Documents';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, SearchBox, Sheet, Tabs, ValuePicker, cx, inputCls, useLoad, useNav } from '../ui';
import { dt, presets } from './CustomerLedger';

const BAND: Record<ExpiryBand, { label: string; tone: 'good' | 'info' | 'warn' | 'bad' | 'muted' }> = {
  EXPIRED: { label: 'Expired', tone: 'bad' }, D30: { label: '30 days or less', tone: 'bad' }, D60: { label: '31-60 days', tone: 'warn' },
  D90: { label: '61-90 days', tone: 'warn' }, D180: { label: '91-180 days', tone: 'info' }, OK: { label: 'More than 180 days', tone: 'good' }, NONE: { label: 'No expiry date', tone: 'muted' },
};
type Tab = 'materials' | 'batches' | 'ledger';
const num = (n: number | null | undefined) => (n ? qty(n) : '-');

export default function StockScreen({ me, initialTab }: { me: Me; initialTab?: Tab }) {
  const { route, go } = useNav();
  const tab = (['materials', 'batches', 'ledger'].includes(route.query.tab) ? route.query.tab : initialTab || 'materials') as Tab;
  const plant = route.query.plant || me.scope?.plants?.[0] || '';
  const setQ = (q: Record<string, string>) => go(route.to.replace(/^\//, '').startsWith('reports') ? '/reports' : '/fg-stock', { ...route.query, ...q });
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ id: 'materials' as Tab, label: 'Stock by material' }, { id: 'batches' as Tab, label: 'Batches and expiry' }, { id: 'ledger' as Tab, label: 'Material ledger (T form)' }]}
        value={tab} onChange={(t) => setQ({ tab: t })} />
      {tab === 'ledger' ? <LedgerView plant={plant} setQ={setQ} /> : <StockView tab={tab} plant={plant} setQ={setQ} />}
    </div>
  );
}

// ---------------------------------------------------------------- stock

function StockView({ tab, plant, setQ }: { tab: Tab; plant: string; setQ: (q: Record<string, string>) => void }) {
  const [refresh, setRefresh] = useState(0);
  const { data, error, loading, reload } = useLoad<FgStock | null>(() => (plant ? api.fgStock(plant, refresh > 0) : Promise.resolve(null)), [plant, refresh]);
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [type, setType] = useState('');
  const [bands, setBands] = useState<ExpiryBand[]>([]);
  const [onlyHeld, setOnlyHeld] = useState(false);
  const [onlyQb, setOnlyQb] = useState(false);
  const [open, setOpen] = useState<FgMaterial | null>(null);
  // brand = Emami's brand (ZBRANDCODE / ZSALESBRAND) where the material has one, else the product-hierarchy brand
  const brandOf = (m: { zBrandCode: string; salesBrand: string; brand: string; brandName: string }) => (m.zBrandCode ? [m.zBrandCode, named(m.salesBrand, m.zBrandCode)] : [m.brand, m.brandName]) as [string, string];
  const brands = useMemo(() => [...new Map((data?.materials || []).map(brandOf)).entries()].filter(([b]) => b).sort((a, b) => a[1].localeCompare(b[1])), [data]);
  const s = search.trim().toLowerCase();
  const hit = (x: { material: string; materialText: string; brand: string; zBrandCode: string; materialType: string; skuGroupCrs: string; skuGroup: string; salesBrand: string }, extra = '') =>
    (!s || `${x.material} ${x.materialText} ${x.skuGroupCrs} ${x.skuGroup} ${x.salesBrand} ${extra}`.toLowerCase().includes(s)) && (!brand || (x.zBrandCode || x.brand) === brand) && (!type || x.materialType === type);
  const mats = useMemo(() => (data?.materials || []).filter((m) => hit(m) && (!bands.length || m.bands.some((b) => bands.includes(b))) && (!onlyQb || m.notFree)
    && (!onlyHeld || m.openDelivery + m.confirmedOrder > 0)), [data, s, brand, type, bands, onlyQb, onlyHeld]); // eslint-disable-line react-hooks/exhaustive-deps
  // batch rows: filtered and paged on the server (100 a page), only for the Batches tab
  const [page, setPage] = useState(1);
  const [bsort, setBsort] = useState<Sort>(null);
  const [q, setQd] = useState('');
  useEffect(() => { const t = setTimeout(() => setQd(search), 350); return () => clearTimeout(t); }, [search]);
  const bf = { q, brand, type, bands, notFree: onlyQb, held: onlyHeld, ...(bsort ? { sort: bsort.key, dir: bsort.dir } : {}) };
  useEffect(() => setPage(1), [plant, q, brand, type, bands, onlyQb, onlyHeld, bsort]);
  const batches = useLoad<FgBatchPage | null>(() => (plant && data && tab === 'batches' ? api.fgBatches(plant, { ...bf, page }) : Promise.resolve(null)),
    [plant, data, tab, page, q, brand, type, bands.join(','), onlyQb, onlyHeld, bsort?.key, bsort?.dir]); // eslint-disable-line react-hooks/exhaustive-deps

  const [busy, setBusy] = useState(false);
  const toExcel = async () => {
    if (!data) return;
    setBusy(true);
    try {
    const rows = (await api.fgBatches(plant, { ...bf, all: true })).rows;
    const m: Cell[][] = [['Material', 'Description', 'Type', 'Brand', 'Product line', 'Material group', 'Brand code', 'Brand name', 'SKU group code', 'SKU group name', 'Brand (ZBRAND)', 'Sub-brand', 'SKU group code (old)', 'SKU group (old)', 'Scheme flag', 'Business', 'Unit', 'Unrestricted', 'Quality', 'Blocked', 'Restricted', 'In transfer', 'Returns', 'Total', 'Cases',
      'On open deliveries', 'Confirmed open orders', 'Open order qty', 'Orders', 'Free to sell', 'Batches', 'Storage locations', 'Nearest expiry', 'Expired qty', 'Expiring in 90 days', 'Value (Rs)'],
    ...mats.map((x) => [x.material, x.materialText, x.materialType, named(x.brandName, x.brand), named(x.productLineName, x.productLine), named(x.materialGroupText, x.materialGroup), x.zBrandCode, x.salesBrand, x.skuGroupCodeCrs, x.skuGroupCrs, x.zBrand, x.subBrand, x.skuGroupCode, x.skuGroup, x.schemeFlag, x.business, x.uom, x.unrestricted, x.quality, x.blocked,
      x.restricted, x.inTransfer, x.returnsBlocked, x.total, x.cases, x.openDelivery, x.confirmedOrder, x.openOrder, x.orderCount, x.freeToSell, x.batches, x.storageLocations.join(', '), x.nearestExpiry, x.expired, x.nearExpiry, x.value])];
    const b: Cell[][] = [['Plant', 'Storage location', 'Material', 'Description', 'Type', 'Brand', 'Brand code', 'Brand name', 'SKU group code', 'SKU group name', 'Brand (ZBRAND)', 'Sub-brand', 'SKU group code (old)', 'SKU group (old)', 'Scheme flag', 'Business', 'Batch', 'Batch restricted', 'Manufactured', 'Expiry', 'Days to expiry', 'Shelf life left %', 'Age (days)', 'Min. shelf life (days)',
      'Unrestricted', 'Quality', 'Blocked', 'Restricted', 'In transfer', 'Returns', 'Total', 'Cases', 'On open deliveries', 'Available in batch', 'MRP', 'Price per unit', 'Value (Rs)', 'Unit'],
    ...rows.map((x) => [named(x.plantName, x.plant), named(x.storageLocationName, x.storageLocation), x.material, x.materialText, x.materialType, named(x.brandName, x.brand), x.zBrandCode, x.salesBrand, x.skuGroupCodeCrs, x.skuGroupCrs, x.zBrand, x.subBrand, x.skuGroupCode, x.skuGroup, x.schemeFlag, x.business, x.batch, x.batchRestricted ? 'Yes' : '', x.mfgDate, x.expiryDate,
      x.daysToExpiry, x.shelfLifePct, x.ageDays, x.minShelfLife, x.unrestricted, x.quality, x.blocked, x.restricted, x.inTransfer, x.returnsBlocked, x.total, x.cases, x.openDelivery, x.availableInBatch, x.mrp, x.unitPrice, x.value, x.uom])];
    await writeBook(`FG_stock_${plant}_${data.asOf}.xlsx`, [{ name: 'By material', rows: m, freeze: { rows: 1 } }, { name: 'Batches', rows: b, freeze: { rows: 1 } }]);
    } finally { setBusy(false); }
  };

  return (
    <>
      <Card title="Finished goods stock" sub="Finished goods and scheme material from SAP: every stock type, batch, expiry, what is held for customers, and value">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Field label="Plant" required>
            <ValuePicker field="plant" label="Plant" value={plant ? [plant] : []} multi={false} onChange={(v) => setQ({ plant: v[0] || '' })} />
          </Field>
          <Field label="Find">
            <SearchBox value={search} onChange={setSearch} placeholder="Material, name or batch" />
          </Field>
        </div>
        {data && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select className={cx(inputCls, 'h-9')} style={{ width: 'auto', maxWidth: '100%' }} value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Brand">
              <option value="">All brands</option>
              {brands.map(([b, n]) => <option key={b} value={b}>{named(n, b)}</option>)}
            </select>
            <select className={cx(inputCls, 'h-9')} style={{ width: 'auto', maxWidth: '100%' }} value={type} onChange={(e) => setType(e.target.value)} aria-label="Material type">
              <option value="">Finished goods and scheme</option><option value="FERT">Finished goods (FERT)</option><option value="FRT2">Scheme material (FRT2)</option>
            </select>
            {(['EXPIRED', 'D30', 'D60', 'D90', 'D180'] as ExpiryBand[]).map((b) => (
              <button key={b} type="button" onClick={() => setBands((x) => (x.includes(b) ? x.filter((y) => y !== b) : [...x, b]))}
                className={cx('h-9 rounded-full px-3 text-[13px] font-medium', bands.includes(b) ? 'bg-accent text-white' : 'border border-line bg-panel hover:border-accent/40')}>{b === 'EXPIRED' ? 'Expired' : `Expiry ${BAND[b].label}`}</button>
            ))}
            <button type="button" onClick={() => setOnlyQb((x) => !x)} className={cx('h-9 rounded-full px-3 text-[13px] font-medium', onlyQb ? 'bg-accent text-white' : 'border border-line bg-panel')}>Quality / blocked only</button>
            <button type="button" onClick={() => setOnlyHeld((x) => !x)} className={cx('h-9 rounded-full px-3 text-[13px] font-medium', onlyHeld ? 'bg-accent text-white' : 'border border-line bg-panel')}>Held for customers</button>
            <span className="ml-auto flex gap-2">
              <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => setRefresh((n) => n + 1)} title="Read SAP again now">Refresh</Button>
              <Button size="sm" icon={<FileSpreadsheet size={14} />} busy={busy} onClick={() => void toExcel()}>Excel</Button>
            </span>
          </div>
        )}
      </Card>
      {!plant && <Empty icon={<Boxes />} title="Choose a plant" text="Stock is shown per plant (depot, CFA or factory): every batch with its expiry, what is already held for orders and deliveries, and what is free to sell." />}
      {plant && error && <ErrorBox text={error} retry={reload} />}
      {plant && loading && !data && <ListSkeleton rows={8} />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            {[['Stock value', inr(data.totals.value), `${data.totals.materials} materials, ${data.totals.batches} batches`], ['Unrestricted', qty(data.totals.unrestricted), 'free for use'],
              ['Quality + blocked', qty(data.totals.quality + data.totals.blocked), 'not saleable now'], ['Held for customers', qty(data.totals.openDelivery + data.totals.confirmedOrder), 'open deliveries + confirmed orders'],
              ['Expiring in 90 days', qty(data.totals.nearExpiry), 'sell first'], ['Expired', qty(data.totals.expired), data.totals.expired ? 'block or scrap' : 'none']].map(([k, v, h]) => (
              <div key={k} className="rounded-2xl border border-line bg-panel p-3">
                <p className="text-2xs font-bold uppercase tracking-wide text-muted">{k}</p>
                <p className="num text-lg font-bold">{v}</p>
                <p className="text-2xs text-muted">{h}</p>
              </div>
            ))}
          </div>
          {tab === 'materials' ? <MaterialTable rows={mats} onOpen={setOpen} /> : (
            <>
              {batches.error && <ErrorBox text={batches.error} retry={batches.reload} />}
              {!batches.data && batches.loading && <ListSkeleton rows={8} />}
              {batches.data && <BatchTable rows={batches.data.rows} sort={bsort} onSort={setBsort} />}
              {batches.data && <Pager page={batches.data.page} pages={batches.data.pages} total={batches.data.total} size={batches.data.size} onPage={setPage} what="batches" />}
            </>
          )}
          <p className="text-2xs text-faint">Quantities in the base unit of each material ({data.materials[0]?.uom || 'PC'}); cases use the carton (KAR) conversion. Held for customers: open deliveries per batch and confirmed open orders per material (the batch is fixed on the delivery). Free to sell = unrestricted - open deliveries - confirmed orders. As of {dt(data.asOf)}; SAP is read again every 5 minutes.</p>
          {open && <MaterialSheet m={open} onClose={() => setOpen(null)} onLedger={() => setQ({ tab: 'ledger', material: open.material })} />}
        </>
      )}
    </>
  );
}

const th = 'whitespace-nowrap px-3 py-2 font-bold';
function MaterialTable({ rows, onOpen }: { rows: FgMaterial[]; onOpen: (m: FgMaterial) => void }) {
  const [pg, setPg] = useState(1);
  const [sort, setSort] = useState<Sort>(null);
  useEffect(() => setPg(1), [rows, sort]);
  const sorted = useMemo(() => sortRows(rows, sort, (m, k) => (k === 'material' ? m.materialText : k === 'brand' ? m.salesBrand || m.brandName : k === 'other' ? m.restricted + m.inTransfer + m.returnsBlocked
    : (m as unknown as Record<string, unknown>)[k])), [rows, sort]);
  if (!rows.length) return <Empty icon={<Boxes />} title="Nothing matches" text="Change the filters." />;
  return (
    <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
      <table className="w-full text-left text-[13px]">
        <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
          {([['Material', 'material'], ['Brand / SKU group', 'brand'], ['Unrestricted', 'unrestricted'], ['Quality', 'quality'], ['Blocked', 'blocked'], ['Other', 'other'], ['Total', 'total'], ['Cases', 'cases'],
            ['On deliveries', 'openDelivery'], ['Confirmed orders', 'confirmedOrder'], ['Free to sell', 'freeToSell'], ['Nearest expiry', 'nearestExpiry'], ['Value', 'value']] as const)
            .map(([h, k], i) => <SortTh key={k} label={h} k={k} sort={sort} onSort={setSort} right={i >= 2 && i !== 11} />)}
        </tr></thead>
        <tbody className="divide-y divide-line">
          {sorted.slice((pg - 1) * 100, pg * 100).map((m) => (
            <tr key={m.material} className="cursor-pointer hover:bg-sunken/60" onClick={() => onOpen(m)}>
              <td className="min-w-[260px] px-3 py-1.5"><span className="font-semibold"><Named name={m.materialText} code={m.material} /></span>{m.scheme && <Badge tone="info" className="ml-1.5">Scheme</Badge>}</td>
              <td className="min-w-[200px] px-3 py-1.5 text-muted">{m.salesBrand ? named(m.salesBrand, m.zBrandCode) : named(m.brandName, m.brand) || '-'}{m.skuGroupCrs && <span className="block text-2xs">SKU group: {named(m.skuGroupCrs, m.skuGroupCodeCrs)}</span>}</td>
              <td className="num px-3 py-1.5 text-right">{num(m.unrestricted)}</td>
              <td className="num px-3 py-1.5 text-right">{num(m.quality)}</td>
              <td className="num px-3 py-1.5 text-right">{num(m.blocked)}</td>
              <td className="num px-3 py-1.5 text-right">{num(m.restricted + m.inTransfer + m.returnsBlocked)}</td>
              <td className="num px-3 py-1.5 text-right font-semibold">{qty(m.total)}</td>
              <td className="num px-3 py-1.5 text-right">{m.cases !== null ? qty(m.cases) : '-'}</td>
              <td className="num px-3 py-1.5 text-right">{num(m.openDelivery)}</td>
              <td className="num px-3 py-1.5 text-right">{num(m.confirmedOrder)}</td>
              <td className={cx('num px-3 py-1.5 text-right font-semibold', m.freeToSell < 0 && 'text-bad')}>{qty(m.freeToSell)}</td>
              <td className="whitespace-nowrap px-3 py-1.5">{m.nearestExpiry ? dt(m.nearestExpiry) : '-'}{m.expired > 0 && <Badge tone="bad" className="ml-1.5">Expired stock</Badge>}</td>
              <td className="num px-3 py-1.5 text-right">{inr(m.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pager page={pg} pages={Math.max(1, Math.ceil(rows.length / 100))} total={rows.length} size={100} onPage={setPg} what="materials" />
    </div>
  );
}

/** Page buttons under a list: shown only when there is more than one page. */
function Pager({ page, pages, total, size, onPage, what }: { page: number; pages: number; total: number; size: number; onPage: (p: number) => void; what: string }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 border-t border-line p-2 text-[13px]">
      <Button size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="text-muted">{((page - 1) * size + 1).toLocaleString('en-IN')}-{Math.min(total, page * size).toLocaleString('en-IN')} of {total.toLocaleString('en-IN')} {what}</span>
      <Button size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
    </div>
  );
}

const BATCH_COLS: [string, string][] = [['Material', 'material'], ['Storage location', 'storageLocation'], ['Batch', 'batch'], ['Manufactured', 'mfgDate'], ['Expiry', 'expiryDate'], ['Days left', 'daysToExpiry'],
  ['Shelf life', 'shelfLifePct'], ['Unrestricted', 'unrestricted'], ['Quality', 'quality'], ['Blocked', 'blocked'], ['Other', 'other'], ['On deliveries', 'openDelivery'], ['MRP', 'mrp'], ['Value', 'value']];
const batchVal = (r: FgBatch, k: string) => (k === 'material' ? r.materialText : k === 'other' ? r.restricted + r.inTransfer + r.returnsBlocked : (r as unknown as Record<string, unknown>)[k]);

/** sort + onSort given: the server sorts (paged list); without them the table sorts its own rows (drill-down). */
function BatchTable({ rows: given, compact, sort: outer, onSort }: { rows: FgBatch[]; compact?: boolean; sort?: Sort; onSort?: (s: Sort) => void }) {
  const [own, setOwn] = useState<Sort>(null);
  const sort = onSort ? outer ?? null : own;
  const rows = useMemo(() => (onSort ? given : sortRows(given, own, batchVal)), [given, own, onSort]);
  if (!rows.length) return <Empty icon={<Boxes />} title="No batches match" text="Change the filters." />;
  const cols = BATCH_COLS.filter(([, k]) => !compact || k !== 'material');
  return (
    <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
      <table className="w-full text-left text-[13px]">
        <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{cols.map(([h, k], i) => <SortTh key={k} label={h} k={k} sort={sort} onSort={onSort || setOwn} right={i >= cols.length - 9} />)}</tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={`${r.storageLocation}|${r.material}|${r.batch}`}>
              {!compact && <td className="min-w-[240px] px-3 py-1.5"><Named name={r.materialText} code={r.material} />{r.scheme && <Badge tone="info" className="ml-1.5">Scheme</Badge>}</td>}
              <td className="whitespace-nowrap px-3 py-1.5 text-muted"><Named name={r.storageLocationName} code={r.storageLocation} /></td>
              <td className="whitespace-nowrap px-3 py-1.5 font-mono text-2xs">{r.batch}{r.batchRestricted && <Badge tone="warn" className="ml-1.5">Restricted batch</Badge>}</td>
              <td className="whitespace-nowrap px-3 py-1.5">{r.mfgDate ? dt(r.mfgDate) : '-'}</td>
              <td className="whitespace-nowrap px-3 py-1.5">{r.expiryDate ? dt(r.expiryDate) : '-'} <Badge tone={BAND[r.expiryBand].tone}>{BAND[r.expiryBand].label}</Badge></td>
              <td className={cx('num px-3 py-1.5 text-right', r.belowMinShelfLife && 'font-semibold text-bad')} title={r.belowMinShelfLife ? `Below the minimum remaining shelf life of ${r.minShelfLife} days` : undefined}>{r.daysToExpiry ?? '-'}</td>
              <td className="num px-3 py-1.5 text-right">{r.shelfLifePct !== null ? `${r.shelfLifePct}%` : '-'}</td>
              <td className="num px-3 py-1.5 text-right">{num(r.unrestricted)}</td>
              <td className="num px-3 py-1.5 text-right">{num(r.quality)}</td>
              <td className="num px-3 py-1.5 text-right">{num(r.blocked)}</td>
              <td className="num px-3 py-1.5 text-right">{num(r.restricted + r.inTransfer + r.returnsBlocked)}</td>
              <td className="num px-3 py-1.5 text-right">{num(r.openDelivery)}</td>
              <td className="num px-3 py-1.5 text-right">{r.mrp ? inr(r.mrp, true) : '-'}</td>
              <td className="num px-3 py-1.5 text-right">{inr(r.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Drill-down: batches of one material and the orders / deliveries holding its stock. */
function MaterialSheet({ m, onClose, onLedger }: { m: FgMaterial; onClose: () => void; onLedger: () => void }) {
  const h = useLoad(() => api.fgHolders(m.plant, m.material), [m.plant, m.material]);
  const b = useLoad(() => api.fgBatches(m.plant, { material: m.material, size: 500 }), [m.plant, m.material]);
  const rows = b.data?.rows || [];
  return (
    <Sheet open onClose={onClose} wide title={named(m.materialText, m.material)} subtitle={`${named(m.plantName, m.plant)} · ${m.salesBrand ? named(m.salesBrand, m.zBrandCode) : named(m.brandName, m.brand)}${m.skuGroupCrs ? ` · SKU group ${named(m.skuGroupCrs, m.skuGroupCodeCrs)}` : ''} · ${m.materialType === 'FRT2' ? 'Scheme material' : 'Finished goods'}`}
      footer={<Button icon={<BookOpenText size={14} />} onClick={onLedger}>Material ledger</Button>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[['Total stock', qty(m.total)], ['Unrestricted', qty(m.unrestricted)], ['Held for customers', qty(m.openDelivery + m.confirmedOrder)], ['Free to sell', qty(m.freeToSell)]].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-sunken/40 p-2.5"><p className="text-2xs font-bold uppercase text-muted">{k}</p><p className="num font-bold">{v}</p></div>
          ))}
        </div>
        <div><p className="mb-1.5 text-sm font-bold">Batches ({m.batches})</p>{b.error && <ErrorBox text={b.error} retry={b.reload} />}{b.loading && !b.data ? <ListSkeleton rows={3} /> : <BatchTable rows={rows} compact />}</div>
        <div>
          <p className="mb-1.5 text-sm font-bold">Holding this stock</p>
          {h.error && <ErrorBox text={h.error} retry={h.reload} />}
          {h.loading && !h.data && <ListSkeleton rows={3} />}
          {h.data && !h.data.orders.length && !h.data.deliveries.length && <p className="text-[13px] text-muted">No open order or delivery holds this material at this plant.</p>}
          {h.data && [...h.data.deliveries, ...h.data.orders].length > 0 && (
            <div className="scroll-thin overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-[13px]">
                <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Document', 'Customer', 'Date', 'Batch', 'Open', 'Confirmed'].map((x) => <th key={x} className={cx(th, ['Open', 'Confirmed'].includes(x) && 'text-right')}>{x}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {[...h.data.deliveries, ...h.data.orders].map((x) => (
                    <tr key={`${x.kind}${x.document}${x.item}${x.scheduleLine}`}>
                      <td className="whitespace-nowrap px-3 py-1.5"><Badge tone={x.kind === 'delivery' ? 'info' : 'muted'} className="mr-1.5">{x.kind === 'delivery' ? 'Delivery' : 'Order'}</Badge><DocLink kind={x.kind === 'delivery' ? 'delivery' : 'sales'} no={x.document} /></td>
                      <td className="px-3 py-1.5"><Named name={x.customerName} code={x.customer} /></td>
                      <td className="whitespace-nowrap px-3 py-1.5">{x.date ? dt(x.date) : '-'}</td>
                      <td className="px-3 py-1.5 font-mono text-2xs">{x.batch || '-'}</td>
                      <td className="num px-3 py-1.5 text-right">{qty(x.openQty)}</td>
                      <td className="num px-3 py-1.5 text-right">{qty(x.confirmedQty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- material ledger (T form)

function LedgerView({ plant, setQ }: { plant: string; setQ: (q: Record<string, string>) => void }) {
  const { route } = useNav();
  const P = useMemo(presets, []);
  const material = route.query.material || '';
  const [sloc, setSloc] = useState(route.query.sloc || '');
  const [batch, setBatch] = useState(route.query.batch || '');
  const [preset, setPreset] = useState('fy');
  const [from, setFrom] = useState(P.find((p) => p.id === 'fy')!.from);
  const [to, setTo] = useState(P.find((p) => p.id === 'fy')!.to);
  const [internal, setInternal] = useState(false);
  const [view, setView] = useState<'summary' | 'detail' | 'datewise'>('summary');
  const [page, setPage] = useState(1);
  const ready = !!(plant && material);
  useEffect(() => setPage(1), [plant, material, from, to, sloc, batch, internal]);
  const query = { plant, material, from, to, sloc, batch, internal };
  const { data, error, loading, reload } = useLoad<StockLedger | null>(() => (ready ? api.stockLedger({ ...query, page }) : Promise.resolve(null)), [plant, material, from, to, sloc, batch, internal, page]);
  const loadAll = () => api.stockLedger({ ...query, all: true });
  const pick = (id: string) => { const p = P.find((x) => x.id === id); setPreset(id); if (p) { setFrom(p.from); setTo(p.to); } };
  return (
    <>
      <Card className="no-print" title="Material ledger (T form)" sub="Every stock movement of a material at a plant from SAP material documents, with opening and closing stock">
        <div className="grid gap-3 md:grid-cols-4">
          <Field label="Plant" required><ValuePicker field="plant" label="Plant" value={plant ? [plant] : []} multi={false} onChange={(v) => setQ({ plant: v[0] || '' })} /></Field>
          <Field label="Material" required><ValuePicker field="material" label="Material" value={material ? [material] : []} multi={false} ctx={plant ? { plant } : undefined} onChange={(v) => setQ({ material: v[0] || '' })} /></Field>
          <Field label="Storage location (optional)"><ValuePicker field="storageLocation" label="Storage location" value={sloc ? [sloc] : []} multi={false} ctx={plant ? { plant } : undefined} onChange={(v) => setSloc(v[0] || '')} /></Field>
          <Field label="Batch (optional)"><input className={inputCls} value={batch} maxLength={10} placeholder="All batches" onChange={(e) => setBatch(e.target.value.toUpperCase().replace(/[^0-9A-Z_-]/g, ''))} /></Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {P.map((p) => <button key={p.id} type="button" onClick={() => pick(p.id)} className={cx('h-9 rounded-full px-3 text-[13px] font-medium', preset === p.id ? 'bg-accent text-white' : 'border border-line bg-panel hover:border-accent/40')}>{p.label}</button>)}
          <button type="button" onClick={() => setPreset('custom')} className={cx('h-9 rounded-full px-3 text-[13px] font-medium', preset === 'custom' ? 'bg-accent text-white' : 'border border-line bg-panel hover:border-accent/40')}>Custom</button>
          <label className="ml-auto flex items-center gap-2 text-[13px]"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} /> Show moves inside the plant (storage location, stock type)</label>
        </div>
        {preset === 'custom' && (
          <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
            <Field label="From"><input type="date" className={inputCls} value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
            <Field label="To"><input type="date" className={inputCls} value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
          </div>
        )}
      </Card>
      {!ready && <Empty icon={<BookOpenText />} title="Choose a plant and a material" text="The ledger lists every receipt (Dr) and issue (Cr) of the period - goods receipts, stock transfers, sales deliveries, returns, material-to-material, physical inventory, scrapping and Emami's own movement types - with stock brought forward and carried down." />}
      {ready && error && <ErrorBox text={error} retry={reload} />}
      {ready && loading && !data && <ListSkeleton rows={6} />}
      {data && <LedgerBody l={data} view={view} setView={setView} loadAll={loadAll} onPage={setPage} />}
    </>
  );
}

function LedgerBody({ l, view, setView, loadAll, onPage }: { l: StockLedger; view: 'summary' | 'detail' | 'datewise'; setView: (v: 'summary' | 'detail' | 'datewise') => void;
  loadAll: () => Promise<StockLedger>; onPage: (p: number) => void }) {
  const a = l.attrs;
  const attrLine = a ? [a.materialType === 'FRT2' ? 'Scheme material (FRT2)' : a.materialType, a.salesBrand && `Brand ${named(a.salesBrand, a.zBrandCode)}`, a.skuGroupCrs && `SKU group ${named(a.skuGroupCrs, a.skuGroupCodeCrs)}`,
    a.subBrand && `Sub-brand ${a.subBrand}`,
    a.business && `Business ${a.business}`].filter(Boolean).join(' · ') : '';
  const [busy, setBusy] = useState(false);
  const scope = [named(l.plantName, l.plant), l.storageLocation ? `storage location ${l.storageLocation}` : 'all storage locations', l.batch ? `batch ${l.batch}` : 'all batches'].join(' · ');
  const toExcel = async () => {
    setBusy(true);
    try {
      const full = await loadAll();
      const rows: Cell[][] = [['Material ledger'], [`Material: ${named(l.materialText, l.material)}`], ...(attrLine ? [[attrLine]] : []), [scope], [`Period: ${dt(l.from)} to ${dt(l.to)}`, '', '', '', '', '', '', '', `Unit: ${l.uom}`], [],
        ['Date', 'Movement type', 'Movement', 'Group', 'Material document', 'Item', 'Storage location', 'Batch', 'Receipt (Dr)', 'Issue (Cr)', 'Balance', 'Value (Rs)', 'Customer', 'Vendor', 'PO / STO', 'Delivery',
          'Other material', 'Other plant', 'Other storage location', 'Phys. inventory doc', 'Reversal of', 'Reference', 'Entered by', 'Text'],
        [dt(l.from), '', 'Opening stock b/d', '', '', '', '', '', '', '', l.opening],
        ...full.statement.map((x) => [dt(x.postingDate), x.movementType, x.movementText, x.group, x.document, x.item, x.storageLocation, x.batch, x.receipt || '', x.issue || '', x.balance, x.value, x.customer, x.vendor, x.purchaseOrder,
          x.delivery, x.counterMaterial, x.counterPlant, x.counterStorageLocation, x.physInvDoc, x.reversedDoc, x.reference, x.enteredBy, x.text]),
        [dt(l.to), '', 'Closing stock c/d', '', '', '', '', '', '', '', l.closing], [], ['Totals', '', '', '', '', '', '', '', l.receipts, l.issues]];
      await writeBook(`Material_ledger_${l.plant}_${l.material}_${l.from}_${l.to}.xlsx`, [{ name: 'Ledger', rows, freeze: { rows: 6 } }]);
    } finally { setBusy(false); }
  };
  return (
    <div className="print-area space-y-4">
      <Card>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="print-only text-xs text-muted">Material ledger · printed {dt(new Date().toISOString().slice(0, 10))}</p>
            <p className="text-lg font-bold"><Named name={l.materialText} code={l.material} /></p>
            <p className="text-[13px] text-muted">{scope} · {dt(l.from)} to {dt(l.to)} · quantities in {l.uom || 'base unit'}</p>
            {attrLine && <p className="text-[13px] text-muted">{attrLine}</p>}
          </div>
          <div className="no-print flex gap-2">
            <Button size="sm" icon={<FileSpreadsheet size={14} />} busy={busy} onClick={() => void toExcel()}>Excel</Button>
            <Button size="sm" icon={<Printer size={14} />} onClick={() => window.print()} title="Opens the print window - choose Save as PDF">PDF</Button>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['Opening stock', qty(l.opening)], ['Receipts (Dr)', qty(l.receipts)], ['Issues (Cr)', qty(l.issues)], ['Closing stock', qty(l.closing)]].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-sunken/40 p-3"><p className="text-2xs font-bold uppercase tracking-wide text-muted">{k}</p><p className="num text-base font-bold">{v}</p></div>
          ))}
        </div>
        {(l.internalHidden > 0 || l.customTypes.length > 0) && (
          <p className="mt-2 text-2xs text-muted">
            {l.internalHidden > 0 && `${l.internalHidden} line(s) moved stock only inside the plant and add up to zero; they are left out (tick "Show moves inside the plant" to see them). `}
            {l.customTypes.length > 0 && `Emami's own movement types in this period: ${l.customTypes.join(', ')}.`}
          </p>
        )}
      </Card>
      <div className="no-print"><Tabs tabs={[{ id: 'summary' as const, label: 'T form by movement type' }, { id: 'detail' as const, label: 'T form, every document' }, { id: 'datewise' as const, label: 'Date-wise with balance' }]} value={view} onChange={setView} /></div>
      {view === 'datewise' ? <DateWise l={l} /> : <TForm l={l} detail={view === 'detail'} />}
      {view !== 'summary' && <div className="no-print rounded-2xl border border-line bg-panel"><Pager page={l.page} pages={l.pages} total={l.lineCount} size={l.size} onPage={onPage} what="lines" /></div>}
      {view !== 'summary' && l.pages > 1 && <p className="text-2xs text-muted">Totals, opening and closing stock are for the whole period; the lines come {l.size} a page. Excel has every line.</p>}
      <p className="text-2xs text-faint">Receipt or issue is taken from each SAP material document line (debit / credit), so standard and Emami movement types all count. Opening stock = stock today in SAP less the net movements from the start date. Only the plant&rsquo;s own stock (no consignment or sales order stock).</p>
    </div>
  );
}

function Side({ title, word, open, close, total, uom, children }: { title: string; word: 'To' | 'By'; open: number | null; close: number | null; total: number; uom: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <p className="border-b-2 border-ink px-3 py-2 text-center text-sm font-bold">{title}</p>
      <table className="w-full text-left text-[13px]">
        <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted"><th className="px-3 py-1.5 font-bold">Date</th><th className="px-2 py-1.5 font-bold">Particulars</th><th className="px-3 py-1.5 text-right font-bold">Qty ({uom})</th></tr></thead>
        <tbody className="divide-y divide-line">
          {open !== null && <tr className="bg-sunken/40 font-semibold"><td className="px-3 py-1.5" /><td className="px-2 py-1.5 italic">{word} Opening stock b/d</td><td className="num px-3 py-1.5 text-right">{qty(open)}</td></tr>}
          {children}
          {close !== null && <tr className="bg-sunken/40 font-semibold"><td className="px-3 py-1.5" /><td className="px-2 py-1.5 italic">{word} Closing stock c/d</td><td className="num px-3 py-1.5 text-right">{qty(close)}</td></tr>}
        </tbody>
      </table>
      <div className="mt-auto flex justify-between border-y-[3px] border-double border-ink px-3 py-2 text-sm font-bold"><span>Total</span><span className="num">{qty(total)}</span></div>
    </div>
  );
}

const mvName = (t: string, text: string, group: string) => `${group}${text ? ` - ${text}` : ''} (${t})`;
function LineRow({ x, word }: { x: StockMoveLine; word: 'To' | 'By' }) {
  const who = x.customer ? `customer ${x.customer}` : x.vendor ? `vendor ${x.vendor}` : x.counterPlant ? `plant ${x.counterPlant}` : x.counterMaterial ? `material ${x.counterMaterial}` : x.counterStorageLocation ? `storage location ${x.counterStorageLocation}` : '';
  return (
    <tr>
      <td className="whitespace-nowrap px-3 py-1.5 align-top">{dt(x.postingDate)}</td>
      <td className="px-2 py-1.5">
        <span>{word} {mvName(x.movementType, x.movementText, x.group)}</span>
        <span className="block text-2xs text-muted">Doc {x.document}/{x.item}{x.batch ? ` · batch ${x.batch}` : ''} · {x.storageLocation}{who ? ` · ${who}` : ''}{x.delivery ? ` · delivery ${x.delivery}` : ''}{x.physInvDoc ? ` · phys. inventory ${x.physInvDoc}` : ''}{x.reversedDoc ? ` · reverses ${x.reversedDoc}` : ''}{x.internal ? ' · inside the plant' : ''}</span>
      </td>
      <td className="num whitespace-nowrap px-3 py-1.5 text-right align-top">{qty(x.receipt || x.issue)}</td>
    </tr>
  );
}

function TForm({ l, detail }: { l: StockLedger; detail: boolean }) {
  if (!l.statement.length && Math.abs(l.opening) < 0.0005) return <Empty icon={<BookOpenText />} title="No movements in this period" text="Choose a longer period." />;
  const sumRow = (s: StockLedger['summary']['dr'][number], word: 'To' | 'By') => (
    <tr key={s.movementType}><td className="px-3 py-1.5 text-muted">{s.lines} doc.</td><td className="px-2 py-1.5">{word} {mvName(s.movementType, s.movementText, s.group)}</td><td className="num px-3 py-1.5 text-right">{qty(s.qty)}</td></tr>
  );
  return (
    <div className="grid overflow-hidden rounded-2xl border border-line bg-panel md:grid-cols-2 md:divide-x-2 md:divide-ink print:grid-cols-2 print:divide-x-2 print:divide-ink print:text-[11px]">
      <Side title="Dr (receipts)" word="To" uom={l.uom} open={l.opening >= 0 ? l.opening : null} close={l.closing < 0 ? -l.closing : null} total={l.totals.dr}>
        {detail ? l.statement.filter((x) => x.receipt).map((x) => <LineRow key={`${x.document}${x.year}${x.item}`} x={x} word="To" />) : l.summary.dr.map((s) => sumRow(s, 'To'))}
      </Side>
      <div className="flex flex-col border-t-2 border-ink md:border-t-0 print:border-t-0">
        <Side title="Cr (issues)" word="By" uom={l.uom} open={l.opening < 0 ? -l.opening : null} close={l.closing >= 0 ? l.closing : null} total={l.totals.cr}>
          {detail ? l.statement.filter((x) => x.issue).map((x) => <LineRow key={`${x.document}${x.year}${x.item}`} x={x} word="By" />) : l.summary.cr.map((s) => sumRow(s, 'By'))}
        </Side>
      </div>
    </div>
  );
}

function DateWise({ l }: { l: StockLedger }) {
  return (
    <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
      <table className="w-full text-left text-[13px]">
        <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Date', 'Movement', 'Document', 'Batch', 'Storage location', 'Receipt', 'Issue', 'Balance'].map((h) => <th key={h} className={cx(th, ['Receipt', 'Issue', 'Balance'].includes(h) && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          {l.page === 1 && <tr className="bg-sunken/40 font-semibold"><td className="px-3 py-1.5">{dt(l.from)}</td><td className="px-3 py-1.5 italic" colSpan={6}>Opening stock</td><td className="num px-3 py-1.5 text-right">{qty(l.opening)}</td></tr>}
          {l.statement.map((x) => (
            <tr key={`${x.document}${x.year}${x.item}`}>
              <td className="whitespace-nowrap px-3 py-1.5">{dt(x.postingDate)}</td>
              <td className="px-3 py-1.5">{mvName(x.movementType, x.movementText, x.group)}</td>
              <td className="whitespace-nowrap px-3 py-1.5 font-mono text-2xs">{x.document}/{x.item}</td>
              <td className="px-3 py-1.5 font-mono text-2xs">{x.batch || '-'}</td>
              <td className="px-3 py-1.5">{x.storageLocation}</td>
              <td className="num px-3 py-1.5 text-right">{x.receipt ? qty(x.receipt) : ''}</td>
              <td className="num px-3 py-1.5 text-right">{x.issue ? qty(x.issue) : ''}</td>
              <td className="num px-3 py-1.5 text-right">{qty(x.balance)}</td>
            </tr>
          ))}
          {l.page === l.pages && <tr className="border-t-2 border-ink font-bold"><td className="px-3 py-2">{dt(l.to)}</td><td className="px-3 py-2" colSpan={4}>Totals and closing stock</td><td className="num px-3 py-2 text-right">{qty(l.receipts)}</td><td className="num px-3 py-2 text-right">{qty(l.issues)}</td><td className="num px-3 py-2 text-right">{qty(l.closing)}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
