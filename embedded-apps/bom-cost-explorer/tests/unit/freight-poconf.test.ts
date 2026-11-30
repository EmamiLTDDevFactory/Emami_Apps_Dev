import { describe, expect, it } from 'vitest';
import { deliveriesByLine, inTransitDays, poConfFilter, poConfKey, suppliersByPo, type PoConfRow } from '../../src/lib/freight/poConf';

const row = (o: Partial<PoConfRow>): PoConfRow => ({ Ebeln: '6500669206', Ebelp: '00010', Etens: '0001', Ebtyp: 'LA', Eindt: null, Menge: '5.000', Xblnr: '', Erdat: null, Vbeln: '', Vbelp: '', ...o });

describe('Inbound deliveries of PO lines (EKES)', () => {
  it('asks for the purchase orders or-ed, leading zeros dropped', () => {
    expect(poConfFilter(['006500669206'])).toBe("Ebeln eq '6500669206'");
    expect(poConfFilter(['1', '2', '1'])).toBe("(Ebeln eq '1' or Ebeln eq '2')");
    expect(() => poConfFilter([''])).toThrow();
  });

  it('keeps confirmations with a delivery, one entry per delivery, earliest created first', () => {
    const m = deliveriesByLine([
      row({ Vbeln: '0180139458', Vbelp: '000010', Erdat: '2026-10-27T00:00:00', Eindt: '2026-10-28T00:00:00' }),
      row({ Etens: '0002', Vbeln: '0180139458', Vbelp: '000020', Erdat: '2026-10-26T00:00:00', Eindt: '2026-10-29T00:00:00' }),
      row({ Etens: '0003', Vbeln: '0180139000', Erdat: '2026-10-20T00:00:00' }),
      row({ Etens: '0004', Ebtyp: 'AB', Vbeln: '' }),
    ]);
    expect(m.get(poConfKey('6500669206', '10'))).toEqual([
      { vbeln: '180139000', createdOn: '2026-10-20', deliveryDate: '' },
      { vbeln: '180139458', createdOn: '2026-10-26', deliveryDate: '2026-10-28' },
    ]);
  });

  it('in-transit days: first gate entry on or after the delivery creation', () => {
    const ds = [{ vbeln: '1', createdOn: '2026-10-20', deliveryDate: '' }, { vbeln: '2', createdOn: '2026-10-27', deliveryDate: '' }, { vbeln: '3', createdOn: '', deliveryDate: '' }];
    expect(inTransitDays(ds, ['2026-10-29', '2026-10-22'])).toEqual([2, 2, null]);
    expect(inTransitDays(ds, [])).toEqual([null, null, null]);
    expect(inTransitDays(ds.slice(1, 2), ['2026-10-22'])).toEqual([null]);
  });

  it('goods supplier per PO from any row, the header row included', () => {
    const m = suppliersByPo([row({ Ebeln: '6500013895', Ebelp: '00000', Etens: '0000', Lifnr: '0000000664', Name1: 'HERBO FOUNDATION PVT. LTD.' }), row({ Ebeln: '6500000001' })]);
    expect(m.get('6500013895')).toEqual({ lifnr: '664', name: 'HERBO FOUNDATION PVT. LTD.' });
    expect(m.has('6500000001')).toBe(false);
  });
});
