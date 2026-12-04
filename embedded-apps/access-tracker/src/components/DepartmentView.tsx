'use client';
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Search, X } from 'lucide-react';
import { getModuleUsage, type UserAppUsage } from '@/lib/api';
import { APP_CATALOG, appName } from '@/lib/apps';
import { downloadCsv, fmtNum, stamp } from '@/lib/format';
import { nameFromEmail } from '@/lib/hub';
import type { Data } from './App';
import { BarList, DayColumns } from './charts';
import MultiSelect from './MultiSelect';
import { Button, Card, Empty, Skeleton, Tabs, cx, inputBase } from './ui';

const OTHER = 'Other';
const moduleOf = (appId: string) => APP_CATALOG.find((a) => a.id === appId)?.cat ?? OTHER;
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s: string, n: number) => { const d = new Date(`${s}T00:00:00`); d.setDate(d.getDate() + n); return ymd(d); };
const shortDay = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
type Preset = '7' | '30' | '90' | 'all' | 'custom';

interface Dept {
  name: string;
  access: number; // people with access to at least one app in the module
  used: number; // people who opened one in the range
  opens: number;
  lastDay: string | null;
  apps: { appId: string; opens: number; users: number; access: number }[];
  people: { email: string; name: string; opens: number }[];
}

/** App usage by department, where a department is a module tile on the hub (its app category). Filters:
 * date range, department, app and person. Access comes from the roster already loaded; opens are APP_OPEN
 * events, one row per day, user and app. */
export default function DepartmentView({ data, onPerson, onApp }: { data: Data; onPerson: (email: string) => void; onApp: (appId: string) => void }) {
  const [usage, setUsage] = useState<UserAppUsage[] | null>(null);
  const [error, setError] = useState('');
  const [preset, setPreset] = useState<Preset>('30');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [dept, setDept] = useState<string[]>([]);
  const [app, setApp] = useState<string[]>([]);
  const [person, setPerson] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => { getModuleUsage().then(setUsage, (e: Error) => setError(e.message)); }, []);

  const today = ymd(new Date());
  const firstDay = usage?.[0]?.d ?? today;
  const range = useMemo(() => {
    if (preset === 'custom') return { from: from || firstDay, to: to || today };
    if (preset === 'all') return { from: firstDay, to: today };
    return { from: addDays(today, -(Number(preset) - 1)), to: today };
  }, [preset, from, to, today, firstDay]);

  const names = useMemo(() => new Map(data.roster.map((u) => [u.email.toLowerCase(), u.usage.name || nameFromEmail(u.email)])), [data.roster]);
  const nameOf = (email: string) => names.get(email) ?? nameFromEmail(email);
  const modules = useMemo(() => {
    const s = new Set<string>(APP_CATALOG.map((a) => a.cat));
    data.roster.forEach((u) => u.apps.forEach((g) => s.add(moduleOf(g.appId))));
    (usage ?? []).forEach((r) => s.add(moduleOf(r.appId)));
    return [...s].sort();
  }, [data.roster, usage]);
  const appsInScope = useMemo(() => {
    const ids = new Set<string>(APP_CATALOG.map((a) => a.id));
    data.roster.forEach((u) => u.apps.forEach((g) => ids.add(g.appId)));
    (usage ?? []).forEach((r) => ids.add(r.appId));
    return [...ids].filter((id) => !dept.length || dept.includes(moduleOf(id))).sort((a, b) => appName(a).localeCompare(appName(b)));
  }, [data.roster, usage, dept]);
  const people = useMemo(() => data.roster.filter((u) => u.isActive).map((u) => ({ email: u.email.toLowerCase(), name: u.usage.name || nameFromEmail(u.email) })).sort((a, b) => a.name.localeCompare(b.name)), [data.roster]);

  const personEmails = useMemo(() => {
    const n = person.trim().toLowerCase();
    if (!n) return null;
    const m = people.filter((p) => p.email.includes(n) || p.name.toLowerCase().includes(n));
    return new Set(m.map((p) => p.email));
  }, [person, people]);

  const rows = useMemo(() => (usage ?? []).filter((r) =>
    r.d >= range.from && r.d <= range.to && (!dept.length || dept.includes(moduleOf(r.appId))) && (!app.length || app.includes(r.appId)) && (!personEmails || personEmails.has(r.email))), [usage, range, dept, app, personEmails]);

  const depts = useMemo<Dept[]>(() => {
    const active = data.roster.filter((u) => u.isActive);
    const m = new Map<string, { access: Map<string, Set<string>>; opened: Map<string, Map<string, number>>; peopleOpens: Map<string, number>; last: string | null }>();
    const get = (k: string) => { if (!m.has(k)) m.set(k, { access: new Map(), opened: new Map(), peopleOpens: new Map(), last: null }); return m.get(k)!; };
    for (const u of active) {
      const email = u.email.toLowerCase();
      if (personEmails && !personEmails.has(email)) continue;
      for (const g of u.apps) {
        if (app.length && !app.includes(g.appId)) continue;
        const x = get(moduleOf(g.appId));
        if (!x.access.has(g.appId)) x.access.set(g.appId, new Set());
        x.access.get(g.appId)!.add(email);
      }
    }
    for (const r of rows) {
      const x = get(moduleOf(r.appId));
      if (!x.opened.has(r.appId)) x.opened.set(r.appId, new Map());
      const byUser = x.opened.get(r.appId)!;
      byUser.set(r.email, (byUser.get(r.email) ?? 0) + r.opens);
      x.peopleOpens.set(r.email, (x.peopleOpens.get(r.email) ?? 0) + r.opens);
      if (!x.last || r.d > x.last) x.last = r.d;
    }
    const out: Dept[] = [];
    m.forEach((x, name) => {
      if (dept.length && !dept.includes(name)) return;
      const ids = new Set([...x.access.keys(), ...x.opened.keys()]);
      const apps = [...ids].map((appId) => ({
        appId,
        opens: [...(x.opened.get(appId)?.values() ?? [])].reduce((s, n) => s + n, 0),
        users: x.opened.get(appId)?.size ?? 0,
        access: x.access.get(appId)?.size ?? 0,
      })).sort((a, b) => b.opens - a.opens || b.access - a.access);
      const holders = new Set<string>();
      x.access.forEach((s) => s.forEach((e) => holders.add(e)));
      const ppl = new Set([...holders, ...x.peopleOpens.keys()]);
      out.push({
        name, access: holders.size, used: x.peopleOpens.size, opens: apps.reduce((s, a) => s + a.opens, 0), lastDay: x.last, apps,
        people: [...ppl].map((email) => ({ email, name: nameOf(email), opens: x.peopleOpens.get(email) ?? 0 })).sort((a, b) => b.opens - a.opens || a.name.localeCompare(b.name)),
      });
    });
    return out.filter((d) => d.apps.length).sort((a, b) => b.opens - a.opens || a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, data.roster, dept, app, personEmails]);

  const days = useMemo(() => {
    const per = new Map<string, number>();
    rows.forEach((r) => per.set(r.d, (per.get(r.d) ?? 0) + r.opens));
    const out: { date: string; label: string; value: number }[] = [];
    for (let d = range.from, n = 0; d <= range.to && n < 400; d = addDays(d, 1), n++) out.push({ date: d, label: shortDay(d), value: per.get(d) ?? 0 });
    return out;
  }, [rows, range]);

  const topPeople = useMemo(() => {
    const per = new Map<string, number>();
    rows.forEach((r) => per.set(r.email, (per.get(r.email) ?? 0) + r.opens));
    return [...per.entries()].sort((a, b) => b[1] - a[1]).map(([email, opens]) => ({ key: email, label: nameOf(email), value: opens, detail: email }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, names]);
  const topApps = useMemo(() => {
    const per = new Map<string, { opens: number; users: Set<string> }>();
    rows.forEach((r) => { const x = per.get(r.appId) ?? { opens: 0, users: new Set<string>() }; x.opens += r.opens; x.users.add(r.email); per.set(r.appId, x); });
    return [...per.entries()].sort((a, b) => b[1].opens - a[1].opens).map(([appId, x]) => ({ key: appId, label: appName(appId), value: x.opens, detail: `${x.users.size} ${x.users.size === 1 ? 'person' : 'people'} · ${moduleOf(appId)}` }));
  }, [rows]);

  const totalOpens = rows.reduce((s, r) => s + r.opens, 0);
  const filtered = !!(dept.length || app.length || person.trim());
  const reset = () => { setDept([]); setApp([]); setPerson(''); setPreset('30'); setFrom(''); setTo(''); };

  const exportCsv = () => downloadCsv(
    `department-app-usage-${range.from}-to-${range.to}-${stamp()}.csv`,
    ['Date', 'Department (module)', 'App', 'Person', 'Email', 'Opens'],
    rows.slice().sort((a, b) => (a.d < b.d ? 1 : -1)).map((r) => [r.d, moduleOf(r.appId), appName(r.appId), nameOf(r.email), r.email, r.opens]),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">Department usage</h2>
          <p className="text-xs text-muted">Departments are the hub&apos;s module tiles. Filter by date, department, app or person.</p>
        </div>
        <Button size="sm" onClick={exportCsv} disabled={!rows.length}><Download size={13} /> Export CSV</Button>
      </div>

      <Card bodyClass="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Tabs label="Date range" value={preset} onChange={setPreset} tabs={[{ id: '7', label: '7 days' }, { id: '30', label: '30 days' }, { id: '90', label: '90 days' }, { id: 'all', label: 'All' }, { id: 'custom', label: 'Custom' }]} />
          {preset === 'custom' && (
            <>
              <input type="date" aria-label="From date" className={cx(inputBase, 'h-9')} value={from || firstDay} max={to || today} onChange={(e) => setFrom(e.target.value)} />
              <span className="text-xs text-muted">to</span>
              <input type="date" aria-label="To date" className={cx(inputBase, 'h-9')} value={to || today} min={from || undefined} max={today} onChange={(e) => setTo(e.target.value)} />
            </>
          )}
          <MultiSelect label="Departments" allLabel="All departments" options={modules.map((x) => ({ value: x, label: x }))} value={dept}
            onChange={(v) => { setDept(v); setApp((cur) => (v.length ? cur.filter((id) => v.includes(moduleOf(id))) : cur)); setOpen(null); }} />
          <MultiSelect label="Apps" allLabel="All apps" options={appsInScope.map((x) => ({ value: x, label: appName(x) }))} value={app} onChange={setApp} className="max-w-[14rem]" />
          <label className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <input list="du-people" className={cx(inputBase, 'h-9 w-52 pl-8')} placeholder="Person (name or email)" aria-label="Person" value={person} onChange={(e) => setPerson(e.target.value)} />
            <datalist id="du-people">{people.map((p) => <option key={p.email} value={p.name}>{p.email}</option>)}</datalist>
          </label>
          {(filtered || preset !== '30') && <Button size="sm" onClick={reset}><X size={13} /> Reset</Button>}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          <span><b className="num text-ink">{fmtNum(totalOpens)}</b> opens</span>
          <span><b className="num text-ink">{fmtNum(topPeople.length)}</b> people</span>
          <span><b className="num text-ink">{fmtNum(topApps.length)}</b> apps</span>
          <span><b className="num text-ink">{fmtNum(depts.filter((d) => d.opens > 0).length)}</b> departments with use</span>
          <span>{shortDay(range.from)} – {shortDay(range.to)}</span>
        </div>
      </Card>

      {error && <Empty title="Could not load department usage">{error}</Empty>}
      {!usage && !error && <Skeleton rows={6} />}
      {usage && !error && (
        <>
          <div className="grid gap-3 lg:grid-cols-3">
            <Card title="Opens by day" bodyClass="p-3" className="lg:col-span-3"><DayColumns days={days} unit="opens" /></Card>
            <Card title="By department" sub="Click to filter" bodyClass="p-3">
              {depts.some((d) => d.opens) ? <BarList rows={depts.filter((d) => d.opens).map((d) => ({ key: d.name, label: d.name, value: d.opens, detail: `${d.used} of ${d.access} with access used it` }))} unit="opens" onPick={(k) => { setDept((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k])); setApp([]); }} max={12} /> : <p className="text-xs text-muted">No opens in this range.</p>}
            </Card>
            <Card title="Top apps" sub="Click for the app" bodyClass="p-3">
              {topApps.length ? <BarList rows={topApps} unit="opens" onPick={onApp} max={10} /> : <p className="text-xs text-muted">No opens in this range.</p>}
            </Card>
            <Card title="Top people" sub="Click for the person" bodyClass="p-3">
              {topPeople.length ? <BarList rows={topPeople} unit="opens" onPick={onPerson} max={10} /> : <p className="text-xs text-muted">No opens in this range.</p>}
            </Card>
          </div>

          {!depts.length ? <Empty title="Nothing matches these filters">Widen the date range or clear a filter.</Empty> : (
            <Card bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-line text-left text-2xs font-bold uppercase tracking-wide text-muted">
                      <th className="px-3 py-2">Department</th>
                      <th className="px-2 py-2 text-right">With access</th>
                      <th className="px-2 py-2 text-right">Used</th>
                      <th className="w-40 px-2 py-2">Opens</th>
                      <th className="px-2 py-2">Top app</th>
                      <th className="px-3 py-2 text-right">Last</th>
                    </tr>
                  </thead>
                  <tbody>
                    {depts.map((d) => <DeptRow key={d.name} d={d} max={depts[0].opens} isOpen={open === d.name} onToggle={() => setOpen(open === d.name ? null : d.name)} onPerson={onPerson} onApp={onApp} />)}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function DeptRow({ d, max, isOpen, onToggle, onPerson, onApp }: { d: Dept; max: number; isOpen: boolean; onToggle: () => void; onPerson: (e: string) => void; onApp: (id: string) => void }) {
  const top = d.apps.find((a) => a.opens > 0);
  return (
    <>
      <tr className="cursor-pointer border-b border-line hover:bg-sunken" onClick={onToggle} aria-expanded={isOpen}>
        <td className="px-3 py-1.5 font-bold"><span className="inline-flex items-center gap-1">{isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}{d.name}</span></td>
        <td className="num px-2 py-1.5 text-right">{fmtNum(d.access)}</td>
        <td className="num px-2 py-1.5 text-right">{fmtNum(d.used)}</td>
        <td className="px-2 py-1.5">
          <div className="flex items-center gap-2">
            <span className="h-2 flex-1 rounded-r bg-transparent"><span className="block h-full rounded-r-[3px] bg-accent" style={{ width: d.opens ? `${Math.max(3, (d.opens / Math.max(1, max)) * 100)}%` : 0 }} /></span>
            <span className="num w-10 text-right font-bold">{fmtNum(d.opens)}</span>
          </div>
        </td>
        <td className="max-w-[12rem] truncate px-2 py-1.5">{top ? appName(top.appId) : '—'}</td>
        <td className="num px-3 py-1.5 text-right text-muted">{d.lastDay ? shortDay(d.lastDay) : '—'}</td>
      </tr>
      {isOpen && (
        <tr className="border-b border-line bg-bg">
          <td colSpan={6} className="px-3 py-3">
            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <h3 className="mb-1.5 text-2xs font-bold uppercase tracking-wide text-muted">Apps in {d.name}</h3>
                <BarList rows={d.apps.map((a) => ({ key: a.appId, label: appName(a.appId), value: a.opens, detail: `${a.users} of ${a.access} with access opened it` }))} unit="opens" onPick={onApp} max={15} />
              </div>
              <div>
                <h3 className="mb-1.5 text-2xs font-bold uppercase tracking-wide text-muted">People</h3>
                <ul className="scroll-thin max-h-60 space-y-0.5 overflow-y-auto">
                  {d.people.map((u) => (
                    <li key={u.email}>
                      <button type="button" onClick={() => onPerson(u.email)} className="flex w-full items-center justify-between rounded-md px-2 py-0.5 text-left hover:bg-sunken">
                        <span className="truncate">{u.name} <span className="text-2xs text-muted">{u.email}</span></span>
                        <span className={cx('num ml-3 shrink-0 font-bold', !u.opens && 'text-faint')}>{fmtNum(u.opens)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
