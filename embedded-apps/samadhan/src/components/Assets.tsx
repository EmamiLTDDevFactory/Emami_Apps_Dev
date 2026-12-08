'use client';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRightLeft, BadgeCheck, Boxes, Building2, CheckCircle2, Download, IndianRupee, PackagePlus, Printer, Search, Tag, Undo2, UserPlus, Users, Warehouse } from 'lucide-react';
import { assetsApi } from '@/lib/api';
import { useSamadhan } from '@/lib/context';
import { fmtDate, fmtNum } from '@/lib/format';
import type { AssetAssignment, AssetPersonDetail, AssetPersonRow, AssetSummary, ConfigItem } from '@/lib/types';
import { Button, Card, Drawer, Empty, Field, Kpi, Notice, Pill, Skeleton, Spinner, Table, cx, inputBase, inputCls, textareaCls } from './ui';

/*
   Asset management (2026-12-06, migration 7.17) on top of the CMDB:
     - Receive stock: one purchase (invoice / PO) of up to 500 identical items, each with its own generated asset tag
       (EML-LAP-00001) and serial number; printable labels with a Code 39 barcode any scanner reads.
     - Handover / transfer / return with dates, condition and accessories (HandoverPanel in the item drawer).
     - People: who has what, per employee / department / company; one person's assets and history (leaver clearance).
     - Reports: totals and value, by class / department / company / site / age, data-quality checks, handover register.
   Everything exports to Excel (cells starting with = + - @ are neutralised).
*/
const sel = cx('h-9 w-full', inputBase);
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
export const rupees = (v: number | null | undefined) => (v ? `₹${fmtNum(Math.round(v))}` : '—');
const todayIst = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const safeCell = (v: unknown) => { const s = v === null || v === undefined ? '' : v; return typeof s === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; };

/** Excel download (xlsx loaded on demand). */
export async function exportSheet(file: string, sheets: { name: string; head: string[]; rows: unknown[][] }[]) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  for (const s of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([s.head, ...s.rows.map((r) => r.map(safeCell))]), s.name.slice(0, 31));
  XLSX.writeFile(wb, file);
}

// ---------- labels: Code 39 barcode (letters, digits, - . space / + % $), drawn as SVG, printed from a sandboxed frame ----------
const C39: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn', F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn', P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
  U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn', Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn', '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn', '*': 'nwnnwnwnn',
};
export function code39Svg(text: string, height = 40) {
  const chars = `*${text.toUpperCase().split('').filter((c) => C39[c] && c !== '*').join('')}*`;
  let x = 0;
  const bars: string[] = [];
  for (const ch of chars) {
    C39[ch].split('').forEach((w, i) => { const width = w === 'w' ? 3 : 1; if (i % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${width}" height="${height}"/>`); x += width; });
    x += 1; // gap between characters
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x} ${height}" preserveAspectRatio="none" width="100%" height="${height}" shape-rendering="crispEdges">${bars.join('')}</svg>`;
}
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
/** Prints asset labels (3 per row on A4) from a hidden frame: every value is HTML-escaped, the frame runs no script. */
export function printLabels(items: { code: string; name?: string | null; serialNo?: string | null }[], owner: string) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Asset labels</title><style>
    @page { size: A4; margin: 10mm } body { font-family: Arial, sans-serif; margin: 0 }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm }
    .l { border: 1px dashed #999; border-radius: 2mm; padding: 2.5mm 3mm; break-inside: avoid; height: 30mm; box-sizing: border-box; overflow: hidden }
    .o { font-size: 7pt; color: #444; text-transform: uppercase; letter-spacing: .5px } .c { font: bold 11pt monospace; margin-top: 1mm; text-align: center }
    .n { font-size: 7pt; color: #333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
  </style></head><body><div class="grid">${items.map((i) => `<div class="l"><div class="o">${esc(owner)}</div>${code39Svg(i.code, 34)}<div class="c">${esc(i.code)}</div><div class="n">${esc([i.name, i.serialNo ? `S/N ${i.serialNo}` : ''].filter(Boolean).join(' · '))}</div></div>`).join('')}</div></body></html>`;
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  // No scripts can run inside (no allow-scripts); same origin only so this page can call print() on it.
  f.setAttribute('sandbox', 'allow-same-origin allow-modals');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  f.srcdoc = html;
  f.onload = () => { try { f.contentWindow?.focus(); f.contentWindow?.print(); } finally { setTimeout(() => f.remove(), 60000); } };
  document.body.appendChild(f);
}

// ---------- receive stock ----------
export function ReceiveForm({ classes, statuses, onDone }: { classes: string[]; statuses: string[]; onDone: () => void }) {
  const { meta } = useSamadhan();
  const [f, setF] = useState<Record<string, string>>({ ciClass: 'Laptop', quantity: '1', condition: 'New', status: 'In stock', purchaseDate: todayIst() });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ count: number; items: { id: number; code: string; serialNo: string | null }[] } | null>(null);
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  const serials = (f.serials ?? '').split(/[\r\n,;]+/).map((s) => s.trim()).filter(Boolean);
  const txt = (k: string, label: string, type = 'text', hint?: string) => <Field label={label} hint={hint}><input type={type} className={inputCls} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} /></Field>;
  const submit = async () => {
    setBusy(true); setError('');
    try { const r = await assetsApi.receive({ ...f, serials: serials.join('\n') }); setDone(r); onDone(); } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  const name = f.name || [f.manufacturer, f.model].filter(Boolean).join(' ') || f.ciClass;
  if (done) return (
    <div className="space-y-3" data-testid="receive-done">
      <Notice tone="good">{done.count} item(s) added to stock with their own asset tags.</Notice>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => printLabels(done.items.map((i) => ({ ...i, name })), f.company || 'Property of Emami')}><Printer size={14} /> Print labels</Button>
        <Button onClick={() => exportSheet('Samadhan-received-assets.xlsx', [{ name: 'Received', head: ['Asset tag', 'Serial no', 'Name', 'Class', 'Invoice', 'PO'], rows: done.items.map((i) => [i.code, i.serialNo ?? '', name, f.ciClass, f.invoiceNo ?? '', f.poNumber ?? '']) }])}><Download size={14} /> Download list</Button>
        <Button onClick={() => { setDone(null); setF((x) => ({ ...x, serials: '', quantity: '1' })); }}><PackagePlus size={14} /> Receive more</Button>
      </div>
      <ul className="max-h-72 space-y-1 overflow-y-auto text-2xs">{done.items.map((i) => <li key={i.id} className="flex gap-3 rounded-lg bg-sunken px-2 py-1"><span className="num font-semibold text-accent">{i.code}</span><span className="text-muted">{i.serialNo ? `S/N ${i.serialNo}` : 'no serial'}</span></li>)}</ul>
    </div>
  );
  return (
    <div className="space-y-3" data-testid="receive-form">
      <p className="text-2xs text-muted">One purchase of identical items (e.g. 100 laptops on one invoice). Each item gets its own unique asset tag; paste the serial numbers one per line (from the delivery challan or a spreadsheet column).</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Class" required><select className={sel} value={f.ciClass} onChange={(e) => set('ciClass', e.target.value)}>{classes.map((c) => <option key={c}>{c}</option>)}</select></Field>
        {txt('quantity', 'Quantity (1 - 500)', 'number')}
        {txt('manufacturer', 'Manufacturer')}
        {txt('model', 'Model')}
        {txt('name', 'Name (optional)', 'text', `Default: ${name}`)}
        {txt('costAmount', 'Cost per item (₹)', 'number')}
        {txt('vendorName', 'Vendor')}
        {txt('invoiceNo', 'Invoice no')}
        {txt('poNumber', 'PO number')}
        {txt('purchaseDate', 'Purchase date', 'date')}
        {txt('warrantyEnd', 'Warranty end', 'date')}
        {txt('company', 'Company (legal entity)')}
        {txt('siteLocation', 'Store / site')}
        {txt('costCentre', 'Cost centre')}
        <Field label="Condition"><select className={sel} value={f.condition} onChange={(e) => set('condition', e.target.value)}>{['New', 'Good', 'Fair'].map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Status"><select className={sel} value={f.status} onChange={(e) => set('status', e.target.value)}>{statuses.filter((s) => ['In stock', 'Planned'].includes(s)).map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Owner group"><select className={sel} value={f.ownerGroupId ?? ''} onChange={(e) => set('ownerGroupId', e.target.value)}><option value="">—</option>{meta.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
      </div>
      <Field label={`Serial numbers (${serials.length} of ${f.quantity || 0})`} hint="One per line. Leave empty for items without serials (e.g. mice)."><textarea rows={5} className={cx(textareaCls, 'num')} value={f.serials ?? ''} onChange={(e) => set('serials', e.target.value)} /></Field>
      {serials.length > Number(f.quantity || 0) && <Notice tone="warn">More serial numbers than the quantity.</Notice>}
      {error && <Notice onClose={() => setError('')}>{error}</Notice>}
      <Button variant="primary" onClick={submit} disabled={busy}>{busy ? <Spinner /> : <PackagePlus size={14} />} Add {f.quantity || 0} to stock</Button>
    </div>
  );
}

// ---------- handover / transfer / return (inside the item drawer) ----------
export function HandoverPanel({ ci, assignments, manage, onChanged }: { ci: ConfigItem; assignments: AssetAssignment[]; manage: boolean; onChanged: () => void }) {
  const [mode, setMode] = useState<'assign' | 'transfer' | 'return' | null>(null);
  const [f, setF] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const open = assignments.find((a) => !a.returnedAt);
  const retired = ['Retired', 'Disposed'].includes(ci.status);
  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  const start = (m: 'assign' | 'transfer' | 'return') => { setMode(m); setError(''); setF(m === 'return' ? { returnedAt: todayIst(), condition: 'Good' } : { assignedAt: todayIst(), condition: ci.condition && m === 'transfer' ? ci.condition : 'Good', company: ci.company ?? '', location: ci.siteLocation ?? '' }); };
  const submit = async () => {
    setBusy(true); setError('');
    try {
      if (mode === 'return') await assetsApi.giveBack(ci.id, f);
      else await assetsApi.assign(ci.id, { ...f, transfer: mode === 'transfer' });
      setMode(null); onChanged();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  const txt = (k: string, label: string, type = 'text') => <Field label={label}><input type={type} className={inputCls} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} max={type === 'date' && k !== 'expectedReturn' ? todayIst() : undefined} /></Field>;
  const conditions = ['New', 'Good', 'Fair', 'Damaged', 'Not working'];
  return (
    <section data-testid="handover">
      <h4 className="mb-1 flex flex-wrap items-center gap-2 text-2xs font-bold uppercase tracking-wide text-muted">Custody (handover &amp; return)</h4>
      <div className="rounded-xl border border-line p-3 text-[13px]">
        {open ? (
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="font-bold">{open.employeeName}{open.employeeCode ? <span className="text-muted"> · {open.employeeCode}</span> : null}</div>
              <div className="text-2xs text-muted">{[open.employeeEmail, open.department, open.company].filter(Boolean).join(' · ')}</div>
              <div className="mt-1 flex flex-wrap gap-1.5 text-2xs">
                <Pill tone="good">Since {fmtDate(open.assignedAt)}</Pill>
                {open.expectedReturn && <Pill tone={open.expectedReturn < todayIst() ? 'bad' : 'neutral'}>Return by {fmtDate(open.expectedReturn)}</Pill>}
                {open.acknowledgedAt ? <Pill tone="good" title="The employee confirmed receipt in self-service">Receipt confirmed</Pill> : <Pill tone="warn">Receipt not confirmed yet</Pill>}
              </div>
              {open.accessories && <div className="mt-1 text-2xs">With: {open.accessories}</div>}
            </div>
            {manage && !mode && <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => start('transfer')}><ArrowRightLeft size={13} /> Transfer</Button><Button size="sm" onClick={() => start('return')}><Undo2 size={13} /> Return</Button></div>}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted">{retired ? `${ci.status} - not handed over.` : 'Not handed over to anyone.'}</span>
            {manage && !mode && !retired && <Button size="sm" variant="primary" onClick={() => start('assign')}><UserPlus size={13} /> Hand over</Button>}
          </div>
        )}
        {mode && (
          <div className="mt-3 space-y-2 border-t border-line pt-3">
            {mode === 'return' ? (
              <div className="grid gap-2 sm:grid-cols-3">
                {txt('returnedAt', 'Return date', 'date')}
                <Field label="Condition"><select className={sel} value={f.condition} onChange={(e) => set('condition', e.target.value)}>{conditions.map((c) => <option key={c}>{c}</option>)}</select></Field>
                <Field label="Goes to"><select className={sel} value={f.toStatus ?? ''} onChange={(e) => set('toStatus', e.target.value)}><option value="">{['Damaged', 'Not working'].includes(f.condition) ? 'In repair (default)' : 'In stock (default)'}</option>{['In stock', 'In repair', 'Retired', 'Disposed'].map((c) => <option key={c}>{c}</option>)}</select></Field>
                <Field label="Notes" className="sm:col-span-3"><input className={inputCls} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="e.g. charger missing, screen scratched" /></Field>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {mode === 'transfer' && <p className="text-2xs text-muted sm:col-span-2">Transfer: {open?.employeeName} hands it straight to the new person on this date (their handover closes).</p>}
                {txt('employeeName', 'Employee name *')}
                {txt('employeeEmail', 'Employee email', 'email')}
                {txt('employeeCode', 'Employee code')}
                {txt('department', 'Department')}
                {txt('company', 'Company')}
                {txt('location', 'Location')}
                {txt('assignedAt', 'Handover date', 'date')}
                {txt('expectedReturn', 'Return by (loaners)', 'date')}
                <Field label="Condition"><select className={sel} value={f.condition} onChange={(e) => set('condition', e.target.value)}>{conditions.map((c) => <option key={c}>{c}</option>)}</select></Field>
                {txt('accessories', 'Accessories (charger, bag, ...)')}
                <Field label="Notes" className="sm:col-span-2"><input className={inputCls} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} /></Field>
              </div>
            )}
            {error && <Notice onClose={() => setError('')}>{error}</Notice>}
            <div className="flex gap-2"><Button variant="primary" onClick={submit} disabled={busy}>{busy ? <Spinner /> : <CheckCircle2 size={14} />} {mode === 'return' ? 'Record return' : mode === 'transfer' ? 'Transfer' : 'Hand over'}</Button><Button onClick={() => setMode(null)}>Cancel</Button></div>
          </div>
        )}
      </div>
      {assignments.length > 0 && (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-2xs">
            <thead><tr className="text-left text-muted"><th className="px-2 py-1">Employee</th><th className="px-2 py-1">Department</th><th className="px-2 py-1">Handed over</th><th className="px-2 py-1">Returned</th><th className="px-2 py-1">Condition</th></tr></thead>
            <tbody>{assignments.map((a) => (
              <tr key={a.id} className="border-t border-line/60">
                <td className="px-2 py-1 font-semibold">{a.employeeName}{a.employeeCode ? <span className="font-normal text-muted"> · {a.employeeCode}</span> : null}</td>
                <td className="px-2 py-1">{a.department ?? '—'}</td>
                <td className="whitespace-nowrap px-2 py-1">{fmtDate(a.assignedAt)}{a.issuedByName ? <span className="text-muted"> · {a.issuedByName}</span> : null}</td>
                <td className="whitespace-nowrap px-2 py-1">{a.returnedAt ? fmtDate(a.returnedAt) : <Pill tone="good">with them</Pill>}{a.returnNotes ? <div className="text-muted">{a.returnNotes}</div> : null}</td>
                <td className="px-2 py-1">{[a.conditionOut, a.conditionIn].filter(Boolean).join(' → ') || '—'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ---------- people: who has what ----------
export function AssetPeople() {
  const [data, setData] = useState<{ items: AssetPersonRow[]; departments: string[]; companies: string[] } | null>(null);
  const [q, setQ] = useState('');
  const [department, setDepartment] = useState('');
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [person, setPerson] = useState<string | null>(null);
  const load = useCallback(() => { assetsApi.people({ q, department, company }).then(setData).catch((e) => setError(errText(e))); }, [q, department, company]);
  useEffect(() => { const h = setTimeout(load, q ? 250 : 0); return () => clearTimeout(h); }, [load, q]);
  if (!data) return error ? <Notice>{error}</Notice> : <Card><Skeleton /></Card>;
  const download = () => exportSheet('Samadhan-who-has-what.xlsx', [{ name: 'Who has what', head: ['Employee', 'Email', 'Employee code', 'Department', 'Company', 'Assets', 'Holding since', 'Value (Rs)', 'Receipt not confirmed', 'Overdue returns', 'Items'],
    rows: data.items.map((p) => [p.name, p.email ?? '', p.employeeCode ?? '', p.department ?? '', p.company ?? '', p.assets, p.since, Math.round(p.value), p.unacknowledged, p.overdue, p.items]) }]);
  return (
    <div className="space-y-3" data-testid="asset-people">
      {error && <Notice onClose={() => setError('')}>{error}</Notice>}
      <Card bodyClass="p-0">
        <div className="flex flex-wrap items-end gap-2 border-b border-line p-3">
          <Field label="Employee" className="min-w-[200px] flex-1"><div className="relative"><Search size={14} className="absolute left-2.5 top-2.5 text-faint" /><input className={cx(inputCls, 'pl-8')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or employee code" /></div></Field>
          <Field label="Department"><select className={cx(sel, 'w-44')} value={department} onChange={(e) => setDepartment(e.target.value)}><option value="">All</option>{data.departments.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="Company"><select className={cx(sel, 'w-44')} value={company} onChange={(e) => setCompany(e.target.value)}><option value="">All</option>{data.companies.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Button onClick={download} disabled={!data.items.length}><Download size={14} /> Excel</Button>
        </div>
        {data.items.length === 0 ? <div className="p-4"><Empty title="No assets handed over yet" icon={Users}>Open an item in the Register and use Hand over, or set its user.</Empty></div> : (
          <Table head={['Employee', 'Department', 'Assets', 'Since', 'Value', 'Attention', 'Items']}>
            {data.items.map((p) => (
              <tr key={p.key} className="cursor-pointer border-b border-line last:border-0 hover:bg-sunken" onClick={() => setPerson(p.key)}>
                <td className="px-3 py-2"><div className="font-semibold">{p.name}</div><div className="text-2xs text-muted">{[p.email, p.employeeCode].filter(Boolean).join(' · ')}</div></td>
                <td className="px-3 py-2 text-2xs">{p.department ?? '—'}{p.company ? <div className="text-muted">{p.company}</div> : null}</td>
                <td className="num px-3 py-2 font-bold">{p.assets}</td>
                <td className="whitespace-nowrap px-3 py-2 text-2xs">{fmtDate(p.since)}</td>
                <td className="num whitespace-nowrap px-3 py-2 text-2xs">{rupees(p.value)}</td>
                <td className="px-3 py-2 text-2xs"><div className="flex flex-wrap gap-1">{p.overdue > 0 && <Pill tone="bad">{p.overdue} overdue</Pill>}{p.unacknowledged > 0 && <Pill tone="warn">{p.unacknowledged} unconfirmed</Pill>}</div></td>
                <td className="max-w-[22rem] px-3 py-2 text-2xs text-muted">{p.items}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Drawer open={person !== null} onClose={() => setPerson(null)} title="Employee assets" width={760}>{person && <PersonAssets k={person} />}</Drawer>
    </div>
  );
}

function PersonAssets({ k }: { k: string }) {
  const [d, setD] = useState<AssetPersonDetail | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { assetsApi.person(k).then(setD).catch((e) => setError(errText(e))); }, [k]);
  if (!d) return error ? <Notice>{error}</Notice> : <Skeleton />;
  const row = (a: AssetAssignment) => [a.code ?? '', a.name ?? '', a.ciClass ?? '', a.serialNo ?? '', a.assignedAt, a.returnedAt ?? '', a.conditionOut ?? '', a.conditionIn ?? '', a.accessories ?? '', a.acknowledgedAt ? 'Yes' : 'No'];
  const head = ['Asset tag', 'Name', 'Class', 'Serial no', 'Handed over', 'Returned', 'Condition out', 'Condition in', 'Accessories', 'Receipt confirmed'];
  const list = (items: AssetAssignment[]) => (
    <ul className="space-y-1">{items.map((a) => (
      <li key={a.id} className="rounded-lg bg-sunken px-2 py-1.5 text-2xs">
        <div className="flex flex-wrap items-center gap-2"><span className="num font-semibold text-accent">{a.code}</span><span className="font-semibold">{a.name}</span><span className="text-muted">{a.ciClass}</span>{a.serialNo && <span className="num text-muted">S/N {a.serialNo}</span>}</div>
        <div className="text-muted">{fmtDate(a.assignedAt)}{a.returnedAt ? ` → ${fmtDate(a.returnedAt)}` : ' → now'}{a.accessories ? ` · with ${a.accessories}` : ''}{!a.returnedAt && !a.acknowledgedAt ? ' · receipt not confirmed' : ''}</div>
      </li>
    ))}</ul>
  );
  return (
    <div className="space-y-4" data-testid="person-assets">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h3 className="text-lg font-extrabold">{d.name}</h3><div className="text-2xs text-muted">{[d.email, d.employeeCode, d.department, d.company].filter(Boolean).join(' · ')}</div></div>
        <div className="flex flex-wrap items-center gap-2">
          {d.clearance === 'clear' ? <Pill tone="good">Clearance: nothing to return</Pill> : <Pill tone="warn">Clearance: {d.current.length} to return</Pill>}
          <Button size="sm" onClick={() => exportSheet(`Samadhan-assets-${(d.employeeCode || d.name).replace(/[^A-Za-z0-9]+/g, '-')}.xlsx`, [{ name: 'With the employee', head, rows: d.current.map(row) }, { name: 'Returned', head, rows: d.past.map(row) }])}><Download size={13} /> Excel</Button>
        </div>
      </div>
      <section><h4 className="mb-1 text-2xs font-bold uppercase tracking-wide text-muted">With the employee now ({d.current.length})</h4>{d.current.length ? list(d.current) : <p className="text-2xs text-muted">Nothing - the employee can be cleared for IT assets.</p>}</section>
      <section><h4 className="mb-1 text-2xs font-bold uppercase tracking-wide text-muted">Returned earlier ({d.past.length})</h4>{d.past.length ? list(d.past) : <p className="text-2xs text-muted">None.</p>}</section>
    </div>
  );
}

// ---------- reports ----------
const QUALITY: { key: keyof AssetSummary['quality']; label: string; flag: string; tone: 'bad' | 'warn' }[] = [
  { key: 'overdueReturns', label: 'Loaners past their return date', flag: 'overdue', tone: 'bad' },
  { key: 'inUseNoUser', label: 'In use but no user recorded', flag: 'nouser', tone: 'bad' },
  { key: 'duplicateSerials', label: 'Serial numbers recorded twice', flag: 'dupserial', tone: 'bad' },
  { key: 'unacknowledged', label: 'Receipt not confirmed by the employee', flag: 'unack', tone: 'warn' },
  { key: 'noSerial', label: 'Hardware without a serial number', flag: 'noserial', tone: 'warn' },
  { key: 'userNotInUse', label: 'User recorded but status is not In use', flag: '', tone: 'warn' },
  { key: 'warranty90', label: 'Warranty ends within 90 days', flag: 'warranty', tone: 'warn' },
  { key: 'outOfWarranty', label: 'Out of warranty (in use / stock)', flag: 'outofwarranty', tone: 'warn' },
];

export function AssetReports({ onFlag }: { onFlag: (flag: string) => void }) {
  const [s, setS] = useState<AssetSummary | null>(null);
  const [error, setError] = useState('');
  const [reg, setReg] = useState({ from: new Date(Date.now() + 330 * 60000 - 30 * 86400000).toISOString().slice(0, 10), to: todayIst(), q: '' });
  const [rows, setRows] = useState<AssetAssignment[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { assetsApi.summary().then(setS).catch((e) => setError(errText(e))); }, []);
  const loadReg = useCallback(() => { setBusy(true); assetsApi.handovers(reg).then((r) => setRows(r.items)).catch((e) => setError(errText(e))).finally(() => setBusy(false)); }, [reg]);
  useEffect(() => { loadReg(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- first load only; later on Show
  const regHead = ['Asset tag', 'Name', 'Class', 'Serial no', 'Employee', 'Email', 'Employee code', 'Department', 'Company', 'Handed over', 'Issued by', 'Returned', 'Received by', 'Condition out', 'Condition in', 'Accessories', 'Receipt confirmed', 'Notes'];
  const regRow = (a: AssetAssignment) => [a.code ?? '', a.name ?? '', a.ciClass ?? '', a.serialNo ?? '', a.employeeName, a.employeeEmail ?? '', a.employeeCode ?? '', a.department ?? '', a.company ?? '', a.assignedAt, a.issuedByName ?? '', a.returnedAt ?? '', a.receivedByName ?? '', a.conditionOut ?? '', a.conditionIn ?? '', a.accessories ?? '', a.acknowledgedAt ? 'Yes' : 'No', [a.notes, a.returnNotes].filter(Boolean).join(' / ')];
  const ageOrder = ['Under 1 year', '1 - 3 years', '3 - 5 years', 'Over 5 years', 'Purchase date not set'];
  const age = useMemo(() => (s ? [...s.age].sort((a, b) => ageOrder.indexOf(a.bucket) - ageOrder.indexOf(b.bucket)) : []), [s]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s) return error ? <Notice>{error}</Notice> : <Card><Skeleton /></Card>;
  const t = s.totals;
  const summaryExport = () => exportSheet('Samadhan-asset-summary.xlsx', [
    { name: 'By class', head: ['Class', 'Total', 'In stock', 'In use', 'In repair', 'Retired / disposed', 'Value (Rs)'], rows: s.byClass.map((r) => [r.ciClass, r.total, r.inStock, r.inUse, r.inRepair, r.retired, Math.round(r.value)]) },
    { name: 'By department', head: ['Department', 'Company', 'Assets with people', 'People', 'Value (Rs)'], rows: s.byDepartment.map((r) => [r.department, r.company, r.assets, r.people, Math.round(r.value)]) },
    { name: 'By company', head: ['Company', 'Total', 'In use', 'In stock', 'Value (Rs)'], rows: s.byCompany.map((r) => [r.company, r.total, r.inUse, r.inStock, Math.round(r.value)]) },
    { name: 'By site', head: ['Site', 'Total', 'In use', 'In stock'], rows: s.bySite.map((r) => [r.site, r.total, r.inUse, r.inStock]) },
    { name: 'Age', head: ['Age (hardware in service)', 'Assets'], rows: age.map((r) => [r.bucket, r.assets]) },
    { name: 'Data quality', head: ['Check', 'Count'], rows: QUALITY.map((q) => [q.label, s.quality[q.key]]) },
  ]);
  const mini = (title: string, head: string[], body: ReactNode) => (
    <Card title={title} bodyClass="p-0"><div className="max-h-80 overflow-auto"><Table head={head}>{body}</Table></div></Card>
  );
  const td = 'px-3 py-1.5 text-2xs';
  return (
    <div className="space-y-4" data-testid="asset-reports">
      {error && <Notice onClose={() => setError('')}>{error}</Notice>}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Assets" value={fmtNum(t.total)} sub={`${t.retired} retired / disposed`} icon={Boxes} />
        <Kpi label="In stock" value={fmtNum(t.inStock)} sub="ready to hand over" icon={Warehouse} onClick={() => onFlag('status:In stock')} />
        <Kpi label="With employees" value={fmtNum(t.assigned)} sub={`${fmtNum(t.people)} people`} icon={Users} tone="good" />
        <Kpi label="In repair" value={fmtNum(t.inRepair)} icon={AlertTriangle} tone={t.inRepair ? 'warn' : 'good'} onClick={() => onFlag('status:In repair')} />
        <Kpi label="Book value (cost)" value={rupees(t.value)} sub="excl. disposed" icon={IndianRupee} />
        <Kpi label="Receipt unconfirmed" value={fmtNum(s.quality.unacknowledged)} icon={BadgeCheck} tone={s.quality.unacknowledged ? 'warn' : 'good'} onClick={() => onFlag('unack')} />
      </div>
      <div className="flex justify-end"><Button onClick={summaryExport}><Download size={14} /> Summary to Excel</Button></div>
      <div className="grid gap-4 lg:grid-cols-2">
        {mini('By class', ['Class', 'Total', 'Stock', 'In use', 'Repair', 'Value'], s.byClass.map((r) => <tr key={r.ciClass} className="border-b border-line last:border-0"><td className={td}>{r.ciClass}</td><td className={cx(td, 'num font-bold')}>{r.total}</td><td className={cx(td, 'num')}>{r.inStock}</td><td className={cx(td, 'num')}>{r.inUse}</td><td className={cx(td, 'num')}>{r.inRepair}</td><td className={cx(td, 'num whitespace-nowrap')}>{rupees(r.value)}</td></tr>))}
        {mini('With employees, by department', ['Department', 'Company', 'Assets', 'People', 'Value'], s.byDepartment.length ? s.byDepartment.map((r) => <tr key={`${r.department}|${r.company}`} className="border-b border-line last:border-0"><td className={td}>{r.department}</td><td className={td}>{r.company || '—'}</td><td className={cx(td, 'num font-bold')}>{r.assets}</td><td className={cx(td, 'num')}>{r.people}</td><td className={cx(td, 'num whitespace-nowrap')}>{rupees(r.value)}</td></tr>) : <tr><td className={td} colSpan={5}>Nothing handed over yet.</td></tr>)}
        {mini('By company', ['Company', 'Total', 'In use', 'Stock', 'Value'], s.byCompany.map((r) => <tr key={r.company} className="border-b border-line last:border-0"><td className={td}><Building2 size={11} className="mr-1 inline text-faint" />{r.company}</td><td className={cx(td, 'num font-bold')}>{r.total}</td><td className={cx(td, 'num')}>{r.inUse}</td><td className={cx(td, 'num')}>{r.inStock}</td><td className={cx(td, 'num whitespace-nowrap')}>{rupees(r.value)}</td></tr>))}
        {mini('By site', ['Site', 'Total', 'In use', 'Stock'], s.bySite.map((r) => <tr key={r.site} className="border-b border-line last:border-0"><td className={td}>{r.site}</td><td className={cx(td, 'num font-bold')}>{r.total}</td><td className={cx(td, 'num')}>{r.inUse}</td><td className={cx(td, 'num')}>{r.inStock}</td></tr>))}
        {mini('Age of hardware in service', ['Age', 'Assets'], age.map((r) => <tr key={r.bucket} className="border-b border-line last:border-0"><td className={td}>{r.bucket}</td><td className={cx(td, 'num font-bold')}>{r.assets}</td></tr>))}
        <Card title="Data quality" sub="Click a line to see the items in the Register.">
          <ul className="space-y-1">{QUALITY.map((q) => (
            <li key={q.key}><button type="button" disabled={!q.flag || !s.quality[q.key]} onClick={() => onFlag(q.flag)} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-2xs hover:bg-sunken disabled:cursor-default disabled:hover:bg-transparent">
              <span>{q.label}</span>{s.quality[q.key] ? <Pill tone={q.tone}>{s.quality[q.key]}</Pill> : <Pill tone="good">0</Pill>}
            </button></li>
          ))}</ul>
        </Card>
      </div>
      <Card title={<span className="inline-flex items-center gap-1.5"><Tag size={15} className="text-accent" /> Handover register</span>} sub="Every handover and return in a period (up to 400 days) - who received what, when, from whom, in what condition." bodyClass="p-0">
        <div className="flex flex-wrap items-end gap-2 border-b border-line p-3">
          <Field label="From"><input type="date" className={cx(inputCls, 'w-40')} value={reg.from} onChange={(e) => setReg({ ...reg, from: e.target.value })} /></Field>
          <Field label="To"><input type="date" className={cx(inputCls, 'w-40')} value={reg.to} onChange={(e) => setReg({ ...reg, to: e.target.value })} /></Field>
          <Field label="Employee / asset" className="min-w-[180px] flex-1"><input className={inputCls} value={reg.q} onChange={(e) => setReg({ ...reg, q: e.target.value })} placeholder="Name, code, asset tag, serial" /></Field>
          <Button onClick={loadReg} disabled={busy}>{busy ? <Spinner /> : <Search size={14} />} Show</Button>
          <Button onClick={() => rows && exportSheet(`Samadhan-handover-register-${reg.from}-to-${reg.to}.xlsx`, [{ name: 'Handovers', head: regHead, rows: rows.map(regRow) }])} disabled={!rows?.length}><Download size={14} /> Excel</Button>
        </div>
        {!rows ? <div className="p-4"><Skeleton rows={3} /></div> : rows.length === 0 ? <div className="p-4"><Empty title="No handovers or returns in this period" /></div> : (
          <div className="max-h-[28rem] overflow-auto">
            <Table head={['Asset', 'Employee', 'Department', 'Handed over', 'Returned', 'Condition', 'Confirmed']}>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-line last:border-0">
                  <td className={td}><span className="num font-semibold text-accent">{a.code}</span><div className="text-muted">{a.name}{a.serialNo ? ` · S/N ${a.serialNo}` : ''}</div></td>
                  <td className={td}><span className="font-semibold">{a.employeeName}</span><div className="text-muted">{[a.employeeEmail, a.employeeCode].filter(Boolean).join(' · ')}</div></td>
                  <td className={td}>{a.department ?? '—'}</td>
                  <td className={cx(td, 'whitespace-nowrap')}>{fmtDate(a.assignedAt)}{a.issuedByName ? <div className="text-muted">{a.issuedByName}</div> : null}</td>
                  <td className={cx(td, 'whitespace-nowrap')}>{a.returnedAt ? fmtDate(a.returnedAt) : '—'}{a.receivedByName ? <div className="text-muted">{a.receivedByName}</div> : null}</td>
                  <td className={td}>{[a.conditionOut, a.conditionIn].filter(Boolean).join(' → ') || '—'}</td>
                  <td className={td}>{a.acknowledgedAt ? <Pill tone="good">Yes</Pill> : a.returnedAt ? '—' : <Pill tone="warn">No</Pill>}</td>
                </tr>
              ))}
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}

/** Admin-ish: the asset tag prefix (Supervisor and up). */
export function TagPrefixCard() {
  const [v, setV] = useState('');
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  useEffect(() => { assetsApi.settings().then((s) => { setV(s.tagPrefix ?? ''); setCodes(s.classCodes); }).catch(() => {}); }, []);
  const save = async () => { try { const r = await assetsApi.saveSettings(v); setV(r.tagPrefix); setMsg({ tone: 'good', text: `New tags start with ${r.tagPrefix}-. Existing tags do not change.` }); } catch (e) { setMsg({ tone: 'bad', text: errText(e) }); } };
  return (
    <Card title={<span className="inline-flex items-center gap-1.5"><Tag size={15} className="text-accent" /> Asset tags</span>} sub="New items get a unique tag: prefix - class code - running number, e.g. EML-LAP-00001. Items you add without a code, receive in bulk or import without a code are tagged automatically.">
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Prefix (2 - 8 letters / digits)"><input className={cx(inputCls, 'num w-40 uppercase')} value={v} maxLength={8} onChange={(e) => setV(e.target.value.toUpperCase())} /></Field>
        <Button onClick={save}>Save</Button>
      </div>
      {msg && <div className="mt-2"><Notice tone={msg.tone} onClose={() => setMsg(null)}>{msg.text}</Notice></div>}
      <p className="mt-2 text-2xs text-muted">Class codes: {Object.entries(codes).map(([c, k]) => `${k} ${c}`).join(' · ')}</p>
    </Card>
  );
}
