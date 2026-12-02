/**
 * Budget > Lane wise shipments: cartons shipped and freight value per lane (shipment route), from LaneSet (ZMM_BOM_COST_SRV, CDS ZC_SHP_LANE:
 * the shipment details of ZMM_SHIPMENT_DTL_TRUCK_DTL + the shipment freight cost of ZVTTKJOIN, counted once per freight item).
 * SAP sends one row per lane and shipment day; the period total of each lane is summed here.
 */
import { readSet, type FieldMap } from '../price-context/odata';

export const LANE_SET = 'LaneSet';
const FIELDS = { Route: ['Route', 's'], ShipDate: ['ShipDate', 't'], RouteText: ['RouteText', 's'], Waers: ['Waers', 's'], Shipments: ['Shipments', 's'], Deliveries: ['Deliveries', 's'], Cartons: ['Cartons', 's'], Freight: ['Freight', 's'] } as const satisfies FieldMap;

export interface LaneDay { Route: string; ShipDate: string | null; RouteText: string; Waers: string; Shipments: string; Deliveries: string; Cartons: string; Freight: string }
export interface LaneRow { route: string; text: string; days: number; shipments: number; deliveries: number; cartons: number; freight: number; perCarton: number | null }

const n = (v: unknown) => { const x = Number(String(v ?? '').replace(/,/g, '').trim()); return Number.isFinite(x) ? x : 0; };
const lit = (d: string) => `datetime'${d}T00:00:00'`;

/** the $filter of one request: the shipment date range, and the lanes when some are typed (codes, or part of the route name is applied in the browser) */
export function laneFilter(from: string, to: string, routes: string[] = []): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new Error('Give the shipment date range.');
  if (from > to) throw new Error('The From date must not be after the To date.');
  const parts = [`ShipDate ge ${lit(from)}`, `ShipDate le ${lit(to)}`];
  const codes = routes.map((r) => r.trim().toUpperCase()).filter((r) => /^[A-Z0-9]{1,6}$/.test(r));
  if (codes.length) parts.push(codes.length === 1 ? `Route eq '${codes[0]}'` : `(${codes.map((c) => `Route eq '${c}'`).join(' or ')})`);
  return parts.join(' and ');
}

export async function fetchLanes(from: string, to: string, signal?: AbortSignal): Promise<{ days: LaneDay[]; ms: number; messages: { code: string; message: string; severity: string }[] }> {
  const r = await readSet<LaneDay>(LANE_SET, FIELDS, new Set(['ShipDate']), laneFilter(from, to), signal);
  return { days: r.rows, ms: r.ms, messages: r.messages as never };
}

/** the period total of every lane, biggest cartons first */
export function sumLanes(days: LaneDay[]): LaneRow[] {
  const m = new Map<string, LaneRow>();
  for (const d of days) {
    const k = d.Route.trim();
    const e = m.get(k) ?? { route: k, text: '', days: 0, shipments: 0, deliveries: 0, cartons: 0, freight: 0, perCarton: null };
    e.text = e.text || d.RouteText.trim();
    e.days++; e.shipments += n(d.Shipments); e.deliveries += n(d.Deliveries); e.cartons += n(d.Cartons); e.freight += n(d.Freight);
    m.set(k, e);
  }
  const out = [...m.values()].map((e) => ({ ...e, perCarton: e.cartons > 0 && e.freight > 0 ? e.freight / e.cartons : null }));
  return out.sort((a, b) => b.cartons - a.cartons || a.route.localeCompare(b.route));
}

export const laneTotals = (rows: LaneRow[]) => rows.reduce((t, r) => ({ lanes: t.lanes + 1, shipments: t.shipments + r.shipments, deliveries: t.deliveries + r.deliveries, cartons: t.cartons + r.cartons, freight: t.freight + r.freight }), { lanes: 0, shipments: 0, deliveries: 0, cartons: 0, freight: 0 });
