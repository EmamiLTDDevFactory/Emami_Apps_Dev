import fs from "fs";
import path from "path";
import { TILE_CONFIGS } from "./tiles";
import type { TileId, TileRun, TileSummary } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function runFilePath(tileId: TileId, date: string): string {
  return path.join(DATA_DIR, `${tileId}_${date}.json`);
}

// Best-effort local cache for dev. On AWS Lambda the filesystem is read-only, so a failed
// write is ignored — POST /run returns the run in its response and the frontend keeps it.
export function saveTileRun(run: TileRun): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const filePath = runFilePath(run.tile_id, todayDateString());
    fs.writeFileSync(filePath, JSON.stringify(run, null, 2), "utf-8");
  } catch (err) {
    console.warn("Could not persist tile run (continuing without storage):", err);
  }
}

export function getLatestTileRun(tileId: TileId): TileRun | null {
  if (!fs.existsSync(DATA_DIR)) return null;
  const prefix = `${tileId}_`;
  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.startsWith(prefix) && f.endsWith(".json"))
    .sort(); // filenames are date-suffixed, so lexicographic sort is chronological

  if (files.length === 0) return null;
  const latestFile = files[files.length - 1];
  const raw = fs.readFileSync(path.join(DATA_DIR, latestFile), "utf-8");
  return JSON.parse(raw) as TileRun;
}

export function getTileSummary(tileId: TileId): TileSummary {
  const config = TILE_CONFIGS[tileId];
  const run = getLatestTileRun(tileId);
  return {
    id: tileId,
    name: config.name,
    color: config.color,
    monogram: config.monogram,
    monitors: config.monitors,
    count: run?.items.length ?? 0,
    lastUpdated: run?.generated_at ?? null,
  };
}
