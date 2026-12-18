'use client';
/**
 * Product-wise authorization (admin): who sees which products. Row-level access on the product hierarchy the data already
 * carries (ZNET_SALE_MASTER: ITEM_CAT > PRD_RNG brand family > PRD_TYP > PRODUCT), enforced by the server on every
 * answer - spend, drill-downs, trend, cost centres, net sales. Replaced brand access on 2026-12-17 (user decision): the
 * admin picks PRODUCTS and their category, brand family and product type come with them (shown, not typed). A whole
 * brand family or category can still be given (covers new products of it too). Brand grants saved before (product type
 * within a family) keep working exactly as before and can be converted to products in one click.
 *
 * Industry practice followed: least privilege by choice (all products until an admin narrows it, so nobody loses access
 * by surprise), grant by hierarchy node, preview of what the user will see before saving, copy access from a colleague,
 * add a person to the app with their products in one step (role User only, never Admin), every change in the audit log,
 * Excel template / upload and an access review export (recertification). Manage Access role Admin = every product.
 * Excluded G/L accounts (with chosen products, for brand team members): provisional-spend G/Ls taken out of that user's
 * spend on every screen, Spend vs sales included. Everyone else sees spend including the provisions; net sales untouched.
 */
import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, FileSpreadsheet, FilterX, Lock, Search, ShieldCheck, Unlock, Upload, UserPlus, Users, Wand2, X } from 'lucide-react';
import { api, type ApiError } from '@/lib/api';
import { useApp } from '@/lib/context';
import { writeBook, type Cell as XCell } from '@/lib/excel';
import { fmtDateTime, pctPlain, share, short } from '@/lib/format';
import type { AccessInfo, AccessOption, BrandScope } from '@/lib/types';
import { AccessUpload, downloadAccessTemplate } from './BrandAccessExcel';
import { Button, Card, Drawer, Empty, Field, Kpi, MultiSelect, Notice, Pill, Select, Skeleton, Tabs, cx, inputBase, inputCls, textareaCls } from '../ui';

const SEP = ' › ';
/** Product pills shown per user in the list (a brand manager may hold hundreds); the rest in one '+N more' pill. */
const PILLS = 12;
type U = AccessInfo['users'][number];
type Show = 'all' | 'restricted' | 'full' | 'admin';
type Picks = Pick<BrandScope, 'categories' | 'ranges' | 'products' | 'types'>;
/** Compare as the server does (access.js norm): trimmed, inner spaces collapsed, case-insensitive. */
const n = (s?: string) => (s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
const typeKey = (range?: string, type?: string) => `${n(range)}${SEP}${n(type)}`;

/**
 * What a scope covers, from the options (the same matching the server uses): a picked category counts whole; outside it,
 * every product whose brand family is picked, which is picked itself, or whose family › type is an earlier brand grant.
 */
function coverage(scope: Picks, o: AccessInfo['options']) {
  const c = new Set(scope.categories.map(n)); const r = new Set(scope.ranges.map(n)); const p = new Set((scope.products ?? []).map(n));
  const t = new Set(scope.types.map((x) => { const [a, b] = x.split(SEP); return typeKey(a, b); }));
  const products = o.products.filter((x) => c.has(n(x.category)) || r.has(n(x.range)) || p.has(n(x.value)) || t.has(typeKey(x.range, x.type)));
  const outside = products.filter((x) => !c.has(n(x.category)));
  const cats = o.categories.filter((x) => c.has(n(x.value)));
  const sum = (xs: AccessOption[], k: 'spend' | 'nsv') => xs.reduce((s, x) => s + x[k], 0);
  return { families: new Set(products.map((x) => x.range)).size, products: products.length, spend: sum(cats, 'spend') + sum(outside, 'spend'), nsv: sum(cats, 'nsv') + sum(outside, 'nsv') };
}
const scopeText = (s: BrandScope | null) => (!s ? 'All products' : [...(s.products ?? []), ...s.ranges, ...s.categories.map((x) => `${x} (category)`), ...s.types].join(', '));

export default function BrandAccess() {
  const { q, me } = useApp();
  const [info, setInfo] = useState<AccessInfo | { error: string } | null>(null);
  const [find, setFind] = useState('');
  const [show, setShow] = useState<Show>('all');
  const [edit, setEdit] = useState<U | 'new' | null>(null);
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
  const prodOf = new Map(r.options.products.map((x) => [n(x.value), x]));

  async function exportXlsx() {
    const rows: XCell[][] = [['Marketing Spend Analysis - product access review'], [`Exported ${fmtDateTime(new Date().toISOString())} by ${me.email}. Role Admin = every product. Scope = products / brand families / categories the user sees (spend and net sales).`], [],
      ['User', 'Role', 'Active', 'Access', 'Products', 'Brand families', 'Categories', 'Earlier brand grants (product type)', 'Excluded G/L (provisional spend)', 'Note', 'Last changed by', 'Last changed at'],
      ...r.users.map((u) => [u.email, u.role, u.active ? 'Yes' : 'No', u.role === 'Admin' ? 'All products (admin)' : u.scope ? 'Chosen products' : 'All products',
        u.scope?.products.join('; ') ?? '', u.scope?.ranges.join('; ') ?? '', u.scope?.categories.join('; ') ?? '', u.scope?.types.map((t) => t.replace(SEP, ' > ')).join('; ') ?? '',
        u.excludeGls.map((g) => (glName.get(g) ? `${g} ${glName.get(g)}` : g)).join('; '), u.scope?.note ?? '', u.scope?.updatedBy ?? '', u.scope?.updatedAt ? fmtDateTime(u.scope.updatedAt) : ''])];
    await writeBook(`Product-access-review-${new Date().toISOString().slice(0, 10)}.xlsx`, [{ name: 'Product access', rows, widths: [32, 8, 7, 18, 40, 28, 22, 30, 34, 30, 28, 16], freeze: { rows: 4 } }]);
  }

  return (
    <div className="space-y-3" data-testid="brand-access">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Users} label="Users with the app" value={String(r.users.length)} sub={`${r.users.filter((u) => !u.active).length} inactive in Emami Apps`} />
        <Kpi icon={ShieldCheck} label="Admins (every product)" value={String(nAdmin)} sub="Manage Access role Admin" />
        <Kpi icon={Unlock} label="Users on all products" value={String(r.users.length - nAdmin - nRestricted)} sub="no product scope set" />
        <Kpi icon={Lock} tone="good" label="Users on chosen products" value={String(nRestricted)} sub={`see only their products' spend and sales · ${nGl} with excluded G/Ls`} />
      </div>
      {msg && <Notice tone="good" onClose={() => setMsg(null)}>{msg}</Notice>}
      {r.orphans.length > 0 && <Notice tone="warn">Product access is saved for {r.orphans.length} people who no longer have the app in Manage Access ({r.orphans.slice(0, 5).join(', ')}{r.orphans.length > 5 ? ' …' : ''}). It does nothing until they get the app again.</Notice>}
      <Card title="Product-wise authorization" sub="Who sees which products (ZNET_SALE_MASTER-PRODUCT) - on every screen, drill-down, export and net sales. The server sends a user only the rows of their products; non-product spend (Misc HO / Units, IBD …) and unallocated sales are outside every product."
        bodyClass="p-0" actions={(
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" variant="primary" onClick={() => setEdit('new')} data-testid="access-add-user"><UserPlus size={13} /> Add user</Button>
            <button type="button" onClick={() => downloadAccessTemplate(r, me.email)} className="inline-flex items-center gap-1 text-2xs font-bold text-accent hover:underline" data-testid="access-template"><FileSpreadsheet size={12} /> Template (Excel)</button>
            <button type="button" onClick={() => setUpload(true)} className="inline-flex items-center gap-1 text-2xs font-bold text-accent hover:underline" data-testid="access-upload-open"><Upload size={12} /> Upload (Excel)</button>
            <button type="button" onClick={exportXlsx} className="inline-flex items-center gap-1 text-2xs font-bold text-accent hover:underline"><Download size={12} /> Access review (Excel)</button>
          </div>
        )}>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <label className={cx('flex h-8 min-w-[12rem] flex-1 items-center gap-1.5 sm:max-w-[20rem]', inputBase)}>
            <Search size={13} className="text-faint" />
            <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find user or product…" aria-label="Find user or product" className="h-full min-w-0 flex-1 bg-transparent text-xs outline-none" />
          </label>
          <Tabs<Show> label="Show" value={show} onChange={setShow} tabs={[{ id: 'all', label: 'All' }, { id: 'restricted', label: 'Chosen products' }, { id: 'full', label: 'All products' }, { id: 'admin', label: 'Admins' }]} />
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
                        {u.role === 'Admin' ? <span className="text-muted">All products (admin role)</span> : !u.scope ? <span className="text-muted">All products</span> : (
                          <div className="flex flex-wrap gap-1">
                            {u.scope.products.slice(0, PILLS).map((x) => { const h = prodOf.get(n(x)); return <Pill key={`p${x}`} title={h ? `${h.category} › ${h.range} › ${h.type}` : 'Product (no data this period)'}>{x}</Pill>; })}
                            {u.scope.products.length > PILLS && <Pill tone="accent" title={u.scope.products.slice(PILLS).join(', ')}>+{u.scope.products.length - PILLS} more products</Pill>}
                            {u.scope.ranges.map((x) => <Pill key={`r${x}`} tone="good" title="Brand family (every product of it)">{x}</Pill>)}
                            {u.scope.categories.map((x) => <Pill key={`c${x}`} tone="accent" title="Item category (everything in it)">{x}</Pill>)}
                            {u.scope.types.map((x) => <Pill key={`t${x}`} title="Earlier brand grant: product type within its brand family">{x.split(SEP)[1]} <span className="text-faint">({x.split(SEP)[0]}, type)</span></Pill>)}
                            {u.scope.note && <span className="w-full text-2xs text-muted">{u.scope.note}</span>}
                          </div>
                        )}
                      </td>
                      <td className="num whitespace-nowrap px-2 py-2 text-right text-2xs">{cov ? <>{pctPlain(share(cov.spend, totals.spend))} / {pctPlain(share(cov.nsv, totals.nsv))}<div className="text-faint">{cov.families} famil{cov.families === 1 ? 'y' : 'ies'} · {cov.products} product{cov.products === 1 ? '' : 's'}</div></> : <span className="text-muted">100% / 100%</span>}</td>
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
      <p className="px-1 text-2xs text-muted">Pick the products; their category, brand family and product type come with them. A brand family covers every product in it, also new ones; a category covers its families. Lists come from the spend and net sales of the selected year and periods. <b>Add user</b> gives a person the app (role User, never Admin) with their products in one step - a company address without an Emami Apps login also gets the login. For many users at once: download the template (prefilled with everyone&apos;s access), edit it, upload it - checked before anything is saved. Excluded G/L accounts (provisional spend) go with chosen products: taken out of that brand team member&apos;s spend on every screen, Spend vs sales included. Everyone else sees spend including the provisions; net sales are not touched.</p>
      <AccessUpload open={upload} info={r} onClose={() => setUpload(false)} onDone={(m) => { setUpload(false); setMsg(m); load(); }} />
      {edit && <EditScope user={edit === 'new' ? null : edit} info={r} totals={totals} onClose={() => setEdit(null)} onSaved={(m) => { setEdit(null); setMsg(m); load(); }} />}
    </div>
  );
}

/** Edit a user's products - or add a person (user = null): e-mail, names (for a new login), then the same choices. */
function EditScope({ user, info, totals, onClose, onSaved }: { user: U | null; info: AccessInfo; totals: { spend: number; nsv: number }; onClose: () => void; onSaved: (msg: string) => void }) {
  const adding = !user;
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mode, setMode] = useState<'all' | 'some'>(user?.scope || adding ? 'some' : 'all');
  const [products, setProducts] = useState<string[]>(user?.scope?.products ?? []);
  const [cats, setCats] = useState<string[]>(user?.scope?.categories ?? []);
  const [ranges, setRanges] = useState<string[]>(user?.scope?.ranges ?? []);
  const [types, setTypes] = useState<string[]>(user?.scope?.types ?? []);
  const [wide, setWide] = useState((user?.scope?.categories.length ?? 0) + (user?.scope?.ranges.length ?? 0) > 0);
  const [note, setNote] = useState(user?.scope?.note ?? '');
  const [gls, setGls] = useState<string[]>(user?.excludeGls ?? []);
  const [from, setFrom] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const o = info.options;
  const prodOf = useMemo(() => new Map(o.products.map((x) => [n(x.value), x])), [o.products]);
  const glOptions = [...o.gls.map((g) => ({ value: g.value, label: `${g.value} · ${g.name || 'G/L'}${g.header ? ` · ${g.header}` : ''}` })), ...gls.filter((g) => !o.gls.some((x) => x.value === g)).map((g) => ({ value: g, label: `${g} (no postings this period)` }))];
  const glCut = o.gls.filter((g) => gls.includes(g.value)).reduce((s, g) => s + g.spend, 0);
  // Offer the values in the data plus any saved value no longer in it (kept, so a save never drops it silently).
  const opts = (list: AccessOption[], saved: string[], label: (x: AccessOption) => string) => [...list.map((x) => ({ value: x.value, label: label(x) })), ...saved.filter((v) => !list.some((x) => x.value === v)).map((v) => ({ value: v, label: `${v} (no data this period)` }))];
  const prodOptions = opts(o.products, products, (x) => `${x.value} · ${x.range}${x.type ? ` › ${x.type}` : ''}`);
  const famOptions = opts(cats.length ? o.ranges.filter((x) => !cats.includes(x.category ?? '')) : o.ranges, ranges, (x) => `${x.value}${x.category ? ` · ${x.category}` : ''}`);
  const cov = coverage({ categories: cats, ranges, products, types }, o);
  const empty = mode === 'some' && !cats.length && !ranges.length && !products.length && !types.length;
  const others = info.users.filter((u) => u.scope && u.email !== user?.email);
  const emailOk = !adding || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const exists = adding && info.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  // Products of the earlier brand grants (product type within a family), for "convert to products".
  const typeProducts = (ts: string[]) => { const k = new Set(ts.map((x) => { const [a, b] = x.split(SEP); return typeKey(a, b); })); return o.products.filter((x) => k.has(typeKey(x.range, x.type))).map((x) => x.value); };

  async function save() {
    setBusy(true); setErr(null);
    try {
      const some = mode === 'some';
      const scope = some ? { categories: cats, ranges, products, types, note } : null;
      const g = some ? gls : [];
      const what = [...products, ...ranges, ...cats, ...types.map((t) => t.split(SEP)[1])].join(', ');
      const glText = some && gls.length ? ` Spend without G/L ${gls.join(', ')}.` : '';
      if (!user) {
        const res = await api.addAccessUser({ email: email.trim(), firstName, lastName, scope, excludeGls: g });
        onSaved(`${res.email} added to Marketing Spend Analysis (role User${res.createdLogin ? ', new Emami Apps login' : ''}) - sees ${some ? `only: ${what}` : 'all products'}.${glText}`);
      } else {
        await api.saveAccess(user.email, scope, g);
        onSaved((some ? `${user.email} now sees only: ${what}.` : `${user.email} now sees all products.`) + glText);
      }
    } catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  }

  return (
    <Drawer open onClose={onClose} width={680} title={<div><div className="text-2xs font-bold uppercase tracking-wide text-muted">{adding ? 'Add user · product access' : 'Product access'}</div><div className="text-base font-extrabold">{user ? user.email : 'New user for Marketing Spend Analysis'}</div></div>}>
      <div className="space-y-4" data-testid="access-edit">
        {adding && (
          <div className="space-y-2 rounded-xl border border-line p-3" data-testid="access-new-user">
            <Field label="E-mail" required hint="Gets the app as role User. Admins are set in Admin Center (Manage Access)."><input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="name@emamigroup.com" aria-label="New user e-mail" /></Field>
            {exists && <p className="text-2xs text-warn">This person already has the app - close and use Edit in the list.</p>}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Field label="First name" hint="Only for a person without an Emami Apps login."><input value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={60} className={inputCls} aria-label="First name" /></Field>
              <Field label="Last name"><input value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={60} className={inputCls} aria-label="Last name" /></Field>
            </div>
            <p className="text-2xs text-muted">No login yet: created for company addresses ({(info.newLoginDomains ?? ['emamigroup.com']).join(', ')}) as in Admin Center (Viewer); other addresses are added in Admin Center first.</p>
          </div>
        )}
        <Tabs<'all' | 'some'> label="Access" value={mode} onChange={setMode} tabs={[{ id: 'all', label: 'All products' }, { id: 'some', label: 'Chosen products only' }]} />
        {mode === 'all' ? <p className="text-[13px] text-muted">The user sees every product, non-product spend and all net sales - spend including provisional G/Ls.</p> : (
          <>
            {others.length > 0 && (
              <div className="flex items-end gap-2">
                <Select label="Copy access from" value={from} onChange={setFrom} options={[{ value: '', label: 'Pick a colleague…' }, ...others.map((u) => ({ value: u.email, label: u.email }))]} className="flex-1" />
                <Button size="sm" disabled={!from} onClick={() => { const s = others.find((u) => u.email === from)?.scope; if (s) { setProducts(s.products); setCats(s.categories); setRanges(s.ranges); setTypes(s.types); setWide(s.categories.length + s.ranges.length > 0); } }}><Copy size={13} /> Copy</Button>
              </div>
            )}
            <div data-testid="product-access">
              <Field label="Products (ZNET_SALE_MASTER-PRODUCT)" hint="Pick the products; category, brand family and product type are assigned automatically."><MultiSelect label="Product" anyLabel="None" values={products} onChange={setProducts} options={prodOptions} /></Field>
            </div>
            {products.length > 0 && (
              <div className="scroll-thin max-h-48 overflow-auto rounded-xl border border-line" data-testid="access-derived">
                <table className="w-full text-left text-2xs">
                  <thead className="sticky top-0 bg-panel"><tr className="border-b border-line uppercase tracking-wide text-muted"><th className="px-2 py-1">Product</th><th className="px-2 py-1">Category (ITEM_CAT)</th><th className="px-2 py-1">Brand family (PRD_RNG)</th><th className="px-2 py-1">Product type (PRD_TYP)</th><th /></tr></thead>
                  <tbody className="divide-y divide-line">
                    {products.map((p) => { const h = prodOf.get(n(p)); return (
                      <tr key={p}>
                        <td className="px-2 py-1 font-semibold">{p}</td>
                        <td className="px-2 py-1">{h?.category || '–'}</td><td className="px-2 py-1">{h?.range || '–'}</td>
                        <td className="px-2 py-1">{h?.type || '–'}{h?.paths ? <span className="text-warn" title="This product sits under more than one family / type in ZNET_SALE_MASTER"> (+{h.paths - 1})</span> : null}{!h && <span className="text-faint"> no data this period</span>}</td>
                        <td className="px-1 text-right"><button type="button" aria-label={`Remove ${p}`} className="text-faint hover:text-bad" onClick={() => setProducts(products.filter((x) => x !== p))}><X size={12} /></button></td>
                      </tr>
                    ); })}
                  </tbody>
                </table>
              </div>
            )}
            {types.length > 0 && (
              <div className="rounded-xl border border-warn/30 p-3 text-2xs" data-testid="access-types">
                <div className="mb-1 font-bold text-warn">Earlier brand grants (product type within its brand family) - still in force</div>
                <div className="flex flex-wrap gap-1">{types.map((t) => <Pill key={t}>{t.split(SEP)[1]} <span className="text-faint">({t.split(SEP)[0]})</span> <button type="button" aria-label={`Remove ${t}`} className="ml-0.5 hover:text-bad" onClick={() => setTypes(types.filter((x) => x !== t))}><X size={10} /></button></Pill>)}</div>
                <Button size="sm" className="mt-2" onClick={() => { setProducts([...new Set([...products, ...typeProducts(types)])]); setTypes([]); }}><Wand2 size={12} /> Convert to products</Button>
                <span className="ml-2 text-muted">= the products under them today ({typeProducts(types).length}).</span>
              </div>
            )}
            <details open={wide} onToggle={(e) => setWide((e.target as HTMLDetailsElement).open)} className="rounded-xl border border-line p-3">
              <summary className="cursor-pointer text-xs font-bold">Whole brand families or categories (optional - new products included)</summary>
              <div className="mt-2 space-y-3">
                <Field label="Brand families (PRD_RNG)" hint="e.g. Navratna Oil: every product of the family, new ones included."><MultiSelect label="Brand family" anyLabel="None" values={ranges} onChange={setRanges} options={famOptions} /></Field>
                <Field label="Item categories (ITEM_CAT)" hint="Everything in the category: all its families and products."><MultiSelect label="Category" anyLabel="None" values={cats} onChange={setCats} options={opts(o.categories, cats, (x) => x.value)} /></Field>
              </div>
            </details>
            <Field label="Note (why, approved by)" hint="Shown in the access review."><textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} rows={2} className={textareaCls} placeholder="e.g. Brand manager Navratna + Boroplus, approved by Head Marketing" /></Field>
            <div className="rounded-xl border border-line p-3" data-testid="access-gl-edit">
              <Field label="Excluded G/L accounts (provisional spend)" hint="For brand team members: G/Ls with provisional spend, taken out of this person's spend on every screen - report, drill-downs, trend, cost centres, Spend vs sales. Net sales are not touched.">
                <MultiSelect label="Exclude G/L" anyLabel="None" values={gls} onChange={setGls} options={glOptions} />
              </Field>
              {gls.length > 0 && <p className="num mt-1.5 text-2xs text-warn">Spend left out in the selected year and periods (all products): {short(glCut)} of {short(totals.spend)} ({pctPlain(share(glCut, totals.spend))}).</p>}
            </div>
            <div className="rounded-xl border border-line bg-sunken/60 p-3 text-[12.5px]" data-testid="access-preview">
              <div className="mb-1 text-2xs font-bold uppercase tracking-wide text-muted">The user will see (selected year and periods)</div>
              {empty ? <span className="text-warn">Nothing picked yet.</span> : (
                <ul className="space-y-0.5">
                  <li>{cov.products} product{cov.products === 1 ? '' : 's'} in {cov.families} brand famil{cov.families === 1 ? 'y' : 'ies'}</li>
                  <li className="num">A&amp;P spend {short(cov.spend)} of {short(totals.spend)} ({pctPlain(share(cov.spend, totals.spend))}){gls.length ? ' before the excluded G/Ls' : ''}</li>
                  <li className="num">Net sales {short(cov.nsv)} of {short(totals.nsv)} ({pctPlain(share(cov.nsv, totals.nsv))})</li>
                  <li className="text-muted">Not shown: other products, non-product spend (Misc HO / Units, IBD …), unallocated sales, company-wide exclusion amounts.</li>
                </ul>
              )}
            </div>
          </>
        )}
        {err && <Notice>{err}</Notice>}
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={busy || empty || !emailOk || exists || (adding && !email.trim())} onClick={save}>{busy ? 'Saving…' : adding ? 'Add user' : 'Save access'}</Button>
        </div>
        <p className="text-2xs text-muted">Takes effect on the user&apos;s next screen or refresh. Written to the audit log.</p>
      </div>
    </Drawer>
  );
}
