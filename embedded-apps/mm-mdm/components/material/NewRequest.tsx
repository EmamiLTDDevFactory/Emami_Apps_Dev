'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMdm } from '@/lib/store';
import { FieldKey, MaterialData } from '@/lib/types';
import { DESCRIPTION_MAX, KEY_FIELDS, KEY_FIELD_BY_KEY, LONG_TEXT_MAX, KeyFieldDef } from '@/lib/keyFields';
import { VIEWS } from '@/lib/materialViews';
import { ALL_SAP_VIEWS, SAP_VIEWS_OF, buildBindings, fromBackend, knownFields, toPatch } from '@/lib/mmMap';
import {
  DuplicateHit, buildDescription, checkDuplicates, saveRequest, startRequest, submitRequest,
} from '@/lib/mmApi';
import { useValueHelp } from '@/lib/mmValueHelp';
import { hierarchyText } from '@/lib/valueHelps';
import { fetchDescRules, fetchDivVertical, fetchVertSorg, fetchVsorgDc } from '@/lib/phApi';
import { vhText } from '@/lib/mmValueHelp';
import { LongTextField, ProductHierarchyField, ValueHelpField } from '../ValueHelp';
import SuccessModal from '../setup/SuccessModal';
import KeyField from './KeyField';
import { ErrorState } from '../ui';
import {
  IconAlert, IconArrowRight, IconBuilding, IconChart, IconCheck, IconDoc, IconSearch, IconSparkle, IconTag, IconTruck,
} from '../icons';

const emptyData = (): MaterialData => {
  const d = { materialNumber: '' } as MaterialData;
  for (const f of KEY_FIELDS) d[f.key] = '';
  d.industrySector = 'F';           // fixed: every material is created in industry sector F
  return d;
};

/** Fields the description builder asks for (main / sub / sub-sub group of the old description tool) */
const GROUPS = [
  { key: 'mainGroup', label: 'Main group', tech: 'MGRP', name: 'MGRP' },
  { key: 'subGroup', label: 'Sub group', tech: 'SGRP', name: 'SGRP' },
  { key: 'subSubGroup', label: 'Sub-sub group', tech: 'SSGR', name: 'SSGR' },
] as const;
type GroupKey = (typeof GROUPS)[number]['key'];

export default function NewRequest() {
  const router = useRouter();
  const { sessionState, sessionError, retrySession, notify, refreshInbox } = useMdm();

  const [data, setData] = useState<MaterialData>(emptyData);
  const [groups, setGroups] = useState<Record<GroupKey, string>>({ mainGroup: '', subGroup: '', subSubGroup: '' });
  const [mfrPart, setMfrPart] = useState('');
  const [selectedViews, setSelectedViews] = useState<Set<string>>(() => new Set(VIEWS.map((v) => v.id)));
  const [dups, setDups] = useState<DuplicateHit[] | null>(null);
  const [dupAck, setDupAck] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState('');
  const [busy, setBusy] = useState<'' | 'dup' | 'desc' | 'draft' | 'submit'>('');
  const [success, setSuccess] = useState<{ title: string; message?: string; transId: string } | null>(null);
  const [tried, setTried] = useState(false);
  // Maintained in Master maintenance: business verticals of a division, and the starting text of the description per vertical
  const [divMap, setDivMap] = useState<Record<string, string[]>>({});
  const [descRules, setDescRules] = useState<Record<string, string[]>>({});
  const [divLoaded, setDivLoaded] = useState(false);
  const [sorgMap, setSorgMap] = useState<Record<string, string[]>>({});
  const [sorgLoaded, setSorgLoaded] = useState(false);
  const [dcMap, setDcMap] = useState<Record<string, string[]>>({});
  const [dcLoaded, setDcLoaded] = useState(false);
  const [prefixSel, setPrefixSel] = useState('');
  useEffect(() => {
    fetchDivVertical().then((r) => {
      const m: Record<string, string[]> = {};
      for (const x of r.rows) (m[x.division] ??= []).push(x.vertical);
      setDivMap(m); setDivLoaded(true);
    }).catch(() => undefined);
    fetchVertSorg().then((r) => {
      const m: Record<string, string[]> = {};
      for (const x of r.rows) (m[x.vertical] ??= []).push(x.salesOrg);
      setSorgMap(m); setSorgLoaded(true);
    }).catch(() => undefined);
    fetchVsorgDc().then((r) => {
      const m: Record<string, string[]> = {};
      for (const x of r.rows) (m[`${x.vertical}|${x.salesOrg}`] ??= []).push(x.distChan);
      setDcMap(m); setDcLoaded(true);
    }).catch(() => undefined);
    fetchDescRules().then((r) => {
      const m: Record<string, string[]> = {};
      for (const x of r.rows) (m[x.vertical] ??= []).push(x.prefix);
      setDescRules(m);
    }).catch(() => undefined);
  }, []);
  const rulePrefixes = descRules[data.businessVertical] ?? [];
  // The start of the description is fixed by the rule of the business vertical: the user types the rest
  const prefix = rulePrefixes.includes(prefixSel) ? prefixSel : rulePrefixes[0] ?? '';
  const lead = prefix ? `${prefix}${/[\s\-/]$/.test(prefix) ? '' : ' '}` : '';
  const startsWithLead = (t: string) => !!lead && t.toUpperCase().startsWith(lead.toUpperCase());
  const descRest = lead ? (startsWithLead(data.description) ? data.description.slice(lead.length) : '') : data.description;
  const prevLead = useRef('');
  useEffect(() => {
    // vertical (or prefix) changed: swap the old fixed start for the new one, keeping what the user typed
    const old = prevLead.current;
    prevLead.current = lead;
    if (old === lead) return;
    const cur = data.description;
    const body = old && cur.toUpperCase().startsWith(old.toUpperCase()) ? cur.slice(old.length) : cur;
    const next = lead ? (body.trim() ? `${lead}${body.trim()}`.slice(0, DESCRIPTION_MAX) : '') : body;
    if (next !== cur) set('description', next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead]);
  const startsOk = (text: string) => !rulePrefixes.length || rulePrefixes.some((p) => text.replace(/\s+/g, ' ').trim().toUpperCase().startsWith(p));

  // Any change to the description or type invalidates the last duplicate check
  useEffect(() => { setDups(null); setDupAck(false); }, [data.description, data.materialType]);

  function set(k: FieldKey, v: string) {
    setData((d) => {
      const next: MaterialData = { ...d, [k]: v };
      // A dependent list is no longer valid when its parent changes
      if (k === 'materialType') next.materialGroup = '';    // the material groups follow the material type
      if (k === 'plant') { next.storageLocation = ''; next.warehouseNo = ''; next.storageType = ''; }
      if (k === 'salesOrg') next.distChannel = '';
      if (k === 'warehouseNo') next.storageType = '';
      return next;
    });
    setErrors((e) => { const { [k]: _gone, ...rest } = e; return rest; });
  }

  // Product hierarchy is mandatory only for FERT
  const isReq = (k: FieldKey) => !!KEY_FIELD_BY_KEY[k]?.required || (k === 'prodHierarchy' && data.materialType === 'FERT');
  const required = KEY_FIELDS.filter((f) => isReq(f.key));
  const missing = (k: FieldKey) => !data[k]?.trim();
  const complete = required.every((f) => !missing(f.key));
  const fieldMsg = (k: FieldKey) => errors[k] ?? (tried && isReq(k) && missing(k) ? `${KEY_FIELD_BY_KEY[k]!.label} is required` : undefined);

  async function runDuplicates(): Promise<DuplicateHit[] | null> {
    setBusy('dup');
    try {
      const hits = await checkDuplicates(data.description.trim(), data.materialType);
      setDups(hits);
      return hits;
    } catch (e) {
      setGeneral(e instanceof Error ? e.message : 'The duplicate check failed.');
      return null;
    } finally { setBusy(''); }
  }

  async function build() {
    setBusy('desc');
    setGeneral('');
    try {
      const r = await buildDescription({ ...groups, description: data.description.trim(), manufacturerPart: mfrPart.trim() });
      set('description', lead && !startsWithLead(r.text) ? `${lead}${r.text}`.slice(0, DESCRIPTION_MAX) : r.text);
      if (r.truncated) notify('warning', `The description was shortened to ${DESCRIPTION_MAX} characters`);
    } catch (e) {
      setGeneral(e instanceof Error ? e.message : 'The description could not be built.');
    } finally { setBusy(''); }
  }

  async function start(submitNow: boolean) {
    setTried(true);
    setGeneral('');
    if (!complete) {
      setGeneral('Complete the required key data first.');
      return;
    }
    if (!startsOk(data.description)) {
      setErrors((e) => ({ ...e, description: `For business vertical ${data.businessVertical} the description must start with ${rulePrefixes.map((p) => `"${p}"`).join(' or ')}` }));
      setGeneral('The material description does not follow the rule of the business vertical.');
      return;
    }
    const hits = dups ?? (await runDuplicates());
    if (hits === null) return;
    if (hits.length && !dupAck) { setGeneral('Possible duplicates found. Review them and confirm before continuing.'); return; }

    setBusy(submitNow ? 'submit' : 'draft');
    let transId = '';
    try {
      const views = ALL_SAP_VIEWS.filter((sv) => VIEWS.some((v) => selectedViews.has(v.id) && SAP_VIEWS_OF[v.id].includes(sv)));
      const started = await startRequest({
        materialType: data.materialType, industrySector: 'F', description: data.description.trim(), businessVertical: data.businessVertical || undefined,
        mainGroup: groups.mainGroup, subGroup: groups.subGroup, subSubGroup: groups.subSubGroup, manufacturerPart: mfrPart.trim(),
        plant: data.plant, storageLocation: data.storageLocation, salesOrg: data.salesOrg, distributionChannel: data.distChannel, views, draft: true,
      });
      transId = started.header.transId;
      // The start call carries the org data and the description; the rest of the key data is written to the new request
      const b = buildBindings(knownFields(started.data));
      const flat = fromBackend(started.data, b, started.header.objValue);
      for (const k of ['materialGroup', 'division', 'businessVertical', 'scheme', 'prodHierarchy', 'longText'] as const) if (data[k]) flat[k] = data[k];
      const patch = toPatch(flat, started.data, b);
      const hasWork = Object.keys(patch.single).length > 0 || Object.keys(patch.multi).length > 0;
      if (submitNow) {
        await submitRequest(transId, patch);
        void refreshInbox();
        setSuccess({ title: 'Request submitted', message: `Request ${transId} submitted for approval`, transId });
      } else {
        if (hasWork) await saveRequest(transId, patch);
        notify('success', `Draft ${transId} saved`);
        void refreshInbox();
        router.push(`/master/material/requests/view?id=${encodeURIComponent(transId)}`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'The request could not be saved.';
      if (transId) {
        // The request exists as a draft: continue on its page where SAP's messages are mapped to fields
        notify('error', `Request ${transId} was created as a draft, but: ${msg}`);
        router.push(`/master/material/requests/view?id=${encodeURIComponent(transId)}`);
      } else setGeneral(msg);
    } finally { setBusy(''); }
  }

  const kf = (key: FieldKey) => {
    const def = KEY_FIELD_BY_KEY[key] as KeyFieldDef;
    return <KeyField def={def} data={data} onChange={(v) => set(key, v)} error={fieldMsg(key)} />;
  };

  const descLen = data.description.length;
  const fieldOk = (k: FieldKey) => !missing(k);
  const doneCount = required.filter((f) => fieldOk(f.key)).length;
  const pct = Math.round((doneCount / required.length) * 100);
  const hierarchy = data.prodHierarchy ? hierarchyText(data.prodHierarchy).split(' › ') : [];
  const typeText = data.materialType ? vhText('MTART', {}, data.materialType) : '';
  const sectionProgress = (section: 'key' | 'org') => {
    const req = required.filter((f) => f.section === section);
    return { done: req.filter((f) => fieldOk(f.key)).length, total: req.length };
  };
  const keyP = sectionProgress('key');
  const orgP = sectionProgress('org');
  const steps = [
    { n: 1, label: 'Request type', done: true },
    { n: 2, label: 'Key data', done: keyP.done === keyP.total, p: keyP },
    { n: 3, label: 'Organizational data', done: orgP.done === orgP.total, p: orgP },
  ];
  const current = steps.find((s) => !s.done)?.n ?? 4;
  const goTo = (n: number) => document.getElementById(`sec-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (sessionState === 'error') {
    return <section className="card"><ErrorState title="Material master is not available" message={sessionError} onRetry={retrySession} /></section>;
  }

  return (
    <>
      <section className="home-banner nr-banner">
        <div className="home-banner-text">
          <p className="eyebrow"><IconSparkle size={13} /> MC · Create material</p>
          <h2>New material request</h2>
          <p>Fill in the key and organizational data and submit. SAP routes the request through its approval workflow; the material views are maintained by the levels it assigns.</p>
        </div>
        <ol className="nr-steps" aria-label="Steps">
          {steps.map((s) => (
            <li key={s.n} className={s.done ? 'done' : s.n === current ? 'current' : ''}>
              <button type="button" onClick={() => goTo(s.n)}>
                <span className="nr-step-dot" aria-hidden>{s.done ? <IconCheck size={13} /> : s.n}</span>
                <span className="nr-step-text">
                  <strong>{s.label}</strong>
                  <small>{s.done ? 'Complete' : s.p ? `${s.p.done} of ${s.p.total} required` : 'To do'}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <div className="nr-layout">
        <div className="new-request">
          <section className="card nr-card" id="sec-1">
            <SectionHead n={1} title="Request type" text="This screen creates a new material. To change or extend a posted material, pick it in Material master data." done />
            <div className="ref-box">
              <span className="muted small">Change (MX) and extension (ME) start from a posted material: </span>
              <Link href="/master/material/data" className="btn btn-sm">Open posted materials <IconArrowRight size={14} /></Link>
            </div>
          </section>

          <section className="card nr-card" id="sec-2">
            <SectionHead n={2} title="Material creation: key data" text="Type a code, or press F4 / the search button to pick from the list. Every list is read from SAP." progress={keyP} />
            <FieldGroup icon={<IconTag size={14} />} title="Classification">
              <div className="grid-form key-grid">
                {kf('materialType')}
                <KeyField def={KEY_FIELD_BY_KEY.industrySector as KeyFieldDef} data={data} onChange={() => undefined} readOnlyValue />
                {kf('materialGroup')}
                {kf('division')}
              </div>
            </FieldGroup>
            <FieldGroup icon={<IconChart size={14} />} title="Commercial">
              <div className="grid-form key-grid">
                <VerticalPick value={data.businessVertical} division={data.division} map={divMap} mapsLoaded={divLoaded} onChange={(v) => set('businessVertical', v)} />
                {kf('scheme')}
                <ProductHierarchyField id="k-prodHierarchy" value={data.prodHierarchy} onChange={(v) => set('prodHierarchy', v)} error={fieldMsg('prodHierarchy')} required={isReq('prodHierarchy')} />
              </div>
            </FieldGroup>
            <FieldGroup icon={<IconDoc size={14} />} title="Description" last>
              <details className="desc-builder">
                <summary>Build the description from the group hierarchy</summary>
                <div className="grid-form key-grid">
                  <GroupPick def={GROUPS[0]} value={groups.mainGroup} params={{}} enabled onChange={(v) => setGroups({ mainGroup: v, subGroup: '', subSubGroup: '' })} />
                  <GroupPick def={GROUPS[1]} value={groups.subGroup} params={{ mainGroup: groups.mainGroup }} enabled={!!groups.mainGroup} onChange={(v) => setGroups((g) => ({ ...g, subGroup: v, subSubGroup: '' }))} />
                  <GroupPick def={GROUPS[2]} value={groups.subSubGroup} params={{ mainGroup: groups.mainGroup, subGroup: groups.subGroup }} enabled={!!groups.subGroup} onChange={(v) => setGroups((g) => ({ ...g, subSubGroup: v }))} />
                  <label className="field">
                    <span className="field-label">Manufacturer part</span>
                    <input id="k-mfrPart" value={mfrPart} onChange={(e) => setMfrPart(e.target.value)} maxLength={40} />
                  </label>
                </div>
                <button type="button" className="btn btn-sm" onClick={() => void build()} disabled={busy === 'desc'}>{busy === 'desc' ? 'Building…' : 'Build description'}</button>
              </details>
              <div className="grid-form key-grid">
                <div className={`field field-wide ${fieldMsg('description') ? 'field-error' : ''}`}>
                  <label htmlFor="k-description" className="field-label">
                    Material description<span className="req">*</span><span className="tech">MAKTX</span>
                  </label>
                  <div className="desc-input">
                    {rulePrefixes.length > 1 && (
                      <select aria-label="Description starts with" value={prefix} onChange={(e) => setPrefixSel(e.target.value)} style={{ maxWidth: 180 }}>
                        {rulePrefixes.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    )}
                    {rulePrefixes.length === 1 && <span className="pill pill-accent" title="Fixed by the description rule of the business vertical">{lead}</span>}
                    <input
                      id="k-description"
                      value={descRest}
                      maxLength={Math.max(0, DESCRIPTION_MAX - lead.length)}
                      onChange={(e) => set('description', lead ? (e.target.value.trim() ? `${lead}${e.target.value}` : '') : e.target.value)}
                      placeholder={lead ? 'rest of the description' : 'e.g. GLOWRA COLD CREAM 100ML'}
                      aria-invalid={!!fieldMsg('description')}
                    />
                    <span className={`desc-count ${descLen >= DESCRIPTION_MAX ? 'desc-full' : ''}`}>{descLen}/{DESCRIPTION_MAX}</span>
                  </div>
                  <span className="desc-meter" aria-hidden><span style={{ width: `${(descLen / DESCRIPTION_MAX) * 100}%` }} /></span>
                  {rulePrefixes.length > 0 && <small className="muted">The start is fixed by the rule of the business vertical: {rulePrefixes.join(' / ')}</small>}
                  {fieldMsg('description') && <small className="err">{fieldMsg('description')}</small>}
                </div>
                <LongTextField value={data.longText} onChange={(v) => set('longText', v)} max={LONG_TEXT_MAX} error={fieldMsg('longText')} />
              </div>
              <div className="dup-row">
                <button type="button" className="btn" onClick={() => void runDuplicates()} disabled={!data.description.trim() || busy === 'dup'}><IconSearch size={15} /> {busy === 'dup' ? 'Checking…' : 'Check duplicates'}</button>
                {dups && dups.length === 0 && <span className="pill pill-ok"><IconCheck size={13} /> No duplicates found</span>}
                {!dups && data.description.trim() && <span className="muted small">Runs automatically when you proceed.</span>}
              </div>
              {dups && dups.length > 0 && (
                <div className="alert alert-warn dup-alert">
                  <p><IconAlert size={15} /> <strong>{dups.length} possible duplicate{dups.length > 1 ? 's' : ''}</strong> found by SAP</p>
                  <ul className="dup-cards">
                    {dups.map((d) => (
                      <li key={d.matnr}>
                        <span className="dup-score" style={{ ['--s' as string]: d.score }}>{d.score}%</span>
                        <span className="dup-text">
                          <strong>{d.description}</strong>
                          <small className="muted"><span className="matno">{d.matnr.replace(/^0+/, '')}</span>{d.materialType && ` · ${d.materialType}`}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <label className="check">
                    <input type="checkbox" checked={dupAck} onChange={(e) => setDupAck(e.target.checked)} />
                    I have checked these and this is a different material
                  </label>
                </div>
              )}
            </FieldGroup>
          </section>

          <section className="card nr-card" id="sec-3">
            <SectionHead n={3} title="Organizational data" text="Storage location and warehouse follow the plant; the channel follows the sales org." progress={orgP} />
            <FieldGroup icon={<IconBuilding size={14} />} title="Plant and storage">
              <div className="grid-form key-grid">
                {kf('plant')}
                {kf('storageLocation')}
                {kf('warehouseNo')}
                {kf('storageType')}
              </div>
            </FieldGroup>
            <FieldGroup icon={<IconTruck size={14} />} title="Sales" last>
              <div className="grid-form key-grid">
                <SalesOrgPick value={data.salesOrg} vertical={data.businessVertical} map={sorgMap} mapsLoaded={sorgLoaded} onChange={(v) => set('salesOrg', v)} />
                <DistChannelPick value={data.distChannel} vertical={data.businessVertical} salesOrg={data.salesOrg} map={dcMap} mapsLoaded={dcLoaded} onChange={(v) => set('distChannel', v)} />
              </div>
            </FieldGroup>
          </section>

          {/* every view of the material stays part of the request: no selection on this screen */}
          {general && (
            <div className="alert alert-error" role="alert"><p>{general}</p></div>
          )}
        </div>

        <aside className="nr-side" aria-label="Request summary">
          <section className="card summary-card">
            <div className="progress">
              <span className={`ring ${complete ? 'ring-done' : ''}`} style={{ ['--p' as string]: pct }} aria-hidden>
                <span>{complete ? <IconCheck size={18} /> : `${pct}%`}</span>
              </span>
              <span>
                <strong>{complete ? 'Ready to submit' : 'Complete the key data'}</strong>
                <small className="muted">{doneCount} of {required.length} required fields done</small>
              </span>
            </div>

            <ul className="checklist">
              {required.map((f) => {
                const ok = fieldOk(f.key);
                return (
                  <li key={f.key} className={ok ? 'done' : ''}>
                    <button type="button" onClick={() => document.getElementById(`k-${f.key}`)?.focus()}>
                      <span className="tick" aria-hidden>{ok && <IconCheck size={11} />}</span>
                      {f.label}
                      <span className="sr-only">{ok ? ' – done' : ' – open'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="preview">
              <span className="preview-label">Preview</span>
              <p className="preview-desc">{data.description.trim() || <span className="muted">Material description</span>}</p>
              <div className="preview-chips">
                {data.materialType && <span className="pill pill-accent">{data.materialType}{typeText && ` · ${typeText}`}</span>}
                {data.materialGroup && <span className="pill">MG {data.materialGroup}</span>}
                {data.division && <span className="pill">Div {data.division}</span>}
                {data.plant && <span className="pill">Plant {data.plant}</span>}
                {data.salesOrg && <span className="pill">{data.salesOrg}{data.distChannel && ` / ${data.distChannel}`}</span>}
              </div>
              {hierarchy.length > 1 && <p className="preview-ph">{hierarchy.join(' › ')}</p>}
            </div>

            <div className="side-actions">
              <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => void start(true)} disabled={!complete || !!busy}>
                {busy === 'submit' ? 'Submitting…' : 'Submit for approval'} <IconArrowRight size={16} />
              </button>
              <div className="side-actions-row">
                <button type="button" className="btn" onClick={() => void start(false)} disabled={!complete || !!busy}>{busy === 'draft' ? 'Saving…' : 'Save as draft'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => router.push('/master/material')}>Cancel</button>
              </div>
            </div>
          </section>
        </aside>
      </div>

      {success && (
        <SuccessModal
          title={success.title}
          message={success.message}
          onClose={() => { const id = success.transId; setSuccess(null); router.push(`/master/material/requests/view?id=${encodeURIComponent(id)}`); }}
        />
      )}
    </>
  );
}

/**
 * Business vertical of the division: the verticals maintained for the division (Master maintenance); one is chosen for you,
 * several are offered, none maintained = every business vertical.
 */
function VerticalPick({ value, division, map, mapsLoaded, onChange }: { value: string; division: string; map: Record<string, string[]>; mapsLoaded: boolean; onChange: (v: string) => void }) {
  const vh = useValueHelp('ZBUS_GRP', {}, true, 'verticals');
  const mapped = division ? map[division] ?? [] : [];
 
  const options = mapped.length ? vh.options.filter((o) => mapped.includes(o.value)) : [];
  const only = mapped.length && options.length === 1 ? options[0].value : '';
  useEffect(() => {
    if (!vh.options.length) return;
    if (only && value !== only) onChange(only);
    else if (value && !options.some((o) => o.value === value)) onChange('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [division, only, vh.options.length, mapped.join(',')]);
  const unmapped = !!division && !mapped.length && mapsLoaded;
  const hint = !division ? 'Choose the division first' : vh.loading ? 'Loading the list from SAP…' : vh.error || (unmapped ? 'Please map Division to Business Verticle' : options.length === 0 ? 'No business vertical available' : undefined);
  return (
    <>
      <ValueHelpField
        id="k-businessVertical"
        label="Business vertical"
        tech="ZBUSINESS"
        value={value}
        options={options}
        onChange={onChange}
        disabled={!division || vh.loading || !!vh.error || options.length === 0}
        disabledHint={hint}
      />
      {unmapped && <small className="err" role="alert">Please map Division to Business Verticle</small>}
    </>
  );
}

/**
 * Sales organization of the business vertical: the ones maintained for the vertical (Master maintenance); one is chosen for you,
 * several are offered as a list. A vertical without a mapping leaves the field blank with a message; no vertical = every sales org.
 */
function SalesOrgPick({ value, vertical, map, mapsLoaded, onChange }: { value: string; vertical: string; map: Record<string, string[]>; mapsLoaded: boolean; onChange: (v: string) => void }) {
  const vh = useValueHelp('VKORG', {}, true);
  const mapped = vertical ? map[vertical] ?? [] : [];
  const unmapped = !!vertical && !mapped.length && mapsLoaded;
  const options = !vertical ? vh.options : mapped.length ? vh.options.filter((o) => mapped.includes(o.value)) : [];
  const only = vertical && mapped.length && options.length === 1 ? options[0].value : '';
  useEffect(() => {
    if (!vh.options.length) return;
    if (only && value !== only) onChange(only);
    else if (value && !options.some((o) => o.value === value)) onChange('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical, only, vh.options.length, mapped.join(','), mapsLoaded]);
  const hint = vh.loading ? 'Loading the list from SAP…' : vh.error || (unmapped ? 'Please map Business Verticle to Sales Org' : options.length === 0 ? 'No sales organization available' : undefined);
  return (
    <>
      <ValueHelpField
        id="k-salesOrg"
        label="Sales org"
        tech="VKORG"
        required
        value={value}
        options={options}
        onChange={onChange}
        disabled={vh.loading || !!vh.error || options.length === 0}
        disabledHint={hint}
      />
      {unmapped && <small className="err" role="alert">Please map Business Verticle to Sales Org</small>}
    </>
  );
}

/**
 * Distribution channel of the sales org of the business vertical (Master maintenance): one is chosen for you, several are offered.
 * A pair without a mapping leaves the field blank with a message; without a business vertical the channels of the sales org (SAP) show.
 */
function DistChannelPick({ value, vertical, salesOrg, map, mapsLoaded, onChange }: { value: string; vertical: string; salesOrg: string; map: Record<string, string[]>; mapsLoaded: boolean; onChange: (v: string) => void }) {
  const vh = useValueHelp('VTWEG', { vkorg: salesOrg }, !!salesOrg);
  const mapped = vertical && salesOrg ? map[`${vertical}|${salesOrg}`] ?? [] : [];
  const unmapped = !!vertical && !!salesOrg && !mapped.length && mapsLoaded;
  const options = !vertical ? vh.options : mapped.length ? vh.options.filter((o) => mapped.includes(o.value)) : [];
  const only = vertical && mapped.length && options.length === 1 ? options[0].value : '';
  useEffect(() => {
    if (!salesOrg || !vh.options.length) return;
    if (only && value !== only) onChange(only);
    else if (value && !options.some((o) => o.value === value)) onChange('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical, salesOrg, only, vh.options.length, mapped.join(','), mapsLoaded]);
  const hint = !salesOrg ? 'Choose a sales org first' : vh.loading ? 'Loading the list from SAP…' : vh.error || (unmapped ? 'Please map Sales Org to Distribution Channel' : options.length === 0 ? 'No distribution channel available' : undefined);
  return (
    <>
      <ValueHelpField
        id="k-distChannel"
        label="Distr. channel"
        tech="VTWEG"
        required
        value={value}
        options={options}
        onChange={onChange}
        disabled={!salesOrg || vh.loading || !!vh.error || options.length === 0}
        disabledHint={hint}
      />
      {unmapped && <small className="err" role="alert">Please map Sales Org to Distribution Channel</small>}
    </>
  );
}

function GroupPick({ def, value, params, enabled, onChange }: {
  def: (typeof GROUPS)[number]; value: string; params: Record<string, string>; enabled: boolean; onChange: (v: string) => void;
}) {
  const vh = useValueHelp(def.name, params, enabled);
  return (
    <ValueHelpField
      id={`k-${def.key}`}
      label={def.label}
      tech={def.tech}
      value={value}
      options={vh.options}
      onChange={onChange}
      disabled={!enabled || vh.loading || !!vh.error || vh.options.length === 0}
      disabledHint={!enabled ? 'Choose the level above first' : vh.loading ? 'Loading the list from SAP…' : vh.error || (vh.options.length === 0 ? 'SAP returned no values' : undefined)}
    />
  );
}

function SectionHead({ n, title, text, progress, done }: { n: number; title: string; text?: string; progress?: { done: number; total: number }; done?: boolean }) {
  const complete = done ?? (progress ? progress.done === progress.total : false);
  return (
    <div className="section-head">
      <span className={`section-num ${complete ? 'section-num-done' : ''}`} aria-hidden>{complete ? <IconCheck size={15} /> : n}</span>
      <div className="section-head-text">
        <h3>{title}</h3>
        {text && <p className="muted">{text}</p>}
      </div>
      {progress && (
        <span className={`section-badge ${complete ? 'is-done' : ''}`}>
          {complete ? 'Complete' : `${progress.done} of ${progress.total}`}
          <span className="section-badge-bar"><span style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} /></span>
        </span>
      )}
    </div>
  );
}

function FieldGroup({ icon, title, children, last }: { icon: React.ReactNode; title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className={`fgroup ${last ? 'fgroup-last' : ''}`}>
      <div className="fgroup-head"><span className="fgroup-icon" aria-hidden>{icon}</span>{title}</div>
      {children}
    </div>
  );
}
