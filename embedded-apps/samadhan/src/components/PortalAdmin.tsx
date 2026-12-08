'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Download, ExternalLink, FileSpreadsheet, Globe, Inbox, Lock, Plus, ShieldCheck, Trash2, Unlock, Upload, Users } from 'lucide-react';
import { portalAdmin } from '@/lib/api';
import { BASE_PATH } from '@/lib/config';
import { useSamadhan } from '@/lib/context';
import { fmtDate } from '@/lib/format';
import type { PortalAdminData, PortalImportResult } from '@/lib/types';
import { Button, Card, Empty, Field, Kpi, Modal, Notice, Pill, Skeleton, Spinner, Table, cx, inputBase, inputCls } from './ui';

/*
   Public portal (2026-12-06): the page people OUTSIDE Emami (distributors, vendors, partners) use to raise and check
   tickets without an Emami login. This screen: the link to share, open / closed, and who may use it -
     Anyone with a verified email (6-digit code)  or  Registered partners only (approved email addresses / company domains,
     each with an optional expiry). Viewing needs screen.portal, changes portal.manage (Access control decides both).
   2026-12-07: ~3,000 distributor MRs (not Emami employees, own Gmail / Outlook) are registered in bulk from Excel with
   name, mobile and distributor code; people approved through the hub's "Request access" (Samadhan / Requester) count too.
*/
const TEMPLATE_HEAD = ['Email', 'Name', 'Mobile', 'Distributor code', 'Type', 'Company', 'Valid to', 'Active'];
const safeCell = (v: unknown) => { const x = v === null || v === undefined ? '' : v; return typeof x === 'string' && /^[=+\-@\t\r]/.test(x) ? `'${x}` : x; };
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
  const [form, setForm] = useState({ kind: 'email' as 'email' | 'domain', value: '', company: '', validTo: '', partnerType: 'Distributor MR', personName: '', mobile: '', distributorCode: '' });
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [imp, setImp] = useState<{ rows: Record<string, unknown>[]; file: string; result: PortalImportResult | null; done: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => { portalAdmin.get({ q: q.trim(), type, status, page }).then(setData).catch((e) => setError(errText(e))); }, [q, type, status, page]);
  // Search runs on the server (thousands of MRs); a short pause while typing saves calls.
  useEffect(() => { const t = setTimeout(load, q ? 350 : 0); return () => clearTimeout(t); }, [load, q]);
  useEffect(() => { setUrl(`${window.location.origin}${BASE_PATH}/portal/`); }, []);

  const template = async () => {
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([TEMPLATE_HEAD, ['ravi.mr@gmail.com', 'Ravi Kumar', '9830012345', 'DB1234', 'Distributor MR', 'Kolkata Traders', '', 'Yes']]), 'Partners');
    XLSX.writeFile(wb, 'samadhan-portal-partners-template.xlsx');
  };
  const exportAll = () => run(async () => {
    const all = await portalAdmin.get({ q: q.trim(), type, status, all: true });
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const rows = all.list.map((r) => [r.kind === 'domain' ? `@${r.value}` : r.value, r.personName, r.mobile, r.distributorCode, r.partnerType, r.company, r.validTo?.slice(0, 10) ?? '', r.active ? 'Yes' : 'No'].map(safeCell));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([TEMPLATE_HEAD, ...rows]), 'Partners');
    XLSX.writeFile(wb, `samadhan-portal-partners-${today()}.xlsx`);
  }, 'Exported. Edit the sheet and import it again to update everyone in one go.');
  const readFile = async (f: File) => {
    setMsg(null);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { raw: true, defval: '' })
        .filter((r) => Object.values(r).some((v) => String(v ?? '').trim()));
      if (!rows.length) throw new Error('The sheet has no rows under the headings.');
      if (rows.length > 5000) throw new Error('At most 5,000 rows per file - split the sheet.');
      setImp({ rows, file: f.name, result: null, done: false });
      setBusy(true);
      const result = await portalAdmin.importRows(rows, true);
      setImp({ rows, file: f.name, result, done: false });
    } catch (e) {
      setMsg({ tone: 'bad', text: errText(e) });
      setImp(null);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };
  const confirmImport = async () => {
    if (!imp) return;
    setBusy(true);
    try {
      const result = await portalAdmin.importRows(imp.rows, false);
      setImp({ ...imp, result, done: true });
      load();
    } catch (e) {
      setMsg({ tone: 'bad', text: errText(e) });
      setImp(null);
    } finally { setBusy(false); }
  };

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try { await fn(); setMsg({ tone: 'good', text: ok }); load(); return true; } catch (e) { setMsg({ tone: 'bad', text: errText(e) }); return false; } finally { setBusy(false); }
  };

  if (error) return <Notice>{error}</Notice>;
  if (!data) return <Card><Skeleton /></Card>;
  const list = data.list;
  const details = Boolean(data.details);
  const matches = data.matches ?? list.length;
  const pages = Math.max(1, Math.ceil(matches / (data.pageSize || 100)));
  const filtered = Boolean(q.trim() || type || status);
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
              ['approved', 'Registered partners only (recommended)', 'Only the people on the list below (e.g. distributor MRs imported from Excel), company domains, and people approved through Emami Apps "Request access" for Samadhan. Others get an email telling them how to ask for access.'],
            ] as const).map(([id, label, hint]) => (
              <label key={id} className={cx('flex cursor-pointer items-start gap-2 rounded-xl border p-3', data.access === id ? 'border-accent bg-accent/5' : 'border-line')}>
                <input type="radio" name="portal-access" className="mt-0.5" checked={data.access === id}
                  onChange={() => run(() => portalAdmin.save({ access: id }), id === 'approved' ? 'Only registered partners can use the portal now.' : 'Anyone with a verified email can use the portal now.')} />
                <span><span className="block text-[13px] font-semibold">{label}</span><span className="block text-2xs text-muted">{hint}</span></span>
              </label>
            ))}
          </fieldset>
          {data.access === 'approved' && (data.partners ? data.partners.active === 0 : !data.list.some((r) => r.active && !expired(r.validTo))) && <Notice tone="warn">Nobody is active on the approved list yet, so only people approved through Emami Apps &quot;Request access&quot; can use the portal. Add or import partners below.</Notice>}
        </div>
      </Card>

      <Card title="How outside users get in" sub="Distributor MRs and other people outside Emami need no Samadhan role (not Agent, Supervisor or Admin).">
        <ol className="list-decimal space-y-1 pl-5 text-[13px]">
          <li><b>Many people at once (distributor MRs):</b> Import from Excel below - email, name, mobile, distributor code. Their tickets carry the distributor, so region, depot and ASM fill in automatically. Re-import the sheet any time; Active = No pauses a leaver.</li>
          <li><b>One person who asks:</b> Emami Apps sign-in page → Request access → Samadhan, role <b>Requester</b>. Once a Super Admin approves it, the person can use this portal and Samadhan Self-service.</li>
        </ol>
      </Card>

      <Card title={`Registered partners (${(data.partners?.total ?? list.length).toLocaleString('en-IN')})`}
        sub="Use an exact email address for people on Gmail, Outlook and other public mail. A company domain covers everyone with an email at that company."
        actions={data.accessAvailable ? (
          <div className="flex flex-wrap gap-2">
            {manage && <Button size="sm" variant="primary" disabled={busy} onClick={() => fileRef.current?.click()}><Upload size={13} /> Import from Excel</Button>}
            {manage && <Button size="sm" disabled={busy} onClick={template}><FileSpreadsheet size={13} /> Template</Button>}
            <Button size="sm" disabled={busy || !(data.partners?.total ?? list.length)} onClick={exportAll}><Download size={13} /> Export</Button>
          </div>
        ) : undefined}>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" aria-label="Partner list file" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
        {details && data.partners && Object.keys(data.partners.byType).length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2 text-2xs">
            <Pill tone="good">{data.partners.active.toLocaleString('en-IN')} active</Pill>
            {Object.entries(data.partners.byType).map(([t, n]) => <Pill key={t}>{t}: {n.toLocaleString('en-IN')}</Pill>)}
          </div>
        )}
        {manage && data.accessAvailable && (
          <form className={cx('mb-4 grid gap-2 sm:items-end', details && form.kind === 'email' ? 'sm:grid-cols-4' : 'sm:grid-cols-[150px_1fr_1fr_150px_auto]')}
            onSubmit={async (e) => {
              e.preventDefault();
              const person = details && form.kind === 'email' ? { partnerType: form.partnerType, personName: form.personName, mobile: form.mobile, distributorCode: form.distributorCode } : {};
              if (await run(() => portalAdmin.add({ kind: form.kind, value: form.value, company: form.company, validTo: form.validTo || null, ...person }), `${form.value} can use the portal.`)) {
                setForm({ ...form, value: '', company: '', validTo: '', personName: '', mobile: '', distributorCode: '' });
              }
            }}>
            <Field label="Add">
              <select className={cx('h-9 w-full', inputBase)} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as 'email' | 'domain' })}>
                <option value="email">One person (email)</option>
                <option value="domain">Whole company (domain)</option>
              </select>
            </Field>
            <Field label={form.kind === 'domain' ? 'Domain' : 'Email'} required>
              <input className={inputCls} required maxLength={320} value={form.value} placeholder={form.kind === 'domain' ? 'partner.co.in' : 'name@gmail.com'} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </Field>
            {details && form.kind === 'email' && (
              <>
                <Field label="Type">
                  <select className={cx('h-9 w-full', inputBase)} value={form.partnerType} onChange={(e) => setForm({ ...form, partnerType: e.target.value })}>
                    {(data.types ?? ['Distributor MR', 'Distributor', 'Vendor', 'Partner']).map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                <Field label="Name"><input className={inputCls} maxLength={200} value={form.personName} onChange={(e) => setForm({ ...form, personName: e.target.value })} /></Field>
                <Field label="Mobile"><input className={inputCls} inputMode="tel" maxLength={20} value={form.mobile} placeholder="98300 12345" onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></Field>
                <Field label="Distributor code"><input className={inputCls} maxLength={50} value={form.distributorCode} placeholder="DB1234" onChange={(e) => setForm({ ...form, distributorCode: e.target.value })} /></Field>
              </>
            )}
            <Field label="Company"><input className={inputCls} maxLength={200} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
            <Field label="Valid to"><input type="date" className={inputCls} min={today()} value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} /></Field>
            <Button type="submit" variant="primary" disabled={busy || !form.value.trim()}><Plus size={14} /> Add</Button>
          </form>
        )}
        {!data.accessAvailable ? <Notice tone="warn">The partner list needs the latest database update on this server.</Notice> : (
          <>
            <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_180px_150px]">
              <input className={inputCls} placeholder={details ? 'Search email, name, mobile, distributor code, company' : 'Search email or company'} aria-label="Search partners" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
              {details && (
                <select aria-label="Type" className={cx('h-9 w-full', inputBase)} value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
                  <option value="">All types</option>
                  {(data.types ?? []).map((t) => <option key={t}>{t}</option>)}
                </select>
              )}
              <select aria-label="Status" className={cx('h-9 w-full', inputBase)} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                <option value="">Any status</option>
                <option value="active">Active</option>
                <option value="inactive">Paused / expired</option>
              </select>
            </div>
            {list.length === 0 ? (
              filtered ? <Empty title="No match" icon={Users}>Try another search or filter.</Empty>
                : <Empty title="No partners yet" icon={Users}>Import your distributor MRs from Excel, or add one email address or company domain.</Empty>
            ) : (
              <>
                <Table head={['Partner', ...(details ? ['Type', 'Distributor'] : []), 'Company', 'Valid to', 'Status', ...(manage ? [''] : [])]}>
                  {list.map((r) => (
                    <tr key={r.id} className="border-t border-line">
                      <td className="px-3 py-2">
                        {r.personName && <span className="block text-[13px] font-semibold">{r.personName}</span>}
                        <span className="font-mono text-xs">{r.kind === 'domain' ? `@${r.value}` : r.value}</span>
                        <span className="block text-2xs text-faint">{r.mobile ? `${r.mobile} · ` : ''}{r.kind === 'domain' ? 'whole company' : 'one person'} · added {fmtDate(r.createdAt)}</span>
                      </td>
                      {details && <td className="px-3 py-2 text-[13px]">{r.partnerType ?? '—'}</td>}
                      {details && <td className="px-3 py-2 font-mono text-xs">{r.distributorCode ?? '—'}</td>}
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
                <div className="mt-3 flex items-center justify-between text-2xs text-muted">
                  <span>{matches.toLocaleString('en-IN')} {filtered ? 'matching' : 'in all'}{pages > 1 ? ` · page ${page} of ${pages}` : ''}</span>
                  {pages > 1 && (
                    <span className="flex gap-2">
                      <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                      <Button size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
                    </span>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </Card>

      <Modal open={Boolean(imp)} onClose={() => { if (!busy) setImp(null); }} title={imp?.done ? 'Import finished' : 'Import partners from Excel'} width={620}>
        {imp && (
          <div className="space-y-3 text-[13px]">
            <p className="text-muted">{imp.file} · {imp.rows.length.toLocaleString('en-IN')} rows. Headings: {TEMPLATE_HEAD.join(', ')} (only Email is required; Type defaults to Distributor MR).</p>
            {!imp.result ? <div className="flex items-center gap-2"><Spinner /> Checking the sheet…</div> : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Pill tone="good">{imp.result.added.toLocaleString('en-IN')} {imp.done ? 'added' : 'new'}</Pill>
                  <Pill tone="accent">{imp.result.updated.toLocaleString('en-IN')} {imp.done ? 'updated' : 'already registered (will be updated)'}</Pill>
                  {imp.result.errorCount > 0 && <Pill tone="bad">{imp.result.errorCount.toLocaleString('en-IN')} rows with a problem (skipped)</Pill>}
                </div>
                {imp.result.unknownDistributorCount > 0 && (
                  <Notice tone="warn">{imp.result.unknownDistributorCount} distributor code{imp.result.unknownDistributorCount > 1 ? 's are' : ' is'} not in the distributor master yet ({imp.result.unknownDistributorCodes.slice(0, 10).join(', ')}{imp.result.unknownDistributorCount > 10 ? ' …' : ''}). They are kept; tickets will fill region and depot once the master has them.</Notice>
                )}
                {imp.result.errors.length > 0 && (
                  <div className="max-h-48 overflow-auto rounded-xl border border-line">
                    <Table head={['Row', 'Email', 'Problem']}>
                      {imp.result.errors.map((er) => (
                        <tr key={er.line} className="border-t border-line"><td className="px-3 py-1.5">{er.line}</td><td className="px-3 py-1.5 font-mono text-xs">{er.value || '—'}</td><td className="px-3 py-1.5">{er.error}</td></tr>
                      ))}
                    </Table>
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  {imp.done ? <Button variant="primary" onClick={() => setImp(null)}>Close</Button> : (
                    <>
                      <Button disabled={busy} onClick={() => setImp(null)}>Cancel</Button>
                      <Button variant="primary" disabled={busy || imp.result.added + imp.result.updated === 0} onClick={confirmImport}>
                        {busy ? <Spinner /> : <Upload size={13} />} Import {(imp.result.added + imp.result.updated).toLocaleString('en-IN')} rows
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
