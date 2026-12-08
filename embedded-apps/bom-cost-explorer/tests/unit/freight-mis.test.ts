import { describe, expect, it } from 'vitest';
import { buildMis, categoryOf, fyStart, lakhs, misMonths, monthEnd, monthLabel } from '@/lib/freight/mis';
import { misMailHtml, misTables, parseEmails, dieselAverage } from '@/lib/freight/misReport';
import type { Component } from '@/lib/freight/analysis';
import type { FreightRow } from '@/lib/sap/fields';

let seq = 0;
const row = (p: Partial<FreightRow>): FreightRow => ({
  RowId: ++seq, Bukrs: '1000', FgMatnr: '', Lifnr: '', Name1: '', Belnr: `51000${seq}`, Xblnr: '', Ztmode: '', GstPart: '', PlcSup: '', Material: 'LLP1', Matdesc: '', Plant: 'UN13', Conditiontype: 'ZFR1', Purchasedocument: '6500000001', Purchaseline: '00010', Podate: '2026-09-01',
  Baseunit: 'KG', Matuom: 'KG', Currency: 'INR', Localcurrency: 'INR', Actualdelvquantity: '0', Actualdelvcostamount: '0', ActRate: '0', Stddelvquantity: '0', Stddelvcostamount: '0', StdRate: '0', UsedSrc: 'ACTUAL', UsedRate: '0', UsedRatePc: '0', FxFactor: '1', UsedPcLoc: '0', FxInr: '1', UsedPcInr: '0',
  Cpudt: null, Vgabe: '2', Buzei: '001', Gjahr: '2026', Shkzg: 'S', IsMaxDate: false, IsLatestPo: false, ...p,
});
const act = (date: string, amt: string, p: Partial<FreightRow> = {}) => row({ Cpudt: date, Vgabe: '2', Actualdelvquantity: '10', Actualdelvcostamount: amt, ...p });
const std = (date: string, amt: string, p: Partial<FreightRow> = {}) => row({ Cpudt: date, Vgabe: '1', Shkzg: 'H', Stddelvquantity: '10', Stddelvcostamount: amt, ...p });

const comps: Component[] = [
  { key: 'UN13|LLP1', material: 'LLP1', text: 'LLP', plant: 'UN13', mtart: 'ROH' },
  { key: 'UN13|BOT1', material: 'BOT1', text: 'Bottle', plant: 'UN13', mtart: 'VERP' },
];
const groups = new Map([['LLP1', { matkl: '105', wgbez: 'PARAFFIN / WAXES' }], ['BOT1', { matkl: '302', wgbez: 'PET CONT' }]]);
const rows: FreightRow[] = [
  // LLP by rail express: October invoice 3,00,000 + August invoice 1,00,000; standard 2,50,000 on the October line
  act('2026-10-05', '300000', { Ztmode: 'RAE', Belnr: '5100000001' }), std('2026-10-01', '250000'),
  act('2026-08-10', '100000', { Ztmode: 'RAE', Belnr: '5100000002', Purchasedocument: '6500000002' }), std('2026-08-01', '80000', { Purchasedocument: '6500000002' }),
  // bottle by air in October, two postings of one invoice + a credit (H) of 20,000; one posting has no mode (takes the line's mode)
  act('2026-10-20', '50000', { Material: 'BOT1', Ztmode: 'COA', Belnr: '5100000003', Purchasedocument: '6500000003' }),
  act('2026-10-20', '30000', { Material: 'BOT1', Ztmode: '', Belnr: '5100000003', Buzei: '002', Purchasedocument: '6500000003' }),
  act('2026-10-25', '20000', { Material: 'BOT1', Ztmode: 'COA', Shkzg: 'H', Vgabe: '3', Belnr: '5100000004', Purchasedocument: '6500000003' }),
  std('2026-10-18', '40000', { Material: 'BOT1', Purchasedocument: '6500000003' }),
  // previous financial year and an excluded line: never counted
  act('2026-03-10', '999999', { Ztmode: 'ROF', Belnr: '5100000005', Purchasedocument: '6500000004' }),
  act('2026-10-10', '777777', { Ztmode: 'ROF', UsedSrc: 'EXCLUDED', Purchasedocument: '6500000005' }),
];

describe('Freight MIS', () => {
  it('dates: financial year from April, month end, label', () => {
    expect(fyStart('2026-10')).toBe('2026-04-01');
    expect(fyStart('2027-02')).toBe('2026-04-01');
    expect(monthEnd('2026-02')).toBe('2026-02-28');
    expect(monthLabel('2026-10')).toBe("Oct'26");
  });

  it('months with an actual posting, newest first', () => {
    expect(misMonths(rows)).toEqual(['2026-10', '2026-08', '2026-03']);
  });

  it('category by material group, own choice first', () => {
    expect(categoryOf('105')).toBe('LLP');
    expect(categoryOf('104')).toBe('RRBO');
    expect(categoryOf('302')).toBe('RIGID');
    expect(categoryOf('215')).toBe('FLEXIBLE');
    expect(categoryOf('999')).toBe('OTHERS');
    expect(categoryOf('302', { '302': 'FLEXIBLE' })).toBe('FLEXIBLE');
  });

  it('spend by mode and category, month and year to date (net of credits, excluded and last year left out)', () => {
    const m = buildMis({ rows, components: comps, groups, month: '2026-10' });
    expect(m.ytdFrom).toBe('2026-04-01');
    expect(m.total.month.toFixed(0)).toBe('360000'); // 300000 + 50000 + 30000 - 20000
    expect(m.total.ytd.toFixed(0)).toBe('460000');
    const mode = Object.fromEntries(m.byMode.map((r) => [r.key, [r.month.toFixed(0), r.ytd.toFixed(0)]]));
    expect(mode).toEqual({ COA: ['60000', '60000'], RAE: ['300000', '400000'] });
    const cat = Object.fromEntries(m.byCategory.map((r) => [r.key, r.ytd.toFixed(0)]));
    expect(cat.LLP).toBe('400000');
    expect(cat.RIGID).toBe('60000');
    expect(cat.OTHERS).toBe('0');
    expect(lakhs(m.total.month)).toBe('3.60');
  });

  it('consignments = freight invoices (subsequent debit / credit not counted)', () => {
    const m = buildMis({ rows, components: comps, groups, month: '2026-10' });
    expect(m.consignments.map((c) => [c.key, c.month, c.ytd])).toEqual([['COA', 1, 1], ['RAE', 1, 2]]);
    expect(m.consignmentTotal).toEqual({ month: 2, ytd: 3 });
  });

  it('air / train vs standard per category', () => {
    const m = buildMis({ rows, components: comps, groups, month: '2026-10' });
    const air = m.versus.find((v) => v.key === 'AIR')!;
    expect(air.rows.map((r) => [r.category, r.actual.toFixed(0), r.standard.toFixed(0), r.diff.toFixed(0), r.diffPct?.toFixed(0)])).toEqual([['RIGID', '60000', '40000', '20000', '50']]);
    const train = m.versus.find((v) => v.key === 'TRAIN')!;
    expect(train.total.actual.toFixed(0)).toBe('300000');
    expect(train.total.standard.toFixed(0)).toBe('250000');
    expect(train.total.ytdStandard.toFixed(0)).toBe('330000');
    expect(train.total.ytdDiff.toFixed(0)).toBe('70000');
  });

  it('plant filter and unknown groups', () => {
    expect(buildMis({ rows, components: comps, groups, month: '2026-10', plant: 'XX01' }).total.ytd.toFixed(0)).toBe('0');
    const m = buildMis({ rows, components: comps, groups: new Map(), month: '2026-10' });
    expect(m.noGroup).toBe(2);
    expect(m.byCategory.find((c) => c.key === 'OTHERS')!.ytd.toFixed(0)).toBe('460000');
  });

  it('tables, mail html (escaped) and addresses', () => {
    const m = buildMis({ rows, components: comps, groups, month: '2026-10' });
    const t = misTables(m, [{ city: 'KOLKATA', rate: '99.82' }, { city: 'DELHI', rate: '95.20' }]);
    expect(t.map((x) => x.title)).toContain('Diesel rate trend');
    expect(t[0].rows[1]).toEqual(['RAIL EXPRESS', '3.00', '83.3%', '4.00', '87.0%']);
    const html = misMailHtml('Dear Sir,\n\n<b>hi</b>', t);
    expect(html).toContain('&lt;b&gt;hi&lt;/b&gt;');
    expect(html).not.toContain('<b>hi');
    expect(parseEmails('a@emamigroup.com; B@x.in, bad, a@emamigroup.com')).toEqual({ ok: ['a@emamigroup.com', 'b@x.in'], bad: ['bad'] });
    expect(dieselAverage([{ city: 'A', rate: '99.82' }, { city: 'B', rate: '95.20' }, { city: 'C', rate: '' }])).toBe('97.51');
  });
});
