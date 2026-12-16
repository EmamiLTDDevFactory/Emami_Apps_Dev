/**
 * Feature detection against the live service shape (docs/capexMeta.json is generated from docs/metadata.live.xml),
 * same pattern as components/cpe/features.ts. EDSK9B0F51 (CarryForward) is live on EDS only as of 2026-12-16 -
 * not yet transported to QAS/PRD - so the Carry Forward button must stay hidden on an environment that doesn't
 * have the function import yet, never show up and then fail.
 */
import { hasFunctionImport } from '../cpe/features';

export const canCarryForward = () => hasFunctionImport('CarryForward', ['BudgetId']);
