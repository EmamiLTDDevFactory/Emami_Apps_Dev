'use client';
/**
 * ALV-style column sort: click a heading = ascending, again = descending, a third time = back to the original order.
 * Every sortable heading shows a faint up/down mark so users can see they can sort; the active one shows its direction.
 */
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cx } from '@/components/ui';

export type Sort = { key: string; dir: 1 | -1 } | null;
export const nextSort = (s: Sort, key: string): Sort => (s?.key === key ? (s.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 });

const coll = new Intl.Collator('en-IN', { numeric: true, sensitivity: 'base' });
/** Numbers as numbers, text naturally (A2 before A10), blanks always last. */
export function compareValues(a: unknown, b: unknown): number {
  const ea = a === null || a === undefined || a === '', eb = b === null || b === undefined || b === '';
  if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return coll.compare(String(a), String(b));
}
export function sortRows<T>(rows: T[], sort: Sort, get: (r: T, key: string) => unknown): T[] {
  if (!sort) return rows;
  return [...rows].sort((x, y) => {
    const a = get(x, sort.key), b = get(y, sort.key);
    const blank = (v: unknown) => v === null || v === undefined || v === '';
    if (blank(a) || blank(b)) return compareValues(a, b); // blanks last in both directions
    return compareValues(a, b) * sort.dir;
  });
}

export function SortTh({ label, k, sort, onSort, right, className }: { label: string; k: string; sort: Sort; onSort: (s: Sort) => void; right?: boolean; className?: string }) {
  const on = sort?.key === k;
  return (
    <th aria-sort={on ? (sort!.dir === 1 ? 'ascending' : 'descending') : 'none'} className={cx('whitespace-nowrap px-3 py-2 font-bold', right && 'text-right', className)}>
      <button type="button" title={on ? (sort!.dir === 1 ? 'Sorted ascending - click for descending' : 'Sorted descending - click to clear') : 'Click to sort ascending'}
        onClick={() => onSort(nextSort(sort, k))} className={cx('group inline-flex items-center gap-1 uppercase hover:text-accent', on && 'text-accent', right && 'flex-row-reverse')}>
        {label}
        {on ? (sort!.dir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />) : <ArrowUpDown size={11} className="opacity-30 group-hover:opacity-80" />}
      </button>
    </th>
  );
}
