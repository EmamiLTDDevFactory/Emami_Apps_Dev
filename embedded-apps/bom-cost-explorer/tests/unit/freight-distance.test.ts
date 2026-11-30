import { describe, expect, it } from 'vitest';
import { distKey, lineDistances, lineKm, migoPairs, placeKey, type Dist } from '../../src/lib/freight/distance';
import { migoKey, type MigoRow } from '../../src/lib/freight/migo';

const row = (o: Partial<MigoRow>): MigoRow => ({
  Mblnr: '5000000001', Mjahr: '2026', Gtno: '', Gtdt: null, Permit: '', Trno: '', Grwt: '0', Trwt: '0', Ntwt: '0', Wtunit: '', Rem: '', Lrno: '', Lrdt: null,
  Llief: '', Trname: '', Are3Prefix: '', Are3No: '', Are3Year: '', Vbeln: '', Country: '', CountryName: '', CommInvoice: '', Segment: '', Zpermit: '', Kunnr: '',
  DestiFrom: '', DestiTo: '', ModeOfTrans: '', NoOfDays: '', SfCompliance: '', ...o,
});

describe('MIGO From / To road distance', () => {
  it('keys: case and spaces ignored, either direction the same pair', () => {
    expect(placeKey('  bhiwandi ')).toBe('BHIWANDI');
    expect(distKey('Guwahati', 'BHIWANDI')).toBe(distKey('bhiwandi', ' GUWAHATI'));
  });
  it('pairs of the MIGO rows, both places needed', () => {
    expect(migoPairs([row({ DestiFrom: 'Bhiwandi', DestiTo: 'GUWAHATI' }), row({ DestiFrom: 'guwahati', DestiTo: 'bhiwandi' }), row({ DestiFrom: 'NOIDA' })])).toEqual([{ from: 'BHIWANDI', to: 'GUWAHATI' }]);
  });
  it('a line: distinct distances of its documents, pending flagged', () => {
    const migo = new Map([
      [migoKey('1', '2026'), row({ Mblnr: '1', DestiFrom: 'BHIWANDI', DestiTo: 'GUWAHATI' })],
      [migoKey('2', '2026'), row({ Mblnr: '2', DestiFrom: 'GUWAHATI', DestiTo: 'GUWAHATI' })],
      [migoKey('3', '2026'), row({ Mblnr: '3', DestiFrom: 'NOIDA', DestiTo: 'GUWAHATI' })],
    ]);
    const dist = new Map<string, Dist>([[distKey('BHIWANDI', 'GUWAHATI'), { km: 2538.1, status: 'ok' }], [distKey('GUWAHATI', 'GUWAHATI'), { km: 0, status: 'same' }]]);
    const docs = ['1', '2', '3'].map((doc) => ({ doc, year: '2026' }));
    expect(lineDistances(docs, migo, dist)).toEqual({ text: ['2,538 km', '0 km (same place)'], pending: true });
    expect(lineDistances(undefined, migo, dist)).toEqual({ text: [], pending: false });
  });
  it('one route per line for freight / km', () => {
    const migo = new Map([
      [migoKey('1', '2026'), row({ Mblnr: '1', DestiFrom: 'BHIWANDI', DestiTo: 'GUWAHATI' })],
      [migoKey('2', '2026'), row({ Mblnr: '2', DestiFrom: 'guwahati', DestiTo: 'bhiwandi' })],
      [migoKey('3', '2026'), row({ Mblnr: '3', DestiFrom: 'NOIDA', DestiTo: 'GUWAHATI' })],
      [migoKey('4', '2026'), row({ Mblnr: '4', DestiFrom: 'GUWAHATI', DestiTo: 'GUWAHATI' })],
    ]);
    const dist = new Map<string, Dist>([[distKey('BHIWANDI', 'GUWAHATI'), { km: 2538.1, status: 'ok' }], [distKey('NOIDA', 'GUWAHATI'), { km: 1800, status: 'ok' }], [distKey('GUWAHATI', 'GUWAHATI'), { km: 0, status: 'same' }]]);
    const d = (...n: string[]) => n.map((doc) => ({ doc, year: '2026' }));
    expect(lineKm(d('1', '2'), migo, dist)).toEqual({ km: 2538.1, reason: '' });
    expect(lineKm(d('1', '3'), migo, dist)).toEqual({ km: null, reason: 'several' });
    expect(lineKm(d('4'), migo, dist)).toEqual({ km: null, reason: 'same' });
    expect(lineKm(d('1'), migo, new Map()).reason).toBe('pending');
    expect(lineKm([], migo, dist).reason).toBe('none');
  });
});
