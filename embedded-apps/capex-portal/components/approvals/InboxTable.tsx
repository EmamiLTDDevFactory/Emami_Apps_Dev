'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fmtDate, inLakhs, priorityTone, slaLabel, slaState, slaTone, type SlaState } from '@/lib/format';
import type { ApprovalInbox } from '@/lib/entities';
import { Button, Card, Chip, Empty, Input, Select, Spinner } from '@/components/ui';
import { NO_ROW_FILTERS, docIdOf, type Option, type RowFilters } from './logic';

export interface InboxTableProps {
  budget: boolean; title: string; idHeader: string; titleHeader: string; amountHeader: string; emptyText: string;
  rows: ApprovalInbox[]; loading: boolean;
  /** ids whose live record is no longer actionable by this person (log #114) */
  stale: Set<string>;
  selected: Set<string>;
  onSelect: (next: Set<string>, blocked: string[]) => void;
  myRole: string; warn: number; breach: number; busy: boolean;
  onBulk: () => void; onRefresh: () => void;
  /** This table's own complete, independent filter row - Search/SLA plus Plant/Currently
   * With/Capex Type (Priority removed) (log: "add filter what is required in each table aligned properly and remove
   * the above the shared one" - no bar shared across both tables any more). */
  filters: RowFilters; onFiltersChange: (f: RowFilters) => void;
  filterOptions: { werks: Option[]; currLevel: Option[]; capextype: Option[] };
}

const PAGE = 20; // Fiori growingThreshold

export default function InboxTable(p: InboxTableProps) {
  const router = useRouter();
  const [shown, setShown] = useState(PAGE);
  const visible = p.rows.slice(0, shown);
  const selectable = p.rows.map(docIdOf).filter((id) => !p.stale.has(id));

  const open = (r: ApprovalInbox) => router.push(`/approvals/detail/?type=${r.Doctype === 'BUD' ? 'BUD' : 'CPE'}&id=${encodeURIComponent(docIdOf(r))}`);

  // log #114: a stale row can never end up selected, whether by its own checkbox or by "select all"
  const toggle = (id: string) => {
    const next = new Set(p.selected);
    if (next.has(id)) { next.delete(id); p.onSelect(next, []); return; }
    if (p.stale.has(id)) { p.onSelect(next, [id]); return; }
    next.add(id); p.onSelect(next, []);
  };
  const toggleAll = (on: boolean) => {
    if (!on) { p.onSelect(new Set(), []); return; }
    p.onSelect(new Set(selectable), p.rows.map(docIdOf).filter((id) => p.stale.has(id)));
  };
  const allOn = selectable.length > 0 && selectable.every((id) => p.selected.has(id));

  const th = 'px-3 py-2 text-[11px] font-bold';
  const td = 'border-b border-sap-line px-3 py-2 align-middle';
  const patch = (next: Partial<RowFilters>) => p.onFiltersChange({ ...p.filters, ...next });
  const dirty = p.filters.query || p.filters.sla || p.filters.werks || p.filters.currLevel || p.filters.capextype;
  // Header row drawn here (not via Card's title/actions, whose right side can't stretch): fixed-width title,
  // then the filters, then Approve Selected / Refresh. The filters are one CSS grid of 5 (label, box) pairs:
  // labels take their natural width and every box gets an identical 1fr share of what is left, so all five
  // boxes are exactly the same size and together fill the bar. The title has the same fixed width in both
  // tables, so the CPE and Budget filters line up under each other. Labels sit LEFT of their box (one slim
  // row the height of the buttons); below ~560px of filter space the grid moves to its own line.
  // Priority filter removed from both tables on request - RowFilters.priority stays '' so it never filters.
  const lbl = 'whitespace-nowrap text-[11px] font-bold text-sap-muted';
  const gap = 'pl-2.5'; // extra space before every label except the first, so pairs read as groups
  const box = 'w-full min-w-0';
  const fid = (f: string) => `${p.budget ? 'bud' : 'cpe'}-f-${f}`;
  return (
    <Card className="mb-4">
      <header className="-mx-4 -mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-sap-line px-4 py-2.5">
        <h2 className="w-[135px] shrink-0 whitespace-nowrap text-[13px] font-extrabold text-sap-ink">{p.title} <span className="ml-1 text-[11px] font-semibold text-sap-muted">({p.rows.length})</span></h2>
        <div className="grid min-w-[560px] flex-1 items-center gap-x-1.5" style={{ gridTemplateColumns: 'repeat(5, auto minmax(0, 1fr))' }}>
          <label htmlFor={fid('q')} className={lbl}>Search</label>
          <Input id={fid('q')} type="search" className={box} placeholder="Doc / title" value={p.filters.query} onChange={(e) => patch({ query: e.target.value })} />
          <label htmlFor={fid('sla')} className={`${lbl} ${gap}`}>SLA</label>
          <Select id={fid('sla')} className={box} value={p.filters.sla} onChange={(e) => patch({ sla: e.target.value as SlaState | '' })}>
            <option value="">All</option><option value="breached">Breached</option><option value="atRisk">At Risk</option><option value="onTrack">On Track</option>
          </Select>
          <label htmlFor={fid('plant')} className={`${lbl} ${gap}`}>Plant</label>
          <Select id={fid('plant')} className={box} value={p.filters.werks} onChange={(e) => patch({ werks: e.target.value })}>
            <option value="">All</option>
            {p.filterOptions.werks.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
          <label htmlFor={fid('with')} className={`${lbl} ${gap}`}>Currently With</label>
          <Select id={fid('with')} className={box} value={p.filters.currLevel} onChange={(e) => patch({ currLevel: e.target.value })}>
            <option value="">All</option>
            {p.filterOptions.currLevel.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
          <label htmlFor={fid('type')} className={`${lbl} ${gap}`}>Capex Type</label>
          <Select id={fid('type')} className={box} value={p.filters.capextype} onChange={(e) => patch({ capextype: e.target.value })}>
            <option value="">All</option>
            {p.filterOptions.capextype.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>
        <span className="flex shrink-0 items-center gap-2">
          {dirty && <Button onClick={() => p.onFiltersChange(NO_ROW_FILTERS)}>Clear</Button>}
          <Button variant="primary" disabled={p.busy} onClick={p.onBulk}>Approve Selected{p.selected.size ? ` (${p.selected.size})` : ''}</Button>
          <Button aria-label="Refresh" disabled={p.busy} onClick={p.onRefresh}>Refresh</Button>
        </span>
      </header>
      {p.loading && !p.rows.length ? <div className="pt-4"><Spinner /></div> : (
        <div className="scroll-glass -mx-4 -mb-4 overflow-x-auto">
          <table className="glass-table w-full min-w-[720px] border-separate border-spacing-0 text-[12px]">
            <thead>
              <tr>
                <th className={`${th} w-8`}><input type="checkbox" aria-label="Select all" checked={allOn} onChange={(e) => toggleAll(e.target.checked)} /></th>
                <th className={`${th} text-left`}>{p.idHeader}</th>
                <th className={`${th} text-left`}>{p.titleHeader}</th>
                <th className={`${th} hidden text-left md:table-cell`}>Plant</th>
                <th className={`${th} text-right`}>{p.amountHeader}</th>
                <th className={`${th} hidden text-left lg:table-cell`}>Submitted By</th>
                <th className={`${th} hidden text-left md:table-cell`}>Currently With</th>
                <th className={`${th} text-right`}>SLA</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {p.rows.length === 0 && <tr><td colSpan={9}><Empty>{p.emptyText}</Empty></td></tr>}
              {visible.map((r) => {
                const id = docIdOf(r);
                const st = slaState(r.DaysPending, p.warn, p.breach);
                return (
                  <tr key={`${r.Doctype}-${id}`} className="cursor-pointer" onClick={() => open(r)}>
                    <td className={td} onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${id}`} checked={p.selected.has(id)} onChange={() => toggle(id)} /></td>
                    <td className={td}>
                      <div className="font-bold text-sap-ink">{id}</div>
                      <div className="text-[11px] text-sap-muted">{fmtDate(r.SubmittedOn)}</div>
                      {p.stale.has(id) && <Chip tone="error">Already Actioned</Chip>}
                    </td>
                    <td className={td}>
                      <div>{r.Title}</div>
                      <Chip tone={priorityTone(r.Priority)}>{r.Priority ? `${r.Priority} priority` : 'No priority'}</Chip>
                    </td>
                    <td className={`${td} hidden md:table-cell`}>{r.PlantName}</td>
                    <td className={`${td} text-right font-bold`}>{inLakhs(r.Amount)}</td>
                    <td className={`${td} hidden lg:table-cell`}>{r.SubmittedByName || r.SubmittedBy}</td>
                    <td className={`${td} hidden md:table-cell`}><Chip tone={r.CurrLevel && r.CurrLevel === p.myRole ? 'success' : 'neutral'}>{r.CurrLevel || '-'}</Chip></td>
                    <td className={`${td} text-right`}><Chip tone={slaTone(st)}>{slaLabel(r.DaysPending, p.warn, p.breach)}</Chip></td>
                    <td className={`${td} whitespace-nowrap text-right`} onClick={(e) => e.stopPropagation()}>
                      <Button variant="primary" onClick={() => open(r)}>Review</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {p.rows.length > shown && <div className="p-3 text-center"><Button onClick={() => setShown((n) => n + PAGE)}>Show more ({p.rows.length - shown} left)</Button></div>}
        </div>
      )}
    </Card>
  );
}
