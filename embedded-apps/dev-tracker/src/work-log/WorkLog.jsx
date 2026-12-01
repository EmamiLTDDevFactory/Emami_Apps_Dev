import React, { useEffect, useMemo, useState } from 'react';
import Sidebar from '../shared/Sidebar.jsx';
import Topbar from '../shared/Topbar.jsx';
import { useDevTrackerSession } from '../shared/useDevTrackerSession.js';
import { useNotifications } from '../shared/useNotifications.js';
import {
  apiWorkLogList, apiWorkLogEvents, apiWorkLogCreate, apiWorkLogUpdate, apiWorkLogAddEvent, apiWorkLogDelete, getCurrentUserEmail,
} from '../shared/api.js';
import { PlusIcon, DownloadIcon, SearchIcon } from '../shared/icons.jsx';

// Keep these lists in step with backend/devLog.js, which validates them.
const TYPES = ['Task', 'Bug', 'Enhancement', 'Deployment', 'SAP Transport', 'Incident', 'Change Request', 'Security', 'Meeting', 'Decision', 'Time Log', 'Note'];
const STATUSES = ['Open', 'In progress', 'Blocked', 'Done', "Won't do"];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const ENVS = ['', 'DEV', 'PRD', 'EDS', 'NGD', 'NGQ', 'NWP', 'Local'];
const APPS = ['Hub', 'Admin Center', 'Audit & CAPA', 'Auditee Response', 'BOM Costing Cockpit', 'Budget Rates', 'Cascade Pricing', 'CCB', 'CAPEX', 'Costing Dashboard', 'CRS Product Grouping', 'Freight', 'Gate Entry', 'IBD Provision Tracking', 'Material Docs', 'mm-mdm', 'Mediclaim', 'PO Deviation Approval', 'Rate Auction', 'SAP Agent', 'Term Policy', 'Trip Trail', 'Variance Check', 'Access Requests', 'DB Dashboard', 'Dev Tracker', 'Backend / Infra', 'Other'];
const OPEN = { Open: 1, 'In progress': 1, Blocked: 1 };

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => ymd(new Date());
function addDays(s, n) { const d = new Date(`${s}T00:00:00`); d.setDate(d.getDate() + n); return ymd(d); }
function longDate(s) { return new Date(`${s}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }); }
function stamp(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
}
const cls = (s) => String(s).replace(/[^A-Za-z]+/g, '-').replace(/-$/, '');

function inRange(e, range, t) {
  if (range === 'all') return true;
  if (range === 'open') return !!OPEN[e.status];
  if (range === 'today') return e.date === t || (e.date < t && !!OPEN[e.status]);
  if (range === 'yesterday') return e.date === addDays(t, -1);
  if (range === 'week') return e.date >= addDays(t, -6) && e.date <= t;
  if (range === 'month') return e.date >= addDays(t, -29) && e.date <= t;
  return true;
}

function csvCell(v) {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
}

const emptyForm = (owner) => ({ type: 'Task', date: todayStr(), title: '', app: '', env: '', status: 'Open', priority: 'Medium', ref: '', hours: '', owner: owner || '', notes: '' });

export default function WorkLog() {
  const email = getCurrentUserEmail();
  const { isAdmin, roleLabel, profileName } = useDevTrackerSession(email);
  const { visibleNotifications, markAllRead, clear } = useNotifications(email, [], [], profileName);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState('today');
  const [fType, setFType] = useState('');
  const [fApp, setFApp] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);
  const [events, setEvents] = useState({});
  const [updText, setUpdText] = useState('');
  const [form, setForm] = useState(null); // null = closed, else { id?, ...fields }
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);

  useEffect(() => { if (!email) window.location.href = '/'; }, [email]);

  useEffect(() => {
    if (!email || isAdmin !== true) { if (isAdmin === false) setLoading(false); return undefined; }
    let cancelled = false;
    apiWorkLogList(email)
      .then((data) => { if (!cancelled) setRows(data || []); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [email, isAdmin]);

  const t = todayStr();
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((e) => {
      if (!inRange(e, range, t)) return false;
      if (fType && e.type !== fType) return false;
      if (fApp && e.app !== fApp) return false;
      if (fStatus && e.status !== fStatus) return false;
      if (needle && `${e.title} ${e.notes} ${e.ref} ${e.app} ${e.owner}`.toLowerCase().indexOf(needle) < 0) return false;
      return true;
    });
  }, [rows, range, fType, fApp, fStatus, q, t]);

  const days = useMemo(() => {
    const map = new Map();
    filtered.forEach((e) => { if (!map.has(e.date)) map.set(e.date, []); map.get(e.date).push(e); });
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const counts = useMemo(() => {
    const c = { Open: 0, 'In progress': 0, Blocked: 0, Done: 0 };
    let hours = 0;
    filtered.forEach((e) => { if (c[e.status] != null) c[e.status] += 1; hours += e.hours || 0; });
    return { ...c, hours: Math.round(hours * 100) / 100 };
  }, [filtered]);

  const appOptions = useMemo(() => Array.from(new Set([...APPS, ...rows.map((r) => r.app).filter(Boolean)])).sort(), [rows]);

  function patchRow(saved) { setRows((rs) => (rs.some((r) => r.id === saved.id) ? rs.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...rs])); }
  async function loadEvents(id) {
    try { const ev = await apiWorkLogEvents(id, email); setEvents((m) => ({ ...m, [id]: ev })); } catch { /* history is secondary */ }
  }
  function toggle(id) {
    if (openId === id) { setOpenId(null); return; }
    setOpenId(id); setUpdText(''); setConfirmDel(null); loadEvents(id);
  }

  async function submitForm(ev) {
    ev.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true); setError('');
    try {
      const { id, ...fields } = form;
      const saved = id ? await apiWorkLogUpdate(id, fields, email) : await apiWorkLogCreate(fields, email);
      patchRow(saved); setForm(null); setOpenId(saved.id); loadEvents(saved.id);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }
  async function changeStatus(entry, status) {
    setError('');
    try {
      const saved = await apiWorkLogUpdate(entry.id, { ...entry, status }, email);
      patchRow(saved); loadEvents(entry.id);
    } catch (e) { setError(e.message); }
  }
  async function addUpdate(entry) {
    const text = updText.trim();
    if (!text) return;
    try { await apiWorkLogAddEvent(entry.id, text, email); setUpdText(''); loadEvents(entry.id); } catch (e) { setError(e.message); }
  }
  async function remove(entry) {
    if (confirmDel !== entry.id) { setConfirmDel(entry.id); return; }
    try { await apiWorkLogDelete(entry.id, email); setRows((rs) => rs.filter((r) => r.id !== entry.id)); setOpenId(null); setConfirmDel(null); } catch (e) { setError(e.message); }
  }

  function exportCsv() {
    const cols = ['date', 'type', 'app', 'env', 'title', 'status', 'priority', 'ref', 'owner', 'hours', 'notes'];
    const text = [cols.join(',')].concat(filtered.map((e) => cols.map((c) => csvCell(e[c])).join(','))).join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `dev-work-log-${t}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  if (!email) return null;
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="app-shell">
      <Sidebar active="workLog" isAdmin={isAdmin} email={email} name={profileName} identityInTopbar />
      <main className="shell-main">
        <Topbar email={email} name={profileName} roleLabel={roleLabel} notifications={visibleNotifications} onMarkAllRead={markAllRead} onClear={clear} />

        <div className="page-header-row">
          <div>
            <h1 className="page-title">Work Log</h1>
            <p className="page-header-sub">{longDate(t)}. Daily tasks, bugs, deployments, SAP transports, incidents and decisions across Emami Apps.</p>
          </div>
          {isAdmin && (
            <div className="wl-head-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={!filtered.length}><DownloadIcon size={14} /> Export CSV</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm(emptyForm(profileName || email))}><PlusIcon size={14} /> New entry</button>
            </div>
          )}
        </div>

        {isAdmin === false && <div className="wl-empty">The Work Log is for Dev Tracker admins. Ask an admin for access if you need it.</div>}
        {error && <div className="wl-error" role="alert">{error}</div>}

        {isAdmin && (
          <>
            <div className="wl-filters">
              <div className="wl-search">
                <SearchIcon size={15} />
                <input type="text" placeholder="Search title, notes, TR number, commit…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the work log" />
              </div>
              <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
                <option value="today">Today + carried over</option>
                <option value="yesterday">Yesterday</option>
                <option value="week">Last 7 days</option>
                <option value="month">Last 30 days</option>
                <option value="all">All time</option>
                <option value="open">All open items</option>
              </select>
              <select value={fType} onChange={(e) => setFType(e.target.value)} aria-label="Type"><option value="">All types</option>{TYPES.map((x) => <option key={x}>{x}</option>)}</select>
              <select value={fApp} onChange={(e) => setFApp(e.target.value)} aria-label="App"><option value="">All apps</option>{appOptions.map((x) => <option key={x}>{x}</option>)}</select>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label="Status"><option value="">Any status</option>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
            </div>

            <div className="wl-summary">
              <span><b>{filtered.length}</b> entries</span><span><b>{counts['In progress']}</b> in progress</span><span><b>{counts.Open}</b> open</span>
              <span><b>{counts.Blocked}</b> blocked</span><span><b>{counts.Done}</b> done</span><span><b>{counts.hours}</b> hours logged</span>
            </div>

            {loading && <div className="wl-empty">Loading the work log…</div>}
            {!loading && !days.length && (
              <div className="wl-empty">{rows.length ? 'Nothing matches these filters.' : 'No entries yet. Use New entry to log the first task, bug, deployment or transport.'}</div>
            )}

            {days.map(([date, list]) => {
              const hrs = list.reduce((s, e) => s + (e.hours || 0), 0);
              return (
                <section className="wl-day" key={date}>
                  <div className="wl-day-h"><h2>{date === t ? 'Today' : longDate(date)}</h2><span>{list.length} {list.length === 1 ? 'entry' : 'entries'}{hrs ? `, ${Math.round(hrs * 100) / 100} h` : ''}</span></div>
                  {list.map((e) => {
                    const open = openId === e.id;
                    const carried = e.date < t && OPEN[e.status];
                    return (
                      <div className="wl-row" key={e.id}>
                        <div className="wl-row-main" role="button" tabIndex={0} aria-expanded={open} onClick={() => toggle(e.id)}
                          onKeyDown={(k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); toggle(e.id); } }}>
                          <span className={`wl-pill wl-t-${cls(e.type)}`}>{e.type}</span>
                          <div className="wl-main-text">
                            <div className="wl-title">{e.title}</div>
                            <div className="wl-meta">
                              {e.app && <span>{e.app}</span>}{e.env && <span>{e.env}</span>}{e.ref && <span className="mono">{e.ref}</span>}
                              {e.owner && <span>{e.owner}</span>}{e.hours ? <span>{e.hours} h</span> : null}
                              {(e.priority === 'High' || e.priority === 'Critical') && <span className={`wl-p-${e.priority}`}>{e.priority}</span>}
                              {carried && <span className="wl-carry">carried from {e.date}</span>}
                            </div>
                          </div>
                          <span className={`wl-pill wl-s-${cls(e.status)}`}>{e.status}</span>
                        </div>
                        {open && (
                          <div className="wl-detail">
                            {e.notes ? <p className="wl-notes">{e.notes}</p> : <p className="wl-none">No notes.</p>}
                            <div className="wl-actions">
                              <label htmlFor={`st-${e.id}`}>Status</label>
                              <select id={`st-${e.id}`} value={e.status} onChange={(ev) => changeStatus(e, ev.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...emptyForm(), ...e, hours: e.hours == null ? '' : e.hours })}>Edit</button>
                              <button type="button" className="btn btn-ghost btn-sm wl-danger" onClick={() => remove(e)}>{confirmDel === e.id ? 'Click again to delete' : 'Delete'}</button>
                            </div>
                            <div className="wl-hist">
                              {(events[e.id] || []).slice().reverse().map((x) => (
                                <div key={x.id}><span className="mono wl-when">{stamp(x.at)}</span><span>{x.text}{x.by ? <span className="wl-none"> ({x.by})</span> : null}</span></div>
                              ))}
                            </div>
                            <div className="wl-add">
                              <input type="text" placeholder="Add a work-log update" maxLength={500} value={updText} aria-label="Work-log update"
                                onChange={(ev) => setUpdText(ev.target.value)} onKeyDown={(k) => { if (k.key === 'Enter') { k.preventDefault(); addUpdate(e); } }} />
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => addUpdate(e)}>Add</button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </>
        )}
      </main>

      {form && (
        <div className="wl-modal-bg" onMouseDown={(ev) => { if (ev.target === ev.currentTarget) setForm(null); }}>
          <form className="wl-modal" onSubmit={submitForm} role="dialog" aria-modal="true" aria-label={form.id ? 'Edit entry' : 'New entry'}>
            <h2>{form.id ? 'Edit entry' : 'New entry'}</h2>
            <div className="wl-grid">
              <div className="wl-field"><label htmlFor="wl-type">Type</label><select id="wl-type" value={form.type} onChange={setF('type')}>{TYPES.map((x) => <option key={x}>{x}</option>)}</select></div>
              <div className="wl-field"><label htmlFor="wl-date">Date</label><input id="wl-date" type="date" required value={form.date} onChange={setF('date')} /></div>
              <div className="wl-field wl-full"><label htmlFor="wl-title">Title</label><input id="wl-title" required maxLength={200} autoFocus value={form.title} onChange={setF('title')} placeholder="What happened or needs doing" /></div>
              <div className="wl-field"><label htmlFor="wl-app">App</label><input id="wl-app" list="wl-apps" value={form.app} onChange={setF('app')} placeholder="Pick or type an app" /><datalist id="wl-apps">{appOptions.map((x) => <option key={x} value={x} />)}</datalist></div>
              <div className="wl-field"><label htmlFor="wl-env">Environment</label><select id="wl-env" value={form.env} onChange={setF('env')}>{ENVS.map((x) => <option key={x} value={x}>{x || 'None'}</option>)}</select></div>
              <div className="wl-field"><label htmlFor="wl-status">Status</label><select id="wl-status" value={form.status} onChange={setF('status')}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select></div>
              <div className="wl-field"><label htmlFor="wl-prio">Priority</label><select id="wl-prio" value={form.priority} onChange={setF('priority')}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></div>
              <div className="wl-field"><label htmlFor="wl-ref">Reference</label><input id="wl-ref" maxLength={120} value={form.ref} onChange={setF('ref')} placeholder="TR no, commit, ticket, PR" /></div>
              <div className="wl-field"><label htmlFor="wl-hours">Hours spent</label><input id="wl-hours" type="number" min="0" max="24" step="0.25" value={form.hours} onChange={setF('hours')} /></div>
              <div className="wl-field"><label htmlFor="wl-owner">Owner</label><input id="wl-owner" maxLength={60} value={form.owner} onChange={setF('owner')} /></div>
              <div className="wl-field wl-full"><label htmlFor="wl-notes">Notes</label><textarea id="wl-notes" maxLength={5000} value={form.notes} onChange={setF('notes')} placeholder="Details, root cause, steps, links" /></div>
            </div>
            <div className="wl-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
