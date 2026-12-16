'use client';

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { WfCfg, WfKey, WfMeta, WfSummary, emptyKey, wfApi } from '@/lib/admin/wfApi';
import { keyText, sameKey, visibleKeyFields } from '@/lib/admin/wfLogic';
import { IconAlert, IconCopy, IconGrid, IconPlus, IconSearch, IconTrash } from '../icons';
import { ErrorState, LoadingState } from '../ui';
import GroupEditor, { EditorTarget } from './wf/GroupEditor';
import LogPanel from './wf/LogPanel';
import { ConfirmDialog, MessageBox, VhInput } from './wf/parts';
import { CopyDialog, MassAgentPanel, WhereUsedPanel } from './wf/ToolsPanels';

type Top = 'groups' | 'user' | 'mass' | 'log';
const TOPS: [Top, string][] = [['groups', 'Combinations'], ['user', 'Where is a user used'], ['mass', 'Mass agent change'], ['log', 'Change History']];

/** Workflow maintenance of the flow engine: approval levels (Initiator, Reviewer, Approver) per application and generic key */
export default function WorkflowAdminScreen() {
  const [meta, setMeta] = useState<WfMeta | null>(null);
  const [metaErr, setMetaErr] = useState('');
  const [appId, setAppId] = useState('');
  const [top, setTop] = useState<Top>('groups');
  const [filter, setFilter] = useState<WfKey>(emptyKey());
  const [list, setList] = useState<WfSummary[] | null>(null);
  const [listCfg, setListCfg] = useState<WfCfg | undefined>();
  const [truncated, setTruncated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [target, setTarget] = useState<EditorTarget | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<null | (() => void)>(null);
  const [delKey, setDelKey] = useState<WfSummary | null>(null);
  const [delForce, setDelForce] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState<unknown>(null);
  const [copy, setCopy] = useState<null | { key: WfKey; mode: 'single' | 'type' }>(null);

  const loadMeta = useCallback(() => { setMetaErr(''); wfApi.meta().then(setMeta).catch((e: Error) => setMetaErr(e.message)); }, []);
  useEffect(loadMeta, [loadMeta]);

  const cfg = useMemo(() => meta?.apps.find((a) => a.appId === appId), [meta, appId]);
  const guard = (fn: () => void) => { if (dirty) setPending(() => fn); else fn(); };
  const used = list || [];

  const search = useCallback(async (app: string, f: WfKey) => {
    if (!app) return;
    setBusy(true); setErr(null);
    try { const r = await wfApi.search({ ...f, appId: app }); setList(r.groups); setListCfg(r.cfg); setTruncated(r.truncated); } catch (e) { setErr(e); setList(null); } finally { setBusy(false); }
  }, []);

  const chooseApp = (id: string) => guard(() => { setAppId(id); setFilter(emptyKey(id)); setList(null); setTarget(null); setDirty(false); if (id) search(id, emptyKey(id)); });
  const open = (k: WfKey) => guard(() => { setTarget({ kind: 'existing', key: k }); setDirty(false); setTop('groups'); });
  const refresh = () => search(appId, filter);
  async function removeGroup(force: boolean) {
    if (!delKey) return;
    setDelBusy(true); setDelErr(null);
    try {
      await wfApi.remove(delKey, force);
      if (target?.kind === 'existing' && sameKey(target.key, delKey)) { setTarget(null); setDirty(false); }
      setDelKey(null); setDelForce(''); refresh();
    } catch (e) {
      const m = (e as { messages?: { code?: string; message: string }[] }).messages;
      if (!force && m?.some((x) => x.code === 'OPEN_REQUESTS')) setDelForce(m[0].message);
      else { setDelKey(null); setDelForce(''); setErr(e); }
    } finally { setDelBusy(false); }
  }

  if (metaErr) return <section className="card"><ErrorState title="Workflow maintenance is not available" message={metaErr} onRetry={loadMeta} /></section>;
  if (!meta) return <section className="card"><LoadingState text="Reading the applications from SAP…" /></section>;

  const fields = visibleKeyFields(listCfg || cfg, used);
  const apps = [...meta.apps].sort((a, b) => a.appId.localeCompare(b.appId));

  return (
    <div className="wf-page">
      <section className="card wf-head mc-panel mc-filters">
        <form className="wf-form" onSubmit={(e) => { e.preventDefault(); search(appId, filter); }}>
          <div className="wf-form-fields mc-filter-grid">
            <div className="wf-frow mc-field">
              <label htmlFor="wf-app"><span className="req" aria-hidden>* </span>Application Id</label>
              <select id="wf-app" value={appId} onChange={(e) => chooseApp(e.target.value)}>
                <option value="">Choose…</option>
                {apps.map((a) => <option key={a.appId} value={a.appId}>{a.appId} - {a.text} ({a.groupCount})</option>)}
              </select>
            </div>
            {/* The reference puts the last filter field (Brand, for Material Creation) on its own row below -
                matched positionally since the field set/labels are config-driven per application, not fixed keys. */}
            {fields.slice(0, -1).map((f) => <VhInput key={f.field} id={`wf-f-${f.field}`} label={f.label} kind={f.vh} appId={appId} value={filter[f.field]} onChange={(v) => setFilter({ ...filter, [f.field]: v })} placeholder="any, * allowed" className="wf-frow mc-field" />)}
          </div>
          {fields.slice(-1).map((f) => (
            <div key={f.field} className="wf-brand mc-brand">
              <VhInput id={`wf-f-${f.field}`} label={f.label} kind={f.vh} appId={appId} value={filter[f.field]} onChange={(v) => setFilter({ ...filter, [f.field]: v })} placeholder="any, * allowed" className="wf-frow mc-field" />
            </div>
          ))}
          <div className="wf-form-btns mc-toolbar">
            <div className="mc-actions">
              <button type="submit" className="btn btn-sm btn-primary mc-btn mc-primary" disabled={!appId || busy}><IconSearch size={14} /> Search</button>
              <button type="button" className="btn btn-sm wf-btn-new mc-btn mc-new" disabled={!appId} onClick={() => guard(() => { setTarget({ kind: 'new', appId }); setDirty(false); setTop('groups'); })}><IconPlus size={14} /> New</button>
              <button type="button" className="btn btn-sm wf-btn-copy mc-btn mc-copy-type" disabled={!appId || !filter.genType} title="Copy all combinations of the type in the filter" onClick={() => guard(() => setCopy({ key: { ...emptyKey(appId), genType: filter.genType }, mode: 'type' }))}><IconCopy size={14} /> Copy type</button>
              <button type="button" className={`btn btn-sm wf-btn-mass mc-btn mc-lavender ${top === 'mass' ? 'on' : ''}`} onClick={() => setTop(top === 'mass' ? 'groups' : 'mass')}>Mass Agent Change</button>
            </div>
            <div className="mc-actions mc-toolbar-links">
              {TOPS.filter(([id]) => id !== 'groups' && id !== 'mass').map(([id, label], i) => (
                <Fragment key={id}>
                  {i > 0 && <span className="mc-divider" aria-hidden="true" />}
                  <button type="button" className={`btn btn-sm btn-ghost mc-btn mc-link ${top === id ? 'on' : ''}`} onClick={() => setTop(top === id ? 'groups' : id)}>{label}</button>
                </Fragment>
              ))}
            </div>
          </div>
        </form>
        {cfg && !cfg.wfId && <p className="wf-warn-text wf-appinfo">No workflow template (key WF_ID): requests cannot start</p>}
      </section>

      {top === 'groups' && (
        <div className="wf-board">
          <details className="card wf-list wf-pane wf-fold mc-panel mc-details" aria-label="General details" open>
            <summary className="wf-pane-bar mc-details-header"><h2><span className="wf-pane-icon" aria-hidden><IconGrid size={13} /></span>General Details</h2><span className="muted mc-count">{list ? `${list.length} found` : ''}</span></summary>
            <MessageBox error={err} />
            {!appId && <div className="empty"><p>Choose an application to see its combinations.</p></div>}
            {busy && <LoadingState text="Reading the combinations from SAP…" />}
            {!busy && list && list.length === 0 && <div className="empty"><p>No combination found. Create one with New.</p></div>}
            {!busy && list && list.length > 0 && (
              <div className="wf-list-scroll mc-table-scroll">
                <table className="wf-grid wf-list-grid mc-table">
                  <colgroup>
                    {(() => {
                      const FIELD_COL_TOTAL = 103 + 118 + 127 + 81 + 77; // reference proportion for the material-group columns combined
                      const widths = [31, ...fields.map(() => FIELD_COL_TOTAL / Math.max(fields.length, 1)), 58, 72, 104, 39];
                      const sum = widths.reduce((a, b) => a + b, 0);
                      return widths.map((w, i) => <col key={i} style={{ width: `${(w / sum) * 100}%` }} />);
                    })()}
                  </colgroup>
                  <thead><tr><th className="wf-c-sel" />{fields.map((f) => <th key={f.field}>{f.label}</th>)}<th className="num" title="Reviewer / Approver levels">R / A</th><th className="num">Agents</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {list.map((g) => {
                      const sel = target?.kind === 'existing' && sameKey(target.key, g);
                      return (
                        <tr key={keyText(g)} className={sel ? 'wf-sel' : ''} tabIndex={0} aria-selected={sel} onClick={() => open(g)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(g); } }}>
                          <td className="wf-c-sel"><input type="radio" name="wf-grp" checked={sel} readOnly aria-label="Select" /></td>
                          {fields.map((f) => <td key={f.field}>{g[f.field] || <span className="muted">-</span>}</td>)}
                          <td className="num">{g.reviewerLevels} / {g.approverLevels}</td>
                          <td className="num">{g.countedAgents}</td>
                          <td>{g.issues.length ? <span className="badge badge-warn" title={g.issues.join('\n')}>{g.issues.length} issue{g.issues.length === 1 ? '' : 's'}</span> : <span className="badge badge-success mc-status-ok">ok</span>}</td>
                          <td className="wf-c-chk"><button type="button" className="btn btn-sm btn-danger-ghost mc-delete" aria-label={`Delete ${keyText(g)}`} title="Delete this combination" onClick={(e) => { e.stopPropagation(); setDelKey(g); setDelForce(''); setDelErr(null); }}><IconTrash size={13} /></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="muted wf-note">{list.length} combination(s){truncated ? ' (list cut at 3000, narrow the search)' : ''}. Hover an issue badge for details.</p>
              </div>
            )}
          </details>
          <div className="wf-edit">
            {target ? (
              <GroupEditor key={target.kind === 'new' ? `new-${target.appId}` : keyText(target.key)} target={target} cfg={cfg} meta={meta} onDirty={setDirty}
                onSaved={(k) => { setTarget({ kind: 'existing', key: k }); refresh(); }}
                onDeleted={() => { setTarget(null); setDirty(false); refresh(); }}
                onCopy={(k) => setCopy({ key: k, mode: 'single' })} onCancelNew={() => { setTarget(null); setDirty(false); }} />
            ) : (
              <section className="card wf-pane wf-placeholder">
                <div className="empty">
                  <span className="wf-placeholder-icon" aria-hidden><IconAlert size={16} /></span>
                  <p>{appId ? 'Select a combination, or create a new one.' : 'Choose an application first.'}</p>
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      {top === 'user' && <section className="card"><div className="card-bar"><h2>Where is a user used</h2></div><div className="tab-body"><WhereUsedPanel appId={appId} onOpen={(k) => { setAppId(k.appId); setFilter(emptyKey(k.appId)); search(k.appId, emptyKey(k.appId)); open(k); }} /></div></section>}
      {top === 'mass' && <section className="card"><div className="card-bar"><h2>Mass agent change</h2></div><div className="tab-body"><MassAgentPanel appId={appId} cfg={cfg} /></div></section>}
      {top === 'log' && <section className="card"><div className="card-bar"><h2>Change History</h2></div><div className="tab-body">{appId ? <LogPanel key={appId} appId={appId} cfg={cfg} /> : <p className="muted">Choose an application first.</p>}</div></section>}

      {pending && (
        <ConfirmDialog title="Discard unsaved changes?" confirmText="Discard" danger onCancel={() => setPending(null)} onConfirm={() => { const fn = pending; setPending(null); setDirty(false); fn(); }}>
          <p>Note : Before action kindly save the data otherwise modified data will be lost.</p>
        </ConfirmDialog>
      )}
      {delKey && !delForce && (
        <ConfirmDialog title="Delete this combination?" confirmText="Delete" danger busy={delBusy} onCancel={() => setDelKey(null)} onConfirm={() => removeGroup(false)}>
          <p><strong>{keyText(delKey)}</strong></p>
          <p>It will be deleted corresponding details of Level Definition, Agent and View visibility also. It will be Updated in SAP. Do you want to continue?</p>
          <p>This happens immediately and is recorded in the change log. Requests of this combination that start afterwards fail until a definition exists again.</p>
        </ConfirmDialog>
      )}
      {delKey && delForce && (
        <ConfirmDialog title="Requests are still running" confirmText="Delete anyway" danger busy={delBusy} onCancel={() => { setDelKey(null); setDelForce(''); }} onConfirm={() => removeGroup(true)}>
          <p>{delForce}</p>
        </ConfirmDialog>
      )}
      {copy && <CopyDialog source={copy.key} cfg={cfg} mode={copy.mode} onClose={() => setCopy(null)} onDone={(k) => { setCopy(null); refresh(); if (k) open(k); }} />}
    </div>
  );
}
