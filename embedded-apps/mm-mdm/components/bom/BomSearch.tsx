'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BOM_COLUMNS, BomApiError, BomCriteria, BomRow, EMPTY_CRITERIA, SearchType, exportBomCsv, searchBoms } from '@/lib/bomApi';
import { ErrorState, LoadingState } from '../ui';
import { IconBom, IconInbox, IconPlus, IconSearch, IconUpload } from '../icons';
import BomField from './BomField';
import BomSteps from './BomSteps';

type State = 'idle' | 'loading' | 'ready' | 'error';

/** Step 1: find existing bills of material in SAP (ZMDM_BOM). Any criteria; AND = all must match, OR = any one matches */
export default function BomSearch() {
  const router = useRouter();
  const [c, setC] = useState<BomCriteria>(EMPTY_CRITERIA);
  const [type, setType] = useState<SearchType>('AND');
  const [rows, setRows] = useState<BomRow[]>([]);
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const set = (k: keyof BomCriteria) => (v: string) => { setC((x) => ({ ...x, [k]: v })); setFormError(''); };

  async function run() {
    if (!Object.values(c).some((v) => v.trim())) { setFormError('Enter at least one search criterion.'); return; }
    if (c.validFrom && c.validTo && c.validFrom > c.validTo) { setFormError('Valid from is after valid to.'); return; }
    setFormError('');
    setState('loading');
    try {
      setRows(await searchBoms({ ...c, material: c.material.trim(), component: c.component.trim() }, type));
      setState('ready');
    } catch (e) {
      setError(e instanceof BomApiError ? e.message : 'The search failed.');
      setState('error');
    }
  }

  return (
    <>
      <BomSteps current={1} />
      <section className="card nr-card">
        <div className="section-head">
          <span className="section-num" aria-hidden><IconSearch size={15} /></span>
          <div className="section-head-text">
            <h3>Find bills of material</h3>
            <p className="muted">Search existing BOMs in SAP. Fill any criteria; choose whether all of them or any one must match.</p>
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void run(); }}>
          <div className="grid-form bom-grid">
            <BomField id="b-usage" label="Usage" tech="STLAN" value={c.usage} onChange={set('usage')} help="STLAN" />
            <BomField id="b-group" label="BOM group" tech="STLBE" value={c.bomGroup} onChange={set('bomGroup')} />
            <BomField id="b-matnr" label="Material" tech="MATNR" value={c.material} onChange={set('material')} />
            <BomField id="b-text" label="BOM text" tech="STKTX" value={c.bomText} onChange={set('bomText')} upper={false} />
            <BomField id="b-maktx" label="Material description" tech="MAKTX" value={c.description} onChange={set('description')} upper={false} />
            <div className="field">
              <label htmlFor="b-from" className="field-label">Valid from / to<span className="tech">DATUV</span></label>
              <div className="bom-dates">
                <input id="b-from" type="date" value={c.validFrom} onChange={(e) => set('validFrom')(e.target.value)} aria-label="Valid from" />
                <input id="b-to" type="date" value={c.validTo} onChange={(e) => set('validTo')(e.target.value)} aria-label="Valid to" />
              </div>
            </div>
            <BomField id="b-plant" label="Plant" tech="WERKS" value={c.plant} onChange={set('plant')} help="WERKS" />
            <BomField id="b-comp" label="Component" tech="IDNRK" value={c.component} onChange={set('component')} />
          </div>
          {formError && <div className="alert alert-error" role="alert"><p>{formError}</p></div>}
          <div className="bom-searchbar">
            <div className="bom-type" role="radiogroup" aria-label="Search type">
              <span className="bom-type-label">Search type</span>
              {(['AND', 'OR'] as const).map((t) => (
                <label key={t} className={`bom-radio ${type === t ? 'on' : ''}`}>
                  <input type="radio" name="bom-search-type" value={t} checked={type === t} onChange={() => setType(t)} />
                  <b>{t}</b><small>{t === 'AND' ? 'all match' : 'any matches'}</small>
                </label>
              ))}
            </div>
            <button type="submit" className="btn btn-primary" disabled={state === 'loading'}><IconSearch size={15} /> {state === 'loading' ? 'Searching…' : 'Search'}</button>
          </div>
        </form>
      </section>

      <section className="card card-flush bom-results">
        <div className="card-bar">
          <h2 className="bom-results-title"><span className="section-num" aria-hidden><IconBom size={15} /></span>Bills of material
            {state === 'ready' && <span className="muted count"> {rows.length} found</span>}
          </h2>
          <div className="bom-results-actions">
            <button type="button" className="btn btn-ghost" onClick={() => exportBomCsv(rows)} disabled={!rows.length}><IconUpload size={15} /> Export</button>
            <button type="button" className="btn btn-primary" onClick={() => router.push('/master/bom/new')}><IconPlus size={15} /> Create new request</button>
          </div>
        </div>
        {state === 'idle' && (
          <div className="empty">
            <span className="empty-icon" aria-hidden><IconSearch size={22} /></span>
            <p><strong>No search run yet.</strong><br /><span className="muted">Enter criteria above and choose Search.</span></p>
          </div>
        )}
        {state === 'loading' && <LoadingState text="Searching SAP…" />}
        {state === 'error' && <ErrorState title="Could not search bills of material" message={error} onRetry={() => void run()} />}
        {state === 'ready' && !rows.length && (
          <div className="empty">
            <span className="empty-icon" aria-hidden><IconInbox size={22} /></span>
            <p>No bills of material match these criteria.</p>
          </div>
        )}
        {state === 'ready' && rows.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr>{BOM_COLUMNS.map((col) => <th key={col.key}>{col.label}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.material}-${r.plant}-${r.usage}-${r.alternative}-${i}`}>
                    {BOM_COLUMNS.map((col) => <td key={col.key}>{col.key === 'material' ? <span className="matno">{r.material.replace(/^0+/, '')}</span> : r[col.key]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
