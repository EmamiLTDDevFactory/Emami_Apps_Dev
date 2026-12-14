'use client';
import { useEffect, useState } from 'react';
import * as I from '../icons';
import { Banner, Button, Chip, Empty, Field, Modal, PageHeader, Skeleton, Tabs, Toggle, useLoad, useUi } from '../ui';
import { announcements, deleteAnnouncement, errText, saveAnnouncement } from '@/lib/api';
import { fmtDate, todayYmd } from '@/lib/format';
import type { Announcement } from '@/lib/types';
import { Rich } from './kit';
import { useData } from './data';

const TONES = {
  info: { label: 'Information', cls: 'from-[#2740B5] to-[#4B2DB1]', chip: 'indigo' as const, icon: I.Megaphone },
  success: { label: 'Good news', cls: 'from-emerald-600 to-teal-500', chip: 'green' as const, icon: I.Sparkles },
  warning: { label: 'Important', cls: 'from-orange-500 to-amber-500', chip: 'amber' as const, icon: I.Alert },
};

type Draft = { id?: string; title: string; body: string; tone: Announcement['tone']; pinned: boolean; startsOn: string; endsOn: string; orgIds: string[] };
const stateOf = (a: Pick<Announcement, 'startsOn' | 'endsOn'>, today: string) => (a.startsOn && a.startsOn > today ? 'scheduled' : a.endsOn && a.endsOn < today ? 'ended' : 'live');

export default function Announcements({ arg, nonce }: { arg?: string; nonce?: number }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const list = useLoad(announcements, []);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [tab, setTab] = useState<'live' | 'scheduled' | 'ended'>('live');
  const today = todayYmd();
  const all = list.data || [];
  const count = (t: string) => all.filter((a) => stateOf(a, today) === t).length;
  const shown = all.filter((a) => stateOf(a, today) === tab).sort((a, b) => Number(b.pinned) - Number(a.pinned) || String(b.createdAt).localeCompare(String(a.createdAt)));

  const remove = async (a: Announcement) => {
    if (!(await confirm({ title: `Delete "${a.title}"?`, body: 'Learners will no longer see it.', ok: 'Delete', danger: true }))) return;
    try { await deleteAnnouncement(a.id); toast('Announcement deleted'); list.reload(); } catch (e) { toast(errText(e), 'error'); }
  };
  const blank: Draft = { title: '', body: '', tone: 'info', pinned: false, startsOn: today, endsOn: '', orgIds: [] };
  useEffect(() => { if (arg === 'new' && d.me.canEdit) setEdit(blank); }, [arg, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <PageHeader title="Announcements" sub="News and reminders shown at the top of every learner's home page."
        right={d.me.canEdit ? <Button variant="primary" onClick={() => setEdit(blank)}><I.Megaphone size={15} /> New announcement</Button> : undefined} />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'live', label: 'Live', count: count('live') }, { id: 'scheduled', label: 'Scheduled', count: count('scheduled') }, { id: 'ended', label: 'Ended', count: count('ended') }]} /></div>
      {list.error ? <Banner tone="error">{list.error}</Banner> : list.loading && !list.data ? (
        <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
      ) : !shown.length ? (
        <div className="glass rounded-2xl"><Empty icon={<I.Megaphone size={24} />} title={tab === 'live' ? 'No live announcements' : `Nothing ${tab}`}
          sub="Use announcements for deadlines, new courses or a word from Emami. Learners see them as a banner on their home page."
          action={d.me.canEdit && tab === 'live' ? <Button variant="primary" onClick={() => setEdit(blank)}>Write the first one</Button> : undefined} /></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {shown.map((a) => (
            <article key={a.id} className="glass card-hover flex flex-col overflow-hidden rounded-2xl">
              <Preview a={a} compact />
              <div className="flex flex-wrap items-center gap-2 border-t border-sap-line/70 px-4 py-2.5 text-[11.5px] text-sap-muted">
                <Chip tone={TONES[a.tone].chip}>{TONES[a.tone].label}</Chip>
                {a.pinned && <Chip tone="violet"><I.Pin size={10} /> Pinned</Chip>}
                <span><I.Calendar size={11} className="mr-1 inline" />{fmtDate(a.startsOn)} → {a.endsOn ? fmtDate(a.endsOn) : 'no end'}</span>
                <span><I.Users size={11} className="mr-1 inline" />{a.orgIds.length ? a.orgIds.map((id) => d.maps.orgName(id)).join(', ') : 'Everyone'}</span>
                {d.me.canEdit && (
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setEdit({ id: a.id, title: a.title, body: a.body, tone: a.tone, pinned: a.pinned, startsOn: a.startsOn || '', endsOn: a.endsOn || '', orgIds: a.orgIds })}><I.Pencil size={13} /> Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => void remove(a)} aria-label="Delete"><I.Trash size={13} /></Button>
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {edit && <Editor draft={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); list.reload(); }} />}
    </>
  );
}

function Preview({ a, compact }: { a: Pick<Announcement, 'title' | 'body' | 'tone' | 'pinned'>; compact?: boolean }) {
  const t = TONES[a.tone] || TONES.info;
  const Ic = t.icon;
  return (
    <div className={`relative overflow-hidden bg-gradient-to-r ${t.cls} px-5 py-4 text-white ${compact ? '' : 'rounded-2xl shadow-lift'}`}>
      <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative flex gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25"><Ic size={19} /></span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-display text-[16px] font-extrabold">{a.title || 'Announcement title'}{a.pinned && <I.Pin size={13} />}</p>
          <p className="mt-0.5 whitespace-pre-line text-[13px] leading-relaxed text-white/90">{a.body ? <Rich text={a.body} /> : 'The message learners will read.'}</p>
        </div>
      </div>
    </div>
  );
}

function Editor({ draft, onClose, onSaved }: { draft: Draft; onClose: () => void; onSaved: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const [f, setF] = useState<Draft>(draft);
  const [everyone, setEveryone] = useState(!draft.orgIds.length);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    setErr('');
    if (f.title.trim().length < 3) { setErr('Give it a title.'); return; }
    if (!f.body.trim()) { setErr('Write the message.'); return; }
    if (f.endsOn && f.startsOn && f.endsOn < f.startsOn) { setErr('The end date is before the start date.'); return; }
    if (!everyone && !f.orgIds.length) { setErr('Choose at least one organisation, or show it to everyone.'); return; }
    setBusy(true);
    try {
      await saveAnnouncement({ id: f.id, title: f.title.trim(), body: f.body.trim(), tone: f.tone, pinned: f.pinned, startsOn: f.startsOn || null, endsOn: f.endsOn || null, orgIds: everyone ? [] : f.orgIds });
      toast(f.id ? 'Announcement updated' : 'Announcement published');
      onSaved();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={f.id ? 'Edit announcement' : 'New announcement'} sub="Shown on the learner home page between the start and end dates." onClose={onClose} width="max-w-4xl"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" busy={busy} onClick={() => void save()}><I.Send size={14} /> {f.id ? 'Save' : 'Publish'}</Button></>}>
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-4">
          <Field label="Title" required><input className="field field-lg" autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Cyber Security training due 18 Dec" /></Field>
          <Field label="Message" required hint="**bold** supported"><textarea rows={4} className="field" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Style</p>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(TONES) as Announcement['tone'][]).map((t) => (
                <button key={t} type="button" onClick={() => setF({ ...f, tone: t })} className={`rounded-xl border-2 p-2 text-left transition ${f.tone === t ? 'border-plum' : 'border-sap-line hover:border-plum/40'}`}>
                  <span className={`block h-6 rounded-md bg-gradient-to-r ${TONES[t].cls}`} />
                  <span className="mt-1 block text-[12px] font-bold">{TONES[t].label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Show from"><input type="date" className="field" value={f.startsOn} onChange={(e) => setF({ ...f, startsOn: e.target.value })} /></Field>
            <Field label="Until" hint="Empty = no end"><input type="date" className="field" value={f.endsOn} onChange={(e) => setF({ ...f, endsOn: e.target.value })} /></Field>
          </div>
          <Toggle checked={f.pinned} onChange={(v) => setF({ ...f, pinned: v })} label="Pin to the top" hint="Pinned announcements are shown first" />
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Audience</p>
            <div className="flex gap-2">
              {[true, false].map((v) => <button key={String(v)} type="button" onClick={() => setEveryone(v)} className={`rounded-xl px-3 py-1.5 text-[12.5px] font-bold ${everyone === v ? 'bg-plum text-white' : 'bg-sap-head text-sap-muted'}`}>{v ? 'Everyone' : 'Chosen organisations'}</button>)}
            </div>
            {!everyone && (
              <div className="scroll-thin mt-2 max-h-40 space-y-1 overflow-y-auto rounded-xl p-2 ring-1 ring-sap-line">
                {d.boot.master.org.filter((o) => o.active).map((o) => (
                  <label key={o.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-[13px] hover:bg-sap-head">
                    <input type="checkbox" className="accent-[#4338CA]" checked={f.orgIds.includes(o.id)} onChange={() => setF({ ...f, orgIds: f.orgIds.includes(o.id) ? f.orgIds.filter((x) => x !== o.id) : [...f.orgIds, o.id] })} />
                    {o.name}
                  </label>
                ))}
                {!d.boot.master.org.length && <p className="px-2 py-1 text-[12px] text-sap-muted">No organisations yet.</p>}
              </div>
            )}
          </div>
        </div>
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-sap-muted"><I.Eye size={13} /> Learner preview</p>
          <div className="rounded-3xl bg-[#F3F5FB] p-4 ring-1 ring-sap-line">
            <div className="mb-3 h-16 rounded-2xl bg-gradient-to-br from-[#2740B5] via-[#3732A8] to-[#5B2DB1] opacity-90" />
            <Preview a={f} />
            <div className="mt-3 grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-white ring-1 ring-sap-line" />)}</div>
          </div>
          {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
        </div>
      </div>
    </Modal>
  );
}
