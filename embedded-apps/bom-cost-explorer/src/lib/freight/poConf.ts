/**
 * Freight analysis > PO view: the inbound deliveries of a PO line, as ME23N > item > Confirmations shows them (table EKES): inbound delivery
 * (VBELN), created on (ERDAT), delivery date (EINDT), and the goods supplier of the PO (EKKO-LIFNR + name). Read from PoConfSet
 * (ZMM_BOM_COST_SRV, key Ebeln + Ebelp + Etens, EDSK9B0ESV); one header row per PO (Ebelp 00000) carries the supplier even without a confirmation.
 *
 * In-transit time = gate entry date (MIGO, Gtdt of the line's goods-receipt documents) - delivery created on, in days. A line can have several
 * deliveries and several gate entries: each delivery is paired with the first gate entry on or after its creation date. Read only: nothing here
 * changes a figure of the analysis.
 */
import { odataString } from '../sap/filter';
import { readSet, type FieldMap } from '../price-context/odata';

export const PO_CONF_SET = 'PoConfSet';
/** purchase orders per request (URL length) */
export const PO_CONF_CHUNK = 40;

export const PO_CONF_FIELDS = {
  Ebeln: ['Ebeln', 's'], Ebelp: ['Ebelp', 's'], Etens: ['Etens', 's'], Ebtyp: ['Ebtyp', 's'], Eindt: ['Eindt', 't'], Menge: ['Menge', 's'],
  Xblnr: ['Xblnr', 's'], Erdat: ['Erdat', 't'], Vbeln: ['Vbeln', 's'], Vbelp: ['Vbelp', 's'], Lifnr: ['Lifnr', 's'], Name1: ['Name1', 's'],
} as const satisfies FieldMap;

export interface PoConfRow { Ebeln: string; Ebelp: string; Etens: string; Ebtyp: string; Eindt: string | null; Menge: string; Xblnr: string; Erdat: string | null; Vbeln: string; Vbelp: string; Lifnr?: string; Name1?: string }

/** One inbound delivery of a PO line. Dates YYYY-MM-DD ('' when SAP has none). */
export interface InboundDelivery { vbeln: string; createdOn: string; deliveryDate: string }

const tx = (v: unknown) => String(v ?? '').trim();
const strip = (v: unknown) => tx(v).replace(/^0+(?=\d)/, '');
const day = (v: unknown) => { const s = tx(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !s.startsWith('0000') ? s : ''; };

/** Key of a PO line for the confirmations: purchase order + line, leading zeros ignored. */
export const poConfKey = (po: string, line: string) => `${strip(po)}|${strip(line)}`;

/** Unique, well-formed purchase order numbers (leading zeros dropped). */
export function poConfPos(pos: string[]): string[] {
  return Array.from(new Set(pos.map(strip).filter((p) => /^[A-Za-z0-9]{1,10}$/.test(p))));
}

/** $filter of one request: the purchase orders or'ed. */
export function poConfFilter(pos: string[]): string {
  const list = poConfPos(pos);
  if (!list.length) throw new Error('No purchase order to read.');
  return list.length === 1 ? `Ebeln eq ${odataString(list[0])}` : `(${list.map((p) => `Ebeln eq ${odataString(p)}`).join(' or ')})`;
}

/** The inbound deliveries of the rows by PO line (rows without a delivery dropped; one entry per delivery, earliest created first). */
export function deliveriesByLine(rows: PoConfRow[]): Map<string, InboundDelivery[]> {
  const out = new Map<string, InboundDelivery[]>();
  for (const r of rows) {
    const vbeln = strip(r.Vbeln);
    if (!vbeln) continue;
    const k = poConfKey(r.Ebeln, r.Ebelp);
    const list = out.get(k) ?? [];
    const have = list.find((d) => d.vbeln === vbeln);
    const createdOn = day(r.Erdat), deliveryDate = day(r.Eindt);
    if (have) {
      // a delivery split over several confirmation lines: keep the earliest dates
      if (createdOn && (!have.createdOn || createdOn < have.createdOn)) have.createdOn = createdOn;
      if (deliveryDate && (!have.deliveryDate || deliveryDate < have.deliveryDate)) have.deliveryDate = deliveryDate;
    } else list.push({ vbeln, createdOn, deliveryDate });
    out.set(k, list);
  }
  for (const list of out.values()) list.sort((a, b) => (a.createdOn || '9999').localeCompare(b.createdOn || '9999') || a.vbeln.localeCompare(b.vbeln));
  return out;
}

/** Goods supplier of a purchase order (EKKO-LIFNR, leading zeros dropped, and its name). */
export interface GoodsSupplier { lifnr: string; name: string }

/** The goods supplier of each purchase order of the rows, by the PO number without leading zeros. */
export function suppliersByPo(rows: PoConfRow[]): Map<string, GoodsSupplier> {
  const out = new Map<string, GoodsSupplier>();
  for (const r of rows) {
    const lifnr = strip(r.Lifnr);
    if (lifnr && !out.has(strip(r.Ebeln))) out.set(strip(r.Ebeln), { lifnr, name: tx(r.Name1) });
  }
  return out;
}

export interface PoConfPart { deliveries: Map<string, InboundDelivery[]>; suppliers: Map<string, GoodsSupplier> }

/** Inbound deliveries (by poConfKey) and goods suppliers (by PO) of the purchase orders: PO_CONF_CHUNK orders per request, `parallel` requests at a time. */
export async function fetchDeliveries(pos: string[], opts: { signal?: AbortSignal; parallel?: number; onPart?: (part: PoConfPart, asked: string[]) => void } = {}): Promise<PoConfPart> {
  const list = poConfPos(pos);
  const chunks: string[][] = [];
  for (let i = 0; i < list.length; i += PO_CONF_CHUNK) chunks.push(list.slice(i, i + PO_CONF_CHUNK));
  const out: PoConfPart = { deliveries: new Map(), suppliers: new Map() };
  let next = 0;
  const worker = async () => {
    while (next < chunks.length && !opts.signal?.aborted) {
      const c = chunks[next++];
      const r = await readSet<PoConfRow>(PO_CONF_SET, PO_CONF_FIELDS, new Set(), poConfFilter(c), opts.signal);
      const part: PoConfPart = { deliveries: deliveriesByLine(r.rows), suppliers: suppliersByPo(r.rows) };
      for (const [k, v] of part.deliveries) out.deliveries.set(k, v);
      for (const [k, v] of part.suppliers) out.suppliers.set(k, v);
      opts.onPart?.(part, c);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(opts.parallel ?? 3, chunks.length)) }, worker));
  return out;
}

const dayNo = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);

/**
 * In-transit days of each delivery: the first gate entry date (YYYY-MM-DD) on or after the delivery's creation date, minus the creation date.
 * null when the delivery has no creation date or no gate entry on / after it.
 */
export function inTransitDays(deliveries: InboundDelivery[], gateDates: string[]): (number | null)[] {
  const gates = Array.from(new Set(gateDates.map(day).filter(Boolean))).sort();
  return deliveries.map((d) => {
    if (!d.createdOn) return null;
    const g = gates.find((x) => x >= d.createdOn);
    return g ? dayNo(g) - dayNo(d.createdOn) : null;
  });
}
