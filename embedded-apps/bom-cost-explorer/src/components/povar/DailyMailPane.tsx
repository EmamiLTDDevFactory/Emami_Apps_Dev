'use client';
/**
 * Variance check > Daily mail (side pane): the rules of the automatic 09:00 mail - name, plants, To, Cc, threshold, direction, standard, on / off -
 * with "Send now" (yesterday, to the rule's recipients) and the recent runs. The job and the mail run on the hub backend (backend/povarMail.js).
 */
import { useCallback, useEffect, useState } from 'react';
import { Mail, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { Button, Drawer, Field, Segmented, Spinner, cx, inputCls } from '../ui';
import { PlantPicker } from '../Pickers';
import type { PlantsState } from '../FilterPanel';
import { mailApi, type MailRule, type RuleInput, type RunRow } from '@/lib/povar/mailApi';
import { DEFAULT_VAR_PCT } from '@/lib/povar/flag';

const EMPTY: RuleInput = { name: '', plants: [], to: [], cc: [], threshold: DEFAULT_VAR_PCT, direction: 'both', basis: 'either', active: true };
const list = (s: string) => Array.from(new Set(s.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean)));
const when = (iso: string) => { try { return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return iso; } };

export default function DailyMailPane({ open, onClose, defaultPlants, plantsState }: { open: boolean; onClose: () => void; defaultPlants: string[]; plantsState: PlantsState }) {
  const [rules, setRules] = useState<MailRule[] | null>(null);
  const [meta, setMeta] = useState<{ system: string; sendAt: string; scheduler: boolean } | null>(null);
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [edit, setEdit] = useState<{ id: string | null; f: { name: string; plants: string[]; to: string; cc: string; threshold: string; direction: RuleInput['direction']; basis: RuleInput['basis']; active: boolean } } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [r, u] = await Promise.all([mailApi.rules(), mailApi.runs(15)]);
      setRules(r.rules); setMeta({ system: r.system, sendAt: r.sendAt, scheduler: r.scheduler }); setRuns(u.runs);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); setRules([]); }
  }, []);
  useEffect(() => { if (open) { setNote(''); void load(); } }, [open, load]);

  const startNew = () => setEdit({ id: null, f: { name: defaultPlants.length ? `Plants ${defaultPlants.join(', ')}` : '', plants: [...defaultPlants], to: '', cc: '', threshold: String(DEFAULT_VAR_PCT), direction: 'both', basis: 'either', active: true } });
  const startEdit = (r: MailRule) => setEdit({ id: r.id, f: { name: r.name, plants: [...r.plants], to: r.to_list.join('; '), cc: r.cc_list.join('; '), threshold: String(r.threshold), direction: r.direction, basis: r.basis, active: r.active } });
  const save = async () => {
    if (!edit) return;
    const f = edit.f;
    const body: RuleInput = { name: f.name.trim(), plants: [...new Set(f.plants.map((x) => x.toUpperCase()))], to: list(f.to), cc: list(f.cc), threshold: Number(f.threshold), direction: f.direction, basis: f.basis, active: f.active };
    setBusy(true); setError('');
    try {
      if (edit.id) await mailApi.update(edit.id, body); else await mailApi.create(body);
      setEdit(null); setNote('Saved.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const remove = async (r: MailRule) => {
    if (!window.confirm(`Delete the daily mail "${r.name}"? Its recipients will no longer get it.`)) return;
    setBusy(true); setError('');
    try { await mailApi.remove(r.id); setNote('Deleted.'); await load(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const sendNow = async (r: MailRule) => {
    if (!window.confirm(`Send "${r.name}" now (yesterday's orders) to ${r.to_list.length + r.cc_list.length} recipient(s)?`)) return;
    setBusy(true); setError('');
    try { const x = await mailApi.sendNow(r.id); setNote(x.message); setTimeout(() => void load(), 20000); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onClose={onClose} title={<span className="flex items-center gap-2"><Mail size={16} /> Daily variance mail</span>} width={640}>
      <div className="space-y-3 p-4 text-sm">
        <p className="text-xs text-muted">
          Every day at <b>{meta?.sendAt ?? '09:00'}</b> each active rule checks <b>yesterday&apos;s</b> process-order receipts of its plants (SAP {meta?.system ?? '…'}) and mails the ones beyond its threshold,
          with the order header, the cost split, the reasons in plain words and the components behind each one. A day with nothing over the threshold sends a short &quot;nothing to review&quot; mail.
        </p>
        {meta && !meta.scheduler && <p className="rounded-md border border-warn/40 bg-warn/10 px-3 py-2 text-xs">The 09:00 job is not switched on for this server; only “Send now” works here.</p>}
        {error && <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-xs" role="alert">{error}</p>}
        {note && <p className="rounded-md border border-good/40 bg-good/10 px-3 py-2 text-xs" role="status">{note}</p>}

        {edit ? (
          <div className="space-y-2 rounded-xl border border-line p-3">
            <div className="text-sm font-semibold">{edit.id ? 'Change the mail rule' : 'New mail rule'}</div>
            <Field label="Name">{(id) => <input id={id} className={cx(inputCls, 'w-full')} value={edit.f.name} onChange={(e) => setEdit({ ...edit, f: { ...edit.f, name: e.target.value } })} placeholder="e.g. Pantnagar plants" />}</Field>
            <Field label="Plants" hint="Pick plants, or type a range such as UN01-UN15 or a pattern such as UN* and press Enter">{(id) => <PlantPicker id={id} values={edit.f.plants} onChange={(plants) => setEdit({ ...edit, f: { ...edit.f, plants } })} state={plantsState} />}</Field>
            <Field label="To" hint="Separate addresses with ; or ,">{(id) => <textarea id={id} rows={2} className={cx(inputCls, 'h-auto w-full py-1.5')} value={edit.f.to} onChange={(e) => setEdit({ ...edit, f: { ...edit.f, to: e.target.value } })} placeholder="name@emamigroup.com; ..." />}</Field>
            <Field label="Cc">{(id) => <textarea id={id} rows={2} className={cx(inputCls, 'h-auto w-full py-1.5')} value={edit.f.cc} onChange={(e) => setEdit({ ...edit, f: { ...edit.f, cc: e.target.value } })} />}</Field>
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Threshold %">{(id) => <input id={id} type="number" min={0} max={100} step={0.5} className={cx(inputCls, 'w-24')} value={edit.f.threshold} onChange={(e) => setEdit({ ...edit, f: { ...edit.f, threshold: e.target.value } })} />}</Field>
              <div className="w-72"><Segmented size="sm" label="Direction" value={edit.f.direction} onChange={(direction) => setEdit({ ...edit, f: { ...edit.f, direction } })} options={[{ value: 'both', label: 'Both ways' }, { value: 'costlier', label: 'Costlier' }, { value: 'cheaper', label: 'Cheaper' }]} /></div>
            </div>
            <div className="w-96"><Segmented size="sm" label="Against" value={edit.f.basis} onChange={(basis) => setEdit({ ...edit, f: { ...edit.f, basis } })} options={[{ value: 'either', label: 'MBEW or CK13N' }, { value: 'mbew', label: 'MBEW' }, { value: 'ck', label: 'CK13N' }]} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.f.active} onChange={(e) => setEdit({ ...edit, f: { ...edit.f, active: e.target.checked } })} /> Active (sent every day at 09:00)</label>
            <div className="flex justify-end gap-2 pt-1">
              <Button size="sm" variant="ghost" onClick={() => setEdit(null)} disabled={busy}>Cancel</Button>
              <Button size="sm" variant="primary" onClick={() => void save()} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
            </div>
          </div>
        ) : (
          <Button size="sm" onClick={startNew}><Plus size={14} /> New mail rule</Button>
        )}

        {rules === null ? <Spinner /> : !rules.length ? <p className="text-xs text-muted">No daily mail yet. Add a rule with the plants and the people who should get it.</p> : (
          <div className="space-y-2">
            {rules.map((r) => (
              <div key={r.id} className={cx('rounded-xl border border-line p-3', !r.active && 'opacity-60')}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{r.name} {!r.active && <span className="text-xs font-normal text-muted">(off)</span>}</div>
                    <div className="text-xs text-muted">Plants <span className="font-mono">{r.plants.join(', ')}</span> · over {Number(r.threshold)} % · {r.direction === 'both' ? 'both ways' : r.direction} · {r.basis === 'either' ? 'MBEW or CK13N' : r.basis === 'ck' ? 'CK13N' : 'MBEW'}</div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button size="sm" variant="ghost" onClick={() => void sendNow(r)} disabled={busy} title="Send yesterday's mail now"><Send size={14} /> Send now</Button>
                    <Button size="sm" variant="ghost" onClick={() => startEdit(r)} disabled={busy} aria-label={`Change ${r.name}`}><Pencil size={14} /></Button>
                    <Button size="sm" variant="ghost" onClick={() => void remove(r)} disabled={busy} aria-label={`Delete ${r.name}`}><Trash2 size={14} /></Button>
                  </div>
                </div>
                <div className="mt-1.5 text-xs"><span className="text-muted">To:</span> {r.to_list.join('; ')}</div>
                {r.cc_list.length > 0 && <div className="text-xs"><span className="text-muted">Cc:</span> {r.cc_list.join('; ')}</div>}
                {r.last_run && <div className={cx('mt-1 text-2xs', r.last_run.status === 'ok' ? 'text-muted' : 'text-bad')}>Last: {when(r.last_run.at)} ({r.last_run.trigger}) · {r.last_run.status === 'ok' ? `${r.last_run.flagged ?? 0} of ${r.last_run.receipts ?? 0} receipts over the threshold, mailed` : `failed: ${r.last_run.error}`}</div>}
              </div>
            ))}
          </div>
        )}

        {runs.length > 0 && (
          <details className="rounded-xl border border-line p-3">
            <summary className="cursor-pointer text-xs font-semibold">Recent runs ({runs.length})</summary>
            <table className="mt-2 w-full text-xs">
              <thead><tr className="text-left text-muted"><th className="py-1">When</th><th>Rule</th><th>Day</th><th>Result</th></tr></thead>
              <tbody>
                {runs.map((u) => (
                  <tr key={u.id} className="border-t border-line/60">
                    <td className="py-1 pr-2 whitespace-nowrap">{when(u.at)}</td><td className="pr-2">{u.name ?? '(deleted)'}</td><td className="pr-2 whitespace-nowrap">{String(u.run_day).slice(0, 10)}</td>
                    <td className={u.status === 'ok' ? '' : 'text-bad'}>{u.status === 'ok' ? `${u.flagged ?? 0}/${u.receipts ?? 0} over, ${u.recipients ?? 0} recipient(s)${u.trigger === 'manual' ? ` · by ${u.by_user}` : ''}` : u.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
      </div>
    </Drawer>
  );
}
