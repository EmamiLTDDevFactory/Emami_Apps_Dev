'use client';
/**
 * Delivery charges of one material by plant (BudFrtPlntSet), over the history window: the figure the ZCOMPONENT / ZCOMPONENT_N freight of that plant takes
 * (the sum of the latest rate of each condition type), next to the material's overall delivery charge that plant HO00 and plants without a charge of their own get.
 * Shown before the rates are saved, to compare. Plants left out of the average base price / delivery charge calculations get no rate and are marked.
 */
import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Button, Spinner, cx } from '../ui';
import { ErrorBox, NO_RECORDS, errorText, td, th } from './shared';
import { fetchFrtPlants } from '@/lib/budgetMgmt/api';
import type { FrtPlantRow } from '@/lib/budgetMgmt/types';
import { overallFrt, showDate, stripZeros, toSapDate } from '@/lib/budgetMgmt/rules';
import { fmtNum } from '@/lib/format';

export default function FrtPlants({ matnr, land1, histFrom, histTo, overall, title, onClose }: { matnr: string; land1: string; histFrom: string; histTo: string; overall: number | null; title: string; onClose: () => void }) {
  const [rows, setRows] = useState<FrtPlantRow[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setRows(null); setError('');
    fetchFrtPlants(matnr, land1, toSapDate(histFrom), toSapDate(histTo)).then((r) => live && setRows(r), (x) => live && setError(errorText(x)));
    return () => { live = false; };
  }, [matnr, land1, histFrom, histTo]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  const sorted = useMemo(() => [...(rows ?? [])].sort((a, b) => a.Werks.localeCompare(b.Werks)), [rows]);
  const used = sorted.filter((r) => !r.Excluded && r.Total > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-modal="true" aria-label="Delivery charges by plant">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-line bg-panel shadow-pop">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div><p className="text-sm font-semibold">Delivery charges by plant — {stripZeros(matnr)}</p><p className="text-xs text-muted">{title} · {land1 === '*' ? 'all countries' : `country ${land1}`} · history {showDate(toSapDate(histFrom))} – {showDate(toSapDate(histTo))}</p></div>
          <Button size="sm" onClick={onClose}><X size={13} /> Close</Button>
        </div>
        <div className="overflow-auto p-4">
          {!rows && !error && <div className="flex items-center gap-2 py-10 text-sm text-muted"><Spinner /> Reading the delivery charges by plant…</div>}
          {error && <ErrorBox>{error}</ErrorBox>}
          {rows && sorted.length === 0 && <p className="py-8 text-center text-sm text-muted">{NO_RECORDS}</p>}
          {rows && sorted.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-panel px-3 py-2"><p className="text-2xs text-muted">Overall delivery charge (HO00)</p><p className="num text-lg font-semibold text-accent">{(() => { const o = overall ?? (used.length ? overallFrt(sorted).total : null); return o == null ? '—' : fmtNum(o, 3); })()}</p><p className="text-2xs text-muted">average of the plants' own charges; plants without one get this</p></div>
                <div className="rounded-xl border border-line bg-panel px-3 py-2"><p className="text-2xs text-muted">Plants with their own charge</p><p className="num text-lg">{used.length}</p></div>
                <div className="rounded-xl border border-line bg-panel px-3 py-2"><p className="text-2xs text-muted">Plants left out</p><p className="num text-lg">{sorted.filter((r) => r.Excluded).length}</p><p className="text-2xs text-muted">India: UN01, UN03–UN06, UN9A, KOSM, HEMA, DP*. BD: all but UB01. LK: all but UL01, EMOX</p></div>
              </div>
              <div className="max-h-[55vh] overflow-auto rounded-xl border border-line">
                <table className="w-full border-collapse">
                  <thead className="sticky top-0 bg-sunken"><tr><th className={th}>Plant</th><th className={cx(th, 'text-right')}>Delivery charge (total)</th><th className={th}>Curr</th><th className={th}>Condition types (rate each)</th><th className={th}>Saved to ZCOMPONENT as</th></tr></thead>
                  <tbody>
                    {sorted.map((r) => (
                      <tr key={r.Werks} className={cx('border-b border-line/60', r.Excluded && 'opacity-60')}>
                        <td className={cx(td, 'font-semibold')}>{r.Werks}</td>
                        <td className={cx(td, 'num text-right font-semibold')}>{fmtNum(r.Total, 3)}</td><td className={td}>{r.Curr}</td>
                        <td className={cx(td, 'text-2xs')}>{r.Conds || '—'}</td>
                        <td className={td}>{r.Excluded ? 'No rate: plant left out' : r.Total > 0 ? 'Plant own charge' : overall == null ? '—' : `Overall ${fmtNum(overall, 3)}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted">Each condition type's rate = the plant's total amount ÷ total quantity of its delivery lines in the window (group currency); the plant total is the sum of its condition types. The overall charge is the plain average of the plant totals of the plants that have a charge (plants left out not counted). Plants of the country with no delivery line are not listed: they take the overall charge.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
