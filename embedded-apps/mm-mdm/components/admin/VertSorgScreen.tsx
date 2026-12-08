'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAdminSession } from '@/lib/admin/adminApi';
import { getValueHelp } from '@/lib/mmApi';
import { fetchCrsVerticals, fetchVertSorg, saveVertSorg } from '@/lib/phApi';
import { ErrorState, LoadingState } from '../ui';

interface Opt { code: string; text: string }

/**
 * Business vertical and Sales organization mapping: the sales organizations Material Creation offers for a business vertical
 * (one = chosen automatically, several = a list). A vertical without a mapping offers none: Material Creation asks to map it.
 */
export default function VertSorgScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [verts, setVerts] = useState<Opt[]>([]);
  const [orgs, setOrgs] = useState<Opt[]>([]);
  const [saved, setSaved] = useState<Record<string, string[]>>({});
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => { getAdminSession().then((s) => setIsAdmin(!!s.isAdmin)).catch((e: Error) => { setIsAdmin(false); setError(e.message); }); }, []);

  const load = useCallback(async () => {
    setState('loading'); setError('');
    try {
      const [v, o, m] = await Promise.all([fetchCrsVerticals(), getValueHelp('VKORG'), fetchVertSorg()]);
      const map: Record<string, string[]> = {};
      for (const r of m.rows) (map[r.vertical] ??= []).push(r.salesOrg);
      setVerts(v.map((x) => ({ code: x.code, text: x.text })));
      setOrgs(o.map((x) => ({ code: x.key, text: x.text })));
      setSaved(map); setDraft(map); setState('ready');
    } catch (e) { setError((e as Error).message); setState('error'); }
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  const same = (a: string[] = [], b: string[] = []) => a.length === b.length && a.every((x) => b.includes(x));

  async function save(v: string) {
    setBusy(v); setDone(''); setError('');
    try {
      const list = (draft[v] ?? []).slice().sort();
      await saveVertSorg(v, list);
      setSaved((s) => ({ ...s, [v]: list })); setDraft((s) => ({ ...s, [v]: list }));
      setDone(list.length ? `Business vertical ${v}: ${list.length} sales organization${list.length > 1 ? 's' : ''} saved.` : `Business vertical ${v}: mapping removed (Material Creation will ask to map it).`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }

  if (isAdmin === null) return <section className="card"><LoadingState text="Checking your access…" /></section>;
  if (!isAdmin) return <section className="card"><ErrorState title="Business vertical and sales organization mapping" message={error || 'Only an Emami Apps admin of Material master may maintain this.'} /></section>;

  return (
    <div className="wf-page">
      {done && <p className="alert alert-info wf-ok" role="status">{done}</p>}
      {error && state === 'ready' && <p className="alert alert-error" role="alert">{error}</p>}
      <section className="card wf-pane">
        {state === 'loading' && <LoadingState text="Reading business verticals and sales organizations…" />}
        {state === 'error' && <ErrorState title="Could not load" message={error} onRetry={() => void load()} />}
        {state === 'ready' && (
          <div className="wf-list-scroll" style={{ maxHeight: 'calc(100vh - 220px)' }}>
            <table className="wf-grid wf-list-grid">
              <thead><tr><th>Business vertical</th><th>Sales organizations</th><th /></tr></thead>
              <tbody>
                {verts.map((v) => {
                  const cur = draft[v.code] ?? [];
                  const dirty = !same(cur, saved[v.code]);
                  return (
                    <tr key={v.code}>
                      <td><span className="mono">{v.code}</span> {v.text}</td>
                      <td>
                        <span style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
                          {orgs.map((o) => (
                            <label key={o.code} className="check" style={{ whiteSpace: 'nowrap' }}>
                              <input type="checkbox" checked={cur.includes(o.code)}
                                onChange={(e) => setDraft((s) => ({ ...s, [v.code]: e.target.checked ? [...cur, o.code] : cur.filter((x) => x !== o.code) }))} />
                              {o.code} {o.text}
                            </label>
                          ))}
                        </span>
                      </td>
                      <td className="wf-c-end"><button type="button" className="btn btn-sm btn-primary" disabled={!dirty || busy === v.code} onClick={() => void save(v.code)}>{busy === v.code ? 'Saving…' : 'Save'}</button></td>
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
