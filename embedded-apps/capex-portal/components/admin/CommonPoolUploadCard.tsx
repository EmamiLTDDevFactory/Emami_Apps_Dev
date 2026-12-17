'use client';
import { useRef, useState } from 'react';
import { Button, Card, Chip, ErrorBox, useAction, useToast } from '@/components/ui';
import { act } from '@/components/approvals/actions';
import { buildTemplateSheet, buildUploadJson, parseCommonPoolSheet, type CommonPoolRow } from './commonPoolLogic';

const TEMPLATE_INVALID = "This file doesn't look like the Common Pool template - please download a fresh copy and fill that in instead.";
const TEMPLATE_EMPTY = 'The uploaded file has no data rows - fill in at least one row below the header.';

/**
 * UploadCommonPool (EDSK9B0F51, 2026-12-17 handoff §3.1): admin-only bulk create/re-value of
 * COMMONPOOL budgets. Rows are independent - the result message lists what succeeded or failed per
 * row, shown as is rather than re-interpreted here.
 */
export default function CommonPoolUploadCard() {
  const toast = useToast();
  const { busy, run } = useAction();
  const [rows, setRows] = useState<CommonPoolRow[]>([]);
  const [parseErr, setParseErr] = useState('');
  const [result, setResult] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet(buildTemplateSheet());
    XLSX.utils.book_append_sheet(wb, sheet, 'Common Pool');
    XLSX.writeFile(wb, 'Common_Pool_Upload_Template.xlsx');
  };

  const onFile = async (file: File) => {
    setParseErr(''); setResult(''); setRows([]);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', blankrows: false });
      const parsed = parseCommonPoolSheet(aoa);
      if (parsed.kind === 'error') { setParseErr(parsed.reason === 'invalid' ? TEMPLATE_INVALID : TEMPLATE_EMPTY); return; }
      setRows(parsed.rows);
    } catch {
      setParseErr('Could not read this file. Make sure it is the .xlsx template, unedited apart from the data rows.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirm = async () => {
    const msg = await run(async () => {
      const r = await act('UploadCommonPool', { Json: buildUploadJson(rows) });
      return String(r.Message || 'Upload processed.');
    });
    if (msg === undefined) return;
    setResult(msg);
    setRows([]);
    toast('Common Pool upload processed - see the result below.', 'success');
  };

  return (
    <Card title="Common Pool Upload" hint="Bulk create or re-value COMMONPOOL budgets from an Excel file. Leave Budget ID blank to create a new one; set it to re-value an existing pool.">
      <div className="mb-3 flex flex-wrap gap-2">
        <Button onClick={() => { void downloadTemplate(); }}>Download Template</Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>Upload Filled Template</Button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); }} />
      </div>
      {parseErr && <div className="mb-3"><ErrorBox message={parseErr} /></div>}
      {rows.length > 0 && (
        <>
          <div className="scroll-glass -mx-1 mb-3 overflow-x-auto">
            <table className="glass-table w-full min-w-[640px] border-separate border-spacing-0 text-[12px]">
              <thead><tr>
                <th className="px-3 py-2 text-left">Budget ID</th><th className="px-3 py-2 text-left">Plant</th><th className="px-3 py-2 text-left">Fiscal Year</th>
                <th className="px-3 py-2 text-left">Category</th><th className="px-3 py-2 text-left">Title</th><th className="px-3 py-2 text-right">Amount</th>
              </tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="border-b border-sap-line px-3 py-2">{r.budgetId || <Chip tone="info">New pool</Chip>}</td>
                    <td className="border-b border-sap-line px-3 py-2">{r.werks || '-'}</td>
                    <td className="border-b border-sap-line px-3 py-2">{r.fiscalYear || '-'}</td>
                    <td className="border-b border-sap-line px-3 py-2">{r.category || '-'}</td>
                    <td className="border-b border-sap-line px-3 py-2">{r.title}</td>
                    <td className="border-b border-sap-line px-3 py-2 text-right">{r.amount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button variant="primary" disabled={busy} onClick={() => { void confirm(); }}>Confirm upload ({rows.length} row{rows.length === 1 ? '' : 's'})</Button>
        </>
      )}
      {result && <p className="mt-3 whitespace-pre-line rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-[12px] text-blue-800">{result}</p>}
    </Card>
  );
}
