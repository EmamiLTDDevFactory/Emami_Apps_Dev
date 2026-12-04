'use client';
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Search } from 'lucide-react';
import { getDepartmentUsage, type DepartmentUsage } from '@/lib/api';
import { appName } from '@/lib/apps';
import { downloadCsv, fmtNum, relative, stamp } from '@/lib/format';
import { nameFromEmail } from '@/lib/hub';
import { BarList } from './charts';
import { Button, Card, Empty, Skeleton, cx, inputBase } from './ui';

/** App usage grouped by department (from Entra ID). Opens are APP_OPEN events of active users. */
export default function DepartmentView({ onPerson, onApp }: { onPerson: (email: string) => void; onApp: (appId: string) => void }) {
  const [rows, setRows] = useState<DepartmentUsage[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    getDepartmentUsage().then(setRows, (e: Error) => setError(e.message));
  }, []);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows ?? []).filter((d) => !needle || d.department.toLowerCase().includes(needle) || d.apps.some((a) => appName(a.appId).toLowerCase().includes(needle)));
  }, [rows, q]);

  const exportCsv = () =>
    downloadCsv(
      `department-app-usage-${stamp()}.csv`,
      ['Department', 'Users', 'Users who opened an app', 'App', 'Opens', 'Unique users'],
      (rows ?? []).flatMap((d) =>
        d.apps.length
          ? d.apps.map((a) => [d.department, d.totalUsers, d.activeUsers, appName(a.appId), a.opens, a.users])
          : [[d.department, d.totalUsers, d.activeUsers, '', 0, 0]],
      ),
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">Department usage</h2>
          <p className="text-sm text-muted">Which departments use which apps. Departments come from the Microsoft directory; people without one are under &quot;Not set&quot;.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <input className={cx(inputBase, 'h-9 w-56 pl-8')} placeholder="Find a department or app" aria-label="Find a department or app" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <Button size="sm" onClick={exportCsv} disabled={!rows?.length}><Download size={13} /> Export CSV</Button>
        </div>
      </div>

      {error && <Empty title="Could not load department usage">{error}</Empty>}
      {!rows && !error && <Skeleton rows={8} />}
      {rows && !shown.length && !error && <Empty title="No departments match">Try a different search.</Empty>}
      {rows && shown.length > 0 && (
        <Card bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-2xs font-bold uppercase tracking-wide text-muted">
                  <th className="px-4 py-2.5">Department</th>
                  <th className="px-3 py-2.5 text-right">Users</th>
                  <th className="px-3 py-2.5 text-right">Used an app</th>
                  <th className="px-3 py-2.5 text-right">App opens</th>
                  <th className="px-3 py-2.5">Top app</th>
                  <th className="px-4 py-2.5 text-right">Last opened</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((d) => {
                  const isOpen = open === d.department;
                  return (
                    <DeptRow key={d.department} d={d} isOpen={isOpen} onToggle={() => setOpen(isOpen ? null : d.department)} onPerson={onPerson} onApp={onApp} />
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function DeptRow({ d, isOpen, onToggle, onPerson, onApp }: { d: DepartmentUsage; isOpen: boolean; onToggle: () => void; onPerson: (e: string) => void; onApp: (id: string) => void }) {
  const pct = d.totalUsers ? Math.round((d.activeUsers / d.totalUsers) * 100) : 0;
  return (
    <>
      <tr className="cursor-pointer border-b border-line hover:bg-sunken" onClick={onToggle} aria-expanded={isOpen}>
        <td className="px-4 py-2.5 font-bold">
          <span className="inline-flex items-center gap-1.5">{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}{d.department}</span>
        </td>
        <td className="num px-3 py-2.5 text-right">{fmtNum(d.totalUsers)}</td>
        <td className="num px-3 py-2.5 text-right">{fmtNum(d.activeUsers)} <span className="text-2xs text-muted">({pct}%)</span></td>
        <td className="num px-3 py-2.5 text-right font-bold">{fmtNum(d.opens)}</td>
        <td className="px-3 py-2.5">{d.apps[0] ? appName(d.apps[0].appId) : '—'}</td>
        <td className="px-4 py-2.5 text-right text-muted">{d.lastOpened ? relative(d.lastOpened) : '—'}</td>
      </tr>
      {isOpen && (
        <tr className="border-b border-line bg-bg">
          <td colSpan={6} className="px-4 py-4">
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Apps used</h3>
                {d.apps.length ? (
                  <BarList
                    rows={d.apps.map((a) => ({ key: a.appId, label: appName(a.appId), value: a.opens, detail: `${a.users} ${a.users === 1 ? 'user' : 'users'}` }))}
                    unit="opens"
                    onPick={onApp}
                    max={15}
                  />
                ) : <p className="text-sm text-muted">No app opens yet.</p>}
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">People</h3>
                <ul className="max-h-72 space-y-0.5 overflow-y-auto scroll-thin">
                  {d.users.map((u) => (
                    <li key={u.email}>
                      <button type="button" onClick={() => onPerson(u.email)} className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-sm hover:bg-sunken">
                        <span className="truncate">{u.name || nameFromEmail(u.email)} <span className="text-2xs text-muted">{u.email}</span></span>
                        <span className={cx('num ml-3 shrink-0 text-xs font-bold', !u.opens && 'text-faint')}>{fmtNum(u.opens)}</span>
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
