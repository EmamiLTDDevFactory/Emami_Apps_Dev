'use client';
import { useCallback, useEffect, useState } from 'react';
import { Copy, ExternalLink, Globe, Inbox, Lock, Plus, ShieldCheck, Trash2, Unlock, Users } from 'lucide-react';
import { portalAdmin } from '@/lib/api';
import { BASE_PATH } from '@/lib/config';
import { useSamadhan } from '@/lib/context';
import { fmtDate } from '@/lib/format';
import type { PortalAdminData } from '@/lib/types';
import { Button, Card, Empty, Field, Kpi, Notice, Pill, Skeleton, Table, cx, inputBase, inputCls } from './ui';

/*
   Public portal (2026-12-06): the page people OUTSIDE Emami (distributors, vendors, partners) use to raise and check
   tickets without an Emami login. This screen: the link to share, open / closed, and who may use it -
     Anyone with a verified email (6-digit code)  or  Registered partners only (approved email addresses / company domains,
     each with an optional expiry). Viewing needs screen.portal, changes portal.manage (Access control decides both).
*/
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
const today = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

export default function PortalAdmin() {
  const { can } = useSamadhan();
  const manage = can('portal.manage');
  const [data, setData] = useState<PortalAdminData | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ kind: 'domain' as 'email' | 'domain', value: '', company: '', validTo: '' });
  const [q, setQ] = useState('');

  const load = useCallback(() => { portalAdmin.get().then(setData).catch((e) => setError(errText(e))); }, []);
  useEffect(() => { load(); setUrl(`${window.location.origin}${BASE_PATH}/portal/`); }, [load]);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try { await fn(); setMsg({ tone: 'good', text: ok }); load(); return true; } catch (e) { setMsg({ tone: 'bad', text: errText(e) }); return false; } finally { setBusy(false); }
  };

  if (error) return <Notice>{error}</Notice>;
  if (!data) return <Card><Skeleton /></Card>;
  const list = data.list.filter((r) => !q || `${r.value} ${r.company ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const expired = (d: string | null) => Boolean(d && d.slice(0, 10) < today());

  return (
    <div className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight"><Globe size={20} className="text-accent" /> Public portal</h2>
        <p className="text-sm text-muted">For people outside Emami - distributors, vendors, partners - to raise a ticket and check its status without an Emami login. Emami employees use Self-service with their own login.</p>
      </div>
      {msg && <Notice tone={msg.tone} onClose={() => setMsg(null)}>{msg.text}</Notice>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Portal" value={data.enabled ? 'Open' : 'Closed'} icon={data.enabled ? Unlock : Lock} tone={data.enabled ? 'good' : 'bad'} />
        <Kpi label="Who can use it" value={data.access === 'approved' ? 'Partners' : 'Anyone'} sub={data.access === 'approved' ? 'approved list only' : 'with email code'} icon={ShieldCheck} />
        <Kpi label="Tickets, 30 days" value={data.stats.total} sub={`${data.stats.week} this week`} icon={Inbox} />
        <Kpi label="Still open" value={data.stats.open} icon={Users} tone={data.stats.open ? 'warn' : 'good'} />
      </div>

      <Card title="Share the portal" sub="Send this link by email or WhatsApp, or put it on the distributor app.">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input readOnly aria-label="Portal link" className={cx(inputCls, 'font-mono text-xs')} value={url} onFocus={(e) => e.target.select()} />
          <div className="flex gap-2">
            <Button onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } }}><Copy size={13} /> {copied ? 'Copied' : 'Copy'}</Button>
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-panel px-3 text-[13px] font-semibold hover:bg-sunken"><ExternalLink size={13} /> Open</a>
          </div>
        </div>
        {!data.emailCode && <p className="mt-2 text-2xs text-warn">Email codes are off on this server (mail is not switched on), so requesters are not asked to prove their email address.</p>}
      </Card>

      <Card title="Access" sub={manage ? 'Open or close the portal, and choose who may use it.' : 'You can see these settings; changing them needs the Manage public portal permission.'}>
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-[13px] font-semibold">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={data.enabled} disabled={!manage || busy}
              onChange={(e) => run(() => portalAdmin.save({ enabled: e.target.checked }), e.target.checked ? 'The portal is open.' : 'The portal is closed - visitors are asked to email the helpdesk.')} />
            Portal open
          </label>
          <fieldset className="space-y-2" disabled={!manage || busy || !data.accessAvailable}>
            <legend className="mb-1 text-[13px] font-semibold">Who can raise tickets</legend>
            {([
              ['open', 'Anyone with a verified email', 'They type a 6-digit code we email them. Good for a wide distributor network.'],
              ['approved', 'Registered partners only (recommended for vendors)', 'Only the email addresses and company domains on the list below. Others get an email telling them to ask their Emami contact.'],
            ] as const).map(([id, label, hint]) => (
              <label key={id} className={cx('flex cursor-pointer items-start gap-2 rounded-xl border p-3', data.access === id ? 'border-accent bg-accent/5' : 'border-line')}>
                <input type="radio" name="portal-access" className="mt-0.5" checked={data.access === id}
                  onChange={() => run(() => portalAdmin.save({ access: id }), id === 'approved' ? 'Only registered partners can use the portal now.' : 'Anyone with a verified email can use the portal now.')} />
                <span><span className="block text-[13px] font-semibold">{label}</span><span className="block text-2xs text-muted">{hint}</span></span>
              </label>
            ))}
          </fieldset>
          {data.access === 'approved' && !data.list.some((r) => r.active && !expired(r.validTo)) && <Notice tone="warn">Nobody is on the approved list yet, so nobody can use the portal. Add a partner below.</Notice>}
        </div>
      </Card>

      <Card title={`Registered partners (${data.list.length})`} sub="A company domain covers everyone with an email at that company (and its sub-domains). Use an exact address for people on Gmail and other public mail.">
        {manage && data.accessAvailable && (
          <form className="mb-4 grid gap-2 sm:grid-cols-[150px_1fr_1fr_150px_auto] sm:items-end"
            onSubmit={async (e) => { e.preventDefault(); if (await run(() => portalAdmin.add({ kind: form.kind, value: form.value, company: form.company, validTo: form.validTo || null }), `${form.value} can use the portal.`)) setForm({ ...form, value: '', company: '', validTo: '' }); }}>
            <Field label="Type">
              <select className={cx('h-9 w-full', inputBase)} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as 'email' | 'domain' })}>
                <option value="domain">Company domain</option>
                <option value="email">Email address</option>
              </select>
            </Field>
            <Field label={form.kind === 'domain' ? 'Domain' : 'Email'} required>
              <input className={inputCls} required maxLength={320} value={form.value} placeholder={form.kind === 'domain' ? 'partner.co.in' : 'name@partner.co.in'} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </Field>
            <Field label="Company"><input className={inputCls} maxLength={200} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
            <Field label="Valid to"><input type="date" className={inputCls} min={today()} value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} /></Field>
            <Button type="submit" variant="primary" disabled={busy || !form.value.trim()}><Plus size={14} /> Add</Button>
          </form>
        )}
        {!data.accessAvailable ? <Notice tone="warn">The partner list needs the latest database update on this server.</Notice> : data.list.length === 0 ? (
          <Empty title="No partners yet" icon={Users}>Add a company domain (for example partner.co.in) or one email address.</Empty>
        ) : (
          <>
            {data.list.length > 8 && <input className={cx(inputCls, 'mb-3 sm:max-w-xs')} placeholder="Search partners" aria-label="Search partners" value={q} onChange={(e) => setQ(e.target.value)} />}
            <Table head={['Partner', 'Company', 'Valid to', 'Status', ...(manage ? [''] : [])]}>
              {list.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-3 py-2"><span className="font-mono text-xs">{r.kind === 'domain' ? `@${r.value}` : r.value}</span><span className="block text-2xs text-faint">{r.kind === 'domain' ? 'whole company' : 'one person'} · added {fmtDate(r.createdAt)}</span></td>
                  <td className="px-3 py-2 text-[13px]">{r.company ?? '—'}</td>
                  <td className="px-3 py-2 text-[13px]">
                    {manage ? <input type="date" aria-label={`Valid to for ${r.value}`} className={cx(inputCls, 'h-8 w-36')} value={r.validTo?.slice(0, 10) ?? ''}
                      onChange={(e) => run(() => portalAdmin.update(r.id, { validTo: e.target.value || null }), 'Saved.')} /> : r.validTo ? fmtDate(r.validTo) : 'No end'}
                  </td>
                  <td className="px-3 py-2">
                    {!r.active ? <Pill tone="neutral">Paused</Pill> : expired(r.validTo) ? <Pill tone="bad">Expired</Pill> : <Pill tone="good">Active</Pill>}
                  </td>
                  {manage && (
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => portalAdmin.update(r.id, { active: !r.active }), r.active ? `${r.value} paused.` : `${r.value} active again.`)}>{r.active ? 'Pause' : 'Resume'}</Button>
                      <Button size="sm" variant="ghost" disabled={busy} aria-label={`Remove ${r.value}`} onClick={() => { if (window.confirm(`Remove ${r.value} from the portal?`)) run(() => portalAdmin.remove(r.id), `${r.value} removed.`); }}><Trash2 size={13} /></Button>
                    </td>
                  )}
                </tr>
              ))}
            </Table>
          </>
        )}
      </Card>
    </div>
  );
}
