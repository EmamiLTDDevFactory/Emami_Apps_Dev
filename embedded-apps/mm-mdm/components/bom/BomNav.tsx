'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Tabs of Bill of Materials: the same coloured chips as Material Master (components/material/MaterialNav.tsx) */
const TABS = [
  { href: '/master/bom', label: 'Search', exact: true, color: 'green' },
  { href: '/master/bom/new', label: 'Create new request', exact: false, color: 'blue' },
  { href: '/master/bom/mass-change', label: 'Mass change', exact: false, color: 'orange' },
  { href: '/master/bom/mass-create', label: 'BOM mass creation', exact: false, color: 'violet' },
  { href: '/master/bom/extend', label: 'Extend / copy to new plant', exact: false, color: 'blue' },
];

export default function BomNav() {
  const path = (usePathname() || '').replace(/\/$/, '');
  return (
    <div className="page-top">
      <nav className="tabs page-tabs" aria-label="Bill of materials">
        {TABS.map((t) => {
          const active = t.exact ? path.endsWith(t.href) : path.includes(t.href);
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
