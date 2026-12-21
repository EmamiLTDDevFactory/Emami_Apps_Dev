'use client';
/**
 * Supply protection, as S/4HANA advanced ATP "Manage Supply Protection": keep stock of a material in a plant for priority
 * customer groups, per week or month. Lower groups and unprotected orders must leave it; higher groups may use lower groups'
 * protection. Unused protection expires with its week / month. "Log only" shows the effect without holding anything back.
 */
import { useState } from 'react';
import { Plus, ShieldHalf, Trash2, ArrowUp, ArrowDown, FlaskConical } from 'lucide-react';
import { api } from '@/lib/api';
import { Named, useNames } from '../../lib/names';
import type { Me, SpCheck, SpChar, SpGroup, SpMode, SpObject } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, Notice, Select, Sheet, ValuePicker, cx, inputBase, inputCls, useAction, useLoad } from '../ui';

const MODE: Record<SpMode, { label: string; tone: 'good' | 'warn' | 'muted'; hint: string }> = {
  ENFORCE: { label: 'Protecting', tone: 'good', hint: 'Other orders cannot take this stock' },
  LOG: { label: 'Log only', tone: 'warn', hint: 'Shows what would be held back; nothing is held yet' },
  OFF: { label: 'Off', tone: 'muted', hint: 'Not used' },
};
const CHARS: [SpChar, string, string][] = [['soldTo', 'Retailers', 'soldTo'], ['customerGroup', 'Customer groups', 'customerGroup'], ['salesOrg', 'Sales orgs', 'salesOrg'], ['distChannel', 'Channels', 'distChannel']];
const period = (b: string, type: string) => (type === 'MONTH' ? new Date(`${b}T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  : `Week of ${new Date(`${b}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`);

export default function SupplyProtectionScreen({ me }: { me: Me }) {
  const { data, error, loading, reload, setData } = useLoad(() => api.supplyProtection(), []);
  const [edit, setEdit] = useState<Partial<SpObject> | null>(null);
  const [whatIf, setWhatIf] = useState(false);
  const mats = useNames('material');
  const plants = useNames('plant');
  const canEdit = !!data?.canEdit || me.roles.includes('admin');
  const objects = data?.objects || [];
  const alerts = objects.flatMap((o) => o.alerts.map((a) => ({ ...a, o })));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold tracking-tight">Supply protection</h1>
          <p className="text-sm text-muted">Keep stock for your priority retailers, as in S/4HANA. Other orders cannot use it; unused stock is freed when the week or month ends.</p>
        </div>
        <Button icon={<FlaskConical size={16} />} onClick={() => setWhatIf(true)}>What if I order?</Button>
        {canEdit && <Button kind="primary" icon={<Plus size={16} />} onClick={() => setEdit({ bucket: 'WEEK', mode: 'LOG', groups: [{ name: '', qty: 0, match: {} }] })}>Protect stock</Button>}
      </div>
      {error && <ErrorBox text={error} retry={reload} />}
      {loading && !data && <ListSkeleton />}
      {alerts.length > 0 && (
        <Card title="Needs attention">
          <ul className="space-y-1 text-sm">{alerts.slice(0, 8).map((a, i) => (
            <li key={i} className="flex items-start gap-2"><Badge tone={a.tone === 'bad' ? 'bad' : a.tone === 'warn' ? 'warn' : 'muted'}>{a.tone === 'bad' ? 'Used up' : a.tone === 'warn' ? 'Running low' : 'Unused'}</Badge>
              <span><Named name={mats[a.o.material]} code={a.o.material} /> in <Named name={plants[a.o.plant]} code={a.o.plant} />: {a.text}</span></li>))}</ul>
        </Card>
      )}
      {data && !objects.length && (
        <Empty icon={ShieldHalf} title="No stock is protected yet" text="Protect a material for key accounts before a launch, a festive season or a promotion. Start in 'Log only' to see the effect first."
          action={canEdit ? <Button kind="primary" onClick={() => setEdit({ bucket: 'WEEK', mode: 'LOG', groups: [{ name: '', qty: 0, match: {} }] })}>Protect stock</Button> : undefined} />
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {objects.map((o) => (
          <Card key={o.id} onClick={canEdit ? () => setEdit(o) : undefined}
            title={<span><Named name={mats[o.material]} code={o.material} /></span>}
            sub={<span><Named name={plants[o.plant]} code={o.plant} /> · per {o.bucket === 'WEEK' ? 'week' : 'month'}{o.validTo ? ` · until ${o.validTo}` : ''}</span>}
            actions={<Badge tone={o.active ? MODE[o.mode].tone : 'muted'}>{o.active ? MODE[o.mode].label : 'Not in force'}</Badge>}>
            {o.buckets.map((b, bi) => (
              <div key={b.bucket} className={cx('space-y-2', bi > 0 && 'mt-3 border-t border-line pt-3 opacity-80')}>
                <p className="text-xs font-semibold text-muted">{period(b.bucket, o.bucket)}{bi === 0 ? ' (now)' : ' (next)'} · ends {b.ends}</p>
                {b.groups.map((g) => {
                  const pct = g.protected ? Math.min(100, Math.round((g.consumed / g.protected) * 100)) : 0;
                  return (
                    <div key={g.id}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate"><span className="text-faint">{g.priority}.</span> {g.name}</span>
                        <span className="num shrink-0 text-xs text-muted">{g.consumed} used · <b className="text-ink">{g.remaining}</b> left of {g.protected}</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-sunken" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.name} protection used`}>
                        <div className={cx('h-2 rounded-full', pct >= 100 ? 'bg-bad' : pct >= 80 ? 'bg-warn' : 'bg-accent')} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </Card>
        ))}
      </div>
      <p className="text-xs text-faint">Applies now to Retailer POs and Backorder processing in this app. Orders keyed straight into SAP follow the same rules once the SAP stock-check enhancement is switched on.</p>
      {edit && <EditSheet o={edit} onClose={() => setEdit(null)} onSaved={(objs) => { setData({ ...(data || { canEdit }), objects: objs }); setEdit(null); }} />}
      {whatIf && <WhatIf onClose={() => setWhatIf(false)} />}
    </div>
  );
}

function EditSheet({ o, onClose, onSaved }: { o: Partial<SpObject>; onClose: () => void; onSaved: (o: SpObject[]) => void }) {
  const [x, setX] = useState<Partial<SpObject>>(o);
  const groups = x.groups || [];
  const setGroups = (g: SpGroup[]) => setX({ ...x, groups: g });
  const setG = (i: number, patch: Partial<SpGroup>) => setGroups(groups.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  const move = (i: number, d: number) => { const g = [...groups]; const [it] = g.splice(i, 1); g.splice(i + d, 0, it); setGroups(g); };
  const { busy, run } = useAction();
  const save = () => void run('s', () => api.saveProtection({ object: x }), 'Saved').then((r) => r && onSaved(r.objects));
  return (
    <Sheet open wide onClose={onClose} title={o.id ? 'Change supply protection' : 'Protect stock'} subtitle="Groups at the top have the highest priority."
      footer={<div className="flex gap-2">
        {o.id && <Button kind="danger" icon={<Trash2 size={16} />} busy={busy === 'r'} onClick={() => void run('r', () => api.saveProtection({ id: o.id, remove: true }), 'Removed').then((r) => r && onSaved(r.objects))}>Remove</Button>}
        <Button kind="primary" className="flex-1" busy={busy === 's'} onClick={save}>Save</Button></div>}>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Material" required><ValuePicker field="material" label="Material" multi={false} value={x.material ? [x.material] : []} onChange={(v) => setX({ ...x, material: v[0] || '' })} /></Field>
          <Field label="Plant" required><ValuePicker field="plant" label="Plant" multi={false} value={x.plant ? [x.plant] : []} onChange={(v) => setX({ ...x, plant: v[0] || '' })} /></Field>
          <Field label="Protect per"><Select label="Protect per" className="w-full" value={x.bucket || 'WEEK'} onChange={(v) => setX({ ...x, bucket: v as 'WEEK' | 'MONTH' })} options={[{ value: 'WEEK', label: 'Week (Mon-Sun)' }, { value: 'MONTH', label: 'Month' }]} /></Field>
          <Field label="Status" hint={MODE[(x.mode || 'LOG') as SpMode].hint}><Select label="Status" className="w-full" value={x.mode || 'LOG'} onChange={(v) => setX({ ...x, mode: v as SpMode })} options={(['LOG', 'ENFORCE', 'OFF'] as SpMode[]).map((m) => ({ value: m, label: MODE[m].label }))} /></Field>
          <Field label="Valid from"><input type="date" className={inputCls} value={x.validFrom || ''} onChange={(e) => setX({ ...x, validFrom: e.target.value })} /></Field>
          <Field label="Valid to"><input type="date" className={inputCls} value={x.validTo || ''} onChange={(e) => setX({ ...x, validTo: e.target.value })} /></Field>
        </div>
        {groups.map((g, i) => (
          <Card key={i} className="p-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-faint">{i + 1}</span>
              <input className={cx('h-9 min-w-0 flex-1', inputBase)} placeholder="Group name, e.g. Key accounts" value={g.name} onChange={(e) => setG(i, { name: e.target.value })} aria-label="Group name" />
              <input type="number" min={0} className={cx('h-9 w-28 shrink-0', inputBase)} value={g.qty} onChange={(e) => setG(i, { qty: Number(e.target.value) })} aria-label="Protected quantity per period" title="Protected quantity per week / month (base unit)" />
              <Button kind="ghost" aria-label="Higher priority" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></Button>
              <Button kind="ghost" aria-label="Lower priority" disabled={i === groups.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></Button>
              <Button kind="ghost" aria-label="Remove group" disabled={groups.length === 1} onClick={() => setGroups(groups.filter((_, j) => j !== i))}><Trash2 size={16} /></Button>
            </div>
            <p className="mt-2 text-2xs text-muted">Orders count for this group when they match everything you pick below.</p>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {CHARS.map(([k, label, field]) => (
                <Field key={k} label={label}><ValuePicker field={field} label={label} value={g.match[k] || []} onChange={(v) => setG(i, { match: { ...g.match, [k]: v } })} placeholder="Any" /></Field>
              ))}
            </div>
          </Card>
        ))}
        {groups.length < 20 && <Button icon={<Plus size={16} />} onClick={() => setGroups([...groups, { name: '', qty: 0, match: {} }])}>Add a group</Button>}
        <Notice tone="info">Start with <b>Log only</b>: orders are confirmed as today and each one shows what would have been kept back. Switch to <b>Protecting</b> when the numbers look right.</Notice>
      </div>
    </Sheet>
  );
}

function WhatIf({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState<Record<string, string>>({ qty: '100', free: '500' });
  const [r, setR] = useState<SpCheck | null>(null);
  const { busy, run } = useAction();
  const one = (k: string, field: string, label: string) => (
    <Field label={label}><ValuePicker field={field} label={label} multi={false} value={f[k] ? [f[k]] : []} onChange={(v) => setF({ ...f, [k]: v[0] || '' })} /></Field>
  );
  return (
    <Sheet open onClose={onClose} title="What if I order?" subtitle="How much a retailer would get confirmed, with today's protection."
      footer={<Button kind="primary" className="w-full" busy={busy === 'c'} onClick={() => void run('c', () => api.checkProtection({ ...f, qty: Number(f.qty), free: Number(f.free) })).then((x) => x && setR(x))}>Check</Button>}>
      <div className="space-y-3">
        {one('material', 'material', 'Material')}{one('plant', 'plant', 'Plant')}{one('soldTo', 'soldTo', 'Retailer')}{one('customerGroup', 'customerGroup', 'Customer group')}
        <div className="grid grid-cols-3 gap-2">
          <Field label="Quantity"><input type="number" className={inputCls} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
          <Field label="Free stock"><input type="number" className={inputCls} value={f.free} onChange={(e) => setF({ ...f, free: e.target.value })} /></Field>
          <Field label="Delivery date"><input type="date" className={inputCls} value={f.requestedDate || ''} onChange={(e) => setF({ ...f, requestedDate: e.target.value })} /></Field>
        </div>
        {r && (!r.object ? <Notice tone="info">No protection on this material and plant for that date: all free stock can be confirmed ({r.confirmable}).</Notice> : (
          <Notice tone={r.held > 0 ? 'warn' : 'good'}>
            {r.group ? <>Counts as <b>{r.group}</b>. </> : <>Not in any protected group. </>}
            {r.held > 0 ? <>{r.held} kept for {r.holders.map((h) => `${h.name} (${h.qty})`).join(', ')}. </> : <>Nothing kept back for others. </>}
            Confirmable: <b>{r.wouldConfirm ?? r.confirmable}</b>{!r.enforce && r.held > 0 ? ' - log only, so SAP would still confirm it all today' : ''}.
          </Notice>))}
      </div>
    </Sheet>
  );
}
