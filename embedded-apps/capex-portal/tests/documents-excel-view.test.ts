import { describe, expect, it } from 'vitest';
import { isExcelFile } from '@/lib/documents';

describe('isExcelFile (View on an Excel attachment shows a message instead of silently downloading)', () => {
  it('true for .xlsx/.xls filenames regardless of Mimetype', () => {
    expect(isExcelFile({ Filename: 'Budget_Upload_Template (2).xlsx', Mimetype: '' })).toBe(true);
    expect(isExcelFile({ Filename: 'old-style.xls', Mimetype: 'application/octet-stream' })).toBe(true);
  });
  it('true by Mimetype when the filename has no recognisable extension', () => {
    expect(isExcelFile({ Filename: 'export', Mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })).toBe(true);
    expect(isExcelFile({ Filename: 'export', Mimetype: 'application/vnd.ms-excel' })).toBe(true);
  });
  it('false for PDFs and images, which the browser previews natively', () => {
    expect(isExcelFile({ Filename: 'Ini Approver.png', Mimetype: 'image/png' })).toBe(false);
    expect(isExcelFile({ Filename: 'quote.pdf', Mimetype: 'application/pdf' })).toBe(false);
  });
});
