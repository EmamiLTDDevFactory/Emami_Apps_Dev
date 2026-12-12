import fs from "fs";
import path from "path";
import type { BrandRegistryEntry } from "./types";

// Living reference data — edit data/emami-brand-registry.sample.json directly
// as gaps are found (missing ingredient, missing competitor, etc).
// Path is configurable via env so a non-sample registry can be swapped in later.
const REGISTRY_PATH =
  process.env.BRAND_REGISTRY_PATH || "./data/emami-brand-registry.sample.json";

let cached: BrandRegistryEntry[] | null = null;

export function loadBrandRegistry(): BrandRegistryEntry[] {
  if (cached) return cached;
  const absolutePath = path.isAbsolute(REGISTRY_PATH)
    ? REGISTRY_PATH
    : path.join(process.cwd(), REGISTRY_PATH);
  const raw = fs.readFileSync(absolutePath, "utf-8");
  cached = JSON.parse(raw) as BrandRegistryEntry[];
  return cached;
}

export function findBrand(
  registry: BrandRegistryEntry[],
  brandId: string
): BrandRegistryEntry | undefined {
  return registry.find((b) => b.brand_id === brandId);
}
