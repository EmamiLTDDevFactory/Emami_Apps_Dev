'use client';
/**
 * Product-wise authorization in Excel (admin): download a template prefilled with everyone's current access plus the
 * lists of valid values (each product with its ITEM_CAT / PRD_RNG / PRD_TYP), edit it, upload it back. The server checks
 * the whole file first (POST /access/bulk, dryRun) and saves only on confirm, all or nothing; users not in the file keep
 * their access and the same file twice changes nothing. A row for a person without the app adds them (role User) when
 * the Access is given; first / last name are needed only if they have no Emami Apps login. Files from before
 * 2026-12-17 (brand columns) and the access review export are read as well.
 */
import { useEffect, useState } from 'react';
import { api, type ApiError } from '@/lib/api';
import { mapColumns, readSheet, writeBook, type Cell } from '@/lib/excel';
import { fmtDateTime } from '@/lib/format';
import type { AccessBulkResult, AccessBulkRow, AccessBulkStatus, AccessInfo } from '@/lib/types';
import { Button, Modal, Notice, Pill, Skeleton } from '../ui';

const SEP = ' › ';
const SHEET = 'Product access';
/** Template columns; the first name is the header written, the others are accepted on upload (older files, review export). */
export const ACCESS_COLUMNS: Record<string, string[]> = {
  email: ['Email', 'User', 'E-mail'],
  access: ['Access'],
  products: ['Products', 'Product'],
  ranges: ['Brand families', 'Brand family', 'Families'],
  categories: ['Categories', 'Category', 'Item categories'],
  types: ['Earlier brand grants (family > product type)', 'Earlier brand grants (product type)', 'Brands (family > brand)', 'Brands', 'Single brands'],
  gls: ['Excluded G/L (provisional spend)', 'Excluded G/L', 'Excluded GL', 'Excluded G/L accounts'],
  note: ['Note'],
  firstName: ['First name (new users)', 'First name'],
  lastName: ['Last name (new users)', 'Last name'],
};
const H = (k: keyof typeof ACCESS_COLUMNS) => ACCESS_COLUMNS[k][0];
const typeOut = (t: string) => t.replace(SEP, ' > ');

/** Download the template: current access of every user (sheet "Product access"), the valid values (Lists), how to (Read me). */
export async function downloadAccessTemplate(info: AccessInfo, by: string) {
  const head = [H('email'), H('access'), H('products'), H('ranges'), H('categories'), H('types'), H('gls'), H('note'), H('firstName'), H('lastName'), 'Role (info)', 'Active in Emami Apps (info)'];
  const users = info.users.map((u) => [
    u.email, u.role === 'Admin' ? 'All products (admin)' : u.scope ? 'Chosen products' : 'All products',
    u.scope?.products.join('; ') ?? '', u.scope?.ranges.join('; ') ?? '', u.scope?.categories.join('; ') ?? '', u.scope?.types.map(typeOut).join('; ') ?? '',
    u.excludeGls.join('; '), u.scope?.note ?? '', '', '', u.role, u.active ? 'Yes' : 'No',
  ]);
  const o = info.options;
  const n = Math.max(o.products.length, o.ranges.length, o.categories.length, o.gls.length);
  const lists: Cell[][] = [['Values found in the spend and net sales of the selected year and periods - copy them exactly (case does not matter). A product brings its category, brand family and product type with it.'], [],
    ['Product (PRODUCT)', 'Its category (ITEM_CAT)', 'Its brand family (PRD_RNG)', 'Its product type (PRD_TYP)', '', 'Brand family (PRD_RNG)', 'Its category', '', 'Category (ITEM_CAT)', '', 'G/L', 'G/L name', 'Report header'],
    ...Array.from({ length: n }, (_, i) => [o.products[i]?.value ?? '', o.products[i]?.category ?? '', o.products[i]?.range ?? '', o.products[i]?.type ?? '', '',
      o.ranges[i]?.value ?? '', o.ranges[i]?.category ?? '', '', o.categories[i]?.value ?? '', '', o.gls[i]?.value ?? '', o.gls[i]?.name ?? '', o.gls[i]?.header ?? ''])];
  const readMe: Cell[][] = [['Marketing Spend Analysis - product-wise authorization template'], [`Downloaded ${fmtDateTime(new Date().toISOString())} by ${by}.`], [],
    ['How to'],
    [`1. Sheet "${SHEET}": one row per user. Change the rows you need; leave the others as they are (or delete them - users not in the file keep their access).`],
    ['2. Access: "All products" (sees everything, spend including provisional G/Ls) or "Chosen products" (only what is given in the next columns).'],
    ['3. Products: the PRODUCT of ZNET_SALE_MASTER - its category, brand family and product type are assigned automatically. Several values in one cell: separate with a semicolon ( ; ). Values: sheet "Lists".'],
    ['4. Optional: Brand families (PRD_RNG) or Categories (ITEM_CAT) give everything in them, new products included.'],
    ['5. Earlier brand grants: access given before 17-Dec-2026 at the old brand level ("BRAND FAMILY > PRODUCT TYPE"); still in force. Clear the cell and list the products instead when you like.'],
    ['6. Excluded G/L (provisional spend): G/L numbers taken out of that user\'s spend on every screen, Spend vs sales included. Only with "Chosen products" (brand team members).'],
    ['7. New user: add a row with the e-mail and the Access - the person gets the app as role User. First / last name are needed only if the person has no Emami Apps login (company addresses only; others: Admin Center first). Admins are set in Admin Center (Manage Access), not here.'],
    ['8. Settings > Product access > Upload: the file is checked first and you see what changes; nothing is saved until you confirm, and a file with any error saves nothing.'],
    ['9. Every change is in the audit log (who, when, before / after).']];
  await writeBook(`Product-access-template-${new Date().toISOString().slice(0, 10)}.xlsx`, [
    { name: SHEET, rows: [['Marketing Spend Analysis - product-wise authorization (template)'], ['One row per user. Several values: separate with ;  -  see sheets "Read me" and "Lists".'], [], head, ...users], widths: [34, 18, 40, 28, 22, 30, 28, 30, 16, 16, 10, 12], freeze: { rows: 4, cols: 1 } },
    { name: 'Lists', rows: lists, widths: [40, 22, 28, 28, 2, 28, 22, 2, 24, 2, 12, 34, 26], freeze: { rows: 3 } },
    { name: 'Read me', rows: readMe, widths: [150] },
  ]);
}

const split = (v: Cell) => String(v ?? '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
const STATUS: Record<AccessBulkStatus, { tone: 'good' | 'accent' | 'warn' | 'neutral'; label: string }> = {
  added: { tone: 'good', label: 'new user' }, new: { tone: 'good', label: 'new access' }, changed: { tone: 'accent', label: 'changed' },
  cleared: { tone: 'warn', label: 'back to all products' }, unchanged: { tone: 'neutral', label: 'unchanged' },
};

/** Upload: read, match values to the known ones (case-insensitive), check on the server, show what changes, save on confirm. */
export function AccessUpload({ open, info, onClose, onDone }: { open: boolean; info: AccessInfo; onClose: () => void; onDone: (msg: string) => void }) {
  const [state, setState] = useState<{ file: string; rows: AccessBulkRow[]; res: AccessBulkResult; warnings: string[] } | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!open) { setState(null); setErr(''); } }, [open]);

  async function pickFile(f: File | undefined) {
    if (!f) return;
    setErr(''); setState(null); setBusy(true);
    try {
      const { rows } = await readSheet(f, SHEET);
      const { headerRow, col } = mapColumns(rows, ACCESS_COLUMNS, ['email']);
      const o = info.options;
      const key = (v: string) => v.trim().replace(/\s+/g, ' ').toUpperCase(); // as the server compares (access.js norm)
      const known = (list: { value: string }[]) => new Map(list.map((x) => [key(x.value), x.value]));
      const kp = known(o.products); const kc = known(o.categories); const kr = known(o.ranges); const kt = known(o.types);
      const warnings: string[] = [];
      const canon = (row: number, what: string, m: Map<string, string>, vals: string[]) => vals.map((v) => {
        const hit = m.get(key(v));
        if (!hit) warnings.push(`Row ${row}: ${what} "${v}" has no spend or sales in the selected periods (kept as typed).`);
        return hit ?? v;
      });
      const out: AccessBulkRow[] = rows.slice(headerRow + 1).map((r, i) => {
        const g = (k: string) => (col[k] === undefined ? null : r[col[k]]);
        const row = headerRow + i + 2;
        return {
          row, email: String(g('email') ?? '').trim(), access: String(g('access') ?? '').trim(),
          products: canon(row, 'product', kp, split(g('products'))),
          categories: canon(row, 'category', kc, split(g('categories'))),
          ranges: canon(row, 'brand family', kr, split(g('ranges'))),
          types: canon(row, 'earlier brand grant', kt, split(g('types')).map((t) => t.replace(/\s*(›|>)\s*/, SEP))),
          excludeGls: split(g('gls')).map((x) => (/^\d+/.exec(x) || [x])[0]), note: String(g('note') ?? '').trim(),
          firstName: String(g('firstName') ?? '').trim(), lastName: String(g('lastName') ?? '').trim(),
        };
      }).filter((r) => r.email);
      if (!out.length) throw new Error('No user rows found under the header row.');
      const res = await api.bulkAccess(out, true, f.name);
      setState({ file: f.name, rows: out, res, warnings });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function confirm() {
    if (!state) return;
    setBusy(true);
    try {
      const res = await api.bulkAccess(state.rows, false, state.file);
      if (res.errors.length) setState({ ...state, res });
      else onDone(`Product access saved from ${state.file}: ${res.counts.added ?? 0} new users, ${res.counts.new ?? 0} new access, ${res.counts.changed ?? 0} changed, ${res.counts.cleared ?? 0} back to all products, ${res.counts.unchanged ?? 0} unchanged.`);
    } catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  }

  const res = state?.res;
  const changes = res ? res.results.filter((x) => x.status !== 'unchanged') : [];
  return (
    <Modal open={open} onClose={onClose} title="Upload product access from Excel" width={680}>
      <div className="space-y-3 text-sm" data-testid="access-upload">
        <p className="text-muted">Use the template (sheet &quot;{SHEET}&quot;, one row per user). The file is checked first and you see what changes; nothing is saved until you confirm, and a file with any error saves nothing. Users not in the file keep their access; a row for a person without the app adds them as role User.</p>
        <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => pickFile(e.target.files?.[0])} className="block w-full text-xs" aria-label="Product access file" />
        {busy && <Skeleton rows={2} />}
        {err && <Notice>{err}</Notice>}
        {state && res && (
          <>
            <Notice tone={res.errors.length ? 'bad' : 'good'}>
              <span data-testid="access-upload-summary">{state.file}: {state.rows.length} user{state.rows.length === 1 ? '' : 's'} - {res.counts.added ?? 0} new users, {res.counts.new ?? 0} new access, {res.counts.changed ?? 0} changed, {res.counts.cleared ?? 0} back to all products, {res.counts.unchanged ?? 0} unchanged{res.errors.length ? `; ${res.errors.length} with errors - fix them and upload again` : changes.length ? ' - ready to save' : ' - nothing to change'}.</span>
            </Notice>
            {res.errors.length > 0 && (
              <ul className="max-h-40 overflow-auto rounded-xl border border-bad/30 text-xs" data-testid="access-upload-errors">
                {res.errors.map((e, i) => <li key={i} className="border-b border-line px-3 py-1.5 last:border-0"><b>Row {e.row}:</b> {e.message}</li>)}
              </ul>
            )}
            {state.warnings.length > 0 && (
              <details className="rounded-xl border border-warn/30 px-3 py-1.5 text-xs">
                <summary className="cursor-pointer font-semibold text-warn">{state.warnings.length} value{state.warnings.length === 1 ? '' : 's'} not found in this period&apos;s data (allowed)</summary>
                <ul className="mt-1 max-h-32 overflow-auto">{state.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
              </details>
            )}
            {changes.length > 0 && !res.errors.length && (
              <ul className="max-h-48 divide-y divide-line overflow-auto rounded-xl border border-line text-xs">
                {changes.map((c) => (
                  <li key={c.email} className="flex items-center gap-2 px-3 py-1.5"><span className="text-faint">Row {c.row}</span><span className="min-w-0 flex-1 truncate font-semibold" title={c.note}>{c.email}</span><Pill tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Pill></li>
                ))}
              </ul>
            )}
            <div className="flex justify-end gap-2">
              <Button onClick={onClose}>Cancel</Button>
              <Button variant="primary" onClick={confirm} disabled={busy || res.errors.length > 0 || !changes.length}>Save {changes.length} change{changes.length === 1 ? '' : 's'}</Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
