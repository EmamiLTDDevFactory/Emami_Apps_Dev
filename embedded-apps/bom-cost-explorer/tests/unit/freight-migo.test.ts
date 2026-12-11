import { describe, expect, it } from 'vitest';
import { MIGO_CHUNK, MIGO_COLS, grDocsByLine, lineMigoText, lineMigoValues, migoDocs, migoExportCols, migoFilter, migoKey, poLineKey, usedMigoCols, type MigoRow } from '../../src/lib/freight/migo';
import { breakupSheet, poLineBreakup } from '../../src/lib/freight/poBreakup';
import type { FreightRow } from '../../src/lib/sap/fields';

const row = (o: Partial<MigoRow>): MigoRow => ({
  Mblnr: '5000804702', Mjahr: '2024', Gtno: '', Gtdt: null, Permit: '', Trno: '', Grwt: '0.000', Trwt: '0.000', Ntwt: '0.000', Wtunit: '', Rem: '', Lrno: '', Lrdt: null,
  Llief: '', Trname: '', Are3Prefix: '', Are3No: '', Are3Year: '', Vbeln: '', Country: '', CountryName: '', CommInvoice: '', Segment: '', Zpermit: '', Kunnr: '',
  DestiFrom: '', DestiTo: '', ModeOfTrans: '', NoOfDays: '', SfCompliance: '', ...o,
});

describe('MIGO details of goods-receipt documents', () => {
  it('keeps unique, well-formed document / year pairs (leading zeros dropped)', () => {
    expect(migoDocs([{ doc: '5000804702', year: '2024' }, { doc: '05000804702', year: '2024' }, { doc: '', year: '2024' }, { doc: '5000804703', year: '24' }, { doc: '5000804702', year: '2025' }]))
      .toEqual([{ doc: '5000804702', year: '2024' }, { doc: '5000804702', year: '2025' }]);
    expect(migoKey('0005000804702', ' 2024 ')).toBe('5000804702|2024');
  });

  it('asks for the documents or-ed and the years or-ed', () => {
    expect(migoFilter([{ doc: '1', year: '2024' }])).toBe("Mblnr eq '1' and Mjahr eq '2024'");
    expect(migoFilter([{ doc: '1', year: '2025' }, { doc: '2', year: '2024' }])).toBe("(Mblnr eq '1' or Mblnr eq '2') and (Mjahr eq '2024' or Mjahr eq '2025')");
    expect(() => migoFilter([])).toThrow();
    expect(MIGO_CHUNK).toBeGreaterThan(0);
  });

  it('shows only the fields with a value, weights with their unit', () => {
    const rows = [row({ Trno: 'ka25mc7335', Grwt: '102.000', Ntwt: '100.000', Wtunit: 'KG', DestiFrom: 'AHMEDABAD', Gtdt: '2024-11-08T00:00:00' })];
    const cols = usedMigoCols(rows);
    expect(cols.map((c) => c.key)).toEqual(['gatedt', 'truck', 'from', 'grwt', 'ntwt']);
    expect(cols.map((c) => c.text(rows[0]))).toEqual(['2024-11-08', 'KA25MC7335', 'AHMEDABAD', '102.000 KG', '100.000 KG']);
  });

  it('adds MIGO columns to the PO line export only for goods receipts, and none when nothing was read', () => {
    const base = { Plant: '1000', Material: 'RM1', Purchasedocument: '4500000001', Purchaseline: '10', Conditiontype: 'ZFR1', Actualdelvquantity: '10', Actualdelvcostamount: '100', UsedSrc: 'ACTUAL', Shkzg: 'S' };
    const rows = [
      { ...base, Vgabe: '1', Belnr: '5000804702', Gjahr: '2024', Cpudt: '2024-11-08' },
      { ...base, Vgabe: '2', Belnr: '5105600001', Gjahr: '2024', Cpudt: '2024-11-10' },
    ] as unknown as FreightRow[];
    const b = poLineBreakup(rows, { plant: '1000', material: 'RM1', po: '4500000001', line: '10' });
    expect(b.items.map((i) => i.isGr)).toEqual([false, true]);
    const plain = breakupSheet(b);
    expect(breakupSheet(b, null).cols.length).toBe(plain.cols.length);
    const migo = new Map([[migoKey('5000804702', '2024'), row({ Trno: 'KA25MC7335', Lrno: 'LR9' })]]);
    const s = breakupSheet(b, migo);
    const extra = s.cols.slice(plain.cols.length);
    expect(extra.map((c) => c.header)).toEqual(['MIGO: Truck / vehicle no.', 'MIGO: LR no.']);
    expect(extra.map((c) => c.get(1))).toEqual(['KA25MC7335', 'LR9']);
    expect(extra.map((c) => c.get(0))).toEqual(['', '']);
    expect(migoExportCols(new Map(), () => 'x', () => '2024')).toEqual([]);
  });

  it('PO line view: goods-receipt documents per PO line and the distinct MIGO values of each field', () => {
    const base = { Plant: 'UN13', Material: '000000000100000035', Purchasedocument: '5500613211', Purchaseline: '00010' };
    const rows = [
      { ...base, Vgabe: '1', Belnr: '5000804702', Gjahr: '2024' },
      { ...base, Vgabe: '1', Belnr: '5000804702', Gjahr: '2024' }, // same document, another condition type
      { ...base, Vgabe: '1', Belnr: '5000804703', Gjahr: '2024' },
      { ...base, Vgabe: '2', Belnr: '5106072024', Gjahr: '2026' }, // invoice: not a material document
      { ...base, Vgabe: '1', Belnr: '5000809999', Gjahr: '2024', UsedSrc: 'EXCLUDED' },
    ];
    const m = grDocsByLine(rows);
    const k = poLineKey('UN13', '100000035', '5500613211', '10');
    expect(m.get(k)).toEqual([{ doc: '5000804702', year: '2024' }, { doc: '5000804703', year: '2024' }]);
    const migo = new Map([[migoKey('5000804702', '2024'), row({ Trno: 'KA25MC7335', Lrno: 'LR1' })], [migoKey('5000804703', '2024'), row({ Mblnr: '5000804703', Trno: 'KA25MC7335', Lrno: 'LR2' })]]);
    const col = (key: string) => MIGO_COLS.find((c) => c.key === key)!;
    expect(lineMigoText(m.get(k), migo, col('truck'))).toBe('KA25MC7335');
    expect(lineMigoText(m.get(k), migo, col('lr'))).toBe('LR1, LR2');
    expect(lineMigoText(undefined, migo, col('lr'))).toBe('');
  });

  it('PO line view: a field with several values gives them as a list (first shown, the rest as +n)', () => {
    const docs = [{ doc: '1', year: '2024' }, { doc: '2', year: '2024' }, { doc: '3', year: '2024' }];
    const migo = new Map([[migoKey('1', '2024'), row({ Gtno: 'G1' })], [migoKey('2', '2024'), row({ Gtno: 'G2' })], [migoKey('3', '2024'), row({ Gtno: 'G1' })]]);
    const gate = MIGO_COLS.find((c) => c.key === 'gate')!;
    expect(lineMigoValues(docs, migo, gate)).toEqual(['G1', 'G2']);
    expect(lineMigoValues(undefined, migo, gate)).toEqual([]);
  });
});
