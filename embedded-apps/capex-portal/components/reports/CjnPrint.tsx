'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { get, odataKey } from '@/lib/api';
import { inLakhs } from '@/lib/format';
import type { Budget } from '@/lib/entities';
import { Button, Card, ErrorBox, PageHeader, Spinner } from '@/components/ui';
import { fetchCjnReport, printDate, type CjnReport } from './reportData';

export default function CjnPrint() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}

/**
 * CJN print (EDSK9B0F51, 2026-12-17 handoff §4.1), template CJN-report.pdf: title, header fields in
 * two columns, amount (lakh + words), EBITDA impact p.a., payback, brief description, justification,
 * target date of completion, approvals table. "Target Date of Order Placement" and "Other Remarks"
 * are not held anywhere in SAP, so they're left out entirely rather than shown blank and confusing.
 *
 * Budget Position (Approved/Committed/Spent/Available) is the one thing the old plain-page "Print"
 * on Budget Detail had that this didn't - that button is now gone (single print entry point per
 * screen), so this reads the live Budget record itself for those four figures, same pattern
 * CpePrint already uses for BudgetTitle/Capextype (not in ReportDataSet's own JSON either).
 */
function Inner() {
  const id = useSearchParams().get('id') ?? '';
  const [data, setData] = useState<CjnReport | null>(null);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) { setError('No budget was selected.'); setLoading(false); return; }
    let live = true;
    setLoading(true);
    fetchCjnReport(id).then((r) => { if (live) { setData(r.data); setError(r.error); setLoading(false); } });
    get<Budget>('BudgetSet' + odataKey(id)).then((r) => { if (live) setBudget(r); }).catch(() => undefined);
    return () => { live = false; };
  }, [id]);

  const back = { href: `/budget/detail/?id=${encodeURIComponent(id)}`, label: 'Budget Detail' };
  if (loading) return <><PageHeader title="Capex Justification Note" back={back} /><Spinner /></>;
  if (error || !data) return <><PageHeader title="Capex Justification Note" back={back} /><ErrorBox message={error || 'Report data not found.'} /></>;

  const kv = (label: string, value: string) => (
    <div className="flex gap-2 border-b border-sap-line/60 py-1.5 text-[12.5px]"><span className="w-44 shrink-0 font-bold text-sap-muted">{label}</span><span className="min-w-0 font-semibold">{value || '-'}</span></div>
  );

  return (
    <>
      <PageHeader title="Capex Justification Note" back={back} actions={<Button className="no-print" onClick={() => window.print()}>Print</Button>} />
      <Card>
        <h1 className="mb-1 text-center text-[16px] font-extrabold uppercase tracking-wide">Capex Justification Note</h1>
        <p className="mb-4 text-center text-[12px] text-sap-muted">{data.refno}</p>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {kv('Budget ID', data.budgetid)}
          {kv('Unit', data.unit)}
          {kv('Department', data.department)}
          {kv('Budgeted', data.budgeted)}
          {kv('Budget Type', data.budgettype)}
          {kv('Classification', data.classification)}
          {kv('Category', data.category)}
          {kv('Status', data.status)}
        </div>
        <div className="my-4 grid gap-x-6 sm:grid-cols-2">
          {kv('Capex Amount (₹)', data.capexamountrupees)}
          {kv('Capex Amount (₹ Lakh)', data.capexamountlakhs)}
        </div>
        <p className="mb-4 text-[12.5px]"><span className="font-bold text-sap-muted">Amount in Words: </span>{data.amountinwords || '-'}</p>
        {budget && (
          <>
            <h3 className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Budget Position</h3>
            <div className="mb-4 grid gap-x-6 sm:grid-cols-2">
              {kv('Approved', inLakhs(budget.AmtApproved))}
              {kv('Committed', inLakhs(budget.AmtCommitted))}
              {kv('Spent', inLakhs(budget.AmtSpent))}
              {kv('Available', inLakhs(budget.AmtAvailable))}
            </div>
          </>
        )}
        <div className="mb-4 grid gap-x-6 sm:grid-cols-2">
          {kv('EBITDA Impact (p.a.)', data.ebitdaimpact)}
          {kv('Payback', data.paybackcalc)}
          {kv('Target Date of Completion', printDate(data.targetcompletion))}
        </div>
        <div className="mb-4">
          <h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Brief Description</h3>
          <p className="whitespace-pre-line text-[12.5px]">{data.briefdescription || '-'}</p>
        </div>
        <div className="mb-4">
          <h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Justification</h3>
          <p className="whitespace-pre-line text-[12.5px]">{data.justification || '-'}</p>
        </div>
        <h3 className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Approval Status</h3>
        <table className="w-full border-separate border-spacing-0 text-[12px]">
          <thead><tr><th className="border border-sap-line px-2 py-1 text-left">Sl No</th><th className="border border-sap-line px-2 py-1 text-left">Name</th><th className="border border-sap-line px-2 py-1 text-left">Date</th><th className="border border-sap-line px-2 py-1 text-left">Status</th></tr></thead>
          <tbody>
            {data.approvals.length === 0 && <tr><td colSpan={4} className="border border-sap-line px-2 py-3 text-center text-sap-muted">No approval records.</td></tr>}
            {data.approvals.map((a) => (
              <tr key={a.slno}>
                <td className="border border-sap-line px-2 py-1">{a.slno}</td>
                <td className="border border-sap-line px-2 py-1">{a.fullname || a.username}<span className="text-sap-muted"> ({a.role})</span></td>
                <td className="border border-sap-line px-2 py-1">{printDate(a.approveddate)}</td>
                <td className="border border-sap-line px-2 py-1">{a.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div className="no-print mt-4"><Link href={back.href} className="btn btn-secondary">Back</Link></div>
    </>
  );
}
