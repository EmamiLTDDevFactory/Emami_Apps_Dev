'use client';
import { useState } from 'react';
import { Named, named, useNames } from '../../lib/names';
import { Activity, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { time } from '@/lib/format';
import type { Member } from '@/lib/types';
import { Badge, Button, Card, ErrorBox, Field, ListSkeleton, Sheet, Tabs, ValuePicker, cx, inputCls, textareaCls, useAction, useLoad } from '../ui';

const ROLE_TEXT: Record<string, { label: string; text: string }> = {
  viewer: { label: 'View', text: 'Sees everything in their scope' },
  operator: { label: 'Order desk', text: 'Uploads POs, creates orders and deliveries, runs backorder processing (BOP), ASNs' },
  approver: { label: 'Approver (HOD)', text: 'Approves BOP runs, sets batch selection rules' },
  finance: { label: 'Finance', text: 'Invoices, matches payments, decides claims' },
  admin: { label: 'Admin', text: 'Everything, plus people and settings' },
};

export default function AdminScreen() {
  const [tab, setTab] = useState<'people' | 'audit' | 'health'>('people');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold tracking-tight">People & settings</h1>
      <Tabs tabs={[{ key: 'people', label: 'People & roles' }, { key: 'audit', label: 'Audit trail' }, { key: 'health', label: 'System' }]} value={tab} onChange={setTab} />
      {tab === 'people' && <People />}
      {tab === 'audit' && <Audit />}
      {tab === 'health' && <Health />}
    </div>
  );
}

function People() {
  const plants = useNames('plant');
  const orgs = useNames('salesOrg');
  const { data, error, loading, reload } = useLoad(() => api.members(), []);
  const [edit, setEdit] = useState<Member | null>(null);
  return (
    <div className="space-y-3">
      <Card className="bg-accent/5 text-sm">People first get the app in Emami Apps Admin Center. Here you give them a role and, if needed, limit them to some sales organisations or plants.</Card>
      <Button kind="primary" icon={<UserPlus size={16} />} onClick={() => setEdit({ email: '', roles: ['operator'], scope: { salesOrgs: [], plants: [] } })}>Add a person</Button>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {(data?.members || []).map((m) => (
        <Card key={m.email} onClick={() => setEdit(m)}>
          <p className="font-semibold">{m.email}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {m.roles.map((r) => <Badge key={r} tone="info">{ROLE_TEXT[r]?.label || r}</Badge>)}
            <Badge>{m.scope.salesOrgs?.length || m.scope.plants?.length ? [...(m.scope.salesOrgs || []).map((c) => named(orgs[c], c)), ...(m.scope.plants || []).map((c) => named(plants[c], c))].join(', ') : 'All sales orgs & plants'}</Badge>
          </div>
        </Card>
      ))}
      {edit && <MemberEdit m={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); void reload(); }} />}
    </div>
  );
}

function MemberEdit({ m, onClose, onSaved }: { m: Member; onClose: () => void; onSaved: () => void }) {
  const [x, setX] = useState({ email: m.email, roles: m.roles, salesOrgs: m.scope.salesOrgs || [], plants: m.scope.plants || [] });
  const { busy, run } = useAction();
  return (
    <Sheet open onClose={onClose} title={m.email || 'Add a person'}
      footer={<Button kind="primary" className="w-full" busy={busy === 's'} onClick={() => void run('s', () => api.setMember({ email: x.email, roles: x.roles, scope: { salesOrgs: x.salesOrgs, plants: x.plants } }), 'Saved').then((r) => r !== undefined && onSaved())}>Save</Button>}>
      <div className="space-y-4">
        {!m.email && <Field label="Email"><input className={inputCls} type="email" value={x.email} onChange={(e) => setX({ ...x, email: e.target.value.trim() })} placeholder="name@emamigroup.com" /></Field>}
        <div>
          <p className="mb-2 text-sm font-bold">What can they do?</p>
          {Object.entries(ROLE_TEXT).filter(([k]) => k !== 'viewer').map(([k, d]) => (
            <label key={k} className={cx('mb-2 flex cursor-pointer items-start gap-3 rounded-xl border p-3', x.roles.includes(k) ? 'border-accent bg-accent/5' : 'border-line bg-panel')}>
              <input type="checkbox" className="mt-1 h-5 w-5" checked={x.roles.includes(k)} onChange={() => setX({ ...x, roles: x.roles.includes(k) ? x.roles.filter((r) => r !== k) : [...x.roles, k] })} />
              <span><span className="block text-sm font-semibold">{d.label}</span><span className="block text-xs text-muted">{d.text}</span></span>
            </label>
          ))}
        </div>
        <Field label="Sales organisations" hint="Empty = all"><ValuePicker field="salesOrg" label="Sales organisations" value={x.salesOrgs} onChange={(v) => setX({ ...x, salesOrgs: v })} placeholder="All" /></Field>
        <Field label="Plants" hint="Empty = all"><ValuePicker field="plant" label="Plants" value={x.plants} onChange={(v) => setX({ ...x, plants: v })} placeholder="All" /></Field>
      </div>
    </Sheet>
  );
}

function Audit() {
  const { data, error, loading, reload } = useLoad(() => api.audit(), []);
  const { busy, run } = useAction();
  return (
    <div className="space-y-3">
      <Button icon={<ShieldCheck size={16} />} busy={busy === 'v'} onClick={() => void run('v', () => api.verifyAudit(), (r) => (r.ok ? `Audit trail intact (${r.entries} entries)` : `Audit trail broken at entry ${r.brokenAt}`))}>Check the audit trail is untouched</Button>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      <Card className="p-0">
        {(data || []).map((a) => (
          <div key={a.id} className="border-b border-line px-4 py-2 text-sm last:border-0">
            <p><span className="font-semibold">{a.action.replace(/_/g, ' ').toLowerCase()}</span> {a.object && <span className="text-muted">· {a.object}</span>}</p>
            <p className="text-xs text-faint">{time(a.at)} · {a.actor}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}

function Health() {
  const { data, error, reload } = useLoad(() => api.health(), []);
  return (
    <div className="space-y-3">
      {error && <ErrorBox text={error} retry={reload} />}
      {data && (
        <Card className="space-y-2 text-sm">
          <p className="flex items-center gap-2 font-bold"><Activity size={16} /> {data.system}</p>
          <p>Data source: <b>{data.source}</b> · documents created via: <b>{data.writes}</b></p>
          <p>SAP calls now: {data.sap.active} running, {data.sap.waiting} waiting (limit {data.sap.max})</p>
          <p>App store: {data.store} · cached reads: {data.cache}</p>
        </Card>
      )}
      <CheckOnly />
      <Card className="flex items-center gap-2 text-sm"><Users size={16} /> Roles and scope apply at once - no sign-out needed.</Card>
    </div>
  );
}

/** "Check only": while testing with real data (e.g. in production), SAP checks and simulations run but nothing is posted. */
function CheckOnly() {
  const { data, error, reload } = useLoad(() => api.sapMode(), []);
  const { busy, run } = useAction();
  const [reason, setReason] = useState('');
  if (error) return <ErrorBox text={error} retry={reload} />;
  if (!data) return <ListSkeleton rows={1} />;
  const next = !data.checkOnly;
  return (
    <Card className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex flex-1 items-center gap-2 font-bold"><ShieldCheck size={16} /> Check only</p>
        <Badge tone={data.checkOnly ? 'warn' : 'muted'}>{data.checkOnly ? 'On - nothing is posted in SAP' : 'Off - documents are posted'}</Badge>
      </div>
      <p className="text-muted">Switch it on while people test with real data: every &quot;Check in SAP&quot;, the PO check and &quot;Simulate in SAP&quot; still run, but no order, delivery, goods issue, invoice or reversal is posted. Everyone sees a &quot;Check only&quot; note.</p>
      {data.changedBy && <p className="text-2xs text-muted">Last changed by {data.changedBy}{data.changedAt ? ` on ${time(data.changedAt)}` : ''}{data.reason ? `: ${data.reason}` : ''}</p>}
      <Field label="Reason" required hint="Kept in the audit trail">
        <textarea className={textareaCls} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={next ? 'e.g. User testing in production this week' : 'e.g. Testing finished - go live'} />
      </Field>
      <div className="flex justify-end">
        <Button kind={next ? 'primary' : 'danger'} busy={busy === 'mode'} disabled={reason.trim().length < 5}
          onClick={() => void run('mode', () => api.setSapMode(next, reason.trim()), next ? 'Check only is on' : 'Check only is off - documents are posted again').then((r) => { if (r) window.location.reload(); })}>
          {next ? 'Switch check only on' : 'Switch check only off'}
        </Button>
      </div>
    </Card>
  );
}
