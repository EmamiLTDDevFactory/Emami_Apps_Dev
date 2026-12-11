import Link from 'next/link';
import { IconCheck, IconTree } from '@/components/icons';

const TILES: { href: string; label: string; color: 'blue' | 'green'; Icon: typeof IconTree }[] = [
  { href: '/master/hierarchy/create', label: 'Product Hierarchy Creation', color: 'blue', Icon: IconTree },
  { href: '/admin/ph-masters', label: 'Hierarchy Masters', color: 'green', Icon: IconCheck },
];

/** Landing of Product Hierarchy: one big tile per option, each opens its own page - same pattern as the BOM landing page. */
export default function Page() {
  return (
    <div className="ph-landing">
      <h1 className="ph-landing-title">Product Hierarchy</h1>
      <div className="ph-tiles">
        {TILES.map((t) => (
          <Link key={t.href} href={t.href} className={`ph-tile ph-tile-${t.color}`}>
            <span className="ph-tile-icon" aria-hidden><t.Icon size={42} /></span>
            <span className="ph-tile-label">{t.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
