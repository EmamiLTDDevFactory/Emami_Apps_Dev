/**
 * Freight analysis > PO line breakup: the extra MIGO header data SAP keeps per material document (table MIGO_BADI_EXAMP2 with append
 * ZAMIGO_BADI_EXAMP2: gate entry, truck, LR, transporter, weights, permit, route, ...). Read from MigoDtlSet (ZMM_BOM_COST_SRV, key
 * Mblnr + Mjahr, EDSK9B0ER0) for the goods-receipt postings of the line only (EKBE Vgabe 1: Belnr / Gjahr are MBLNR / MJAHR).
 *
 * The gateway cannot express "(doc and year) or (doc and year)", so a request asks for a list of documents and a list of years and the
 * exact pairs are kept here. Read only: nothing here changes a figure of the analysis.
 */
import { odataString } from '../sap/filter';
import { readSet, type FieldMap } from '../price-context/odata';
import type { XCol } from '../client/export';

export const MIGO_SET = 'MigoDtlSet';
/** documents per request (URL length) */
export const MIGO_CHUNK = 40;

export const MIGO_FIELDS = {
  Mblnr: ['Mblnr', 's'], Mjahr: ['Mjahr', 's'], Gtno: ['Gtno', 's'], Gtdt: ['Gtdt', 't'], Permit: ['Permit', 's'], Trno: ['Trno', 's'],
  Grwt: ['Grwt', 's'], Trwt: ['Trwt', 's'], Ntwt: ['Ntwt', 's'], Wtunit: ['Wtunit', 's'], Rem: ['Rem', 's'], Lrno: ['Lrno', 's'], Lrdt: ['Lrdt', 't'],
  Llief: ['Llief', 's'], Trname: ['Trname', 's'], Are3Prefix: ['Are3Prefix', 's'], Are3No: ['Are3No', 's'], Are3Year: ['Are3Year', 's'], Vbeln: ['Vbeln', 's'],
  Country: ['Country', 's'], CountryName: ['CountryName', 's'], CommInvoice: ['CommInvoice', 's'], Segment: ['Segment', 's'], Zpermit: ['Zpermit', 's'],
  Kunnr: ['Kunnr', 's'], DestiFrom: ['DestiFrom', 's'], DestiTo: ['DestiTo', 's'], ModeOfTrans: ['ModeOfTrans', 's'], NoOfDays: ['NoOfDays', 's'], SfCompliance: ['SfCompliance', 's'],
} as const satisfies FieldMap;

export interface MigoRow {
  Mblnr: string; Mjahr: string; Gtno: string; Gtdt: string | null; Permit: string; Trno: string; Grwt: string; Trwt: string; Ntwt: string; Wtunit: string; Rem: string;
  Lrno: string; Lrdt: string | null; Llief: string; Trname: string; Are3Prefix: string; Are3No: string; Are3Year: string; Vbeln: string; Country: string; CountryName: string;
  CommInvoice: string; Segment: string; Zpermit: string; Kunnr: string; DestiFrom: string; DestiTo: string; ModeOfTrans: string; NoOfDays: string; SfCompliance: string;
}

export interface MigoDoc { doc: string; year: string }

const tx = (v: unknown) => String(v ?? '').trim();
const strip = (v: unknown) => tx(v).replace(/^0+(?=\d)/, '');
export const migoKey = (doc: string, year: string) => `${strip(doc)}|${tx(year)}`;

/** Unique, well-formed document / year pairs (document up to 10 characters, year 4 digits). */
export function migoDocs(docs: MigoDoc[]): MigoDoc[] {
  const seen = new Map<string, MigoDoc>();
  for (const d of docs) {
    const doc = strip(d.doc), year = tx(d.year);
    if (!/^[A-Za-z0-9]{1,10}$/.test(doc) || !/^\d{4}$/.test(year)) continue;
    seen.set(migoKey(doc, year), { doc, year });
  }
  return [...seen.values()];
}

const anyOf = (prop: string, vals: string[]) => (vals.length === 1 ? `${prop} eq ${odataString(vals[0])}` : `(${vals.map((v) => `${prop} eq ${odataString(v)}`).join(' or ')})`);

/** $filter of one request: the documents or'ed, and the years or'ed. */
export function migoFilter(docs: MigoDoc[]): string {
  const list = migoDocs(docs);
  if (!list.length) throw new Error('No material document to read.');
  const years = Array.from(new Set(list.map((d) => d.year))).sort();
  return `${anyOf('Mblnr', list.map((d) => d.doc))} and ${anyOf('Mjahr', years)}`;
}

/** MIGO details of the documents, by migoKey. Rows for a document / year pair that was not asked are dropped. */
export async function fetchMigo(docs: MigoDoc[], signal?: AbortSignal): Promise<Map<string, MigoRow>> {
  const list = migoDocs(docs);
  const want = new Set(list.map((d) => migoKey(d.doc, d.year)));
  const out = new Map<string, MigoRow>();
  for (let i = 0; i < list.length; i += MIGO_CHUNK) {
    const r = await readSet<MigoRow>(MIGO_SET, MIGO_FIELDS, new Set(), migoFilter(list.slice(i, i + MIGO_CHUNK)), signal);
    for (const row of r.rows) {
      const k = migoKey(row.Mblnr, row.Mjahr);
      if (want.has(k)) out.set(k, row);
    }
  }
  return out;
}

const num = (v: string) => { const n = Number(tx(v).replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
const day = (v: string | null) => (v ? String(v).slice(0, 10) : '');
const join = (...v: string[]) => v.map(tx).filter(Boolean).join(' ');

/** One displayed field of the MIGO details: label and its text for a row ('' = empty). */
export interface MigoCol { key: string; label: string; text: (r: MigoRow) => string; num?: boolean }

export const MIGO_COLS: MigoCol[] = [
  { key: 'gate', label: 'Gate entry no.', text: (r) => tx(r.Gtno) },
  { key: 'gatedt', label: 'Gate entry date', text: (r) => day(r.Gtdt) },
  { key: 'truck', label: 'Truck / vehicle no.', text: (r) => tx(r.Trno).toUpperCase() },
  { key: 'lr', label: 'LR no.', text: (r) => tx(r.Lrno) },
  { key: 'lrdt', label: 'LR date', text: (r) => day(r.Lrdt) },
  { key: 'trans', label: 'Transporter', text: (r) => join(strip(r.Llief), r.Trname) },
  { key: 'mode', label: 'Mode of transport', text: (r) => tx(r.ModeOfTrans) },
  { key: 'from', label: 'From', text: (r) => tx(r.DestiFrom) },
  { key: 'to', label: 'To', text: (r) => tx(r.DestiTo) },
  { key: 'days', label: 'No. of days', text: (r) => tx(r.NoOfDays) },
  { key: 'grwt', label: 'Gross weight', num: true, text: (r) => (num(r.Grwt) ? join(tx(r.Grwt), r.Wtunit) : '') },
  { key: 'trwt', label: 'Tare weight', num: true, text: (r) => (num(r.Trwt) ? join(tx(r.Trwt), r.Wtunit) : '') },
  { key: 'ntwt', label: 'Net weight', num: true, text: (r) => (num(r.Ntwt) ? join(tx(r.Ntwt), r.Wtunit) : '') },
  { key: 'permit', label: 'Permit', text: (r) => tx(r.Permit) },
  { key: 'zpermit', label: 'Permit (2)', text: (r) => tx(r.Zpermit) },
  { key: 'are3', label: 'ARE-3', text: (r) => join(r.Are3Prefix, r.Are3No, r.Are3Year) },
  { key: 'vbeln', label: 'Delivery', text: (r) => strip(r.Vbeln) },
  { key: 'kunnr', label: 'Customer', text: (r) => strip(r.Kunnr) },
  { key: 'country', label: 'Country', text: (r) => join(r.Country, r.CountryName) },
  { key: 'comminv', label: 'Commercial invoice', text: (r) => tx(r.CommInvoice) },
  { key: 'segment', label: 'Segment', text: (r) => tx(r.Segment) },
  { key: 'sf', label: 'SF compliance', text: (r) => tx(r.SfCompliance) },
  { key: 'rem', label: 'Remarks', text: (r) => tx(r.Rem) },
];

/** The columns that have a value in at least one of the rows (an all-empty column is not shown). */
export const usedMigoCols = (rows: MigoRow[]): MigoCol[] => MIGO_COLS.filter((c) => rows.some((r) => c.text(r) !== ''));

/** Export columns of the MIGO details for rows of any kind: `doc(i)` / `year(i)` give the material document of row i ('' when it has none). */
export function migoExportCols(migo: Map<string, MigoRow> | null | undefined, doc: (i: number) => string, year: (i: number) => string): XCol[] {
  if (!migo || !migo.size) return [];
  const rowOf = (i: number) => { const d = doc(i); return d ? migo.get(migoKey(d, year(i))) : undefined; };
  return usedMigoCols([...migo.values()]).map((c) => ({ header: `MIGO: ${c.label}`, width: c.key === 'rem' ? 40 : 16, get: (i: number) => { const r = rowOf(i); return r ? c.text(r) : ''; } }));
}

/* ------------------------------- PO line view: MIGO details per PO line ------------------------------- */
const stripNum = (v: unknown) => tx(v).replace(/^0+(?=\d)/, '');
/** Key of a PO line (plant, material, purchase order, line), leading zeros of material / PO / line ignored. */
export const poLineKey = (plant: string, material: string, po: string, line: string) => [tx(plant), stripNum(material), stripNum(po), stripNum(line)].join('|');

/** Goods-receipt material documents (EKBE Vgabe 1: Belnr / Gjahr) of every PO line of the rows, whatever the condition type. */
export function grDocsByLine(rows: { Plant: string; Material: string; Purchasedocument: string; Purchaseline: string; Vgabe?: string | null; Belnr?: string | null; Gjahr?: string | null; UsedSrc?: string | null }[]): Map<string, MigoDoc[]> {
  const out = new Map<string, MigoDoc[]>();
  for (const r of rows) {
    if (tx(r.Vgabe) !== '1' || tx(r.UsedSrc).toUpperCase() === 'EXCLUDED') continue;
    const k = poLineKey(r.Plant, r.Material, r.Purchasedocument, r.Purchaseline);
    out.set(k, [...(out.get(k) ?? []), { doc: tx(r.Belnr), year: tx(r.Gjahr) }]);
  }
  for (const [k, v] of out) out.set(k, migoDocs(v));
  return out;
}

/** fetchMigo for many documents: MIGO_CHUNK per request, `parallel` requests at a time; `onPart` gets each answered chunk (for a progressive screen). */
export async function fetchMigoMany(docs: MigoDoc[], opts: { signal?: AbortSignal; parallel?: number; onPart?: (part: Map<string, MigoRow>, asked: MigoDoc[]) => void } = {}): Promise<Map<string, MigoRow>> {
  const list = migoDocs(docs);
  const chunks: MigoDoc[][] = [];
  for (let i = 0; i < list.length; i += MIGO_CHUNK) chunks.push(list.slice(i, i + MIGO_CHUNK));
  const out = new Map<string, MigoRow>();
  let next = 0;
  const worker = async () => {
    while (next < chunks.length && !opts.signal?.aborted) {
      const c = chunks[next++];
      const part = await fetchMigo(c, opts.signal);
      for (const [k, v] of part) out.set(k, v);
      opts.onPart?.(part, c);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(opts.parallel ?? 3, chunks.length)) }, worker));
  return out;
}

/** One MIGO field of a PO line: the distinct values of its goods-receipt documents, joined with ", " ('' when none). */
export function lineMigoText(docs: MigoDoc[] | undefined, migo: Map<string, MigoRow>, col: MigoCol): string {
  const vals: string[] = [];
  for (const d of docs ?? []) {
    const r = migo.get(migoKey(d.doc, d.year));
    const v = r ? col.text(r) : '';
    if (v && !vals.includes(v)) vals.push(v);
  }
  return vals.join(', ');
}

/** One MIGO field of a PO line as a list: the distinct values of its goods-receipt documents, in document order (for a compact "first +n" cell). */
export function lineMigoValues(docs: MigoDoc[] | undefined, migo: Map<string, MigoRow>, col: MigoCol): string[] {
  const vals: string[] = [];
  for (const d of docs ?? []) {
    const r = migo.get(migoKey(d.doc, d.year));
    const v = r ? col.text(r) : '';
    if (v && !vals.includes(v)) vals.push(v);
  }
  return vals;
}
