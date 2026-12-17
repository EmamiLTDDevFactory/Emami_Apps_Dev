'use client';
import { useRef, useState } from 'react';
import * as I from '../icons';
import { Banner, Button, Chip, Empty, Field, Modal, PageHeader, Select, Tabs, Toggle, useUi } from '../ui';
import { errText, importMaster, saveMaster, type MasterImport, type MasterImportResult } from '@/lib/api';
import { downloadMasterTemplate, parseMasterFile } from '@/lib/excel';
import type { Master } from '@/lib/types';
import { useData } from './data';

type Kind = keyof Master;
const KINDS: { id: Kind; label: string; one: string; help: string }[] = [
  { id: 'dept', label: '1 · Departments', one: 'department', help: 'Emami departments the contacts belong to.' },
  { id: 'spoc', label: '2 · Emami contacts', one: 'Emami contact', help: 'The Emami person responsible for a partner (SPOC). Copied on overdue reminders.' },
  { id: 'ptype', label: '3 · Types of partner', one: 'type of partner', help: 'e.g. Vendor, Retainer, Off-roll, Subsidiary.' },
  { id: 'org', label: '4 · Organisations', one: 'organisation', help: 'Partner companies with their official email domains. Learners can only use an email at one of these domains.' },
];

type Item = { id?: string; name: string; active: boolean; deptId?: string; email?: string; phone?: string; ptypeId?: string | null; domains?: string };

export default function MasterData({ arg }: { arg?: string }) {
  const d = useData();
  const { boot, maps } = d;
  const [kind, setKind] = useState<Kind>((KINDS.some((k) => k.id === arg) ? arg : 'org') as Kind);
  const [edit, setEdit] = useState<Item | null>(null);
  const [bulk, setBulk] = useState(false);
  const meta = KINDS.find((k) => k.id === kind)!;
  const items = boot.master[kind];
  const learnersBy = (id: string) => boot.learners.filter((l) => (kind === 'org' ? l.orgId === id : kind === 'spoc' ? l.spocId === id : false)).length;

  return (
    <>
      <PageHeader title="Master Data" sub="Lists behind the learner records, set up in this order."
        right={d.me.isSuper ? <div className="flex flex-wrap gap-2">
          <Button onClick={() => setBulk(true)}><I.FileSheet size={15} /> Bulk upload</Button>
          <Button variant="primary" onClick={() => setEdit({ name: '', active: true, domains: '' })}><I.Plus size={15} /> Add {meta.one}</Button>
        </div> : undefined} />
      {!d.me.isSuper && <div className="mb-4"><Banner>Only a Super Admin can change master data.</Banner></div>}
      <div className="mb-4"><Tabs value={kind} onChange={setKind} tabs={KINDS.map((k) => ({ id: k.id, label: k.label, count: boot.master[k.id].length }))} /></div>
      <div className="glass overflow-hidden rounded-2xl">
        <p className="border-b border-sap-line/70 px-4 py-2.5 text-[12.5px] text-sap-muted">{meta.help}</p>
        {!items.length ? <Empty icon={<I.Database size={24} />} title={`No ${meta.one} yet`} action={d.me.isSuper ? <Button variant="primary" onClick={() => setEdit({ name: '', active: true, domains: '' })}>Add {meta.one}</Button> : undefined} /> : (
          <div className="scroll-thin overflow-x-auto">
            <table className="tbl">
              <thead><tr>
                <th>Name</th>
                {kind === 'spoc' && <><th>Department</th><th>Email</th><th>Phone</th></>}
                {kind === 'org' && <><th>Type of partner</th><th>Email domains</th></>}
                {(kind === 'org' || kind === 'spoc') && <th>Learners</th>}
                <th>Status</th><th className="text-right" />
              </tr></thead>
              <tbody>
                {items.map((x) => (
                  <tr key={x.id} className={x.active ? '' : 'opacity-60'}>
                    <td className="font-bold">{x.name}</td>
                    {kind === 'spoc' && 'deptId' in x && <><td>{boot.master.dept.find((dp) => dp.id === x.deptId)?.name || '—'}</td><td>{x.email || '—'}</td><td className="tabular-nums">{x.phone || '—'}</td></>}
                    {kind === 'org' && 'domains' in x && <><td>{maps.ptypeOfOrg(x.id) || '—'}</td><td><div className="flex flex-wrap gap-1">{x.domains.map((dm) => <Chip key={dm} tone="indigo">@{dm}</Chip>)}</div></td></>}
                    {(kind === 'org' || kind === 'spoc') && <td className="tabular-nums">{learnersBy(x.id)}</td>}
                    <td><Chip tone={x.active ? 'green' : 'slate'}>{x.active ? 'Active' : 'Inactive'}</Chip></td>
                    <td className="text-right">{d.me.isSuper && <Button size="sm" variant="ghost" onClick={() => setEdit({ id: x.id, name: x.name, active: x.active, ...('deptId' in x ? { deptId: x.deptId, email: x.email, phone: x.phone } : {}), ...('domains' in x ? { ptypeId: x.ptypeId, domains: x.domains.join(', ') } : {}) })}><I.Pencil size={14} /></Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {bulk && <BulkModal onClose={() => setBulk(false)} />}
      {edit && <EditModal kind={kind} one={meta.one} item={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function EditModal({ kind, one, item, onClose }: { kind: Kind; one: string; item: Item; onClose: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const [f, setF] = useState<Item>(item);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setErr(''); setBusy(true);
    try {
      await saveMaster(kind, { ...f });
      toast(`${one[0].toUpperCase()}${one.slice(1)} saved`);
      await d.reload();
      onClose();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={`${item.id ? 'Edit' : 'Add'} ${one}`} onClose={onClose} width="max-w-lg"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" busy={busy} onClick={() => void save()}>Save</Button></>}>
      <div className="grid gap-4">
        <Field label="Name" required><input className="field" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        {kind === 'spoc' && (
          <>
            <Field label="Department" required><Select value={f.deptId || ''} onChange={(v) => setF({ ...f, deptId: v })} options={d.boot.master.dept.filter((x) => x.active).map((x) => ({ value: x.id, label: x.name }))} placeholder="Choose" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email"><input type="email" className="field" value={f.email || ''} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
              <Field label="Phone" hint="10 digits"><input className="field" value={f.phone || ''} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            </div>
          </>
        )}
        {kind === 'org' && (
          <>
            <Field label="Type of partner"><Select value={f.ptypeId || ''} onChange={(v) => setF({ ...f, ptypeId: v || null })} options={d.boot.master.ptype.filter((x) => x.active).map((x) => ({ value: x.id, label: x.name }))} placeholder="Not set" /></Field>
            <Field label="Official email domains" required hint="Comma separated, e.g. vendor.com, vendor.co.in. Personal domains (gmail, yahoo…) are not allowed.">
              <input className="field" value={f.domains || ''} onChange={(e) => setF({ ...f, domains: e.target.value })} placeholder="vendor.com" />
            </Field>
          </>
        )}
        <Toggle checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Active" hint="Inactive items stay on existing records but cannot be chosen for new ones" />
        {err && <Banner tone="error">{err}</Banner>}
      </div>
    </Modal>
  );
}

const KIND_LABEL: Record<Kind, string> = { dept: 'Department', ptype: 'Type of partner', spoc: 'Emami contact', org: 'Organisation' };

function BulkModal({ onClose }: { onClose: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const file = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<MasterImport | null>(null);
  const [check, setCheck] = useState<MasterImportResult[] | null>(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = async (f: File) => {
    setErr(''); setBusy(true); setName(f.name); setCheck(null);
    try {
      const parsed = await parseMasterFile(f);
      setRows(parsed);
      setCheck((await importMaster(parsed, true)).results);
    } catch (e) { setErr(errText(e)); setRows(null); } finally { setBusy(false); }
  };
  const run = async () => {
    if (!rows) return;
    setBusy(true);
    try {
      const r = await importMaster(rows, false);
      if (!r.saved) { setCheck(r.results); setErr('Some rows have errors, so nothing was saved.'); return; }
      toast(`Master data: ${r.added || 0} added, ${r.updated || 0} updated`);
      await d.reload();
      onClose();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  const n = (a: string) => check?.filter((r) => r.action === a).length || 0;
  const changes = n('add') + n('update');
  const errors = n('error');
  const shown = check?.filter((r) => r.action !== 'same') || [];
  return (
    <Modal title="Bulk upload master data" sub="Download the current lists, edit or add rows in Excel, upload. Everything is checked first; nothing is saved until you confirm." onClose={onClose} width="max-w-3xl"
      footer={<>
        <Button className="mr-auto" onClick={() => void downloadMasterTemplate(d.boot.master)}><I.FileSheet size={15} /> Download template</Button>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" busy={busy && !!check} disabled={!check || errors > 0 || changes === 0} onClick={() => void run()}>Save {changes} change{changes === 1 ? '' : 's'}</Button>
      </>}>
      <input ref={file} type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ''; }} />
      <button type="button" onClick={() => file.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void pick(f); }}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-plum/30 bg-plum-soft/40 px-6 py-8 text-center transition hover:border-plum hover:bg-plum-soft">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-plum shadow-sm"><I.FileSheet size={22} /></span>
        <span className="text-[14px] font-bold">{name || 'Choose or drop the filled template'}</span>
        <span className="text-[12px] text-sap-muted">Sheets: Departments · Types of Partner · Emami Contacts · Organisations</span>
      </button>
      {busy && !check && <p className="mt-4 text-center text-[13px] text-sap-muted">Reading and checking…</p>}
      {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
      {check && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap gap-2">
            <Chip tone="green">{n('add')} new</Chip><Chip tone="sky">{n('update')} update</Chip><Chip tone="slate">{n('same')} unchanged</Chip><Chip tone="red">{errors} with errors</Chip>
          </div>
          {errors > 0 && <div className="mb-3"><Banner tone="error">Fix the rows in red and upload the file again. Nothing is saved while any row has an error.</Banner></div>}
          {!shown.length ? <p className="text-[13px] text-sap-muted">No changes in this file.</p> : (
            <div className="scroll-thin max-h-80 overflow-auto rounded-xl ring-1 ring-sap-line">
              <table className="tbl">
                <thead><tr><th>List</th><th>Row</th><th>Name</th><th>Result</th></tr></thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={`${r.kind}-${r.row}`} className={r.error ? 'bg-rose-50/60' : ''}>
                      <td className="text-sap-muted">{KIND_LABEL[r.kind]}</td>
                      <td className="tabular-nums text-sap-muted">{r.row}</td>
                      <td className="font-semibold">{r.name || '—'}</td>
                      <td>{r.error ? <span className="text-[12px] font-semibold text-rose-700">{r.error}</span> : <Chip tone={r.action === 'add' ? 'green' : 'sky'}>{r.action === 'add' ? 'New' : 'Update'}</Chip>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
