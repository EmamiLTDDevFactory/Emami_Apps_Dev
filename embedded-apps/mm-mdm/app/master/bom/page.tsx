import Link from 'next/link';
import { BOM_TABS } from '@/lib/bomTabs';
import { TILE_ICONS, TileSearch } from '@/components/bom/BomTileIcons';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Landing of Bill of Materials: one big tile per option, each opens its page (which then shows the tabs) */
export default function Page() {
  return (
    <div className="bom-landing">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="bom-watermark" src={`${BASE}/emami-new-logo.avif`} alt="" aria-hidden draggable={false} />
      <h1 className="bom-landing-title">BOM - Initial</h1>
      <div className="bom-tiles">
        {BOM_TABS.map((t, i) => {
          const Icon = TILE_ICONS[i] ?? TileSearch;
          return (
            <Link key={t.href} href={t.href} className={`bom-tile bom-tile-${t.color}`}>
              <span className="bom-tile-icon" aria-hidden><Icon size={42} /></span>
              <span className="bom-tile-label">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
