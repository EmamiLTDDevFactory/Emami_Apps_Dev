'use client';
import { Fragment, useEffect, useState } from 'react';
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

const monthLabel = (m: string) => MONTHS[Number(m) - 1] || m;

/**
 * Scorecard / unit summary (EDSK9B0F51, 2026-12-17 handoff §4.3), template Capex Score Card.xlsx.
 * Amounts already arrive in lakhs; percentages as plain numbers (22.78 means 22.78%). Month is the
 * calendar month 1-12, independent of FiscalYear (the FY start year) - not sent zero-padded, since
 * the doc's own examples ("Month 1") are plain, unverified against a live read.
 *
 * SAP's SCORECARD report is a single-month snapshot (some columns like Committed YTD/Utilisation %
 * are already cumulative/percentage values for that one month, not additive across months) - there
 * is no server-side range query. A From/To month range here fetches each month individually and
 * lists them one below another in the same table (tagged with a Month column), rather than summing
 * or averaging anything across months, so nothing shown is ever a miscalculated blend.
 */
export default function ScorecardCard({ years }: { years: string[] }) {
  const [fy, setFy] = useState(years[0] ?? '');
  const currentMonth = String(new Date().getMonth() + 1);
  const [fromMonth, setFromMonth] = useState(currentMonth);
  const [toMonth, setToMonth] = useState(currentMonth);
  const [reports, setReports] = useState<{ month: string; data: ScorecardReport }[]>([]);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!fy && years.length) setFy(years[0]); }, [years, fy]);

  const run = async () => {
    if (!fy) { setError('Pick a fiscal year.'); return; }
    if (Number(fromMonth) > Number(toMonth)) { setError('"From" month must be on or before "To" month.'); return; }
    setLoading(true); setError(''); setWarning(''); setReports([]);

    const monthsInRange: string[] = [];
    for (let m = Number(fromMonth); m <= Number(toMonth); m++) monthsInRange.push(String(m));

    const results = await Promise.all(monthsInRange.map((m) => fetchScorecard(fy, m).then((r) => ({ month: m, ...r }))));
    const ok = results.filter((r) => r.data).map((r) => ({ month: r.month, data: r.data as ScorecardReport }));
    const missing = results.filter((r) => !r.data).map((r) => monthLabel(r.month));

    setReports(ok);
    if (ok.length === 0) {
      setError(results.find((r) => r.error)?.error || 'No scorecard data was returned for this selection.');
    } else if (missing.length > 0) {
      setWarning(`No data for ${missing.join(', ')} - showing the months that had data.`);
    }
    setLoading(false);
  };

  const exportExcel = async () => {
    if (reports.length === 0) return;
    const XLSX = await import('xlsx');
    const header = ['Month', ...COLS.map((c) => c.header)];
    const rows: (string | number)[][] = [];
    reports.forEach(({ month, data }) => {
      const label = monthLabel(month);
      data.rows.forEach((r) => rows.push([label, ...COLS.map((c) => r[c.key] ?? '')]));
      rows.push([label, 'Total', ...COLS.slice(1).map((c) => data.total[c.key] ?? '')]);
    });
    const rangeLabel = fromMonth === toMonth ? monthLabel(fromMonth) : `${monthLabel(fromMonth)} to ${monthLabel(toMonth)}`;
    const sheet = XLSX.utils.aoa_to_sheet([[`Capex Scorecard - FY ${fy} - ${rangeLabel}`], [], header, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, 'Scorecard');
    XLSX.writeFile(wb, `Capex_Scorecard_${fy}_${fromMonth}-${toMonth}.xlsx`);
  };

  return (
    <Card title="Capex Scorecard" className="mb-4"
      actions={<Button onClick={() => { void exportExcel(); }} disabled={reports.length === 0}>Export to Excel</Button>}>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Field label="Fiscal Year">
          <Select value={fy} onChange={(e) => setFy(e.target.value)}>
            {years.length === 0 && <option value="">-</option>}
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </Field>
        <Field label="From Month">
          <Select value={fromMonth} onChange={(e) => setFromMonth(e.target.value)}>
            {MONTHS.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
          </Select>
        </Field>
        <Field label="To Month">
          <Select value={toMonth} onChange={(e) => setToMonth(e.target.value)}>
            {MONTHS.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
          </Select>
        </Field>
        <Button variant="primary" onClick={() => { void run(); }} disabled={loading}>{loading ? 'Loading…' : 'Run'}</Button>
      </div>
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={() => { void run(); }} />}
      {!error && warning && (
        <div role="alert" className="mb-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-[12px] text-amber-800">{warning}</div>
      )}
      {reports.length > 0 && (
        <>
          <p className="mb-2 text-[11px] text-sap-muted">As of {reports[reports.length - 1].data.ason || '-'}</p>
          <div className="scroll-glass -m-4 overflow-x-auto">
            <table className="glass-table w-full min-w-[1300px] border-separate border-spacing-0 text-[11.5px]">
              <thead>
                <tr>
                  <th className="whitespace-nowrap px-2 py-1.5 text-left">Month</th>
                  {COLS.map((c) => <th key={c.key} className="whitespace-nowrap px-2 py-1.5 text-left">{c.header}</th>)}
                </tr>
              </thead>
              <tbody>
                {reports.map(({ month, data }) => {
                  const label = monthLabel(month);
                  return (
                    <Fragment key={month}>
                      {data.rows.map((r, i) => (
                        <tr key={`${month}-${i}`} className={r.grp === 'POOL' ? 'bg-[#F6F7FD]' : ''}>
                          <td className="whitespace-nowrap border-b border-sap-line px-2 py-1.5 font-semibold">{label}</td>
                          {COLS.map((c) => <td key={c.key} className="whitespace-nowrap border-b border-sap-line px-2 py-1.5">{fmtCell(r, c.key)}</td>)}
                        </tr>
                      ))}
                      <tr className="font-bold">
                        <td className="whitespace-nowrap border-t-2 border-sap-ink px-2 py-1.5">{label}</td>
                        {COLS.map((c, i) => <td key={c.key} className="whitespace-nowrap border-t-2 border-sap-ink px-2 py-1.5">{i === 0 ? 'Total' : fmtCell(data.total, c.key)}</td>)}
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
