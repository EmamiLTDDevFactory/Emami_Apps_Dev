'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminSession } from '@/lib/admin/adminApi';
import { getValueHelp } from '@/lib/mmApi';
import { fetchMtPlant, saveMtPlant, type MtPlantRow } from '@/lib/phApi';
import { IconPlus, IconTrash } from '../icons';
import { ErrorState, LoadingState } from '../ui';

interface Opt { code: string; text: string }
interface PlantDraft { plant: string; locs: string[] }

/**
 * Plant maintenance: per material type, the plants a newly created material is extended to automatically, and per plant the storage
 * locations it gets. A plant with no storage location ticked is extended without storage location data.
 */
export default function PlantMapScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [types, setTypes] = useState<Opt[]>([]);
  const [plants, setPlants] = useState<Opt[]>([]);
  const [locs, setLocs] = useState<Record<string, Opt[]>>({});
  const [rows, setRows] = useState<MtPlantRow[]>([]);
  const [mtype, setMtype] = useState('');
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
      const [t, p, r] = await Promise.all([getValueHelp('MTART'), getValueHelp('WERKS'), fetchMtPlant()]);
      setTypes(t.map((x) => ({ code: x.key, text: x.text })));
      setPlants(p.map((x) => ({ code: x.key, text: x.text })));
      setRows(r.rows); setState('ready');
    } catch (e) { setError((e as Error).message); setState('error'); }
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  /** the saved mapping of a material type, grouped by plant */
  const savedOf = useCallback((mt: string): PlantDraft[] => {
    const m = new Map<string, string[]>();
    for (const r of rows) if (r.materialType === mt) { const l = m.get(r.plant) ?? []; if (r.storageLocation) l.push(r.storageLocation); m.set(r.plant, l); }
    return [...m.entries()].map(([plant, l]) => ({ plant, locs: l }));
  }, [rows]);

  const ensureLocs = useCallback(async (plant: string) => {
    if (locs[plant]) return;
    try {
      const l = await getValueHelp('LGORT', { WERKS: plant });
      setLocs((s) => ({ ...s, [plant]: l.map((x) => ({ code: x.key, text: x.text })) }));
    } catch { setLocs((s) => ({ ...s, [plant]: [] })); }
  }, [locs]);

  function choose(mt: string) {
    setMtype(mt); setDone(''); setPick('');
    const d = savedOf(mt);
    setDraft(d); d.forEach((x) => void ensureLocs(x.plant));
  }

  const plantText = (c: string) => plants.find((p) => p.code === c)?.text ?? '';
  const sig = (d: PlantDraft[]) => JSON.stringify(d.map((x) => [x.plant, [...x.locs].sort()]).sort());
  const dirty = useMemo(() => !!mtype && sig(draft) !== sig(savedOf(mtype)), [draft, mtype, savedOf]);
  const free = plants.filter((p) => !draft.some((d) => d.plant === p.code));

  function addPlant() {
    if (!pick) return;
    setDraft((d) => [...d, { plant: pick, locs: [] }]);
    void ensureLocs(pick); setPick('');
  }
  const setLocsOf = (plant: string, l: string[]) => setDraft((d) => d.map((x) => (x.plant === plant ? { ...x, locs: l } : x)));

  async function save() {
    setBusy(true); setDone(''); setError('');
    try {
      await saveMtPlant(mtype, draft.map((d) => ({ plant: d.plant, storageLocations: d.locs })));
      const r = await fetchMtPlant();
      setRows(r.rows);
      setDone(draft.length ? `Material type ${mtype}: ${draft.length} plant${draft.length > 1 ? 's' : ''} saved. New materials of this type are extended to them automatically.` : `Material type ${mtype}: mapping removed. New materials are created only in the plant of the request.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  if (isAdmin === null) return <section className="card"><LoadingState text="Checking your access…" /></section>;
  if (!isAdmin) return <section className="card"><ErrorState title="Plant maintenance" message={error || 'Only an Emami Apps admin of Material master may maintain this.'} /></section>;

  const mapped = types.map((t) => ({ ...t, n: new Set(rows.filter((r) => r.materialType === t.code).map((r) => r.plant)).size }));

  return (
    <div className="wf-page">
      <section className="card wf-head">
        <div className="wf-form"><div className="wf-form-fields">
          <label className="wf-frow"><span className="field-label">Material type</span>
            <select value={mtype} onChange={(e) => choose(e.target.value)} aria-label="Material type">
              <option value="">Choose…</option>
              {mapped.map((t) => <option key={t.code} value={t.code}>{t.code} · {t.text}{t.n ? ` (${t.n} plant${t.n > 1 ? 's' : ''})` : ''}</option>)}
            </select></label>
        </div></div>
        <p className="muted" style={{ margin: '8px 0 0' }}>
          When a material of this type is created, SAP extends it to the plants below, with the plant data of the plant in the request.
          Tick the storage locations each plant should get. The plant of the request itself is never repeated.
        </p>
      </section>
      {done && <p className="alert alert-info wf-ok" role="status">{done}</p>}
      {error && state === 'ready' && <p className="alert alert-error" role="alert">{error}</p>}
      <section className="card wf-pane">
        {state === 'loading' && <LoadingState text="Reading the mappings…" />}
        {state === 'error' && <ErrorState title="Could not load" message={error} onRetry={() => void load()} />}
        {state === 'ready' && !mtype && (
          <div className="empty"><p>Choose a material type to see and change its plants.</p>
            {mapped.some((t) => t.n) && <p className="muted">Already mapped: {mapped.filter((t) => t.n).map((t) => `${t.code} (${t.n})`).join(', ')}</p>}
          </div>
        )}
        {state === 'ready' && mtype && (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
              <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Plant to add" style={{ minWidth: 260 }}>
                <option value="">Add a plant…</option>
                {free.map((p) => <option key={p.code} value={p.code}>{p.code} · {p.text}</option>)}
              </select>
              <button type="button" className="btn btn-sm" disabled={!pick} onClick={addPlant}><IconPlus size={14} /> Add plant</button>
              <span style={{ flex: 1 }} />
              <button type="button" className="btn btn-sm btn-primary" disabled={!dirty || busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
            {draft.length === 0 && <div className="empty"><p>No plant is mapped to {mtype}. Materials of this type are created only in the plant of the request.</p></div>}
            {draft.length > 0 && (
              <div className="wf-list-scroll" style={{ maxHeight: 'calc(100vh - 360px)' }}>
                <table className="wf-grid wf-list-grid">
                  <thead><tr><th>Plant</th><th>Storage locations</th><th /></tr></thead>
                  <tbody>
                    {draft.map((d) => {
                      const opts = locs[d.plant];
                      return (
                        <tr key={d.plant}>
                          <td><span className="mono">{d.plant}</span> {plantText(d.plant)}</td>
                          <td>
                            {!opts && <span className="muted">Reading storage locations…</span>}
                            {opts && opts.length === 0 && <span className="muted">This plant has no storage location in SAP.</span>}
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
                          <td className="wf-c-end"><button type="button" className="btn btn-sm" aria-label={`Remove plant ${d.plant}`} onClick={() => setDraft((x) => x.filter((y) => y.plant !== d.plant))}><IconTrash size={14} /></button></td>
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
