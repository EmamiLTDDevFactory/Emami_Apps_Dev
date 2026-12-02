'use client';

import Link from 'next/link';

/** The two mappings of Material Creation maintained together: Division -> Business vertical, and Business vertical -> Sales org */
export default function BvMapTabs({ active }: { active: 'div' | 'sorg' | 'dc' }) {
  return (
    <section className="card wf-head" style={{ paddingBottom: 0 }}>
      <div className="tabs" role="tablist" aria-label="Mapping">
        <Link role="tab" aria-selected={active === 'div'} href="/admin/div-vertical" className={`tab ${active === 'div' ? 'on active' : ''}`}>Division - Business vertical</Link>
        <Link role="tab" aria-selected={active === 'sorg'} href="/admin/vert-sorg" className={`tab ${active === 'sorg' ? 'on active' : ''}`}>Business vertical - Sales org</Link>
        <Link role="tab" aria-selected={active === 'dc'} href="/admin/vsorg-dc" className={`tab ${active === 'dc' ? 'on active' : ''}`}>Sales org - Distribution channel</Link>
      </div>
      <p className="muted small" style={{ padding: '6px 2px 10px' }}>
        Material Creation picks the business vertical from the division and the sales organization from the business vertical and the distribution channel from the sales organization. One mapped value is chosen automatically, several are offered as a list.
      </p>
    </section>
  );
}
