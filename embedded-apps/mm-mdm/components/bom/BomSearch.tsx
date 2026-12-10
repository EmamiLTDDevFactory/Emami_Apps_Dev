'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BOM_COLUMNS, BomApiError, BomCriteria, BomRow, EMPTY_CRITERIA, exportBomCsv, searchBoms } from '@/lib/bomApi';
import { IconBom, IconChevronDown, IconPlus, IconRefresh, IconSearch, IconUpload } from '../icons';
import { getValueHelp, listPosted } from '@/lib/mmApi';
import BomField from './BomField';
import BomF4Field from './BomF4Field';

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
    try {
      setRows(await searchBoms({ ...c, material: c.material.trim(), bomNumber: c.bomNumber.trim() }, 'AND'));
      setState('ready');
    } catch (e) {
      setError(e instanceof BomApiError ? e.message : 'The search failed.');
      setState('error');
    }
  }

  const summary = [
    c.material.trim() && `Material ${c.material.trim()}`, c.plant.trim() && `Plant ${c.plant.trim()}`, c.usage.trim() && `Usage ${c.usage.trim()}`,
    (c.validFrom || c.validTo) && `Valid ${c.validFrom || '…'} – ${c.validTo || '…'}`, c.bomNumber.trim() && `BOM No. ${c.bomNumber.trim()}`,
  ].filter(Boolean) as string[];

  return (
    <>
      <section className={`card nr-card ${open ? '' : 'bom-find-collapsed'}`}>
        <div className="section-head">
          <span className="section-num" aria-hidden><IconSearch size={15} /></span>
          <div className="section-head-text">
            <h3>
              <button type="button" className="bom-find-toggle" aria-expanded={open} aria-controls="bom-find-form" onClick={() => setOpen((o) => !o)}>
                Find bills of material
                <span className={`bom-chevron ${open ? '' : 'is-closed'}`} aria-hidden><IconChevronDown size={16} /></span>
                <span className="sr-only">{open ? ' – collapse' : ' – expand to change the criteria'}</span>
              </button>
            </h3>
            {!open && (
              <p className="bom-summary">
                {summary.length ? summary.map((t) => <span key={t} className="pill">{t}</span>) : <span className="muted">No criteria entered</span>}
              </p>
            )}
          </div>
        </div>
        <form id="bom-find-form" hidden={!open} onSubmit={(e) => { e.preventDefault(); void run(); }}>
          <div className="grid-form bom-grid-3">
            <BomF4Field id="b-matnr" label="Material" tech="MATNR" value={c.material} onChange={set('material')}
              load={() => listPosted({ top: 500 }).then((r) => r.map((m) => ({ value: m.matnr.replace(/^0+/, ''), label: m.description })))} />
            <BomField id="b-plant" label="Plant" tech="WERKS" value={c.plant} onChange={set('plant')} help="WERKS" required
              error={tried && !c.plant.trim() ? 'Plant is required' : undefined} />
            <BomField id="b-usage" label="Usage" tech="STLAN" value={c.usage} onChange={set('usage')} help="STLAN" required
              error={tried && !c.usage.trim() ? 'Usage is required' : undefined} />
            <div className="field">
              <label htmlFor="b-from" className="field-label">Valid from<span className="tech">DATUV</span></label>
              <div className="bom-dates">
                <input id="b-from" type="date" value={c.validFrom} onChange={(e) => set('validFrom')(e.target.value)} aria-label="Valid from" />
                <label htmlFor="b-to" className="bom-to">To</label>
                <input id="b-to" type="date" value={c.validTo} onChange={(e) => set('validTo')(e.target.value)} aria-label="Valid to" />
              </div>
            </div>
            <BomF4Field id="b-stlnr" label="BOM No." tech="STLNR" value={c.bomNumber} onChange={set('bomNumber')}
              load={() => getValueHelp('STLNR', Object.fromEntries(Object.entries({ material: c.material, plant: c.plant, usage: c.usage }).filter(([, v]) => v.trim()))).then((r) => r.map((o) => ({ value: o.key, label: o.text })))} />
          </div>
          {formError && <div className="alert alert-error" role="alert"><p>{formError}</p></div>}
          <div className="bom-searchbar">
            <button type="submit" className="btn btn-primary" disabled={state === 'loading'}>{state === 'loading' ? 'Searching…' : 'Go'}</button>
          </div>
        </form>
      </section>

      {state !== 'idle' && (
        <section className="card card-flush bom-results">
          <div className="card-bar">
            <h2 className="bom-results-title"><span className="section-num" aria-hidden><IconBom size={15} /></span>Bills of material
              {state === 'ready' && <span className="muted count"> {rows.length} : Results found</span>}
            </h2>
            <div className="bom-results-actions">
              <button type="button" className="btn btn-ghost" onClick={() => exportBomCsv(picked.size ? rows.filter((_, i) => picked.has(i)) : rows)} disabled={!rows.length}><IconUpload size={15} /> Export</button>
              <button type="button" className="btn btn-primary" onClick={() => router.push('/master/bom/new')}><IconPlus size={15} /> Create new request</button>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="bom-check"><input type="checkbox" aria-label="Select all" disabled={!rows.length} checked={rows.length > 0 && picked.size === rows.length} onChange={(e) => setPicked(e.target.checked ? new Set(rows.map((_, i) => i)) : new Set())} /></th>
                  {BOM_COLUMNS.map((col) => <th key={col.key}>{col.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {state === 'loading' && <tr><td colSpan={BOM_COLUMNS.length + 1} className="bom-note muted" role="status">Searching SAP…</td></tr>}
                {state === 'error' && (
                  <tr>
                    <td colSpan={BOM_COLUMNS.length + 1} className="bom-note" role="alert">
                      <strong>Could not search bills of material</strong><br /><span className="muted">{error}</span><br />
                      <button type="button" className="btn btn-sm" onClick={() => void run()}><IconRefresh size={14} /> Try again</button>
                    </td>
                  </tr>
                )}
                {state === 'ready' && !rows.length && <tr><td colSpan={BOM_COLUMNS.length + 1} className="bom-note muted">No bills of material match these criteria.</td></tr>}
                {state === 'ready' && rows.map((r, i) => (
                  <tr key={`${r.material}-${r.plant}-${r.bomNumber}-${r.alternative}-${i}`} className={picked.has(i) ? 'bom-picked' : ''}>
                    <td className="bom-check">
                      <input type="checkbox" aria-label={`Select ${r.material}`} checked={picked.has(i)}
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
