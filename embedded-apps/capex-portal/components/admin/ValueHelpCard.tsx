'use client';
import { useMemo, useState } from 'react';
import { Button, Card, Chip, DataTable, ErrorBox, Field, Input, Modal, Select, useAction, type Column } from '@/components/ui';
import { saveVh, validateVh, VH_DOMAINS, type AdminVh } from '@/lib/admin';

const blank = (domain: string): AdminVh => ({ zdomain: domain, keyval: '', textval: '', sortorder: 0, active: true });
const domainLabel = (code: string) => VH_DOMAINS.find((d) => d.code === code)?.label;

/** Value Help (ZCAPEX_VH): dropdown lists used across the portal (CAPEX type, category ...). PLANT is reserved - plants come live from SAP (T001W). */
export default function ValueHelpCard({ rows, loading, error, onRetry, onSaved }: { rows: AdminVh[]; loading: boolean; error: string; onRetry: () => void; onSaved: () => void }) {
  const [edit, setEdit] = useState<{ row: AdminVh; isNew: boolean } | null>(null);
  const [problem, setProblem] = useState('');
  const [q, setQ] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const { busy, run } = useAction();
  // Known domains (SM30 fixed-value list) always show, even with zero rows yet (e.g. CLSFTN just added) - plus any
  // domain found in the data in case SAP's list grows before this constant is updated.
  const domains = useMemo(() => Array.from(new Set([...VH_DOMAINS.map((d) => d.code), ...rows.map((r) => r.zdomain)])).filter((d) => d !== 'PLANT').sort(), [rows]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => (!domainFilter || r.zdomain === domainFilter) && (!t || [r.zdomain, r.keyval, r.textval].some((v) => v.toLowerCase().includes(t))));
  }, [rows, q, domainFilter]);

  const open = (row: AdminVh, isNew: boolean) => { setEdit({ row: { ...row }, isNew }); setProblem(''); };
  const patch = (p: Partial<AdminVh>) => setEdit((e) => (e ? { ...e, row: { ...e.row, ...p } } : e));
  const save = async () => {
    if (!edit) return;
    const v = edit.row;
    const msg = validateVh(v, edit.isNew, rows);
    if (msg) { setProblem(msg); return; }
    const ok = await run(() => saveVh(v, edit.isNew), `Value ${v.zdomain.trim().toUpperCase()}/${v.keyval.trim().toUpperCase()} saved.`);
    if (ok !== undefined) { setEdit(null); onSaved(); }
  };

  const cols: Column<AdminVh>[] = [
    { key: 'domain', header: 'Domain', render: (r) => <span className="font-mono font-bold text-plum">{r.zdomain}</span> },
    { key: 'key', header: 'Key', render: (r) => r.keyval },
    { key: 'text', header: 'Text', render: (r) => r.textval },
    { key: 'sort', header: 'Order', align: 'right', hideBelow: 'md', render: (r) => r.sortorder },
    { key: 'status', header: 'Status', align: 'right', render: (r) => <Chip tone={r.active ? 'success' : 'neutral'}>{r.active ? 'Active' : 'Inactive'}</Chip> },
  ];

  return (
    <Card title={<>Value Help <span className="font-normal text-sap-muted">({rows.length})</span></>}
      hint="Dropdown lists used across the portal (CAPEX type, category, department ...)."
      actions={<Button variant="primary" onClick={() => open(blank(domainFilter), true)}>Add value</Button>}>
      <div className="mb-3 flex flex-wrap gap-2">
        <Select className="max-w-[12rem]" aria-label="Filter by domain" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)}>
          <option value="">All domains</option>
          {domains.map((d) => <option key={d} value={d}>{domainLabel(d) ? `${d} (${domainLabel(d)})` : d}</option>)}
        </Select>
        <Input className="max-w-xs" placeholder="Search domain, key, text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search value help" />
      </div>
      {error ? <ErrorBox message={error} onRetry={onRetry} /> : <DataTable columns={cols} rows={shown} rowKey={(r) => `${r.zdomain}|${r.keyval}`} loading={loading && !rows.length} onRowClick={(r) => open(r, false)} empty="No value help entries yet. Add the first one." />}
      <Modal open={!!edit} wide title={edit?.isNew ? 'Add value help entry' : `Edit ${edit?.row.zdomain}/${edit?.row.keyval}`} onClose={() => setEdit(null)}
        footer={<><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" disabled={busy} onClick={save}>Save</Button></>}>
        {edit && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Domain" hint="PLANT is not maintained here.">
              <Input list="capex-vh-domains" value={edit.row.zdomain} disabled={!edit.isNew} maxLength={10} onChange={(e) => patch({ zdomain: e.target.value.toUpperCase() })} />
              <datalist id="capex-vh-domains">{domains.map((d) => <option key={d} value={d}>{domainLabel(d)}</option>)}</datalist>
            </Field>
            <Field label="Key"><Input value={edit.row.keyval} disabled={!edit.isNew} maxLength={20} onChange={(e) => patch({ keyval: e.target.value.toUpperCase() })} /></Field>
            <Field label="Text" className="sm:col-span-2"><Input value={edit.row.textval} maxLength={60} onChange={(e) => patch({ textval: e.target.value })} /></Field>
            <Field label="Sort order"><Input type="number" inputMode="numeric" min={0} max={999} value={edit.row.sortorder} onChange={(e) => patch({ sortorder: Number(e.target.value) || 0 })} /></Field>
            <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={edit.row.active} onChange={(e) => patch({ active: e.target.checked })} /> Active</label>
            {problem && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-700 sm:col-span-2">{problem}</p>}
          </div>
        )}
      </Modal>
    </Card>
  );
}
