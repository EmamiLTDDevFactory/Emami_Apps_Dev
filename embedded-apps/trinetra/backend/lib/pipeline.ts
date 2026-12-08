import { randomUUID } from "crypto";
import { loadBrandRegistry, findBrand } from "./brandRegistry";
import { mapEventToBrands, scoreSeverity, searchAndExtractEvents } from "./anthropic";
import { saveTileRun } from "./store";
import { getTileConfig } from "./tiles";
import type { ExtractedEvent, ScoredItem, TileId, TileRun } from "./types";

const SEVERITY_ORDER: Record<string, number> = { High: 0, Medium: 1, Low: 2 };

function dedupeEvents(
  events: { event: ExtractedEvent; query: string }[]
): { event: ExtractedEvent; query: string }[] {
  const seen = new Set<string>();
  const result: { event: ExtractedEvent; query: string }[] = [];
  for (const item of events) {
    const key = item.event.summary.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

// Shared five-step pipeline (monitor -> extract -> map -> score -> store),
// parameterized by tile config. Every tile runs this same function.
export async function runTilePipeline(tileId: TileId): Promise<TileRun> {
  const config = getTileConfig(tileId);
  if (!config) throw new Error(`Unknown tile: ${tileId}`);

  const registry = loadBrandRegistry();
  const queries = config.buildQueries(registry);

  const rawEvents = await searchAndExtractEvents(config.tileContext, queries);

  const events = dedupeEvents(rawEvents).slice(0, 8); // minimal: 8 events

  const items: ScoredItem[] = [];
  for (const { event, query } of events) {
    const matches = await mapEventToBrands(event, registry);
    for (const match of matches) {
      const brand = findBrand(registry, match.brand_id);
      if (!brand) continue; // don't force a connection to an unknown brand_id

      const { severity, why } = await scoreSeverity(
        event,
        brand,
        match.reasoning,
        config.severityCriteria
      );

      items.push({
        id: randomUUID(),
        tile_id: tileId,
        brand_id: brand.brand_id,
        brand_name: brand.brand_name,
        event_type: event.event_type,
        source: event.source,
        source_url: event.source_url,
        event_date: event.date,
        summary: event.summary,
        query,
        matched_on: match.matched_on,
        match_reasoning: match.reasoning,
        severity,
        why,
        created_at: new Date().toISOString(),
      });
    }
  }

  items.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const run: TileRun = {
    tile_id: tileId,
    generated_at: new Date().toISOString(),
    items,
  };

  saveTileRun(run);
  return run;
}
