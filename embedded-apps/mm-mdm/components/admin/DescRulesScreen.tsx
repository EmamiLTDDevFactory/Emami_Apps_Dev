'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAdminSession } from '@/lib/admin/adminApi';
import { fetchCrsVerticals, fetchDescRules, saveDescRule } from '@/lib/phApi';
import { ErrorState, LoadingState } from '../ui';

interface Vert { code: string; text: string }

/**
 * Material description rule: per business vertical, the text a material description must start with (one or several, one per line).
 * Material Creation checks the description against the rule of the chosen business vertical. No rule = any description.
 */
export default function DescRulesScreen() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [verts, setVerts] = useState<Vert[]>([]);
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => { getAdminSession().then((s) => setIsAdmin(!!s.isAdmin)).catch((e: Error) => { setIsAdmin(false); setError(e.message); }); }, []);

  const load = useCallback(async () => {
    setState('loading'); setError('');
    try {
      const [v, r] = await Promise.all([fetchCrsVerticals(), fetchDescRules()]);
      const m: Record<string, string[]> = {};
      for (const x of r.rows) (m[x.vertical] ??= []).push(x.prefix);
      const text = Object.fromEntries(Object.entries(m).map(([k, l]) => [k, l.join('\n')]));
      setVerts(v.map((x) => ({ code: x.code, text: x.text })));
      setSaved(text); setDraft(text); setState('ready');
    } catch (e) { setError((e as Error).message); setState('error'); }
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  const lines = (t = '') => t.split('\n').map((x) => x.trim()).filter(Boolean);

  async function save(v: string) {
    setBusy(v); setDone(''); setError('');
    try {
      const r = await saveDescRule(v, lines(draft[v]));
      const text = r.prefixes.join('\n');
      setSaved((s) => ({ ...s, [v]: text })); setDraft((s) => ({ ...s, [v]: text }));
      setDone(r.prefixes.length ? `Business vertical ${v}: description must start with ${r.prefixes.map((p) => `"${p}"`).join(' or ')}.` : `Business vertical ${v}: rule removed.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }

  if (isAdmin === null) return <section className="card"><LoadingState text="Checking your access…" /></section>;
  if (!isAdmin) return <section className="card"><ErrorState title="Material description rule" message={error || 'Only an Emami Apps admin of Material master may maintain this.'} /></section>;

  return (
    <div className="wf-page">
      {done && <p className="alert alert-info wf-ok" role="status">{done}</p>}
      {error && state === 'ready' && <p className="alert alert-error" role="alert">{error}</p>}
      <section className="card wf-pane">
        {state === 'loading' && <LoadingState text="Reading the business verticals…" />}
        {state === 'error' && <ErrorState title="Could not load" message={error} onRetry={() => void load()} />}
        {state === 'ready' && (
          <div className="wf-list-scroll" style={{ maxHeight: 'calc(100vh - 220px)' }}>
            <table className="wf-grid wf-list-grid">
              <thead><tr><th>Business vertical</th><th>Description must start with (one per line)</th><th /></tr></thead>
              <tbody>
                {verts.map((v) => {
                  const dirty = lines(draft[v.code]).join('\n') !== lines(saved[v.code]).join('\n');
                  return (
                    <tr key={v.code}>
                      <td><span className="mono">{v.code}</span> {v.text}</td>
                      <td>
                        <textarea rows={Math.max(2, lines(draft[v.code]).length + 1)} style={{ width: '100%', maxWidth: 420 }} value={draft[v.code] ?? ''}
                          placeholder="e.g. GLOWRA" aria-label={`Starting text for ${v.text}`}
                          onChange={(e) => setDraft((s) => ({ ...s, [v.code]: e.target.value }))} />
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
