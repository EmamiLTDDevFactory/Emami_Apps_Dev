/**
 * Freight analysis > MIGO / MIRO: for every PO line item, its goods receipt (MIGO, EKBE Vgabe 1) and invoice (MIRO, Vgabe 2 / 3) documents on ONE line.
 * The person picks MIGO or MIRO and a posting-date range; the lines whose chosen document was posted in that range are listed, each with the other
 * document beside it, and the dashboard follows. Pure functions over the freight rows already loaded by the screen: nothing is asked of SAP here.
 *
 * SAP has no link from a goods receipt to the invoice that paid it, so the two sides are paired by quantity: the oldest receipt is matched with the
 * oldest invoice of the same quantity; what has no partner stays on its own line (pairByQty).
 */
import type { FreightRow } from '../sap/fields';
import { postingFigures, type Component } from './analysis';
import { modeText, MODE_ORDER } from './mis';

export type DocKind = 'MIGO' | 'MIRO';
const tx = (v: unknown) => String(v ?? '').trim();
const day = (v: unknown) => { const s = tx(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };
const strip = (v: unknown) => tx(v).replace(/^0+(?=\d)/, '');
const isGr = (r: FreightRow) => (tx(r.Vgabe) === '1' ? true : tx(r.Vgabe) === '' ? postingFigures(r).side === 'standard' : false);
export const lineKeyOf = (r: FreightRow) => [tx(r.Plant), strip(r.Material), strip(r.Purchasedocument), strip(r.Purchaseline), tx(r.Conditiontype)].join('|');

/** Pair goods receipts with invoices of the same (absolute) quantity, oldest first; the rest stay single. Newest pair first. */
export function pairByQty<T extends { date: string; qtyKey: string }>(gr: T[], inv: T[]): { gr?: T; inv?: T }[] {
  const g = [...gr].sort((a, b) => a.date.localeCompare(b.date)), i = [...inv].sort((a, b) => a.date.localeCompare(b.date));
  const used = new Set<number>(), out: { gr?: T; inv?: T }[] = [];
  for (const x of g) {
    const at = i.findIndex((y, k) => !used.has(k) && y.qtyKey === x.qtyKey);
    if (at >= 0) { used.add(at); out.push({ gr: x, inv: i[at] }); } else out.push({ gr: x });
  }
  i.forEach((y, k) => { if (!used.has(k)) out.push({ inv: y }); });
  return out.sort((a, b) => (b.gr?.date || b.inv?.date || '').localeCompare(a.gr?.date || a.inv?.date || ''));
}
export const qtyKeyOf = (qty: { abs(): { toFixed(dp: number): string } } | number) => (typeof qty === 'number' ? Math.abs(qty).toFixed(3) : qty.abs().toFixed(3));

export interface DocSide { document: string; fiscalYear: string; item: string; date: string; drCr: string; qty: number; value: number }
export interface InvSide extends DocSide { vendor: string; vendorName: string; mode: string; reference: string }
export interface DocPair {
  key: string; plant: string; material: string; text: string; po: string; line: string; cond: string; uom: string;
  migo?: DocSide; miro?: InvSide;
  /** freight vendor and mode of transport: from the MIRO of the pair, else from the other MIROs of the PO line */
  vendor: string; vendorName: string; mode: string; modeText: string;
}

/** The PO line items (as MIGO / MIRO pairs) whose `kind` document was posted from..to (days included), for the plant given. */
export function docPairs(rows: FreightRow[], components: Component[], plant: string, kind: DocKind, from: string, to: string): DocPair[] {
  const comp = new Set(components.filter((c) => !plant || c.plant === plant).map((c) => `${c.plant}|${c.material}`));
  const text = new Map(components.map((c) => [`${c.plant}|${c.material}`, c.text]));
  type Raw = { date: string; qtyKey: string; side: DocSide; inv?: InvSide; r: FreightRow };
  const lines = new Map<string, { gr: Raw[]; inv: Raw[]; r: FreightRow }>();
  for (const r of rows) {
    if (tx(r.UsedSrc).toUpperCase() === 'EXCLUDED' || !comp.has(`${tx(r.Plant)}|${tx(r.Material)}`) || !tx(r.Belnr)) continue;
    const f = postingFigures(r), sh = tx(r.Shkzg).toUpperCase();
    const side: DocSide = { document: tx(r.Belnr), fiscalYear: tx(r.Gjahr), item: tx(r.Buzei), date: day(r.Cpudt), drCr: sh === 'H' ? 'Cr' : sh === 'S' ? 'Dr' : '', qty: f.qty.toNumber(), value: f.amount.toNumber() };
    const k = lineKeyOf(r), e = lines.get(k) ?? { gr: [], inv: [], r };
    const raw: Raw = { date: side.date, qtyKey: qtyKeyOf(f.qty), side, r };
    if (isGr(r)) e.gr.push(raw); else { raw.inv = { ...side, vendor: strip(r.Lifnr), vendorName: tx(r.Name1), mode: tx(r.Ztmode).toUpperCase(), reference: tx(r.Xblnr) }; e.inv.push(raw); }
    lines.set(k, e);
  }
  const out: DocPair[] = [];
  for (const [k, e] of lines) {
    const top = new Map<string, number>(); let vendor = '', vendorName = '';
    for (const x of e.inv) { if (x.inv?.mode) top.set(x.inv.mode, (top.get(x.inv.mode) ?? 0) + 1); if (!vendor && x.inv?.vendor) { vendor = x.inv.vendor; vendorName = x.inv.vendorName; } }
    const lineMode = [...top.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '';
    const r = e.r;
    pairByQty(e.gr, e.inv).forEach((p, n) => {
      const chosen = kind === 'MIGO' ? p.gr : p.inv;
      if (!chosen || !chosen.date || chosen.date < from || chosen.date > to) return;
      const mode = p.inv?.inv?.mode || lineMode;
      out.push({
        key: `${k}|${n}`, plant: tx(r.Plant), material: strip(r.Material), text: text.get(`${tx(r.Plant)}|${tx(r.Material)}`) ?? tx(r.Matdesc), po: strip(r.Purchasedocument), line: tx(r.Purchaseline),
        cond: tx(r.Conditiontype), uom: tx(r.Baseunit), migo: p.gr?.side, miro: p.inv?.inv,
        vendor: p.inv?.inv?.vendor || vendor, vendorName: p.inv?.inv?.vendorName || vendorName, mode, modeText: mode ? modeText(mode) : '',
      });
    });
  }
  const dateOf = (p: DocPair) => (kind === 'MIGO' ? p.migo?.date : p.miro?.date) ?? '';
  return out.sort((a, b) => dateOf(b).localeCompare(dateOf(a)) || a.plant.localeCompare(b.plant) || a.po.localeCompare(b.po) || a.line.localeCompare(b.line));
}

export interface Group { key: string; label: string; docs: number; value: number; qty: number }
export interface DocSummary { documents: number; value: number; qty: number; vendors: number; plants: number; byMode: Group[]; byVendor: Group[]; byPlant: Group[]; byCategory: Group[] }

/** Dashboard figures of the pairs: documents, value and quantity are those of the chosen side (kind). */
export function summarise(pairs: DocPair[], kind: DocKind, category: (material: string) => string): DocSummary {
  const side = (p: DocPair) => (kind === 'MIGO' ? p.migo : p.miro);
  const grp = (keyOf: (p: DocPair) => string, labelOf: (k: string) => string) => {
    const m = new Map<string, { docs: Set<string>; value: number; qty: number }>();
    for (const p of pairs) { const s = side(p); if (!s) continue; const k = keyOf(p), e = m.get(k) ?? { docs: new Set<string>(), value: 0, qty: 0 }; e.docs.add(`${s.document}|${s.fiscalYear}`); e.value += s.value; e.qty += s.qty; m.set(k, e); }
    return [...m.entries()].map(([key, e]): Group => ({ key, label: labelOf(key), docs: e.docs.size, value: e.value, qty: e.qty }));
  };
  const docs = new Set<string>(); let value = 0, qty = 0;
  for (const p of pairs) { const s = side(p); if (!s) continue; docs.add(`${s.document}|${s.fiscalYear}`); value += s.value; qty += s.qty; }
  const o = (k: string) => (MODE_ORDER.indexOf(k) < 0 ? 99 : MODE_ORDER.indexOf(k));
  const byMode = grp((p) => p.mode, (k) => modeText(k)).sort((a, b) => o(a.key) - o(b.key));
  const vname = new Map(pairs.map((p) => [p.vendor, p.vendorName]));
  const byVendor = grp((p) => p.vendor, (k) => (k ? `${k} ${vname.get(k) ?? ''}`.trim() : 'Vendor not found')).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const byPlant = grp((p) => p.plant, (k) => k).sort((a, b) => a.key.localeCompare(b.key));
  const byCategory = grp((p) => category(p.material), (k) => k).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { documents: docs.size, value, qty, vendors: new Set(pairs.map((p) => p.vendor).filter(Boolean)).size, plants: new Set(pairs.map((p) => p.plant)).size, byMode, byVendor, byPlant, byCategory };
}
