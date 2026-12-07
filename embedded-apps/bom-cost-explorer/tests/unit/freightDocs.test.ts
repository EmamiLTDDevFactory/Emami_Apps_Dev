import { describe, expect, it } from 'vitest';
import { docRows, summarise } from '@/lib/freight/docs';
import type { FreightRow } from '@/lib/sap/fields';

const comp = [{ key: 'UN13|100', material: '100', text: 'Bottle', plant: 'UN13', mtart: 'PKGN' }];
const base = { Plant: 'UN13', Material: '100', Purchasedocument: '6500000001', Purchaseline: '00010', Conditiontype: 'ZFR4', Baseunit: 'EA', Lifnr: '', Name1: '', Ztmode: '', Xblnr: '', UsedSrc: '' };
const row = (o: Record<string, unknown>) => ({ ...base, ...o }) as unknown as FreightRow;
const rows = [
  row({ Vgabe: '1', Belnr: '5000000001', Gjahr: '2026', Buzei: '1', Cpudt: '2026-03-10T00:00:00', Shkzg: 'S', Stddelvquantity: '100', Stddelvcostamount: '5000' }),
  row({ Vgabe: '2', Belnr: '5100000001', Gjahr: '2026', Buzei: '1', Cpudt: '2026-03-20T00:00:00', Shkzg: 'H', Actualdelvquantity: '100', Actualdelvcostamount: '6000', Lifnr: '0000123456', Name1: 'FAST CARGO', Ztmode: 'ROF', Xblnr: 'INV-7' }),
];

describe('freight MIGO / MIRO documents', () => {
  it('MIGO rows come from goods receipts posted in the period and take vendor and mode from the MIRO of the PO line', () => {
    const l = docRows(rows, comp, '', 'MIGO', '2026-03-01', '2026-03-15');
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ document: '5000000001', vendor: '123456', vendorName: 'FAST CARGO', mode: 'ROF', linked: ['5100000001'] });
    expect(docRows(rows, comp, '', 'MIGO', '2026-03-11', '2026-03-31')).toHaveLength(0);
  });
  it('MIRO rows are filtered by their own posting date and carry the mode; the linked document is the MIGO', () => {
    const l = docRows(rows, comp, '', 'MIRO', '2026-03-15', '2026-03-31');
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ document: '5100000001', mode: 'ROF', linked: ['5000000001'], reference: 'INV-7' });
    expect(docRows(rows, comp, 'XX99', 'MIRO', '2026-03-15', '2026-03-31')).toHaveLength(0);
  });
  it('summary counts distinct documents and groups by mode, vendor and plant', () => {
    const l = docRows(rows, comp, '', 'MIRO', '2026-03-01', '2026-03-31');
    const s = summarise(l, () => 'RIGID');
    expect(s.documents).toBe(1); expect(s.vendors).toBe(1); expect(s.byMode[0].key).toBe('ROF'); expect(s.byPlant[0].key).toBe('UN13'); expect(s.byCategory[0].key).toBe('RIGID');
  });
});
