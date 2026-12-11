'use client';
import { useEffect, useMemo, useState } from 'react';
import * as I from '../icons';
import { Avatar, Banner, Button, Card, Chip, Empty, Modal, PageHeader, SearchBox, Skeleton, Tabs, useLoad, useUi } from '../ui';
import { errText, revokeRole, roleCandidates, roles as loadRoles, setRole } from '@/lib/api';
import { ago, fmtDateTime } from '@/lib/format';
import type { AdminRole, RoleCandidate, RoleChange, RoleMember } from '@/lib/types';
import { useData } from './data';

/** What each role may do, shown on the role cards and in the picker. */
const ROLE_INFO: Record<AdminRole, { tone: 'violet' | 'indigo' | 'sky'; grad: string; icon: typeof I.Crown; blurb: string; can: string[] }> = {
  'Super Admin': {
    tone: 'violet', grad: 'from-violet-600 to-fuchsia-500', icon: I.Crown,
    blurb: 'Full control, including who administers the Academy.',
    can: ['Everything an Admin can do', 'Manage roles (this screen)', 'Master data: organisations, contacts, types', 'Load or remove demo data'],
  },
  Admin: {
    tone: 'indigo', grad: 'from-indigo-600 to-blue-500', icon: I.Shield,
    blurb: 'Runs the Academy day to day.',
    can: ['Add, approve and import learners', 'Build and upload courses', 'Assign courses, send reminders', 'Announcements and settings'],
  },
  View: {
    tone: 'sky', grad: 'from-sky-500 to-cyan-500', icon: I.Eye,
    blurb: 'Read-only: for managers and auditors.',
    can: ['See the dashboard and analytics', 'See learners, courses and progress', 'Download reports', 'Cannot change anything'],
  },
};
const ORDER: AdminRole[] = ['Super Admin', 'Admin', 'View'];

export default function Roles() {
  const d = useData();
  const { toast, confirm } = useUi();
  const data = useLoad(loadRoles, []);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'all' | AdminRole>('all');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<RoleMember | null>(null);
  const [busy, setBusy] = useState('');

  const members = data.data?.members || [];
  const count = (r: AdminRole) => members.filter((m) => m.role === r).length;
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return members
      .filter((m) => tab === 'all' || m.role === tab)
      .filter((m) => !t || `${m.name} ${m.email} ${m.department}`.toLowerCase().includes(t))
      .sort((a, b) => ORDER.indexOf(a.role || 'View') - ORDER.indexOf(b.role || 'View') || (a.name || a.email).localeCompare(b.name || b.email));
  }, [members, q, tab]);

  const change = async (m: { email: string; name: string }, role: AdminRole, from: AdminRole | null) => {
    if (role === from) return true;
    if (role === 'Super Admin' && !(await confirm({ title: `Make ${m.name || m.email} a Super Admin?`, body: 'They will be able to change everyone\'s role, including yours, and edit master data.', ok: 'Make Super Admin' }))) return false;
    setBusy(m.email);
    try {
      await setRole(m.email, role);
      toast(from ? `${m.name || m.email} is now ${role}` : `${m.name || m.email} added as ${role}`);
      data.reload();
      return true;
    } catch (e) { toast(errText(e), 'error'); return false; } finally { setBusy(''); }
  };
  const remove = async (m: RoleMember) => {
    if (!(await confirm({ title: `Remove ${m.name || m.email}'s access?`, body: 'They will no longer be able to open the Partner Academy admin console. Their Emami Apps account is not affected.', ok: 'Remove access', danger: true }))) return;
    setBusy(m.email);
    try { await revokeRole(m.email); toast('Access removed'); data.reload(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(''); }
  };

  return (
    <>
      <PageHeader title="Roles & Access" sub="Who can administer Emami Partner Academy, and what they can do. Changes apply at their next click."
        right={<Button variant="primary" onClick={() => setAdding(true)}><I.UserPlus size={15} /> Add admin</Button>} />

      {data.error ? <Banner tone="error">{data.error}</Banner> : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            {ORDER.map((r) => {
              const info = ROLE_INFO[r];
              const Ic = info.icon;
              return (
                <button key={r} type="button" onClick={() => setTab(tab === r ? 'all' : r)}
                  className={`glass card-hover relative overflow-hidden rounded-2xl p-4 text-left transition ${tab === r ? 'ring-2 ring-indigo-500' : ''}`}>
                  <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${info.grad} opacity-15 blur-xl`} />
                  <div className="flex items-start gap-3">
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${info.grad} text-white shadow-lg`}><Ic size={20} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-[15px] font-extrabold text-sap-ink">{r}</span>
                        <span className="font-display text-2xl font-extrabold tabular-nums text-sap-ink">{data.data ? count(r) : '–'}</span>
                      </span>
                      <span className="block text-[12px] text-sap-muted">{info.blurb}</span>
                    </span>
                  </div>
                  <ul className="mt-3 grid gap-1 text-[12px] text-sap-ink/80">
                    {info.can.map((c) => <li key={c} className="flex items-center gap-1.5"><I.Check size={12} className={c.startsWith('Cannot') ? 'text-slate-300' : 'text-emerald-600'} />{c}</li>)}
                  </ul>
                </button>
              );
            })}
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Tabs value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'Everyone', count: members.length }, ...ORDER.map((r) => ({ id: r, label: r, count: count(r) }))]} />
            <SearchBox value={q} onChange={setQ} placeholder="Search name, email or department" className="ml-auto w-full sm:w-72" />
          </div>

          <Card pad={false}>
            {data.loading && !data.data ? (
              <div className="grid gap-2 p-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
            ) : !shown.length ? (
              <Empty icon={<I.Shield size={24} />} title={q ? 'No one matches' : 'No one in this role'} sub="Add an Emami Apps user and pick their role."
                action={<Button variant="primary" onClick={() => setAdding(true)}>Add admin</Button>} />
            ) : (
              <div className="divide-y divide-sap-line/70">
                {shown.map((m) => {
                  const me = m.email === d.me.email;
                  const locked = m.platform || me;
                  const info = m.role ? ROLE_INFO[m.role] : null;
                  return (
                    <div key={m.email} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${m.active ? '' : 'opacity-60'}`}>
                      <Avatar name={m.name || m.email} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-bold text-sap-ink">
                          <span className="truncate">{m.name || m.email}</span>
                          {me && <Chip tone="slate">You</Chip>}
                          {m.platform && <Chip tone="violet" className="!text-[10.5px]"><I.Lock size={10} /> Emami Apps Super Admin</Chip>}
                          {!m.active && <Chip tone="red">Deactivated in Emami Apps</Chip>}
                        </p>
                        <p className="truncate text-[12px] text-sap-muted">{m.email}{m.department ? ` · ${m.department}` : ''}</p>
                      </div>
                      <div className="hidden w-40 text-[11.5px] text-sap-muted md:block">
                        <span className="block font-semibold text-sap-ink/70">Last sign-in</span>{m.lastLogin ? ago(m.lastLogin) : 'Never'}
                      </div>
                      <div className="hidden w-48 text-[11.5px] text-sap-muted lg:block" title={m.changedAt ? fmtDateTime(m.changedAt) : ''}>
                        <span className="block font-semibold text-sap-ink/70">Role last changed</span>
                        {m.changedAt ? `${ago(m.changedAt)}${m.changedBy ? ` by ${m.changedBy.split('@')[0]}` : ''}` : '—'}
                      </div>
                      {info && <Chip tone={info.tone} className="w-28 justify-center"><info.icon size={11} /> {m.role}</Chip>}
                      <div className="flex w-[84px] justify-end gap-1">
                        {locked ? (
                          <span className="p-2 text-slate-300" title={m.platform ? 'Change this in Emami Apps Admin Center' : 'You cannot change your own role'}><I.Lock size={15} /></span>
                        ) : (
                          <>
                            <Button size="sm" variant="ghost" busy={busy === m.email} onClick={() => setEditing(m)} aria-label={`Change role of ${m.email}`} title="Change role"><I.Pencil size={14} /></Button>
                            <Button size="sm" variant="ghost" disabled={busy === m.email} onClick={() => remove(m)} aria-label={`Remove access of ${m.email}`} title="Remove access" className="text-rose-600"><I.Trash size={14} /></Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <History h={data.data?.history || []} members={members} />
        </>
      )}

      {adding && <AddAdmin onClose={() => setAdding(false)} onPick={async (u, r) => { if (await change(u, r, null)) setAdding(false); }} />}
      {editing && (
        <RolePicker title={`Change role: ${editing.name || editing.email}`} sub={editing.email} value={editing.role || 'View'}
          onClose={() => setEditing(null)} busy={busy === editing.email}
          onSave={async (r) => { if (await change(editing, r, editing.grantedRole)) setEditing(null); }} />
      )}
    </>
  );

}

function History({ h, members }: { h: RoleChange[]; members: RoleMember[] }) {
  const [all, setAll] = useState(false);
  if (!h.length) return null;
  const list = all ? h : h.slice(0, 8);
  const nameOf = (email: string) => members.find((m) => m.email === email)?.name || email;
  return (
    <Card className="mt-5" title={<span className="flex items-center gap-2"><I.History size={16} /> Role history</span>} sub="Every grant, change and removal: the same entries appear in Emami Apps access history.">
      <ol className="relative ml-2 border-l border-sap-line">
        {list.map((c, i) => {
          const kind = !c.from ? 'grant' : !c.to ? 'revoke' : 'change';
          return (
            <li key={i} className="relative pb-3 pl-5 last:pb-0">
              <span className={`absolute -left-[7px] top-1 h-3 w-3 rounded-full ring-4 ring-white ${kind === 'grant' ? 'bg-emerald-500' : kind === 'revoke' ? 'bg-rose-500' : 'bg-indigo-500'}`} />
              <p className="text-[13px] text-sap-ink">
                <b>{nameOf(c.email)}</b>{' '}
                {kind === 'grant' ? <>was given <b>{c.to}</b></> : kind === 'revoke' ? <>lost <b>{c.from}</b> access</> : <>changed from <b>{c.from}</b> to <b>{c.to}</b></>}
              </p>
              <p className="text-[11.5px] text-sap-muted">{fmtDateTime(c.at)}{c.by ? ` · by ${c.by}` : ''}</p>
            </li>
          );
        })}
      </ol>
      {h.length > 8 && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${h.length}`}</Button>}
    </Card>
  );
}

function RoleCards({ value, onChange }: { value: AdminRole; onChange: (r: AdminRole) => void }) {
  return (
    <div className="grid gap-2" role="radiogroup" aria-label="Role">
      {ORDER.map((r) => {
        const info = ROLE_INFO[r];
        const on = value === r;
        return (
          <button key={r} type="button" role="radio" aria-checked={on} onClick={() => onChange(r)}
            className={`flex items-start gap-3 rounded-xl p-3 text-left ring-1 transition ${on ? 'bg-plum-soft ring-2 ring-indigo-500' : 'bg-white ring-sap-line hover:ring-indigo-300'}`}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${info.grad} text-white`}><info.icon size={17} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-extrabold text-sap-ink">{r}</span>
              <span className="block text-[12px] text-sap-muted">{info.can.join(' · ')}</span>
            </span>
            <span className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2 ${on ? 'bg-indigo-600 text-white ring-indigo-600' : 'ring-slate-300'}`}>{on && <I.Check size={12} />}</span>
          </button>
        );
      })}
    </div>
  );
}

function RolePicker({ title, sub, value, onClose, onSave, busy }: { title: string; sub: string; value: AdminRole; onClose: () => void; onSave: (r: AdminRole) => void; busy: boolean }) {
  const [r, setR] = useState<AdminRole>(value);
  return (
    <Modal title={title} sub={sub} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" busy={busy} disabled={r === value} onClick={() => onSave(r)}>Save role</Button></>}>
      <RoleCards value={r} onChange={setR} />
    </Modal>
  );
}

function AddAdmin({ onClose, onPick }: { onClose: () => void; onPick: (u: RoleCandidate, r: AdminRole) => Promise<void> }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<RoleCandidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [pick, setPick] = useState<RoleCandidate | null>(null);
  const [role, setR] = useState<AdminRole>('Admin');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) { setList([]); setErr(''); return; }
    let live = true;
    setLoading(true);
    const h = setTimeout(() => {
      roleCandidates(t).then((r) => { if (live) { setList(r.users); setErr(''); } }).catch((e) => { if (live) setErr(errText(e)); }).finally(() => { if (live) setLoading(false); });
    }, 250);
    return () => { live = false; clearTimeout(h); };
  }, [q]);

  return (
    <Modal title="Add an admin" sub="Pick an Emami Apps user and the role they should have in Partner Academy." onClose={onClose} width="max-w-2xl"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" busy={busy} disabled={!pick} onClick={async () => { if (!pick) return; setBusy(true); await onPick(pick, role); setBusy(false); }}><I.UserPlus size={15} /> Give {role} access</Button></>}>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-sap-muted">1 · Person</p>
          {pick ? (
            <div className="flex items-center gap-3 rounded-xl bg-plum-soft p-3 ring-1 ring-indigo-200">
              <Avatar name={pick.name || pick.email} size={36} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold">{pick.name || pick.email}</span><span className="block truncate text-[11.5px] text-sap-muted">{pick.email}</span></span>
              <Button size="sm" variant="ghost" onClick={() => setPick(null)} aria-label="Choose someone else"><I.X size={14} /></Button>
            </div>
          ) : (
            <>
              <SearchBox value={q} onChange={setQ} placeholder="Type a name or email" className="w-full" />
              <div className="scroll-thin mt-2 max-h-72 overflow-y-auto rounded-xl ring-1 ring-sap-line">
                {err ? <p className="p-3 text-[12.5px] text-rose-600">{err}</p>
                  : q.trim().length < 2 ? <p className="p-3 text-[12.5px] text-sap-muted">Search the people who already have an Emami Apps account.</p>
                  : loading ? <div className="grid gap-1 p-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
                  : !list.length ? <p className="p-3 text-[12.5px] text-sap-muted">No match, or they already have a role. Someone new must first be added in Emami Apps Admin Center.</p>
                  : list.map((u) => (
                    <button key={u.email} type="button" onClick={() => setPick(u)} className="flex w-full items-center gap-2.5 border-b border-sap-line/60 px-3 py-2 text-left last:border-0 hover:bg-plum-soft">
                      <Avatar name={u.name || u.email} size={30} />
                      <span className="min-w-0"><span className="block truncate text-[13px] font-bold">{u.name || u.email}</span><span className="block truncate text-[11.5px] text-sap-muted">{u.email}{u.department ? ` · ${u.department}` : ''}</span></span>
                    </button>
                  ))}
              </div>
            </>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-sap-muted">2 · Role</p>
          <RoleCards value={role} onChange={setR} />
        </div>
      </div>
    </Modal>
  );
}

