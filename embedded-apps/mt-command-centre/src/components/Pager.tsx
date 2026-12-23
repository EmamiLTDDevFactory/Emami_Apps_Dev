'use client';
import { Button } from './ui';

/** Page buttons under a list: shown only when there is more than one page. */
export function Pager({ page, pages, total, size, onPage, what }: { page: number; pages: number; total: number; size: number; onPage: (p: number) => void; what: string }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 border-t border-line p-2 text-[13px]">
      <Button size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="text-muted">{((page - 1) * size + 1).toLocaleString('en-IN')}-{Math.min(total, page * size).toLocaleString('en-IN')} of {total.toLocaleString('en-IN')} {what}</span>
      <Button size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
    </div>
  );
}
