'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BOM_TABS } from '@/lib/bomTabs';

/** Tabs of Bill of Materials: the same coloured chips as Material Master (components/material/MaterialNav.tsx) */
export default function BomNav() {
  const path = (usePathname() || '').replace(/\/$/, '');
  // the landing page (/master/bom) shows big tiles instead of the tabs
  if (path.endsWith('/master/bom')) return null;
  return (
    <div className="page-top">
      <nav className="tabs page-tabs" aria-label="Bill of materials">
        {BOM_TABS.map((t) => {
          const active = path.includes(t.href);
          return (
            <Link key={t.href} href={t.href} className={`tab tab-c-${t.color} ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined}>
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
