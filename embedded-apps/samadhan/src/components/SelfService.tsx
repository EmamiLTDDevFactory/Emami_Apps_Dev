'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import DOMPurify from 'dompurify';
import {
  AlertTriangle, ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ChevronRight, Circle, Clock, FileText, HelpCircle, Inbox, KeyRound,
  Laptop, LifeBuoy, Mail, Megaphone, Phone, Search, Send, ShoppingBag, Sparkles, ThumbsDown, ThumbsUp, Wrench, type LucideIcon,
} from 'lucide-react';
import {
  ApiError, selfAcknowledgeAsset, selfAffected, selfArticle, selfArticleFeedback, selfArticles, selfAssets, selfCatalog, selfConfirm, selfCreate, selfMe, selfNotices, selfReply, selfSuggest,
  selfTicket, selfTickets, selfUpload, type SelfCatalogItem, type SelfMe, type SelfNotice, type SelfTicket,
} from '@/lib/api';
import { BASE_PATH } from '@/lib/config';
import { blobOf, uploadName } from '@/lib/files';
import { fmtDate, fmtDateTime, relative } from '@/lib/format';
import type { SelfAsset } from '@/lib/types';
import { Button, Modal, Notice, Skeleton, Spinner, cx, inputCls, textareaCls } from './ui';
import { FileTray, usePendingFiles } from './Attachments';
import { CatalogPicker, CatalogPicture, CatalogQuestions, catalogReady, type Answers } from './Catalog';

/*
   Self-service (2026-12-01, redesigned 2026-12-05) for employees of all group companies (Samadhan role "Requester").
   Patterns of the common employee service portals: one search box for answers first, four plain choices, a short
   form with screenshots, known issues announced by the service desk ("this affects me too"), and the requester's
   own tickets with a labelled progress tracker, "waiting for you" and "yes, it works now". Nothing an agent needs:
   the service desk's intake classifies and routes what they raise.
*/

const CHOICES: { key: string; label: string; hint: string; icon: LucideIcon; placeholder: string; tone: string }[] = [
  { key: 'INCIDENT', label: "Something isn't working", hint: 'An error, a device, an app or the network', icon: Wrench, placeholder: 'e.g. My laptop battery is not charging', tone: 'from-bad/15 to-bad/5 text-bad' },
  { key: 'SERVICE_REQUEST', label: 'I need something', hint: 'A device, software, setup or a report', icon: ShoppingBag, placeholder: 'e.g. Need a laptop for a new joiner', tone: 'from-accent/15 to-accent/5 text-accent' },
  { key: 'ACCESS_REQUEST', label: 'Access or password', hint: 'A login, role, password reset or unlock', icon: KeyRound, placeholder: 'e.g. My account is locked, please reset my password', tone: 'from-warn/20 to-warn/5 text-warn' },
  { key: 'QUERY', label: 'A question', hint: 'How do I ... ?', icon: HelpCircle, placeholder: 'e.g. How do I connect to the VPN from home?', tone: 'from-good/15 to-good/5 text-good' },
];

/** Replies and articles are shown as text formatting only: no forms or buttons (phishing), no frames, links open safely. */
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

const firstName = (n: string) => n.split(' ')[0] || n;
const errText = (e: unknown, fallback: string) => (e instanceof ApiError || e instanceof Error ? e.message : fallback);

// ---------- progress (labelled - never unlabelled dots) ----------
type Step = { label: string; at: string | null; done: boolean; current?: boolean };
function stepsOf(t: SelfTicket): Step[] {
  const assigned = Boolean(t.groupName || t.agentName);
  const working = Boolean(t.firstRespondedAt);
  const resolved = t.isResolved || Boolean(t.resolvedAt);
  const s: Step[] = [
    { label: 'Raised', at: t.createdAt, done: true },
    { label: t.agentName ? `With ${t.agentName}` : assigned ? 'With the team' : 'Being routed', at: null, done: assigned },
    { label: 'In progress', at: t.firstRespondedAt, done: working },
    { label: 'Resolved', at: t.resolvedAt, done: resolved },
    { label: 'Closed', at: t.closedAt ?? null, done: t.isClosed },
  ];
  const next = s.findIndex((x) => !x.done);
  if (next > 0) s[next].current = true;
  return s;
}

function MiniProgress({ t }: { t: SelfTicket }) {
  const steps = stepsOf(t);
  const done = steps.filter((s) => s.done).length;
  const current = steps.find((s) => s.current);
  return (
    <div className="mt-2" aria-label={`Progress: ${current ? current.label : 'Closed'}`}>
      <div className="flex gap-1">
        {steps.map((s) => <span key={s.label} className={cx('h-1.5 flex-1 rounded-full', s.done ? 'bg-good' : s.current ? 'bg-accent/40' : 'bg-sunken')} />)}
      </div>
      <div className="mt-1 text-[11px] text-muted">{done}/5 · {t.isClosed ? 'Closed' : current ? `Next: ${current.label}` : steps[done - 1]?.label}</div>
    </div>
  );
}

function Stepper({ t }: { t: SelfTicket }) {
  const steps = stepsOf(t);
  return (
    <ol className="mt-4 grid grid-cols-5 gap-1" data-testid="self-stepper">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex flex-col items-center text-center">
          {i > 0 && <span aria-hidden className={cx('absolute right-1/2 top-3 h-0.5 w-full', s.done ? 'bg-good' : 'bg-line')} />}
          <span className={cx('relative z-10 grid h-6 w-6 place-items-center rounded-full border-2 bg-panel',
            s.done ? 'border-good bg-good text-white' : s.current ? 'border-accent text-accent' : 'border-line text-faint')}>
            {s.done ? <CheckCircle2 size={14} /> : <Circle size={8} fill="currentColor" />}
          </span>
          <span className={cx('mt-1.5 text-[11px] font-bold leading-tight', s.done ? 'text-ink' : s.current ? 'text-accent' : 'text-muted')}>{s.label}</span>
          {s.at && <span className="num hidden text-[10px] text-muted sm:block">{fmtDateTime(s.at)}</span>}
        </li>
      ))}
    </ol>
  );
}

function StatusPill({ t }: { t: SelfTicket }) {
  const [tone, label] = t.isClosed ? ['bg-sunken text-muted', 'Closed'] : t.waitingOnYou ? ['bg-warn/15 text-warn', 'Waiting for you'] : t.isResolved ? ['bg-good/10 text-good', 'Resolved'] : ['bg-accent/10 text-accent', t.statusName];
  return <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-bold', tone)}>{label}</span>;
}

// ---------- shell ----------
type AssetRef = { id: number; label: string };
type View = { name: 'home' } | { name: 'raise'; kind: string; subject: string; itemId?: number; asset?: AssetRef } | { name: 'catalog' } | { name: 'mine'; filter?: Filter } | { name: 'ticket'; id: number } | { name: 'assets' };

export default function SelfService() {
  const [me, setMe] = useState<SelfMe | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<View>({ name: 'home' });
  const [tickets, setTickets] = useState<SelfTicket[] | null>(null);
  const [notices, setNotices] = useState<SelfNotice[]>([]);
  const [article, setArticle] = useState<number | null>(null);
  const [catalog, setCatalog] = useState<SelfCatalogItem[]>([]);
  // 2026-12-06 (7.17): the assets handed over to me (null = asset management not on this server).
  const [assets, setAssets] = useState<{ items: SelfAsset[]; past: SelfAsset[] } | null>(null);
  const loadAssets = useCallback(() => { selfAssets().then((r) => setAssets(r.ready ? r : null)).catch(() => setAssets(null)); }, []);
  const loadTickets = useCallback(() => { selfTickets('').then(setTickets).catch(() => setTickets([])); }, []);
  const load = useCallback(() => {
    selfMe().then(setMe).catch((e) => setError(errText(e, 'Could not load.')));
    selfNotices().then(setNotices).catch(() => setNotices([]));
    selfCatalog().then(setCatalog).catch(() => setCatalog([]));
    loadAssets();
    loadTickets();
  }, [loadTickets, loadAssets]);
  useEffect(load, [load]);
  useEffect(() => { window.scrollTo?.({ top: 0 }); }, [view]);

  if (error) return <div className="grid min-h-screen place-items-center bg-bg p-4"><div className="max-w-md"><Notice tone="bad">{error}</Notice></div></div>;
  if (!me) return <div className="min-h-screen bg-bg p-4"><div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-line bg-panel p-4"><Skeleton rows={4} /></div></div>;
  const open = tickets?.filter((t) => !t.isResolved) ?? [];
  const waiting = tickets?.filter((t) => t.waitingOnYou || t.canConfirm) ?? [];
  const onHome = view.name === 'home' || view.name === 'raise' || view.name === 'catalog';
  const unconfirmed = assets?.items.filter((a) => !a.acknowledgedAt).length ?? 0;
  const nav: [string, string, LucideIcon, () => void, boolean, number][] = [
    ['home', 'Get help', LifeBuoy, () => setView({ name: 'home' }), onHome, 0],
    ['mine', 'My tickets', Inbox, () => setView({ name: 'mine' }), view.name === 'mine' || view.name === 'ticket', open.length],
    ...(assets && (assets.items.length || assets.past.length) ? [['assets', 'My assets', Laptop, () => setView({ name: 'assets' }), view.name === 'assets', unconfirmed] as [string, string, LucideIcon, () => void, boolean, number]] : []),
  ];

  return (
    <div className="min-h-screen bg-bg" data-testid="self-service">
      <header className="sticky top-0 z-30 border-b border-line bg-panel/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
          <a href="/" aria-label="Back to Emami Apps" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE_PATH}/emami-apps-logo.png`} alt="Emami Apps" width={44} height={36} className="h-8 w-auto" />
          </a>
          <div className="min-w-0 leading-tight">
            <h1 className="text-[15px] font-extrabold">Samadhan <span className="hidden font-semibold text-muted sm:inline">· Help &amp; support</span></h1>
            <div className="truncate text-2xs text-muted">{me.helpdesk.name}</div>
          </div>
          <nav className="ml-auto flex gap-1" aria-label="Self-service">
            {nav.map(([k, label, Icon, go, on, badge]) => (
              <button key={k} type="button" onClick={go} aria-current={on ? 'page' : undefined} aria-label={label}
                className={cx('relative flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-[13px]', on ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-sunken hover:text-ink')}>
                <Icon size={15} /><span>{label}</span>
                {badge > 0 && <span className="num rounded-full bg-accent px-1.5 text-[10px] font-bold text-white">{badge}</span>}
              </button>
            ))}
          </nav>
          <div className="hidden text-right text-2xs md:block"><div className="font-bold">{me.me.name}</div><div className="text-muted">{me.me.email}</div></div>
        </div>
      </header>

      {view.name === 'home' && (
        <Home me={me} notices={notices} open={open} waiting={waiting} onNotices={setNotices} catalog={catalog}
          onItem={(i) => setView({ name: 'raise', kind: i.recordClass, subject: i.name, itemId: i.id })} onCatalog={() => setView({ name: 'catalog' })}
          onRaise={(kind, subject = '') => setView({ name: 'raise', kind, subject })} onOpen={(id) => setView({ name: 'ticket', id })}
          onMine={(filter) => setView({ name: 'mine', filter })} onArticle={setArticle} onRaised={loadTickets} />
      )}
      <main className="mx-auto max-w-5xl px-4 pb-10">
        {view.name === 'raise' && (
          <Raise me={me} catalog={catalog} initialItemId={view.itemId} initialKind={view.kind} initialSubject={view.subject} asset={view.asset} onBack={() => setView(view.asset ? { name: 'assets' } : { name: 'home' })} onArticle={setArticle}
            onDone={(id) => { loadTickets(); setView({ name: 'ticket', id }); }} onRaised={loadTickets} />
        )}
        {view.name === 'catalog' && (
          <div className="mx-auto mt-5 max-w-4xl space-y-4" data-testid="self-catalog-all">
            <button type="button" onClick={() => setView({ name: 'home' })} className="-ml-2 inline-flex h-9 items-center gap-1 rounded-lg px-2 text-[13px] font-bold text-accent hover:bg-sunken"><ArrowLeft size={14} /> Back</button>
            <div><h2 className="text-xl font-extrabold tracking-tight">Request something</h2><p className="text-sm text-muted">Pick what you need - the form asks only what the team needs to deliver it.</p></div>
            <CatalogPicker items={catalog} value={null} onChange={(i) => i && setView({ name: 'raise', kind: i.recordClass, subject: i.name, itemId: i.id })} />
          </div>
        )}
        {view.name === 'mine' && <MyTickets items={tickets} initial={view.filter ?? 'open'} onOpen={(id) => setView({ name: 'ticket', id })} onRaise={() => setView({ name: 'home' })} />}
        {view.name === 'ticket' && <TicketDetail id={view.id} me={me} onBack={() => setView({ name: 'mine' })} onChanged={loadTickets} />}
        {view.name === 'assets' && assets && <MyAssets data={assets} onChanged={loadAssets} onProblem={(a) => setView({ name: 'raise', kind: 'INCIDENT', subject: `${a.name} - `, asset: { id: a.ciId, label: `${a.code} · ${a.name}` } })} />}
      </main>
      <ArticleModal id={article} onClose={() => setArticle(null)} onRaise={() => { setArticle(null); setView({ name: 'raise', kind: '', subject: '' }); }} />
    </div>
  );
}

// ---------- home ----------
function Home({ me, notices, open, waiting, onNotices, catalog, onItem, onCatalog, onRaise, onOpen, onMine, onArticle, onRaised }: {
  me: SelfMe; notices: SelfNotice[]; open: SelfTicket[]; waiting: SelfTicket[]; onNotices: (n: SelfNotice[]) => void;
  catalog: SelfCatalogItem[]; onItem: (i: SelfCatalogItem) => void; onCatalog: () => void;
  onRaise: (kind: string, subject?: string) => void; onOpen: (id: number) => void; onMine: (f: Filter) => void; onArticle: (id: number) => void; onRaised: () => void;
}) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<{ id: number; title: string; excerpt: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 3) { setHits(null); setBusy(false); return; }
    let live = true;
    setBusy(true);
    const t = setTimeout(() => {
      selfArticles(term).then((r) => { if (live) setHits(r); }).catch(() => { if (live) setHits([]); }).finally(() => { if (live) setBusy(false); });
    }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  return (
    <>
      <section className="bg-gradient-to-br from-plum to-plum-deep text-white">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:pt-12">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Hi {firstName(me.me.name)}, how can we help?</h2>
          <p className="mt-1 max-w-xl text-sm text-white/75">Search for an answer, or tell us what you need. The right team picks it up and you can follow it here.</p>
          <div className="relative mt-5 max-w-2xl">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} aria-label="Search for answers" data-testid="self-search"
              placeholder="Search answers, e.g. VPN, password, printer"
              className="h-12 w-full rounded-2xl border-0 bg-white pl-11 pr-11 text-[15px] text-ink shadow-pop placeholder:text-faint focus:outline-none focus:ring-4 focus:ring-white/30" />
            {busy && <Spinner className="absolute right-4 top-4 text-faint" />}
            {hits && (
              <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-line bg-panel text-ink shadow-pop" data-testid="self-search-results">
                {hits.length > 0 ? (
                  <ul className="max-h-72 divide-y divide-line overflow-y-auto">
                    {hits.map((a) => (
                      <li key={a.id}>
                        <button type="button" onClick={() => onArticle(a.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-sunken">
                          <BookOpen size={16} className="mt-0.5 shrink-0 text-accent" />
                          <span className="min-w-0"><span className="block text-sm font-semibold">{a.title}</span><span className="line-clamp-2 text-xs text-muted">{a.excerpt}</span></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="px-4 py-3 text-sm text-muted">No articles match &quot;{q.trim()}&quot;.</p>}
                <button type="button" onClick={() => onRaise('', q.trim())} className="flex w-full items-center justify-between gap-2 border-t border-line bg-sunken/60 px-4 py-3 text-sm font-bold text-accent hover:bg-sunken">
                  Not what you need? Raise a request <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-5 max-w-5xl space-y-5 px-4 pb-10">
        <KnownIssues notices={notices} onChange={onNotices} onOpen={onOpen} onRaised={onRaised} />
        {waiting.length > 0 && (
          <button type="button" onClick={() => onMine('action')} data-testid="self-waiting"
            className="flex w-full items-center gap-3 rounded-2xl border border-warn/40 bg-panel p-4 text-left shadow-card transition hover:border-warn">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-warn/15 text-warn"><AlertTriangle size={20} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">{waiting.length === 1 ? '1 ticket needs your attention' : `${waiting.length} tickets need your attention`}</span>
              <span className="block truncate text-xs text-muted">The team is waiting for your reply or for you to confirm a fix: {waiting.map((t) => t.ref).join(', ')}</span>
            </span>
            <ChevronRight size={18} className="text-muted" />
          </button>
        )}

        <section aria-label="What do you need">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">What do you need?</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CHOICES.map((c) => (
              <button key={c.key} type="button" onClick={() => onRaise(c.key)} data-testid={`self-${c.key}`}
                className="group flex flex-col items-start gap-2 rounded-2xl border border-line bg-panel p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-pop">
                <span className={cx('grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br', c.tone)}><c.icon size={20} /></span>
                <span className="text-[15px] font-bold">{c.label}</span>
                <span className="text-xs text-muted">{c.hint}</span>
                <span className="mt-auto flex items-center gap-1 pt-1 text-xs font-bold text-accent opacity-80 group-hover:opacity-100">Start <ArrowRight size={13} /></span>
              </button>
            ))}
          </div>
        </section>

        {catalog.length > 0 && (
          <section aria-label="Request something" data-testid="self-catalog">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted">Popular requests</h3>
              {catalog.length > 6 && <button type="button" onClick={onCatalog} className="text-xs font-bold text-accent hover:underline">See all {catalog.length}</button>}
            </div>
            <CatalogPicker items={catalog.slice(0, 6)} value={null} onChange={(i) => i && onItem(i)} />
          </section>
        )}

        <section aria-label="Your open tickets">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wide text-muted">Your open tickets</h3>
            <button type="button" onClick={() => onMine('all')} className="text-xs font-bold text-accent hover:underline">View all</button>
          </div>
          {open.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {open.slice(0, 4).map((t) => <TicketCard key={t.id} t={t} onOpen={onOpen} />)}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-line bg-panel p-5 text-center text-sm text-muted">Nothing open - you are all set.</p>
          )}
        </section>

        <ContactStrip me={me} />
      </div>
    </>
  );
}

function ContactStrip({ me }: { me: SelfMe }) {
  if (!me.helpdesk.phone && !me.helpdesk.email) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line bg-panel px-4 py-3 text-xs text-muted shadow-card">
      <span className="font-bold text-ink">Prefer to talk to someone?</span>
      {me.helpdesk.phone && <a href={`tel:${me.helpdesk.phone}`} className="flex items-center gap-1.5 font-semibold text-accent"><Phone size={13} /> {me.helpdesk.phone}</a>}
      {me.helpdesk.email && <a href={`mailto:${me.helpdesk.email}`} className="flex items-center gap-1.5 font-semibold text-accent"><Mail size={13} /> {me.helpdesk.email}</a>}
      <span>Please never share passwords or OTPs in a ticket.</span>
    </div>
  );
}

function KnownIssues({ notices, onChange, onOpen, onRaised }: { notices: SelfNotice[]; onChange: (n: SelfNotice[]) => void; onOpen: (id: number) => void; onRaised: () => void }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  if (!notices.length) return null;
  const affected = async (n: SelfNotice) => {
    setBusy(n.id);
    setMsg('');
    try {
      const t = await selfAffected(n.id);
      onChange(notices.map((x) => (x.id === n.id ? { ...x, affected: true } : x)));
      onRaised();
      onOpen(t.id);
    } catch (e) { setMsg(errText(e, 'Could not record that.')); } finally { setBusy(null); }
  };
  return (
    <section className="space-y-2" aria-label="Known issues" data-testid="self-notices">
      {notices.map((n) => (
        <div key={n.id} className="flex flex-col gap-3 rounded-2xl border border-bad/30 bg-panel p-4 shadow-card sm:flex-row sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bad/10 text-bad"><Megaphone size={20} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-2xs font-bold uppercase tracking-wide text-bad">Known issue · we are working on it</div>
            <p className="text-sm font-semibold">{n.text}</p>
            <p className="text-[11px] text-muted">Posted {relative(n.at)} - no need to raise a separate ticket.</p>
          </div>
          {n.affected
            ? <span className="flex items-center gap-1.5 text-xs font-bold text-good"><CheckCircle2 size={14} /> You are on the list</span>
            : <Button size="sm" variant="primary" disabled={busy === n.id} onClick={() => affected(n)} data-testid="self-affected">{busy === n.id ? <Spinner /> : null} This affects me too</Button>}
        </div>
      ))}
      {msg && <Notice onClose={() => setMsg('')}>{msg}</Notice>}
    </section>
  );
}

function TicketCard({ t, onOpen }: { t: SelfTicket; onOpen: (id: number) => void }) {
  return (
    <button type="button" onClick={() => onOpen(t.id)} className={cx('flex w-full flex-col rounded-2xl border bg-panel p-4 text-left shadow-card transition hover:border-accent/50 hover:shadow-pop', t.waitingOnYou || t.canConfirm ? 'border-warn/50' : 'border-line')}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="num text-xs font-bold text-accent">{t.ref}</span><StatusPill t={t} />
        <span className="ml-auto text-[11px] text-muted">{relative(t.updatedAt)}</span>
      </div>
      <div className="mt-1 line-clamp-2 text-[14px] font-semibold">{t.subject}</div>
      <div className="mt-0.5 truncate text-[11px] text-muted">{t.typeLabel} · {t.groupName ? `with ${t.groupName}` : 'with the service desk'}</div>
      <MiniProgress t={t} />
      {(t.waitingOnYou || t.canConfirm) && <div className="mt-2 text-[11px] font-bold text-warn">{t.canConfirm ? 'Please confirm whether it works now' : 'The team needs your reply'}</div>}
    </button>
  );
}

// ---------- raise ----------
function Raise({ me, catalog, initialItemId, initialKind, initialSubject, asset, onBack, onDone, onArticle, onRaised }: {
  me: SelfMe; catalog: SelfCatalogItem[]; initialItemId?: number; initialKind: string; initialSubject: string; asset?: AssetRef; onBack: () => void; onDone: (id: number) => void; onArticle: (id: number) => void; onRaised: () => void;
}) {
  const [kind, setKind] = useState(initialKind);
  // 2026-12-06: a catalogue item (picture card) and its questions.
  const [item, setItem] = useState<SelfCatalogItem | null>(() => catalog.find((i) => i.id === initialItemId) ?? null);
  const [answers, setAnswers] = useState<Answers>({});
  const [manager, setManager] = useState('');
  const pickItem = (i: SelfCatalogItem | null) => {
    setItem(i);
    setAnswers({});
    if (i) { setKind(i.recordClass); if (!subject.trim() || catalog.some((c) => c.name === subject)) setSubject(i.name); }
  };
  const kindItems = catalog.filter((i) => i.recordClass === kind);
  const [subject, setSubject] = useState(initialSubject);
  const [details, setDetails] = useState('');
  const [appId, setAppId] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState<(Awaited<ReturnType<typeof selfCreate>> & { fileNote: string }) | null>(null);
  const [hint, setHint] = useState<Awaited<ReturnType<typeof selfSuggest>>>(null);
  const [articles, setArticles] = useState<{ id: number; title: string; excerpt: string }[]>([]);
  const tray = usePendingFiles(me.files?.perFileMb ?? 5, me.files?.filesPerAction ?? 5);
  const choice = CHOICES.find((c) => c.key === kind);
  const ready = !busy && subject.trim().length >= 4 && catalogReady(item, answers, manager);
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
      const t = await selfCreate({ subject, description: details, recordClass: kind || undefined, applicationId: appId ? Number(appId) : null, phone, ...(asset ? { assetId: asset.id } : {}),
        ...(item ? { catalogItemId: item.id, catalogAnswers: answers, ...(manager.trim() ? { managerEmail: manager.trim() } : {}) } : {}) });
      // Files go up right after the ticket exists.
      const failed: string[] = [];
      for (const p of tray.ready) {
        try { await selfUpload(t.id, blobOf(p), uploadName(p)); } catch (e) { failed.push(`${p.name} (${errText(e, 'not sent')})`); }
      }
      tray.clear();
      onRaised();
      setDone({ ...t, fileNote: failed.length ? `These files could not be added: ${failed.join(', ')}. You can add them from the ticket page.` : '' });
    } catch (e) {
      setMsg(errText(e, 'Could not raise the request.'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-good/30 bg-panel p-6 text-center shadow-pop sm:p-8" data-testid="self-raised">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-good/10 text-good"><CheckCircle2 size={32} /></span>
        <h2 className="mt-3 text-xl font-extrabold">Request {done.ref} raised</h2>
        <p className="mt-1 text-sm text-muted">{done.typeLabel} · priority {done.priorityLabel}{done.deskName ? ` · ${done.deskName}` : ''}{done.groupName ? ` · with ${done.groupName}` : ''}</p>
        {done.fileNote && <div className="mt-3 text-left"><Notice tone="warn">{done.fileNote}</Notice></div>}
        <div className="mt-5 grid gap-2 text-left text-sm sm:grid-cols-2">
          <div className="rounded-2xl bg-sunken p-3"><div className="flex items-center gap-1.5 text-2xs font-bold text-muted"><Clock size={12} /> We will respond by</div><div className="num mt-0.5 font-bold">{done.firstResponseDueAt ? fmtDateTime(done.firstResponseDueAt) : 'Shortly'}</div></div>
          <div className="rounded-2xl bg-sunken p-3"><div className="flex items-center gap-1.5 text-2xs font-bold text-muted"><CheckCircle2 size={12} /> Target resolution by</div><div className="num mt-0.5 font-bold">{done.resolutionDueAt ? fmtDateTime(done.resolutionDueAt) : 'As soon as possible'}</div></div>
        </div>
        <p className="mt-4 text-xs text-muted">A confirmation email is on its way to {me.me.email}. Reply to it - or here - to add anything.</p>
        <div className="mt-5 flex flex-col-reverse justify-center gap-2 sm:flex-row">
          <Button onClick={() => { setDone(null); setSubject(''); setDetails(''); onBack(); }}>Back to help</Button>
          <Button variant="primary" onClick={() => onDone(done.id)}>Follow this request <ArrowRight size={14} /></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-5 max-w-3xl space-y-4">
      <button type="button" onClick={onBack} className="-ml-2 inline-flex h-9 items-center gap-1 rounded-lg px-2 text-[13px] font-bold text-accent hover:bg-sunken"><ArrowLeft size={14} /> Back</button>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">Tell us what you need</h2>
        <p className="text-sm text-muted">A few words are enough - the service desk routes it to the right team.</p>
      </div>
      {asset && <div className="flex items-center gap-2 rounded-2xl border border-accent/30 bg-accent/5 px-3 py-2 text-[13px]" data-testid="self-raise-asset"><Laptop size={15} className="text-accent" /> About your asset <b className="num">{asset.label}</b></div>}
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="What do you need">
        {CHOICES.map((c) => (
          <button key={c.key} type="button" role="radio" aria-checked={kind === c.key} onClick={() => { setKind(c.key); if (item && item.recordClass !== c.key) pickItem(null); }} data-testid={`self-kind-${c.key}`}
            className={cx('flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition', kind === c.key ? 'border-accent bg-accent/10 text-accent ring-2 ring-accent/15' : 'border-line bg-panel text-muted hover:border-accent/50 hover:text-ink')}>
            <c.icon size={13} />{c.label}
          </button>
        ))}
      </div>
      {!item && kindItems.length > 0 && (
        <div className="rounded-2xl border border-line bg-panel p-4 shadow-card" data-testid="self-kind-catalog">
          <div className="mb-2 text-[13px] font-semibold">Is it one of these? <span className="font-normal text-muted">(optional - picking one asks exactly what the team needs)</span></div>
          <CatalogPicker items={kindItems} value={null} onChange={pickItem} />
        </div>
      )}
      <form className="space-y-4 rounded-2xl border border-line bg-panel p-4 shadow-card sm:p-5" onSubmit={(e) => { e.preventDefault(); if (ready) submit(); }}>
        {item && (
          <div className="space-y-3 rounded-2xl border border-accent/30 bg-accent/[0.03] p-3" data-testid="self-item">
            <div className="flex items-center gap-3">
              <CatalogPicture item={item} className="h-14 w-20 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1"><div className="text-[14px] font-bold">{item.name}</div>{item.description && <div className="line-clamp-2 text-2xs text-muted">{item.description}</div>}</div>
              <Button size="sm" variant="ghost" onClick={() => pickItem(null)}>Change</Button>
            </div>
            {(item.formSchema.length > 0 || item.needsManager) && <CatalogQuestions item={item} answers={answers} onChange={setAnswers} manager={manager} onManager={setManager} />}
          </div>
        )}
        <label className="block">
          <span className="text-[13px] font-semibold">In a few words <span className="text-bad">*</span></span>
          <input className={cx(inputCls, 'mt-1 h-11 text-[15px]')} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={choice?.placeholder ?? 'e.g. Outlook keeps asking for my password'} maxLength={300} autoFocus />
        </label>
        {hint && (
          <p className="flex items-center gap-1.5 rounded-xl bg-accent/5 px-3 py-2 text-xs text-muted" data-testid="self-hint"><Sparkles size={13} className="shrink-0 text-accent" />
            <span>Looks like <b className="text-ink">{[hint.deskName, hint.category, hint.function].filter(Boolean).join(' › ')}</b> - we will route it there.</span>
          </p>
        )}
        {articles.length > 0 && (
          <div className="rounded-2xl border border-good/30 bg-good/[0.04] p-3" data-testid="self-suggested">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold"><BookOpen size={13} className="text-good" /> These answers may solve it right away</div>
            <ul className="space-y-1">
              {articles.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => onArticle(a.id)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-panel">
                    <ChevronRight size={13} className="mt-0.5 shrink-0 text-good" />
                    <span><b>{a.title}</b> <span className="text-muted">- {a.excerpt.slice(0, 120)}...</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <label className="block">
          <span className="text-[13px] font-semibold">Details <span className="font-normal text-muted">(optional - what happened, since when, any error message)</span></span>
          <textarea rows={5} className={cx(textareaCls, 'mt-1')} value={details} onChange={(e) => setDetails(e.target.value)} onPaste={me.files ? tray.onPaste : undefined} maxLength={20000} />
        </label>
        {me.files && (
          <div>
            <span className="mb-1 block text-[13px] font-semibold">Screenshots or files <span className="font-normal text-muted">(optional)</span></span>
            <FileTray files={tray} maxFiles={me.files.filesPerAction} label="Add a screenshot" testId="self-files"
              hint={`Or paste a screenshot into Details. Up to ${me.files.filesPerAction} files, ${me.files.perFileMb} MB each.`} />
          </div>
        )}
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
            <input className={cx(inputCls, 'mt-1')} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" maxLength={25} />
          </label>
        </div>
        {msg && <Notice tone="bad" onClose={() => setMsg('')}>{msg}</Notice>}
        {/* 2026-12-08: the action stays in view on long catalogue forms, and says why it is not ready yet. */}
        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse items-stretch gap-2 border-t border-line bg-panel px-1 pb-1 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-center text-2xs text-muted sm:text-left">{!ready && !busy ? (subject.trim().length < 4 ? 'Type what you need in a few words (at least 4 characters) to continue.' : 'Answer the questions marked * to continue.') : 'You will get an email with your ticket number.'}</span>
          <Button type="submit" variant="primary" disabled={!ready} data-testid="self-submit" className="justify-center">{busy ? <Spinner /> : <Send size={14} />} Raise a request</Button>
        </div>
      </form>
    </div>
  );
}

// ---------- my tickets ----------
type Filter = 'open' | 'action' | 'closed' | 'all';
function MyTickets({ items, initial, onOpen, onRaise }: { items: SelfTicket[] | null; initial: Filter; onOpen: (id: number) => void; onRaise: () => void }) {
  const [filter, setFilter] = useState<Filter>(initial);
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const all = items ?? [];
    return {
      open: all.filter((t) => !t.isResolved),
      action: all.filter((t) => t.waitingOnYou || t.canConfirm),
      closed: all.filter((t) => t.isResolved),
      all,
    };
  }, [items]);
  const term = q.trim().toLowerCase();
  const shown = groups[filter].filter((t) => !term || `${t.ref} ${t.subject} ${t.statusName} ${t.groupName ?? ''}`.toLowerCase().includes(term));
  const chips: [Filter, string][] = [['open', 'Open'], ['action', 'Needs you'], ['closed', 'Resolved & closed'], ['all', 'All']];
  return (
    <div className="mx-auto mt-5 max-w-4xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">My tickets</h2>
          <p className="text-sm text-muted">Everything you raised - by email, phone or here.</p>
        </div>
        <Button variant="primary" onClick={onRaise}><LifeBuoy size={14} /> Get help</Button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative sm:w-72">
          <span className="sr-only">Search my tickets</span>
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input className={cx(inputCls, 'pl-8')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by number or words" type="search" data-testid="self-tickets-search" />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {chips.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} aria-pressed={filter === k}
              className={cx('flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition', filter === k ? 'border-accent bg-accent/10 text-accent' : 'border-line bg-panel text-muted hover:text-ink', k === 'action' && groups.action.length > 0 && filter !== k && 'border-warn/50 text-warn')}>
              {l}<span className="num rounded-full bg-sunken px-1.5 text-[10px] text-muted">{groups[k].length}</span>
            </button>
          ))}
        </div>
      </div>
      {!items ? <div className="grid h-32 place-items-center"><Spinner /></div> : !shown.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-panel p-8 text-center">
          <Inbox size={28} className="mx-auto text-faint" />
          <p className="mt-2 text-sm font-semibold">{term ? 'No ticket matches your search.' : filter === 'action' ? 'Nothing needs you right now.' : 'Nothing here yet.'}</p>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2" data-testid="self-tickets">
          {shown.map((t) => <li key={t.id}><TicketCard t={t} onOpen={onOpen} /></li>)}
        </ul>
      )}
    </div>
  );
}

// ---------- one ticket ----------
function TicketDetail({ id, me, onBack, onChanged }: { id: number; me: SelfMe; onBack: () => void; onChanged: () => void }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof selfTicket>> | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [note, setNote] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const tray = usePendingFiles(me.files?.perFileMb ?? 5, me.files?.filesPerAction ?? 5);
  const load = useCallback(() => { selfTicket(id).then(setData).catch((e) => setMsg(errText(e, 'Could not load.'))); }, [id]);
  useEffect(load, [load]);

  const send = async () => {
    setBusy(true);
    setMsg('');
    setNote('');
    try {
      if (reply.trim()) await selfReply(id, reply);
      const failed: string[] = [];
      for (const p of tray.ready) {
        try { await selfUpload(id, blobOf(p), uploadName(p)); } catch (e) { failed.push(`${p.name} (${errText(e, 'not sent')})`); }
      }
      if (failed.length) setMsg(`These files could not be added: ${failed.join(', ')}.`);
      tray.clear();
      setReply('');
      load();
      onChanged();
    } catch (e) { setMsg(errText(e, 'Could not send.')); } finally { setBusy(false); }
  };
  const confirm = async () => {
    setBusy(true);
    setMsg('');
    try {
      const r = await selfConfirm(id);
      setNote(r.closed ? 'Thank you - the ticket is closed.' : 'Thank you - the team has your confirmation and will close the ticket.');
      load();
      onChanged();
    } catch (e) { setMsg(errText(e, 'Could not confirm.')); } finally { setBusy(false); }
  };

  if (!data) return <div className="mt-6">{msg ? <Notice tone="bad">{msg}</Notice> : <div className="grid h-32 place-items-center"><Spinner /></div>}</div>;
  const t = data.ticket;
  const canSend = (reply.trim().length > 0 || tray.ready.length > 0) && !busy;
  return (
    <div className="mx-auto mt-5 max-w-3xl space-y-4" data-testid="self-ticket">
      <button type="button" onClick={onBack} className="-ml-2 inline-flex h-9 items-center gap-1 rounded-lg px-2 text-[13px] font-bold text-accent hover:bg-sunken"><ArrowLeft size={14} /> My tickets</button>
      <div className="rounded-2xl border border-line bg-panel p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center gap-2"><span className="num text-sm font-bold text-accent">{t.ref}</span><StatusPill t={t} /><span className="text-xs text-muted">{t.typeLabel} · priority {t.priorityLabel}</span></div>
        <h2 className="mt-1 text-lg font-extrabold leading-snug">{t.subject}</h2>
        <p className="text-xs text-muted">{[t.deskName, t.category, t.function].filter(Boolean).join(' › ') || 'Being reviewed by the service desk'}{t.groupName ? ` · ${t.groupName}` : ''}{t.agentName ? ` · ${t.agentName}` : ''}</p>
        <Stepper t={t} />
        {!t.isResolved && (
          <div className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
            <Due label={t.firstRespondedAt ? 'First response' : 'We will respond by'} at={t.firstRespondedAt ?? t.firstResponseDueAt} done={Boolean(t.firstRespondedAt)} />
            <Due label="Target resolution by" at={t.resolutionDueAt} done={false} />
          </div>
        )}
      </div>

      {note && <Notice tone="good">{note}</Notice>}
      {t.canConfirm && (
        <div className="flex flex-col gap-3 rounded-2xl border border-good/40 bg-good/[0.05] p-4 sm:flex-row sm:items-center" data-testid="self-confirm-box">
          <CheckCircle2 size={22} className="shrink-0 text-good" />
          <div className="min-w-0 flex-1"><div className="text-sm font-bold">The team thinks this is fixed. Does it work now?</div><div className="text-xs text-muted">Your answer helps us close it - or keep working on it.</div></div>
          <div className="flex gap-2">
            <Button variant="primary" disabled={busy} onClick={confirm} data-testid="self-confirm"><ThumbsUp size={14} /> Yes, it works</Button>
            <Button disabled={busy} onClick={() => { setReply('It is still not working: '); box.current?.focus(); }}><ThumbsDown size={14} /> No</Button>
          </div>
        </div>
      )}
      {t.waitingOnYou && !t.canConfirm && (
        <div className="flex items-center gap-3 rounded-2xl border border-warn/40 bg-warn/[0.06] p-4">
          <AlertTriangle size={20} className="shrink-0 text-warn" />
          <div className="text-sm"><b>The team needs something from you.</b> <span className="text-muted">Please read their last message and reply below.</span></div>
        </div>
      )}

      <section className="space-y-3" aria-label="Conversation">
        {t.description && <Bubble mine author="You" at={t.createdAt} html={t.description} />}
        {data.conversation.map((c) => <Bubble key={c.id} mine={c.mine} author={c.author} at={c.at} html={c.html} />)}
        {!data.conversation.length && <p className="text-center text-xs text-muted">No replies yet - the team will reply here and by email.</p>}
      </section>

      {data.files && data.files.length > 0 && (
        <div className="rounded-2xl border border-line bg-panel p-3 text-xs shadow-card">
          <div className="mb-1 font-bold">Your files</div>
          <ul className="flex flex-wrap gap-1.5">{data.files.map((f) => <li key={f.id} className="flex items-center gap-1 rounded-full bg-sunken px-2.5 py-1"><FileText size={12} />{f.name}</li>)}</ul>
        </div>
      )}

      {!t.isClosed ? (
        <div className="sticky bottom-3 rounded-2xl border border-line bg-panel p-3 shadow-pop">
          <textarea ref={box} rows={3} className={textareaCls} value={reply} onChange={(e) => setReply(e.target.value)} onPaste={me.files ? tray.onPaste : undefined}
            placeholder={t.isResolved ? 'Still not working? Tell us and we will reopen it.' : 'Add information or ask a question...'} aria-label="Your reply" data-testid="self-reply" />
          {me.files && <div className="mt-2"><FileTray files={tray} maxFiles={me.files.filesPerAction} compact label="Attach" testId="self-reply-files" /></div>}
          {msg && <div className="mt-2"><Notice tone="bad" onClose={() => setMsg('')}>{msg}</Notice></div>}
          <div className="mt-2 flex justify-end"><Button variant="primary" onClick={send} disabled={!canSend}>{busy ? <Spinner /> : <Send size={14} />} Send</Button></div>
        </div>
      ) : (
        <p className="rounded-2xl border border-line bg-panel p-4 text-center text-xs text-muted">This ticket is closed. If the problem comes back, raise a new request and mention {t.ref}.</p>
      )}
    </div>
  );
}

function Due({ label, at, done }: { label: string; at: string | null; done: boolean }) {
  const late = !done && at && new Date(at).getTime() < Date.now();
  return (
    <div className={cx('flex items-center gap-2 rounded-xl p-2.5', done ? 'bg-good/5' : late ? 'bg-warn/10' : 'bg-sunken')}>
      {done ? <CheckCircle2 size={14} className="text-good" /> : <Clock size={14} className={late ? 'text-warn' : 'text-muted'} />}
      <div><div className="text-2xs text-muted">{label}</div><div className="num font-bold">{at ? fmtDateTime(at) : '-'}{late ? ' · a little late, sorry' : ''}</div></div>
    </div>
  );
}

function Bubble({ mine, author, at, html }: { mine: boolean; author: string; at: string; html: string }) {
  return (
    <div className={cx('flex gap-2', mine && 'flex-row-reverse')}>
      <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold', mine ? 'bg-accent text-white' : 'bg-plum text-white')}>{mine ? 'You' : (author[0] ?? 'S').toUpperCase()}</span>
      <div className={cx('max-w-[85%] rounded-2xl border p-3 text-sm', mine ? 'rounded-tr-sm border-accent/25 bg-accent/[0.05]' : 'rounded-tl-sm border-line bg-panel')}>
        <div className="mb-1 text-[11px] font-bold text-muted">{author} · {fmtDateTime(at)}</div>
        <div className="prose-sm break-words" dangerouslySetInnerHTML={{ __html: clean(html) }} />
      </div>
    </div>
  );
}

// ---------- article reader ----------
// ---------- my assets (2026-12-06, migration 7.17) ----------
function MyAssets({ data, onChanged, onProblem }: { data: { items: SelfAsset[]; past: SelfAsset[] }; onChanged: () => void; onProblem: (a: SelfAsset) => void }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const confirm = async (a: SelfAsset) => {
    setBusy(a.id); setMsg(null);
    try { await selfAcknowledgeAsset(a.id); setMsg({ tone: 'good', text: `Thank you - you confirmed you received ${a.code}.` }); onChanged(); } catch (e) { setMsg({ tone: 'bad', text: errText(e, 'Could not confirm.') }); } finally { setBusy(null); }
  };
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  return (
    <div className="mx-auto mt-5 max-w-4xl space-y-4" data-testid="self-assets">
      <div><h2 className="text-xl font-extrabold tracking-tight">My assets</h2><p className="text-sm text-muted">The IT assets handed over to you. Please check the asset tag and serial number, and confirm you received them. Something wrong with one? Report it from here.</p></div>
      {msg && <Notice tone={msg.tone} onClose={() => setMsg(null)}>{msg.text}</Notice>}
      {data.items.length === 0 ? <p className="rounded-2xl border border-line bg-panel p-4 text-sm text-muted">Nothing is handed over to you right now.</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.items.map((a) => (
            <div key={a.id} className="overflow-hidden rounded-2xl border border-line bg-panel shadow-sm">
              <div className="flex gap-3 p-3">
                <CatalogPicture item={{ id: a.ciId, name: `${a.ciClass} ${a.name}`, icon: null, image: null }} className="h-16 w-24 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <div className="num text-2xs font-bold text-accent">{a.code}</div>
                  <div className="truncate font-bold">{a.name}</div>
                  <div className="text-2xs text-muted">{[a.ciClass, a.serialNo ? `S/N ${a.serialNo}` : null].filter(Boolean).join(' · ')}</div>
                </div>
              </div>
              <div className="space-y-1 border-t border-line px-3 py-2 text-2xs">
                <div>Handed over on <b>{fmtDate(a.assignedAt)}</b>{a.accessories ? <> · with {a.accessories}</> : null}</div>
                {a.expectedReturn && <div className={a.expectedReturn < today ? 'font-bold text-bad' : 'text-muted'}>Please return by {fmtDate(a.expectedReturn)}</div>}
                {a.warrantyEnd && <div className="text-muted">Warranty until {fmtDate(a.warrantyEnd)}</div>}
              </div>
              <div className="flex flex-wrap gap-2 border-t border-line bg-sunken/50 px-3 py-2">
                {a.acknowledgedAt
                  ? <span className="flex items-center gap-1 text-2xs font-bold text-good"><CheckCircle2 size={13} /> You confirmed receipt</span>
                  : <Button size="sm" variant="primary" disabled={busy === a.id} onClick={() => confirm(a)}>{busy === a.id ? <Spinner /> : <CheckCircle2 size={13} />} I received it</Button>}
                <Button size="sm" onClick={() => onProblem(a)}><Wrench size={13} /> Report a problem</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {data.past.length > 0 && (
        <details className="rounded-2xl border border-line bg-panel p-3 text-sm">
          <summary className="cursor-pointer font-bold">Returned earlier ({data.past.length})</summary>
          <ul className="mt-2 space-y-1 text-2xs">{data.past.map((a) => <li key={a.id} className="flex flex-wrap gap-2"><span className="num font-semibold">{a.code}</span><span>{a.name}</span><span className="text-muted">{fmtDate(a.assignedAt)} → {a.returnedAt ? fmtDate(a.returnedAt) : ''}</span></li>)}</ul>
        </details>
      )}
    </div>
  );
}

function ArticleModal({ id, onClose, onRaise }: { id: number | null; onClose: () => void; onRaise?: () => void }) {
  const [a, setA] = useState<Awaited<ReturnType<typeof selfArticle>> | null>(null);
  const [error, setError] = useState('');
  const [voted, setVoted] = useState<boolean | null>(null);
  useEffect(() => {
    setA(null); setError(''); setVoted(null);
    if (id) selfArticle(id).then(setA).catch((e) => setError(errText(e, 'Could not open the article.')));
  }, [id]);
  const vote = (helpful: boolean) => { setVoted(helpful); if (id) selfArticleFeedback(id, helpful).catch(() => {}); };
  const body: ReactNode = error ? <Notice>{error}</Notice> : !a ? <div className="grid h-24 place-items-center"><Spinner /></div> : (
    <div data-testid="self-article">
      <div className="prose-sm break-words text-[14px] leading-relaxed" dangerouslySetInnerHTML={{ __html: clean(a.body.includes('<') ? a.body : a.body.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')) }} />
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
        {voted === null ? (
          <>
            <span className="font-semibold">Did this solve your problem?</span>
            <Button size="sm" onClick={() => vote(true)} data-testid="self-article-yes"><ThumbsUp size={13} /> Yes</Button>
            <Button size="sm" onClick={() => vote(false)}><ThumbsDown size={13} /> No</Button>
          </>
        ) : voted ? (
          <span className="flex items-center gap-1.5 font-semibold text-good"><CheckCircle2 size={15} /> Great - glad it helped. No ticket needed.</span>
        ) : (
          <>
            <span className="text-muted">Sorry about that - raise a request and we will help.</span>
            {onRaise && <Button size="sm" variant="primary" onClick={onRaise}>Raise a request</Button>}
          </>
        )}
      </div>
    </div>
  );
  return <Modal open={id !== null} onClose={onClose} title={<span className="flex items-center gap-2"><BookOpen size={15} className="text-accent" />{a?.title ?? 'Help article'}</span>} width={720}>{body}</Modal>;
}
