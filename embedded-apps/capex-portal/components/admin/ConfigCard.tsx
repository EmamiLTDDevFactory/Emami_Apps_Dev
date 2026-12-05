'use client';
import { useMemo, useState } from 'react';
import { Button, Card, Chip, DataTable, ErrorBox, Field, Input, Modal, useAction, type Column } from '@/components/ui';
import { saveConfigRow, validateConfig, type AdminConfig } from '@/lib/admin';

const blank = (): AdminConfig => ({ param: '', value: '', remark: '', masked: false });

/** Parameters (ZCAPEX_CONFIG): technical/business settings, mirrored live from SAP. PROXY_* never appears here - SAP never sends it. */
export default function ConfigCard({ rows, loading, error, onRetry, onSaved }: { rows: AdminConfig[]; loading: boolean; error: string; onRetry: () => void; onSaved: () => void }) {
  const [edit, setEdit] = useState<{ row: AdminConfig; isNew: boolean } | null>(null);
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState('');
  const [q, setQ] = useState('');
  const { busy, run } = useAction();
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => !t || [r.param, r.value, r.remark].some((v) => v.toLowerCase().includes(t)));
  }, [rows, q]);

  const open = (row: AdminConfig, isNew: boolean) => { setEdit({ row: { ...row }, isNew }); setValue(row.value); setProblem(''); };
  const save = async () => {
    if (!edit) return;
    const c = { ...edit.row, value };
    const msg = validateConfig(c, edit.isNew, rows);
    if (msg) { setProblem(msg); return; }
    const ok = await run(() => saveConfigRow(c, edit.isNew, value), `Parameter ${c.param.trim().toUpperCase()} saved.`);
    if (ok !== undefined) { setEdit(null); onSaved(); }
  };

  const cols: Column<AdminConfig>[] = [
    { key: 'param', header: 'Parameter', render: (r) => <span className="font-mono font-bold text-plum">{r.param}</span> },
    { key: 'value', header: 'Value', render: (r) => (r.masked ? <Chip tone="neutral">hidden</Chip> : <span className="block max-w-[16rem] truncate" title={r.value}>{r.value || '-'}</span>) },
    { key: 'remark', header: 'Remark', hideBelow: 'md', render: (r) => <span className="block max-w-[16rem] truncate" title={r.remark}>{r.remark || '-'}</span> },
  ];

  return (
    <Card title={<>Parameters <span className="font-normal text-sap-muted">({rows.length})</span></>}
      hint="Technical and business settings stored in SAP (ZCAPEX_CONFIG). Change with care: they apply at once."
      actions={<Button variant="primary" onClick={() => open(blank(), true)}>Add parameter</Button>}>
      <div className="mb-3 max-w-xs"><Input placeholder="Search parameter, value, remark" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search parameters" /></div>
      {error ? <ErrorBox message={error} onRetry={onRetry} /> : <DataTable columns={cols} rows={shown} rowKey={(r) => r.param} loading={loading && !rows.length} onRowClick={(r) => open(r, false)} empty="No parameters match." />}
      <Modal open={!!edit} title={edit?.isNew ? 'Add parameter' : `Edit ${edit?.row.param}`} onClose={() => setEdit(null)}
        footer={<><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" disabled={busy} onClick={save}>Save</Button></>}>
        {edit && (
          <div className="space-y-3">
            <Field label="Parameter" hint="Letters, numbers and underscore only, up to 30 characters">
              <Input value={edit.row.param} disabled={!edit.isNew} maxLength={30} onChange={(e) => setEdit((ed) => ed && { ...ed, row: { ...ed.row, param: e.target.value.toUpperCase() } })} />
            </Field>
            <Field label="Value" hint={edit.row.masked ? 'Leave empty to keep the current value' : undefined}>
              <Input value={value} maxLength={60} onChange={(e) => setValue(e.target.value)} />
            </Field>
            <Field label="Remark">
              <Input value={edit.row.remark} maxLength={60} onChange={(e) => setEdit((ed) => ed && { ...ed, row: { ...ed.row, remark: e.target.value } })} />
            </Field>
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">Changes apply to everyone immediately.</p>
            {problem && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-700">{problem}</p>}
          </div>
        )}
      </Modal>
    </Card>
  );
}
