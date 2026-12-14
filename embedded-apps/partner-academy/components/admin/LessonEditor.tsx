'use client';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { createPortal } from 'react-dom';
import * as I from '../icons';
import { Banner, Button, Field, useUi } from '../ui';
import { createNativeModule, errText, saveModuleContent } from '@/lib/api';
import type { Block, LessonContent, Module } from '@/lib/types';
import { LessonView, Menu, SectionLabel } from './kit';
import { useData } from './data';

const BLOCKS: { t: Block['t']; label: string; hint: string; icon: ComponentType<{ size?: number }>; make: () => Block }[] = [
  { t: 'h', label: 'Heading', hint: 'Section title', icon: I.Heading, make: () => ({ t: 'h', text: '' }) },
  { t: 'p', label: 'Paragraph', hint: 'Body text, **bold** supported', icon: I.FileText, make: () => ({ t: 'p', text: '' }) },
  { t: 'list', label: 'List', hint: 'Bulleted or numbered', icon: I.List, make: () => ({ t: 'list', items: [''], ordered: false }) },
  { t: 'callout', label: 'Callout', hint: 'Note, tip or warning box', icon: I.Lightbulb, make: () => ({ t: 'callout', tone: 'tip', title: '', text: '' }) },
  { t: 'keypoints', label: 'Key points', hint: 'Highlighted summary card', icon: I.Target2, make: () => ({ t: 'keypoints', title: 'Key points', items: [''] }) },
  { t: 'quote', label: 'Quote', hint: 'Pull quote with author', icon: I.Quote, make: () => ({ t: 'quote', text: '', by: '' }) },
  { t: 'divider', label: 'Divider', hint: 'Visual break', icon: I.Minus, make: () => ({ t: 'divider' }) },
];
const metaOf = (t: Block['t']) => BLOCKS.find((b) => b.t === t)!;

const STARTER: Block[] = [
  { t: 'p', text: 'Start with one sentence on **why this matters** to the learner.' },
  { t: 'h', text: 'What you need to know' },
  { t: 'list', items: ['First point', 'Second point'], ordered: false },
  { t: 'callout', tone: 'tip', title: 'Remember', text: 'One practical tip learners can apply today.' },
];

export default function LessonEditor({ module, onClose, onSaved }: { module?: Module | null; onClose: () => void; onSaved?: (id: string) => void }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const init = (module?.content as LessonContent | null)?.blocks;
  const [title, setTitle] = useState(module?.title || '');
  const [description, setDescription] = useState(module?.description || '');
  const [minutes, setMinutes] = useState<number | ''>(module?.durationMin ?? '');
  const [blocks, setBlocks] = useState<Block[]>(() => (init && init.length ? JSON.parse(JSON.stringify(init)) as Block[] : STARTER));
  const [sel, setSel] = useState<number | null>(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const original = JSON.stringify({ title: module?.title || '', description: module?.description || '', minutes: module?.durationMin ?? '', blocks: init || STARTER });
  const dirty = JSON.stringify({ title, description, minutes, blocks }) !== original;
  const words = blocks.reduce((a, b) => a + ('text' in b ? b.text.split(/\s+/).filter(Boolean).length : 0) + ('items' in b ? b.items.join(' ').split(/\s+/).filter(Boolean).length : 0), 0);
  const estMin = Math.max(1, Math.round(words / 180));

  const update = (i: number, b: Block) => setBlocks((x) => x.map((y, j) => (j === i ? b : y)));
  const insert = (at: number, b: Block) => { setBlocks((x) => [...x.slice(0, at), b, ...x.slice(at)]); setSel(at); };
  const move = (i: number, dir: number) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    setBlocks((x) => { const n = [...x]; [n[i], n[j]] = [n[j], n[i]]; return n; });
    setSel(j);
  };

  const asking = useRef(false);
  const close = async () => {
    if (asking.current) return;
    if (dirty) {
      asking.current = true;
      const ok = await confirm({ title: 'Discard changes?', body: 'Your edits to this lesson are not saved.', ok: 'Discard', danger: true });
      asking.current = false;
      if (!ok) return;
    }
    onClose();
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  // Esc closes this editor only (capture phase, so a wizard underneath does not close too)
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); void closeRef.current(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);
  const save = async () => {
    setErr('');
    if (title.trim().length < 3) { setErr('Give the lesson a title (at least 3 characters).'); return; }
    const clean = blocks.map((b) => ('items' in b ? { ...b, items: b.items.map((s) => s.trim()).filter(Boolean) } : b)).filter((b) => b.t === 'divider' || ('text' in b ? b.text.trim() : b.items.length));
    if (!clean.length) { setErr('Add at least one block with text.'); return; }
    setBusy(true);
    try {
      const body = { title: title.trim(), description: description.trim(), durationMin: minutes === '' ? estMin : Number(minutes), content: { blocks: clean } };
      let id = module?.id;
      if (id) await saveModuleContent(id, body); else id = (await createNativeModule({ type: 'lesson', ...body })).id;
      toast(module ? 'Lesson saved' : 'Lesson created');
      await d.reload();
      onSaved?.(id!);
      onClose();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  const addMenu = (at: number, compact = false) => (
    <Menu align="left" width="w-64" items={BLOCKS.map((b) => ({ label: b.label, hint: b.hint, icon: <span className="grid h-7 w-7 place-items-center rounded-lg bg-plum-soft text-plum"><b.icon size={14} /></span>, onClick: () => insert(at, b.make()) }))}
      trigger={(open) => compact
        ? <button type="button" onClick={open} className="group flex h-5 w-full items-center gap-2 text-transparent hover:text-plum" aria-label="Insert block here"><span className="h-px flex-1 bg-current" /><span className="grid h-5 w-5 place-items-center rounded-full border border-current bg-white"><I.Plus size={12} /></span><span className="h-px flex-1 bg-current" /></button>
        : <Button onClick={open} className="w-full !justify-center border-dashed"><I.Plus size={14} /> Add block</Button>} />
  );

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F3F5FB]" role="dialog" aria-modal="true" aria-label="Lesson editor">
      <header className="flex flex-wrap items-center gap-3 border-b border-sap-line bg-white px-4 py-3 shadow-sm">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><I.BookOpen size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-600">{module ? 'Edit lesson' : 'New lesson'}</p>
          <p className="truncate font-display text-[15px] font-extrabold">{title || 'Untitled lesson'}</p>
        </div>
        <span className="hidden text-[12px] text-sap-muted md:block">{blocks.length} blocks · {words} words · ~{estMin} min read</span>
        {dirty && <span className="hidden rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-extrabold uppercase text-amber-700 sm:block">Unsaved</span>}
        <div className="flex rounded-xl bg-sap-head p-1 lg:hidden">
          {(['edit', 'preview'] as const).map((t) => <button key={t} type="button" onClick={() => setMobileTab(t)} className={`rounded-lg px-3 py-1 text-[12px] font-bold capitalize ${mobileTab === t ? 'bg-white shadow-sm' : 'text-sap-muted'}`}>{t}</button>)}
        </div>
        <Button onClick={() => void close()}>Cancel</Button>
        <Button variant="primary" busy={busy} onClick={() => void save()}><I.Check size={15} /> {module ? 'Save lesson' : 'Create lesson'}</Button>
      </header>
      {err && <div className="px-4 pt-3"><Banner tone="error">{err}</Banner></div>}
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(420px,1fr)_1.15fr]">
        <section className={`scroll-thin min-h-0 overflow-y-auto border-r border-sap-line bg-white p-5 ${mobileTab === 'preview' ? 'hidden lg:block' : ''}`}>
          <SectionLabel>Details</SectionLabel>
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <Field label="Lesson title" required><input className="field field-lg" value={title} autoFocus={!module} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Spotting a phishing email" /></Field>
            <Field label="Minutes" hint={`Auto: ~${estMin}`}><input type="number" min={1} className="field field-lg" value={minutes} placeholder={String(estMin)} onChange={(e) => setMinutes(e.target.value ? Number(e.target.value) : '')} /></Field>
            <Field label="Short description" className="sm:col-span-2"><input className="field" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="One line shown in the course outline" /></Field>
          </div>
          <div className="mb-2 mt-6 flex items-center justify-between"><SectionLabel>Content blocks</SectionLabel><span className="mb-2 text-[11px] text-sap-muted">Tip: wrap words in **double stars** for bold</span></div>
          <div className="space-y-1">
            {blocks.map((b, i) => {
              const meta = metaOf(b.t);
              const active = sel === i;
              return (
                <div key={i}>
                  {addMenu(i, true)}
                  <div onClick={() => setSel(i)} className={`rounded-2xl border p-3 transition ${active ? 'border-plum/50 bg-plum-soft/30 shadow-sm ring-2 ring-plum/10' : 'border-sap-line bg-white hover:border-plum/30'}`}>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-plum-soft text-plum"><meta.icon size={13} /></span>
                      <span className="text-[11.5px] font-extrabold uppercase tracking-wide text-sap-muted">{meta.label}</span>
                      <div className="ml-auto flex gap-0.5">
                        <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><I.ChevronUp size={15} /></IconBtn>
                        <IconBtn label="Move down" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}><I.ChevronDown size={15} /></IconBtn>
                        <IconBtn label="Duplicate" onClick={() => insert(i + 1, JSON.parse(JSON.stringify(b)) as Block)}><I.Copy size={14} /></IconBtn>
                        <IconBtn label="Delete block" danger onClick={() => { setBlocks((x) => x.filter((_, j) => j !== i)); setSel(null); }}><I.Trash size={14} /></IconBtn>
                      </div>
                    </div>
                    <BlockForm b={b} onChange={(nb) => update(i, nb)} />
                  </div>
                </div>
              );
            })}
            <div className="pt-3">{addMenu(blocks.length)}</div>
          </div>
        </section>
        <section className={`scroll-thin min-h-0 overflow-y-auto bg-[#FAFBFE] px-6 py-8 ${mobileTab === 'edit' ? 'hidden lg:block' : ''}`}>
          <p className="mx-auto mb-4 flex max-w-2xl items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-sap-muted"><I.Eye size={13} /> Live preview</p>
          <div className="mx-auto max-w-3xl rounded-3xl bg-white px-6 py-8 shadow-card ring-1 ring-sap-line sm:px-10">
            <LessonView title={title} description={description} minutes={minutes === '' ? estMin : Number(minutes)} content={{ blocks }} />
          </div>
        </section>
      </div>
    </div>,
    document.body,
  );
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={`rounded-md p-1 transition disabled:opacity-30 ${danger ? 'text-rose-500 hover:bg-rose-50' : 'text-sap-muted hover:bg-sap-head hover:text-sap-ink'}`}>{children}</button>
  );
}

function ItemsEditor({ items, onChange, placeholder }: { items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  return (
    <div className="space-y-1.5">
      {items.map((it, j) => (
        <div key={j} className="flex items-center gap-2">
          <span className="w-4 text-center text-[11px] font-bold text-sap-muted">{j + 1}</span>
          <input className="field" value={it} placeholder={placeholder} onChange={(e) => onChange(items.map((x, k) => (k === j ? e.target.value : x)))}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onChange([...items.slice(0, j + 1), '', ...items.slice(j + 1)]); } }} />
          <IconBtn label="Remove item" danger disabled={items.length === 1} onClick={() => onChange(items.filter((_, k) => k !== j))}><I.X size={14} /></IconBtn>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ''])} className="ml-6 text-[12px] font-bold text-plum hover:underline">+ Add item</button>
    </div>
  );
}

function BlockForm({ b, onChange }: { b: Block; onChange: (b: Block) => void }) {
  switch (b.t) {
    case 'h': return <input className="field font-bold" value={b.text} placeholder="Section heading" onChange={(e) => onChange({ ...b, text: e.target.value })} />;
    case 'p': return <textarea rows={3} className="field" value={b.text} placeholder="Write the paragraph…" onChange={(e) => onChange({ ...b, text: e.target.value })} />;
    case 'list': return (
      <div className="space-y-2">
        <div className="flex gap-1 text-[12px]">
          {[false, true].map((o) => <button key={String(o)} type="button" onClick={() => onChange({ ...b, ordered: o })} className={`rounded-lg px-2.5 py-1 font-bold ${!!b.ordered === o ? 'bg-plum text-white' : 'bg-sap-head text-sap-muted'}`}>{o ? '1. Numbered' : '• Bulleted'}</button>)}
        </div>
        <ItemsEditor items={b.items} placeholder="List item" onChange={(items) => onChange({ ...b, items })} />
      </div>
    );
    case 'callout': return (
      <div className="space-y-2">
        <div className="flex gap-1 text-[12px]">
          {(['info', 'tip', 'warn'] as const).map((t) => <button key={t} type="button" onClick={() => onChange({ ...b, tone: t })} className={`rounded-lg px-2.5 py-1 font-bold ${b.tone === t ? (t === 'warn' ? 'bg-amber-500 text-white' : t === 'tip' ? 'bg-emerald-600 text-white' : 'bg-sky-600 text-white') : 'bg-sap-head text-sap-muted'}`}>{t === 'info' ? 'Note' : t === 'tip' ? 'Tip' : 'Warning'}</button>)}
        </div>
        <input className="field" value={b.title || ''} placeholder="Title (optional)" onChange={(e) => onChange({ ...b, title: e.target.value })} />
        <textarea rows={2} className="field" value={b.text} placeholder="Callout text" onChange={(e) => onChange({ ...b, text: e.target.value })} />
      </div>
    );
    case 'keypoints': return (
      <div className="space-y-2">
        <input className="field" value={b.title || ''} placeholder="Card title" onChange={(e) => onChange({ ...b, title: e.target.value })} />
        <ItemsEditor items={b.items} placeholder="Key point" onChange={(items) => onChange({ ...b, items })} />
      </div>
    );
    case 'quote': return (
      <div className="space-y-2">
        <textarea rows={2} className="field" value={b.text} placeholder="Quote" onChange={(e) => onChange({ ...b, text: e.target.value })} />
        <input className="field" value={b.by || ''} placeholder="Who said it (optional)" onChange={(e) => onChange({ ...b, by: e.target.value })} />
      </div>
    );
    case 'divider': return <p className="text-[12px] text-sap-muted">A dashed line separating sections.</p>;
    default: return null;
  }
}
