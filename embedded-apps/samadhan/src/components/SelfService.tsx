'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, HelpCircle, Inbox, KeyRound, LifeBuoy, Send, ShoppingBag, Sparkles, Wrench, type LucideIcon } from 'lucide-react';
import { ApiError, selfArticles, selfCreate, selfMe, selfReply, selfSuggest, selfTicket, selfTickets, type SelfMe, type SelfTicket } from '@/lib/api';
import { BASE_PATH } from '@/lib/config';
import { fmtDateTime } from '@/lib/format';
import { Button, Notice, Spinner, cx, inputCls, textareaCls } from './ui';

/*
   Self-service (2026-12-01) for employees of the group companies (Samadhan role "Requester"): four plain choices,
   a short form, and their own tickets with status, SLA times and replies. Nothing an agent needs - no queues, no
   fields to fill in: the service desk's intake classifies and routes what they raise.
*/

const CHOICES: { key: string; label: string; hint: string; icon: LucideIcon; placeholder: string }[] = [
  { key: 'INCIDENT', label: "Something isn't working", hint: 'An error, a device, an app or the network', icon: Wrench, placeholder: 'e.g. My laptop battery is not charging' },
  { key: 'SERVICE_REQUEST', label: 'I need something', hint: 'A device, software, setup or a report', icon: ShoppingBag, placeholder: 'e.g. Need a laptop for a new joiner' },
  { key: 'ACCESS_REQUEST', label: 'Access or password', hint: 'A login, role, password reset or unlock', icon: KeyRound, placeholder: 'e.g. My account is locked, please reset my password' },
  { key: 'QUERY', label: 'A question', hint: 'How do I ... ?', icon: HelpCircle, placeholder: 'e.g. How do I connect to the VPN from home?' },
];

/** Replies are shown as text formatting only: no forms or buttons (phishing), no frames, and links open safely. */
const clean = (html: string) => {
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') { node.setAttribute('target', '_blank'); node.setAttribute('rel', 'noopener noreferrer'); }
  });
  const out = DOMPurify.sanitize(html, {
    FORBID_TAGS: ['style', 'script', 'img', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed', 'meta', 'link', 'base'],
    FORBID_ATTR: ['style', 'class', 'id', 'background'],
  });
  DOMPurify.removeHook('afterSanitizeAttributes');
  return out;
};

function StatusPill({ t }: { t: SelfTicket }) {
  const tone = t.isClosed ? 'bg-sunken text-muted' : t.isResolved ? 'bg-good/10 text-good' : 'bg-accent/10 text-accent';
  return <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-bold', tone)}>{t.isClosed ? 'Closed' : t.isResolved ? 'Resolved' : t.statusName}</span>;
}

export default function SelfService() {
  const [me, setMe] = useState<SelfMe | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'raise' | 'mine'>('raise');
  const [openId, setOpenId] = useState<number | null>(null);
  const load = useCallback(() => { selfMe().then(setMe).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')); }, []);
  useEffect(load, [load]);

  if (error) return <div className="grid min-h-screen place-items-center bg-bg p-4"><div className="max-w-md"><Notice tone="bad">{error}</Notice></div></div>;
  if (!me) return <div className="grid h-screen place-items-center bg-bg"><div className="h-9 w-9 animate-spin rounded-full border-[3px] border-accent border-t-transparent" /></div>;
  return (
    <div className="min-h-screen bg-bg" data-testid="self-service">
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          <a href="/" aria-label="Back to Emami Apps" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE_PATH}/emami-apps-logo.png`} alt="Emami Apps" width={44} height={36} className="h-9 w-auto" />
          </a>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-1.5"><LifeBuoy size={16} className="text-accent" /><h1 className="text-[15px] font-extrabold">Samadhan · Help &amp; support</h1></div>
            <div className="truncate text-2xs text-muted">{me.helpdesk.name}{me.helpdesk.phone ? ` · ${me.helpdesk.phone}` : ''}</div>
          </div>
          <div className="hidden text-right text-2xs sm:block"><div className="font-bold">{me.me.name}</div><div className="text-muted">{me.me.email}</div></div>
        </div>
        <nav className="mx-auto flex max-w-4xl gap-1 px-3" aria-label="Self-service">
          {([['raise', 'Raise a request', LifeBuoy], ['mine', `My tickets${me.counts.open ? ` (${me.counts.open} open)` : ''}`, Inbox]] as const).map(([k, label, Icon]) => (
            <button key={k} type="button" onClick={() => { setTab(k); setOpenId(null); }} aria-current={tab === k ? 'page' : undefined}
              className={cx('relative flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-semibold', tab === k ? 'text-accent' : 'text-muted hover:text-ink')}>
              <Icon size={14} />{label}
              {tab === k && <span aria-hidden className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-gradient-to-r from-accent to-accent-deep" />}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-4xl p-4">
        {tab === 'raise' && <Raise me={me} onDone={(id) => { load(); setTab('mine'); setOpenId(id); }} />}
        {tab === 'mine' && (openId ? <TicketDetail id={openId} onBack={() => setOpenId(null)} /> : <MyTickets onOpen={setOpenId} />)}
      </main>
    </div>
  );
}

function Raise({ me, onDone }: { me: SelfMe; onDone: (id: number) => void }) {
  const [kind, setKind] = useState('');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [appId, setAppId] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState<Awaited<ReturnType<typeof selfCreate>> | null>(null);
  const [hint, setHint] = useState<Awaited<ReturnType<typeof selfSuggest>>>(null);
  const [articles, setArticles] = useState<{ id: number; title: string; excerpt: string }[]>([]);
  const choice = CHOICES.find((c) => c.key === kind);
  useEffect(() => {
    const s = subject.trim();
    if (s.length < 6) { setHint(null); setArticles([]); return; }
    const t = setTimeout(() => {
      selfSuggest(s, details).then(setHint).catch(() => setHint(null));
      selfArticles(s).then(setArticles).catch(() => setArticles([]));
    }, 700);
    return () => clearTimeout(t);
  }, [subject, details]);

  const submit = async () => {
    setBusy(true);
    setMsg('');
    try {
      setDone(await selfCreate({ subject, description: details, recordClass: kind || undefined, applicationId: appId ? Number(appId) : null, phone }));
    } catch (e) {
      setMsg(e instanceof ApiError || e instanceof Error ? e.message : 'Could not raise the request.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-good/30 bg-panel p-6 text-center shadow-card" data-testid="self-raised">
        <CheckCircle2 size={36} className="mx-auto text-good" />
        <h2 className="mt-2 text-lg font-extrabold">Request {done.ref} raised</h2>
        <p className="mt-1 text-sm text-muted">{done.typeLabel} · priority {done.priorityLabel}{done.deskName ? ` · ${done.deskName}` : ''}{done.groupName ? ` · with ${done.groupName}` : ''}</p>
        <div className="mx-auto mt-4 grid max-w-md gap-2 text-left text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-sunken p-3"><div className="text-2xs text-muted">We will respond by</div><div className="font-bold">{done.firstResponseDueAt ? fmtDateTime(done.firstResponseDueAt) : 'Shortly'}</div></div>
          <div className="rounded-xl bg-sunken p-3"><div className="text-2xs text-muted">Target resolution by</div><div className="font-bold">{done.resolutionDueAt ? fmtDateTime(done.resolutionDueAt) : 'As soon as possible'}</div></div>
        </div>
        <p className="mt-3 text-xs text-muted">A confirmation e-mail is on its way to {me.me.email}. Reply to it - or here - to add anything.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button onClick={() => { setDone(null); setKind(''); setSubject(''); setDetails(''); }}>Raise another</Button>
          <Button variant="primary" onClick={() => onDone(done.id)}>Follow this request</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">Hi {me.me.name.split(' ')[0]}, how can we help?</h2>
        <p className="text-sm text-muted">Pick what fits best and tell us in your own words. The right team picks it up - you will get an e-mail with your ticket number and when to expect a reply.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label="What do you need">
        {CHOICES.map((c) => (
          <button key={c.key} type="button" role="radio" aria-checked={kind === c.key} onClick={() => setKind(c.key)} data-testid={`self-${c.key}`}
            className={cx('flex flex-col items-start gap-1.5 rounded-2xl border bg-panel p-4 text-left shadow-card transition', kind === c.key ? 'border-accent ring-2 ring-accent/20' : 'border-line hover:border-accent/50')}>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/10 text-accent"><c.icon size={18} /></span>
            <span className="text-[14px] font-bold">{c.label}</span>
            <span className="text-2xs text-muted">{c.hint}</span>
          </button>
        ))}
      </div>
      {kind && (
        <div className="space-y-3 rounded-2xl border border-line bg-panel p-4 shadow-card">
          <label className="block">
            <span className="text-[13px] font-semibold">In a few words <span className="text-bad">*</span></span>
            <input className={cx(inputCls, 'mt-1')} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={choice?.placeholder} maxLength={300} autoFocus />
          </label>
          {hint && (
            <p className="flex items-center gap-1.5 text-xs text-muted" data-testid="self-hint"><Sparkles size={13} className="text-accent" />
              Looks like <b className="text-ink">{[hint.deskName, hint.category, hint.function].filter(Boolean).join(' › ')}</b> - we will route it there.
            </p>
          )}
          {articles.length > 0 && (
            <div className="rounded-xl border border-line bg-bg p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold"><BookOpen size={13} className="text-accent" /> These answers may help right away</div>
              <ul className="space-y-1">{articles.slice(0, 4).map((a) => <li key={a.id} className="text-xs"><b>{a.title}</b> <span className="text-muted">- {a.excerpt.slice(0, 140)}...</span></li>)}</ul>
            </div>
          )}
          <label className="block">
            <span className="text-[13px] font-semibold">Details <span className="font-normal text-muted">(optional - what happened, since when, any error message)</span></span>
            <textarea rows={5} className={cx(textareaCls, 'mt-1')} value={details} onChange={(e) => setDetails(e.target.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-semibold">Which app or area? <span className="font-normal text-muted">(optional)</span></span>
              <select className={cx(inputCls, 'mt-1')} value={appId} onChange={(e) => setAppId(e.target.value)}>
                <option value="">Not sure - let the service desk decide</option>
                {me.apps.map((a) => <option key={a.id} value={a.id}>{a.name}{a.workspaceName ? ` (${a.workspaceName})` : ''}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[13px] font-semibold">Phone <span className="font-normal text-muted">(optional, if we should call)</span></span>
              <input className={cx(inputCls, 'mt-1')} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
            </label>
          </div>
          {msg && <Notice tone="bad" onClose={() => setMsg('')}>{msg}</Notice>}
          <div className="flex justify-end">
            <Button variant="primary" onClick={submit} disabled={busy || subject.trim().length < 4} data-testid="self-submit">{busy ? <Spinner /> : <Send size={14} />} Raise request</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function MyTickets({ onOpen }: { onOpen: (id: number) => void }) {
  const [filter, setFilter] = useState<'open' | 'closed' | ''>('open');
  const [items, setItems] = useState<SelfTicket[] | null>(null);
  useEffect(() => { setItems(null); selfTickets(filter).then(setItems).catch(() => setItems([])); }, [filter]);
  return (
    <div className="space-y-3">
      <div className="flex gap-1">
        {([['open', 'Open'], ['closed', 'Resolved & closed'], ['', 'All']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={cx('rounded-full border px-3 py-1 text-xs font-semibold', filter === k ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted')}>{l}</button>
        ))}
      </div>
      {!items ? <Spinner /> : !items.length ? (
        <p className="rounded-2xl border border-line bg-panel p-6 text-center text-sm text-muted">Nothing here.</p>
      ) : (
        <ul className="space-y-2" data-testid="self-tickets">
          {items.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => onOpen(t.id)} className="flex w-full items-start gap-3 rounded-2xl border border-line bg-panel p-3 text-left shadow-card hover:border-accent/50">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="num text-xs font-bold text-accent">{t.ref}</span><StatusPill t={t} /><span className="text-[11px] text-muted">{t.typeLabel}</span></div>
                  <div className="mt-0.5 truncate text-[14px] font-semibold">{t.subject}</div>
                  <div className="text-[11px] text-muted">{t.groupName ? `With ${t.groupName}` : 'With the service desk'} · updated {fmtDateTime(t.updatedAt)}</div>
                </div>
                {!t.isResolved && t.resolutionDueAt && <div className="hidden shrink-0 text-right text-[11px] text-muted sm:block"><Clock size={12} className="ml-auto" />Target<br /><b className="text-ink">{fmtDateTime(t.resolutionDueAt)}</b></div>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TicketDetail({ id, onBack }: { id: number; onBack: () => void }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof selfTicket>> | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const load = useCallback(() => { selfTicket(id).then(setData).catch((e) => setMsg(e instanceof Error ? e.message : 'Could not load.')); }, [id]);
  useEffect(load, [load]);
  const steps = useMemo(() => {
    if (!data) return [];
    const t = data.ticket;
    return [
      { label: 'Raised', at: t.createdAt, done: true },
      { label: t.firstRespondedAt ? 'First response' : 'First response due', at: t.firstRespondedAt ?? t.firstResponseDueAt, done: Boolean(t.firstRespondedAt) },
      { label: t.resolvedAt ? 'Resolved' : 'Target resolution', at: t.resolvedAt ?? t.resolutionDueAt, done: Boolean(t.resolvedAt) },
    ];
  }, [data]);
  const send = async () => {
    setBusy(true);
    setMsg('');
    try { await selfReply(id, reply); setReply(''); load(); } catch (e) { setMsg(e instanceof Error ? e.message : 'Could not send.'); } finally { setBusy(false); }
  };
  if (!data) return msg ? <Notice tone="bad">{msg}</Notice> : <Spinner />;
  const t = data.ticket;
  return (
    <div className="space-y-4" data-testid="self-ticket">
      <button type="button" onClick={onBack} className="flex items-center gap-1 text-xs font-bold text-accent hover:underline"><ArrowLeft size={13} /> My tickets</button>
      <div className="rounded-2xl border border-line bg-panel p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2"><span className="num text-sm font-bold text-accent">{t.ref}</span><StatusPill t={t} /><span className="text-xs text-muted">{t.typeLabel} · priority {t.priorityLabel}</span></div>
        <h2 className="mt-1 text-lg font-extrabold">{t.subject}</h2>
        <p className="text-xs text-muted">{[t.deskName, t.category, t.function].filter(Boolean).join(' › ') || 'Being reviewed by the service desk'}{t.groupName ? ` · ${t.groupName}` : ''}{t.agentName ? ` · ${t.agentName}` : ''}</p>
        <ol className="mt-4 grid gap-2 sm:grid-cols-3">
          {steps.map((s) => (
            <li key={s.label} className={cx('rounded-xl border p-2.5', s.done ? 'border-good/30 bg-good/5' : 'border-line bg-bg')}>
              <div className="flex items-center gap-1.5 text-2xs font-bold">{s.done ? <CheckCircle2 size={13} className="text-good" /> : <Clock size={13} className="text-muted" />}{s.label}</div>
              <div className="text-xs">{s.at ? fmtDateTime(s.at) : '-'}</div>
            </li>
          ))}
        </ol>
      </div>
      <div className="space-y-2">
        {data.conversation.map((c) => (
          <div key={c.id} className={cx('max-w-[90%] rounded-2xl border p-3 text-sm', c.mine ? 'ml-auto border-accent/25 bg-accent/[0.05]' : 'border-line bg-panel')}>
            <div className="mb-1 text-[11px] font-bold text-muted">{c.author} · {fmtDateTime(c.at)}</div>
            <div className="prose-sm break-words" dangerouslySetInnerHTML={{ __html: clean(c.html) }} />
          </div>
        ))}
        {!data.conversation.length && <p className="text-xs text-muted">No messages yet - the team will reply here and by e-mail.</p>}
      </div>
      {!t.isClosed && (
        <div className="rounded-2xl border border-line bg-panel p-3 shadow-card">
          <textarea rows={3} className={textareaCls} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t.isResolved ? 'Still not working? Tell us and we will reopen it.' : 'Add information, a screenshot description or a question...'} aria-label="Your reply" />
          {msg && <div className="mt-2"><Notice tone="bad" onClose={() => setMsg('')}>{msg}</Notice></div>}
          <div className="mt-2 flex justify-end"><Button variant="primary" onClick={send} disabled={busy || !reply.trim()}>{busy ? <Spinner /> : <Send size={14} />} Send</Button></div>
        </div>
      )}
    </div>
  );
}
