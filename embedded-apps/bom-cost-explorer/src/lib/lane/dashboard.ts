/**
 * Lane wise shipments > Dashboard: KPIs of the freight of the shipments read (all from LaneCrsSet / LaneTruckSet rows already in the browser).
 *  - freight per carton        = freight / cartons
 *  - freight per km            = freight of the routes with a known road km / (shipments x km)   (the average shipment's freight per km)
 *  - cost per tonne            = freight / (gross weight of the cartons in tonnes)
 *  - transit                   = cartons-weighted actual days (VTTK end - start date) and standard days (route master)
 *  - on-time %                 = cartons whose actual transit <= standard transit / cartons that have both
 *  - truck fill %              = loaded volume / truck capacity volume (carton volume MARM-KAR, truck ZMM_TRUCK_DIMEN)
 */
import { businessLabel, routeKey, traztdDays, type LaneCrs, type TruckRow, type VendorRow } from './lane';

export type KmOf = (from: string, to: string) => number | null;

export interface Kpis {
  freight: number; cartons: number; shipments: number; ratePerCarton: number | null;
  perKm: number | null; kmCoverage: number;            // share of the freight that has a km
  costPerTonne: number | null; tonnes: number;
  actDays: number | null; stdDays: number | null; onTime: number | null; fill: number | null;
}
const safe = (a: number, b: number): number | null => (b > 0 ? a / b : null);

/** weighted standard transit (days) of the rows that have one, weighted by cartons */
export function stdDaysOf(rows: LaneCrs[]): number | null {
  let w = 0, s = 0;
  for (const r of rows) { const d = traztdDays(r.stdRaw); if (d !== null && r.cartons > 0) { s += d * r.cartons; w += r.cartons; } }
  return w > 0 ? s / w : null;
}

export function kpis(rows: LaneCrs[], trucks: TruckRow[], km: KmOf): Kpis {
  let freight = 0, cartons = 0, shipments = 0, wt = 0, aC = 0, aB = 0, oC = 0, oB = 0, kmFreight = 0, kmBase = 0;
  for (const r of rows) {
    freight += r.freight; cartons += r.cartons; shipments += r.shipments; wt += r.wtKg; aC += r.actCtn; aB += r.actBase; oC += r.ontimeCtn; oB += r.ontimeBase;
    const k = km(r.fromCity, r.toCity);
    if (k && k > 0 && r.freight > 0 && r.shipments > 0) { kmFreight += r.freight; kmBase += r.shipments * k; }
  }
  let vf = 0, tv = 0;
  for (const t of trucks) { vf += t.volFill; tv += t.truckVol; }
  return {
    freight, cartons, shipments, ratePerCarton: safe(freight, cartons),
    perKm: safe(kmFreight, kmBase), kmCoverage: freight > 0 ? kmFreight / freight : 0,
    costPerTonne: wt > 0 && freight > 0 ? freight / (wt / 1000) : null, tonnes: wt / 1000,
    actDays: safe(aC, aB), stdDays: stdDaysOf(rows), onTime: safe(oC, oB), fill: safe(vf, tv),
  };
}

export interface MonthPoint { month: string; freight: number; cartons: number; rate: number | null; perKm: number | null }
export function byMonth(rows: LaneCrs[], km: KmOf): MonthPoint[] {
  const m = new Map<string, LaneCrs[]>();
  for (const r of rows) (m.get(r.month) ?? m.set(r.month, []).get(r.month)!).push(r);
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, g]) => {
    const k = kpis(g, [], km);
    return { month, freight: k.freight, cartons: k.cartons, rate: k.ratePerCarton, perKm: k.perKm };
  });
}

export interface GroupRow { key: string; label: string; freight: number; cartons: number; rate: number | null; share: number; perKm: number | null; actDays: number | null; stdDays: number | null; onTime: number | null }
function group(rows: LaneCrs[], keyOf: (r: LaneCrs) => string, labelOf: (k: string, g: LaneCrs[]) => string, km: KmOf): GroupRow[] {
  const m = new Map<string, LaneCrs[]>();
  for (const r of rows) { const k = keyOf(r); (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  const total = rows.reduce((a, r) => a + r.freight, 0);
  return [...m.entries()].map(([key, g]) => {
    const k = kpis(g, [], km);
    return { key, label: labelOf(key, g), freight: k.freight, cartons: k.cartons, rate: k.ratePerCarton, share: total > 0 ? k.freight / total : 0, perKm: k.perKm, actDays: k.actDays, stdDays: k.stdDays, onTime: k.onTime };
  }).sort((a, b) => b.freight - a.freight);
}
export const byBusiness = (rows: LaneCrs[], km: KmOf) => group(rows, (r) => r.business, (k, g) => g.find((x) => x.businessText)?.businessText || businessLabel(k), km);
export const byLaneType = (rows: LaneCrs[], km: KmOf, label: (k: string) => string) => group(rows, (r) => r.lane, (k) => label(k), km);
export const byCrs = (rows: LaneCrs[], km: KmOf) => group(rows, (r) => r.crs || '(no CRS)', (k, g) => g.find((x) => x.crsText)?.crsText || k, km);

export interface TruckGroup { truck: string; trips: number; cartons: number; freight: number; ratePerCarton: number | null; actDays: number | null; onTime: number | null; fill: number | null; tonnes: number }
export function byTruck(trucks: TruckRow[]): TruckGroup[] {
  const m = new Map<string, TruckRow[]>();
  for (const r of trucks) { const k = r.truck || '(not given)'; (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  return [...m.entries()].map(([truck, g]) => {
    const s = g.reduce((a, r) => ({ trips: a.trips + r.trips, c: a.c + r.cartons, f: a.f + r.freight, ac: a.ac + r.actCtn, ab: a.ab + r.actBase, oc: a.oc + r.ontimeCtn, ob: a.ob + r.ontimeBase, w: a.w + r.wtKg, vf: a.vf + r.volFill, tv: a.tv + r.truckVol }), { trips: 0, c: 0, f: 0, ac: 0, ab: 0, oc: 0, ob: 0, w: 0, vf: 0, tv: 0 });
    return { truck, trips: s.trips, cartons: s.c, freight: s.f, ratePerCarton: safe(s.f, s.c), actDays: safe(s.ac, s.ab), onTime: safe(s.oc, s.ob), fill: safe(s.vf, s.tv), tonnes: s.w / 1000 };
  }).sort((a, b) => b.freight - a.freight);
}

export interface RouteCost { route: string; text: string; from: string; to: string; fromCity: string; toCity: string; shipments: number; cartons: number; freight: number; rate: number | null; km: number | null; perKm: number | null; actDays: number | null; stdDays: number | null }
/** the costliest routes per carton (routes with at least minShipments shipments, so one odd trip does not top the list) */
export function costliestRoutes(rows: LaneCrs[], km: KmOf, top = 10, minShipments = 5): RouteCost[] {
  const m = new Map<string, LaneCrs[]>();
  for (const r of rows) { const k = routeKey(r); (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  return [...m.values()].map((g) => {
    const x = kpis(g, [], km); const f = g[0];
    const kmv = km(g.find((r) => r.fromCity)?.fromCity ?? '', g.find((r) => r.toCity)?.toCity ?? '');
    return { route: f.route, text: g.find((r) => r.routeText)?.routeText ?? '', from: f.from, to: f.to, fromCity: g.find((r) => r.fromCity)?.fromCity ?? '', toCity: g.find((r) => r.toCity)?.toCity ?? '', shipments: x.shipments, cartons: x.cartons, freight: x.freight, rate: x.ratePerCarton, km: kmv, perKm: x.perKm, actDays: x.actDays, stdDays: x.stdDays };
  }).filter((r) => r.shipments >= minShipments && r.rate !== null).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0)).slice(0, top);
}

export interface VendorGroup { vendor: string; name: string; trips: number; cartons: number; freight: number; share: number; ratePerCarton: number | null; costPerTonne: number | null; actDays: number | null; onTime: number | null; fill: number | null }
/** vendor (transporter) wise: freight and its share, cost per carton / tonne, transit, on-time and fill; biggest freight first */
export function byVendor(rows: VendorRow[]): VendorGroup[] {
  const m = new Map<string, VendorRow[]>();
  for (const r of rows) { const k = r.vendor || '(none)'; (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  const total = rows.reduce((a, r) => a + r.freight, 0);
  return [...m.entries()].map(([vendor, g]) => {
    const s = g.reduce((a, r) => ({ trips: a.trips + r.trips, c: a.c + r.cartons, f: a.f + r.freight, ac: a.ac + r.actCtn, ab: a.ab + r.actBase, oc: a.oc + r.ontimeCtn, ob: a.ob + r.ontimeBase, w: a.w + r.wtKg, vf: a.vf + r.volFill, tv: a.tv + r.truckVol }), { trips: 0, c: 0, f: 0, ac: 0, ab: 0, oc: 0, ob: 0, w: 0, vf: 0, tv: 0 });
    return { vendor, name: g.find((r) => r.vendorText)?.vendorText || vendor, trips: s.trips, cartons: s.c, freight: s.f, share: total > 0 ? s.f / total : 0, ratePerCarton: safe(s.f, s.c), costPerTonne: s.w > 0 && s.f > 0 ? s.f / (s.w / 1000) : null, actDays: safe(s.ac, s.ab), onTime: safe(s.oc, s.ob), fill: safe(s.vf, s.tv) };
  }).sort((a, b) => b.freight - a.freight || b.cartons - a.cartons);
}
/** share of the freight held by the n biggest vendors */
export const topShare = (g: VendorGroup[], n: number): number => g.slice(0, n).reduce((a, v) => a + v.share, 0);
