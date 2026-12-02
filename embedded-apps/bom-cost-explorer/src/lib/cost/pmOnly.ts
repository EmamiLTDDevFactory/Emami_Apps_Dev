/**
 * Costing > "BOM Costing (Only Packing Material)": the same multi-level costing as BOM costing, limited to packing material.
 * Keeps the packing components (material type VERP or PKGN) that are costed on their own (isLeafRow) and the structure rows above them
 * (WIP / semi-finished, so the tree keeps its levels); every other component goes. Totals are leaf roll-ups, so every total, the
 * cost breakup, the dashboard, the simulator and the exports then show packing material only.
 * A structure row that is not packing material but a subcontracted assembly (Sobsl 30, whose own charge normally counts) is kept as a
 * plain roll-up here: its own charge is not packing material.
 */
import type { CostLine } from '../sap/fields';
import { groupRows, isLeafRow } from './tree';

export const PM_TYPES = ['VERP', 'PKGN'] as const;
export const isPackingType = (mtart: string | null | undefined) => (PM_TYPES as readonly string[]).includes(String(mtart ?? '').trim().toUpperCase());

export function pmOnlyRows(input: CostLine[]): CostLine[] {
  const rows = groupRows(input);
  const keep = new Array<boolean>(rows.length).fill(false);
  let header = '';
  let stack: number[] = []; // index of the last row seen at each level of the current header (stack[level - 1])
  rows.forEach((r, i) => {
    const h = `${r.Land1}|${r.Hwerks}|${r.Headmat}`;
    if (h !== header) { header = h; stack = []; }
    const lvl = Math.max(1, r.Level || 1);
    stack.length = lvl - 1;
    if (isLeafRow(r) && isPackingType(r.Mtart)) {
      keep[i] = true;
      for (const a of stack) if (a !== undefined) keep[a] = true;
    }
    stack[lvl - 1] = i;
  });
  return rows.flatMap((r, i) => {
    if (!keep[i]) return [];
    // a kept non-packing subcontracted assembly: structure only (its own charge is not packing material)
    if (!isPackingType(r.Mtart) && isLeafRow(r)) return [{ ...r, Sobsl: '' }];
    return [r];
  });
}
