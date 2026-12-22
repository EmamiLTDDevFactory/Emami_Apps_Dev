/** Property names are the CDS / OData names (ZC_ATLBTL_EXP_SUMMARY, ZC_ATLBTL_EXP_DETAIL). */
export interface Amounts {
  CYYTDAmount: number;
  PYYTDAmount: number;
  CYPeriodAmount: number;
  PYPeriodAmount: number;
  CYvsPYVariance: number;
  OBAnnualAmount: number;
  RBAnnualAmount: number;
  OBYTDAmount: number;
  RBYTDAmount: number;
  CYvsRBYTDDeviation: number;
  /** PY budget: the active upload of fiscal year n-1, same periods (server); 0 where there is none. */
  PYOBAnnualAmount?: number;
  PYRBAnnualAmount?: number;
  PYOBYTDAmount?: number;
  PYRBYTDAmount?: number;
}

export interface SummaryRow extends Amounts {
  CompanyCode: string;
  ReportingKey: string;
  GLAccount: string;
  Site: string; // HO | UN
  GLAccountName: string;
  ReportHeader: string;
  ReportHeaderSequence: number;
  FSVItem: string;
  ProductGroup: string;
  SerialNo: string;
  ItemCategory: string;
  T1: string;
  ProductRange: string;
  T2: string;
  ProductType: string;
  T3: string;
  Product: string;
  MISHeading: string;
  VisibleInMIS: string;
  Currency: string;
  // Added by the backend
  HeaderGroup: string;
  HeaderLabel: string;
  SpendClass: 'ATL' | 'BTL' | 'OTHER' | 'UNMAPPED';
  InMIS: boolean;
  Medium: string;
  Unmapped: boolean;
  /** Budget-only row from an uploaded OB / RB version (no G/L, zero actuals). */
  IsBudget?: boolean;
}

/** One SKU of ZNET_SALE_MASTER (CDS ZI_ATLBTL_NETSALEMASTER; table field names in the comments). */
export interface Sku {
  /** ZSKUGRCODECRS; its first 9 characters are the SKU group key the posting line carries. */
  SkuGroupCode?: string;
  /** MATNR */
  Material: string;
  /** SKU */
  SKUSize?: string;
  /** MEINS */
  BaseUnit?: string;
  /** PRODUCT */
  Product?: string;
  /** PRD_TYP */
  ProductType?: string;
  /** PRD_RNG */
  ProductRange?: string;
  /** ITEM_CAT */
  ItemCategory?: string;
  /** BEZEI */
  Season?: string;
}

/**
 * One posting line of a drill-down (ZC_ATLBTL_EXP_DETAIL: G/L x cost centre x segment of a report row).
 * CYYTDAmount / PYYTDAmount = total of the selected periods (equals the report figure); cy[i] / py[i] = the amount of
 * period periods[i] alone. Empty text fields are left out by the server.
 */
export interface DrillLine {
  CompanyCode: string;
  ReportingKey: string;
  GLAccount: string;
  GLAccountName?: string;
  Site?: string;
  HeaderGroup?: string;
  HeaderLabel?: string;
  CostCenter?: string;
  CostCenterName?: string;
  CostCenterType?: string;
  /** FAGLFLEXT-SEGMENT of the posting (AMDP Change F, 2026-12-03; was the profit centre). UN% = Units, else HO. */
  ProfitCenter?: string;
  /** Posting profit centre FAGLFLEXT-PRCTR - the mapping rules test it (UN* / EH* / EMUM* / DP*); ProfitCenter carries the segment. */
  CostCenterProfitCenter?: string;
  MappingRule?: string;
  LookupField?: string;
  DerivedCostCenterNo?: string;
  ProductHierarchy?: string;
  SalesBrand?: string;
  /** Key of the line's SKU group in ZNET_SALE_MASTER (DrillResult.skuGroups). */
  SkuGroupKey?: string;
  ProductGroup?: string;
  ItemCategory?: string;
  ProductRange?: string;
  ProductType?: string;
  MISHeading?: string;
  Product?: string;
  CYYTDAmount: number;
  PYYTDAmount: number;
  CYPeriodAmount?: number;
  PYPeriodAmount?: number;
  cy: number[];
  py: number[];
  to_NetSaleMaster?: Sku[];
  ExcludedBy?: number;
}
export interface DrillResult {
  rows: DrillLine[];
  excluded: DrillLine[];
  periods: number[];
  /** How SAP was read, e.g. "YTD P06 - YTD P03 + P08". */
  reads: { text: string; terms: { period: number; field: 'ytd' | 'period'; sign: number }[] };
  /** ZNET_SALE_MASTER rows by SKU group key, for the lines' SkuGroupKey (one cached read of the master on the server). */
  skuGroups?: Record<string, Sku[]>;
  /** Set when the SKU master could not be read (the lines are still complete). */
  skuError?: string;
  meta: Meta;
}
/** What a drill-down asks for: report rows (keys of a row or a sub-total), optionally one G/L, sites, header groups. */
export interface DrillRequest { keys: string[]; gls?: string[]; sites?: string[]; groups?: string[] }

export interface ExclusionMeta { rules: number; cy: number; py: number; cyP?: number; lines: number; byRule: { id: number; dimension: string; reason: string; cy: number; py: number; lines: number }[] }

export interface Meta {
  source: 'sap' | 'mock';
  budget: 'sap' | 'mock' | 'upload';
  budgetVersions?: Record<string, { id: number; version: number; uploadedBy: string; uploadedAt: string; total: number }>;
  /** Where the PY budget (fiscal year n-1) comes from: an upload of that year, mock, or none (0). */
  pyBudget?: 'upload' | 'mock' | 'none';
  pyBudgetVersions?: Record<string, { id: number; version: number; uploadedBy: string; uploadedAt: string; total: number }>;
  /** Budget in force, like versioning: the year's RB once it has one, else its OB (the RB fields carry it). cy / py year. */
  budgetBasis?: { cy: 'RB' | 'OB'; py: 'RB' | 'OB' };
  system: string;
  fy: string;
  /** Latest selected period. */
  period: number;
  /** Selected periods (figures = these added up). */
  periods: number[];
  /** Selected company codes (empty = all). */
  companies: string[];
  /** Company codes with data in the latest selected period (summary only). */
  companiesInData?: string[];
  exclusionsOn: boolean;
  /** Rows SAP (or the mock) returned for the period, before exclusions. */
  sourceRows?: number;
  exclusions?: ExclusionMeta;
  /** The user sees only their brands (brand access). */
  scoped?: boolean;
  /** Company spend totals (every brand, after exclusions): share denominators, the same for every user. */
  company?: { lr: { cy: number; py: number }; brand: { cy: number; py: number }; mis: { cy: number; py: number }; brandMis: { cy: number; py: number } };
  /** G/L accounts taken out of this user's spend (brand access cockpit; provisional spend) and what they removed. */
  glExcluded?: { gls: string[]; cy: number; py: number; rows: number } | null;
  fetchedAt: string;
}

export interface GroupDef { id: string; label: string; cls: 'ATL' | 'BTL' | 'OTHER' | 'UNMAPPED'; mis: boolean; aliases?: string[] }
export interface Dimension { id: string; label: string; level: 'summary' | 'detail' }
export interface AppConfig {
  groups: GroupDef[];
  defaults: GroupDef[];
  totals: { id: string; label: string; of: string[]; includesUnmapped?: boolean }[];
  nonBrand: string[];
  classes: string[];
  buckets: string[];
  dimensions: Dimension[];
}

/**
 * Product-wise authorization of a user (server-enforced): products (ZNET_SALE_MASTER-PRODUCT), brand families (PRD_RNG),
 * categories (ITEM_CAT); types = brand grants saved before 2026-12-16 ("FAMILY › PRODUCT TYPE"), still honoured. null = all.
 */
export interface BrandScope { categories: string[]; ranges: string[]; products: string[]; types: string[]; note?: string; updatedBy?: string; updatedAt?: string }
export interface Me { email: string; role: 'Admin' | 'User'; admin: boolean; scope?: BrandScope | null; /** G/L accounts taken out of this user's spend (provisional spend). */ excludeGls?: string[] }
/** A value to pick; a product carries its category / brand family / product type (paths > 1: under more than one). */
export interface AccessOption { value: string; spend: number; nsv: number; category?: string; range?: string; type?: string; paths?: number; brand?: string; name?: string; header?: string }
export interface AccessInfo {
  users: { email: string; role: 'Admin' | 'User'; active: boolean; scope: BrandScope | null; /** With chosen products only. */ excludeGls: string[] }[];
  /** Saved scopes of people who no longer have the app in Manage Access. */
  orphans: string[];
  options: { categories: AccessOption[]; ranges: AccessOption[]; products: AccessOption[]; types: AccessOption[]; gls: AccessOption[] };
  /** E-mail domains for which adding a person also creates the Emami Apps login. */
  newLoginDomains?: string[];
}

/** One user of the product-access Excel upload, as sent to POST /access/bulk. */
export interface AccessBulkRow { row: number; email: string; access: string; products: string[]; categories: string[]; ranges: string[]; types: string[]; excludeGls: string[]; note: string; firstName?: string; lastName?: string }
export type AccessBulkStatus = 'new' | 'changed' | 'unchanged' | 'cleared' | 'added';
export interface AccessBulkResult {
  errors: { row: number; message: string }[];
  results: { row: number; email: string; status: AccessBulkStatus; note?: string }[];
  counts: Partial<Record<AccessBulkStatus, number>>;
  saved: boolean;
}

export interface Rule {
  id: number; dimension: string; values: string[]; pattern: string;
  fromFy: number; fromPeriod: number; toFy: number | null; toPeriod: number | null;
  reason: string; active: boolean; createdBy: string; createdAt: string; updatedBy: string | null; updatedAt: string | null;
}
export interface Impact { cy: number; py: number; lines: number; matched?: number }
export interface RuleWithImpact extends Rule { inForce: boolean; impact: Impact }
export interface Candidate { value: string; name: string; info: string; cy: number; py: number; lines: number; ruleIds: number[] }

export interface BudgetVersion { id: number; fy: number; kind: 'OB' | 'RB'; version: number; status: 'active' | 'superseded'; note: string | null; fileName: string | null; unit: string; phasing: string; lineCount: number; total: number; uploadedBy: string; uploadedAt: string; byHeader?: Record<string, number> }
export interface BudgetStatus { source: 'upload' | 'mock' | 'sap'; active: Partial<Record<'OB' | 'RB', BudgetVersion>>; versions: BudgetVersion[] }
export interface TemplateLine { key: string; company: string; header: string; headerLabel: string; site: string; category: string; range: string; brand: string; line: string; cy: number; py: number; annual: number | null; months: number[] | null }
export interface UploadRow { row: number; fy?: number | string | null; key: string; header: string; site?: string; company?: string; annual?: number | string | null; months?: (number | string | null)[]; labels?: { category?: string; range?: string; brand?: string; line?: string } }
/** Simple budget template (sheets per head, brand names, Rs crore): one row of a head sheet. */
export interface SimpleBudgetRow { row: number; sheet: string; name: string; months: (number | string | null)[] }
/** Brand-name list IT keeps: brand name as the users write it -> reporting key (SAP report row); ignore = a total row. */
export interface BudgetBrand { name: string; key: string; ignore: boolean; note?: string; /** new product, not in SAP yet: the server makes key NEW-... */ newProduct?: boolean; /** users' sheets the brand is on; empty = every sheet */ sheets?: string[] }
export interface BudgetBrandsInfo { entries: BudgetBrand[]; updatedBy: string | null; updatedAt: string | null; sheets: { sheet: string; header: string }[]; reportRows: { key: string; product: string; range: string; category: string }[] }
export interface BudgetBrandsSave {
  errors: { row: number; message: string }[]; errorCount: number; saved: boolean; count?: number; linked?: number; ignored?: number; newProducts?: number;
  /** links that change (old key -> new key) and the active budget versions with lines under the old key */
  relinked?: { name: string; from: string; to: string }[]; moves?: { fy: number; kind: 'OB' | 'RB'; version: number; lines: number; amount: number }[];
  created?: { fy: number; kind: 'OB' | 'RB'; version: number }[];
}
export interface SimpleTemplate { fy: number; kind: 'OB' | 'RB'; version: number | null; brandCount: number; unplaced: number; sheets: { sheet: string; header: string; rows: { name: string; key: string; months: number[] }[] }[] }
export interface UploadResult {
  /** Simple template: brand names with amounts that are not linked to an SAP report row yet (not loaded), in Rs crore. */
  unlinked?: { sheet: string; name: string; total: number; known: boolean }[];
  errors: { row: number; message: string }[]; errorCount: number; warnings: { row: number; message: string }[]; lineCount: number; skipped: number;
  totals: { total: number; byHeader: Record<string, number> }; phasing: string; previous: { version: number; total: number; byHeader: Record<string, number> } | null; saved: BudgetVersion | null;
  /** One entry per fiscal year in the file (column "Fiscal year"; blank = the selected year); save = false: no amounts, not saved. */
  years?: { fy: number; lineCount: number; skipped: number; totals: { total: number; byHeader: Record<string, number> }; phasing: string; previous: { version: number; total: number; byHeader: Record<string, number> } | null; save: boolean }[];
  savedAll?: BudgetVersion[];
}
export interface BudgetLine { companyCode: string; reportingKey: string; headerGroup: string; site: string; annual: number; months: number[]; labels: Record<string, string> }

export interface Mapping { groups: Record<string, { cls: string; mis: boolean }>; aliases: Record<string, string>; glMedia: Record<string, string> }
export interface MappingInfo {
  mapping: Mapping; config: AppConfig;
  headersSeen: { header: string; groupId: string; cls: string; cy: number }[];
  gls: { gl: string; name: string; groupId: string; header: string; bucket: string; defaultBucket: string; overridden: boolean; cy: number }[];
}
export interface AuditEntry { id: number; at: string; actor: string; action: string; detail: Record<string, unknown> }

export interface TrendMonth { period: number; cy: number; py: number; byGroup: Record<string, { cy: number; py: number }> }

export interface Bucket { key: string; cy: number; py: number; rows: number; name?: string; site?: string; type?: string; lookup?: string }
export interface Breakdown {
  bySite: Bucket[];
  byProfitCenter: Bucket[];
  byCostCenterType: Bucket[];
  byRule: Bucket[];
  byProductGroup: Bucket[];
  topCostCenters: Bucket[];
  unmapped: { cy: number; rows: number; byGroup: Bucket[] };
  reconciliation: { detailCy: number; summaryCy: number; difference: number; glTotal: number; excludedCy: number; glCheck: number; costCenters: number; lines: number };
  excludedByRule: Bucket[];
  meta: Meta;
}

// ---------------------------------------------------------------- net sales value (CDS ZC_ATLBTL_NSV / ZC_ATLBTL_NSV_DETAIL)

/** NSV of one reporting key for the selection (all sales organisations and channels in the slice added up). */
export interface NsvKey {
  /** Reporting key (T3) - the same key as the spend rows; UNALLOCATED = "Unallocated sales" (PRODHA not mapped). */
  key: string;
  SerialNo: string; ItemCategory: string; T1: string; ProductRange: string; T2: string; ProductType: string; T3: string; Product: string; MISHeading: string;
  cy: number;
  py: number;
}
/** A distribution channel or sales organisation; name from SAP (TVTWT / TVKOT, logon language). */
export interface NsvCode { code: string; name: string; cy: number; py: number }
export interface NsvMeta { source: 'sap' | 'mock'; system: string; fy: string; periods: number[]; period: number; companies: string[]; fetchedAt: string; view: string; rows?: number;
  /** The PRODHA detail service is not available in SAP: drill-down lines are the summary lines (no PRODHA, no reason). */
  detailFallback?: boolean }
export interface NsvSummary {
  keys: NsvKey[];
  channels: NsvCode[];
  salesOrgs: NsvCode[];
  /** Month totals 1..12 of CY and PY (the slice applied; not limited to the selected periods). */
  months: { period: number; cy: number; py: number }[];
  total: { cy: number; py: number };
  unallocated: { cy: number; py: number };
  /** NSV of company codes outside the company filter (all NSV is company 1000 in SAP: TVKO). */
  otherCompanies: { cy: number; py: number; companies: string[] };
  /** Company NSV (every brand, whatever the user's brand access): share denominators. brand = without Unallocated sales. */
  company?: { cy: number; py: number; brandCy: number; brandPy: number };
  filters: { channels: string[]; salesOrgs: string[] };
  meta: NsvMeta;
}
export type MapStatus = 'MAPPED' | 'NO_PRODHA' | 'NOT_IN_PH' | 'NO_SKUGRP';
/** One sales line of an NSV drill-down: company x sales org x channel x PRODHA (ZFI_NSV added up). */
export interface NsvLine {
  CompanyCode?: string;
  SalesOrganization?: string; SalesOrganizationName?: string;
  DistributionChannel?: string; DistributionChannelName?: string;
  ProductHierarchy?: string; SalesBrand?: string; SkuGroupKey?: string;
  ReportingKey: string; MapStatus?: MapStatus; MapStatusText?: string;
  ItemCategory?: string; ProductRange?: string; ProductType?: string; Product?: string; MISHeading?: string;
  /** Selection totals. */
  CY: number; PY: number;
  /** Each selected period alone (periods[i]). */
  cy: number[]; py: number[];
}
export interface NsvDrillResult { rows: NsvLine[]; periods: number[]; keys: string[]; filters: { channels: string[]; salesOrgs: string[]; mapStatus: string[] }; meta: NsvMeta }
export interface NsvSlice { channels?: string[]; salesOrgs?: string[] }
export interface NsvDrillRequest extends NsvSlice { keys: string[]; mapStatus?: MapStatus[] }

export interface Filters {
  fy: string;
  /** Selected fiscal periods 1..12, sorted (P01..Pn = YTD). Never empty. */
  periods: number[];
  /** Company codes; empty = all companies. */
  companies: string[];
  site: string[]; // HO / UN
  groups: string[]; // HeaderGroup ids
  categories: string[]; // ItemCategory
  brands: string[]; // ProductRange (PRD_RNG, brand family)
  products: string[]; // Product (ZNET_SALE_MASTER-PRODUCT)
  gls: string[]; // GLAccount (as SAP sends it, 10 digits)
  /** Sales organisations (VKORG); empty = all. Net sales only: spend carries no sales organisation. */
  salesOrgs: string[];
  /** false = show the report without the exclusion rules (for checking). */
  excl: boolean;
}
