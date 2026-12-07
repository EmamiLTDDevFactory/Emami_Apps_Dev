'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminSession } from '@/lib/admin/adminApi';
import { getValueHelp } from '@/lib/mmApi';
import { fetchMtPlant, saveMtPlant, type MtPlantRow } from '@/lib/phApi';
import { IconPlus, IconTrash } from '../icons';
import { ErrorState, LoadingState } from '../ui';

interface Opt { code: string; text: string }
const ALL = '*';
interface PlantDraft { plant: string; locs: string[] }

/**
 * Plant maintenance: per material type and plant, the depots (plants) a newly created material is extended to automatically, and per depot
 * the storage locations it gets. A depot with no storage location ticked is extended without storage location data.
 */
export default function PlantMapScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [types, setTypes] = useState<Opt[]>([]);
  const [plants, setPlants] = useState<Opt[]>([]);
  const [depots, setDepots] = useState<Opt[]>([]);
  const [locs, setLocs] = useState<Record<string, Opt[]>>({});
  const [rows, setRows] = useState<MtPlantRow[]>([]);
  const [mtype, setMtype] = useState('');
  const [splant, setSplant] = useState('');
  const [draft, setDraft] = useState<PlantDraft[]>([]);
  const [pick, setPick] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');

  useEffect(() => { getAdminSession().then((s) => setIsAdmin(!!s.isAdmin)).catch((e: Error) => { setIsAdmin(false); setError(e.message); }); }, []);

  const load = useCallback(async () => {
    setState('loading'); setError('');
    try {
      const [t, p, d, r] = await Promise.all([getValueHelp('MTART'), getValueHelp('WERKS'), getValueHelp('PLANTALL'), fetchMtPlant()]);
      setTypes(t.map((x) => ({ code: x.key, text: x.text })));
      setPlants(p.map((x) => ({ code: x.key, text: x.text })));
      setDepots(d.map((x) => ({ code: x.key, text: x.text })));
      setRows(r.rows); setState('ready');
    } catch (e) { setError((e as Error).message); setState('error'); }
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  /** the saved mapping of a material type, grouped by plant */
  const savedOf = useCallback((mt: string, sp: string): PlantDraft[] => {
    const m = new Map<string, string[]>();
    for (const r of rows) if (r.materialType === mt && r.sourcePlant === sp) { const l = m.get(r.plant) ?? []; if (r.storageLocation) l.push(r.storageLocation); m.set(r.plant, l); }
    return [...m.entries()].map(([plant, l]) => ({ plant, locs: l }));
  }, [rows]);

  const ensureLocs = useCallback(async (plant: string) => {
    if (locs[plant]) return;
    try {
      const l = await getValueHelp('LGORT', { WERKS: plant });
      setLocs((s) => ({ ...s, [plant]: l.map((x) => ({ code: x.key, text: x.text })) }));
    } catch { setLocs((s) => ({ ...s, [plant]: [] })); }
  }, [locs]);

  function load2(mt: string, sp: string) {
    setDone(''); setPick('');
    const d = mt && sp && sp !== ALL ? savedOf(mt, sp) : [];
    setDraft(d); d.forEach((x) => void ensureLocs(x.plant));
  }
  const chooseType = (mt: string) => { setMtype(mt); load2(mt, splant); };
  const choosePlant = (sp: string) => { setSplant(sp); load2(mtype, sp); };

  const plantText = (c: string) => depots.find((p) => p.code === c)?.text ?? plants.find((p) => p.code === c)?.text ?? '';
  const sig = (d: PlantDraft[]) => JSON.stringify(d.map((x) => [x.plant, [...x.locs].sort()]).sort());
  const overview = splant === ALL;
  const dirty = useMemo(() => !!mtype && !!splant && !overview && sig(draft) !== sig(savedOf(mtype, splant)), [draft, mtype, splant, savedOf]);
  const free = depots.filter((p) => p.code !== splant && !draft.some((d) => d.plant === p.code));

  function addPlant() {
    if (!pick) return;
    setDraft((d) => [...d, { plant: pick, locs: [] }]);
    void ensureLocs(pick); setPick('');
  }
  const setLocsOf = (plant: string, l: string[]) => setDraft((d) => d.map((x) => (x.plant === plant ? { ...x, locs: l } : x)));

  async function save() {
    setBusy(true); setDone(''); setError('');
    try {
      await saveMtPlant(mtype, splant, draft.map((d) => ({ plant: d.plant, storageLocations: d.locs })));
      const r = await fetchMtPlant();
      setRows(r.rows);
      setDone(draft.length ? `Material type ${mtype} in plant ${splant}: ${draft.length} depot${draft.length > 1 ? 's' : ''} saved. New materials created in ${splant} are extended to them automatically.` : `Material type ${mtype} in plant ${splant}: mapping removed. New materials are created only in the plant of the request.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  if (isAdmin === null) return <section className="card"><LoadingState text="Checking your access…" /></section>;
  if (!isAdmin) return <section className="card"><ErrorState title="Plant maintenance" message={error || 'Only an Emami Apps admin of Material master may maintain this.'} /></section>;

  const mapped = types.map((t) => ({ ...t, n: new Set(rows.filter((r) => r.materialType === t.code).map((r) => r.sourcePlant)).size }));
  const plantN = (sp: string) => new Set(rows.filter((r) => r.materialType === mtype && r.sourcePlant === sp).map((r) => r.plant)).size;

  return (
    <div className="wf-page">
      <section className="card wf-head">
        <div className="wf-form"><div className="wf-form-fields">
          <label className="wf-frow"><span className="field-label">Material type</span>
            <select value={mtype} onChange={(e) => chooseType(e.target.value)} aria-label="Material type">
              <option value="">Choose…</option>
              {mapped.map((t) => <option key={t.code} value={t.code}>{t.code} · {t.text}{t.n ? ` (${t.n} plant${t.n > 1 ? 's' : ''} mapped)` : ''}</option>)}
            </select></label>
          <label className="wf-frow"><span className="field-label">Plant</span>
            <select value={splant} onChange={(e) => choosePlant(e.target.value)} aria-label="Plant" disabled={!mtype}>
              <option value="">Choose…</option>
              <option value={ALL}>All plants (overview)</option>
              {plants.map((p) => { const n = plantN(p.code); return <option key={p.code} value={p.code}>{p.code} · {p.text}{n ? ` (${n} depot${n > 1 ? 's' : ''})` : ''}</option>; })}
            </select></label>
        </div></div>
        <p className="muted" style={{ margin: '8px 0 0' }}>
          Choose a material type and the plant a material is created in. SAP then extends every new material of that type and plant to the
          depots below, with the plant data of the plant in the request. Tick the storage locations each depot should get.
        </p>
      </section>
      {done && <p className="alert alert-info wf-ok" role="status">{done}</p>}
      {error && state === 'ready' && <p className="alert alert-error" role="alert">{error}</p>}
      <section className="card wf-pane">
        {state === 'loading' && <LoadingState text="Reading the mappings…" />}
        {state === 'error' && <ErrorState title="Could not load" message={error} onRetry={() => void load()} />}
        {state === 'ready' && (!mtype || !splant) && (
          <div className="empty"><p>{mtype ? 'Choose the plant to see and change its depots.' : 'Choose a material type and a plant to see and change the depots.'}</p>
            {mapped.some((t) => t.n) && <p className="muted">Already mapped: {[...new Set(rows.map((r) => `${r.materialType}/${r.sourcePlant}`))].join(', ')}</p>}
          </div>
        )}
        {state === 'ready' && mtype && overview && (() => {
          const mine = rows.filter((x) => x.materialType === mtype && x.sourcePlant);
          const srcs = [...new Set(mine.map((x) => x.sourcePlant))].sort();
          if (srcs.length === 0) return <div className="empty"><p>No plant has depots mapped for material type {mtype} yet. Choose a plant to add them.</p></div>;
          return (
            <div className="wf-list-scroll" style={{ maxHeight: 'calc(100vh - 300px)' }}>
              <table className="wf-grid wf-list-grid">
                <thead><tr><th>Plant (material created in)</th><th>Depot</th><th>Storage locations</th><th /></tr></thead>
                <tbody>
                  {srcs.map((sp) => {
                    const deps = [...new Set(mine.filter((x) => x.sourcePlant === sp).map((x) => x.plant))].sort();
                    return deps.map((dp, i) => (
                      <tr key={`${sp}|${dp}`}>
                        {i === 0 && <td rowSpan={deps.length}><span className="mono">{sp}</span> {plantText(sp)}<br /><span className="muted">{deps.length} depot{deps.length > 1 ? 's' : ''}</span></td>}
                        <td><span className="mono">{dp}</span> {plantText(dp)}</td>
                        <td>{mine.filter((x) => x.sourcePlant === sp && x.plant === dp && x.storageLocation).map((x) => x.storageLocation).join(', ') || <span className="muted">No storage location</span>}</td>
                        {i === 0 && <td rowSpan={deps.length} className="wf-c-end"><button type="button" className="btn btn-sm" onClick={() => choosePlant(sp)}>Edit</button></td>}
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}
        {state === 'ready' && mtype && splant && !overview && (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
              <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Depot to add" style={{ minWidth: 260 }}>
                <option value="">Add a depot…</option>
                {free.map((p) => <option key={p.code} value={p.code}>{p.code} · {p.text}</option>)}
              </select>
              <button type="button" className="btn btn-sm" disabled={!pick} onClick={addPlant}><IconPlus size={14} /> Add depot</button>
              <span style={{ flex: 1 }} />
              <button type="button" className="btn btn-sm btn-primary" disabled={!dirty || busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
            {draft.length === 0 && <div className="empty"><p>No depot is mapped to {mtype} in plant {splant}. Materials created there stay in that plant only.</p></div>}
            {draft.length > 0 && (
              <div className="wf-list-scroll" style={{ maxHeight: 'calc(100vh - 360px)' }}>
                <table className="wf-grid wf-list-grid">
                  <thead><tr><th>Depot</th><th>Storage locations</th><th /></tr></thead>
                  <tbody>
                    {draft.map((d) => {
                      const opts = locs[d.plant];
                      return (
                        <tr key={d.plant}>
                          <td><span className="mono">{d.plant}</span> {plantText(d.plant)}</td>
                          <td>
                            {!opts && <span className="muted">Reading storage locations…</span>}
                            {opts && opts.length === 0 && <span className="muted">This depot has no storage location in SAP.</span>}
                            {opts && opts.length > 0 && (
                              <span style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
                                {opts.map((o) => (
                                  <label key={o.code} className="check" style={{ whiteSpace: 'nowrap' }}>
                                    <input type="checkbox" checked={d.locs.includes(o.code)}
                                      onChange={(e) => setLocsOf(d.plant, e.target.checked ? [...d.locs, o.code] : d.locs.filter((x) => x !== o.code))} />
                                    {o.code} {o.text}
                                  </label>
                                ))}
                              </span>
                            )}
                          </td>
                          <td className="wf-c-end"><button type="button" className="btn btn-sm" aria-label={`Remove depot ${d.plant}`} onClick={() => setDraft((x) => x.filter((y) => y.plant !== d.plant))}><IconTrash size={14} /></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
