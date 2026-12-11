/**
 * Budget > Lane wise shipments: the logistics budget. Two lanes are kept apart (lane type from ZMGD_DEPOT on the SAP side):
 *   MFG2MG = manufacturing unit (any plant that is not a mother godown) to a mother godown
 *   MG2DEP = mother godown to a selling depot
 * Data: LaneCrsSet (month x lane type x route x plants x CRS: cartons, freight) and LaneShpSet (the shipments behind a lane), both on
 * ZMM_BOM_COST_SRV. Freight of a delivery (shipment cost) is shared over its items by cartons, so CRS-level freight is an allocation.
 * Carton rate = freight / cartons. The budget simulation (simulate) is pure arithmetic over this year's figures; nothing is written to SAP.
 */
import { readSet, type FieldMap } from '../price-context/odata';

export type LaneType = 'MFG2MG' | 'MG2DEP';
export const LANE_TYPES: { id: LaneType; label: string; short: string }[] = [
  { id: 'MFG2MG', label: 'MFG unit → Mother godown', short: 'MFG → MG' },
  { id: 'MG2DEP', label: 'Mother godown → Selling depot', short: 'MG → Depot' },
];

/** movements between two plants of the same kind, shown on their own tab (not part of the budget lanes) */
export type ExtraLane = 'MFG2MFG' | 'DEP2DEP';
export type LaneKey = LaneType | ExtraLane;
export const EXTRA_LANES: { id: ExtraLane; label: string; short: string }[] = [
  { id: 'MFG2MFG', label: 'MFG unit → MFG unit', short: 'MFG → MFG' },
  { id: 'DEP2DEP', label: 'Selling depot → Selling depot', short: 'Depot → Depot' },
];
export const ALL_LANES: { id: LaneKey; label: string; short: string }[] = [...LANE_TYPES, ...EXTRA_LANES];
/** totals of one lane type (any of the four) */
export const laneTotal = (rows: LaneCrs[], lane: LaneKey): Totals => sumOf(rows.filter((r) => r.lane === lane));

export const LANE_CRS_SET = 'LaneCrsSet';
export const LANE_SHP_SET = 'LaneShpSet';
export const MAX_SHIPMENT_ROWS = 20000;

const CRS_FIELDS = { ShipMonth: ['ShipMonth', 's'], LaneType: ['LaneType', 's'], Route: ['Route', 's'], FromPlant: ['FromPlant', 's'], ToPlant: ['ToPlant', 's'], Crs: ['Crs', 's'], RouteText: ['RouteText', 's'], CrsText: ['CrsText', 's'], Waers: ['Waers', 's'], Shipments: ['Shipments', 's'], Deliveries: ['Deliveries', 's'], Cartons: ['Cartons', 's'], Freight: ['Freight', 's'], StdTransit: ['StdTransit', 's'], ActDaysCtn: ['ActDaysCtn', 's'], ActDaysBase: ['ActDaysBase', 's'], FromCity: ['FromCity', 's'], ToCity: ['ToCity', 's'], Business: ['Business', 's'], BusinessText: ['BusinessText', 's'], OntimeCtn: ['OntimeCtn', 's'], OntimeBase: ['OntimeBase', 's'], WtKg: ['WtKg', 's'] } as const satisfies FieldMap;
const SHP_FIELDS = { Shipment: ['Shipment', 's'], Delivery: ['Delivery', 's'], FromPlant: ['FromPlant', 's'], ToPlant: ['ToPlant', 's'], ShipDate: ['ShipDate', 't'], LaneType: ['LaneType', 's'], Route: ['Route', 's'], RouteText: ['RouteText', 's'], TruckType: ['TruckType', 's'], Waers: ['Waers', 's'], Items: ['Items', 's'], Cartons: ['Cartons', 's'], Freight: ['Freight', 's'], StdTransit: ['StdTransit', 's'], ActDaysCtn: ['ActDaysCtn', 's'], ActDaysBase: ['ActDaysBase', 's'], FromCity: ['FromCity', 's'], ToCity: ['ToCity', 's'], Business: ['Business', 's'], BusinessText: ['BusinessText', 's'] } as const satisfies FieldMap;

interface RawCrs { ShipMonth: string; LaneType: string; Route: string; FromPlant: string; ToPlant: string; Crs: string; RouteText: string; CrsText: string; Waers: string; Shipments: string; Deliveries: string; Cartons: string; Freight: string; StdTransit: string; ActDaysCtn: string; ActDaysBase: string; FromCity: string; ToCity: string; Business: string; BusinessText: string; OntimeCtn: string; OntimeBase: string; WtKg: string }
interface RawShp { Shipment: string; Delivery: string; FromPlant: string; ToPlant: string; ShipDate: string | null; LaneType: string; Route: string; RouteText: string; TruckType: string; Waers: string; Items: string; Cartons: string; Freight: string; StdTransit: string; ActDaysCtn: string; ActDaysBase: string; FromCity: string; ToCity: string; Business: string; BusinessText: string }

/** one SAP row: a month of one lane (route, plants) and CRS */
export interface LaneCrs { month: string; lane: string; route: string; routeText: string; from: string; to: string; crs: string; crsText: string; shipments: number; deliveries: number; cartons: number; freight: number; stdRaw: number; actCtn: number; actBase: number; fromCity: string; toCity: string; business: string; businessText: string; ontimeCtn: number; ontimeBase: number; wtKg: number }
export interface ShipmentRow { shipment: string; delivery: string; date: string; lane: string; route: string; routeText: string; from: string; to: string; truck: string; items: number; cartons: number; freight: number; stdDays: number | null; actDays: number | null; fromCity: string; toCity: string; business: string }

/** Standard transit time of the route (TVRO-TRAZTD, the field ZVTTKJOIN shows) in days. SAP keeps it as a duration hhmmss (720000 = 72:00:00), so days = hours / 24. */
export function traztdDays(raw: number): number | null {
  if (!(raw > 0)) return null;
  const h = Math.floor(raw / 10000), m = Math.floor(raw / 100) % 100, sec = raw % 100;
  return (h + m / 60 + sec / 3600) / 24;
}
const num = (v: unknown) => { const x = Number(String(v ?? '').replace(/,/g, '').trim()); return Number.isFinite(x) ? x : 0; };
const t = (v: unknown) => String(v ?? '').trim();
const noZeros = (v: string) => v.replace(/^0+(?=\d)/, '');

/* ------------------------------------------------ financial year (April - March) ------------------------------------------------ */
export const monthKey = (y: number, m: number) => `${y}${String(m).padStart(2, '0')}`;
/** start year of the financial year a date (YYYY-MM-DD) falls in */
export const fyStartYear = (day: string): number => { const y = Number(day.slice(0, 4)); return Number(day.slice(5, 7)) >= 4 ? y : y - 1; };
export const fyLabel = (startYear: number) => `FY ${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
/** the 12 months of a financial year as YYYYMM */
export const fyMonths = (startYear: number): string[] => Array.from({ length: 12 }, (_, i) => { const m = 4 + i; return m <= 12 ? monthKey(startYear, m) : monthKey(startYear + 1, m - 12); });
export const monthStart = (ym: string) => `${ym.slice(0, 4)}-${ym.slice(4, 6)}-01`;
export const monthEnd = (ym: string) => { const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(4, 6)), 0)); return d.toISOString().slice(0, 10); };

/* ------------------------------------------------ SAP reads ------------------------------------------------ */
/** every lane type SAP sends (the four named lanes and the rest) */
export type LaneSel = LaneKey | 'OTHER';
export const SELECTABLE_LANES: { id: LaneSel; label: string }[] = [...ALL_LANES.map((l) => ({ id: l.id, label: l.label })), { id: 'OTHER', label: 'Other movements' }];
export const ALL_LANE_IDS: LaneSel[] = SELECTABLE_LANES.map((l) => l.id);

/** business lines of the material master (MARA-ZBUSINESS, texts in ZBUS_GRP); none ticked = every business line */
export const BUSINESS_LINES: { id: string; label: string }[] = [
  { id: '01', label: 'DOM-CCD' }, { id: '02', label: 'DOM-HCD' }, { id: '03', label: 'EXP' }, { id: '04', label: 'CSD' },
  { id: '05', label: 'MODERN TRD' }, { id: '06', label: 'NEW LAUNCH' }, { id: '07', label: 'NEW ACQUIS' },
];
export const businessLabel = (id: string): string => BUSINESS_LINES.find((b) => b.id === id)?.label ?? (id ? id : '(none)');
/** ` and (Business eq '01' or ...)`, empty when no business line is ticked */
export function businessClause(business: readonly string[]): string {
  const b = business.map((x) => x.trim()).filter(Boolean);
  if (!b.length) return '';
  if (b.some((x) => !/^[A-Za-z0-9]{1,6}$/.test(x))) throw new Error('A business line code is up to 6 letters or digits.');
  return ` and (${b.map((x) => `Business eq '${x}'`).join(' or ')})`;
}

export function laneCrsFilter(fromMonth: string, toMonth: string, lanes: readonly LaneSel[] = ALL_LANE_IDS, business: readonly string[] = []): string {
  if (!/^\d{6}$/.test(fromMonth) || !/^\d{6}$/.test(toMonth)) throw new Error('Give the months (From and To).');
  if (fromMonth > toMonth) throw new Error('The From month must not be after the To month.');
  const pick = ALL_LANE_IDS.filter((l) => lanes.includes(l));
  if (!pick.length) throw new Error('Choose at least one lane.');
  const base = `ShipMonth ge '${fromMonth}' and ShipMonth le '${toMonth}'`;
  return (pick.length === ALL_LANE_IDS.length ? base : `${base} and (${pick.map((l) => `LaneType eq '${l}'`).join(' or ')})`) + businessClause(business);
}

/** the months from..to (YYYYMM) */
export function monthsBetween(fromMonth: string, toMonth: string): string[] {
  const out: string[] = [];
  let y = Number(fromMonth.slice(0, 4)), m = Number(fromMonth.slice(4, 6));
  const ty = Number(toMonth.slice(0, 4)), tm = Number(toMonth.slice(4, 6));
  while ((y < ty || (y === ty && m <= tm)) && out.length < 120) { out.push(monthKey(y, m)); m += 1; if (m > 12) { m = 1; y += 1; } }
  return out;
}

const mapCrs = (x: RawCrs): LaneCrs => ({ month: t(x.ShipMonth), lane: t(x.LaneType), route: t(x.Route), routeText: t(x.RouteText), from: t(x.FromPlant), to: t(x.ToPlant), crs: t(x.Crs), crsText: t(x.CrsText), shipments: num(x.Shipments), deliveries: num(x.Deliveries), cartons: num(x.Cartons), freight: num(x.Freight), stdRaw: num(x.StdTransit), actCtn: num(x.ActDaysCtn), actBase: num(x.ActDaysBase), fromCity: t(x.FromCity), toCity: t(x.ToCity), business: t(x.Business), businessText: t(x.BusinessText), ontimeCtn: num(x.OntimeCtn), ontimeBase: num(x.OntimeBase), wtKg: num(x.WtKg) });

/** finished months do not change much: kept for this browser session (30 minutes) so a second run over the same year is instant */
const CACHE_MS = 30 * 60_000;
const monthCache = new Map<string, { rows: LaneCrs[]; at: number }>();
export const clearLaneCache = () => monthCache.clear();

/**
 * One request per month, a few at a time: a year is twelve small reads that run side by side instead of one long read (each is also
 * cut down on SAP by the shipment date and the lanes chosen). onProgress(done, total) after every month; a month that fails is asked once more.
 */
export async function fetchLaneCrs(fromMonth: string, toMonth: string, lanes: readonly LaneSel[] = ALL_LANE_IDS, signal?: AbortSignal, onProgress?: (done: number, total: number) => void, business: readonly string[] = []): Promise<{ rows: LaneCrs[]; ms: number; cached: number }> {
  laneCrsFilter(fromMonth, toMonth, lanes, business);                        // validates
  const months = monthsBetween(fromMonth, toMonth);
  const laneKey = `${ALL_LANE_IDS.filter((l) => lanes.includes(l)).join(',')}|${[...business].sort().join(',')}`;
  const thisMonth = toDayMonth();
  const t0 = Date.now();
  const parts = new Map<string, LaneCrs[]>();
  let done = 0, cached = 0, next = 0;
  const one = async (m: string) => {
    const key = `${m}|${laneKey}`;
    const hit = monthCache.get(key);
    if (hit && m < thisMonth && Date.now() - hit.at < CACHE_MS) { parts.set(m, hit.rows); cached += 1; return; }
    let lastErr: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await readSet<RawCrs>(LANE_CRS_SET, CRS_FIELDS, new Set(), laneCrsFilter(m, m, lanes, business), signal);
        const rows = r.rows.map(mapCrs);
        parts.set(m, rows);
        if (m < thisMonth) monthCache.set(key, { rows, at: Date.now() });
        return;
      } catch (e) { lastErr = e; if (signal?.aborted) throw e; await new Promise((res) => setTimeout(res, 1500)); }
    }
    throw lastErr;
  };
  const worker = async () => { while (next < months.length) { const m = months[next++]; await one(m); done += 1; onProgress?.(done, months.length); } };
  await Promise.all(Array.from({ length: Math.min(4, months.length) }, worker));
  return { rows: months.flatMap((m) => parts.get(m) ?? []), ms: Date.now() - t0, cached };
}
function toDayMonth(): string { const d = new Date(); return monthKey(d.getFullYear(), d.getMonth() + 1); }

export function shipmentFilter(from: string, to: string, lane: LaneKey | '', route: string, fromPlant = '', toPlant = '', business: readonly string[] = []): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new Error('Give the shipment date range.');
  if (from > to) throw new Error('The From date must not be after the To date.');
  const parts = [`ShipDate ge datetime'${from}T00:00:00'`, `ShipDate le datetime'${to}T00:00:00'`];
  if (lane) parts.push(`LaneType eq '${lane}'`);
  const r = route.trim().toUpperCase();
  if (r) { if (!/^[A-Z0-9]{1,6}$/.test(r)) throw new Error('A route code is up to 6 letters or digits.'); parts.push(`Route eq '${r}'`); }
  for (const [field, v] of [['FromPlant', fromPlant], ['ToPlant', toPlant]] as const) {
    const c = v.trim().toUpperCase();
    if (c) { if (!/^[A-Z0-9]{1,4}$/.test(c)) throw new Error('A plant code is up to 4 letters or digits.'); parts.push(`${field} eq '${c}'`); }
  }
  return parts.join(' and ') + businessClause(business);
}

export async function fetchShipments(from: string, to: string, lane: LaneKey | '', route: string, fromPlant: string, toPlant: string, signal?: AbortSignal, business: readonly string[] = []): Promise<{ rows: ShipmentRow[]; ms: number; cut: boolean }> {
  const r = await readSet<RawShp>(LANE_SHP_SET, SHP_FIELDS, new Set(['ShipDate']), shipmentFilter(from, to, lane, route, fromPlant, toPlant, business), signal);
  const rows = r.rows.map((x) => ({ shipment: noZeros(t(x.Shipment)), delivery: noZeros(t(x.Delivery)), date: t(x.ShipDate).slice(0, 10), lane: t(x.LaneType), route: t(x.Route), routeText: t(x.RouteText), from: t(x.FromPlant), to: t(x.ToPlant), truck: t(x.TruckType), items: num(x.Items), cartons: num(x.Cartons), freight: num(x.Freight), stdDays: traztdDays(num(x.StdTransit)), actDays: num(x.ActDaysBase) > 0 ? num(x.ActDaysCtn) / num(x.ActDaysBase) : null, fromCity: t(x.FromCity), toCity: t(x.ToCity), business: t(x.Business) }));
  return { rows, ms: r.ms, cut: rows.length >= MAX_SHIPMENT_ROWS };
}

/* ------------------------------------------------ analysis ------------------------------------------------ */
export interface Totals { cartons: number; freight: number; shipments: number; deliveries: number; rate: number | null }
export const rateOf = (freight: number, cartons: number): number | null => (cartons > 0 && freight > 0 ? freight / cartons : null);
const sumOf = (rows: LaneCrs[]): Totals => {
  const s = rows.reduce((a, r) => ({ cartons: a.cartons + r.cartons, freight: a.freight + r.freight, shipments: a.shipments + r.shipments, deliveries: a.deliveries + r.deliveries }), { cartons: 0, freight: 0, shipments: 0, deliveries: 0 });
  return { ...s, rate: rateOf(s.freight, s.cartons) };
};

/** totals of every lane type, and of everything shipped (overall, OTHER included) */
export function laneTotals(rows: LaneCrs[]): { overall: Totals; lanes: Record<LaneType, Totals>; other: Totals } {
  return {
    overall: sumOf(rows),
    lanes: { MFG2MG: sumOf(rows.filter((r) => r.lane === 'MFG2MG')), MG2DEP: sumOf(rows.filter((r) => r.lane === 'MG2DEP')) },
    other: sumOf(rows.filter((r) => r.lane !== 'MFG2MG' && r.lane !== 'MG2DEP')),
  };
}

export const routeKey = (r: Pick<LaneCrs, 'route' | 'from' | 'to'>): string => `${r.route}|${r.from}|${r.to}`;

/** standard (route master) and actual (cartons-weighted) transit days of a group of rows */
export function transitOf(g: LaneCrs[]): { stdDays: number | null; actDays: number | null; fromCity: string; toCity: string } {
  const base = g.reduce((a, r) => a + r.actBase, 0);
  return { stdDays: traztdDays(Math.max(0, ...g.map((r) => r.stdRaw))), actDays: base > 0 ? g.reduce((a, r) => a + r.actCtn, 0) / base : null, fromCity: g.find((r) => r.fromCity)?.fromCity ?? '', toCity: g.find((r) => r.toCity)?.toCity ?? '' };
}
/** freight of an average shipment of the route per km (route freight / shipments / km) */
export const freightPerKm = (freight: number, shipments: number, km: number | null | undefined): number | null => (km && km > 0 && shipments > 0 && freight > 0 ? freight / shipments / km : null);
export interface RouteRow extends Totals {
  route: string; text: string; from: string; to: string; share: number;
  /** route master transit (days) and the actual transit (days, VTTK end - start date, weighted by cartons); null when none */
  stdDays: number | null; actDays: number | null; fromCity: string; toCity: string;
}
/** the routes of a lane type (route + plants), most cartons first; share = of the lane's cartons */
export function routeRows(rows: LaneCrs[], lane: LaneKey): RouteRow[] {
  const m = new Map<string, LaneCrs[]>();
  for (const r of rows) if (r.lane === lane) { const k = `${r.route}|${r.from}|${r.to}`; (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  const total = rows.filter((r) => r.lane === lane).reduce((a, r) => a + r.cartons, 0);
  return [...m.values()].map((g) => ({ route: g[0].route, text: g.find((x) => x.routeText)?.routeText ?? '', from: g[0].from, to: g[0].to, ...sumOf(g), share: total > 0 ? g.reduce((a, r) => a + r.cartons, 0) / total : 0, ...transitOf(g) }))
    .sort((a, b) => b.cartons - a.cartons || a.route.localeCompare(b.route));
}

export interface CrsRow { crs: string; text: string; overall: Totals; mfg: Totals; dep: Totals; mfgShare: number; depShare: number; mfgOfOverall: number | null; depOfOverall: number | null; depToMfg: number | null }
const NO_CRS = '(no CRS)';
/** CRS level: overall cartons, each lane's cartons / freight / rate, the CRS share of the lane, the lane's share of the CRS overall qty, and lane 2 qty / lane 1 qty */
export function crsRows(rows: LaneCrs[]): CrsRow[] {
  const keys = new Map<string, LaneCrs[]>();
  for (const r of rows) { const k = r.crs || NO_CRS; (keys.get(k) ?? keys.set(k, []).get(k)!).push(r); }
  const tot = laneTotals(rows);
  const out = [...keys.entries()].map(([crs, g]) => {
    const mfg = sumOf(g.filter((r) => r.lane === 'MFG2MG')); const dep = sumOf(g.filter((r) => r.lane === 'MG2DEP')); const overall = sumOf(g);
    return {
      crs, text: g.find((x) => x.crsText)?.crsText ?? '', overall, mfg, dep,
      mfgShare: tot.lanes.MFG2MG.cartons > 0 ? mfg.cartons / tot.lanes.MFG2MG.cartons : 0,
      depShare: tot.lanes.MG2DEP.cartons > 0 ? dep.cartons / tot.lanes.MG2DEP.cartons : 0,
      mfgOfOverall: overall.cartons > 0 ? mfg.cartons / overall.cartons : null,
      depOfOverall: overall.cartons > 0 ? dep.cartons / overall.cartons : null,
      depToMfg: mfg.cartons > 0 ? dep.cartons / mfg.cartons : null,
    };
  });
  return out.filter((r) => r.mfg.cartons > 0 || r.dep.cartons > 0).sort((a, b) => (b.mfg.cartons + b.dep.cartons) - (a.mfg.cartons + a.dep.cartons) || a.crs.localeCompare(b.crs));
}

/** months of the range that have any shipment in a lane (used to annualise a part year) */
export const monthsWithData = (rows: LaneCrs[]): number => new Set(rows.filter((r) => r.lane === 'MFG2MG' || r.lane === 'MG2DEP').map((r) => r.month)).size;

/* ------------------------------------------------ budget simulation ------------------------------------------------ */
export interface Drivers {
  /** growth of the cartons over this year's, % (applies where no CRS quantity is entered) */
  growthPct: number;
  /** change of the carton rate, % per lane type */
  ratePct: Record<LaneType, number>;
  /** this year's figures are a part year: multiply by this factor first (1 = no) */
  annualise: number;
}
export interface Overrides {
  /** budget cartons entered for a CRS: lane 1 (MFG → MG) */
  qty?: Record<string, number>;
  /** budget cartons entered for a CRS in lane 2 (otherwise lane 1 qty x this year's lane 2 / lane 1 ratio) */
  qty2?: Record<string, number>;
  /** % increase of this year's cartons for one CRS in lane 1 / lane 2 (negative = decrease); used where no cartons are entered, instead of the growth driver */
  qtyPct?: Record<string, number>;
  qty2Pct?: Record<string, number>;
  /** carton rate entered for a CRS and lane (INR per carton) */
  rate?: Record<string, number>;
}
export const DEFAULT_DRIVERS: Drivers = { growthPct: 0, ratePct: { MFG2MG: 0, MG2DEP: 0 }, annualise: 1 };

export interface SimLane { baseQty: number; baseFreight: number; baseRate: number | null; qty: number; rate: number | null; freight: number; qtyEntered: boolean; rateEntered: boolean; rateFromLane: boolean }
export interface SimRow { crs: string; text: string; mfg: SimLane; dep: SimLane; ratio: number | null; freight: number }

/**
 * Next year's budget from this year's ratios:
 *  lane 1 cartons  = entered CRS cartons, else this year's x annualise x (1 + the CRS's own % increase, else the growth %)
 *  lane 2 cartons  = entered, else this year's x annualise x (1 + the CRS's own % increase), else lane 1 budget cartons x (this year's lane 2 cartons / lane 1 cartons of that CRS)  [a CRS without lane 1 grows like lane 1 would]
 *  carton rate     = entered, else this year's rate of the CRS and lane x (1 + rate change %), else the lane's average rate (flagged)
 *  freight         = cartons x carton rate
 */
export function simulate(cr: CrsRow[], lanes: Record<LaneType, Totals>, d: Drivers, o: Overrides = {}): { rows: SimRow[]; mfg: SimLane; dep: SimLane; freight: number } {
  const g = 1 + d.growthPct / 100;
  const laneRate = (lane: LaneType): number | null => { const r = lanes[lane].rate; return r === null ? null : r * (1 + d.ratePct[lane] / 100); };
  const build = (base: Totals, lane: LaneType, qty: number, qtyEntered: boolean, rateKey: string): SimLane => {
    const entered = o.rate?.[rateKey];
    const own = base.rate === null ? null : base.rate * (1 + d.ratePct[lane] / 100);
    const rate = entered !== undefined && Number.isFinite(entered) ? entered : own ?? laneRate(lane);
    return { baseQty: base.cartons, baseFreight: base.freight, baseRate: base.rate, qty, rate, freight: rate === null ? 0 : qty * rate, qtyEntered, rateEntered: entered !== undefined, rateFromLane: entered === undefined && own === null && rate !== null };
  };
  const rows: SimRow[] = cr.map((r) => {
    const eq = o.qty?.[r.crs];
    const p1 = o.qtyPct?.[r.crs];
    const q1Auto = r.mfg.cartons * d.annualise * (p1 !== undefined && Number.isFinite(p1) ? 1 + p1 / 100 : g);
    const q1 = eq !== undefined && Number.isFinite(eq) ? eq : q1Auto;
    const ratio = r.depToMfg;
    const eq2 = o.qty2?.[r.crs];
    const p2 = o.qty2Pct?.[r.crs];
    const q2 = eq2 !== undefined && Number.isFinite(eq2) ? eq2 : p2 !== undefined && Number.isFinite(p2) ? r.dep.cartons * d.annualise * (1 + p2 / 100) : ratio !== null ? q1 * ratio : r.dep.cartons * d.annualise * g;
    const mfg = build(r.mfg, 'MFG2MG', q1, eq !== undefined, `${r.crs}|MFG2MG`);
    const dep = build(r.dep, 'MG2DEP', q2, eq2 !== undefined, `${r.crs}|MG2DEP`);
    return { crs: r.crs, text: r.text, mfg, dep, ratio, freight: mfg.freight + dep.freight };
  });
  const lane = (pick: (r: SimRow) => SimLane): SimLane => {
    const s = rows.reduce((a, r) => { const x = pick(r); return { bq: a.bq + x.baseQty, bf: a.bf + x.baseFreight, q: a.q + x.qty, f: a.f + x.freight }; }, { bq: 0, bf: 0, q: 0, f: 0 });
    return { baseQty: s.bq, baseFreight: s.bf, baseRate: rateOf(s.bf, s.bq), qty: s.q, rate: s.q > 0 ? s.f / s.q : null, freight: s.f, qtyEntered: false, rateEntered: false, rateFromLane: false };
  };
  const mfg = lane((r) => r.mfg); const dep = lane((r) => r.dep);
  return { rows, mfg, dep, freight: mfg.freight + dep.freight };
}

/* ------------------------------------------------ dashboard: truck / business line / lane per month ------------------------------------------------ */
export const LANE_TRUCK_SET = 'LaneTruckSet';
const TRK_FIELDS = { ShipMonth: ['ShipMonth', 's'], LaneType: ['LaneType', 's'], Business: ['Business', 's'], BusinessText: ['BusinessText', 's'], TruckType: ['TruckType', 's'], Waers: ['Waers', 's'], Shipments: ['Shipments', 's'], Cartons: ['Cartons', 's'], Freight: ['Freight', 's'], ActDaysCtn: ['ActDaysCtn', 's'], ActDaysBase: ['ActDaysBase', 's'], OntimeCtn: ['OntimeCtn', 's'], OntimeBase: ['OntimeBase', 's'], WtKg: ['WtKg', 's'], VolFill: ['VolFill', 's'], TruckVol: ['TruckVol', 's'] } as const satisfies FieldMap;
interface RawTrk { ShipMonth: string; LaneType: string; Business: string; BusinessText: string; TruckType: string; Waers: string; Shipments: string; Cartons: string; Freight: string; ActDaysCtn: string; ActDaysBase: string; OntimeCtn: string; OntimeBase: string; WtKg: string; VolFill: string; TruckVol: string }
/** one SAP row: a month of one lane, business line and truck type */
export interface TruckRow { month: string; lane: string; business: string; truck: string; trips: number; cartons: number; freight: number; actCtn: number; actBase: number; ontimeCtn: number; ontimeBase: number; wtKg: number; volFill: number; truckVol: number }

export async function fetchLaneTruck(fromMonth: string, toMonth: string, lanes: readonly LaneSel[] = ALL_LANE_IDS, signal?: AbortSignal, business: readonly string[] = []): Promise<TruckRow[]> {
  const r = await readSet<RawTrk>(LANE_TRUCK_SET, TRK_FIELDS, new Set(), laneCrsFilter(fromMonth, toMonth, lanes, business), signal);
  return r.rows.map((x) => ({ month: t(x.ShipMonth), lane: t(x.LaneType), business: t(x.Business), truck: t(x.TruckType), trips: num(x.Shipments), cartons: num(x.Cartons), freight: num(x.Freight), actCtn: num(x.ActDaysCtn), actBase: num(x.ActDaysBase), ontimeCtn: num(x.OntimeCtn), ontimeBase: num(x.OntimeBase), wtKg: num(x.WtKg), volFill: num(x.VolFill), truckVol: num(x.TruckVol) }));
}

/* ------------------------------------------------ dashboard: vendor (transporter) wise ------------------------------------------------ */
export const LANE_VENDOR_SET = 'LaneVendorSet';
const VND_FIELDS = { ...TRK_FIELDS, Vendor: ['Vendor', 's'], VendorText: ['VendorText', 's'] } as const satisfies FieldMap;
interface RawVnd extends RawTrk { Vendor: string; VendorText: string }
/** one SAP row: a month of one lane and business line for one transporter (VTTK-TDLNR, name LFA1-NAME1) */
export interface VendorRow { month: string; lane: string; business: string; vendor: string; vendorText: string; trips: number; cartons: number; freight: number; actCtn: number; actBase: number; ontimeCtn: number; ontimeBase: number; wtKg: number; volFill: number; truckVol: number }

export async function fetchLaneVendor(fromMonth: string, toMonth: string, lanes: readonly LaneSel[] = ALL_LANE_IDS, signal?: AbortSignal, business: readonly string[] = []): Promise<VendorRow[]> {
  const r = await readSet<RawVnd>(LANE_VENDOR_SET, VND_FIELDS, new Set(), laneCrsFilter(fromMonth, toMonth, lanes, business), signal);
  return r.rows.map((x) => ({ month: t(x.ShipMonth), lane: t(x.LaneType), business: t(x.Business), vendor: noZeros(t(x.Vendor)), vendorText: t(x.VendorText), trips: num(x.Shipments), cartons: num(x.Cartons), freight: num(x.Freight), actCtn: num(x.ActDaysCtn), actBase: num(x.ActDaysBase), ontimeCtn: num(x.OntimeCtn), ontimeBase: num(x.OntimeBase), wtKg: num(x.WtKg), volFill: num(x.VolFill), truckVol: num(x.TruckVol) }));
}
