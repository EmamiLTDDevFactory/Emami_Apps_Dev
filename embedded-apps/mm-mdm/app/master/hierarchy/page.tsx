import Link from 'next/link';
import { IconCheck, IconChevronRight, IconLayers, IconTree } from '@/components/icons';

const CARDS: { href: string; label: string; color: 'purple' | 'green'; Icon: typeof IconTree }[] = [
  { href: '/master/hierarchy/create', label: 'Product Hierarchy Creation', color: 'purple', Icon: IconTree },
  { href: '/admin/ph-masters', label: 'Hierarchy Masters', color: 'green', Icon: IconCheck },
];

/** Landing of Product Hierarchy: hero heading + a stacked-layers illustration, then the two cards below. */
export default function Page() {
  return (
    <div className="ph-landing">
      <div className="ph-hero">
        <div className="ph-hero-text">
          <span className="ph-pill"><IconLayers size={14} /> Product Management</span>
          <h1 className="ph-heading"><span className="ph-heading-dark">Product</span> <span className="ph-heading-accent">Hierarchy</span></h1>
          <span className="ph-heading-underline" aria-hidden />
        </div>
        <div className="ph-illustration" aria-hidden>
          <span className="ph-orbit" />
          <span className="ph-dot ph-dot-1" />
          <span className="ph-dot ph-dot-2" />
          <span className="ph-slab ph-slab-3" />
          <span className="ph-slab ph-slab-2" />
          <span className="ph-slab ph-slab-1"><IconLayers size={18} /></span>
        </div>
      </div>
      <div className="ph-cards">
        {CARDS.map((c) => (
          <Link key={c.href} href={c.href} className={`ph-card ph-card-${c.color}`}>
            <span className="ph-card-icon"><c.Icon size={30} /></span>
            <span className="ph-card-divider" aria-hidden />
            <span className="ph-card-title">{c.label}</span>
            <span className="ph-card-chevron" aria-hidden><IconChevronRight size={16} /></span>
            <svg className="ph-card-wave" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden>
              <path d="M0 40 C 80 10, 160 55, 240 30 S 360 15, 400 35 V60 H0 Z" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  );
}
