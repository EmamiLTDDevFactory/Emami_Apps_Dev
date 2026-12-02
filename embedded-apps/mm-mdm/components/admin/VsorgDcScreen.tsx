'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminSession } from '@/lib/admin/adminApi';
import { getValueHelp } from '@/lib/mmApi';
import { fetchCrsVerticals, fetchVertSorg, fetchVsorgDc, saveVsorgDc } from '@/lib/phApi';
import { ErrorState, LoadingState } from '../ui';

interface Opt { code: string; text: string }

/**
 * Business vertical, Sales org and Distribution channel mapping: the distribution channels Material Creation offers for the sales org of
 * a business vertical (one = chosen automatically, several = a list). The sales orgs of a vertical come from the Business vertical - Sales org tab.
 */
export default function VsorgDcScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [verts, setVerts] = useState<Opt[]>([]);
  const [orgs, setOrgs] = useState<Opt[]>([]);
  const [chans, setChans] = useState<Opt[]>([]);
  const [vsMap, setVsMap] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState<Record<string, string[]>>({});   // key vertical|vkorg
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [vertical, setVertical] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => { getAdminSession().then((s) => setIsAdmin(!!s.isAdmin)).catch((e: Error) => { setIsAdmin(false); setError(e.message); }); }, []);

  const load = useCallback(async () => {
    setState('loading'); setError('');
    try {
      const [v, o, c, vs, vd] = await Promise.all([fetchCrsVerticals(), getValueHelp('VKORG'), getValueHelp('VTWEG'), fetchVertSorg(), fetchVsorgDc()]);
      const m: Record<string, string[]> = {};
      for (const r of vs.rows) (m[r.vertical] ??= []).push(r.salesOrg);
      const map: Record<string, string[]> = {};
      for (const r of vd.rows) (map[`${r.vertical}|${r.salesOrg}`] ??= []).push(r.distChan);
      setVerts(v.map((x) => ({ code: x.code, text: x.text })));
      setOrgs(o.map((x) => ({ code: x.key, text: x.text })));
      setChans(c.map((x) => ({ code: x.key, text: x.text })));
      setVsMap(m); setSaved(map); setDraft(map); setState('ready');
    } catch (e) { setError((e as Error).message); setState('error'); }
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  const same = (a: string[] = [], b: string[] = []) => a.length === b.length && a.every((x) => b.includes(x));
  const rows = useMemo(() => (vsMap[vertical] ?? []).map((code) => orgs.find((o) => o.code === code) ?? { code, text: '' }), [vsMap, vertical, orgs]);

  async function save(so: string) {
    const key = `${vertical}|${so}`;
    setBusy(key); setDone(''); setError('');
    try {
      const list = (draft[key] ?? []).slice().sort();
      await saveVsorgDc(vertical, so, list);
      setSaved((s) => ({ ...s, [key]: list })); setDraft((s) => ({ ...s, [key]: list }));
      setDone(list.length ? `Business vertical ${vertical} / sales org ${so}: ${list.length} distribution channel${list.length > 1 ? 's' : ''} saved.` : `Business vertical ${vertical} / sales org ${so}: mapping removed (Material Creation will ask to map it).`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }

  if (isAdmin === null) return <section className="card"><LoadingState text="Checking your access…" /></section>;
  if (!isAdmin) return <section className="card"><ErrorState title="Distribution channel mapping" message={error || 'Only an Emami Apps admin of Material master may maintain this.'} /></section>;

  return (
    <div className="wf-page">
      <section className="card wf-head">
        <div className="wf-form"><div className="wf-form-fields">
          <label className="wf-frow"><span className="field-label">Business vertical</span>
            <select value={vertical} onChange={(e) => { setVertical(e.target.value); setDone(''); }} aria-label="Business vertical">
              <option value="">Choose…</option>
              {verts.map((v) => <option key={v.code} value={v.code}>{v.code} · {v.text}</option>)}
            </select></label>
        </div></div>
      </section>
      {done && <p className="alert alert-info wf-ok" role="status">{done}</p>}
      {error && state === 'ready' && <p className="alert alert-error" role="alert">{error}</p>}
      <section className="card wf-pane">
        {state === 'loading' && <LoadingState text="Reading the mappings…" />}
        {state === 'error' && <ErrorState title="Could not load" message={error} onRetry={() => void load()} />}
        {state === 'ready' && !vertical && <div className="empty"><p>Choose a business vertical.</p></div>}
        {state === 'ready' && vertical && rows.length === 0 && <div className="empty"><p>No sales organization is mapped to business vertical {vertical}. Map it in the &quot;Business vertical - Sales org&quot; tab first.</p></div>}
        {state === 'ready' && vertical && rows.length > 0 && (
          <div className="wf-list-scroll" style={{ maxHeight: 'calc(100vh - 300px)' }}>
            <table className="wf-grid wf-list-grid">
              <thead><tr><th>Sales organization</th><th>Distribution channels</th><th /></tr></thead>
              <tbody>
                {rows.map((o) => {
                  const key = `${vertical}|${o.code}`;
                  const cur = draft[key] ?? [];
                  const dirty = !same(cur, saved[key]);
                  return (
                    <tr key={key}>
                      <td><span className="mono">{o.code}</span> {o.text}</td>
                      <td>
                        <span style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
                          {chans.map((c) => (
                            <label key={c.code} className="check" style={{ whiteSpace: 'nowrap' }}>
                              <input type="checkbox" checked={cur.includes(c.code)}
                                onChange={(e) => setDraft((s) => ({ ...s, [key]: e.target.checked ? [...cur, c.code] : cur.filter((x) => x !== c.code) }))} />
                              {c.code} {c.text}
                            </label>
                          ))}
                        </span>
                      </td>
                      <td className="wf-c-end"><button type="button" className="btn btn-sm btn-primary" disabled={!dirty || busy === key} onClick={() => void save(o.code)}>{busy === key ? 'Saving…' : 'Save'}</button></td>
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
