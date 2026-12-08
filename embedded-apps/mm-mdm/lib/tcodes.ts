export interface Domain {
  id: string;
  tcode: string;
  label: string;
  short: string;
  description: string;
  enabled: boolean;
}

/** The master data objects governed by the portal. Material and Bill of Materials are live for now. */
export const DOMAINS: Domain[] = [
  { id: 'material', tcode: 'ZMDM_M', label: 'Material Master', short: 'MM', description: 'Create (MC), change (MX) and extension (ME) of material master with SAP approval workflow', enabled: true },
  { id: 'bom', tcode: 'ZMDM_BOM', label: 'Bill of Materials', short: 'BOM', description: 'Search, create, change and extend bills of material', enabled: true },
  { id: 'customer', tcode: 'ZMDM_C', label: 'Customer Master', short: 'CU', description: 'Sold-to, ship-to and payer accounts', enabled: false },
  { id: 'vendor', tcode: 'ZMDM_V', label: 'Vendor Master', short: 'VE', description: 'Supplier general, company code and purchasing data', enabled: false },
  { id: 'glaccount', tcode: 'ZMDM_G', label: 'GL Account Master', short: 'GL', description: 'Chart of accounts and company code segments', enabled: false },
  { id: 'costcenter', tcode: 'ZMDM_K', label: 'Cost Center Master', short: 'CC', description: 'Cost centers and hierarchy assignment', enabled: false },
  { id: 'profitcenter', tcode: 'ZMDM_P', label: 'Profit Center Master', short: 'PC', description: 'Profit centers and segment assignment', enabled: false },
  { id: 'bank', tcode: 'ZMDM_B', label: 'Bank Master', short: 'BK', description: 'Bank keys and house bank details', enabled: false },
];

/** Accepts SAP-style input: "zmdm_m", "/nZMDM_M", "/oZMDM_C", "/n" (home) */
/** Set-up transaction done before material creation */
export const SETUP_TCODE = 'ZMDM_PH';
export const SETUP_PATH = '/master/hierarchy';
/** CRS product grouping has its own side-pane entry */
export const CRS_TCODE = 'ZCRS_PG';
export const CRS_PATH = '/master/crs';
/** Change (MX) and extension (ME) start from the posted materials list */
export const CHANGE_TCODE = 'ZMDM_MX';
export const EXTEND_TCODE = 'ZMDM_ME';
export const POSTED_PATH = '/master/material/data';

export function resolveTcode(raw: string): { code: string; home?: boolean; domain?: Domain; path?: string } {
  let code = raw.trim().toUpperCase();
  if (code.startsWith('/N') || code.startsWith('/O')) code = code.slice(2);
  if (code === '' || code === 'HOME' || code === 'SESSION_MANAGER' || code === 'SMEN') return { code, home: true };
  if (code === SETUP_TCODE) return { code, path: SETUP_PATH };
  if (code === CRS_TCODE || code === 'ZCRS_PRODUCT_GROUP') return { code, path: CRS_PATH };
  if (code === CHANGE_TCODE || code === EXTEND_TCODE) return { code, path: POSTED_PATH };
  return { code, domain: DOMAINS.find((d) => d.tcode === code) };
}
