import { describe, expect, it } from 'vitest';
import { kpis, byTruck, byBusiness, costliestRoutes } from '@/lib/lane/dashboard';
import { monthsBetween, laneTotal, freightPerKm, traztdDays, transitOf, crsRows, fyMonths, fyStartYear, laneCrsFilter, laneTotals, monthEnd, routeRows, shipmentFilter, simulate, DEFAULT_DRIVERS, type LaneCrs } from '@/lib/lane/lane';

const r = (lane: string, crs: string, cartons: number, freight: number, route = 'R1', month = '202604', from = 'UN01', to = 'DP44'): LaneCrs =>
  ({ month, lane, route, routeText: `${route} name`, from, to, crs, crsText: `${crs} text`, shipments: 1, deliveries: 1, cartons, freight, stdRaw: 0, actCtn: 0, actBase: 0, fromCity: '', toCity: '', business: '', businessText: '', ontimeCtn: 0, ontimeBase: 0, wtKg: 0 });
const data = [r('MFG2MG', 'A', 1000, 5000), r('MFG2MG', 'B', 500, 0), r('MG2DEP', 'A', 800, 8000, 'R2', '202604', 'DP44', 'DP12'), r('MG2DEP', 'A', 200, 2000, 'R3', '202605', 'DP44', 'DP15'), r('OTHER', 'A', 300, 900)];

describe('financial year and filters', () => {
  it('April to March', () => {
    expect(fyStartYear('2026-12-04')).toBe(2026); expect(fyStartYear('2027-02-01')).toBe(2026); expect(fyStartYear('2026-04-01')).toBe(2026);
    expect(fyMonths(2026)[0]).toBe('202604'); expect(fyMonths(2026)[11]).toBe('202703'); expect(monthEnd('202602')).toBe('2026-02-28');
  });
  it('checks the ranges', () => {
    expect(laneCrsFilter('202604', '202612')).toBe("ShipMonth ge '202604' and ShipMonth le '202612'");
    expect(() => laneCrsFilter('202612', '202604')).toThrow();
    expect(shipmentFilter('2026-04-01', '2026-04-30', 'MG2DEP', 'zamjpr', 'un13', 'DP29')).toBe("ShipDate ge datetime'2026-04-01T00:00:00' and ShipDate le datetime'2026-04-30T00:00:00' and LaneType eq 'MG2DEP' and Route eq 'ZAMJPR'" + " and FromPlant eq 'UN13' and ToPlant eq 'DP29'");
    expect(() => shipmentFilter('2026-04-01', '2026-04-30', '', 'a;b')).toThrow();
  });
});

describe('analysis', () => {
  it('lane totals and overall (OTHER counted in overall only)', () => {
    const t = laneTotals(data);
    expect(t.lanes.MFG2MG).toMatchObject({ cartons: 1500, freight: 5000 });
    expect(t.lanes.MG2DEP).toMatchObject({ cartons: 1000, freight: 10000, rate: 10 });
    expect(t.overall.cartons).toBe(2800);
    expect(t.other.cartons).toBe(300);
  });
  it('routes of a lane with their share', () => {
    const rows = routeRows(data, 'MG2DEP');
    expect(rows.map((x) => x.route)).toEqual(['R2', 'R3']);
    expect(rows[0].share).toBeCloseTo(0.8);
  });
  it('CRS ratios against the lane and the overall quantity', () => {
    const c = crsRows(data);
    const a = c.find((x) => x.crs === 'A')!;
    expect(a.mfgShare).toBeCloseTo(1000 / 1500);
    expect(a.depToMfg).toBeCloseTo(1);
    expect(a.mfgOfOverall).toBeCloseTo(1000 / 2300);
    expect(c.find((x) => x.crs === 'B')!.depToMfg).toBe(0);
  });
});

describe('budget simulation', () => {
  const cr = crsRows(data);
  const lanes = laneTotals(data).lanes;
  it('with no drivers it reproduces this year (a CRS without freight takes the lane average rate)', () => {
    const s = simulate(cr, lanes, DEFAULT_DRIVERS);
    expect(s.mfg.qty).toBe(1500); expect(s.dep.qty).toBe(1000); expect(s.dep.freight).toBeCloseTo(10000); expect(s.mfg.freight).toBeCloseTo(5000 + 500 * (5000 / 1500)); // CRS B has no posted freight: it takes the lane's average rate
  });
  it('growth and rate change', () => {
    const s = simulate(cr, lanes, { ...DEFAULT_DRIVERS, growthPct: 10, ratePct: { MFG2MG: 0, MG2DEP: 5 } });
    expect(s.mfg.qty).toBeCloseTo(1650); expect(s.dep.qty).toBeCloseTo(1100); expect(s.dep.freight).toBeCloseTo(1100 * 10 * 1.05);
  });
  it('an entered CRS quantity drives lane 2 through this year\'s ratio; a CRS without a rate takes the lane average', () => {
    const s = simulate(cr, lanes, DEFAULT_DRIVERS, { qty: { A: 2000, B: 100 } });
    const a = s.rows.find((x) => x.crs === 'A')!; const b = s.rows.find((x) => x.crs === 'B')!;
    expect(a.mfg.qty).toBe(2000); expect(a.dep.qty).toBeCloseTo(2000); expect(a.mfg.rate).toBeCloseTo(5);
    expect(b.mfg.rate).toBeCloseTo(lanes.MFG2MG.rate!); expect(b.mfg.rateFromLane).toBe(true);
  });
  it('an entered rate wins; annualise multiplies the base', () => {
    const s = simulate(cr, lanes, { ...DEFAULT_DRIVERS, annualise: 2 }, { rate: { 'A|MG2DEP': 20 } });
    expect(s.rows.find((x) => x.crs === 'A')!.dep.rate).toBe(20); expect(s.mfg.qty).toBe(3000);
  });
});

describe('transit and per-km figures', () => {
  it('reads TRAZTD as hhmmss and gives days', () => {
    expect(traztdDays(720000)).toBe(3);
    expect(traztdDays(240000)).toBe(1);
    expect(traztdDays(0)).toBeNull();
  });
  it('weights the actual transit by cartons and ignores shipments without dates', () => {
    const a = { ...r('MFG2MG', 'A', 100, 0), stdRaw: 480000, actCtn: 200, actBase: 100, fromCity: 'KOLKATA', toCity: 'PATNA' };
    const b = { ...r('MFG2MG', 'A', 300, 0), stdRaw: 480000, actCtn: 1200, actBase: 300 };
    const c = r('MFG2MG', 'A', 50, 0);
    const t = transitOf([a, b, c]);
    expect(t.stdDays).toBe(2); expect(t.actDays).toBeCloseTo(3.5); expect(t.fromCity).toBe('KOLKATA'); expect(t.toCity).toBe('PATNA');
    expect(transitOf([c]).actDays).toBeNull();
  });
  it('freight per km of an average shipment', () => {
    expect(freightPerKm(10000, 4, 250)).toBe(10);
    expect(freightPerKm(10000, 4, null)).toBeNull(); expect(freightPerKm(0, 4, 250)).toBeNull();
  });
  it('a CRS own % increase replaces the growth driver, an entered quantity wins over both', () => {
    const cr = crsRows([r('MFG2MG', 'A', 1000, 5000), r('MFG2MG', 'B', 500, 0)]);
    const base = { ...DEFAULT_DRIVERS, growthPct: 10 };
    const s1 = simulate(cr, laneTotals([r('MFG2MG', 'A', 1000, 5000)]).lanes, base, { qtyPct: { A: 20 } });
    expect(s1.rows.find((x) => x.crs === 'A')!.mfg.qty).toBeCloseTo(1200);
    expect(s1.rows.find((x) => x.crs === 'B')!.mfg.qty).toBeCloseTo(550);
    const s2 = simulate(cr, laneTotals([r('MFG2MG', 'A', 1000, 5000)]).lanes, base, { qtyPct: { A: 20 }, qty: { A: 900 } });
    expect(s2.rows.find((x) => x.crs === 'A')!.mfg.qty).toBe(900);
  });
});

describe('same-kind movements', () => {
  it('totals of the extra lanes are kept apart from the budget lanes', () => {
    const rows = [r('MFG2MFG', 'A', 40, 400), r('DEP2DEP', 'A', 60, 300), r('MFG2MG', 'A', 100, 500)];
    expect(laneTotal(rows, 'MFG2MFG').cartons).toBe(40);
    expect(laneTotal(rows, 'DEP2DEP').freight).toBe(300);
    expect(laneTotals(rows).lanes.MFG2MG.cartons).toBe(100);
    expect(routeRows(rows, 'DEP2DEP')).toHaveLength(1);
  });
});

describe('lane selection and month reads', () => {
  it('adds a lane clause only when not every lane is chosen', () => {
    expect(laneCrsFilter('202604', '202604', ['MFG2MG', 'MG2DEP', 'MFG2MFG', 'DEP2DEP', 'OTHER'])).toBe("ShipMonth ge '202604' and ShipMonth le '202604'");
    expect(laneCrsFilter('202604', '202604', ['MG2DEP', 'MFG2MG'])).toBe("ShipMonth ge '202604' and ShipMonth le '202604' and (LaneType eq 'MFG2MG' or LaneType eq 'MG2DEP')");
    expect(() => laneCrsFilter('202604', '202604', [])).toThrow();
  });
  it('lists the months of a year in order', () => {
    expect(monthsBetween('202604', '202703')).toHaveLength(12);
    expect(monthsBetween('202611', '202702')).toEqual(['202611', '202612', '202701', '202702']);
  });
});

describe('dashboard KPIs', () => {
  const row = (o: Partial<LaneCrs>): LaneCrs => ({ ...r('MFG2MG', 'A', 100, 1000), stdRaw: 480000, actCtn: 300, actBase: 100, ontimeCtn: 100, ontimeBase: 100, wtKg: 2000, fromCity: 'A', toCity: 'B', business: '02', shipments: 4, ...o });
  it('freight per km uses only routes with a km and the average shipment', () => {
    const k = kpis([row({}), row({ freight: 500, fromCity: 'X', toCity: 'Y' })], [], (f) => (f === 'A' ? 100 : null));
    expect(k.freight).toBe(1500); expect(k.perKm).toBeCloseTo(1000 / (4 * 100)); expect(k.kmCoverage).toBeCloseTo(1000 / 1500);
    expect(k.costPerTonne).toBeCloseTo(1500 / 4); expect(k.actDays).toBeCloseTo(3); expect(k.stdDays).toBeCloseTo(2); expect(k.onTime).toBe(1);
  });
  it('fill is loaded volume over truck capacity; groups sort by freight', () => {
    const t = [{ month: '202604', lane: 'MG2DEP', business: '02', truck: 'T1', trips: 2, cartons: 10, freight: 100, actCtn: 0, actBase: 0, ontimeCtn: 0, ontimeBase: 0, wtKg: 0, volFill: 30, truckVol: 60 }];
    expect(byTruck(t)[0].fill).toBeCloseTo(0.5);
    const g = byBusiness([row({ business: '01', freight: 10 }), row({ business: '02', freight: 90 })], () => null);
    expect(g.map((x) => x.key)).toEqual(['02', '01']); expect(g[0].share).toBeCloseTo(0.9);
  });
  it('costliest routes need enough shipments', () => {
    const a = row({ route: 'R9', shipments: 1, cartons: 1, freight: 900 });
    const b = row({ route: 'R1', shipments: 6, cartons: 100, freight: 1000 });
    expect(costliestRoutes([a, b], () => null).map((x) => x.route)).toEqual(['R1']);
  });
});

describe('vendor wise', () => {
  const v = (vendor: string, freight: number, cartons: number, o: Partial<import('@/lib/lane/lane').VendorRow> = {}): import('@/lib/lane/lane').VendorRow => ({ month: '202604', lane: 'MG2DEP', business: '02', vendor, vendorText: `V ${vendor}`, trips: 2, cartons, freight, actCtn: cartons * 3, actBase: cartons, ontimeCtn: cartons / 2, ontimeBase: cartons, wtKg: cartons * 10, volFill: 5, truckVol: 10, ...o });
  it('sums a vendor over months and lanes, shares and ranks by freight', async () => {
    const { byVendor, topShare } = await import('@/lib/lane/dashboard');
    const g = byVendor([v('A', 100, 10), v('A', 300, 30, { month: '202605' }), v('B', 600, 50)]);
    expect(g.map((x) => x.vendor)).toEqual(['B', 'A']);
    expect(g[1].freight).toBe(400); expect(g[1].share).toBeCloseTo(0.4); expect(g[1].ratePerCarton).toBeCloseTo(10);
    expect(g[1].actDays).toBeCloseTo(3); expect(g[1].onTime).toBeCloseTo(0.5); expect(g[1].fill).toBeCloseTo(0.5); expect(g[1].costPerTonne).toBeCloseTo(400 / 0.4);
    expect(topShare(g, 1)).toBeCloseTo(0.6);
  });
});
