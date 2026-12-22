'use client';
import { useMemo } from 'react';
import { useSession } from '@/lib/session';
import { useList } from '@/lib/useData';
import type { ValueHelp } from '@/lib/entities';
import type { Option } from './logic';

const byOrder = (a: ValueHelp, b: ValueHelp) => Number(a.Sortorder) - Number(b.Sortorder) || a.Textval.localeCompare(b.Textval);

/**
 * Dropdown lists for the Budget screens. Capex Type / Category / Classification / Department come live from ValueHelpSet
 * (domains CAPEXTYPE, CATEGORY, CLSFTN, DEPARTMENT - the DPC reads zcapex_vh; CLSFTN not CLASSIFICATION, ZDOMAIN is CHAR10).
 * Plants come from the session's
 * UserPlantSet; a person with no plant rows (global) falls back to ValueHelpSet Domain PLANT, which SAP already cuts to
 * what they may see. Classification/Department (EDSK9B0EQW, 2026-11-27) are new - an empty domain (not configured in SAP
 * yet) just means an empty list, not an error; the screens treat that as "field not in use".
 */
export function useBudgetOptions() {
  const { plants: userPlants, loading: sessionLoading, canUseMould, isMouldType } = useSession();
  const needPlantVh = !sessionLoading && userPlants.length === 0;
  const types = useList<ValueHelp>('ValueHelpSet', { $filter: "Domain eq 'CAPEXTYPE'" });
  const cats = useList<ValueHelp>('ValueHelpSet', { $filter: "Domain eq 'CATEGORY'" });
  const plantVh = useList<ValueHelp>(needPlantVh ? 'ValueHelpSet' : null, { $filter: "Domain eq 'PLANT'" });
  const classifs = useList<ValueHelp>('ValueHelpSet', { $filter: "Domain eq 'CLSFTN'" });
  const depts = useList<ValueHelp>('ValueHelpSet', { $filter: "Domain eq 'DEPARTMENT'" });

  const plants = useMemo<Option[]>(() => userPlants.length
    ? userPlants.map((p) => ({ key: p.code, text: p.name }))
    : plantVh.rows.map((r) => ({ key: r.Keyval, text: r.Textval })), [userPlants, plantVh.rows]);
  // EDSK9B0F7G (2026-12-22 revised handoff §1.1/§0): the Mould type is a real CAPEXTYPE value help
  // row on SAP, not filtered there - hidden here for anyone without canUseMould (the server would
  // reject the create anyway, this is purely so the option isn't offered in the first place). Which
  // row IS Mould comes from ConfigSet MOULD_CAPEXTYPE (isMouldType), never a hardcoded 'MOULD'.
  const capexTypes = useMemo<Option[]>(() => types.rows.slice().sort(byOrder)
    .filter((r) => canUseMould || !isMouldType(r.Keyval))
    .map((r) => ({ key: r.Keyval, text: r.Textval })), [types.rows, canUseMould, isMouldType]);
  const categories = useMemo<Option[]>(() => cats.rows.slice().sort(byOrder).map((r) => ({ key: r.Keyval, text: r.Textval })), [cats.rows]);
  const classifications = useMemo<Option[]>(() => classifs.rows.slice().sort(byOrder).map((r) => ({ key: r.Keyval, text: r.Textval })), [classifs.rows]);
  const departments = useMemo<Option[]>(() => depts.rows.slice().sort(byOrder).map((r) => ({ key: r.Keyval, text: r.Textval })), [depts.rows]);
  const loading = sessionLoading || types.loading || cats.loading || plantVh.loading || classifs.loading || depts.loading;
  const error = types.error || cats.error || plantVh.error || classifs.error || depts.error;
  return { plants, capexTypes, categories, classifications, departments, loading, error };
}
