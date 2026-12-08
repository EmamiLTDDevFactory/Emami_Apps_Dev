import { TILE_CONFIGS } from "./tiles";
import type { TileId, TileRun, TileSummary } from "./types";

// The backend is stateless (AWS Lambda) — POST /run returns the fresh run and we keep it
// here so the dashboard and tile pages can show it afterwards.
const key = (tileId: TileId) => `trinetra_run_${tileId}`;

export function saveCachedRun(run: TileRun): void {
  try {
    localStorage.setItem(key(run.tile_id), JSON.stringify(run));
  } catch {}
}

export function getCachedRun(tileId: TileId): TileRun | null {
  try {
    const raw = localStorage.getItem(key(tileId));
    return raw ? (JSON.parse(raw) as TileRun) : null;
  } catch {
    return null;
  }
}

// Prefer whichever of the server's / the cached run is newer.
export function newerRun(server: TileRun | null, tileId: TileId): TileRun | null {
  const cached = getCachedRun(tileId);
  if (!server?.generated_at) return cached ?? server;
  if (!cached?.generated_at) return server;
  return cached.generated_at > server.generated_at ? cached : server;
}

export function mergeSummary(s: TileSummary): TileSummary {
  const cached = getCachedRun(s.id);
  if (!cached?.generated_at || (s.lastUpdated && s.lastUpdated >= cached.generated_at)) return s;
  return { ...s, count: cached.items.length, lastUpdated: cached.generated_at };
}

// Used when the backend can't be reached: the four tiles still render (name/colour/monitors
// come from the frontend config), with counts coming from any locally cached run.
export function fallbackSummaries(): TileSummary[] {
  return (Object.keys(TILE_CONFIGS) as TileId[]).map((id) => {
    const c = TILE_CONFIGS[id];
    return mergeSummary({
      id, name: c.name, color: c.color, monogram: c.monogram, monitors: c.monitors,
      count: 0, lastUpdated: null,
    });
  });
}
