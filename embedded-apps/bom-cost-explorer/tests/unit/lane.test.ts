import { describe, expect, it } from 'vitest';
import { laneFilter, laneTotals, sumLanes, type LaneDay } from '@/lib/lane/lane';

const d = (Route: string, Cartons: string, Freight: string, Shipments = '1'): LaneDay => ({ Route, ShipDate: null, RouteText: `${Route} text`, Waers: 'INR', Shipments, Deliveries: '1', Cartons, Freight });
describe('lane wise shipments', () => {
  it('builds the date filter and checks the range', () => {
    expect(laneFilter('2026-11-01', '2026-11-30')).toBe("ShipDate ge datetime'2026-11-01T00:00:00' and ShipDate le datetime'2026-11-30T00:00:00'");
    expect(laneFilter('2026-11-01', '2026-11-30', ['zamjpr'])).toContain("Route eq 'ZAMJPR'");
    expect(() => laneFilter('2026-12-01', '2026-11-30')).toThrow();
  });
  it('totals each lane over its days, most cartons first, freight per carton', () => {
    const rows = sumLanes([d('A', '100', '500'), d('B', '300', '0'), d('A', '100', '300', '2')]);
    expect(rows.map((r) => r.route)).toEqual(['B', 'A']);
    expect(rows[1]).toMatchObject({ cartons: 200, freight: 800, shipments: 3, days: 2, perCarton: 4 });
    expect(rows[0].perCarton).toBeNull();
    expect(laneTotals(rows)).toMatchObject({ lanes: 2, cartons: 500, freight: 800 });
  });
});
