import { describe, expect, it } from 'vitest';
import { ALL_DATES, analyseFreight, groupPoLines, linesOutsideRange, poLines, type Component } from '@/lib/freight/analysis';
import type { FreightRow } from '@/lib/sap/fields';

const comps: Component[] = [{ key: '1000|RM1', material: 'RM1', text: 'RM1', plant: '1000', mtart: 'ROH' }];
const row = (p: Partial<FreightRow>): FreightRow => ({
  RowId: 1, Bukrs: '1000', FgMatnr: '', Lifnr: '', Name1: '', Belnr: 'D1', Xblnr: '', Ztmode: '', GstPart: '', PlcSup: '', Material: 'RM1', Matdesc: '', Plant: '1000', Conditiontype: 'ZFR1',
  Purchasedocument: '6500000001', Purchaseline: '00010', Podate: '2026-05-10', Baseunit: 'KG', Matuom: 'KG', Currency: 'INR', Localcurrency: 'INR', Actualdelvquantity: '100', Actualdelvcostamount: '200',
  ActRate: '2', Stddelvquantity: '0', Stddelvcostamount: '0', StdRate: '0', UsedSrc: '', UsedRate: '0', UsedRatePc: '0', FxFactor: '1', UsedPcLoc: '0', FxInr: '1', UsedPcInr: '0',
  Cpudt: '2026-09-12', Vgabe: '2', Buzei: '001', Gjahr: '2026', Shkzg: 'S', IsMaxDate: false, IsLatestPo: false, ...p,
} as FreightRow);

describe('From / To range works on the MIGO date', () => {
  const range = { from: '2026-09-01', to: '2026-09-30' };
  it('a PO of May with a goods receipt in September is in a September range', () => {
    const r = row({ Migodate: '2026-09-05' });
    expect(poLines(comps, [r], range)).toHaveLength(1);
    expect(analyseFreight(comps, [r], range)).toHaveLength(1);
  });
  it('a PO of September with a goods receipt in November is out of a September range', () => {
    const r = row({ Podate: '2026-09-10', Migodate: '2026-11-02' });
    expect(poLines(comps, [r], range)).toHaveLength(0);
    expect(linesOutsideRange(comps, [r], range)).toMatchObject({ returned: 1, inRange: 0, outside: 1 });
  });
  it('an older SAP without Migodate falls back to the PO date', () => {
    expect(poLines(comps, [row({ Podate: '2026-09-10' })], range)).toHaveLength(1);
    expect(poLines(comps, [row({ Podate: '2026-05-10' })], range)).toHaveLength(0);
  });
  it('netting several postings of a line keeps the MIGO date', () => {
    const g = groupPoLines([row({ Migodate: '2026-09-05' }), row({ Migodate: '2026-09-05', Shkzg: 'H', Vgabe: '3', Actualdelvcostamount: '20', Actualdelvquantity: '0' })]);
    expect(poLines(comps, g, range)).toHaveLength(1);
    expect(poLines(comps, g, ALL_DATES)).toHaveLength(1);
  });
});
