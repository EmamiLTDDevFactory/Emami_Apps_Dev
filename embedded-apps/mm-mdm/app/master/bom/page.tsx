import Link from 'next/link';
import { BOM_TABS } from '@/lib/bomTabs';
import { TILE_ICONS, TileSearch } from '@/components/bom/BomTileIcons';
import { BOM_LANDING, BOM_LANDING_TITLE, BOM_TILE_ICON, BOM_TILES, BOM_WATERMARK, bomTile } from '@/lib/bomStyles';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Landing of Bill of Materials: one big tile per option, each opens its page (which then shows the tabs) */
export default function Page() {
  return (
    <div className={BOM_LANDING}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={BOM_WATERMARK} src={`${BASE}/emami-new-logo.avif`} alt="" aria-hidden draggable={false} />
      <h1 className={BOM_LANDING_TITLE}>BOM - Initial</h1>
      <div className={BOM_TILES}>
        {BOM_TABS.map((t, i) => {
          const Icon = TILE_ICONS[i] ?? TileSearch;
          return (
            <Link key={t.href} href={t.href} className={bomTile(t.color)}>
              <span className={BOM_TILE_ICON} aria-hidden><Icon size={42} /></span>
              <span>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
