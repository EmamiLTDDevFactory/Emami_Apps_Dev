import { describe, expect, it } from 'vitest';
import { docPairs, pairByQty, summarise } from '@/lib/freight/docs';
import type { FreightRow } from '@/lib/sap/fields';

const comp = [{ key: 'UN13|100', material: '100', text: 'Bottle', plant: 'UN13', mtart: 'PKGN' }];
const base = { Plant: 'UN13', Material: '100', Purchasedocument: '6500000001', Purchaseline: '00010', Conditiontype: 'ZFR4', Baseunit: 'EA', Lifnr: '', Name1: '', Ztmode: '', Xblnr: '', UsedSrc: '' };
const row = (o: Record<string, unknown>) => ({ ...base, ...o }) as unknown as FreightRow;
const gr = (belnr: string, date: string, q: string, a: string) => row({ Vgabe: '1', Belnr: belnr, Gjahr: '2026', Buzei: '1', Cpudt: `${date}T00:00:00`, Shkzg: 'S', Stddelvquantity: q, Stddelvcostamount: a });
const mi = (belnr: string, date: string, q: string, a: string) => row({ Vgabe: '2', Belnr: belnr, Gjahr: '2026', Buzei: '1', Cpudt: `${date}T00:00:00`, Shkzg: 'H', Actualdelvquantity: q, Actualdelvcostamount: a, Lifnr: '0000123456', Name1: 'FAST CARGO', Ztmode: 'ROF', Xblnr: 'INV-7' });
// three receipts and three invoices of the same quantities (as in a real PO line), the invoices a little later
const rows = [gr('G1', '2026-07-14', '500', '9.5'), gr('G2', '2026-08-27', '988.5', '18.78'), gr('G3', '2026-09-30', '1000', '19'), mi('I1', '2026-08-05', '500', '11770.5'), mi('I2', '2026-09-02', '988.5', '19890.5'), mi('I3', '2026-10-09', '1000', '20140')];

describe('freight MIGO / MIRO lines', () => {
  it('pairByQty matches the oldest receipt with the oldest invoice of the same quantity and keeps the rest single', () => {
    const p = pairByQty([{ date: '2026-01-02', qtyKey: '5.000' }, { date: '2026-01-01', qtyKey: '5.000' }, { date: '2026-01-03', qtyKey: '9.000' }], [{ date: '2026-02-01', qtyKey: '5.000' }, { date: '2026-02-02', qtyKey: '7.000' }]);
    expect(p).toHaveLength(4);
    expect(p.find((x) => x.gr?.date === '2026-01-01')?.inv?.date).toBe('2026-02-01');
    expect(p.filter((x) => x.gr && !x.inv)).toHaveLength(2); expect(p.filter((x) => !x.gr && x.inv)).toHaveLength(1);
  });
  it('a MIGO-dated selection gives one line per PO line item with the MIRO beside it, vendor and mode from the MIRO', () => {
    const l = docPairs(rows, comp, '', 'MIGO', '2026-08-01', '2026-09-30');
    expect(l.map((x) => x.migo?.document)).toEqual(['G3', 'G2']);
    expect(l[0]).toMatchObject({ miro: { document: 'I3' }, vendor: '123456', vendorName: 'FAST CARGO', mode: 'ROF' });
    expect(l[1].miro?.document).toBe('I2');
  });
  it('a MIRO-dated selection is filtered by the invoice date and carries the receipt beside it', () => {
    const l = docPairs(rows, comp, '', 'MIRO', '2026-10-01', '2026-10-31');
    expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ miro: { document: 'I3', reference: 'INV-7' }, migo: { document: 'G3' } });
    expect(docPairs(rows, comp, 'XX99', 'MIRO', '2026-10-01', '2026-10-31')).toHaveLength(0);
  });
  it('summary counts the documents of the chosen side', () => {
    const s = summarise(docPairs(rows, comp, '', 'MIRO', '2026-08-01', '2026-10-31'), 'MIRO', () => 'RIGID');
    expect(s.documents).toBe(3); expect(s.vendors).toBe(1); expect(s.byMode[0].key).toBe('ROF'); expect(s.byCategory[0].key).toBe('RIGID'); expect(Math.round(s.value)).toBe(Math.round(-(11770.5 + 19890.5 + 20140)));
  });
});

import { buildYearly } from '@/lib/freight/mis';
describe('freight MIS year wise comparison', () => {
  const inv = (belnr: string, date: string, a: string) => row({ Vgabe: '2', Belnr: belnr, Gjahr: date.slice(0, 4), Buzei: '1', Cpudt: `${date}T00:00:00`, Podate: `${date}T00:00:00`, Shkzg: 'S', Actualdelvquantity: '10', Actualdelvcostamount: a, Ztmode: 'ROF' });
  const data = [inv('A', '2025-05-10', '100000'), inv('B', '2026-05-12', '300000'), inv('C', '2026-09-01', '500000')];
  const base2 = { rows: data, components: comp, groups: new Map(), month: '2026-06', loaded: { from: '2025-04-01', to: '2026-12-07' } };
  it('year to date compares April to the chosen month of each year', () => {
    const y = buildYearly({ ...base2, basis: 'ytd' });
    expect(y.years.map((c) => c.label)).toEqual(['FY 2025-26', 'FY 2026-27']);
    expect(y.total.map((v) => v.toNumber())).toEqual([100000, 300000]); // the September 2026 invoice is after June
    expect(y.byMode[0].key).toBe('ROF'); expect(y.consignments).toEqual([1, 1]);
  });
  it('full year takes every month and marks a year the loaded data does not cover', () => {
    const y = buildYearly({ ...base2, basis: 'fy', loaded: { from: '2025-06-01', to: '2026-12-07' } });
    expect(y.total.map((v) => v.toNumber())).toEqual([100000, 800000]);
    expect(y.years.map((c) => c.partial)).toEqual([true, true]); // 2025-26 starts before the data; 2026-27 ends after it
  });
});
