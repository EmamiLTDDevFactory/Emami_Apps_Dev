import { SVGProps, type JSX } from 'react';

/** Two-tone icons of the Bill of Materials tiles: a light tinted fill under the line drawing, both in the tile's colour */
type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 40, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {children}
    </svg>
  );
}
const tint = { fill: 'currentColor', fillOpacity: 0.16 } as const;

/** A BOM tree with a magnifier */
export const TileSearch = (p: P) => (
  <Svg {...p}>
    <rect x="2.5" y="3" width="8" height="5" rx="1.3" {...tint} />
    <rect x="2.5" y="14.5" width="6" height="5.5" rx="1.3" {...tint} />
    <path d="M6.5 8v6.5" />
    <circle cx="16" cy="12.5" r="4.5" {...tint} />
    <path d="m19.4 16 2.6 3.2" strokeWidth={1.9} />
  </Svg>
);

/** A document with a plus badge */
export const TileCreate = (p: P) => (
  <Svg {...p}>
    <path d="M13.5 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h6" />
    <path d="M13.5 3 19 8.5V11" />
    <path d="M13.5 3v4a1.5 1.5 0 0 0 1.5 1.5h4" {...tint} />
    <path d="M8.5 11h3M8.5 14.5h2" />
    <circle cx="17.5" cy="17.5" r="4.5" {...tint} />
    <path d="M17.5 15.2v4.6M15.2 17.5h4.6" />
  </Svg>
);

/** Stacked layers (many BOMs) with a pencil badge */
export const TileChange = (p: P) => (
  <Svg {...p}>
    <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" {...tint} />
    <path d="m3 12 9 4.5" />
    <path d="m3 16.5 6 3" />
    <circle cx="17.5" cy="17.5" r="4.5" {...tint} />
    <path d="m15.6 19.4.5-1.9 3-3 1.4 1.4-3 3-1.9.5Z" strokeWidth={1.3} />
  </Svg>
);

/** Several BOM blocks with one new block (plus) */
export const TileMassCreate = (p: P) => (
  <Svg {...p}>
    <rect x="3" y="3" width="7.5" height="7.5" rx="1.7" {...tint} />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.7" {...tint} />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.7" {...tint} />
    <path d="M17.25 14v7M13.75 17.5h7" strokeWidth={1.9} />
  </Svg>
);

/** A plant (factory) with a copy arrow badge */
export const TileExtend = (p: P) => (
  <Svg {...p}>
    <path d="M3 19.5V10l5 3v-3l5 3V5.5h3.5V12" {...tint} />
    <path d="M3 19.5h9" />
    <path d="M9 16.5h1.5M5.5 16.5H7" strokeWidth={1.3} />
    <circle cx="17.5" cy="17.5" r="4.5" {...tint} />
    <path d="M15.2 17.5h4.6M17.9 15.4l2 2.1-2 2.1" />
  </Svg>
);

export const TILE_ICONS: ((p: P) => JSX.Element)[] = [TileSearch, TileCreate, TileChange, TileMassCreate, TileExtend];
