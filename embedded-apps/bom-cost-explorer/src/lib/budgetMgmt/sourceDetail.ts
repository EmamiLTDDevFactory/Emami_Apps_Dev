/**
 * Budget > Raw Material > a material's price row (CONT / INFO / BASE): the full calculation behind it, like Production Plan > breakup > component.
 *
 *   price in SAP          Rate (Currency) per PriceUnit CondUnit                                  BudRateSrcDtlSet
 *   per condition unit    Rate / PriceUnit
 *   factor to INR / unit  RatePc / (Rate / PriceUnit)   (FX to INR x condition unit -> base unit, as SAP applied it)
 *   INR per base unit     RatePc
 *   + freight             each freight condition type of the material in the country (FrtCond1-4), summed
 *   = landed              LandedRate (else RatePc + freight)
 *
 * and, for every price record SAP holds for the material in the chosen plants (RateRowSet, Mode R), the same steps with SAP's own per-unit / FX figures.
 * Pure functions: nothing here changes a rate.
 */
import Decimal from 'decimal.js';
import type { BasePrcRow, BudRateSrcDtlRow, FreightLine } from './types';
import type { RateRow } from '../sap/fields';
import { srcCode } from './rules';

const d = (v: unknown) => { try { const x = new Decimal(String(v ?? 0).replace(/,/g, '') || 0); return x.isFinite() ? x : new Decimal(0); } catch { return new Decimal(0); } };
const tx = (v: unknown) => String(v ?? '').trim();

export interface SrcCalc {
  row: BudRateSrcDtlRow;
  code: string;
  pricingUnit: Decimal;
  perCondUnit: Decimal;
  /** RatePc / per condition unit: FX to INR and the unit conversion together (null without a price) */
  factor: Decimal | null;
  rateInr: Decimal;
  freight: FreightLine[];
  freightTotal: Decimal;
  landed: Decimal;
  /** the freight lines add up to SAP's freight total */
  freightAgrees: boolean;
}

export function srcCalc(row: BudRateSrcDtlRow): SrcCalc {
  const pu = d(row.PriceUnit).gt(0) ? d(row.PriceUnit) : new Decimal(1);
  const perCondUnit = d(row.Rate).div(pu);
  const rateInr = d(row.RatePc);
  const sum = row.FrtLines.reduce((a, l) => a.plus(d(l.rate)), new Decimal(0));
  const freightTotal = d(row.FrtTotal);
  return {
    row, code: srcCode(row.RateSrc), pricingUnit: pu, perCondUnit,
    factor: perCondUnit.isZero() ? null : rateInr.div(perCondUnit), rateInr, freight: row.FrtLines, freightTotal,
    landed: d(row.LandedRate).gt(0) ? d(row.LandedRate) : rateInr.plus(freightTotal), freightAgrees: sum.minus(freightTotal).abs().lt('0.005'),
  };
}

/** Sources that already include the delivery cost (consumption, moving average price): no freight on top. */
export const includesFreight = (src: string) => ['CONSUMP', 'MBEW'].includes(srcCode(src));

export interface RecordCalc {
  key: string; source: string; plant: string; vendor: string; vendorName: string; doc: string; cond: string; validFrom: string | null; validTo: string | null;
  currency: string; rate: Decimal; pricingUnit: Decimal; condUnit: string; baseUom: string; perCondUnit: Decimal;
  /** condition unit -> base unit (null when SAP gives no rate) */
  convFactor: Decimal | null;
  perUnit: Decimal; fxInr: Decimal; perUnitInr: Decimal; freightInr: Decimal; freightIncluded: boolean; landedInr: Decimal;
}

/**
 * Every price record of RateRowSet with the steps from SAP's price to the landed rate per base unit. Freight = the material's freight total in the country
 * (the same figure the budget sources carry), not added to consumption / moving average price. Identical repeated rows are shown once; latest first per source.
 */
export function recordCalc(records: RateRow[], freightTotal: number | Decimal): RecordCalc[] {
  const seen = new Set<string>();
  const out: RecordCalc[] = [];
  const frt = d(freightTotal);
  for (const r of records) {
    const sig = [r.Recordsource, r.Plant, r.Vendor, r.Inforecord, r.Purchasedocument, r.Conditiontype, r.Validfrom, r.Validto, r.Rate, r.Pricingunit, r.Conditionunit, r.RateUnitInr].map(tx).join('|');
    if (seen.has(sig)) continue;
    seen.add(sig);
    const rate = d(r.Rate);
    const pu = d(r.Pricingunit).gt(0) ? d(r.Pricingunit) : new Decimal(1);
    const perCondUnit = rate.div(pu);
    const perUnit = d(r.RateUnit);
    const fxInr = d(r.FxInr).gt(0) ? d(r.FxInr) : new Decimal(1);
    const perUnitInr = d(r.RateUnitInr).gt(0) || perUnit.isZero() ? d(r.RateUnitInr) : perUnit.times(fxInr);
    const source = tx(r.Recordsource).toUpperCase();
    const incl = includesFreight(source);
    const freightInr = incl ? new Decimal(0) : frt;
    out.push({
      key: sig, source, plant: tx(r.Plant), vendor: tx(r.Vendor).replace(/^0+(?=\d)/, ''), vendorName: tx(r.Vendorname), doc: tx(r.Inforecord) || tx(r.Purchasedocument), cond: tx(r.Conditiontype),
      validFrom: (r.Validfrom as string | null) ?? null, validTo: (r.Validto as string | null) ?? null, currency: tx(r.Currency), rate, pricingUnit: pu, condUnit: tx(r.Conditionunit), baseUom: tx(r.Baseuom),
      perCondUnit, convFactor: perCondUnit.isZero() ? null : perUnit.div(perCondUnit), perUnit, fxInr, perUnitInr, freightInr, freightIncluded: incl && !frt.isZero(), landedInr: perUnitInr.plus(freightInr),
    });
  }
  return out.sort((a, b) => a.source.localeCompare(b.source) || String(b.validFrom ?? '').localeCompare(String(a.validFrom ?? '')) || a.landedInr.comparedTo(b.landedInr));
}

/** Plants of the material's purchase-order lines (BasePrcDetSet), biggest quantity first: the plants offered for the record and freight look-ups. */
export function plantsOf(lines: BasePrcRow[]): string[] {
  const q = new Map<string, Decimal>();
  for (const l of lines) { const p = tx(l.Plant); if (!p || l.Rowtype === 'S') continue; q.set(p, (q.get(p) ?? new Decimal(0)).plus(d(l.Qtybase))); }
  return [...q.entries()].sort((a, b) => b[1].comparedTo(a[1]) || a[0].localeCompare(b[0])).map(([p]) => p);
}

/** Days from a YYYY-MM-DD date to today (at least 1): the RateRowSet look-back that covers the history window up to now. */
export function lookbackDays(fromIso: string, now = new Date()): number {
  const t = Date.parse(fromIso);
  if (!Number.isFinite(t)) return 365;
  return Math.max(1, Math.floor((now.getTime() - t) / 86_400_000) + 1);
}
