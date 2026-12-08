import type { BrandRegistryEntry, TileId } from "./types";

export interface TileConfig {
  id: TileId;
  name: string;
  color: string;
  monogram: string;
  monitors: string;
  tileContext: string;
  severityCriteria: string;
  buildQueries: (registry: BrandRegistryEntry[]) => string[];
}

function dedupe(items: string[]): string[] {
  return Array.from(new Set(items.map((s) => s.trim()).filter(Boolean)));
}

// Strips parenthetical qualifiers like "(partly imported)" so the raw
// ingredient name makes a clean search query.
function baseIngredientName(input: string): string {
  return input.replace(/\s*\([^)]*\)\s*/g, "").trim();
}

// Strips parenthetical qualifiers like "(entering hair cleansing, 2026)" to
// get a clean competitor name for search queries.
function baseCompetitorName(input: string): string {
  return input.replace(/\s*\([^)]*\)\s*/g, "").trim();
}

export const TILE_CONFIGS: Record<TileId, TileConfig> = {
  regulatory: {
    id: "regulatory",
    name: "Regulatory & Compliance",
    color: "#1E2761",
    monogram: "RC",
    monitors: "FSSAI, BIS, AYUSH, Legal Metrology",
    tileContext:
      "regulatory and compliance developments (FSSAI, BIS, AYUSH, Legal Metrology) affecting Indian FMCG / personal care products",
    severityCriteria:
      "Score based on: deadline proximity (an imminent compliance deadline or an already-effective rule is more severe than a proposed/draft rule with no deadline); whether this brand has prior related regulatory incidents (check the brand's notes field for past advisories or enforcement action); and potential penalty exposure (a recall, mandatory product withdrawal, or fine is more severe than a minor labeling tweak).",
    buildQueries: () => [
      // FSSAI updates listing page (scraped directly)
      "https://myfssai.in/fssai_updates/",
      // short Google News RSS queries (long OR-queries return 0 results)
      "FSSAI cosmetics personal care",
      "FSSAI ayurvedic products labelling",
      "AYUSH ministry ayurvedic products rules",
      "BIS cosmetics standard India",
      "Legal Metrology packaging rules India",
      "Emami FSSAI OR AYUSH OR BIS",
    ],
  },
  competitor: {
    id: "competitor",
    name: "Competitor Moves",
    color: "#3E5C89",
    monogram: "CM",
    monitors: "Competitor launches, campaigns, pricing",
    tileContext:
      "competitor moves (new product launches, campaigns, pricing changes) from FMCG/personal care competitors in India",
    severityCriteria:
      "Score based on: how closely the competitor's move overlaps this brand's category/sub-category; whether the competitor is explicitly listed in this brand's known_competitors field (a named, direct competitor is more severe than an adjacent player); and the brand's revenue_tier (a Tier 1 brand carries more severity weight than a Tier 3 brand).",
    buildQueries: (registry) => {
      const competitors = dedupe(
        registry.flatMap((b) => b.known_competitors.map(baseCompetitorName))
      );
      void competitors;
      // focus competitors: Dabur, Patanjali, HUL, ITC (launches + changes to existing products)
      return [
        "Dabur new product launch",
        "Dabur price hike OR relaunch",
        "Patanjali new product launch",
        "Patanjali price OR relaunch",
        "HUL Hindustan Unilever personal care launch",
        "ITC personal care new launch",
      ];
    },
  },
  market: {
    id: "market",
    name: "Market & Input Costs",
    color: "#B8791E",
    monogram: "MI",
    monitors: "Commodity prices, tariffs",
    tileContext:
      "commodity/input cost movements and tariffs affecting FMCG/personal care manufacturing inputs in India",
    severityCriteria:
      "Score based on: the magnitude of the reported cost/price change (a large swing is more severe than a marginal one); and how many of the brand's key_inputs are affected by this event (multiple affected inputs raise severity).",
    buildQueries: (registry) => {
      const inputs = dedupe(
        registry.flatMap((b) => b.key_inputs.map(baseIngredientName))
      );
      const queries = inputs.map((i) => `${i} price India`);
      queries.push("crude oil price FMCG impact", "palm oil price India", "mineral oil price India");
      return dedupe(queries).slice(0, 6);
    },
  },
  currency: {
    id: "currency",
    name: "Currency & International",
    color: "#A6503A",
    monogram: "CI",
    monitors: "Forex rates, shipping, trade policy",
    tileContext:
      "currency, forex, shipping, and international trade policy developments affecting FMCG imports/exports in India",
    severityCriteria:
      "Score based on: whether the brand's import_exposure is true (no import exposure caps severity at Low regardless of the event); and the magnitude of the currency/rate/tariff/shipping-cost movement reported.",
    buildQueries: (registry) => {
      const importedInputs = dedupe(
        registry
          .filter((b) => b.import_exposure)
          .flatMap((b) => b.imported_inputs.map(baseIngredientName))
      );
      const queries = [
        "rupee dollar exchange rate today",
        "India import tariff FMCG",
        "shipping cost disruption India imports",
        "India trade policy FMCG imports",
      ];
      importedInputs.slice(0, 4).forEach((i) => queries.push(`${i} import price India`));
      return dedupe(queries).slice(0, 8);
    },
  },
};

export function getTileConfig(tileId: string): TileConfig | undefined {
  return TILE_CONFIGS[tileId as TileId];
}

export const TILE_IDS: TileId[] = ["regulatory", "competitor", "market", "currency"];
