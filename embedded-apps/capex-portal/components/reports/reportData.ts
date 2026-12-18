/**
 * ReportDataSet (EDSK9B0F51, 2026-12-17 handoff §4): a code-defined entity set, key `Kind`. The
 * payload is in the `Json` string property - always read with a $filter, per the handoff's own
 * examples. Plant authorisation is enforced server-side; a user without access to the unit gets an
 * error message (surfaced as is, not reinterpreted here).
 */
import { list, q } from '@/lib/api';
import type { ReportData } from '@/lib/entities';

export interface ApprovalRow { slno: number; role: string; username: string; fullname: string; approveddate: string; status: string }

export interface CjnReport {
  budgetid: string; refno: string; unit: string; department: string; budgeted: string; budgettype: string;
  classification: string; category: string; capexamountrupees: string; capexamountlakhs: string; amountinwords: string;
  ebitdaimpact: string; paybackcalc: string; briefdescription: string; justification: string; targetcompletion: string;
  status: string; approvals: ApprovalRow[];
}

export interface CpeReport {
  cpeid: string; unit: string; budgetrefno: string; budgetid: string; projectname: string; investmentcategory: string;
  classification: string; budgetedamount: string; budgetedlakhs: string; budgetedinwords: string; budgetutilized: string;
  balanceamount: string; balanceinwords: string; capital: string; capitalinwords: string; revenue: string; total: string;
  cpevalueonhold: string; technicalconsideration: string; payback: string; npv: string; irr: string; projectcompletion: string;
  status: string; approvals: ApprovalRow[];
}

export interface ScorecardRow {
  grp: string; unit: string; unitcode: string; freshsanction: number; midyear: number; totalplan: number; droppeddeferred: number;
  netplan: number; committedytd: number; committedmonth: number; capitalisedytd: number; capitalisedmonth: number; cwip: number;
  utilisationpct: number; cpecount: number; duecount: number; ontimecount: number; delayed1count: number; delayed2count: number;
  pendingcount: number; otifpct: number;
}
export interface ScorecardReport { fiscalyear: string; month: string; ason: string; rows: ScorecardRow[]; total: Partial<ScorecardRow> }

async function fetchReport<T>(kind: string, extraFilter: string): Promise<{ data: T | null; error: string }> {
  try {
    const r = await list<ReportData>('ReportDataSet', { $filter: `Kind eq ${q(kind)} and ${extraFilter}` });
    const row = r.rows[0];
    if (!row) return { data: null, error: `No ${kind} report data was returned for this selection.` };
    return { data: JSON.parse(row.Json) as T, error: '' };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : `Could not load the ${kind} report.` };
  }
}

export const fetchCjnReport = (budgetId: string) => fetchReport<CjnReport>('CJN', `Id eq ${q(budgetId)}`);
export const fetchCpeReport = (cpeId: string) => fetchReport<CpeReport>('CPE', `Id eq ${q(cpeId)}`);
export const fetchScorecard = (fiscalYear: string, month: string) =>
  fetchReport<ScorecardReport>('SCORECARD', `FiscalYear eq ${q(fiscalYear)} and Month eq ${q(month)}`);

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Print dates as DD-MMM-YYYY (handoff §4.4) from the report JSON's own "YYYY-MM-DD" strings - these
 * are plain date strings SAP already built for print, not the OData wire "/Date(ms)/" format, so
 * this is a simple reformat, not parseSapDate. '-' for anything not recognised rather than guessing. */
export function printDate(v: string | undefined | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
  if (!m) return '-';
  const mon = MON[Number(m[2]) - 1];
  return mon ? `${m[3]}-${mon}-${m[1]}` : '-';
}
