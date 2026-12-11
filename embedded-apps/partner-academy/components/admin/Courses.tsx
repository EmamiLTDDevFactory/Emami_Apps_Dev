'use client';
import { useMemo, useRef, useState } from 'react';
import * as I from '../icons';
import { Banner, Button, Chip, Empty, Field, Modal, PageHeader, Progress, SearchBox, Select, Tabs, Toggle, useUi } from '../ui';
import { deleteCourse, deleteModule, editModule, errText, saveConfig, saveCourse, uploadModule } from '@/lib/api';
import { COURSE_COLORS, colorOf, fmtDate, fmtSize, isDone, pct } from '@/lib/format';
import type { Course, Module } from '@/lib/types';
import { useData } from './data';
import { AssignModal } from './Assignments';

export default function Courses() {
  const d = useData();
  const { toast, confirm } = useUi();
  const { boot, rows } = d;
  const [tab, setTab] = useState<'courses' | 'library'>('courses');
  const [q, setQ] = useState('');
  const [wizard, setWizard] = useState<{ course: Course | null; preselect?: string[]; step?: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editMod, setEditMod] = useState<Module | null>(null);
  const [assignFor, setAssignFor] = useState<string | null>(null);
  const [addTo, setAddTo] = useState<Module | null>(null);

  const usage = useMemo(() => {
    const m = new Map<string, Course[]>();
    for (const c of boot.courses) for (const id of c.modules) m.set(id, [...(m.get(id) || []), c]);
    return m;
  }, [boot.courses]);
  const annualIds = new Set(boot.config.annual.on ? boot.config.annual.courses.map((a) => a.courseId) : []);
  const t = q.trim().toLowerCase();
  const courses = boot.courses.filter((c) => !t || c.title.toLowerCase().includes(t) || (c.category || '').toLowerCase().includes(t));
  const modules = boot.modules.filter((m) => !t || m.title.toLowerCase().includes(t) || m.fileName?.toLowerCase().includes(t));

  const removeModule = async (m: Module) => {
    const used = usage.get(m.id) || [];
    if (!(await confirm({ title: `Delete module "${m.title}"?`, danger: true, ok: 'Delete module',
      body: <>The package and all learner progress on this module are deleted.{used.length ? <> It is removed from {used.length} course{used.length === 1 ? '' : 's'}: <b>{used.map((c) => c.title).join(', ')}</b>.</> : null}</> }))) return;
    try { await deleteModule(m.id); toast('Module deleted'); await d.reload(); } catch (e) { toast(errText(e), 'error'); }
  };

  return (
    <>
      <PageHeader title="Courses & Modules" sub="A module is one uploaded SCORM package or video. A course is an ordered set of modules that learners are assigned."
        right={d.me.canEdit ? <>
          <Button onClick={() => setUploading(true)}><I.Upload size={15} /> Upload module</Button>
          <Button variant="primary" onClick={() => setWizard({ course: null })}><I.Plus size={15} /> New course</Button>
        </> : undefined} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'courses', label: 'Courses', count: boot.courses.length }, { id: 'library', label: 'Module library', count: boot.modules.length }]} />
        <div className="flex-1" />
        <SearchBox value={q} onChange={setQ} placeholder={tab === 'courses' ? 'Search courses' : 'Search modules'} />
      </div>

      {tab === 'courses' && (courses.length === 0 ? (
        <div className="glass rounded-2xl"><Empty icon={<I.BookOpen size={24} />} title={boot.courses.length ? 'No course matches' : 'No courses yet'} sub="Upload a SCORM package or a video first, then build a course from it in three guided steps."
          action={d.me.canEdit && !boot.courses.length ? <Button variant="primary" onClick={() => setUploading(true)}><I.Upload size={15} /> Upload the first module</Button> : undefined} /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {courses.map((c) => {
            const col = colorOf(c.color);
            const cr = rows.filter((r) => r.courseId === c.id);
            const done = cr.filter((r) => isDone(r.status)).length;
            const over = cr.filter((r) => r.overdue).length;
            const mins = c.modules.reduce((a, id) => a + (d.maps.module.get(id)?.durationMin || 0), 0);
            return (
              <article key={c.id} className="glass card-hover flex flex-col overflow-hidden rounded-2xl">
                <div className="relative px-4 pb-3 pt-4 text-white" style={{ background: `linear-gradient(135deg, ${col.from}, ${col.to})` }}>
                  <svg className="absolute -right-8 -top-8 opacity-20" width="140" height="140" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="white" strokeWidth="8" /><circle cx="50" cy="50" r="20" fill="none" stroke="white" strokeWidth="6" /></svg>
                  <div className="relative flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider">{c.category || 'Course'}</span>
                    {annualIds.has(c.id) && <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-extrabold" style={{ color: col.text }}>Annual mandatory</span>}
                  </div>
                  <h3 className="relative mt-3 font-display text-[17px] font-extrabold leading-snug">{c.title}</h3>
                  <p className="relative mt-1 flex flex-wrap gap-3 text-[11.5px] font-semibold text-white/85">
                    <span className="flex items-center gap-1"><I.Layers size={12} /> {c.modules.length} module{c.modules.length === 1 ? '' : 's'}</span>
                    {mins > 0 && <span className="flex items-center gap-1"><I.Clock size={12} /> {mins} min</span>}
                    <span className="flex items-center gap-1">{c.sequential ? <><I.Lock size={11} /> In order</> : 'Any order'}</span>
                  </p>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  {c.description && <p className="mb-3 line-clamp-2 text-[12.5px] text-sap-muted">{c.description}</p>}
                  <ol className="space-y-1.5">
                    {c.modules.slice(0, 4).map((id, i) => {
                      const m = d.maps.module.get(id);
                      return <li key={id} className="flex items-center gap-2 text-[12.5px]"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-sap-head text-[10.5px] font-extrabold">{i + 1}</span><span className="min-w-0 flex-1 truncate">{m?.title}</span><span className="text-sap-muted">{m?.type === 'video' ? <I.Video size={13} /> : <I.Package size={13} />}</span></li>;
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
        <div className="glass rounded-2xl"><Empty icon={<I.Package size={24} />} title={boot.modules.length ? 'No module matches' : 'The library is empty'} sub="Upload SCORM 1.2 / SCORM 2004 packages (.zip, e.g. exported from Articulate Storyline or Rise) or MP4 videos."
          action={d.me.canEdit && !boot.modules.length ? <Button variant="primary" onClick={() => setUploading(true)}><I.Upload size={15} /> Upload module</Button> : undefined} /></div>
      ) : (
        <div className="glass overflow-hidden rounded-2xl">
          <div className="scroll-thin overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Module</th><th>Type</th><th>Size</th><th>Pass mark</th><th>Minutes</th><th>Used in</th><th>Updated</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {modules.map((m) => {
                  const used = usage.get(m.id) || [];
                  return (
                    <tr key={m.id}>
                      <td><div className="flex items-center gap-2.5"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${m.type === 'video' ? 'bg-rose-50 text-rose-600' : 'bg-plum-soft text-plum'}`}>{m.type === 'video' ? <I.Video size={16} /> : <I.Package size={16} />}</span><div className="min-w-0"><p className="max-w-[280px] truncate font-bold">{m.title}</p><p className="max-w-[280px] truncate text-[11px] text-sap-muted">{m.fileName} · rev {m.rev}</p></div></div></td>
                      <td><Chip tone={m.type === 'video' ? 'red' : 'indigo'}>{m.type === 'video' ? 'Video' : `SCORM ${m.version}`}</Chip></td>
                      <td className="tabular-nums">{fmtSize(m.size)}</td>
                      <td className="tabular-nums">{m.mastery !== null ? `${m.mastery}%` : '—'}</td>
                      <td className="tabular-nums">{m.durationMin || '—'}</td>
                      <td>{used.length ? <span className="text-[12px]">{used.map((c) => c.title).join(', ')}</span> : <span className="text-[12px] font-semibold text-amber-700">Not in any course</span>}</td>
                      <td className="text-[12px] text-sap-muted">{fmtDate(m.updatedAt)}</td>
                      <td><div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" title="Preview" onClick={() => d.preview(m.id)}><I.Eye size={14} /></Button>
                        {d.me.canEdit && !used.length && <Button size="sm" variant="secondary" onClick={() => setWizard({ course: null, preselect: [m.id] })}>Make a course</Button>}
                        {d.me.canEdit && <Button size="sm" variant="ghost" title="Add to a course" onClick={() => setAddTo(m)}><I.Plus size={14} /></Button>}
                        {d.me.canEdit && <Button size="sm" variant="ghost" title="Edit" onClick={() => setEditMod(m)}><I.Pencil size={14} /></Button>}
                        {d.me.canEdit && <Button size="sm" variant="ghost" title="Delete" onClick={() => void removeModule(m)}><I.Trash size={14} /></Button>}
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
        else if (next && next !== 'library') { const c = d.maps.course.get(next); if (c) void saveCourse({ ...c, category: c.category || '', description: c.description || '', color: c.color || undefined, modules: [...c.modules, id] }).then(() => { toast(`Added to ${c.title}`); return d.reload(); }).catch((e) => toast(errText(e), 'error')); }
      }} />}
      {wizard && <CourseWizard course={wizard.course} preselect={wizard.preselect} onClose={() => setWizard(null)} onAssign={(id) => { setWizard(null); setAssignFor(id); }} />}
      {editMod && <ModuleModal module={editMod} onClose={() => setEditMod(null)} />}
      {assignFor && <AssignModal courseId={assignFor} onClose={() => setAssignFor(null)} onDone={() => setAssignFor(null)} />}
      {addTo && <AddToCourse module={addTo} onClose={() => setAddTo(null)} />}
    </>
  );
}

// ------------------------------------------------------------ upload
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
  const isVideo = !!file && /\.(mp4|webm|m4v)$/i.test(file.name);
  const choose = (f: File) => {
    setErr('');
    if (!/\.(zip|mp4|webm|m4v)$/i.test(f.name)) { setErr('Choose a SCORM package (.zip) or a video (.mp4, .webm, .m4v).'); return; }
    if (replace && (replace.type === 'video') !== /\.(mp4|webm|m4v)$/i.test(f.name)) { setErr(`Replace a ${replace.type === 'video' ? 'video with a video' : 'SCORM package with a SCORM package'}.`); return; }
    setFile(f);
    if (!replace && !title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim());
  };
  const go = async () => {
    if (!file) return;
    setErr(''); setProgress({ pct: 0, phase: 'Starting' });
    try {
      const r = await uploadModule(file, { title, mastery, durationMin: minutes, noSkip, replaceModuleId: replace?.id }, (p, phase) => setProgress({ pct: p, phase }));
      toast(replace ? `New version of "${r.title}" is live` : `Module "${r.title}" uploaded${r.version ? ` (SCORM ${r.version})` : ''}`);
      await d.reload();
      onUploaded(r.id, inWizard || replace ? undefined : next);
    } catch (e) { setErr(errText(e)); setProgress(null); }
  };
  return (
    <Modal title={replace ? `Replace "${replace.title}"` : 'Upload a module'} sub={replace ? 'Learners keep their progress. The new file is used from their next launch.' : 'SCORM 1.2 or SCORM 2004 package (.zip), or a video (MP4 / WebM).'} onClose={progress ? () => {} : onClose} width="max-w-xl"
      footer={<><Button onClick={onClose} disabled={!!progress}>Cancel</Button><Button variant="primary" busy={!!progress} disabled={!file || !title.trim()} onClick={() => void go()}><I.Upload size={15} /> {replace ? 'Upload new version' : 'Upload'}</Button></>}>
      <input ref={input} type="file" accept=".zip,.mp4,.webm,.m4v" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) choose(f); e.target.value = ''; }} />
      <button type="button" disabled={!!progress} onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) choose(f); }}
        className="flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-plum/30 bg-plum-soft/40 px-5 py-6 text-left transition hover:border-plum hover:bg-plum-soft">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-plum shadow-sm">{isVideo ? <I.Video size={22} /> : <I.Package size={22} />}</span>
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-bold">{file ? file.name : 'Choose or drop a file'}</span>
          <span className="block text-[12px] text-sap-muted">{file ? `${fmtSize(file.size)} · ${isVideo ? 'Video' : 'SCORM package'}` : 'Large packages are uploaded in parts; you can keep this window open.'}</span>
        </span>
      </button>
      {file && (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Module title" required className="sm:col-span-3"><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Duration (minutes)" hint="Shown to learners"><input type="number" min={1} className="field" value={minutes} onChange={(e) => setMinutes(e.target.value ? Number(e.target.value) : '')} /></Field>
          {!isVideo && <Field label="Pass mark %" hint="Empty = from the package"><input type="number" min={0} max={100} className="field" value={mastery} onChange={(e) => setMastery(e.target.value ? Number(e.target.value) : '')} /></Field>}
          {isVideo && !replace && <div className="sm:col-span-2 sm:pt-5"><Toggle checked={noSkip} onChange={setNoSkip} label="No skipping ahead" hint={`Learners cannot jump past what they have watched. Completed at ${d.boot.config.videoDonePct}% watched.`} /></div>}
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
    <Modal title="Edit module" sub={`${module.type === 'video' ? 'Video' : `SCORM ${module.version}`} · ${module.fileName} · revision ${module.rev}`} onClose={onClose}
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
        ) : <div className="pt-5"><Toggle checked={f.noSkip} onChange={(v) => setF({ ...f, noSkip: v })} label="No skipping ahead" /></div>}
      </div>
      <p className="mt-4 rounded-xl bg-sap-head px-4 py-3 text-[12px] text-sap-muted">Launch file: <span className="font-mono text-sap-ink">{module.launch}</span></p>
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
        try { await saveCourse({ ...c, category: c.category || '', description: c.description || '', color: c.color || undefined, modules: [...c.modules, module.id] }); toast(`Added to ${c.title}`); await d.reload(); onClose(); } catch (e) { toast(errText(e), 'error'); }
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
  const [step, setStep] = useState(course ? 1 : 1);
  const [id, setId] = useState(course?.id || '');
  const [f, setF] = useState({ title: course?.title || '', category: course?.category || '', description: course?.description || '', color: course?.color || 'indigo' });
  const [mods, setMods] = useState<string[]>(course?.modules || preselect || []);
  const [sequential, setSequential] = useState(course?.sequential ?? true);
  const [add, setAdd] = useState('');
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [assignMode, setAssignMode] = useState<'annual' | 'pick' | 'none'>('none');
  const annual = boot.config.annual;
  const inAnnual = annual.on && annual.courses.some((a) => a.courseId === id);
  const [deadline, setDeadline] = useState(annual.courses[0]?.due || `${new Date().getMonth() >= 3 ? new Date().getFullYear() + 1 : new Date().getFullYear()}-03-31`);
  const [done, setDone] = useState<string | null>(null);
  const dup = boot.courses.some((c) => c.id !== id && c.title.trim().toLowerCase() === f.title.trim().toLowerCase());
  const cats = [...new Set(boot.courses.map((c) => c.category).filter(Boolean))] as string[];
  const mins = mods.reduce((a, m) => a + (d.maps.module.get(m)?.durationMin || 0), 0);
  const move = (i: number, dir: number) => setMods((m) => { const n = [...m]; const j = i + dir; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n; });

  const saveCourseStep = async () => {
    setErr(''); setBusy(true);
    try {
      const r = await saveCourse({ id: id || undefined, title: f.title, category: f.category, description: f.description, modules: mods, sequential, color: f.color });
      setId(r.id);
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
    } else setDone('The course is saved. Assign it whenever you are ready.');
  };
  const del = async () => {
    if (!course) return;
    if (!(await confirm({ title: `Delete course "${course.title}"?`, danger: true, ok: 'Delete course', body: 'The course and all its assignments are removed. Its modules stay in the library and learner progress on them is kept.' }))) return;
    try { await deleteCourse(course.id); toast('Course deleted'); await d.reload(); onClose(); } catch (e) { toast(errText(e), 'error'); }
  };

  const steps = ['Course details', 'Modules & order', 'Assign learners'];
  return (
    <Modal title={course ? `Edit course` : 'New course'} sub={course ? course.title : 'Three steps: details, modules, learners.'} onClose={onClose} width="max-w-3xl"
      footer={done ? <Button variant="primary" onClick={onClose}>Done</Button> : <>
        {step === 1 && course && d.me.canEdit && <Button variant="danger" className="mr-auto" onClick={() => void del()}><I.Trash size={14} /> Delete course</Button>}
        {step > 1 && <Button onClick={() => setStep(step - 1)}><I.ArrowLeft size={14} /> Back</Button>}
        {step === 1 && <Button variant="primary" disabled={f.title.trim().length < 3 || dup} onClick={() => setStep(2)}>Next: add modules <I.ArrowRight size={14} /></Button>}
        {step === 2 && <Button variant="primary" busy={busy} disabled={!mods.length} onClick={() => void saveCourseStep()}>Save course and continue <I.ArrowRight size={14} /></Button>}
        {step === 3 && <Button variant="primary" busy={busy} onClick={() => void finish()}>{assignMode === 'pick' ? 'Choose learners' : 'Finish'}</Button>}
      </>}>
      {/* stepper */}
      <ol className="mb-6 grid grid-cols-3 gap-2">
        {steps.map((s, i) => {
          const n = i + 1;
          const can = !!course || !!id || n <= step;
          return (
            <li key={s}>
              <button type="button" disabled={!can || n === 3 && !id} onClick={() => setStep(n)} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition ${step === n ? 'bg-plum-soft ring-1 ring-plum/30' : 'hover:bg-sap-head'} disabled:cursor-default disabled:hover:bg-transparent`}>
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Course title" required className="sm:col-span-2" error={dup ? 'A course with this title already exists.' : undefined}><input className="field field-lg" value={f.title} autoFocus onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Cyber Security Awareness 2026" /></Field>
          <Field label="Category" hint="e.g. Compliance, Safety, Product">
            <input className="field" list="pa-cats" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} />
            <datalist id="pa-cats">{[...new Set([...cats, 'Compliance', 'Information Security', 'Safety', 'Code of Conduct', 'Product Knowledge'])].map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Colour">
            <div className="flex flex-wrap gap-2 pt-1">
              {Object.entries(COURSE_COLORS).map(([k, v]) => (
                <button key={k} type="button" aria-label={k} onClick={() => setF({ ...f, color: k })} className={`h-8 w-8 rounded-full transition ${f.color === k ? 'ring-2 ring-offset-2' : ''}`} style={{ background: `linear-gradient(135deg, ${v.from}, ${v.to})`, ['--tw-ring-color' as string]: v.from }} />
              ))}
            </div>
          </Field>
          <Field label="Description" className="sm:col-span-2" hint="What the learner will learn; shown on their course card"><textarea rows={3} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        </div>
      ) : step === 2 ? (
        <div>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Add from the module library" className="min-w-[240px] flex-1">
              <Select value={add} onChange={(v) => { if (v) { setMods((m) => [...m, v]); setAdd(''); } }} options={boot.modules.filter((m) => !mods.includes(m.id)).map((m) => ({ value: m.id, label: `${m.title} (${m.type === 'video' ? 'video' : `SCORM ${m.version}`})` }))} placeholder={boot.modules.length ? 'Choose a module' : 'The library is empty'} />
            </Field>
            <Button onClick={() => setUploading(true)}><I.Upload size={14} /> Upload new module</Button>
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
                      <span className="text-sap-muted">{m?.type === 'video' ? <I.Video size={15} /> : <I.Package size={15} />}</span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{m?.title || 'Missing module'}</span>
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
            ) : <p className="px-4 py-6 text-center text-[13px] text-sap-muted">Add at least one module.</p>}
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
              <span className="mt-1 block text-[12px] text-sap-muted">Save the course and assign it later.</span>
            </button>
          </div>
          {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
        </div>
      )}
      {uploading && <UploadModal inWizard onClose={() => setUploading(false)} onUploaded={(mid) => { setUploading(false); setMods((m) => [...m, mid]); }} />}
    </Modal>
  );
}
