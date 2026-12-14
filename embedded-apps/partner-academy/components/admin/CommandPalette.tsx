'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as I from '../icons';
import { Avatar } from '../ui';
import { TypeIcon } from './kit';
import type { AdminData } from './data';

export type PaletteItem = { id: string; group: string; label: string; hint?: string; icon: ReactNode; keywords?: string; run: () => void };

/** Subsequence fuzzy score: higher is better, -1 = no match. */
function score(q: string, text: string) {
  if (!q) return 0;
  const t = text.toLowerCase();
  const idx = t.indexOf(q);
  if (idx >= 0) return 1000 - idx * 2 - (t.length - q.length) * 0.1;
  let ti = 0; let s = 0; let streak = 0;
  for (const ch of q) {
    const f = t.indexOf(ch, ti);
    if (f < 0) return -1;
    streak = f === ti ? streak + 1 : 0;
    s += 10 + streak * 5 - (f - ti);
    ti = f + 1;
  }
  return s;
}

export function buildItems(d: AdminData, screens: { id: string; label: string; hint: string; icon: React.ComponentType<{ size?: number }> }[], openShortcuts: () => void): PaletteItem[] {
  const can = d.me.canEdit;
  const act = (id: string, label: string, hint: string, icon: ReactNode, screen: string, arg: string, keywords = ''): PaletteItem => ({ id: `a-${id}`, group: 'Actions', label, hint, icon, keywords, run: () => d.go(screen, arg) });
  const items: PaletteItem[] = [
    ...screens.map((s) => ({ id: `s-${s.id}`, group: 'Go to', label: s.label, hint: s.hint, icon: <s.icon size={16} />, run: () => d.go(s.id) })),
    ...(can ? [
      act('add-learner', 'Add a learner', 'Create one partner learner', <I.UserPlus size={16} />, 'learners', 'new', 'new user person'),
      act('import', 'Import learners from Excel', 'Bulk add with a dry-run check', <I.FileSheet size={16} />, 'learners', 'import', 'upload excel bulk'),
      act('upload', 'Upload a module', 'SCORM package, video or PDF', <I.Upload size={16} />, 'courses', 'upload', 'scorm video pdf file'),
      act('lesson', 'Write a lesson', 'Rich reading page built in the Academy', <I.BookOpen size={16} />, 'courses', 'lesson', 'new content article'),
      act('quiz', 'Build a quiz', 'Graded assessment with item analysis', <I.Help size={16} />, 'courses', 'quiz', 'new test assessment exam'),
      act('course', 'Create a course', 'Guided 3-step setup', <I.Layers size={16} />, 'courses', 'course', 'new'),
      act('assign', 'Assign a course', 'To learners, with a due date', <I.ClipboardList size={16} />, 'assignments', 'assign', 'enrol'),
      act('announce', 'New announcement', 'Banner on every learner home page', <I.Megaphone size={16} />, 'announcements', 'new', 'news message'),
    ] : []),
    act('export', 'Export compliance report', 'Excel workbook with 6 sheets', <I.Download size={16} />, 'reports', 'export', 'excel download'),
    act('overdue', 'See overdue assignments', 'And send reminders', <I.Bell size={16} />, 'assignments', 'overdue', 'late remind'),
    { id: 'a-keys', group: 'Actions', label: 'Keyboard shortcuts', hint: '⌘K, /, G then a letter', icon: <I.Command size={16} />, run: openShortcuts },
    ...d.boot.courses.map((c) => ({ id: `c-${c.id}`, group: 'Courses', label: c.title, hint: `${c.modules.length} modules · ${c.assigned} assigned`, icon: <I.BookOpen size={16} />, keywords: c.category || '', run: () => d.go('courses', `course:${c.id}`) })),
    ...d.boot.modules.map((m) => ({ id: `m-${m.id}`, group: 'Modules', label: m.title, hint: `${m.type.toUpperCase()} · preview`, icon: <TypeIcon type={m.type} size={22} />, run: () => d.preview(m.id) })),
    ...d.boot.learners.map((l) => ({ id: `l-${l.id}`, group: 'Learners', label: l.name, hint: `${l.email} · ${d.maps.orgName(l.orgId)}`, icon: <Avatar name={l.name} size={22} />, keywords: l.email, run: () => d.go('learners', `learner:${l.id}`) })),
  ];
  return items;
}

const ORDER = ['Go to', 'Actions', 'Courses', 'Modules', 'Learners'];

export default function CommandPalette({ items, onClose }: { items: PaletteItem[]; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items.filter((i) => i.group === 'Go to' || i.group === 'Actions');
    return items.map((i) => ({ i, s: Math.max(score(t, i.label), score(t, `${i.hint || ''} ${i.keywords || ''}`) - 200) }))
      .filter((x) => x.s >= 0).sort((a, b) => ORDER.indexOf(a.i.group) - ORDER.indexOf(b.i.group) || b.s - a.s).map((x) => x.i)
      .reduce<PaletteItem[]>((acc, it) => (acc.filter((a) => a.group === it.group).length < 7 ? [...acc, it] : acc), []);
  }, [q, items]);
  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => { list.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [active]);
  const run = (it?: PaletteItem) => { if (!it) return; onClose(); setTimeout(it.run, 0); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(results[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };
  let idx = -1;
  const groups = ORDER.filter((g) => results.some((r) => r.group === g));
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-brand-deep/50 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" className="pop-in w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-pop ring-1 ring-black/5">
        <div className="flex items-center gap-3 border-b border-sap-line px-4">
          <I.Search size={18} className="text-sap-muted" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search screens, actions, courses, learners…"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate-400" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="pa-cmd-list" />
          <kbd className="rounded-md border border-sap-line bg-sap-head px-1.5 py-0.5 text-[10.5px] font-bold text-sap-muted">ESC</kbd>
        </div>
        <div ref={list} id="pa-cmd-list" role="listbox" className="scroll-thin max-h-[56vh] overflow-y-auto p-2">
          {!results.length && <p className="px-4 py-10 text-center text-[13px] text-sap-muted">No match for “{q}”.</p>}
          {groups.map((g) => (
            <div key={g} className="mb-1">
              <p className="px-3 pb-1 pt-2 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-sap-muted">{g}</p>
              {results.filter((r) => r.group === g).map((it) => {
                idx += 1;
                const i = idx;
                const on = i === active;
                return (
                  <button key={it.id} type="button" role="option" aria-selected={on} data-idx={i} onMouseMove={() => setActive(i)} onClick={() => run(it)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${on ? 'bg-gradient-to-r from-[#3B4FD8] to-plum text-white' : 'hover:bg-sap-head'}`}>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${on ? 'bg-white/20 text-white' : 'bg-plum-soft text-plum'}`}>{it.icon}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-bold">{it.label}</span>{it.hint && <span className={`block truncate text-[11.5px] ${on ? 'text-white/75' : 'text-sap-muted'}`}>{it.hint}</span>}</span>
                    {on && <I.ArrowRight size={15} />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-sap-line bg-sap-row px-4 py-2 text-[11px] text-sap-muted">
          <span><kbd className="font-bold">↑↓</kbd> navigate</span><span><kbd className="font-bold">↵</kbd> open</span><span><kbd className="font-bold">esc</kbd> close</span>
          <span className="ml-auto flex items-center gap-1"><I.Command size={11} /> Partner Academy</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
