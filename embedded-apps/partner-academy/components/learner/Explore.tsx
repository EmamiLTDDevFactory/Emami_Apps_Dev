'use client';
import { useMemo, useState } from 'react';
import * as I from '../icons';
import { Button, Empty, Modal, SearchBox, useUi } from '../ui';
import { enroll, errText } from '@/lib/api';
import type { CatalogCourse, LearnerHome } from '@/lib/types';
import { CatalogCard } from './CourseCards';
import { Cover, SectionTitle, Stars, TYPE_META, TypeIcon, type Auth } from './common';

export default function Explore({ home, auth, openId, setOpenId, onEnrolled }: {
  home: LearnerHome; auth: Auth; openId: string | null; setOpenId: (id: string | null) => void; onEnrolled: (courseId: string) => void;
}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const cats = [...new Set(home.catalog.map((c) => c.category).filter(Boolean))] as string[];
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return home.catalog.filter((c) => (!cat || c.category === cat) && (!t || c.title.toLowerCase().includes(t) || (c.description || '').toLowerCase().includes(t)));
  }, [home.catalog, q, cat]);
  const open = home.catalog.find((c) => c.courseId === openId) || null;

  return (
    <div className="fade-up space-y-6">
      <section className="hero-mesh grain relative overflow-hidden rounded-[28px] px-6 py-9 text-white shadow-lift sm:px-10">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-orange-300">Course catalog</p>
        <h1 className="mt-1 font-display text-[30px] font-extrabold tracking-tight sm:text-[38px]">Explore and grow</h1>
        <p className="mt-2 max-w-xl text-[14.5px] text-white/75">Optional courses from Emami you can join any time, at your own pace. Earn certificates and XP for each one.</p>
        <div className="mt-5 max-w-lg"><SearchBox value={q} onChange={setQ} placeholder="Search courses" className="w-full [&_input]:h-11 [&_input]:rounded-2xl [&_input]:border-0 [&_input]:shadow-lg" /></div>
      </section>
      {cats.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {['', ...cats].map((c) => (
            <button key={c || 'all'} type="button" onClick={() => setCat(c)} className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition ${cat === c ? 'bg-plum text-white shadow-glow' : 'bg-white text-sap-ink ring-1 ring-sap-line hover:ring-plum/40'}`}>{c || 'All'}</button>
          ))}
        </div>
      )}
      <section>
        <SectionTitle title={cat || 'All courses'} sub={`${list.length} course${list.length === 1 ? '' : 's'}`} />
        {list.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((c) => <CatalogCard key={c.courseId} c={c} onOpen={() => setOpenId(c.courseId)} />)}
          </div>
        ) : <div className="glass rounded-3xl"><Empty icon={<I.Compass size={24} />} title={home.catalog.length ? 'No course matches' : 'Nothing in the catalog yet'} sub={home.catalog.length ? 'Try another search.' : 'New optional courses will appear here.'} /></div>}
      </section>
      {open && <CatalogDetail c={open} auth={auth} viewAs={!!home.viewAs} onClose={() => setOpenId(null)} onEnrolled={onEnrolled} />}
    </div>
  );
}

function CatalogDetail({ c, auth, viewAs, onClose, onEnrolled }: { c: CatalogCourse; auth: Auth; viewAs: boolean; onClose: () => void; onEnrolled: (id: string) => void }) {
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={c.title} onClose={onClose} width="max-w-2xl"
      footer={<><Button onClick={onClose}>Close</Button><Button variant="primary" size="lg" busy={busy} disabled={viewAs} onClick={async () => {
        setBusy(true);
        try { await enroll(c.courseId, auth); toast(`You joined ${c.title}`); onEnrolled(c.courseId); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
      }}><I.Plus size={15} /> Join this course</Button></>}>
      <Cover c={c} className="h-40" />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-semibold text-sap-muted">
        {c.category && <span className="font-bold text-plum">{c.category}</span>}
        {c.level && <span>{c.level}</span>}
        <span>{c.modules.length} modules</span>
        {c.durationMin > 0 && <span>{c.durationMin} min</span>}
        {c.rating && c.rating.n > 0 && <span className="flex items-center gap-1"><Stars value={c.rating.avg} size={12} /> {c.rating.avg.toFixed(1)} ({c.rating.n})</span>}
        <span>{c.enrolled} learner{c.enrolled === 1 ? '' : 's'}</span>
      </div>
      {c.description && <p className="mt-3 text-[14px] leading-relaxed text-sap-ink">{c.description}</p>}
      {c.objectives.length > 0 && (
        <div className="mt-5 rounded-2xl bg-sap-head p-4">
          <p className="text-[12px] font-extrabold uppercase tracking-wide text-sap-muted">What you&apos;ll learn</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">{c.objectives.map((o, i) => <li key={i} className="flex gap-2 text-[13px]"><I.Check size={15} className="mt-0.5 shrink-0 text-emerald-600" />{o}</li>)}</ul>
        </div>
      )}
      <p className="mb-2 mt-5 text-[12px] font-extrabold uppercase tracking-wide text-sap-muted">Course content</p>
      <ol className="space-y-2">
        {c.modules.map((m, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl border border-sap-line px-3 py-2.5">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${(TYPE_META[m.type] || TYPE_META.scorm).cls}`}><TypeIcon type={m.type} size={15} /></span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{i + 1}. {m.title}</span>
            <span className="text-[11.5px] text-sap-muted">{(TYPE_META[m.type] || TYPE_META.scorm).label}{m.durationMin ? ` · ${m.durationMin} min` : ''}</span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
