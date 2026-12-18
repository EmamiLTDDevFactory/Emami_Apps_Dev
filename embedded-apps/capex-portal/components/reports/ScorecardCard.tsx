'use client';
import { useEffect, useState } from 'react';
import { Button, Card, ErrorBox, Field, Select, Spinner } from '@/components/ui';
import { fetchScorecard, type ScorecardReport, type ScorecardRow } from './reportData';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const COLS: { key: keyof ScorecardRow; header: string }[] = [
  { key: 'unit', header: 'Unit' },
  { key: 'freshsanction', header: 'Fresh Sanction' },
  { key: 'midyear', header: 'Mid-Year' },
  { key: 'totalplan', header: 'Total Plan' },
  { key: 'droppeddeferred', header: 'Dropped/Deferred' },
  { key: 'netplan', header: 'Net Plan' },
  { key: 'committedytd', header: 'Committed YTD' },
  { key: 'committedmonth', header: 'Committed (Month)' },
  { key: 'capitalisedytd', header: 'Capitalised YTD' },
  { key: 'capitalisedmonth', header: 'Capitalised (Month)' },
  { key: 'cwip', header: 'CWIP' },
  { key: 'utilisationpct', header: 'Utilisation %' },
  { key: 'cpecount', header: 'CPE Count' },
  { key: 'duecount', header: 'Due' },
  { key: 'ontimecount', header: 'On Time' },
  { key: 'delayed1count', header: '1 Month Late' },
  { key: 'delayed2count', header: '2+ Months Late' },
  { key: 'pendingcount', header: 'Pending' },
  { key: 'otifpct', header: 'OTIF %' },
];

const fmtCell = (row: Partial<ScorecardRow>, key: keyof ScorecardRow) => {
  const v = row[key];
  if (v === undefined || v === null) return '-';
  if (typeof v === 'number') return key.endsWith('pct') ? `${v.toFixed(2)}%` : v.toLocaleString('en-IN');
  return String(v);
};

/**
 * Scorecard / unit summary (EDSK9B0F51, 2026-12-17 handoff §4.3), template Capex Score Card.xlsx.
 * Amounts already arrive in lakhs; percentages as plain numbers (22.78 means 22.78%). Month is the
 * calendar month 1-12, independent of FiscalYear (the FY start year) - not sent zero-padded, since
 * the doc's own examples ("Month 1") are plain, unverified against a live read.
 */
export default function ScorecardCard({ years }: { years: string[] }) {
  const [fy, setFy] = useState(years[0] ?? '');
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [data, setData] = useState<ScorecardReport | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!fy && years.length) setFy(years[0]); }, [years, fy]);

  const run = () => {
    if (!fy) { setError('Pick a fiscal year.'); return; }
    setLoading(true); setError('');
    fetchScorecard(fy, month).then((r) => { setData(r.data); setError(r.error); setLoading(false); });
  };

  const exportExcel = async () => {
    if (!data) return;
    const XLSX = await import('xlsx');
    const header = COLS.map((c) => c.header);
    const rows = [...data.rows, { ...data.total, grp: 'TOTAL', unit: 'Total' } as ScorecardRow].map((r) => COLS.map((c) => r[c.key] ?? ''));
    const sheet = XLSX.utils.aoa_to_sheet([[`Capex Scorecard - FY ${fy} - ${MONTHS[Number(month) - 1] || month}`], [`As of ${data.ason || '-'}`], [], header, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, 'Scorecard');
    XLSX.writeFile(wb, `Capex_Scorecard_${fy}_${month}.xlsx`);
  };

  return (
    <Card title="Capex Scorecard" className="mb-4"
      actions={<Button onClick={() => { void exportExcel(); }} disabled={!data}>Export to Excel</Button>}>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Field label="Fiscal Year">
          <Select value={fy} onChange={(e) => setFy(e.target.value)}>
            {years.length === 0 && <option value="">-</option>}
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </Field>
        <Field label="Month">
          <Select value={month} onChange={(e) => setMonth(e.target.value)}>
            {MONTHS.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
          </Select>
        </Field>
        <Button variant="primary" onClick={run} disabled={loading}>{loading ? 'Loading…' : 'Run'}</Button>
      </div>
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={run} />}
      {data && (
        <>
          <p className="mb-2 text-[11px] text-sap-muted">As of {data.ason || '-'}</p>
          <div className="scroll-glass -m-4 overflow-x-auto">
            <table className="glass-table w-full min-w-[1200px] border-separate border-spacing-0 text-[11.5px]">
              <thead><tr>{COLS.map((c) => <th key={c.key} className="whitespace-nowrap px-2 py-1.5 text-left">{c.header}</th>)}</tr></thead>
              <tbody>
                {data.rows.map((r, i) => (
                  <tr key={i} className={r.grp === 'POOL' ? 'bg-[#F6F7FD]' : ''}>
                    {COLS.map((c) => <td key={c.key} className="whitespace-nowrap border-b border-sap-line px-2 py-1.5">{fmtCell(r, c.key)}</td>)}
                  </tr>
                ))}
                <tr className="font-bold">
                  {COLS.map((c, i) => <td key={c.key} className="whitespace-nowrap border-t-2 border-sap-ink px-2 py-1.5">{i === 0 ? 'Total' : fmtCell(data.total, c.key)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
