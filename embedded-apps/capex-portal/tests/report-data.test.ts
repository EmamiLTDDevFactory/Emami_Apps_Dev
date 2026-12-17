import { describe, expect, it } from 'vitest';
import { printDate } from '../components/reports/reportData';

describe('printDate (EDSK9B0F51, 2026-12-17 handoff §4.4 - DD-MMM-YYYY on paper)', () => {
  it('reformats a YYYY-MM-DD report string', () => {
    expect(printDate('2027-03-31')).toBe('31-Mar-2027');
    expect(printDate('2026-01-05')).toBe('05-Jan-2026');
  });
  it('is - for anything unrecognised, missing or blank', () => {
    expect(printDate('')).toBe('-');
    expect(printDate(undefined)).toBe('-');
    expect(printDate(null)).toBe('-');
    expect(printDate('not a date')).toBe('-');
  });
});
