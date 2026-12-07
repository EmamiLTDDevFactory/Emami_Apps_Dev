/**
 * Freight analysis > MIGO / MIRO: the goods receipt (MIGO, EKBE Vgabe 1) or invoice (MIRO, Vgabe 2 / 3) postings of the loaded PO lines that were POSTED
 * between two dates, with quantity, value, freight vendor and mode of transport (RBKP-ZTMODE of the MIRO). Pure functions over the freight rows already
 * loaded by the screen (FreightRowSet with AllItems): nothing is asked of SAP here.
 */
import type { FreightRow } from '../sap/fields';
import { postingFigures, type Component } from './analysis';
import { modeText, MODE_ORDER } from './mis';

export type DocKind = 'MIGO' | 'MIRO';
const tx = (v: unknown) => String(v ?? '').trim();
const day = (v: unknown) => { const s = tx(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };
const strip = (v: unknown) => tx(v).replace(/^0+(?=\d)/, '');
const isGr = (r: FreightRow) => (tx(r.Vgabe) === '1' ? true : tx(r.Vgabe) === '' ? postingFigures(r).side === 'standard' : false);
const lineKey = (r: FreightRow) => [tx(r.Plant), strip(r.Material), strip(r.Purchasedocument), strip(r.Purchaseline), tx(r.Conditiontype)].join('|');

export interface DocRow {
  key: string; plant: string; material: string; text: string; po: string; line: string; uom: string;
  document: string; fiscalYear: string; item: string; postingDate: string; drCr: string; qty: number; value: number;
  vendor: string; vendorName: string; mode: string; modeText: string; reference: string;
  /** the other side of the same PO line: the MIRO document(s) of a MIGO row, the MIGO document(s) of a MIRO row */
  linked: string[];
}

/** The postings of one kind posted from..to (days included), for the plants / components given. */
export function docRows(rows: FreightRow[], components: Component[], plant: string, kind: DocKind, from: string, to: string): DocRow[] {
  const comp = new Set(components.filter((c) => !plant || c.plant === plant).map((c) => `${c.plant}|${c.material}`));
  const text = new Map(components.map((c) => [`${c.plant}|${c.material}`, c.text]));
  const live = rows.filter((r) => tx(r.UsedSrc).toUpperCase() !== 'EXCLUDED' && comp.has(`${tx(r.Plant)}|${tx(r.Material)}`));
  // per PO line: its MIRO postings (vendor, mode, documents) and MIGO documents; a MIGO row takes vendor and mode from the MIRO of its line
  const inv = new Map<string, { vendor: string; name: string; mode: Map<string, number>; docs: Set<string> }>(), gr = new Map<string, Set<string>>();
  for (const r of live) {
    const k = lineKey(r), d = tx(r.Belnr);
    if (!d) continue;
    if (isGr(r)) { const s = gr.get(k) ?? new Set<string>(); s.add(d); gr.set(k, s); continue; }
    const e = inv.get(k) ?? { vendor: '', name: '', mode: new Map<string, number>(), docs: new Set<string>() };
    if (!e.vendor && tx(r.Lifnr)) { e.vendor = strip(r.Lifnr); e.name = tx(r.Name1); }
    const m = tx(r.Ztmode).toUpperCase(); if (m) e.mode.set(m, (e.mode.get(m) ?? 0) + 1);
    e.docs.add(d); inv.set(k, e);
  }
  const topMode = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '';
  const out: DocRow[] = [];
  live.forEach((r, i) => {
    if ((kind === 'MIGO') !== isGr(r)) return;
    const d = day(r.Cpudt);
    if (!d || d < from || d > to) return;
    const k = lineKey(r), f = postingFigures(r), i2 = inv.get(k);
    const own = kind === 'MIRO' ? tx(r.Ztmode).toUpperCase() : '';
    const mode = own || (i2 ? topMode(i2.mode) : '');
    const sh = tx(r.Shkzg).toUpperCase();
    out.push({
      key: `${k}|${tx(r.Belnr)}|${tx(r.Buzei)}|${i}`, plant: tx(r.Plant), material: strip(r.Material), text: text.get(`${tx(r.Plant)}|${tx(r.Material)}`) ?? tx(r.Matdesc),
      po: strip(r.Purchasedocument), line: tx(r.Purchaseline), uom: tx(r.Baseunit), document: tx(r.Belnr), fiscalYear: tx(r.Gjahr), item: tx(r.Buzei), postingDate: d,
      drCr: sh === 'H' ? 'Cr' : sh === 'S' ? 'Dr' : '', qty: f.qty.toNumber(), value: f.amount.toNumber(),
      vendor: kind === 'MIRO' && tx(r.Lifnr) ? strip(r.Lifnr) : i2?.vendor ?? '', vendorName: kind === 'MIRO' && tx(r.Name1) ? tx(r.Name1) : i2?.name ?? '',
      mode, modeText: mode ? modeText(mode) : '', reference: tx(r.Xblnr),
      linked: kind === 'MIGO' ? [...(i2?.docs ?? [])] : [...(gr.get(k) ?? [])],
    });
  });
  return out.sort((a, b) => b.postingDate.localeCompare(a.postingDate) || a.plant.localeCompare(b.plant) || a.po.localeCompare(b.po) || a.line.localeCompare(b.line) || a.document.localeCompare(b.document));
}

export interface Group { key: string; label: string; docs: number; value: number; qty: number }
export interface DocSummary { documents: number; value: number; qty: number; vendors: number; plants: number; byMode: Group[]; byVendor: Group[]; byPlant: Group[]; byCategory: Group[] }

export function summarise(rows: DocRow[], category: (material: string) => string): DocSummary {
  const total = new Set<string>();
  const grp = (keyOf: (r: DocRow) => string, labelOf: (k: string) => string) => {
    const m = new Map<string, { docs: Set<string>; value: number; qty: number }>();
    for (const r of rows) { const k = keyOf(r), e = m.get(k) ?? { docs: new Set<string>(), value: 0, qty: 0 }; e.docs.add(`${r.document}|${r.fiscalYear}`); e.value += r.value; e.qty += r.qty; m.set(k, e); }
    return [...m.entries()].map(([key, e]): Group => ({ key, label: labelOf(key), docs: e.docs.size, value: e.value, qty: e.qty }));
  };
  for (const r of rows) total.add(`${r.document}|${r.fiscalYear}`);
  const byMode = grp((r) => r.mode, (k) => modeText(k)).sort((a, b) => { const o = (k: string) => (MODE_ORDER.indexOf(k) < 0 ? 99 : MODE_ORDER.indexOf(k)); return o(a.key) - o(b.key); });
  const vname = new Map(rows.map((r) => [r.vendor, r.vendorName]));
  const byVendor = grp((r) => r.vendor, (k) => (k ? `${k} ${vname.get(k) ?? ''}`.trim() : 'Vendor not found')).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const byPlant = grp((r) => r.plant, (k) => k).sort((a, b) => a.key.localeCompare(b.key));
  const byCategory = grp((r) => category(r.material), (k) => k).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { documents: total.size, value: rows.reduce((a, r) => a + r.value, 0), qty: rows.reduce((a, r) => a + r.qty, 0), vendors: new Set(rows.map((r) => r.vendor).filter(Boolean)).size, plants: new Set(rows.map((r) => r.plant)).size, byMode, byVendor, byPlant, byCategory };
}
