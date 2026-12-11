export type TileId = "regulatory" | "competitor" | "market" | "currency";

export interface BrandRegistryEntry {
  brand_id: string;
  brand_name: string;
  category: string;
  sub_category: string;
  variants: string[];
  key_inputs: string[];
  imported_inputs: string[];
  import_exposure: boolean;
  active_claims: string[];
  applicable_regulators: string[];
  known_competitors: string[];
  revenue_tier: string;
  notes: string;
  last_updated: string;
}

export interface ExtractedEvent {
  source: string;
  source_url: string | null;
  event_type: string;
  summary: string;
  date: string;
}

export interface BrandMatch {
  brand_id: string;
  matched_on: string[];
  reasoning: string;
}

export type Severity = "High" | "Medium" | "Low";

export interface ScoredItem {
  id: string;
  tile_id: TileId;
  brand_id: string;
  brand_name: string;
  event_type: string;
  source: string;
  source_url: string | null;
  event_date: string;
  summary: string;
  query: string;
  matched_on: string[];
  match_reasoning: string;
  severity: Severity;
  why: string;
  created_at: string;
}

export interface TileRun {
  tile_id: TileId;
  generated_at: string;
  items: ScoredItem[];
}

export interface TileSummary {
  id: TileId;
  name: string;
  color: string;
  monogram: string;
  monitors: string;
  count: number;
  lastUpdated: string | null;
}
