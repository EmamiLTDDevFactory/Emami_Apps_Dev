'use client';

import Link from 'next/link';
import { useMdm } from '@/lib/store';
import { TileChange, TileCreate, TileExtend, TileMassCreate, TileSearch } from '../bom/BomTileIcons';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

const TILES: { label: string; href?: string; color: 'green' | 'blue' | 'orange' | 'violet'; Icon: typeof TileSearch }[] = [
  { href: '/master/material/new', label: 'Material Creation', color: 'blue', Icon: TileCreate },
  { label: 'Material Extension', color: 'blue', Icon: TileExtend },
  { label: 'Material Change', color: 'orange', Icon: TileChange },
  { label: 'Mass Material Creation', color: 'violet', Icon: TileMassCreate },
  { href: '/master/material/data', label: 'Search', color: 'green', Icon: TileSearch },
];

/** Landing of Material Master: one tile per option (same style as the BOM landing page).
 * Material Extension / Material Change / Mass Material Creation are not wired up yet. */
export default function MaterialHome() {
  const { notify } = useMdm();
  return (
    <div className="bom-landing">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="bom-watermark" src={`${BASE}/emami-new-logo.avif`} alt="" aria-hidden draggable={false} />
      <h1 className="bom-landing-title">Material Master</h1>
      <div className="bom-tiles">
        {TILES.map((t) => {
          const content = (
            <>
              <span className="bom-tile-icon" aria-hidden><t.Icon size={42} /></span>
              <span className="bom-tile-label">{t.label}</span>
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className={`bom-tile bom-tile-${t.color}`}>{content}</Link>
          ) : (
            <button key={t.label} type="button" className={`bom-tile bom-tile-${t.color}`} onClick={() => notify('warning', `${t.label} is not available yet`)}>
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
