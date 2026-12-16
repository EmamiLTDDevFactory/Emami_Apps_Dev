'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BOM_COLUMNS, BomApiError, BomCriteria, BomRow, EMPTY_CRITERIA, exportBomCsv, getBomF4, searchBoms } from '@/lib/bomApi';
import { IconBom, IconChevronDown, IconPlus, IconRefresh, IconSearch, IconUpload } from '../icons';
import { BOM_FIND_TOGGLE, BOM_SUMMARY, bomChevron, bomCollapsed } from '@/lib/bomStyles';
import BomF4Field from './BomF4Field';

/** The date boxes are as tall and as round as the F4 boxes beside them, so the whole row lines up */
const DATE_BOX = '!h-[34px] !px-[10px] !py-0 !text-[13px] !rounded-[var(--radius)]';
/** The typed boxes of the row (also the search box of the F4 pop-up that opens from it) */
const BOX_34 = '[&_.field>input]:!h-[34px] [&_.field>input]:!text-[13px] [&_.field>input]:!px-[10px] [&_.field>input]:!py-0';
const CHECK = '!w-[15px] !h-[15px] accent-[var(--accent)]';
const RESULT_BTN = '!h-[30px] !text-[12.5px] !px-[12px] !py-0';
/** Centred columns; the header row stays in view while the table scrolls */
const RESULT_TABLE =
  '[&_th]:!text-center [&_th]:!text-[11.5px] [&_th]:!sticky [&_th]:top-0 [&_th]:z-[2] [&_th]:!bg-white [&_th]:shadow-[0_1px_0_var(--line)] [&_td]:!text-center [&_td]:!text-[12.5px]';

type State = 'idle' | 'loading' | 'ready' | 'error';

/** Find existing bills of material in SAP (ZMDM_BOM): Plant and Usage are required, the other criteria narrow the list down (all must match) */
export default function BomSearch() {
  const router = useRouter();
  const [c, setC] = useState<BomCriteria>(EMPTY_CRITERIA);
  const [rows, setRows] = useState<BomRow[]>([]);
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [tried, setTried] = useState(false);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  // free text that narrows the rows already on screen (any column)
  const [filter, setFilter] = useState('');
  // the Find card can be folded away to give the table the room; the criteria stay as chips and can be edited again
  const [open, setOpen] = useState(true);
  const set = (k: keyof BomCriteria) => (v: string) => { setC((x) => ({ ...x, [k]: v })); setFormError(''); };

  async function run() {
    setTried(true);
    if (!c.plant.trim() || !c.usage.trim()) { setFormError('Fill Plant and Usage first.'); return; }
    if (c.validFrom && c.validTo && c.validFrom > c.validTo) { setFormError('Valid from is after valid to.'); return; }
    setFormError('');
    setState('loading');
    setPicked(new Set());
    setFilter('');
    try {
      setRows(await searchBoms({ ...c, material: c.material.trim(), bomNumber: c.bomNumber.trim() }, 'AND'));
      setState('ready');
    } catch (e) {
      setError(e instanceof BomApiError ? e.message : 'The search failed.');
      setState('error');
    }
  }

  const needle = filter.trim().toLowerCase();
  const visible = rows.map((r, i) => ({ r, i })).filter(({ r }) => !needle || BOM_COLUMNS.some((col) => String(r[col.key] ?? '').toLowerCase().includes(needle)));
  const allVisiblePicked = visible.length > 0 && visible.every(({ i }) => picked.has(i));

  const summary = [
    c.material.trim() && `Material ${c.material.trim()}`, c.plant.trim() && `Plant ${c.plant.trim()}`, c.usage.trim() && `Usage ${c.usage.trim()}`,
    (c.validFrom || c.validTo) && `Valid ${c.validFrom || '…'} – ${c.validTo || '…'}`, c.bomNumber.trim() && `BOM No. ${c.bomNumber.trim()}`,
  ].filter(Boolean) as string[];

  return (
    <>
      <section className={`card nr-card${bomCollapsed(open)}`}>
        <div className="section-head">
          <span className="section-num" aria-hidden><IconSearch size={15} /></span>
          <div className="section-head-text">
            <h3>
              <button type="button" className={BOM_FIND_TOGGLE} aria-expanded={open} aria-controls="bom-find-form" onClick={() => setOpen((o) => !o)}>
                Find bills of material
                <span className={bomChevron(open)} aria-hidden><IconChevronDown size={16} /></span>
                <span className="sr-only">{open ? ' – collapse' : ' – expand to change the criteria'}</span>
              </button>
            </h3>
            {!open && (
              <p className={BOM_SUMMARY}>
                {summary.length ? summary.map((t) => <span key={t} className="pill">{t}</span>) : <span className="muted">No criteria entered</span>}
              </p>
            )}
          </div>
        </div>
        <form id="bom-find-form" hidden={!open} onSubmit={(e) => { e.preventDefault(); void run(); }}>
          <div className={`flex flex-wrap items-end gap-x-[12px] gap-y-[8px] mb-[4px] ${BOX_34}`}>
            <BomF4Field className="!min-w-[118px] flex-[1_1_130px]" showAll hideDescSearch id="b-matnr" label="Material" value={c.material} onChange={set('material')}
              load={() => getBomF4('material', { plant: c.plant })} />
            <BomF4Field className="!min-w-[118px] flex-[1_1_130px]" showAll hideDescSearch id="b-plant" label="Plant" value={c.plant} onChange={set('plant')} required
              error={tried && !c.plant.trim() ? 'Plant is required' : undefined} load={() => getBomF4('plant')} />
            <BomF4Field className="!min-w-[118px] flex-[1_1_130px]" showAll hideDescSearch id="b-usage" label="Usage" value={c.usage} onChange={set('usage')} required
              error={tried && !c.usage.trim() ? 'Usage is required' : undefined} load={() => getBomF4('usage')} />
            <div className="field !min-w-[250px] flex-[2_1_280px]">
              <label htmlFor="b-from" className="field-label">Valid from</label>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[10px]">
                <input id="b-from" className={DATE_BOX} type="date" value={c.validFrom} onChange={(e) => set('validFrom')(e.target.value)} aria-label="Valid from" />
                <label htmlFor="b-to" className="text-[12.5px] font-semibold text-[color:var(--ink-2)] leading-[34px]">To</label>
                <input id="b-to" className={DATE_BOX} type="date" value={c.validTo} onChange={(e) => set('validTo')(e.target.value)} aria-label="Valid to" />
              </div>
            </div>
            <BomF4Field className="!min-w-[118px] flex-[1_1_130px]" showAll hideDescSearch id="b-stlnr" label="BOM No." value={c.bomNumber} onChange={set('bomNumber')}
              load={() => getBomF4('bomno', { plant: c.plant, usage: c.usage, material: c.material })} />
            <div className="flex-none [align-self:end]">
              <button type="submit" className="btn btn-primary !h-[34px] !text-[13px] !px-[16px] !py-0" disabled={state === 'loading'}>{state === 'loading' ? 'Searching…' : 'Go'}</button>
            </div>
          </div>
          {formError && <div className="alert alert-error" role="alert"><p>{formError}</p></div>}
        </form>
      </section>

      {state !== 'idle' && (
        <section className="card card-flush !mt-0">
          <div className="card-bar">
            <h2 className="flex items-center gap-[10px] !text-[14px]"><span className="section-num" aria-hidden><IconBom size={15} /></span>Bills of material
              {state === 'ready' && <span className="muted count"> {needle ? `${visible.length} of ${rows.length}` : rows.length} : Results found</span>}
            </h2>
            <div className="flex items-center gap-[8px]">
              <label className="relative inline-flex items-center [&_svg]:absolute [&_svg]:left-[10px] [&_svg]:text-[color:var(--faint)] [&_svg]:pointer-events-none">
                <IconSearch size={14} />
                <input className="!h-[30px] !w-[240px] !pl-[30px] !pr-[10px] !py-0 !border !border-solid !border-[color:var(--line)] !rounded-[var(--radius)] !bg-white !text-[12.5px] focus:!outline-none focus:!border-[color:var(--accent)] focus:!shadow-[var(--ring)] disabled:!bg-[var(--subtle)] disabled:!cursor-not-allowed" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search in the results" aria-label="Search in the results" disabled={!rows.length} />
              </label>
              <button type="button" className={`btn btn-ghost ${RESULT_BTN}`} onClick={() => exportBomCsv(picked.size ? rows.filter((_, i) => picked.has(i)) : visible.map(({ r }) => r))} disabled={!visible.length}><IconUpload size={15} /> Export</button>
              <button type="button" className={`btn btn-primary ${RESULT_BTN}`} onClick={() => router.push('/master/bom/new')}><IconPlus size={15} /> Create new request</button>
            </div>
          </div>
          <div className={`table-wrap !overflow-auto !min-h-[160px] ${open ? '!max-h-[calc(100vh-320px)]' : '!max-h-[calc(100vh-190px)]'}`}>
            <table className={`table ${RESULT_TABLE}`}>
              <thead>
                <tr>
                  <th className="w-[36px]"><input className={CHECK} type="checkbox" aria-label="Select all" disabled={!visible.length} checked={allVisiblePicked}
                    onChange={(e) => setPicked((p) => { const n = new Set(p); visible.forEach(({ i }) => (e.target.checked ? n.add(i) : n.delete(i))); return n; })} /></th>
                  {BOM_COLUMNS.map((col) => <th key={col.key}>{col.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {state === 'loading' && <tr><td colSpan={BOM_COLUMNS.length + 1} className="text-center muted" role="status">Searching SAP…</td></tr>}
                {state === 'error' && (
                  <tr>
                    <td colSpan={BOM_COLUMNS.length + 1} className="text-center" role="alert">
                      <strong>Could not search bills of material</strong><br /><span className="muted">{error}</span><br />
                      <button type="button" className="btn btn-sm" onClick={() => void run()}><IconRefresh size={14} /> Try again</button>
                    </td>
                  </tr>
                )}
                {state === 'ready' && !rows.length && <tr><td colSpan={BOM_COLUMNS.length + 1} className="text-center muted">No bills of material match these criteria.</td></tr>}
                {state === 'ready' && rows.length > 0 && !visible.length && <tr><td colSpan={BOM_COLUMNS.length + 1} className="text-center muted">No row matches “{filter.trim()}”.</td></tr>}
                {state === 'ready' && visible.map(({ r, i }) => (
                  <tr key={`${r.material}-${r.plant}-${r.bomNumber}-${r.alternative}-${i}`} className={picked.has(i) ? '!bg-[var(--accent-soft)]' : ''}>
                    <td className="w-[36px]">
                      <input className={CHECK} type="checkbox" aria-label={`Select ${r.material}`} checked={picked.has(i)}
                        onChange={(e) => setPicked((p) => { const n = new Set(p); if (e.target.checked) n.add(i); else n.delete(i); return n; })} />
                    </td>
                    {BOM_COLUMNS.map((col) => <td key={col.key}>{col.key === 'material' ? <span className="matno">{r.material.replace(/^0+/, '')}</span> : r[col.key]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
