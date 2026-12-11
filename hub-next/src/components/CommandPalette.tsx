'use client';

/**
 * Quick search (⌘K / Ctrl+K, or "/" outside a text box) across Emami Apps: open any app you have,
 * jump to a page or an Admin Center tab, and run common actions. Mounted once in the shell layout.
 * Apps you do not have show a lock and lead to Access Requests instead of opening.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  Search, ArrowRight, Lock, Star, Clock, Home, LayoutGrid, Contact, KeyRound, HelpCircle, CircleUserRound,
  ShieldCheck, Database, LogOut, Users, Inbox, Rocket, History, Settings2, Sparkles, Activity, Building2, Command,
  type LucideIcon,
} from 'lucide-react';
import { APPS, CATEGORIES } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useUnlockedAppIds } from '../hooks/useAppAccess';
import { useRecentApps } from '../hooks/useRecentApps';
import { logEvent } from '../lib/authApi';
import { colors, fonts, fontWeights, appColor, catColor } from '../theme/tokens';
import type { AppItem } from '../types';
import { openUrl } from '../lib/openUrl';

type Item = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  tint?: string;
  locked?: boolean;
  keywords?: string;
  run: () => void;
};

const GROUP_ORDER = ['Recent', 'Favourites', 'Apps', 'Go to', 'Categories', 'Admin Center', 'Actions'];
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Opens the palette from anywhere (e.g. the header's ⌘K hint). */
export const openCommandPalette = () => window.dispatchEvent(new Event('emami:open-palette'));
export const paletteShortcut = () => (isMac() ? '⌘K' : 'Ctrl K');

/** Scores how well text matches the query: 0 = no match. Every word must match somewhere. */
function score(q: string, it: Item): number {
  if (!q) return 1;
  const label = it.label.toLowerCase();
  const hay = `${label} ${(it.hint || '').toLowerCase()} ${(it.keywords || '').toLowerCase()} ${it.group.toLowerCase()}`;
  let s = 0;
  for (const w of q.split(/\s+/).filter(Boolean)) {
    if (label.startsWith(w)) s += 6;
    else if (label.split(/[\s&/-]+/).some((p) => p.startsWith(w))) s += 4;
    else if (label.includes(w)) s += 3;
    else if (hay.includes(w)) s += 1;
    else return 0;
  }
  return s;
}

export default function CommandPalette() {
  const router = useRouter();
  const { userEmail, access, logout } = useAuth();
  const { favorites } = useFavorites();
  const unlocked = useUnlockedAppIds();
  const recent = useRecentApps();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const isAdmin = access?.accessLevel === 'Super Admin' || access?.accessLevel === 'Admin';
  const isSuper = access?.accessLevel === 'Super Admin';

  const close = useCallback(() => { setOpen(false); setQ(''); setActive(0); }, []);
  const go = useCallback((path: string) => { close(); router.push(path); }, [close, router]);

  const openApp = useCallback((app: AppItem) => {
    close();
    if (!unlocked.has(app.id)) { router.push('/access-requests'); return; }
    if (userEmail) logEvent(userEmail, 'APP_OPEN', app.id);
    if (app.url) { openUrl(app.url); return; }
    router.push(`/apps/${app.id}`);
  }, [close, router, unlocked, userEmail]);

  // keyboard: ⌘K / Ctrl+K toggles, "/" opens when not typing; custom event from the header hint
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); return; }
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); setOpen(true); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('emami:open-palette', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('emami:open-palette', onOpen); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 10);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.body.style.overflow = prev; };
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const appItem = (a: AppItem, group: string, hint?: string): Item => ({
      id: `${group}-${a.id}`, group, label: a.name, hint: hint || a.desc, icon: a.icon, tint: appColor(a.id) || catColor(a.cat),
      locked: !unlocked.has(a.id), keywords: `${a.cat} ${a.id}`, run: () => openApp(a),
    });
    const byId = new Map(APPS.map((a) => [a.id, a]));
    const recentApps = recent.map((r) => ({ app: byId.get(r.id), when: r.when })).filter((x): x is { app: AppItem; when: string } => !!x.app).slice(0, 5);
    const favApps = APPS.filter((a) => favorites.has(a.id));
    const list: Item[] = [
      ...recentApps.map(({ app, when }) => appItem(app, 'Recent', when ? `Opened ${when}` : undefined)),
      ...favApps.map((a) => ({ ...appItem(a, 'Favourites'), icon: a.icon })),
      ...[...APPS].sort((a, b) => Number(unlocked.has(b.id)) - Number(unlocked.has(a.id)) || a.name.localeCompare(b.name)).map((a) => appItem(a, 'Apps')),
      { id: 'nav-home', group: 'Go to', label: 'Home', hint: 'Your dashboard', icon: Home, run: () => go('/') },
      { id: 'nav-apps', group: 'Go to', label: 'My Applications', hint: 'Every app, by category', icon: LayoutGrid, run: () => go('/my-applications') },
      { id: 'nav-recent', group: 'Go to', label: 'Recently opened', hint: 'Apps you used lately', icon: Clock, run: () => go('/recent') },
      { id: 'nav-fav', group: 'Go to', label: 'Favourites', hint: 'Apps you starred', icon: Star, run: () => go('/favorites') },
      { id: 'nav-people', group: 'Go to', label: 'People', hint: 'Find a colleague, org chart', icon: Contact, keywords: 'directory employee phone', run: () => go('/people') },
      { id: 'nav-requests', group: 'Go to', label: 'Access Requests', hint: 'Ask for an app or a role, follow your requests', icon: KeyRound, keywords: 'request access permission', run: () => go('/access-requests') },
      { id: 'nav-help', group: 'Go to', label: 'Help & Support', hint: 'Guides and contact', icon: HelpCircle, run: () => go('/help') },
      { id: 'nav-profile', group: 'Go to', label: 'My Profile', hint: 'Photo, details, preferences', icon: CircleUserRound, keywords: 'settings account', run: () => go('/settings') },
      { id: 'nav-activity', group: 'Go to', label: 'My activity', hint: 'Your sign-ins and app usage', icon: Activity, run: () => go('/settings/activity') },
      ...CATEGORIES.filter((c) => c !== 'All').map((c): Item => ({
        id: `cat-${c}`, group: 'Categories', label: c, hint: `${APPS.filter((a) => a.cat === c).length} apps`, icon: Building2, tint: catColor(c),
        run: () => go(`/my-applications?category=${encodeURIComponent(c)}`),
      })),
    ];
    if (isAdmin) {
      const tab = (id: string, label: string, hint: string, icon: LucideIcon, keywords = ''): Item => ({ id: `admin-${id}`, group: 'Admin Center', label, hint, icon, keywords: `admin manage access ${keywords}`, run: () => go(`/manage-access?tab=${id}`) });
      list.push(
        tab('overview', 'Admin Center', 'Overview of users and access', ShieldCheck),
        tab('people', 'Manage users', 'Add people, roles, deactivate', Users, 'user role grant'),
        ...(isSuper ? [tab('requests', 'Pending access requests', 'Approve or reject', Inbox, 'approve')] : []),
        tab('apps', 'Apps and roles', 'Who has which app', LayoutGrid, 'grant'),
        tab('status', 'App status', 'Live, pilot, WIP badges', Rocket, 'stage'),
        tab('activity', 'Access history', 'Every grant and revoke', History, 'audit log'),
        tab('settings', 'Admin settings', 'Defaults and policies', Settings2),
        { id: 'admin-db', group: 'Admin Center', label: 'DB Dashboard', hint: 'Database health', icon: Database, run: () => go('/db-dashboard') },
      );
    }
    list.push({ id: 'act-signout', group: 'Actions', label: 'Sign out', hint: 'End this session', icon: LogOut, keywords: 'logout log out', run: () => { close(); logout(); } });
    return list;
  }, [recent, favorites, unlocked, isAdmin, isSuper, openApp, go, close, logout]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) {
      // empty: recent, favourites, then the first apps and pages
      const pick = (g: string, n: number) => items.filter((i) => i.group === g).slice(0, n);
      return [...pick('Recent', 5), ...pick('Favourites', 6), ...pick('Apps', recentOrFavCount(items) ? 0 : 6), ...pick('Go to', 9), ...pick('Admin Center', 3)];
    }
    // searching: drop the Recent/Favourites copies of an app so each app appears once, best matches first per group
    const scored = items.filter((i) => i.group !== 'Recent' && i.group !== 'Favourites').map((i) => ({ i, s: score(t, i) })).filter((x) => x.s > 0);
    scored.sort((a, b) => GROUP_ORDER.indexOf(a.i.group) - GROUP_ORDER.indexOf(b.i.group) || b.s - a.s || Number(!!a.i.locked) - Number(!!b.i.locked));
    return scored.slice(0, 40).map((x) => x.i);
  }, [items, q]);

  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open || typeof document === 'undefined') return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(shown.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); shown[active]?.run(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  };

  let lastGroup = '';
  return createPortal(
    <div
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(21,17,41,0.45)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '10vh 16px 16px' }}
    >
      <div role="dialog" aria-modal="true" aria-label="Quick search" className="emami-palette"
        style={{ width: '100%', maxWidth: 640, maxHeight: '76vh', display: 'flex', flexDirection: 'column', background: colors.white, borderRadius: 18, overflow: 'hidden', boxShadow: '0 24px 60px rgba(21,17,41,0.35)', fontFamily: fonts.sansRegular }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: '1px solid #ECEAF5' }}>
          <Search size={20} color={colors.inkSoft} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search apps, pages, categories, admin…"
            aria-label="Search Emami Apps"
            role="combobox"
            aria-expanded="true"
            aria-controls="emami-palette-list"
            aria-activedescendant={shown[active] ? `pal-${shown[active].id}` : undefined}
            style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: 17, color: colors.ink, background: 'transparent', fontFamily: fonts.sansMedium, fontWeight: fontWeights.sansMedium }}
          />
          <button type="button" onClick={close} style={{ border: '1px solid #E3E1EE', background: '#F6F5FB', color: colors.inkSoft, borderRadius: 8, padding: '4px 8px', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>ESC</button>
        </div>

        <div ref={listRef} id="emami-palette-list" role="listbox" style={{ overflowY: 'auto', padding: '6px 10px 10px' }}>
          {!shown.length && (
            <div style={{ padding: '36px 16px', textAlign: 'center', color: colors.inkSoft, fontSize: 13.5 }}>
              <Sparkles size={22} color={colors.rust} style={{ marginBottom: 8 }} />
              <div style={{ color: colors.ink, fontWeight: 700, fontSize: 14.5, marginBottom: 4 }}>Nothing matches “{q}”</div>
              Try an app name, a department such as Finance, or a page such as People.
            </div>
          )}
          {shown.map((it, idx) => {
            const head = it.group !== lastGroup ? it.group : '';
            lastGroup = it.group;
            const on = idx === active;
            const Ic = it.icon;
            return (
              <React.Fragment key={it.id}>
                {head && <div style={{ padding: '12px 12px 6px', fontSize: 11, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#8A87A0' }}>{head}</div>}
                <div
                  id={`pal-${it.id}`}
                  data-idx={idx}
                  role="option"
                  aria-selected={on}
                  onMouseMove={() => { if (active !== idx) setActive(idx); }}
                  onClick={() => it.run()}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '10px 12px', borderRadius: 12, cursor: 'pointer',
                    background: on ? 'linear-gradient(90deg, #4F3FD6, #4338CA)' : 'transparent', color: on ? colors.white : colors.ink,
                    transition: 'background 120ms',
                  }}
                >
                  <span style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeItems: 'center', flexShrink: 0, background: on ? 'rgba(255,255,255,0.16)' : `${it.tint || colors.rust}14`, color: on ? colors.white : it.tint || colors.rust }}>
                    <Ic size={18} />
                  </span>
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14.5, fontWeight: 700 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.label}</span>
                      {it.locked && <Lock size={12} style={{ flexShrink: 0, opacity: 0.7 }} aria-label="No access" />}
                    </span>
                    {it.hint && <span style={{ display: 'block', fontSize: 12.5, opacity: on ? 0.85 : 1, color: on ? colors.white : colors.inkSoft, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.locked ? `No access yet · press Enter to request it` : it.hint}</span>}
                  </span>
                  {on && <ArrowRight size={17} style={{ flexShrink: 0 }} />}
                </div>
              </React.Fragment>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '10px 18px', borderTop: '1px solid #ECEAF5', background: '#F8F8FC', fontSize: 12, color: colors.inkSoft }}>
          <span><b>↑↓</b> navigate</span>
          <span><b>↵</b> open</span>
          <span><b>esc</b> close</span>
          <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5 }}><Command size={13} /> Emami Apps</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function recentOrFavCount(items: Item[]) {
  return items.filter((i) => i.group === 'Recent' || i.group === 'Favourites').length;
}
