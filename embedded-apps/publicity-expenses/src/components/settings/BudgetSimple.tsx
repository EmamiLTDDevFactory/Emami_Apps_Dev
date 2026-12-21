'use client';
/**
 * Simple budget template (2026-12-21, user request: the code-based template was too hard for the brand / finance teams).
 *
 * Users' file: "Start here" (fiscal year, OB / RB) + one sheet per budget head as they keep it today - ATL, BTL Research,
 * BTL Others, Visibility MT, Visibility E-com, Model, Creative - brand names down, Apr - Mar across, Rs crore. No codes,
 * no total rows, no H1 / H2 / TOTAL / PY columns. The server turns brand names into SAP report rows with the brand-name
 * list IT keeps ("IT file": brand name -> reporting key, or "total row" to skip), converts crore to rupees (screens show
 * lakh as before) and keeps each line's sheet + brand name, so the download gives the users their own sheets back.
 * A brand name that is not linked yet is not loaded: the check lists it with its amount and an admin links it once.
 */
import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Link2, ListChecks, Upload } from 'lucide-react';
import { api, type ApiError } from '@/lib/api';
import { useApp } from '@/lib/context';
import { fmtDateTime, fyLabel, short } from '@/lib/format';
import { mapColumns, readBook, writeBook, type Cell } from '@/lib/excel';
import type { BudgetBrand, BudgetBrandsInfo, BudgetBrandsSave, SimpleBudgetRow, UploadResult } from '@/lib/types';
import { Button, Card, Modal, Notice, Pill, Skeleton, Tabs, cx } from '../ui';

type Kind = 'OB' | 'RB';
const CR = 1e7;
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
const norm = (s: unknown) => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
/** Sheets of the users' file (same list as the server, budgetSimple.js); the upload matches names loosely. */
export const SIMPLE_SHEETS = ['ATL', 'BTL Research', 'BTL Others', 'Visibility MT', 'Visibility E-com', 'Model', 'Creative'];
const SHEET_ALIAS: Record<string, string> = { 'VISIBILITY ECOM': 'Visibility E-com', 'VISIBILITY E COM': 'Visibility E-com', ECOM: 'Visibility E-com', 'E-COM': 'Visibility E-com', MT: 'Visibility MT', MODELLING: 'Model', MODELING: 'Model', 'BTL OTHER': 'BTL Others' };
const sheetOf = (n: string) => SIMPLE_SHEETS.find((s) => norm(s) === norm(n).replace(/[–—]/g, '-')) ?? SHEET_ALIAS[norm(n)] ?? null;
const monthLabels = (fy: number) => ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'].map((m, i) => `${m}-${String((i < 9 ? fy : fy + 1) % 100).padStart(2, '0')}`);
const fyText = (fy: number) => `${fy}-${String((fy + 1) % 100).padStart(2, '0')}`;
/** "2026-27", 2026, "FY 2026-27", "FY'27" -> 2026; null if not a year. */
function fyOf(v: Cell): number | null {
  const s = String(v ?? '').trim();
  let m = /(20\d\d)/.exec(s); if (m) return Number(m[1]);
  m = /^FY\s*'?\s*(\d\d)$/i.exec(s); if (m) return 2000 + Number(m[1]) - 1;
  return null;
}

/** Read the users' file: Start here (year, OB / RB) + every head sheet (header row "Brand", then 12 months). */
function parseSimple(book: { names: string[]; sheets: Record<string, Cell[][]> }) {
  let fy: number | null = null; let kind: Kind | null = null;
  const start = book.names.find((n) => /start/i.test(n));
  for (const r of start ? book.sheets[start] : []) {
    const at = r.findIndex((c) => /^(fiscal year|year)$/i.test(String(c ?? '').trim()));
    if (at >= 0) fy = fyOf(r.slice(at + 1).find((c) => c !== null && c !== '') ?? null) ?? fy;
    const bt = r.findIndex((c) => /^budget( type)?$/i.test(String(c ?? '').trim()));
    if (bt >= 0) { const v = String(r.slice(bt + 1).find((c) => c !== null && c !== '') ?? ''); kind = /^\s*RB|revised/i.test(v) ? 'RB' : /^\s*OB|opening/i.test(v) ? 'OB' : kind; }
  }
  const rows: SimpleBudgetRow[] = []; const read: string[] = []; const skipped: string[] = [];
  for (const n of book.names) {
    const sheet = sheetOf(n);
    if (!sheet) { if (n !== start && !/^for it|read me|lists?$/i.test(n)) skipped.push(n); continue; }
    const data = book.sheets[n];
    let h = -1; let c = 0;
    for (let i = 0; i < Math.min(12, data.length) && h < 0; i++) { const j = (data[i] ?? []).findIndex((x) => /^brand( name)?$/i.test(String(x ?? '').trim())); if (j >= 0) { h = i; c = j; } }
    if (h < 0) { skipped.push(`${n} (no "Brand" column)`); continue; }
    read.push(sheet);
    data.slice(h + 1).forEach((r, i) => {
      const name = String(r?.[c] ?? '').trim();
      const months = Array.from({ length: 12 }, (_, k) => { const v = r?.[c + 1 + k]; return v === null || v === undefined || v === '' ? null : typeof v === 'number' ? v : String(v).trim().replace(/,/g, ''); });
      if (!name && months.every((m) => m === null)) return;
      rows.push({ row: h + i + 2, sheet, name: name || `(no brand name, row ${h + i + 2})`, months: months.map((m) => (m !== null && typeof m === 'string' && m !== '' && !Number.isNaN(Number(m)) ? Number(m) : m)) });
    });
  }
  return { fy, kind, rows, read, skipped };
}

export function SimpleBudget({ onSaved }: { onSaved: () => void }) {
  const { filters, config } = useApp();
  const label = (id: string) => config.groups.find((g) => g.id === id)?.label ?? id;
  const [kind, setKind] = useState<Kind>('OB');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad' | 'warn'; text: string } | null>(null);
  const [file, setFile] = useState<{ name: string; fy: number; kind: Kind; rows: SimpleBudgetRow[]; read: string[]; skipped: string[] } | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [brands, setBrands] = useState<BudgetBrandsInfo | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  const fy = Number(filters.fy);
  useEffect(() => { setFile(null); setResult(null); }, [filters.fy]);

  async function download() {
    setBusy('template'); setMsg(null);
    try {
      const t = await api.budgetSimple(String(fy), kind);
      if (!t.brandCount) throw new Error('The brand-name list is empty - IT uploads it first (Brand names for the budget, below).');
      const ml = monthLabels(fy);
      const start: Cell[][] = [
        ['Marketing budget - simple template'], [],
        ['Fiscal year', fyText(fy)], ['Budget', kind === 'OB' ? 'OB (opening budget)' : 'RB (revised budget)'], ['Amounts in', 'Rs crore'], [],
        ['How to fill it'],
        ['1. Open the sheet of your budget head (ATL, BTL Research, BTL Others, Visibility MT, Visibility E-com, Model, Creative).'],
        ['2. Type each brand\'s budget in the month columns, in Rs crore. No budget = leave it blank.'],
        ['3. Upload in the app: Settings > Budget > Upload. It is checked first; nothing is saved until you confirm.'], [],
        ['New brand?', 'Type its name in an empty row at the end of the sheet. The app asks once which SAP product it is.'],
        ['Not needed', 'Codes, total rows (NR RANGE, OTC Total ...), H1 / H2 / TOTAL / UPTO columns, previous-year figures - the app makes them.'],
        [], [t.version ? `Filled with the active ${kind} version ${t.version} of ${fyText(fy)}.` : `No ${kind} uploaded for ${fyText(fy)} yet - figures blank.`],
      ];
      await writeBook(`Budget-${fyText(fy)}-${kind}-Rs-crore.xlsx`, [
        { name: 'Start here', rows: start, widths: [16, 110] },
        ...t.sheets.map((s) => ({
          name: s.sheet, widths: [36, ...ml.map(() => 9)], freeze: { rows: 2, cols: 1 },
          rows: [[`${s.sheet} budget  |  Rs crore  |  ${fyText(fy)} ${kind}`], ['Brand', ...ml], ...s.rows.map((r) => [r.name, ...r.months.map((m) => (m ? r4(m / CR) : null))])] as Cell[][],
        })),
      ]);
      if (t.unplaced) setMsg({ tone: 'warn', text: `${t.unplaced} line(s) of the active version (uploaded with the code-based template) have no brand name linked to their report row - they are not in the file.` });
    } catch (e) { setMsg({ tone: 'bad', text: (e as Error).message }); } finally { setBusy(''); }
  }

  async function check(f: { name: string; fy: number; kind: Kind; rows: SimpleBudgetRow[] }) {
    const res = await api.uploadBudget({ fy: f.fy, kind: f.kind, unit: 'crore', layout: 'simple', rows: f.rows, fileName: f.name, note: '', dryRun: true });
    setResult(res);
    if (res.unlinked?.length && !brands) setBrands(await api.budgetBrands(String(f.fy)));
  }

  async function pick(input: File | undefined) {
    if (!input) return;
    setMsg(null); setResult(null); setFile(null); setLinks({}); setBusy('check');
    try {
      const p = parseSimple(await readBook(input));
      if (!p.read.length) throw new Error(`No budget sheet found. The file needs at least one of the sheets ${SIMPLE_SHEETS.join(', ')} - download the template.`);
      const f = { name: input.name, fy: p.fy ?? fy, kind: p.kind ?? kind, rows: p.rows, read: p.read, skipped: p.skipped };
      setFile(f);
      await check(f);
    } catch (e) { setMsg({ tone: 'bad', text: (e as Error).message }); } finally { setBusy(''); }
  }

  async function saveLinks() {
    if (!file || !result?.unlinked) return;
    // One entry per brand name (first choice wins), with every sheet it was linked from.
    const by = new Map<string, { name: string; key: string; ignore: boolean; sheets: string[] }>();
    for (const u of result.unlinked) {
      const v = links[`${u.sheet}|${u.name}`]; if (!v) continue;
      const e = by.get(norm(u.name)) ?? { name: u.name, key: v === '__ignore' ? '' : v, ignore: v === '__ignore', sheets: [] };
      e.sheets.push(u.sheet); by.set(norm(u.name), e);
    }
    const uniq = [...by.values()];
    if (!uniq.length) return;
    setBusy('links');
    try {
      const r = await api.saveBudgetBrands({ mode: 'merge', entries: uniq });
      if (!r.saved) throw new Error(r.errors.map((e) => e.message).join(' '));
      setLinks({}); setBrands(null);
      await check(file);
      setMsg({ tone: 'good', text: `${uniq.length} brand name(s) linked - the app remembers them. File checked again.` });
    } catch (e) { setMsg({ tone: 'bad', text: (e as Error).message }); } finally { setBusy(''); }
  }

  async function save() {
    if (!file) return;
    setBusy('save');
    try {
      const res = await api.uploadBudget({ fy: file.fy, kind: file.kind, unit: 'crore', layout: 'simple', rows: file.rows, fileName: file.name, note, dryRun: false });
      const v = res.saved;
      if (v) {
        setMsg({ tone: 'good', text: `${file.kind} ${fyLabel(String(v.fy))} version ${v.version} saved and active: ${short(v.total)} in ${v.lineCount} lines.${res.unlinked?.length ? ` ${res.unlinked.length} brand name(s) not linked were not loaded.` : ''}` });
        setFile(null); setResult(null); setNote(''); onSaved();
      } else setResult(res);
    } catch (e) { setMsg({ tone: 'bad', text: (e as Error).message }); } finally { setBusy(''); }
  }

  const productOptions = useMemo(() => (brands?.reportRows ?? []).map((r) => ({ value: r.key, label: `${r.product || r.key} (${r.key})${r.range ? ` · ${r.range}` : ''}` })), [brands]);
  const notLoaded = (result?.unlinked ?? []).reduce((a, u) => a + u.total, 0);

  return (
    <Card title="Budget upload - simple template" sub="Users' file: one sheet per budget head, brand names, 12 months, Rs crore. The app converts it (screens show lakh) and links the brands to SAP."
      actions={<Pill tone="good">Rs crore</Pill>}>
      <div className="space-y-3" data-testid="budget-simple">
        {msg && <Notice tone={msg.tone} onClose={() => setMsg(null)}>{msg.text}</Notice>}
        <div className="flex flex-wrap items-end gap-3">
          <Tabs<Kind> label="Budget type" value={kind} onChange={setKind} tabs={[{ id: 'OB', label: 'OB · opening' }, { id: 'RB', label: 'RB · revised' }]} />
          <Button onClick={download} disabled={!!busy} data-testid="budget-simple-template"><FileSpreadsheet size={14} /> {busy === 'template' ? 'Preparing…' : `Template ${fyLabel(filters.fy)} ${kind} (filled)`}</Button>
          <label className={cx('inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/10 px-3.5 text-sm font-semibold text-accent hover:bg-accent/15', busy && 'pointer-events-none opacity-50')}>
            <Upload size={14} /> Upload the users&apos; file…
            <input type="file" accept=".xlsx,.xls" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} aria-label="Simple budget file" />
          </label>
        </div>
        <p className="text-2xs text-muted">Fiscal year and OB / RB are read from the file&apos;s &quot;Start here&quot; sheet. The previous-year budget comes from last year&apos;s upload - nobody types it.</p>
        {busy === 'check' && <Skeleton rows={3} />}
        {file && result && (
          <div className="space-y-3 border-t border-line pt-3" data-testid="budget-simple-check">
            <Notice tone={result.errorCount ? 'bad' : 'good'}>
              {file.name}: {file.kind} {fyLabel(String(file.fy))} · sheets {file.read.join(', ')} · {result.lineCount} budget lines, {short(result.totals.total)}
              {result.errorCount ? ` - ${result.errorCount} problem(s), nothing saved.` : ' - ready to save.'}
            </Notice>
            {file.skipped.length > 0 && <Notice tone="warn">Sheets not read: {file.skipped.join(', ')}.</Notice>}
            {result.warnings.map((w, i) => <Notice key={i} tone="warn">{w.message}</Notice>)}
            {result.errorCount > 0 && (
              <ul className="max-h-48 overflow-auto rounded-xl border border-bad/30 text-xs">
                {result.errors.map((e, i) => <li key={i} className="border-b border-line px-3 py-1.5 last:border-0"><b>{e.row ? `Row ${e.row}` : 'File'}:</b> {e.message}</li>)}
              </ul>
            )}
            {(result.unlinked?.length ?? 0) > 0 && (
              <div className="rounded-xl border border-warn/40 p-3" data-testid="budget-unlinked">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-warn"><Link2 size={12} className="mr-1 inline" />Link these brand names once (Rs {r4(notLoaded)} crore not loaded yet)</span>
                  <Button size="sm" variant="primary" onClick={saveLinks} disabled={!!busy || !Object.values(links).some(Boolean)}>{busy === 'links' ? 'Saving…' : 'Save links and check again'}</Button>
                </div>
                {!brands ? <Skeleton rows={2} /> : (
                  <table className="w-full text-left text-xs">
                    <thead><tr className="text-2xs uppercase tracking-wide text-muted"><th className="py-1">Sheet</th><th>Brand name</th><th className="text-right">Rs crore</th><th className="pl-3">SAP product (report row)</th></tr></thead>
                    <tbody className="divide-y divide-line">
                      {result.unlinked!.map((u) => { const k = `${u.sheet}|${u.name}`; return (
                        <tr key={k}>
                          <td className="py-1 text-muted">{u.sheet}</td><td className="font-semibold">{u.name}</td><td className="num text-right">{r4(u.total)}</td>
                          <td className="pl-3"><select aria-label={`SAP product for ${u.name}`} value={links[k] ?? ''} onChange={(e) => setLinks({ ...links, [k]: e.target.value })} className="h-8 w-full max-w-[24rem] rounded-lg border border-line bg-panel px-2 text-xs">
                            <option value="">Not linked yet - leave out</option>
                            <option value="__ignore">It is a total row - always skip</option>
                            {productOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select></td>
                        </tr>
                      ); })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
            {result.errorCount === 0 && (
              <>
                <table className="w-full max-w-md text-left text-xs">
                  <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted"><th className="py-1.5">Header</th><th className="text-right">This file</th><th className="text-right">{result.previous ? `Active v${result.previous.version}` : 'Active'}</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {[...new Set([...Object.keys(result.totals.byHeader), ...Object.keys(result.previous?.byHeader ?? {})])].map((h) => <tr key={h}><td className="py-1">{label(h)}</td><td className="num text-right">{short(result.totals.byHeader[h] ?? 0)}</td><td className="num text-right text-muted">{result.previous ? short(result.previous.byHeader[h] ?? 0) : '–'}</td></tr>)}
                    <tr className="font-bold"><td className="py-1">Total</td><td className="num text-right">{short(result.totals.total)}</td><td className="num text-right">{result.previous ? short(result.previous.total) : '–'}</td></tr>
                  </tbody>
                </table>
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note for this version (optional), e.g. OB from brand teams" aria-label="Version note" className="h-9 w-full rounded-xl border border-line bg-panel px-3 text-sm" />
                <div className="flex justify-end gap-2">
                  <Button onClick={() => { setFile(null); setResult(null); }}>Cancel</Button>
                  <Button variant="primary" onClick={save} disabled={!!busy || !result.lineCount} data-testid="budget-simple-save"><CheckCircle2 size={14} /> {busy === 'save' ? 'Saving…' : `Save ${file.kind} ${fyLabel(String(file.fy))}`}</Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

/** IT: the brand-name list (brand name as the users write it -> SAP report row; total rows to skip). Excel down and up. */
export function BudgetBrandNames() {
  const { filters } = useApp();
  const [info, setInfo] = useState<BudgetBrandsInfo | { error: string } | null>(null);
  const [check, setCheck] = useState<{ file: string; entries: (BudgetBrand & { row: number })[]; res: BudgetBrandsSave } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const load = () => { setInfo(null); api.budgetBrands(filters.fy).then(setInfo).catch((e: ApiError) => setInfo({ error: e.message })); };
  useEffect(load, [filters.fy]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!info) return <Card><Skeleton rows={3} /></Card>;
  if ('error' in info) return <Notice>{info.error}</Notice>;
  const i = info;
  const linked = i.entries.filter((e) => e.key).length; const totals = i.entries.filter((e) => e.ignore).length;
  const productOf = new Map(i.reportRows.map((r) => [r.key.toUpperCase(), r]));

  async function download() {
    const rows: Cell[][] = [
      ['For IT - brand names of the simple budget template -> SAP report row. Users never see this file.'],
      ['Use as: "Brand" (needs the reporting key to be loaded) or "Total row" (skipped, e.g. NR RANGE). Blank key = not linked yet: its budget is not loaded and the upload check lists it. Sheets: the users\' sheets the brand is listed on (ATL, BTL Research, BTL Others, Visibility MT, Visibility E-com, Model, Creative); blank = every sheet.'],
      [],
      ['Brand name', 'Use as', 'Reporting key', 'Sheets', 'SAP product (info)', 'Brand family (info)', 'Note'],
      ...i.entries.map((e) => { const p = productOf.get(e.key.toUpperCase()); return [e.name, e.ignore ? 'Total row' : 'Brand', e.key, (e.sheets ?? []).join(', '), p?.product ?? '', p?.range ?? '', e.note ?? '']; }),
    ];
    const ref: Cell[][] = [['SAP report rows with postings in the year (to pick the reporting key)'], [], ['Reporting key', 'SAP product', 'Brand family', 'Category'], ...i.reportRows.map((r) => [r.key, r.product, r.range, r.category])];
    await writeBook(`Budget-brand-names-IT-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      { name: 'Brand link', rows, widths: [40, 12, 14, 34, 32, 24, 60], freeze: { rows: 4 } },
      { name: 'SAP report rows', rows: ref, widths: [14, 36, 26, 24], freeze: { rows: 3 } },
    ]);
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    setMsg(null); setCheck(null); setBusy(true);
    try {
      const book = await readBook(f);
      const name = book.names.find((n) => /brand link/i.test(n)) ?? book.names[0];
      const data = book.sheets[name];
      const { headerRow, col } = mapColumns(data, { name: ['Brand name', 'Brand name (as in the sheets)', 'Brand'], use: ['Use as', 'Type'], key: ['Reporting key', 'Key'], sheets: ['Sheets', 'Budget heads', 'Budget heads (info)'], note: ['Note', 'Status / open point'] }, ['name', 'key']);
      const entries = data.slice(headerRow + 1).map((r, k) => {
        const use = String(col.use === undefined ? '' : r[col.use] ?? '').trim();
        const key = String(r[col.key] ?? '').trim();
        return { row: headerRow + k + 2, name: String(r[col.name] ?? '').trim(), key: /total/i.test(use) ? '' : key, ignore: /total/i.test(use), note: col.note === undefined ? '' : String(r[col.note] ?? '').slice(0, 200), sheets: col.sheets === undefined ? [] : String(r[col.sheets] ?? '').split(/[,;|]/).map((x) => x.trim()).filter(Boolean) };
      }).filter((e) => e.name);
      const res = await api.saveBudgetBrands({ mode: 'replace', entries, dryRun: true });
      setCheck({ file: f.name, entries, res });
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  }

  async function confirm() {
    if (!check) return;
    setBusy(true);
    try {
      const res = await api.saveBudgetBrands({ mode: 'replace', entries: check.entries });
      if (!res.saved) { setCheck({ ...check, res }); return; }
      setCheck(null); setMsg(`Brand-name list saved: ${res.count} names, ${res.linked} linked to SAP, ${res.ignored} total rows.`); load();
    } catch (e) { setMsg((e as ApiError).message); } finally { setBusy(false); }
  }

  return (
    <Card title="Brand names for the budget (IT)" sub="How the brand names in the users' budget file link to SAP report rows. Kept by IT in Excel; links made in the upload check are added here."
      actions={<ListChecks size={15} className="text-faint" />}>
      <div className="space-y-2 text-sm" data-testid="budget-brands">
        <p><b>{i.entries.length}</b> names · <b>{linked}</b> linked to SAP · <b>{totals}</b> total rows (skipped) · <b className={i.entries.length - linked - totals ? 'text-warn' : ''}>{i.entries.length - linked - totals}</b> not linked yet{i.updatedAt ? <span className="text-2xs text-muted"> · last change {fmtDateTime(i.updatedAt)} by {i.updatedBy}</span> : null}</p>
        {msg && <Notice tone="good" onClose={() => setMsg(null)}>{msg}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={download} data-testid="budget-brands-download"><FileSpreadsheet size={13} /> IT file (Excel)</Button>
          <label className={cx('inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-panel px-3 text-xs font-semibold hover:bg-sunken', busy && 'pointer-events-none opacity-50')}>
            <Upload size={13} /> Upload IT file…
            <input type="file" accept=".xlsx,.xls" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} aria-label="Brand names file" />
          </label>
        </div>
      </div>
      <Modal open={!!check} onClose={() => setCheck(null)} title="Upload brand names (IT file)" width={560}>
        {check && (
          <div className="space-y-3 text-sm">
            {check.res.errorCount ? (
              <><Notice tone="bad">{check.file}: {check.res.errorCount} problem(s) - nothing saved.</Notice>
                <ul className="max-h-48 overflow-auto rounded-xl border border-line text-xs">{check.res.errors.map((e, k) => <li key={k} className="border-b border-line px-3 py-1.5 last:border-0"><b>Row {e.row}:</b> {e.message}</li>)}</ul></>
            ) : <Notice tone="good">{check.file}: {check.res.count} names, {check.res.linked} linked to SAP, {check.res.ignored} total rows. Replaces the current list ({i.entries.length} names).</Notice>}
            <div className="flex justify-end gap-2"><Button onClick={() => setCheck(null)}>Cancel</Button><Button variant="primary" disabled={busy || !!check.res.errorCount} onClick={confirm}>Save list</Button></div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
