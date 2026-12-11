'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as I from '../icons';
import { Banner, Button, Chip, Empty, Field, Modal, PageHeader, Progress, SearchBox, Select, Tabs, Toggle, useUi } from '../ui';
import { coverUrl, deleteCourse, deleteModule, editModule, errText, removeCover, saveConfig, saveCourse, saveCourseMeta, uploadCover, uploadModule } from '@/lib/api';
import { COURSE_COLORS, colorOf, fmtDate, fmtSize, isDone, pct } from '@/lib/format';
import type { Course, Level, Module, ModuleType } from '@/lib/types';
import { useData } from './data';
import { AssignModal } from './Assignments';
import { Menu, Stars, TYPE_META, TypeChip, TypeIcon } from './kit';
import LessonEditor from './LessonEditor';
import QuizBuilder from './QuizBuilder';

const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];
const courseBody = (c: Course, modules: string[]) => ({ id: c.id, title: c.title, category: c.category || '', description: c.description || '', modules, sequential: c.sequential, color: c.color || undefined });
const isNative = (t: ModuleType) => t === 'lesson' || t === 'quiz';

/** Course hero art: uploaded cover, else the gradient pattern. */
export function CoverArt({ course, className = 'h-36', children }: { course: Pick<Course, 'cover' | 'color' | 'title'>; className?: string; children?: React.ReactNode }) {
  const col = colorOf(course.color);
  const [broken, setBroken] = useState(false);
  const src = !broken && course.cover ? coverUrl(course.cover) : '';
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${col.from}, ${col.to})` }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" onError={() => setBroken(true)} />
      ) : (
        <svg className="absolute inset-0 h-full w-full opacity-25" aria-hidden="true" preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 200">
          <circle cx="340" cy="30" r="90" fill="none" stroke="white" strokeWidth="14" /><circle cx="340" cy="30" r="45" fill="none" stroke="white" strokeWidth="8" />
          <path d="M-20 170 Q 80 110 180 170 T 380 170" fill="none" stroke="white" strokeWidth="6" /><circle cx="60" cy="50" r="6" fill="white" /><circle cx="110" cy="80" r="4" fill="white" />
        </svg>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
      {children && <div className="relative h-full">{children}</div>}
    </div>
  );
}

export default function Courses({ arg, nonce }: { arg?: string; nonce?: number }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const { boot, rows } = d;
  const [tab, setTab] = useState<'courses' | 'library'>('courses');
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<ModuleType | ''>('');
  const [wizard, setWizard] = useState<{ course: Course | null; preselect?: string[] } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editMod, setEditMod] = useState<Module | null>(null);
  const [native, setNative] = useState<{ type: 'lesson' | 'quiz'; module: Module | null } | null>(null);
  const [assignFor, setAssignFor] = useState<string | null>(null);
  const [addTo, setAddTo] = useState<Module | null>(null);

  useEffect(() => {
    if (!d.me.canEdit && arg !== undefined && !arg.startsWith('course:')) return;
    if (arg === 'upload') setUploading(true);
    else if (arg === 'lesson' || arg === 'quiz') setNative({ type: arg, module: null });
    else if (arg === 'course') setWizard({ course: null });
    else if (arg?.startsWith('course:')) { const c = boot.courses.find((x) => x.id === arg.slice(7)); if (c && d.me.canEdit) setWizard({ course: c }); else setTab('courses'); }
  }, [arg, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const usage = useMemo(() => {
    const m = new Map<string, Course[]>();
    for (const c of boot.courses) for (const id of c.modules) m.set(id, [...(m.get(id) || []), c]);
    return m;
  }, [boot.courses]);
  const annualIds = new Set(boot.config.annual.on ? boot.config.annual.courses.map((a) => a.courseId) : []);
  const t = q.trim().toLowerCase();
  const courses = boot.courses.filter((c) => !t || c.title.toLowerCase().includes(t) || (c.category || '').toLowerCase().includes(t));
  const modules = boot.modules.filter((m) => (!typeFilter || m.type === typeFilter) && (!t || m.title.toLowerCase().includes(t) || m.fileName?.toLowerCase().includes(t)));
  const typeCounts = boot.modules.reduce<Record<string, number>>((a, m) => ({ ...a, [m.type]: (a[m.type] || 0) + 1 }), {});

  const removeModule = async (m: Module) => {
    const used = usage.get(m.id) || [];
    if (!(await confirm({ title: `Delete module "${m.title}"?`, danger: true, ok: 'Delete module',
      body: <>The {isNative(m.type) ? 'content' : 'file'} and all learner progress on this module are deleted.{used.length ? <> It is removed from {used.length} course{used.length === 1 ? '' : 's'}: <b>{used.map((c) => c.title).join(', ')}</b>.</> : null}</> }))) return;
    try { await deleteModule(m.id); toast('Module deleted'); await d.reload(); } catch (e) { toast(errText(e), 'error'); }
  };
  const editModuleAny = (m: Module) => (isNative(m.type) ? setNative({ type: m.type as 'lesson' | 'quiz', module: m }) : setEditMod(m));

  const createMenu = (
    <Menu width="w-80" items={[
      { label: 'Write a lesson', hint: 'Rich reading page with key points and callouts', icon: <TypeIcon type="lesson" size={32} />, onClick: () => setNative({ type: 'lesson', module: null }) },
      { label: 'Build a quiz', hint: 'Graded questions, pass mark, attempts, explanations', icon: <TypeIcon type="quiz" size={32} />, onClick: () => setNative({ type: 'quiz', module: null }) },
      { label: 'Upload a file', hint: 'SCORM 1.2 / 2004 (.zip), video (MP4) or PDF', icon: <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-50 text-sky-600"><I.Upload size={15} /></span>, onClick: () => setUploading(true) },
      { label: 'New course', hint: 'Combine modules into a course in 3 steps', icon: <span className="grid h-8 w-8 place-items-center rounded-xl bg-plum-soft text-plum"><I.Layers size={15} /></span>, onClick: () => setWizard({ course: null }) },
    ]} trigger={(open, isOpen) => <Button variant="primary" onClick={open} aria-expanded={isOpen}><I.Plus size={15} /> Create <I.ChevronDown size={14} /></Button>} />
  );

  return (
    <>
      <PageHeader title="Courses & Modules" sub="Build lessons and quizzes right here, or upload SCORM, video and PDF. Combine modules into courses learners are assigned or can enrol in."
        right={d.me.canEdit ? createMenu : undefined} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'courses', label: 'Courses', count: boot.courses.length }, { id: 'library', label: 'Module library', count: boot.modules.length }]} />
        {tab === 'library' && (
          <div className="flex flex-wrap gap-1">
            {(['', 'lesson', 'quiz', 'scorm', 'video', 'pdf'] as const).map((tp) => (
              <button key={tp || 'all'} type="button" onClick={() => setTypeFilter(tp)} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition ${typeFilter === tp ? 'bg-sap-ink text-white' : 'bg-white text-sap-muted ring-1 ring-sap-line hover:text-sap-ink'}`}>
                {tp ? TYPE_META[tp].label : 'All'}<span className="tabular-nums opacity-70">{tp ? typeCounts[tp] || 0 : boot.modules.length}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex-1" />
        <SearchBox value={q} onChange={setQ} placeholder={tab === 'courses' ? 'Search courses' : 'Search modules'} />
      </div>

      {tab === 'courses' && (courses.length === 0 ? (
        <div className="glass rounded-2xl"><Empty icon={<I.BookOpen size={24} />} title={boot.courses.length ? 'No course matches' : 'No courses yet'} sub="Write a lesson, build a quiz or upload a SCORM package, then combine them into a course in three guided steps."
          action={d.me.canEdit && !boot.courses.length ? createMenu : undefined} /></div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {courses.map((c) => {
            const cr = rows.filter((r) => r.courseId === c.id);
            const done = cr.filter((r) => isDone(r.status)).length;
            const over = cr.filter((r) => r.overdue).length;
            const mins = c.modules.reduce((a, id) => a + (d.maps.module.get(id)?.durationMin || 0), 0);
            return (
              <article key={c.id} className="glass card-hover group flex flex-col overflow-hidden rounded-2xl">
                <CoverArt course={c} className="h-40">
                  <div className="flex h-full flex-col justify-between p-4 text-white">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider backdrop-blur">{c.category || 'Course'}</span>
                      {c.level && <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10.5px] font-bold backdrop-blur">{c.level}</span>}
                      {annualIds.has(c.id) && <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-extrabold text-plum-deep">Annual mandatory</span>}
                      {c.catalog && <span className="flex items-center gap-1 rounded-full bg-emerald-400 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-950"><I.Compass size={10} /> Catalog</span>}
                    </div>
                    <div>
                      <h3 className="font-display text-[18px] font-extrabold leading-snug drop-shadow">{c.title}</h3>
                      <p className="mt-1 flex flex-wrap gap-3 text-[11.5px] font-semibold text-white/90">
                        <span className="flex items-center gap-1"><I.Layers size={12} /> {c.modules.length} module{c.modules.length === 1 ? '' : 's'}</span>
                        {mins > 0 && <span className="flex items-center gap-1"><I.Clock size={12} /> {mins} min</span>}
                        <span className="flex items-center gap-1">{c.sequential ? <><I.Lock size={11} /> In order</> : 'Any order'}</span>
                      </p>
                    </div>
                  </div>
                </CoverArt>
                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-2 flex items-center gap-2 text-[12px]">
                    {c.rating ? <><Stars value={c.rating.avg} /><b className="tabular-nums">{c.rating.avg.toFixed(1)}</b><span className="text-sap-muted">({c.rating.n})</span></> : <span className="text-sap-muted">No ratings yet</span>}
                  </div>
                  {c.description && <p className="mb-3 line-clamp-2 text-[12.5px] text-sap-muted">{c.description}</p>}
                  <ol className="space-y-1.5">
                    {c.modules.slice(0, 4).map((id, i) => {
                      const m = d.maps.module.get(id);
                      return (
                        <li key={id} className="flex items-center gap-2 text-[12.5px]">
                          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-sap-head text-[10.5px] font-extrabold">{i + 1}</span>
                          <span className="min-w-0 flex-1 truncate">{m?.title}</span>
                          {m && <TypeIcon type={m.type} size={20} />}
                        </li>
                      );
                    })}
                    {c.modules.length > 4 && <li className="pl-7 text-[11.5px] text-sap-muted">+ {c.modules.length - 4} more</li>}
                    {!c.modules.length && <li className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-800">No modules yet: edit the course to add some.</li>}
                  </ol>
                  <div className="mt-auto pt-4">
                    <div className="mb-1.5 flex justify-between text-[11.5px] font-semibold text-sap-muted"><span>{cr.length} assigned · {done} completed{over ? <span className="text-orange"> · {over} overdue</span> : null}</span><span>{pct(done, cr.length)}%</span></div>
                    <Progress value={pct(done, cr.length)} tone="green" thin />
                    <div className="mt-4 flex flex-wrap gap-2">
                      {d.me.canEdit && <Button size="sm" variant="primary" disabled={!c.modules.length} onClick={() => setAssignFor(c.id)}><I.ClipboardList size={13} /> Assign</Button>}
                      {c.modules[0] && <Button size="sm" onClick={() => d.preview(c.modules[0])}><I.Eye size={13} /> Preview</Button>}
                      <Button size="sm" onClick={() => d.go('assignments', c.id)}><I.Users size={13} /> Learners</Button>
                      {d.me.canEdit && <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setWizard({ course: c })}><I.Pencil size={13} /> Edit</Button>}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ))}

      {tab === 'library' && (modules.length === 0 ? (
        <div className="glass rounded-2xl"><Empty icon={<I.Package size={24} />} title={boot.modules.length ? 'No module matches' : 'The library is empty'} sub="Write lessons and quizzes in the Academy, or upload SCORM 1.2 / 2004 packages (.zip from Storyline or Rise), MP4 videos and PDFs."
          action={d.me.canEdit && !boot.modules.length ? createMenu : undefined} /></div>
      ) : (
        <div className="glass overflow-hidden rounded-2xl">
          <div className="scroll-thin overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Module</th><th>Type</th><th>Size / items</th><th>Pass mark</th><th>Minutes</th><th>Used in</th><th>Updated</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {modules.map((m) => {
                  const used = usage.get(m.id) || [];
                  const qn = m.type === 'quiz' ? (m.content as { questions?: unknown[] } | null)?.questions?.length || 0 : 0;
                  const bl = m.type === 'lesson' ? (m.content as { blocks?: unknown[] } | null)?.blocks?.length || 0 : 0;
                  const pass = m.type === 'quiz' ? (m.content as { passMark?: number } | null)?.passMark ?? null : m.mastery;
                  return (
                    <tr key={m.id}>
                      <td><div className="flex items-center gap-2.5"><TypeIcon type={m.type} /><div className="min-w-0"><p className="max-w-[280px] truncate font-bold">{m.title}</p><p className="max-w-[280px] truncate text-[11px] text-sap-muted">{isNative(m.type) ? (m.description || 'Built in the Academy') : m.fileName} · rev {m.rev}</p></div></div></td>
                      <td><TypeChip m={m} /></td>
                      <td className="tabular-nums">{m.type === 'quiz' ? `${qn} question${qn === 1 ? '' : 's'}` : m.type === 'lesson' ? `${bl} block${bl === 1 ? '' : 's'}` : fmtSize(m.size)}</td>
                      <td className="tabular-nums">{pass !== null && pass !== undefined ? `${pass}%` : '—'}</td>
                      <td className="tabular-nums">{m.durationMin || '—'}</td>
                      <td>{used.length ? <span className="text-[12px]">{used.map((c) => c.title).join(', ')}</span> : <span className="text-[12px] font-semibold text-amber-700">Not in any course</span>}</td>
                      <td className="text-[12px] text-sap-muted">{fmtDate(m.updatedAt)}</td>
                      <td><div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" title="Preview" aria-label="Preview" onClick={() => d.preview(m.id)}><I.Eye size={14} /></Button>
                        {d.me.canEdit && !used.length && <Button size="sm" variant="secondary" onClick={() => setWizard({ course: null, preselect: [m.id] })}>Make a course</Button>}
                        {d.me.canEdit && <Button size="sm" variant="ghost" title="Add to a course" aria-label="Add to a course" onClick={() => setAddTo(m)}><I.Plus size={14} /></Button>}
                        {d.me.canEdit && <Button size="sm" variant="ghost" title={isNative(m.type) ? 'Edit content' : 'Edit'} aria-label="Edit" onClick={() => editModuleAny(m)}><I.Pencil size={14} /></Button>}
                        {d.me.canEdit && <Button size="sm" variant="ghost" title="Delete" aria-label="Delete" onClick={() => void removeModule(m)}><I.Trash size={14} /></Button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {uploading && <UploadModal onClose={() => setUploading(false)} onUploaded={(id, next) => {
        setUploading(false);
        if (next === 'new') setWizard({ course: null, preselect: [id] });
        else if (next && next !== 'library') { const c = d.maps.course.get(next); if (c) void saveCourse(courseBody(c, [...c.modules, id])).then(() => { toast(`Added to ${c.title}`); return d.reload(); }).catch((e) => toast(errText(e), 'error')); }
      }} />}
      {native?.type === 'lesson' && <LessonEditor module={native.module} onClose={() => setNative(null)} onSaved={(id) => { if (!native.module) { setTab('library'); toast('Tip: add it to a course from the library, or create a course with it.', 'info'); } void id; }} />}
      {native?.type === 'quiz' && <QuizBuilder module={native.module} onClose={() => setNative(null)} onSaved={() => { if (!native.module) setTab('library'); }} />}
      {wizard && <CourseWizard course={wizard.course} preselect={wizard.preselect} onClose={() => setWizard(null)} onAssign={(id) => { setWizard(null); setAssignFor(id); }} />}
      {editMod && <ModuleModal module={editMod} onClose={() => setEditMod(null)} />}
      {assignFor && <AssignModal courseId={assignFor} onClose={() => setAssignFor(null)} onDone={() => setAssignFor(null)} />}
      {addTo && <AddToCourse module={addTo} onClose={() => setAddTo(null)} />}
    </>
  );
}

// ------------------------------------------------------------ upload
const KIND = (name: string): 'video' | 'pdf' | 'scorm' | null => (/\.(mp4|webm|m4v)$/i.test(name) ? 'video' : /\.pdf$/i.test(name) ? 'pdf' : /\.zip$/i.test(name) ? 'scorm' : null);

export function UploadModal({ onClose, onUploaded, replace, inWizard }: { onClose: () => void; onUploaded: (moduleId: string, next?: string) => void; replace?: Module; inWizard?: boolean }) {
  const d = useData();
  const { toast } = useUi();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState(replace?.title || '');
  const [minutes, setMinutes] = useState<number | ''>(replace?.durationMin || '');
  const [mastery, setMastery] = useState<number | ''>(replace?.mastery ?? '');
  const [noSkip, setNoSkip] = useState(false);
  const [next, setNext] = useState('new');
  const [progress, setProgress] = useState<{ pct: number; phase: string } | null>(null);
  const [err, setErr] = useState('');
  const kind = file ? KIND(file.name) : null;
  const choose = (f: File) => {
    setErr('');
    const k = KIND(f.name);
    if (!k) { setErr('Choose a SCORM package (.zip), a video (.mp4, .webm, .m4v) or a PDF.'); return; }
    if (replace && replace.type !== k) { setErr(`Replace a ${TYPE_META[replace.type].label} module with the same kind of file.`); return; }
    setFile(f);
    if (!replace && !title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim());
  };
  const go = async () => {
    if (!file) return;
    setErr(''); setProgress({ pct: 0, phase: 'Starting' });
    try {
      const r = await uploadModule(file, { title, mastery: kind === 'scorm' ? mastery : '', durationMin: minutes, noSkip, replaceModuleId: replace?.id }, (p, phase) => setProgress({ pct: p, phase }));
      toast(replace ? `New version of "${r.title}" is live` : `Module "${r.title}" uploaded${r.version ? ` (SCORM ${r.version})` : ''}`);
      await d.reload();
      onUploaded(r.id, inWizard || replace ? undefined : next);
    } catch (e) { setErr(errText(e)); setProgress(null); }
  };
  const Ic = kind === 'video' ? I.Video : kind === 'pdf' ? I.FileText : I.Package;
  return (
    <Modal title={replace ? `Replace "${replace.title}"` : 'Upload a module'} sub={replace ? 'Learners keep their progress. The new file is used from their next launch.' : 'SCORM 1.2 / 2004 package (.zip), video (MP4 / WebM) or PDF document. Every file is malware-scanned.'} onClose={progress ? () => {} : onClose} width="max-w-xl"
      footer={<><Button onClick={onClose} disabled={!!progress}>Cancel</Button><Button variant="primary" busy={!!progress} disabled={!file || !title.trim()} onClick={() => void go()}><I.Upload size={15} /> {replace ? 'Upload new version' : 'Upload'}</Button></>}>
      <input ref={input} type="file" accept=".zip,.mp4,.webm,.m4v,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) choose(f); e.target.value = ''; }} />
      <button type="button" disabled={!!progress} onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) choose(f); }}
        className="flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-plum/30 bg-plum-soft/40 px-5 py-6 text-left transition hover:border-plum hover:bg-plum-soft">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-plum shadow-sm"><Ic size={22} /></span>
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-bold">{file ? file.name : 'Choose or drop a file'}</span>
          <span className="block text-[12px] text-sap-muted">{file ? `${fmtSize(file.size)} · ${kind === 'video' ? 'Video' : kind === 'pdf' ? 'PDF document' : 'SCORM package'}` : 'Large packages are uploaded in parts; you can keep this window open.'}</span>
        </span>
      </button>
      {!file && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11.5px]">
          {(['scorm', 'video', 'pdf'] as const).map((k) => <div key={k} className="rounded-xl bg-sap-head px-2 py-2"><TypeIcon type={k} size={26} /><p className="mt-1 font-bold">{TYPE_META[k].label}</p><p className="text-sap-muted">{k === 'scorm' ? '.zip · tracked' : k === 'video' ? '.mp4 .webm' : 'Read & confirm'}</p></div>)}
        </div>
      )}
      {file && (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Module title" required className="sm:col-span-3"><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Duration (minutes)" hint="Shown to learners"><input type="number" min={1} className="field" value={minutes} onChange={(e) => setMinutes(e.target.value ? Number(e.target.value) : '')} /></Field>
          {kind === 'scorm' && <Field label="Pass mark %" hint="Empty = from the package"><input type="number" min={0} max={100} className="field" value={mastery} onChange={(e) => setMastery(e.target.value ? Number(e.target.value) : '')} /></Field>}
          {kind === 'video' && !replace && <div className="sm:col-span-2 sm:pt-5"><Toggle checked={noSkip} onChange={setNoSkip} label="No skipping ahead" hint={`Learners cannot jump past what they have watched. Completed at ${d.boot.config.videoDonePct}% watched.`} /></div>}
          {kind === 'pdf' && <p className="self-end text-[12px] text-sap-muted sm:col-span-2">Learners read it in the Academy and confirm with “Mark as complete”.</p>}
        </div>
      )}
      {file && !replace && !inWizard && (
        <div className="mt-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-sap-muted">After upload</p>
          <div className="grid gap-2">
            {[['new', 'Create a new course with it', 'Guided course setup opens next'], ...d.boot.courses.map((c) => [c.id, `Add to "${c.title}"`, `Becomes module ${c.modules.length + 1}`]), ['library', 'Keep in the module library only', 'Use it in a course later']].slice(0, 7).map(([id, t, s]) => (
              <label key={id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${next === id ? 'border-plum bg-plum-soft/50' : 'border-sap-line'}`}>
                <input type="radio" name="next" checked={next === id} onChange={() => setNext(id)} className="accent-[#4338CA]" />
                <span><span className="block text-[13px] font-bold">{t}</span><span className="block text-[11.5px] text-sap-muted">{s}</span></span>
              </label>
            ))}
          </div>
        </div>
      )}
      {progress && (
        <div className="mt-5 rounded-xl bg-sap-head p-4">
          <div className="mb-2 flex justify-between text-[12.5px] font-bold"><span>{progress.phase}…</span><span className="tabular-nums">{progress.pct}%</span></div>
          <Progress value={progress.pct} />
        </div>
      )}
      {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
    </Modal>
  );
}

function ModuleModal({ module, onClose }: { module: Module; onClose: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const [f, setF] = useState({ title: module.title, mastery: module.mastery ?? ('' as number | ''), durationMin: module.durationMin ?? ('' as number | ''), noSkip: module.noSkip });
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState(false);
  if (replace) return <UploadModal replace={module} onClose={() => setReplace(false)} onUploaded={() => onClose()} />;
  return (
    <Modal title={<span className="flex items-center gap-2"><TypeIcon type={module.type} size={28} /> Edit module</span>} sub={`${module.type === 'scorm' ? `SCORM ${module.version}` : TYPE_META[module.type].label} · ${module.fileName} · revision ${module.rev}`} onClose={onClose}
      footer={<>
        <Button className="mr-auto" onClick={() => setReplace(true)}><I.Upload size={14} /> Replace file</Button>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" busy={busy} onClick={async () => {
          setBusy(true);
          try { await editModule(module.id, f); toast('Module saved'); await d.reload(); onClose(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
        }}>Save</Button>
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" required className="sm:col-span-2"><input className="field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Duration (minutes)"><input type="number" className="field" value={f.durationMin} onChange={(e) => setF({ ...f, durationMin: e.target.value ? Number(e.target.value) : '' })} /></Field>
        {module.type === 'scorm' ? (
          <Field label="Pass mark %" hint="Used when the package reports a score but no pass/fail"><input type="number" min={0} max={100} className="field" value={f.mastery} onChange={(e) => setF({ ...f, mastery: e.target.value ? Number(e.target.value) : '' })} /></Field>
        ) : module.type === 'video' ? <div className="pt-5"><Toggle checked={f.noSkip} onChange={(v) => setF({ ...f, noSkip: v })} label="No skipping ahead" /></div> : null}
      </div>
      <p className="mt-4 rounded-xl bg-sap-head px-4 py-3 text-[12px] text-sap-muted">{module.type === 'scorm' ? 'Launch file' : 'File'}: <span className="font-mono text-sap-ink">{module.launch}</span></p>
    </Modal>
  );
}

function AddToCourse({ module, onClose }: { module: Module; onClose: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const options = d.boot.courses.filter((c) => !c.modules.includes(module.id));
  const [cid, setCid] = useState(options[0]?.id || '');
  return (
    <Modal title={`Add "${module.title}" to a course`} sub="It becomes the last module of the course." onClose={onClose} width="max-w-md"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!cid} onClick={async () => {
        const c = d.maps.course.get(cid)!;
        try { await saveCourse(courseBody(c, [...c.modules, module.id])); toast(`Added to ${c.title}`); await d.reload(); onClose(); } catch (e) { toast(errText(e), 'error'); }
      }}>Add</Button></>}>
      {options.length ? <Select value={cid} onChange={setCid} options={options.map((c) => ({ value: c.id, label: c.title }))} /> : <p className="text-[13px] text-sap-muted">Every course already contains this module.</p>}
    </Modal>
  );
}

// ------------------------------------------------------------ guided course setup
function CourseWizard({ course, preselect, onClose, onAssign }: { course: Course | null; preselect?: string[]; onClose: () => void; onAssign: (courseId: string) => void }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const { boot } = d;
  const [step, setStep] = useState(1);
  const [id, setId] = useState(course?.id || '');
  const [f, setF] = useState({ title: course?.title || '', category: course?.category || '', description: course?.description || '', color: course?.color || 'indigo' });
  const [level, setLevel] = useState<Level | ''>(course?.level || '');
  const [objectives, setObjectives] = useState<string[]>(course?.objectives?.length ? course.objectives : ['']);
  const [catalog, setCatalog] = useState(course?.catalog ?? false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>('');
  const [dropCover, setDropCover] = useState(false);
  const [mods, setMods] = useState<string[]>(course?.modules || preselect || []);
  const [sequential, setSequential] = useState(course?.sequential ?? true);
  const [add, setAdd] = useState('');
  const [uploading, setUploading] = useState(false);
  const [native, setNative] = useState<'lesson' | 'quiz' | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [assignMode, setAssignMode] = useState<'annual' | 'pick' | 'none'>('none');
  const coverInput = useRef<HTMLInputElement>(null);
  const annual = boot.config.annual;
  const inAnnual = annual.on && annual.courses.some((a) => a.courseId === id);
  const [deadline, setDeadline] = useState(annual.courses[0]?.due || `${new Date().getMonth() >= 3 ? new Date().getFullYear() + 1 : new Date().getFullYear()}-03-31`);
  const [done, setDone] = useState<string | null>(null);
  const dup = boot.courses.some((c) => c.id !== id && c.title.trim().toLowerCase() === f.title.trim().toLowerCase());
  const cats = [...new Set(boot.courses.map((c) => c.category).filter(Boolean))] as string[];
  const mins = mods.reduce((a, m) => a + (d.maps.module.get(m)?.durationMin || 0), 0);
  const move = (i: number, dir: number) => setMods((m) => { const n = [...m]; const j = i + dir; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n; });
  useEffect(() => () => { if (coverPreview) URL.revokeObjectURL(coverPreview); }, [coverPreview]);

  const pickCover = (file: File) => {
    setErr('');
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setErr('Choose a PNG, JPG or WebP image for the cover.'); return; }
    if (file.size > 3 * 1024 * 1024) { setErr('The cover image must be 3 MB or smaller.'); return; }
    setCoverFile(file); setDropCover(false);
    setCoverPreview(URL.createObjectURL(file));
  };
  const shownCover = coverPreview || (!dropCover && course?.cover ? coverUrl(course.cover) : '');

  const saveCourseStep = async () => {
    setErr(''); setBusy(true);
    try {
      const r = await saveCourse({ id: id || undefined, title: f.title, category: f.category, description: f.description, modules: mods, sequential, color: f.color });
      setId(r.id);
      await saveCourseMeta(r.id, { catalog, objectives: objectives.map((o) => o.trim()).filter(Boolean), level: level || null });
      if (coverFile) { await uploadCover(r.id, coverFile); setCoverFile(null); }
      else if (dropCover && course?.cover) await removeCover(r.id);
      await d.reload();
      setStep(3);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  const finish = async () => {
    setErr('');
    if (assignMode === 'annual') {
      setBusy(true);
      try {
        const courses = [...annual.courses.filter((a) => a.courseId !== id), { courseId: id, due: deadline }];
        const r = await saveConfig({ annual: { ...annual, on: true, courses }, applyAnnual: true });
        await d.reload();
        setDone(`Added to ${annual.name}. ${r.enrolled} learner${r.enrolled === 1 ? '' : 's'} enrolled now; every new learner is enrolled automatically.`);
      } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
    } else if (assignMode === 'pick') {
      onAssign(id);
    } else setDone(catalog ? 'The course is saved and listed in the catalog, so learners can enrol themselves.' : 'The course is saved. Assign it whenever you are ready.');
  };
  const del = async () => {
    if (!course) return;
    if (!(await confirm({ title: `Delete course "${course.title}"?`, danger: true, ok: 'Delete course', body: 'The course and all its assignments are removed. Its modules stay in the library and learner progress on them is kept.' }))) return;
    try { await deleteCourse(course.id); toast('Course deleted'); await d.reload(); onClose(); } catch (e) { toast(errText(e), 'error'); }
  };

  const steps = ['Course details', 'Modules & order', 'Assign learners'];
  const preview: Pick<Course, 'cover' | 'color' | 'title'> = { cover: null, color: f.color, title: f.title };
  return (
    <Modal title={course ? 'Edit course' : 'New course'} sub={course ? course.title : 'Three steps: details, modules, learners.'} onClose={onClose} width="max-w-4xl"
      footer={done ? <Button variant="primary" onClick={onClose}>Done</Button> : <>
        {step === 1 && course && d.me.canEdit && <Button variant="danger" className="mr-auto" onClick={() => void del()}><I.Trash size={14} /> Delete course</Button>}
        {step > 1 && <Button onClick={() => setStep(step - 1)}><I.ArrowLeft size={14} /> Back</Button>}
        {step === 1 && <Button variant="primary" disabled={f.title.trim().length < 3 || dup} onClick={() => setStep(2)}>Next: add modules <I.ArrowRight size={14} /></Button>}
        {step === 2 && <Button variant="primary" busy={busy} disabled={!mods.length} onClick={() => void saveCourseStep()}>Save course and continue <I.ArrowRight size={14} /></Button>}
        {step === 3 && <Button variant="primary" busy={busy} onClick={() => void finish()}>{assignMode === 'pick' ? 'Choose learners' : 'Finish'}</Button>}
      </>}>
      <ol className="mb-6 grid grid-cols-3 gap-2">
        {steps.map((s, i) => {
          const n = i + 1;
          const can = !!course || !!id || n <= step;
          return (
            <li key={s}>
              <button type="button" disabled={!can || (n === 3 && !id)} onClick={() => setStep(n)} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition ${step === n ? 'bg-plum-soft ring-1 ring-plum/30' : 'hover:bg-sap-head'} disabled:cursor-default disabled:hover:bg-transparent`}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-extrabold ${n < step || (n === 3 && done) ? 'bg-emerald-500 text-white' : step === n ? 'bg-plum text-white' : 'bg-sap-head text-sap-muted'}`}>{n < step ? <I.Check size={14} /> : n}</span>
                <span className="hidden min-w-0 sm:block"><span className="block text-[10.5px] font-bold uppercase tracking-wide text-sap-muted">Step {n} of 3</span><span className="block truncate text-[12.5px] font-bold">{s}</span></span>
              </button>
            </li>
          );
        })}
      </ol>

      {done ? (
        <div className="py-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><I.CheckCircle size={28} /></span>
          <h4 className="mt-4 font-display text-[19px] font-extrabold">{f.title} is ready</h4>
          <p className="mx-auto mt-2 max-w-md text-[13.5px] text-sap-muted">{done}</p>
          <p className="mt-2 text-[12.5px] text-sap-muted">{mods.length} module{mods.length === 1 ? '' : 's'} · {sequential ? 'in sequence' : 'any order'}{mins ? ` · ${mins} min` : ''}</p>
          {mods[0] && <Button className="mt-5" onClick={() => d.preview(mods[0])}><I.Eye size={14} /> Preview as learner</Button>}
        </div>
      ) : step === 1 ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="grid content-start gap-4 sm:grid-cols-2">
            <Field label="Course title" required className="sm:col-span-2" error={dup ? 'A course with this title already exists.' : undefined}><input className="field field-lg" value={f.title} autoFocus onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Cyber Security Awareness 2026" /></Field>
            <Field label="Category" hint="e.g. Compliance, Safety, Product">
              <input className="field" list="pa-cats" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} />
              <datalist id="pa-cats">{[...new Set([...cats, 'Compliance', 'Information Security', 'Safety', 'Code of Conduct', 'Product Knowledge'])].map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Level"><Select value={level} onChange={(v) => setLevel(v as Level | '')} options={LEVELS.map((l) => ({ value: l, label: l }))} placeholder="Not set" /></Field>
            <Field label="Description" className="sm:col-span-2" hint="Shown on the course card and course page"><textarea rows={3} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-sap-muted">What you&apos;ll learn <span className="font-medium normal-case tracking-normal">(shown as a checklist on the course page)</span></p>
              <div className="space-y-1.5">
                {objectives.map((o, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600"><I.Check size={12} /></span>
                    <input className="field" value={o} placeholder="e.g. Recognise a phishing email in seconds" onChange={(e) => setObjectives(objectives.map((x, j) => (j === i ? e.target.value : x)))}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (objectives.length < 8) setObjectives([...objectives.slice(0, i + 1), '', ...objectives.slice(i + 1)]); } }} />
                    <button type="button" aria-label="Remove" disabled={objectives.length === 1} onClick={() => setObjectives(objectives.filter((_, j) => j !== i))} className="rounded p-1 text-rose-500 hover:bg-rose-50 disabled:opacity-30"><I.X size={15} /></button>
                  </div>
                ))}
                {objectives.length < 8 && <button type="button" onClick={() => setObjectives([...objectives, ''])} className="ml-7 text-[12px] font-bold text-plum hover:underline">+ Add outcome</button>}
              </div>
            </div>
            <div className="sm:col-span-2 rounded-2xl bg-emerald-50/60 p-4 ring-1 ring-emerald-100">
              <Toggle checked={catalog} onChange={setCatalog} label="Show in the course catalog" hint={boot.config.catalogOn ? 'Learners can find this course in Explore and enrol themselves, without a due date.' : 'The catalog is switched off in Settings; turn it on there for learners to see it.'} />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Cover image</p>
              <input ref={coverInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) pickCover(file); e.target.value = ''; }} />
              <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) pickCover(file); }}
                className="group relative overflow-hidden rounded-2xl ring-1 ring-sap-line">
                {shownCover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={shownCover} alt="Course cover" className="h-40 w-full object-cover" />
                ) : <CoverArt course={preview} className="h-40"><div className="flex h-full items-end p-3 font-display text-[15px] font-extrabold text-white">{f.title || 'Course title'}</div></CoverArt>}
                <button type="button" onClick={() => coverInput.current?.click()} className="absolute inset-0 grid place-items-center bg-black/0 text-transparent transition group-hover:bg-black/45 group-hover:text-white">
                  <span className="flex items-center gap-1.5 text-[13px] font-bold"><I.Image size={16} /> {shownCover ? 'Change image' : 'Upload image'}</span>
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11.5px] text-sap-muted">
                <span>PNG, JPG or WebP · up to 3 MB · 16:9 looks best</span>
                {shownCover && <button type="button" className="font-bold text-rose-600 hover:underline" onClick={() => { setCoverFile(null); setCoverPreview(''); setDropCover(true); }}>Remove</button>}
              </div>
            </div>
            <Field label={shownCover ? 'Accent colour' : 'Colour'}>
              <div className="flex flex-wrap gap-2 pt-1">
                {Object.entries(COURSE_COLORS).map(([k, v]) => (
                  <button key={k} type="button" aria-label={k} onClick={() => setF({ ...f, color: k })} className={`h-8 w-8 rounded-full transition ${f.color === k ? 'ring-2 ring-offset-2' : ''}`} style={{ background: `linear-gradient(135deg, ${v.from}, ${v.to})`, ['--tw-ring-color' as string]: v.from }} />
                ))}
              </div>
            </Field>
          </div>
          {err && <div className="lg:col-span-2"><Banner tone="error">{err}</Banner></div>}
        </div>
      ) : step === 2 ? (
        <div>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Add from the module library" className="min-w-[240px] flex-1">
              <Select value={add} onChange={(v) => { if (v) { setMods((m) => [...m, v]); setAdd(''); } }} options={boot.modules.filter((m) => !mods.includes(m.id)).map((m) => ({ value: m.id, label: `${m.title} (${m.type === 'scorm' ? `SCORM ${m.version}` : TYPE_META[m.type].label.toLowerCase()})` }))} placeholder={boot.modules.length ? 'Choose a module' : 'The library is empty'} />
            </Field>
            <Menu items={[
              { label: 'Write a lesson', icon: <TypeIcon type="lesson" size={28} />, onClick: () => setNative('lesson') },
              { label: 'Build a quiz', icon: <TypeIcon type="quiz" size={28} />, onClick: () => setNative('quiz') },
              { label: 'Upload a file', hint: 'SCORM, video or PDF', icon: <TypeIcon type="scorm" size={28} />, onClick: () => setUploading(true) },
            ]} width="w-64" trigger={(open) => <Button onClick={open}><I.Plus size={14} /> New module <I.ChevronDown size={13} /></Button>} />
          </div>
          <div className="mt-4 rounded-2xl ring-1 ring-sap-line">
            <div className="flex items-center justify-between border-b border-sap-line px-4 py-2 text-[12px] font-bold text-sap-muted"><span>{mods.length} module{mods.length === 1 ? '' : 's'} in this course</span>{mins > 0 && <span>{mins} minutes in total</span>}</div>
            {mods.length ? (
              <ol className="divide-y divide-sap-line/70">
                {mods.map((mid, i) => {
                  const m = d.maps.module.get(mid);
                  return (
                    <li key={mid} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-plum-soft text-[12px] font-extrabold text-plum">{i + 1}</span>
                      {m && <TypeIcon type={m.type} size={26} />}
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{m?.title || 'Missing module'}</span>
                      {m && <TypeChip m={m} />}
                      {m?.durationMin ? <span className="text-[11.5px] text-sap-muted">{m.durationMin} min</span> : null}
                      <div className="flex gap-0.5">
                        <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-sap-muted hover:bg-sap-head disabled:opacity-30"><I.ChevronUp size={16} /></button>
                        <button type="button" aria-label="Move down" disabled={i === mods.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-sap-muted hover:bg-sap-head disabled:opacity-30"><I.ChevronDown size={16} /></button>
                        <button type="button" aria-label="Remove" onClick={() => setMods((x) => x.filter((y) => y !== mid))} className="rounded p-1 text-rose-500 hover:bg-rose-50"><I.X size={16} /></button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="px-4 py-6 text-center text-[13px] text-sap-muted">Add at least one module. A strong course: lessons first, a quiz at the end.</p>}
          </div>
          <p className="mb-2 mt-5 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Module order</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {([[true, 'In sequence', 'Each module unlocks when the one before it is complete. Recommended for compliance and annual training.', I.Lock], [false, 'Any order', 'Learners choose the order. The course is still complete only when every module is done.', I.Layers]] as const).map(([v, t, s, Ic]) => (
              <button key={t} type="button" onClick={() => setSequential(v)} className={`rounded-2xl border-2 p-4 text-left transition ${sequential === v ? 'border-plum bg-plum-soft/50' : 'border-sap-line hover:border-plum/40'}`}>
                <span className="flex items-center gap-2 text-[13.5px] font-bold"><Ic size={15} /> {t}{v && <Chip tone="indigo">Recommended</Chip>}</span>
                <span className="mt-1 block text-[12px] text-sap-muted">{s}</span>
              </button>
            ))}
          </div>
          {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
        </div>
      ) : (
        <div>
          <p className="mb-3 text-[13px] text-sap-muted">Who should take <b className="text-sap-ink">{f.title}</b>?</p>
          <div className="grid gap-2">
            {!inAnnual && (
              <button type="button" disabled={annual.courses.length >= 8} onClick={() => setAssignMode('annual')} className={`rounded-2xl border-2 p-4 text-left transition ${assignMode === 'annual' ? 'border-plum bg-plum-soft/50' : 'border-sap-line hover:border-plum/40'} disabled:opacity-50`}>
                <span className="flex items-center gap-2 text-[14px] font-bold"><I.Shield size={16} /> Mandatory for everyone · {annual.name}</span>
                <span className="mt-1 block text-[12px] text-sap-muted">Every active learner is enrolled now and every new learner later (new joiners get {annual.newJoinerDays} days). {annual.courses.length >= 8 ? 'The cycle already has 8 courses.' : ''}</span>
                {assignMode === 'annual' && <div className="mt-3 max-w-xs" onClick={(e) => e.stopPropagation()}><Field label="Deadline"><input type="date" className="field" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field></div>}
              </button>
            )}
            {inAnnual && <Banner tone="ok">This course is already in the annual mandatory cycle ({annual.name}).</Banner>}
            <button type="button" onClick={() => setAssignMode('pick')} className={`rounded-2xl border-2 p-4 text-left transition ${assignMode === 'pick' ? 'border-plum bg-plum-soft/50' : 'border-sap-line hover:border-plum/40'}`}>
              <span className="flex items-center gap-2 text-[14px] font-bold"><I.Users size={16} /> Selected learners</span>
              <span className="mt-1 block text-[12px] text-sap-muted">Pick learners by organisation or name, with a due date.</span>
            </button>
            <button type="button" onClick={() => setAssignMode('none')} className={`rounded-2xl border-2 p-4 text-left transition ${assignMode === 'none' ? 'border-plum bg-plum-soft/50' : 'border-sap-line hover:border-plum/40'}`}>
              <span className="flex items-center gap-2 text-[14px] font-bold"><I.Clock size={16} /> Not now</span>
              <span className="mt-1 block text-[12px] text-sap-muted">{catalog ? 'Learners can still enrol from the catalog.' : 'Save the course and assign it later.'}</span>
            </button>
          </div>
          {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
        </div>
      )}
      {uploading && <UploadModal inWizard onClose={() => setUploading(false)} onUploaded={(mid) => { setUploading(false); setMods((m) => [...m, mid]); }} />}
      {native === 'lesson' && <LessonEditor onClose={() => setNative(null)} onSaved={(mid) => setMods((m) => [...m, mid])} />}
      {native === 'quiz' && <QuizBuilder onClose={() => setNative(null)} onSaved={(mid) => setMods((m) => [...m, mid])} />}
    </Modal>
  );
}
