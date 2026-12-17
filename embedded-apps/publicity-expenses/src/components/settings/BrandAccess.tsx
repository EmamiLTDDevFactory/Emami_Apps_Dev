'use client';
/**
 * Brand access cockpit (admin): who sees which brands. Row-level access on the product hierarchy the data already carries
 * (ZNET_SALE_MASTER: item category > brand family > brand), enforced by the server on every answer - spend, drill-downs,
 * trend, cost centres, net sales. Industry practice followed: least privilege by choice (all brands until an admin narrows
 * it, so nobody loses access by surprise), grant by hierarchy node (a family covers its brands, new brands of the family
 * included), preview of what the user will see before saving, copy access from a colleague, every change in the audit log,
 * and an Excel export for the periodic access review (recertification). Manage Access role Admin = always every brand.
 * Excluded G/L accounts (part of a chosen-brands scope, for brand team members): G/Ls carrying provisional spend, taken
 * out of that user's spend on every screen, Spend vs sales included. Users on all brands and admins see spend including
 * the provisions. Net sales are not touched.
 */
import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, FileSpreadsheet, FilterX, Lock, Search, ShieldCheck, Unlock, Upload, Users } from 'lucide-react';
import { api, type ApiError } from '@/lib/api';
import { useApp } from '@/lib/context';
import { writeBook, type Cell as XCell } from '@/lib/excel';
import { fmtDateTime, pctPlain, share, short } from '@/lib/format';
import type { AccessInfo, AccessOption, BrandScope } from '@/lib/types';
import { AccessUpload, downloadAccessTemplate } from './BrandAccessExcel';
import { Button, Card, Drawer, Empty, Field, Kpi, MultiSelect, Notice, Pill, Select, Skeleton, Tabs, cx, inputBase, textareaCls } from '../ui';

const SEP = ' › ';
type U = AccessInfo['users'][number];
type Show = 'all' | 'restricted' | 'full' | 'admin';

/**
 * What a scope covers, from the options (the same matching the server uses): a picked category counts whole; outside
 * it, every brand whose family is picked or which is picked itself.
 */
function coverage(scope: Pick<BrandScope, 'categories' | 'ranges' | 'types'>, o: AccessInfo['options']) {
  const n = (s?: string) => (s ?? '').trim().toUpperCase();
  const c = new Set(scope.categories.map(n)); const r = new Set(scope.ranges.map(n)); const t = new Set(scope.types.map(n));
  const catOf = new Map(o.ranges.map((x) => [x.value, n(x.category)]));
  const brands = o.types.filter((b) => c.has(catOf.get(b.range ?? '') ?? '') || r.has(n(b.range)) || t.has(n(b.value)));
  const outside = brands.filter((b) => !c.has(catOf.get(b.range ?? '') ?? ''));
  const cats = o.categories.filter((x) => c.has(n(x.value)));
  const sum = (xs: AccessOption[], k: 'spend' | 'nsv') => xs.reduce((s, x) => s + x[k], 0);
  return { families: new Set(brands.map((b) => b.range)).size, brands: brands.length, spend: sum(cats, 'spend') + sum(outside, 'spend'), nsv: sum(cats, 'nsv') + sum(outside, 'nsv') };
}
const scopeText = (s: BrandScope | null) => (!s ? 'All brands' : [...s.categories.map((x) => `${x} (category)`), ...s.ranges, ...s.types].join(', '));

export default function BrandAccess() {
  const { q, me } = useApp();
  const [info, setInfo] = useState<AccessInfo | { error: string } | null>(null);
  const [find, setFind] = useState('');
  const [show, setShow] = useState<Show>('all');
  const [edit, setEdit] = useState<U | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [upload, setUpload] = useState(false);
  const load = () => { setInfo(null); api.access(q).then(setInfo).catch((e: ApiError) => setInfo({ error: e.message })); };
  useEffect(load, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = info && 'users' in info ? info : null;
  const totals = useMemo(() => (ready ? { spend: ready.options.categories.reduce((s, x) => s + x.spend, 0), nsv: ready.options.categories.reduce((s, x) => s + x.nsv, 0) } : { spend: 0, nsv: 0 }), [ready]);
  const users = useMemo(() => {
    if (!ready) return [];
    const t = find.trim().toLowerCase();
    return ready.users.filter((u) => (!t || u.email.includes(t) || scopeText(u.scope).toLowerCase().includes(t) || u.excludeGls.some((g) => g.includes(t)))
      && (show === 'all' || (show === 'admin' ? u.role === 'Admin' : show === 'restricted' ? !!u.scope : u.role !== 'Admin' && !u.scope)));
  }, [ready, find, show]);

  if (!info) return <Card><Skeleton rows={8} /></Card>;
  if ('error' in info) return <Notice>{info.error}</Notice>;
  const r = info;
  const nAdmin = r.users.filter((u) => u.role === 'Admin').length; const nRestricted = r.users.filter((u) => u.scope).length;
  const nGl = r.users.filter((u) => u.excludeGls.length).length;
  const glName = new Map(r.options.gls.map((g) => [g.value, g.name ?? '']));

  async function exportXlsx() {
    const rows: XCell[][] = [['Marketing Spend Analysis - brand access review'], [`Exported ${fmtDateTime(new Date().toISOString())} by ${me.email}. Role Admin = every brand. Scope = categories / brand families / brands the user sees (spend and net sales).`], [],
      ['User', 'Role', 'Active', 'Access', 'Categories', 'Brand families', 'Brands', 'Excluded G/L (provisional spend)', 'Note', 'Last changed by', 'Last changed at'],
      ...r.users.map((u) => [u.email, u.role, u.active ? 'Yes' : 'No', u.role === 'Admin' ? 'All brands (admin)' : u.scope ? 'Restricted' : 'All brands',
        u.scope?.categories.join('; ') ?? '', u.scope?.ranges.join('; ') ?? '', u.scope?.types.join('; ') ?? '', u.excludeGls.map((g) => (glName.get(g) ? `${g} ${glName.get(g)}` : g)).join('; '),
        u.scope?.note ?? '', u.scope?.updatedBy ?? '', u.scope?.updatedAt ? fmtDateTime(u.scope.updatedAt) : ''])];
    await writeBook(`Brand-access-review-${new Date().toISOString().slice(0, 10)}.xlsx`, [{ name: 'Brand access', rows, widths: [32, 8, 7, 18, 24, 30, 36, 34, 30, 28, 16], freeze: { rows: 4 } }]);
  }

  return (
    <div className="space-y-3" data-testid="brand-access">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Users} label="Users with the app" value={String(r.users.length)} sub={`${r.users.filter((u) => !u.active).length} inactive in Emami Apps`} />
        <Kpi icon={ShieldCheck} label="Admins (every brand)" value={String(nAdmin)} sub="Manage Access role Admin" />
        <Kpi icon={Unlock} label="Users on all brands" value={String(r.users.length - nAdmin - nRestricted)} sub="no brand scope set" />
        <Kpi icon={Lock} tone="good" label="Users on chosen brands" value={String(nRestricted)} sub={`see only their brands' spend and sales · ${nGl} with excluded G/Ls`} />
      </div>
      {msg && <Notice tone="good" onClose={() => setMsg(null)}>{msg}</Notice>}
      {r.orphans.length > 0 && <Notice tone="warn">Brand access is saved for {r.orphans.length} people who no longer have the app in Manage Access ({r.orphans.slice(0, 5).join(', ')}{r.orphans.length > 5 ? ' …' : ''}). It does nothing until they get the app again.</Notice>}
      <Card title="Brand access" sub="Who sees which brands - on every screen, drill-down, export and net sales. The server sends a user only the rows of their brands; non-brand spend (Misc HO / Units, IBD …) and unallocated sales are outside every brand."
        bodyClass="p-0" actions={(
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => downloadAccessTemplate(r, me.email)} className="inline-flex items-center gap-1 text-2xs font-bold text-accent hover:underline" data-testid="access-template"><FileSpreadsheet size={12} /> Template (Excel)</button>
            <button type="button" onClick={() => setUpload(true)} className="inline-flex items-center gap-1 text-2xs font-bold text-accent hover:underline" data-testid="access-upload-open"><Upload size={12} /> Upload (Excel)</button>
            <button type="button" onClick={exportXlsx} className="inline-flex items-center gap-1 text-2xs font-bold text-accent hover:underline"><Download size={12} /> Access review (Excel)</button>
          </div>
        )}>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <label className={cx('flex h-8 min-w-[12rem] flex-1 items-center gap-1.5 sm:max-w-[20rem]', inputBase)}>
            <Search size={13} className="text-faint" />
            <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find user or brand…" aria-label="Find user or brand" className="h-full min-w-0 flex-1 bg-transparent text-xs outline-none" />
          </label>
          <Tabs<Show> label="Show" value={show} onChange={setShow} tabs={[{ id: 'all', label: 'All' }, { id: 'restricted', label: 'Chosen brands' }, { id: 'full', label: 'All brands' }, { id: 'admin', label: 'Admins' }]} />
        </div>
        {users.length === 0 ? <Empty title="No user matches" /> : (
          <div className="scroll-thin max-h-[36rem] overflow-auto">
            <table className="w-full text-left text-[12.5px]" data-testid="access-table">
              <thead className="sticky top-0 z-10 bg-panel">
                <tr className="border-b border-line text-2xs uppercase tracking-wide text-muted"><th className="px-4 py-2">User</th><th className="px-2 py-2">Access</th><th className="px-2 py-2 text-right">Sees spend / NSV</th><th className="px-2 py-2">Last change</th><th className="px-4 py-2" /></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => {
                  const cov = u.scope ? coverage(u.scope, r.options) : null;
                  return (
                    <tr key={u.email} className="align-top hover:bg-sunken">
                      <td className="px-4 py-2"><div className="font-semibold">{u.email}</div><div className="flex gap-1 pt-0.5"><Pill tone={u.role === 'Admin' ? 'accent' : 'neutral'}>{u.role}</Pill>{!u.active && <Pill tone="warn">inactive</Pill>}</div></td>
                      <td className="max-w-[32rem] px-2 py-2">
                        {u.excludeGls.length > 0 && (
                          <div className="mb-1 flex flex-wrap items-center gap-1" data-testid="access-gls">
                            <span className="inline-flex items-center gap-0.5 text-2xs font-bold text-warn"><FilterX size={11} /> Spend without G/L</span>
                            {u.excludeGls.map((g) => <Pill key={`g${g}`} tone="warn" title={glName.get(g) || 'Excluded G/L account'}>{g}</Pill>)}
                          </div>
                        )}
                        {u.role === 'Admin' ? <span className="text-muted">All brands (admin role)</span> : !u.scope ? <span className="text-muted">All brands</span> : (
                          <div className="flex flex-wrap gap-1">
                            {u.scope.categories.map((x) => <Pill key={`c${x}`} tone="accent" title="Item category">{x}</Pill>)}
                            {u.scope.ranges.map((x) => <Pill key={`r${x}`} tone="good" title="Brand family">{x}</Pill>)}
                            {u.scope.types.map((x) => <Pill key={`t${x}`} title="Brand">{x.split(SEP)[1]} <span className="text-faint">({x.split(SEP)[0]})</span></Pill>)}
                            {u.scope.note && <span className="w-full text-2xs text-muted">{u.scope.note}</span>}
                          </div>
                        )}
                      </td>
                      <td className="num whitespace-nowrap px-2 py-2 text-right text-2xs">{cov ? <>{pctPlain(share(cov.spend, totals.spend))} / {pctPlain(share(cov.nsv, totals.nsv))}<div className="text-faint">{cov.families} famil{cov.families === 1 ? 'y' : 'ies'} · {cov.brands} brand{cov.brands === 1 ? '' : 's'}</div></> : <span className="text-muted">100% / 100%</span>}</td>
                      <td className="whitespace-nowrap px-2 py-2 text-2xs text-muted">{u.scope?.updatedAt ? <>{fmtDateTime(u.scope.updatedAt)}<div>{u.scope.updatedBy}</div></> : '–'}</td>
                      <td className="px-4 py-2 text-right">{u.role === 'Admin' ? <span className="text-2xs text-faint" title="Change the role in Manage Access to restrict this person">–</span> : <Button size="sm" onClick={() => setEdit(u)}>Edit</Button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="px-1 text-2xs text-muted">Users get the app in Emami Apps Admin Center (Manage Access); here you narrow what a User sees. A brand family covers every brand in it, also new ones; a category covers its families. Brand lists come from the spend and net sales of the selected year and periods. For many users at once: download the template (prefilled with everyone&apos;s access), edit it, upload it - checked before anything is saved. Excluded G/L accounts (provisional spend) go with chosen brands: taken out of that brand team member&apos;s spend on every screen, Spend vs sales included. Everyone else sees spend including the provisions; net sales are not touched.</p>
      <AccessUpload open={upload} info={r} onClose={() => setUpload(false)} onDone={(m) => { setUpload(false); setMsg(m); load(); }} />
      {edit && <EditScope user={edit} info={r} totals={totals} onClose={() => setEdit(null)} onSaved={(m) => { setEdit(null); setMsg(m); load(); }} />}
    </div>
  );
}

function EditScope({ user, info, totals, onClose, onSaved }: { user: U; info: AccessInfo; totals: { spend: number; nsv: number }; onClose: () => void; onSaved: (msg: string) => void }) {
  const [mode, setMode] = useState<'all' | 'some'>(user.scope ? 'some' : 'all');
  const [cats, setCats] = useState<string[]>(user.scope?.categories ?? []);
  const [ranges, setRanges] = useState<string[]>(user.scope?.ranges ?? []);
  const [types, setTypes] = useState<string[]>(user.scope?.types ?? []);
  const [note, setNote] = useState(user.scope?.note ?? '');
  const [gls, setGls] = useState<string[]>(user.excludeGls);
  const glOptions = [...info.options.gls.map((g) => ({ value: g.value, label: `${g.value} · ${g.name || 'G/L'}${g.header ? ` · ${g.header}` : ''}` })), ...gls.filter((g) => !info.options.gls.some((x) => x.value === g)).map((g) => ({ value: g, label: `${g} (no postings this period)` }))];
  const glCut = info.options.gls.filter((g) => gls.includes(g.value)).reduce((s, g) => s + g.spend, 0);
  const [from, setFrom] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const o = info.options;
  // Offer the values in the data plus any saved value no longer in it (kept, so a save never drops it silently).
  const opts = (list: AccessOption[], saved: string[], label: (x: AccessOption) => string) => [...list.map((x) => ({ value: x.value, label: label(x) })), ...saved.filter((v) => !list.some((x) => x.value === v)).map((v) => ({ value: v, label: `${v} (no data this period)` }))];
  const famOptions = opts(cats.length ? o.ranges.filter((x) => !cats.includes(x.category ?? '')) : o.ranges, ranges, (x) => `${x.value}${x.category ? ` · ${x.category}` : ''}`);
  const typeOptions = opts(o.types.filter((x) => !ranges.includes(x.range ?? '')), types, (x) => `${x.brand} · ${x.range}`);
  const cov = coverage({ categories: cats, ranges, types }, o);
  const empty = mode === 'some' && !cats.length && !ranges.length && !types.length;
  const others = info.users.filter((u) => u.scope && u.email !== user.email);

  async function save() {
    setBusy(true); setErr(null);
    try {
      const some = mode === 'some';
      await api.saveAccess(user.email, some ? { categories: cats, ranges, types, note } : null, some ? gls : []);
      const glText = some && gls.length ? ` Spend without G/L ${gls.join(', ')}.` : '';
      onSaved((some ? `${user.email} now sees only: ${[...cats, ...ranges, ...types.map((t) => t.split(SEP)[1])].join(', ')}.` : `${user.email} now sees all brands.`) + glText);
    } catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  }

  return (
    <Drawer open onClose={onClose} width={640} title={<div><div className="text-2xs font-bold uppercase tracking-wide text-muted">Brand access</div><div className="text-base font-extrabold">{user.email}</div></div>}>
      <div className="space-y-4" data-testid="access-edit">
        <Tabs<'all' | 'some'> label="Access" value={mode} onChange={setMode} tabs={[{ id: 'all', label: 'All brands' }, { id: 'some', label: 'Chosen brands only' }]} />
        {mode === 'all' ? <p className="text-[13px] text-muted">The user sees every brand, non-brand spend and all net sales - spend including provisional G/Ls, as today.</p> : (
          <>
            {others.length > 0 && (
              <div className="flex items-end gap-2">
                <Select label="Copy access from" value={from} onChange={setFrom} options={[{ value: '', label: 'Pick a colleague…' }, ...others.map((u) => ({ value: u.email, label: u.email }))]} className="flex-1" />
                <Button size="sm" disabled={!from} onClick={() => { const s = others.find((u) => u.email === from)?.scope; if (s) { setCats(s.categories); setRanges(s.ranges); setTypes(s.types); } }}><Copy size={13} /> Copy</Button>
              </div>
            )}
            <Field label="Item categories" hint="Everything in the category: all its families and brands."><MultiSelect label="Category" anyLabel="None" values={cats} onChange={setCats} options={opts(o.categories, cats, (x) => x.value)} /></Field>
            <Field label="Brand families" hint="e.g. Navratna Oil: every brand of the family, new ones included."><MultiSelect label="Family" anyLabel="None" values={ranges} onChange={setRanges} options={famOptions} /></Field>
            <Field label="Single brands" hint="e.g. Boroplus Cream only, without the rest of its family."><MultiSelect label="Brand" anyLabel="None" values={types} onChange={setTypes} options={typeOptions} /></Field>
            <Field label="Note (why, approved by)" hint="Shown in the access review."><textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} rows={2} className={textareaCls} placeholder="e.g. Brand manager Navratna + Boroplus, approved by Head Marketing" /></Field>
            <div className="rounded-xl border border-line p-3" data-testid="access-gl-edit">
              <Field label="Excluded G/L accounts (provisional spend)" hint="For brand team members: G/Ls with provisional spend, taken out of this person's spend on every screen - report, drill-downs, trend, cost centres, Spend vs sales. Net sales are not touched.">
                <MultiSelect label="Exclude G/L" anyLabel="None" values={gls} onChange={setGls} options={glOptions} />
              </Field>
              {gls.length > 0 && <p className="num mt-1.5 text-2xs text-warn">Spend left out in the selected year and periods (all brands): {short(glCut)} of {short(totals.spend)} ({pctPlain(share(glCut, totals.spend))}).</p>}
            </div>
            <div className="rounded-xl border border-line bg-sunken/60 p-3 text-[12.5px]" data-testid="access-preview">
              <div className="mb-1 text-2xs font-bold uppercase tracking-wide text-muted">The user will see (selected year and periods)</div>
              {empty ? <span className="text-warn">Nothing picked yet.</span> : (
                <ul className="space-y-0.5">
                  <li>{cov.families} brand famil{cov.families === 1 ? 'y' : 'ies'}, {cov.brands} brand{cov.brands === 1 ? '' : 's'}</li>
                  <li className="num">A&amp;P spend {short(cov.spend)} of {short(totals.spend)} ({pctPlain(share(cov.spend, totals.spend))}){gls.length ? ' before the excluded G/Ls' : ''}</li>
                  <li className="num">Net sales {short(cov.nsv)} of {short(totals.nsv)} ({pctPlain(share(cov.nsv, totals.nsv))})</li>
                  <li className="text-muted">Not shown: other brands, non-brand spend (Misc HO / Units, IBD …), unallocated sales, company-wide exclusion amounts.</li>
                </ul>
              )}
            </div>
          </>
        )}
        {err && <Notice>{err}</Notice>}
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={busy || empty} onClick={save}>{busy ? 'Saving…' : 'Save access'}</Button>
        </div>
        <p className="text-2xs text-muted">Takes effect on the user&apos;s next screen or refresh. Written to the audit log.</p>
      </div>
    </Drawer>
  );
}
