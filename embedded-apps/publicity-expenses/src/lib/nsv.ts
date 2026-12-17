/**
 * Net sales value next to the spend. Pure functions, no React.
 *
 * Spend and sales meet on the reporting key (T3): NSV is fetched on ZFI_NSV-PRODHA and reaches its key through
 * ZPROD_HIERARCHY -> SKU group key -> ZNET_SALE_MASTER, the same route the spend takes. Sales that cannot be mapped are in
 * one bucket, UNALLOCATED ("Unallocated sales"): counted in the total, never in a brand.
 *
 * Ratios follow the FMCG rules: ratio of sums (never an average of ratios), the same periods and filters on both sides,
 * and "n/m" (not meaningful) where NSV is below NSV_MIN or not positive - new launches and tiny brands would show 900 %.
 * A&P = the MIS heads (GR Total MIS: ATL + BTL groups); non-brand spend has no brand sales and counts only in the total.
 */
import { NON_BRAND_CATEGORY } from './model';
import type { Filters, NsvKey, NsvSummary, SummaryRow } from './types';

export const UNALLOCATED = 'UNALLOCATED';
/** Below this NSV (INR) a ratio is "n/m": Rs 1 lakh. */
export const NSV_MIN = 1e5;

/** A&P as % of NSV, or null (n/m). */
export const apPct = (spend: number, nsv: number): number | null => (nsv >= NSV_MIN ? (spend / nsv) * 100 : null);
/** "4.2%" or "n/m". */
export const ratioText = (v: number | null, digits = 1) => (v === null || !Number.isFinite(v) ? 'n/m' : `${v.toFixed(digits)}%`);
/** Change of a ratio in percentage points, or null. */
export const ppChange = (cy: number | null, py: number | null) => (cy === null || py === null ? null : cy - py);
export const ppText = (v: number | null) => (v === null ? '–' : `${v > 0 ? '+' : ''}${v.toFixed(1)} pp`);

type Texts = Pick<NsvKey, 'SerialNo' | 'ItemCategory' | 'T1' | 'ProductRange' | 'T2' | 'ProductType' | 'T3' | 'Product' | 'MISHeading'>;
export const nsvCategory = (k: Texts) => k.ItemCategory || NON_BRAND_CATEGORY;
export const nsvRange = (k: Texts) => k.ProductRange || 'Unassigned';
export const nsvType = (k: Texts) => k.ProductType || 'Unassigned';
/** Product (ZNET_SALE_MASTER-PRODUCT) of an NSV key; the same fall-back as the spend's productOf. */
export const nsvProduct = (k: Texts & { key?: string }) => (k.Product || '').trim() || k.MISHeading || k.key || 'Unassigned';

/**
 * NSV keys of the selection with the spend's own texts where the spend has the key (one name per report row on every
 * screen), narrowed by the category / brand family / product filters. Site, header group and G/L filters are spend-only (sales
 * have none of them) and leave NSV as it is.
 */
export function nsvKeys(nsv: NsvSummary, allSpend: SummaryRow[], f: Pick<Filters, 'categories' | 'brands'> & { products?: string[] }): NsvKey[] {
  const texts = new Map<string, SummaryRow>();
  for (const r of allSpend) if (r.SerialNo && !texts.has(r.ReportingKey)) texts.set(r.ReportingKey, r);
  const cats = new Set(f.categories); const brands = new Set(f.brands); const products = new Set(f.products ?? []);
  return nsv.keys.map((k) => {
    const s = texts.get(k.key);
    return s ? { ...k, SerialNo: s.SerialNo, ItemCategory: s.ItemCategory, T1: s.T1, ProductRange: s.ProductRange, T2: s.T2, ProductType: s.ProductType, T3: s.T3, Product: s.Product, MISHeading: s.MISHeading } : k;
  }).filter((k) => (!cats.size || cats.has(nsvCategory(k))) && (!brands.size || brands.has(nsvRange(k))) && (!products.size || products.has(nsvProduct(k))));
}

export interface Pair { cy: number; py: number }
export const pairSum = (xs: Pair[]): Pair => xs.reduce((a, x) => ({ cy: a.cy + x.cy, py: a.py + x.py }), { cy: 0, py: 0 });

/** NSV by reporting key (for the report rows and sub-totals). */
export const byKey = (keys: NsvKey[]) => new Map(keys.map((k) => [k.key, { cy: k.cy, py: k.py }]));
