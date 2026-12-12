import { TILE_IDS } from "@/lib/tiles";
import TileDetailClient from "./TileDetailClient";

// Required for a static export of a dynamic App Router segment — without this,
// `next build` (output: 'export') has no way to know which /tile/<id> pages to
// pre-render. Must live in a server (non "use client") file, hence the split.
export function generateStaticParams() {
  return TILE_IDS.map((tileId) => ({ tileId }));
}

export default function TileDetailPage() {
  return <TileDetailClient />;
}
