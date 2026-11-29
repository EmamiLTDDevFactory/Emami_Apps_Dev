import { describe, expect, it } from 'vitest';
import { groupHistory, isMapRow } from '@/lib/budgetMgmt/rules';
import { lookbackDays, plantsOf, recordCalc, srcCalc } from '@/lib/budgetMgmt/sourceDetail';
import type { BasePrcRow, BudHistRow, BudRateSrcDtlRow } from '@/lib/budgetMgmt/types';
import type { RateRow } from '@/lib/sap/fields';

const h = (o: Partial<BudHistRow>): BudHistRow => ({ Rowid: '1', Matnr: '100000215', Maktx: 'RM-JAPA', Land1: 'IN', Werks: '', Bukrs: '1000', Mtart: 'ROH', Matkl: '101', BaseUom: 'KG', NetQty: 0, NetValue: 0, Currency: 'INR', AvgRate: 0, CtryValue: 0, Matcat: 'C', ...o });
const src = (o: Partial<BudRateSrcDtlRow>): BudRateSrcDtlRow => ({ RateSrc: 'INFO', CondType: 'ZBIM', Vendor: '1306', Vendname: 'SONNEBORN', Rate: 2300, Currency: 'USD', PriceUnit: 1000, CondUnit: 'KG', ValidFrom: '20260521', ValidTo: '20260530', RatePc: 212.52, FrtLines: [{ cond: 'JCDB', rate: 4.03 }, { cond: 'ZCL1', rate: 0.5 }, { cond: 'ZFR4', rate: 18.98 }], FrtTotal: 23.51, FrtCurr: 'INR', LandedRate: 236.03, LandedCurr: 'INR', ...o });

describe('budget: moving average price of a material only consumed (261)', () => {
  it('keeps SAP\'s moving average price when the procured quantity is nil', () => {
    const [g] = groupHistory([h({ AvgRate: 46.54 })]);
    expect(g.MapOnly).toBe(true);
    expect(g.AvgRate).toBe(46.54);
    expect(g.NetQty).toBe(0);
  });
  it('leaves bought materials exactly as before', () => {
    const [g] = groupHistory([h({ NetQty: 10, NetValue: 1000, AvgRate: 100 })]);
    expect(g.MapOnly).toBeUndefined();
    expect(g.AvgRate).toBe(100);
    expect(isMapRow([h({ NetQty: 0, NetValue: 0, AvgRate: 0 })])).toBe(false);
    expect(isMapRow([h({ NetQty: 0, NetValue: 50, AvgRate: 5 })])).toBe(false);
    const [z] = groupHistory([h({ NetQty: 0, NetValue: 0, AvgRate: 0 })]);
    expect(z.AvgRate).toBe(0);
    expect(z.MapOnly).toBeUndefined();
  });
});

describe('budget: rate source calculation', () => {
  it('breaks an Info record down to INR per unit, freight and landed', () => {
    const c = srcCalc(src({}));
    expect(c.code).toBe('INFOREC');
    expect(c.perCondUnit.toNumber()).toBe(2.3);
    expect(c.factor?.toDecimalPlaces(4).toNumber()).toBe(92.4);
    expect(c.rateInr.toNumber()).toBe(212.52);
    expect(c.freightTotal.toNumber()).toBe(23.51);
    expect(c.freightAgrees).toBe(true);
    expect(c.landed.toNumber()).toBe(236.03);
  });
  it('treats a missing pricing unit as 1 and falls back to rate + freight for landed', () => {
    const c = srcCalc(src({ RateSrc: 'BASE', Rate: 221.26, Currency: 'INR', PriceUnit: 0, RatePc: 221.26, LandedRate: 0 }));
    expect(c.pricingUnit.toNumber()).toBe(1);
    expect(c.factor?.toNumber()).toBe(1);
    expect(c.landed.toNumber()).toBe(244.77);
  });
  it('flags freight lines that do not add up to the total', () => {
    expect(srcCalc(src({ FrtTotal: 30 })).freightAgrees).toBe(false);
  });
});

describe('budget: every price record and the plants', () => {
  const rr = (o: Record<string, unknown>) => ({ Recordsource: 'INFOREC', Plant: 'UN07', Vendor: '0000001306', Vendorname: 'V', Inforecord: '5300000001', Purchasedocument: '', Conditiontype: 'ZBAS', Validfrom: '2026-05-21', Validto: '2026-05-30', Currency: 'USD', Pricingunit: '1000', Conditionunit: 'KG', Baseuom: 'KG', Rate: '2300', RateUnit: '2.3', FxInr: '92.4', RateUnitInr: '212.52', ...o }) as unknown as RateRow;
  it('adds the freight total to purchase prices but not to consumption / moving average price, once per identical row', () => {
    const out = recordCalc([rr({}), rr({}), rr({ Recordsource: 'CONSUMP', Inforecord: '', Rate: '240', Currency: 'INR', Pricingunit: '1', RateUnit: '240', FxInr: '1', RateUnitInr: '240' })], 23.51);
    expect(out).toHaveLength(2);
    const info = out.find((r) => r.source === 'INFOREC')!;
    expect(info.vendor).toBe('1306');
    expect(info.perCondUnit.toNumber()).toBe(2.3);
    expect(info.convFactor?.toNumber()).toBe(1);
    expect(info.landedInr.toNumber()).toBe(236.03);
    const cons = out.find((r) => r.source === 'CONSUMP')!;
    expect(cons.freightIncluded).toBe(true);
    expect(cons.landedInr.toNumber()).toBe(240);
  });
  it('offers the PO plants biggest quantity first and covers the history window to today', () => {
    const l = (Plant: string, Qtybase: number, Rowtype = 'D') => ({ Plant, Qtybase, Rowtype }) as unknown as BasePrcRow;
    expect(plantsOf([l('UN07', 10), l('UN11', 50), l('UN07', 5), l('', 99), l('UN99', 1000, 'S')])).toEqual(['UN11', 'UN07']);
    expect(lookbackDays('2026-04-01', new Date('2026-04-10T12:00:00Z'))).toBe(10);
    expect(lookbackDays('bad')).toBe(365);
  });
});
