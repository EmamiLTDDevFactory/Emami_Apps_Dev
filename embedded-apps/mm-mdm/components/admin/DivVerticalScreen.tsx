'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminSession } from '@/lib/admin/adminApi';
import { getValueHelp } from '@/lib/mmApi';
import { fetchCrsVerticals, fetchDivVertical, saveDivVertical } from '@/lib/phApi';
import { ErrorState, LoadingState } from '../ui';

interface Div { code: string; text: string }
interface Vert { code: string; text: string }

/**
 * Division and Business vertical mapping: which business verticals belong to a division. Material Creation offers only these for the
 * chosen division (one = chosen automatically, several = a list). A division without a mapping offers none: Material Creation then asks to map it.
 */
export default function DivVerticalScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [divs, setDivs] = useState<Div[]>([]);
  const [verts, setVerts] = useState<Vert[]>([]);
  const [saved, setSaved] = useState<Record<string, string[]>>({});
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [filter, setFilter] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => { getAdminSession().then((s) => setIsAdmin(!!s.isAdmin)).catch((e: Error) => { setIsAdmin(false); setError(e.message); }); }, []);

  const load = useCallback(async () => {
    setState('loading'); setError('');
    try {
      const [d, v, m] = await Promise.all([getValueHelp('SPART'), fetchCrsVerticals(), fetchDivVertical()]);
      const map: Record<string, string[]> = {};
      for (const r of m.rows) (map[r.division] ??= []).push(r.vertical);
      setDivs(d.map((x) => ({ code: x.key, text: x.text })));
      setVerts(v.map((x) => ({ code: x.code, text: x.text })));
      setSaved(map); setDraft(map); setState('ready');
    } catch (e) { setError((e as Error).message); setState('error'); }
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  const shown = useMemo(() => {
    const f = filter.trim().toUpperCase();
    return divs.filter((d) => !f || d.code.toUpperCase().includes(f) || d.text.toUpperCase().includes(f));
  }, [divs, filter]);
  const same = (a: string[] = [], b: string[] = []) => a.length === b.length && a.every((x) => b.includes(x));

  async function save(div: string) {
    setBusy(div); setDone('');
    try {
      const list = (draft[div] ?? []).slice().sort();
      await saveDivVertical(div, list);
      setSaved((s) => ({ ...s, [div]: list })); setDraft((s) => ({ ...s, [div]: list }));
      setDone(list.length ? `Division ${div}: ${list.length} business vertical${list.length > 1 ? 's' : ''} saved.` : `Division ${div}: mapping removed (Material Creation will ask to map it).`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }

  if (isAdmin === null) return <section className="card"><LoadingState text="Checking your access…" /></section>;
  if (!isAdmin) return <section className="card"><ErrorState title="Division and business vertical mapping" message={error || 'Only an Emami Apps admin of Material master may maintain this.'} /></section>;

  return (
    <div className="wf-page">
      <section className="card wf-head">
        <div className="wf-form">
          <div className="wf-form-fields">
            <label className="wf-frow"><span className="field-label">Division</span>
              <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="code or description" aria-label="Filter divisions" /></label>
          </div>
        </div>
      </section>
      {done && <p className="alert alert-info wf-ok" role="status">{done}</p>}
      {error && state === 'ready' && <p className="alert alert-error" role="alert">{error}</p>}
      <section className="card wf-pane">
        {state === 'loading' && <LoadingState text="Reading divisions and business verticals…" />}
        {state === 'error' && <ErrorState title="Could not load" message={error} onRetry={() => void load()} />}
        {state === 'ready' && (
          <div className="wf-list-scroll" style={{ maxHeight: 'calc(100vh - 280px)' }}>
            <table className="wf-grid wf-list-grid">
              <thead><tr><th>Division</th><th>Description</th><th>Business verticals</th><th /></tr></thead>
              <tbody>
                {shown.map((d) => {
                  const cur = draft[d.code] ?? [];
                  const dirty = !same(cur, saved[d.code]);
                  return (
                    <tr key={d.code}>
                      <td><span className="mono">{d.code}</span></td>
                      <td>{d.text}</td>
                      <td>
                        <span style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
                          {verts.map((v) => (
                            <label key={v.code} className="check" style={{ whiteSpace: 'nowrap' }}>
                              <input type="checkbox" checked={cur.includes(v.code)}
                                onChange={(e) => setDraft((s) => ({ ...s, [d.code]: e.target.checked ? [...cur, v.code] : cur.filter((x) => x !== v.code) }))} />
                              {v.code} {v.text}
                            </label>
                          ))}
                        </span>
                      </td>
                      <td className="wf-c-end"><button type="button" className="btn btn-sm btn-primary" disabled={!dirty || busy === d.code} onClick={() => void save(d.code)}>{busy === d.code ? 'Saving…' : 'Save'}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
