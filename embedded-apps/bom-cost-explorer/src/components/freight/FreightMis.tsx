'use client';
/**
 * Freight analysis > MIS: the management Transport MIS (mode-wise and category-wise freight spend, consignments, Air / Train vs standard,
 * diesel rates) for one month and the financial year to date, from the freight postings already loaded. Excel download, and a mail
 * the person writes (To, Cc, subject, body) and sends with one click - nothing is mailed without that click.
 * Figures: lib/freight/mis.ts. Material groups: MatGrpSet. Mail: hub backend /me/freight-mis/send.
 */
import { Fragment, useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Mail, Send } from 'lucide-react';
import type Decimal from 'decimal.js';
import { Button, Card, Field, Modal, Stat, cx, inputCls } from '../ui';
import type { FreightRow } from '@/lib/sap/fields';
import type { Component, DateRange } from '@/lib/freight/analysis';
import { MIS_CATEGORIES, buildMis, buildYearly, categoryOf, fyStart, lakhs, misMonths, monthLabel, type MatGroup, type MisCategory } from '@/lib/freight/mis';
import { DEFAULT_DIESEL, dieselAverage, dieselRowsOf, downloadBuffer, fetchDieselMonthly, fetchMatGroups, misTables, misWorkbook, parseEmails, sendMisMail, toBase64, type DieselMonthly, type DieselRow, type Table } from '@/lib/freight/misReport';

const th = 'sticky top-0 whitespace-nowrap bg-sunken px-2 py-1.5 text-left text-[10px] font-bold uppercase tracking-wide text-muted';
const td = 'whitespace-nowrap px-2 py-1';
const tdN = `${td} num text-right`;

const store = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
const K_DIESEL = 'freight-mis:diesel-by-month', K_MAP = 'freight-mis:category-map', K_MAIL = 'freight-mis:mail';

function MisTable({ t, bars }: { t: Table; bars?: boolean }) {
  return (
    <Card title={<span className="text-sm">{t.title}</span>} bodyClass="p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-xs leading-tight">
          <thead><tr>{t.head.map((h, i) => <th key={i} className={cx(th, i > 0 && 'text-right')}>{h}</th>)}{bars && <th className={th} aria-label="Share" />}</tr></thead>
          <tbody>
            {t.rows.map((r, ri) => (
              <tr key={ri} className="border-t border-line/60">
                {r.map((c, i) => <td key={i} className={i ? tdN : cx(td, 'font-semibold')}>{c || '—'}</td>)}
                {bars && <td className={cx(td, 'w-32')}><div className="h-2 rounded bg-sunken"><div className="h-2 rounded bg-accent" style={{ width: r[2] || '0%' }} /></div></td>}
              </tr>
            ))}
            {t.foot && <tr className="border-t-2 border-line font-bold">{t.foot.map((c, i) => <td key={i} className={i ? tdN : td}>{c}</td>)}{bars && <td />}</tr>}
          </tbody>
        </table>
      </div>
      {t.note && <p className="px-3 py-2 text-xs text-muted">{t.note}</p>}
    </Card>
  );
}

export default function FreightMis({ rows: allRows, components, plant: screenPlant, loaded }: { rows: FreightRow[]; components: Component[]; plant: string; loaded: DateRange }) {
  // Selection: vendor (the vendor of the freight invoice of the PO line), plant and material code narrow every figure of the MIS
  const [vendor, setVendor] = useState(''), [selPlant, setSelPlant] = useState(''), [matCode, setMatCode] = useState('');
  const plant = selPlant || screenPlant;
  const vendors = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of allRows) { const v = String(r.Lifnr ?? '').trim().replace(/^0+(?=\d)/, ''); if (v && String(r.Vgabe ?? '').trim() !== '1' && !m.has(v)) m.set(v, String(r.Name1 ?? '').trim()); }
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
  }, [allRows]);
  const plantsList = useMemo(() => [...new Set(components.map((c) => c.plant))].sort(), [components]);
  const rows = useMemo(() => {
    const code = matCode.trim().toUpperCase().replace(/^0+(?=\d)/, '');
    const lineOf = (r: FreightRow) => [r.Plant, String(r.Material ?? '').trim(), r.Purchasedocument, r.Purchaseline, r.Conditiontype].map((x) => String(x ?? '').trim()).join('|');
    const ofVendor = vendor ? new Set(allRows.filter((r) => String(r.Lifnr ?? '').trim().replace(/^0+(?=\d)/, '') === vendor && String(r.Vgabe ?? '').trim() !== '1').map(lineOf)) : null;
    return allRows.filter((r) => (!code || String(r.Material ?? '').trim().replace(/^0+(?=\d)/, '').toUpperCase().includes(code)) && (!ofVendor || ofVendor.has(lineOf(r))));
  }, [allRows, vendor, matCode]);
  const months = useMemo(() => misMonths(allRows), [allRows]);
  const [month, setMonth] = useState('');
  const [yearBasis, setYearBasis] = useState<'fy' | 'ytd'>('ytd');
  useEffect(() => { if (!month || !months.includes(month)) setMonth(months[0] ?? ''); }, [months, month]);

  // material groups of the materials with freight (MatGrpSet)
  const [groups, setGroups] = useState<Map<string, MatGroup>>(new Map());
  const [grpState, setGrpState] = useState<{ busy: boolean; error: string }>({ busy: false, error: '' });
  const materials = useMemo(() => Array.from(new Set(rows.map((r) => String(r.Material ?? '').trim()).filter(Boolean))).sort(), [rows]);
  useEffect(() => {
    if (!materials.length) return;
    const ac = new AbortController();
    setGrpState({ busy: true, error: '' });
    fetchMatGroups(materials, ac.signal).then((g) => { if (!ac.signal.aborted) { setGroups(g); setGrpState({ busy: false, error: '' }); } })
      .catch((e: unknown) => { if (!ac.signal.aborted) setGrpState({ busy: false, error: e instanceof Error ? e.message : String(e) }); });
    return () => ac.abort();
  }, [materials]);

  const [overrides, setOverrides] = useState<Record<string, MisCategory>>(() => store.get(K_MAP, {}));
  // Diesel: the monthly average of PPAC's daily prices (hub backend); a value the person changes is kept for that month (this browser)
  const [dieselManual, setDieselManual] = useState<Record<string, DieselRow[]>>(() => store.get(K_DIESEL, {}));
  const [ppac, setPpac] = useState<{ month: string; data: DieselMonthly | null; busy: boolean; error: string }>({ month: '', data: null, busy: false, error: '' });
  useEffect(() => {
    if (!month) return;
    const ac = new AbortController();
    setPpac({ month, data: null, busy: true, error: '' });
    fetchDieselMonthly(month, ac.signal).then((data) => { if (!ac.signal.aborted) setPpac({ month, data, busy: false, error: '' }); })
      .catch((e: unknown) => { if (!ac.signal.aborted) setPpac({ month, data: null, busy: false, error: e instanceof Error ? e.message : String(e) }); });
    return () => ac.abort();
  }, [month]);
  const ppacRows = ppac.month === month && ppac.data && ppac.data.cities.some((c) => c.average) ? dieselRowsOf(ppac.data) : null;
  const dieselOwn = !!dieselManual[month];
  const diesel: DieselRow[] = dieselManual[month] ?? ppacRows ?? DEFAULT_DIESEL;
  const setDiesel = (rows: DieselRow[]) => setDieselManual((m) => ({ ...m, [month]: rows }));
  const useppac = () => setDieselManual((m) => { const n = { ...m }; delete n[month]; return n; });
  const ppacInfo = ppac.data && ppacRows ? (() => {
    const c = ppac.data.cities.find((x) => x.average);
    const posted = ppac.data.source.posted ? ppac.data.source.posted.split('-').reverse().join('.') : '';
    return `Monthly average of PPAC's daily retail price of diesel (IOC), ${c?.days ?? 0} day(s)${c?.partial && c.to ? ` up to ${c.to.split('-').reverse().join('.')}` : ''}${posted ? `, PPAC table of ${posted}` : ''}.`;
  })() : '';
  const dieselNote = dieselOwn ? 'Diesel rates typed in the Costing Cockpit.' : ppacInfo || undefined;
  useEffect(() => store.set(K_MAP, overrides), [overrides]);
  useEffect(() => store.set(K_DIESEL, dieselManual), [dieselManual]);

  const mis = useMemo(() => (month ? buildMis({ rows, components, groups, month, overrides, plant }) : null), [rows, components, groups, month, overrides, plant]);
  const tables = useMemo(() => (mis ? misTables(mis, diesel, dieselNote) : []), [mis, diesel, dieselNote]);
  const yearly = useMemo(() => (month ? buildYearly({ rows, components, groups, month, overrides, plant, basis: yearBasis, loaded }) : null), [rows, components, groups, month, overrides, plant, yearBasis, loaded]);
  const ytdPartial = mis ? loaded.from > mis.ytdFrom : false;
  const usedGroups = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of groups.values()) if (g.matkl) m.set(g.matkl, g.wgbez);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [groups]);

  const params = (): [string, string][] => [
    ['Report', 'Freight MIS: actual freight (invoice postings, net of debit and credit) by SAP transport mode and category, consignments, Air / Train vs standard'],
    ['Month', mis ? monthLabel(mis.month) : ''], ['Year to date', mis ? `${mis.ytdFrom} to ${mis.to}` : ''], ['Unit', 'Rs lakhs (consignments: number of freight invoices)'],
    ['Plant', plant || 'All plants of the analysis'], ['Data loaded', `${loaded.from} to ${loaded.to}${ytdPartial ? ' (year to date is partial)' : ''}`],
    ['Mode', 'RBKP-ZTMODE of the freight invoice (FreightRowSet Ztmode)'], ['Category', 'Material group (MARA-MATKL) mapped to the MIS categories; see Category mapping'],
    ['Actual vs standard', 'PO lines with an invoice in the period: actual in the period vs the goods receipt (standard) freight of the same lines'],
    ['Diesel rate', dieselNote ?? 'Typed in the Costing Cockpit'],
  ];
  const fileName = () => `freight-mis-${mis?.month ?? ''}.xlsx`;
  const doExcel = async () => { if (mis) downloadBuffer(await misWorkbook(mis, diesel, groups, overrides, params(), dieselNote), fileName()); };

  const [mailOpen, setMailOpen] = useState(false);

  if (!months.length) return <Card><p className="text-sm text-muted">No actual freight (invoice) posting in the loaded data, so there is no MIS to show. Run the analysis for the months you need.</p></Card>;
  if (!mis) return null;
  const mon = monthLabel(mis.month);

  const filtered = !!(vendor || selPlant || matCode.trim());
  const yoy = (a: Decimal, b: Decimal) => (b.isZero() ? '' : `${a.minus(b).div(b.abs()).times(100).toFixed(1)}%`);

  return (
    <div className="space-y-3">
      <Card title={<span className="text-sm">Selection</span>}>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Vendor">{(id) => (
            <select id={id} className={cx(inputCls, 'w-64')} value={vendor} onChange={(e) => setVendor(e.target.value)}>
              <option value="">All vendors ({vendors.length})</option>
              {vendors.map(([v, n]) => <option key={v} value={v}>{v} {n}</option>)}
            </select>
          )}</Field>
          <Field label="Plant">{(id) => (
            <select id={id} className={cx(inputCls, 'w-36')} value={selPlant} onChange={(e) => setSelPlant(e.target.value)}>
              <option value="">{screenPlant ? `Screen plant (${screenPlant})` : `All plants (${plantsList.length})`}</option>
              {plantsList.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          )}</Field>
          <Field label="Material code">{(id) => <input id={id} className={cx(inputCls, 'w-44')} placeholder="e.g. 151001693" value={matCode} onChange={(e) => setMatCode(e.target.value)} />}</Field>
          {filtered && <Button size="sm" variant="ghost" onClick={() => { setVendor(''); setSelPlant(''); setMatCode(''); }}>Clear selection</Button>}
        </div>
        <p className="mt-2 text-xs text-muted">The MIS below (month, year to date, year wise comparison, mail and Excel) covers only what is selected here. Vendor = the vendor of the freight invoice of the PO line.</p>
      </Card>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Month">{(id) => (
          <select id={id} className={cx(inputCls, 'w-36')} value={month} onChange={(e) => setMonth(e.target.value)}>
            {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        )}</Field>
        <span className="pb-2 text-xs text-muted">Rs lakhs · year to date {mis.ytdFrom} to {mis.to}{plant ? ` · plant ${plant}` : ''}</span>
        <div className="ml-auto flex gap-2 pb-0.5">
          <Button size="sm" onClick={() => void doExcel()}><FileSpreadsheet size={14} /> Excel</Button>
          <Button size="sm" variant="primary" onClick={() => setMailOpen(true)}><Mail size={14} /> Mail MIS</Button>
        </div>
      </div>
      {ytdPartial && <p className="rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-xs">The loaded data starts on {loaded.from}, after the year start {fyStart(mis.month)}: the year-to-date figures cover only {loaded.from} to {mis.to}. Run the analysis from {fyStart(mis.month)} for a full year to date.</p>}
      {grpState.error && <p className="rounded-lg border border-bad/40 bg-bad/10 px-3 py-2 text-xs">Material groups could not be read ({grpState.error}): every material counts as OTHERS until SAP has MatGrpSet.</p>}
      {grpState.busy && <p className="text-xs text-muted">Reading material groups…</p>}
      {!grpState.busy && !grpState.error && mis.noGroup > 0 && <p className="text-xs text-muted">{mis.noGroup} material(s) have no material group in SAP and count as OTHERS.</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={`FREIGHT SPEND ${mon.toUpperCase()}`} value={lakhs(mis.total.month)} sub="Rs lakhs, actual" />
        <Stat label="FREIGHT SPEND YTD" value={lakhs(mis.total.ytd)} sub={`Rs lakhs, ${mis.ytdFrom} to ${mis.to}`} />
        <Stat label={`CONSIGNMENTS ${mon.toUpperCase()}`} value={mis.consignmentTotal.month} sub="freight invoices" />
        <Stat label="CONSIGNMENTS YTD" value={mis.consignmentTotal.ytd} sub="freight invoices" />
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        {tables.slice(0, 3).map((t) => <MisTable key={t.title} t={t} bars />)}
        {tables.slice(3).filter((t) => !t.title.startsWith('Diesel')).map((t) => <MisTable key={t.title} t={t} />)}
      </div>

      {yearly && yearly.years.length > 0 && (
        <Card title={<span className="text-sm">Year wise comparison (Rs lakhs) - {yearly.periodNote}</span>} actions={
          <div className="flex gap-1 text-xs">
            {(['ytd', 'fy'] as const).map((b) => <button key={b} type="button" className={cx('rounded-lg border px-2 py-1 font-semibold', yearBasis === b ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted')} onClick={() => setYearBasis(b)}>{b === 'ytd' ? `April to ${monthLabel(mis.month).split("'")[0]}` : 'Full year'}</button>)}
          </div>} bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs leading-tight">
              <thead>
                <tr><th className={th}>Mode / category</th>{yearly.years.map((y) => <th key={y.key} className={cx(th, 'text-right')} title={y.partial ? 'The loaded data does not cover all of this period' : undefined}>{y.label}{y.partial ? ' *' : ''}</th>)}{yearly.years.length > 1 && <th className={cx(th, 'text-right')}>Change vs previous year</th>}</tr>
              </thead>
              <tbody>
                {([['By mode', yearly.byMode], ['By category', yearly.byCategory]] as const).map(([title, list]) => (
                  <Fragment key={title}>
                    <tr className="bg-sunken/60"><td colSpan={yearly.years.length + 2} className="px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-muted">{title}</td></tr>
                    {list.map((r) => (
                      <tr key={r.key} className="border-t border-line/60"><td className={td}>{r.label}</td>{r.values.map((v, i) => <td key={i} className={tdN}>{lakhs(v)}</td>)}
                        {yearly.years.length > 1 && <td className={tdN}>{yoy(r.values[r.values.length - 1], r.values[r.values.length - 2]) || '—'}</td>}</tr>
                    ))}
                  </Fragment>
                ))}
                <tr className="border-t-2 border-line font-bold"><td className={td}>Total freight spend</td>{yearly.total.map((v, i) => <td key={i} className={tdN}>{lakhs(v)}</td>)}{yearly.years.length > 1 && <td className={tdN}>{yoy(yearly.total[yearly.total.length - 1], yearly.total[yearly.total.length - 2]) || '—'}</td>}</tr>
                <tr className="border-t border-line"><td className={td}>Consignments (freight invoices)</td>{yearly.consignments.map((n, i) => <td key={i} className={tdN}>{n}</td>)}{yearly.years.length > 1 && <td className={tdN}>{yearly.consignments[yearly.consignments.length - 2] ? `${(((yearly.consignments[yearly.consignments.length - 1] - yearly.consignments[yearly.consignments.length - 2]) / yearly.consignments[yearly.consignments.length - 2]) * 100).toFixed(1)}%` : '—'}</td>}</tr>
              </tbody>
            </table>
          </div>
          {yearly.years.some((y) => y.partial) && <p className="px-3 py-2 text-xs text-muted">* The loaded data (PO dates {loaded.from} to {loaded.to}) does not cover this whole period, so the figure is partial. Run the analysis for earlier PO dates to complete the earlier years.</p>}
        </Card>
      )}

      <div className="grid gap-3 xl:grid-cols-2">
        <Card title={<span className="text-sm">Diesel rate trend ({mon}) - monthly average, Rs / litre</span>}>
          <div className="space-y-1.5">
            <p className="text-xs text-muted">
              {ppac.busy ? 'Reading the PPAC diesel prices…'
                : dieselOwn ? <>Changed by you for {mon}. <button type="button" className="text-accent underline-offset-2 hover:underline" onClick={useppac}>Use the PPAC averages</button></>
                : ppacInfo ? <>{ppacInfo}{ppac.data?.source.url && <> <a className="text-accent underline-offset-2 hover:underline" href={ppac.data.source.url} target="_blank" rel="noreferrer noopener">Source</a></>}</>
                : ppac.error ? <span className="text-bad">PPAC prices could not be read ({ppac.error}); type the rates.</span>
                : `PPAC has no diesel price for ${mon} yet; type the rates.`}
              {ppac.data?.warning && <span className="block text-warn">{ppac.data.warning}</span>}
            </p>
            {diesel.map((d, i) => (
              <div key={i} className="flex gap-2">
                <input aria-label="City" className={cx(inputCls, 'w-40')} value={d.city} onChange={(e) => setDiesel(diesel.map((x, j) => (j === i ? { ...x, city: e.target.value } : x)))} />
                <input aria-label={`Diesel rate ${d.city}`} className={cx(inputCls, 'w-28 text-right')} inputMode="decimal" placeholder="Rs / litre" value={d.rate} onChange={(e) => setDiesel(diesel.map((x, j) => (j === i ? { ...x, rate: e.target.value.replace(/[^0-9.]/g, '') } : x)))} />
                <Button size="sm" variant="ghost" onClick={() => setDiesel(diesel.filter((_, j) => j !== i))} aria-label={`Remove ${d.city}`}>×</Button>
              </div>
            ))}
            <div className="flex items-center gap-3 pt-1 text-xs">
              <Button size="sm" variant="ghost" onClick={() => setDiesel([...diesel, { city: '', rate: '' }])}>+ City</Button>
              <span className="text-muted">Average: <b className="num">{dieselAverage(diesel) || '—'}</b></span>
            </div>
          </div>
        </Card>
        <Card title={<span className="text-sm">Category mapping (material group → MIS category)</span>}>
          {!usedGroups.length ? <p className="text-xs text-muted">No material group read yet.</p> : (
            <div className="max-h-64 overflow-auto">
              <table className="w-full text-xs">
                <thead><tr><th className={th}>Group</th><th className={th}>Text</th><th className={th}>Category</th></tr></thead>
                <tbody>
                  {usedGroups.map(([g, text]) => (
                    <tr key={g} className="border-t border-line/60">
                      <td className={cx(td, 'font-mono')}>{g}</td><td className={td}>{text}</td>
                      <td className={td}>
                        <select aria-label={`Category of group ${g}`} className={cx(inputCls, 'h-7 w-32 py-0 text-xs', overrides[g] && 'border-accent')} value={categoryOf(g, overrides)} onChange={(e) => setOverrides({ ...overrides, [g]: e.target.value as MisCategory })}>
                          {MIS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {Object.keys(overrides).length > 0 && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setOverrides({})}>Reset to default mapping</Button>}
        </Card>
      </div>
      <p className="text-xs text-faint">
        Mode is the transport mode on the freight invoice in SAP (RBKP-ZTMODE: Rail Express, Rail Cargo / Parcel, Road FTL / PTL / Container, Courier Air / Surface, Local).
        SAP has no separate Tanker / Rail-tanker mode and no normal-train rate, so the Tanker split and the Rajdhani / Duranto vs normal train comparison are not in this MIS.
        Consignments = freight invoice documents. Train = Rail Express + Rail Cargo / Parcel.
      </p>
      <MailDialog open={mailOpen} onClose={() => setMailOpen(false)} mon={mon} tables={tables} build={() => misWorkbook(mis, diesel, groups, overrides, params(), dieselNote)} fileName={fileName()} />
    </div>
  );
}

function MailDialog({ open, onClose, mon, tables, build, fileName }: { open: boolean; onClose: () => void; mon: string; tables: Table[]; build: () => Promise<ArrayBuffer>; fileName: string }) {
  const saved = store.get<{ to: string; cc: string }>(K_MAIL, { to: '', cc: '' });
  const [to, setTo] = useState(saved.to);
  const [cc, setCc] = useState(saved.cc);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attach, setAttach] = useState(true);
  const [state, setState] = useState<{ busy: boolean; error: string; done: string }>({ busy: false, error: '', done: '' });
  useEffect(() => {
    if (!open) return;
    setSubject(`Transport MIS - ${mon} (Major movement of RM / PM)`);
    setBody(`Dear Sir,\n\nPlease find below the Transport MIS for the month - ${mon} - (major movement of RM / PM) for your kind perusal.\n\nKindly revert for any observation / correction.\n\nRegards`);
    setState({ busy: false, error: '', done: '' });
  }, [open, mon]);
  const t = parseEmails(to), c = parseEmails(cc);
  const problem = !t.ok.length ? 'Give at least one recipient.' : t.bad.length || c.bad.length ? `Not an e-mail address: ${[...t.bad, ...c.bad].join(', ')}` : t.ok.length + c.ok.length > 50 ? 'At most 50 recipients.' : !subject.trim() ? 'Give a subject.' : '';
  const send = async () => {
    if (problem) return;
    setState({ busy: true, error: '', done: '' });
    try {
      const attachment = attach ? { filename: fileName, content: toBase64(await build()) } : undefined;
      await sendMisMail({ to: t.ok, cc: c.ok, subject: subject.trim(), body, tables, attachment });
      store.set(K_MAIL, { to, cc });
      setState({ busy: false, error: '', done: `Sent to ${t.ok.length + c.ok.length} recipient(s).` });
    } catch (e) {
      setState({ busy: false, error: e instanceof Error ? e.message : String(e), done: '' });
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={`Mail the Transport MIS - ${mon}`}
      footer={<>
        <Button size="sm" variant="ghost" onClick={onClose}>{state.done ? 'Close' : 'Cancel'}</Button>
        <Button size="sm" variant="primary" onClick={() => void send()} disabled={!!problem || state.busy || !!state.done}><Send size={14} /> {state.busy ? 'Sending…' : 'Send'}</Button>
      </>}>
      <div className="space-y-3">
        <Field label="To" hint="Separate addresses with ; or ,">{(id) => <input id={id} className={cx(inputCls, 'w-full')} value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@emamigroup.com; ..." />}</Field>
        <Field label="Cc">{(id) => <input id={id} className={cx(inputCls, 'w-full')} value={cc} onChange={(e) => setCc(e.target.value)} />}</Field>
        <Field label="Subject">{(id) => <input id={id} className={cx(inputCls, 'w-full')} value={subject} onChange={(e) => setSubject(e.target.value)} />}</Field>
        <Field label="Mail body" hint="The MIS tables are added below your text">{(id) => <textarea id={id} rows={7} className={cx(inputCls, 'h-auto w-full py-2')} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} /> Attach the Excel ({fileName})</label>
        <p className="text-xs text-muted">{tables.length} table(s) go in the mail: {tables.map((x) => x.title.replace(/ \(Rs lakhs\)$/, '')).join('; ')}. The mail is sent from the Emami Apps mailbox with you as the reply-to.</p>
        {problem && (to || cc) && <p className="text-xs text-bad">{problem}</p>}
        {state.error && <p className="text-xs text-bad" role="alert">{state.error}</p>}
        {state.done && <p className="text-xs text-good" role="status">{state.done}</p>}
      </div>
    </Modal>
  );
}
