'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { get, odataKey } from '@/lib/api';
import type { CPE } from '@/lib/entities';
import { Button, Card, ErrorBox, PageHeader, Spinner } from '@/components/ui';
import { fetchCpeReport, printDate, type CpeReport } from './reportData';

export default function CpePrint() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}

/**
 * CPE sanction form (EDSK9B0F51, 2026-12-17 handoff §4.2), template CPEReportPrint.pdf. Project
 * start-up date and EPCG are not held anywhere in SAP - shown as "N/A" rather than left out, since
 * the printed form has a fixed field for them the business expects to see (unlike CJN's two fields,
 * which the doc says to hide entirely).
 */
function Inner() {
  const id = useSearchParams().get('id') ?? '';
  const [data, setData] = useState<CpeReport | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  // BudgetTitle/Capextype aren't in ReportDataSet's CPE JSON (checked - no such keys come back) but
  // are already real fields on CPESet itself (CPE.BudgetTitle: the linked budget's own description;
  // CPE.Capextype: inherited/editable per entities.ts), so this reads the live CPE record
  // client-side instead of needing a backend report-JSON change.
  const [cpe, setCpe] = useState<CPE | null>(null);

  useEffect(() => {
    if (!id) { setError('No CPE was selected.'); setLoading(false); return; }
    let live = true;
    setLoading(true);
    fetchCpeReport(id).then((r) => { if (live) { setData(r.data); setError(r.error); setLoading(false); } });
    get<CPE>('CPESet' + odataKey(id)).then((r) => { if (live) setCpe(r); });
    return () => { live = false; };
  }, [id]);

  const back = { href: `/cpe/detail/?id=${encodeURIComponent(id)}`, label: 'CPE Detail' };
  if (loading) return <><PageHeader title="CPE Sanction Form" back={back} /><Spinner /></>;
  if (error || !data) return <><PageHeader title="CPE Sanction Form" back={back} /><ErrorBox message={error || 'Report data not found.'} /></>;

  const kv = (label: string, value: string) => (
    <div className="flex gap-2 border-b border-sap-line/60 py-1.5 text-[12.5px]"><span className="w-48 shrink-0 font-bold text-sap-muted">{label}</span><span className="min-w-0 font-semibold">{value || '-'}</span></div>
  );

  return (
    <>
      <PageHeader title="CPE Sanction Form" back={back} actions={<Button className="no-print" onClick={() => window.print()}>Print</Button>} />
      <Card>
        <h1 className="mb-1 text-center text-[16px] font-extrabold uppercase tracking-wide">Capex Sanction Form</h1>
        <p className="mb-4 text-center text-[12px] text-sap-muted">{data.cpeid}</p>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {kv('CPE ID', data.cpeid)}
          {kv('Unit', data.unit)}
          {kv('Budget Ref No', data.budgetrefno)}
          {kv('Budget ID', data.budgetid)}
          {kv('Budget Description', cpe?.BudgetTitle || '')}
          {kv('Capex Type', cpe?.Capextype || '')}
          {kv('Project Name', data.projectname)}
          {kv('Investment Category', data.investmentcategory)}
          {kv('Classification', data.classification)}
          {kv('Status', data.status)}
        </div>
        <h3 className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Budget Position</h3>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {kv('Budgeted Amount (₹)', data.budgetedamount)}
          {kv('Budgeted (₹ Lakh)', data.budgetedlakhs)}
          {kv('Budget Utilised', data.budgetutilized)}
          {kv('Balance Amount', data.balanceamount)}
          {kv('CPE Value on Hold', data.cpevalueonhold)}
        </div>
        <p className="mb-4 text-[12.5px]"><span className="font-bold text-sap-muted">Budgeted Amount in Words: </span>{data.budgetedinwords || '-'}</p>
        <p className="mb-4 text-[12.5px]"><span className="font-bold text-sap-muted">Balance Amount in Words: </span>{data.balanceinwords || '-'}</p>
        <h3 className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Proposed Expenditure</h3>
        <table className="mb-4 w-full border-separate border-spacing-0 text-[12.5px]">
          <tbody>
            <tr><td className="border border-sap-line px-2 py-1 font-bold text-sap-muted">Capital</td><td className="border border-sap-line px-2 py-1">{data.capital}</td></tr>
            <tr><td className="border border-sap-line px-2 py-1 font-bold text-sap-muted">Revenue</td><td className="border border-sap-line px-2 py-1">{data.revenue}</td></tr>
            <tr><td className="border border-sap-line px-2 py-1 font-bold text-sap-muted">Total</td><td className="border border-sap-line px-2 py-1 font-bold">{data.total}</td></tr>
          </tbody>
        </table>
        <p className="mb-4 text-[12.5px]"><span className="font-bold text-sap-muted">Capital Amount in Words: </span>{data.capitalinwords || '-'}</p>
        <div className="mb-4">
          <h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Technical Consideration</h3>
          <p className="whitespace-pre-line text-[12.5px]">{data.technicalconsideration || '-'}</p>
        </div>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {kv('Payback', data.payback)}
          {kv('NPV', data.npv)}
          {kv('IRR', data.irr)}
          {kv('Project Start-up Date', 'N/A')}
          {kv('EPCG', 'N/A')}
          {kv('Date of Project Completion', printDate(data.projectcompletion))}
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
