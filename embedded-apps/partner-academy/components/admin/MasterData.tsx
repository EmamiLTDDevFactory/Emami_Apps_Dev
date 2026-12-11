'use client';
import { useState } from 'react';
import * as I from '../icons';
import { Banner, Button, Chip, Empty, Field, Modal, PageHeader, Select, Tabs, Toggle, useUi } from '../ui';
import { errText, saveMaster } from '@/lib/api';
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
  const meta = KINDS.find((k) => k.id === kind)!;
  const items = boot.master[kind];
  const learnersBy = (id: string) => boot.learners.filter((l) => (kind === 'org' ? l.orgId === id : kind === 'spoc' ? l.spocId === id : false)).length;

  return (
    <>
      <PageHeader title="Master Data" sub="Lists behind the learner records, set up in this order."
        right={d.me.isSuper ? <Button variant="primary" onClick={() => setEdit({ name: '', active: true, domains: '' })}><I.Plus size={15} /> Add {meta.one}</Button> : undefined} />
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
