'use client';
import { useState } from 'react';
import { BadgePlus, BrickWall, Building2, Clock, Cloud, Database, Eraser, FileSpreadsheet, Flame, History, KeyRound, Laptop, LogIn, Package, Printer, RefreshCw, Rocket, Server, Shield, ShieldCheck, ShoppingBag, Smartphone, Truck, UserPlus, Users, type LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = { BadgePlus, BrickWall, Building2, Clock, Cloud, Database, Eraser, FileSpreadsheet, Flame, History, KeyRound, Laptop, LogIn, Package, Printer, RefreshCw, Rocket, Server, Shield, ShieldCheck, ShoppingBag, Smartphone, Truck, UserPlus, Users };
import type { CatalogField } from '@/lib/types';
import { catalogImageUrl } from '@/lib/api';
import { BASE_PATH } from '@/lib/config';
import { Field, cx, inputBase, inputCls, textareaCls } from './ui';

/*
   v7 Phase 6 (§O service catalogue): the item tiles and the item's questions, shared by New ticket and the portal.
   Answers are sent as { label: value }; the server checks the required ones and writes them into the description.
*/
export type Answers = Record<string, string | boolean>;
type Item = { id: number; name: string; description: string | null; icon: string | null; formSchema: CatalogField[]; needsManager?: boolean; image?: number | null; category?: string | null };

function ItemIcon({ name, size = 16, className = 'mt-0.5 shrink-0 text-accent' }: { name: string | null; size?: number; className?: string }) {
  const I = (name && ICONS[name]) || ShoppingBag;
  return <I size={size} className={className} />;
}

// 2026-12-06: built-in default pictures (public/catalog/*.svg - our own flat illustrations, no text, no script; shown as <img>,
// so nothing in them can run) by the item's icon, then by words in its name. An uploaded picture always wins.
const DEFAULT_BY_ICON: Record<string, string> = {
  Laptop: 'laptop', AppWindow: 'laptop', Smartphone: 'phone', Printer: 'printer', KeyRound: 'key',
  Shield: 'shield', ShieldCheck: 'shield', Flame: 'shield', BrickWall: 'shield', UserPlus: 'user', Users: 'user', BadgePlus: 'user',
  Server: 'server', Cloud: 'cloud', Database: 'database', FileSpreadsheet: 'report', History: 'report', Clock: 'report',
  Rocket: 'rocket', Truck: 'truck', Package: 'truck', Boxes: 'truck', LogIn: 'badge', RefreshCw: 'sync', Eraser: 'sync', Mouse: 'accessory', Keyboard: 'accessory', Headphones: 'accessory',
};
const DEFAULT_BY_WORD: [RegExp, string][] = [
  [/mouse|keyboard|headset|headphone|accessor|charger|webcam/i, 'accessory'], [/laptop|desktop|computer|monitor|device|projector|display/i, 'laptop'], [/mobile|phone|tablet|app user/i, 'phone'], [/print/i, 'printer'],
  [/password|unlock|reset|locked/i, 'key'], [/vpn|cloud|internet|wifi|network/i, 'cloud'], [/firewall|security|role|sod|firefighter/i, 'shield'],
  [/new user|joiner|onboard|account/i, 'user'], [/server|vm|hosting|backup/i, 'server'], [/database|db |hana|master data/i, 'database'],
  [/report|extract|excel|dashboard/i, 'report'], [/deploy|environment|release|go-live/i, 'rocket'], [/transport|delivery|courier/i, 'truck'],
  [/access|login|sign-in/i, 'badge'], [/correction|upgrade|reinstall|update|sync/i, 'sync'],
];
export function defaultPicture(item: Pick<Item, 'icon' | 'name'>): string | null {
  const key = (item.icon && DEFAULT_BY_ICON[item.icon]) || DEFAULT_BY_WORD.find(([re]) => re.test(item.name))?.[1];
  return key ? `${BASE_PATH}/catalog/${key}.svg` : null;
}

/** 2026-12-06: the item's picture, else a default picture, else its icon on a soft gradient (also when a picture fails to load). */
export function CatalogPicture({ item, className }: { item: Pick<Item, 'id' | 'name' | 'icon' | 'image'>; className?: string }) {
  const [failed, setFailed] = useState(0);
  const sources = [item.image ? catalogImageUrl(item.id, item.image) : null, defaultPicture(item)].filter((x): x is string => Boolean(x));
  const src = sources[failed];
  return (
    <span className={cx('relative block overflow-hidden bg-gradient-to-br from-accent/15 via-accent/5 to-sunken', className)}>
      {src
        ? <img key={src} src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed((n) => n + 1)} className="h-full w-full object-cover" />
        : <span className="grid h-full w-full place-items-center"><ItemIcon name={item.icon} size={30} className="text-accent/80" /></span>}
    </span>
  );
}

/** Picture cards with category chips and search (self-service, New ticket, portal). */
export function CatalogPicker<T extends Item>({ items, value, onChange }: { items: T[]; value: number | null; onChange: (item: T | null) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const cats = [...new Set(items.map((i) => i.category).filter((c): c is string => Boolean(c)))].sort();
  const term = q.trim().toLowerCase();
  const shown = items.filter((i) => (!cat || i.category === cat) && (!term || `${i.name} ${i.description ?? ''} ${i.category ?? ''}`.toLowerCase().includes(term)));
  return (
    <div className="space-y-3" data-testid="catalog-picker">
      {items.length > 6 && <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search requests (e.g. VPN, role, laptop)" aria-label="Search the catalogue" />}
      {cats.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Catalogue categories">
          {['', ...cats].map((c) => (
            <button key={c || 'all'} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
              className={cx('shrink-0 rounded-full border px-3 py-1 text-2xs font-bold transition', cat === c ? 'border-accent bg-accent text-white' : 'border-line text-muted hover:border-accent/50 hover:text-ink')}>
              {c || 'All'}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((i) => {
          const on = value === i.id;
          return (
            <button key={i.id} type="button" aria-pressed={on} onClick={() => onChange(on ? null : i)} data-testid="catalog-item"
              className={cx('group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-panel text-left transition', on ? 'border-accent ring-2 ring-accent/25' : 'border-line hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-card')}>
              <CatalogPicture item={i} className="aspect-[2/1] w-full" />
              <span className="min-w-0 p-2">
                <span className="block text-[13px] font-bold leading-snug">{i.name}</span>
                {i.description && <span className="mt-0.5 line-clamp-2 block text-2xs text-muted">{i.description}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {!shown.length && <p className="text-2xs text-muted">No request matches - describe what you need instead.</p>}
    </div>
  );
}

export function CatalogQuestions({ item, answers, onChange, manager, onManager }: { item: Item; answers: Answers; onChange: (a: Answers) => void; manager: string; onManager: (v: string) => void }) {
  const set = (label: string, v: string | boolean) => onChange({ ...answers, [label]: v });
  return (
    <div className="grid gap-3 sm:grid-cols-2" data-testid="catalog-questions">
      {item.formSchema.map((f) => (
        <Field key={f.label} label={f.label} required={f.required} className={f.type === 'textarea' || f.type === 'checkbox' ? 'sm:col-span-2' : undefined}>
          {f.type === 'textarea' ? <textarea rows={3} className={textareaCls} value={String(answers[f.label] ?? '')} onChange={(e) => set(f.label, e.target.value)} />
            : f.type === 'select' ? (
              <select className={cx('h-9 w-full', inputBase)} value={String(answers[f.label] ?? '')} onChange={(e) => set(f.label, e.target.value)}>
                <option value="">—</option>{(f.options ?? []).map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : f.type === 'checkbox' ? (
              <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={answers[f.label] === true} onChange={(e) => set(f.label, e.target.checked)} /> Yes</label>
            ) : <input type={f.type === 'date' ? 'date' : 'text'} className={inputCls} value={String(answers[f.label] ?? '')} onChange={(e) => set(f.label, e.target.value)} />}
        </Field>
      ))}
      {item.needsManager && <Field label="Manager's email" required hint="The first approval goes to them (one-click email link)" className="sm:col-span-2"><input type="email" className={inputCls} value={manager} onChange={(e) => onManager(e.target.value)} /></Field>}
    </div>
  );
}

/** True when every required question has an answer (and the manager email when needed). */
export const catalogReady = (item: Item | null, answers: Answers, manager: string) =>
  !item || (item.formSchema.every((f) => !f.required || (f.type === 'checkbox' ? answers[f.label] === true : String(answers[f.label] ?? '').trim())) && (!item.needsManager || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(manager.trim())));
