'use client';

import Link from 'next/link';
import { useMdm } from '@/lib/store';
import { BOM_LANDING, BOM_LANDING_TITLE, BOM_TILE_ICON, BOM_TILES, BOM_WATERMARK, bomTile } from '@/lib/bomStyles';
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
    <div className={BOM_LANDING}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={BOM_WATERMARK} src={`${BASE}/emami-new-logo.avif`} alt="" aria-hidden draggable={false} />
      <h1 className={BOM_LANDING_TITLE}>Material Master</h1>
      <div className={BOM_TILES}>
        {TILES.map((t) => {
          const content = (
            <>
              <span className={BOM_TILE_ICON} aria-hidden><t.Icon size={42} /></span>
              <span>{t.label}</span>
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className={bomTile(t.color)}>{content}</Link>
          ) : (
            <button key={t.label} type="button" className={bomTile(t.color, true)} onClick={() => notify('warning', `${t.label} is not available yet`)}>
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
