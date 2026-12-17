'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError, isDemo } from '@/lib/api';
import type { AppItem, ChatItem, EventItem, MailItem, Section, Status, Summary } from '@/lib/types';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const APP_NAMES: Record<string, string> = { 'dev-tracker': 'Change Control Board', samadhan: 'Samadhan' };

type Source = 'mail' | 'invite' | 'teams' | 'app';
interface Attention { key: string; source: Source; title: string; who: string; when: string; sortAt: number; note: string; link: string; urgent: boolean; action?: string }

// ---------------------------------------------------------------- helpers
function myEmail(): string {
  try {
    const t = window.localStorage.getItem('emami_apps_session_token') || '';
    const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(p.email || '');
  } catch { return ''; }
}
const firstName = (email: string) => { const n = (email.split('@')[0] || '').split(/[._-]+/)[0] || ''; return n ? n[0].toUpperCase() + n.slice(1) : ''; };
function greeting() {
  const h = Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
function ago(iso: string) {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
/** Event times come as IST wall time without a zone ("2026-12-16T10:00:00.0000000"). */
const wall = (s: string) => new Date(`${s.slice(0, 19)}+05:30`);
const hhmm = (s: string) => wall(s).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
const dayLabel = (s: string) => wall(s).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
const safeHref = (u: string | null | undefined) => (u && /^(https:\/\/|\/(?!\/))/.test(u) ? u : undefined);

function attentionList(s: Summary | null): Attention[] {
  if (!s) return [];
  const out: Attention[] = [];
  s.mail.items?.needsReply.forEach((m: MailItem) => out.push({
    key: `m${m.id}`, source: 'mail', title: m.subject, who: m.from.name, when: ago(m.received), sortAt: Date.parse(m.received),
    note: m.why || '', link: m.link, urgent: m.importance === 'high' || m.flagged, action: 'Reply in Outlook',
  }));
  s.calendar.items?.invites.forEach((e: EventItem) => {
    const soon = wall(e.start).getTime() - Date.now() < 36 * 3600000;
    out.push({
      key: `i${e.id}`, source: 'invite', title: e.subject, who: e.organizer.name, when: `${dayLabel(e.start)}, ${hhmm(e.start)}`,
      sortAt: soon ? Date.now() + 1 : wall(e.start).getTime() - 30 * 86400000, note: 'Invitation not answered', link: e.link, urgent: soon, action: 'Respond',
    });
  });
  s.teams.items?.forEach((c: ChatItem) => out.push({
    key: `t${c.id}`, source: 'teams', title: c.chatType === 'oneOnOne' ? c.from : `${c.topic} · ${c.from}`, who: '', when: ago(c.at), sortAt: Date.parse(c.at),
    note: c.preview, link: c.link, urgent: c.unread, action: 'Open in Teams',
  }));
  s.emamiApps.items?.forEach((a: AppItem) => out.push({
    key: `a${a.id}`, source: 'app', title: a.title, who: APP_NAMES[a.app] || a.app, when: ago(a.at), sortAt: Date.parse(a.at),
    note: a.body.split('\n')[0], link: a.link || '', urgent: a.kind === 'bad', action: 'Open',
  }));
  return out.sort((a, b) => b.sortAt - a.sortAt);
}

const SOURCE_META: Record<Source, { label: string; tone: string; icon: string }> = {
  mail: { label: 'Email', tone: 'plum', icon: '✉' },
  invite: { label: 'Invite', tone: 'amber', icon: '📅' },
  teams: { label: 'Teams', tone: 'violet', icon: '💬' },
  app: { label: 'Emami Apps', tone: 'teal', icon: '◆' },
};

// ---------------------------------------------------------------- page
export default function MyDay() {
  const [status, setStatus] = useState<Status | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [days, setDays] = useState(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [tab, setTab] = useState<'all' | Source>('all');
  const [showFyi, setShowFyi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');

  const load = useCallback(async (d: number) => {
    setLoading(true); setError('');
    try {
      const [st, sum] = await Promise.all([api.status(), api.summary(d)]);
      setStatus(st); setSummary(sum);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    setEmail(isDemo() ? 'you@example.com' : myEmail());
    const q = new URLSearchParams(window.location.search);
    if (q.get('outlook') === 'connected') setBanner({ tone: 'ok', text: 'Outlook connected. Your mail, calendar and Teams are now on My Day.' });
    if (q.get('outlook') === 'error') setBanner({ tone: 'err', text: q.get('reason') || 'Microsoft sign-in did not complete.' });
    if (q.has('outlook')) { q.delete('outlook'); q.delete('reason'); window.history.replaceState(null, '', `${window.location.pathname}${q.toString() ? `?${q}` : ''}`); }
    void load(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const connect = async () => {
    setBusy(true); setBanner(null);
    try { await api.connect(); } catch (e) { setBanner({ tone: 'err', text: e instanceof ApiError ? e.message : 'Could not start the Microsoft sign-in.' }); setBusy(false); }
  };
  const disconnect = async () => {
    setBusy(true);
    try { await api.disconnect(); setBanner({ tone: 'ok', text: 'Outlook disconnected. My Day no longer reads your mail, calendar or Teams.' }); await load(days); } catch (e) {
      setBanner({ tone: 'err', text: e instanceof ApiError ? e.message : 'Could not disconnect.' });
    } finally { setBusy(false); }
  };

  const items = useMemo(() => attentionList(summary), [summary]);
  const counts = useMemo(() => ({
    all: items.length, mail: items.filter((i) => i.source === 'mail').length, invite: items.filter((i) => i.source === 'invite').length,
    teams: items.filter((i) => i.source === 'teams').length, app: items.filter((i) => i.source === 'app').length,
  }), [items]);
  const shown = tab === 'all' ? items : items.filter((i) => i.source === tab);
  const connected = !!status?.connected;
  const meetings = summary?.calendar.items?.meetings || [];
  const fyi = summary?.mail.items?.fyi || [];
  const sectionErrors = summary ? ([['Email', summary.mail], ['Calendar', summary.calendar], ['Teams', summary.teams], ['Emami Apps', summary.emamiApps]] as [string, Section<unknown>][])
    .filter(([, s]) => s.error && s.code !== 'not_connected') : [];

  return (
    <div className="aurora page">
      <header className="top">
        <div className="brand"><img src={`${BASE}/emami-apps-logo.png`} alt="" width={28} height={28} /><span>Emami Apps</span><span className="sep">/</span><b>My Day</b></div>
        <div className="top-right">
          {isDemo() && <span className="pill warn">Sample data</span>}
          {connected && <span className="pill ok" title={status?.msEmail}>● Outlook connected</span>}
        </div>
      </header>

      <main className="wrap">
        <section className="hero">
          <div>
            <p className="eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}</p>
            <h1>{greeting()}{firstName(email) ? `, ${firstName(email)}` : ''}</h1>
            <p className="muted">{connected
              ? (loading ? 'Gathering what is waiting on you…' : `${counts.all} thing${counts.all === 1 ? '' : 's'} need${counts.all === 1 ? 's' : ''} your attention · ${meetings.length} meeting${meetings.length === 1 ? '' : 's'} today`)
              : 'Connect your Outlook to see emails, meetings and Teams chats that are waiting on you.'}</p>
          </div>
          <div className="hero-actions">
            {connected && (
              <label className="select">
                <span>Look back</span>
                <select value={days} onChange={(e) => { const d = Number(e.target.value); setDays(d); void load(d); }}>
                  <option value={1}>1 day</option><option value={2}>2 days</option><option value={3}>3 days</option><option value={7}>7 days</option>
                </select>
              </label>
            )}
            <button className="btn" onClick={() => void load(days)} disabled={loading}>{loading ? 'Refreshing…' : '↻ Refresh'}</button>
          </div>
        </section>

        {banner && <div className={`banner ${banner.tone}`} role="status"><span>{banner.text}</span><button aria-label="Dismiss" onClick={() => setBanner(null)}>×</button></div>}
        {error && <div className="banner err" role="alert"><span>{error}</span></div>}

        {!loading && status && !connected && (
          <section className="card connect">
            <div className="connect-icon" aria-hidden>✉</div>
            <div className="connect-text">
              <h2>Connect your Outlook</h2>
              <p>Sign in once with your own Microsoft account. My Day then reads <b>only your</b> mailbox, calendar and Teams chats, with your own access, to show what is waiting on you. Nothing from your mail is stored; you can disconnect at any time.</p>
              {!status.configured && <p className="note">My Day is waiting for its one-time setup by IT on this server, so connecting is not possible yet.</p>}
            </div>
            <button className="btn primary big" onClick={() => void connect()} disabled={busy || !status.configured}>{busy ? 'Opening Microsoft…' : 'Connect Outlook'}</button>
          </section>
        )}

        {sectionErrors.length > 0 && (
          <div className="banner warn" role="status"><span>{sectionErrors.map(([name, s]) => `${name}: ${s.error}`).join(' · ')}</span></div>
        )}

        <div className="grid">
          <section className="card">
            <div className="card-head">
              <h2>Needs your attention</h2>
              <div className="tabs" role="tablist">
                {(['all', 'mail', 'invite', 'teams', 'app'] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
                    {t === 'all' ? 'All' : SOURCE_META[t].label}<span className="count">{counts[t]}</span>
                  </button>
                ))}
              </div>
            </div>
            {loading && !summary ? <Skeleton rows={5} /> : shown.length === 0 ? (
              <div className="empty">{connected || tab === 'app' ? <><b>All clear.</b> Nothing is waiting on you here.</> : <>Connect Outlook to see emails, invitations and Teams chats.</>}</div>
            ) : (
              <ul className="list">
                {shown.map((i) => {
                  const meta = SOURCE_META[i.source];
                  const href = safeHref(i.link);
                  return (
                    <li key={i.key} className={i.urgent ? 'urgent' : ''}>
                      <span className={`src ${meta.tone}`} aria-hidden>{meta.icon}</span>
                      <div className="li-main">
                        <div className="li-top"><span className={`chip ${meta.tone}`}>{meta.label}</span>{i.who && <span className="who">{i.who}</span>}<span className="when">{i.when}</span></div>
                        <p className="li-title">{i.title}</p>
                        {i.note && <p className="li-note">{i.note}</p>}
                      </div>
                      {href && <a className="btn small" href={href} target={href.startsWith('/') ? '_self' : '_blank'} rel="noopener noreferrer">{i.action}</a>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <aside className="side">
            <section className="card">
              <div className="card-head"><h2>Today&apos;s meetings</h2><span className="count big">{meetings.length}</span></div>
              {!connected ? <div className="empty small">Connect Outlook to see your calendar.</div>
                : loading && !summary ? <Skeleton rows={3} />
                  : meetings.length === 0 ? <div className="empty small">No meetings today.</div> : (
                    <ol className="timeline">
                      {meetings.map((m) => {
                        const now = Date.now();
                        const live = wall(m.start).getTime() <= now && now < wall(m.end).getTime();
                        const past = wall(m.end).getTime() <= now;
                        return (
                          <li key={m.id} className={live ? 'live' : past ? 'past' : ''}>
                            <span className="time">{m.isAllDay ? 'All day' : hhmm(m.start)}</span>
                            <div className="ev">
                              <p className="ev-title">{m.subject}{live && <span className="chip live">Now</span>}</p>
                              <p className="ev-meta">{m.isOrganizer ? 'You organise' : m.organizer.name}{m.location ? ` · ${m.location}` : ''}</p>
                            </div>
                            {safeHref(m.joinUrl) && !past && <a className="btn small primary" href={safeHref(m.joinUrl)} target="_blank" rel="noopener noreferrer">Join</a>}
                          </li>
                        );
                      })}
                    </ol>
                  )}
            </section>

            <section className="card">
              <button className="card-head toggle" onClick={() => setShowFyi((v) => !v)} aria-expanded={showFyi}>
                <h2>FYI emails</h2><span className="count big">{fyi.length}</span><span className="chev">{showFyi ? '▴' : '▾'}</span>
              </button>
              {showFyi && (fyi.length === 0 ? <div className="empty small">{connected ? 'No FYI emails.' : 'Connect Outlook to see them.'}</div> : (
                <ul className="fyi">
                  {fyi.map((m) => (
                    <li key={m.id}>
                      <a href={safeHref(m.link)} target="_blank" rel="noopener noreferrer">{m.subject}</a>
                      <span className="muted">{m.from.name} · {ago(m.received)}{m.ccOnly ? ' · cc' : ''}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </section>

            {connected && (
              <p className="foot muted">Connected as {status?.msEmail}. <button className="link" onClick={() => void disconnect()} disabled={busy}>Disconnect Outlook</button></p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

function Skeleton({ rows }: { rows: number }) {
  return <div className="skeleton" aria-hidden>{Array.from({ length: rows }, (_, i) => <span key={i} />)}</div>;
}
