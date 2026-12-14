'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BomApiError, BomCreateResult, BomF4Name, createBom, getBomF4 } from '@/lib/bomApi';
import { IconArrowRight, IconChevronDown, IconX } from '../icons';
import ErrorModal from '../setup/ErrorModal';
import SuccessModal from '../setup/SuccessModal';
import BomF4Field from './BomF4Field';

interface Key { material: string; plant: string; usage: string; extMatlGroup: string; brand: string }
const REQUIRED: { key: keyof Key; label: string }[] = [
  { key: 'material', label: 'Material' }, { key: 'plant', label: 'Plant' }, { key: 'usage', label: 'Usage' },
];

// Plant and usage lists are small and the same for everyone: read once, then reused for every description lookup
const listCache = new Map<BomF4Name, Promise<{ value: string; label: string }[]>>();
function cachedList(name: 'plant' | 'usage') {
  let p = listCache.get(name);
  if (!p) {
    p = getBomF4(name);
    p.catch(() => listCache.delete(name));
    listCache.set(name, p);
  }
  return p;
}

/** Description of a code that was typed or picked (from the same F4 list, looked up after a short pause; empty when the list does not have it) */
function useCodeText(name: BomF4Name, code: string, plant = ''): string {
  const [text, setText] = useState('');
  useEffect(() => {
    const c = code.trim().toUpperCase().replace(/^0+(?=.)/, '');
    if (!c) { setText(''); return undefined; }
    let alive = true;
    const t = window.setTimeout(() => {
      const list = name === 'material' ? getBomF4('material', { material: c, plant }) : cachedList(name as 'plant' | 'usage');
      list
        .then((rows) => { if (alive) setText(rows.find((o) => o.value.toUpperCase().replace(/^0+(?=.)/, '') === c)?.label ?? ''); })
        .catch(() => { if (alive) setText(''); });
    }, 400);
    return () => { alive = false; window.clearTimeout(t); };
  }, [name, code, plant]);
  return text;
}

/** The description beside a code field: filled in from the list, not typed, and without a label of its own */
function DescField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="field bom-desc-field">
      {/* an invisible label keeps the box level with the code input beside it */}
      <span className="field-label" aria-hidden style={{ visibility: 'hidden' }}>&nbsp;</span>
      <input id={id} value={value} readOnly tabIndex={-1} aria-readonly="true" aria-label={label} />
    </div>
  );
}

/** Step 2: key data of a new BOM request as a form: header material, plant, BOM usage (each with its description beside it) and the optional external material group */
export default function BomNew() {
  const router = useRouter();
  const [d, setD] = useState<Key>({ material: '', plant: '', usage: '', extMatlGroup: '', brand: '' });
  const [tried, setTried] = useState(false);
  // the card can be folded away; the entered values stay as chips and can be edited again
  const [open, setOpen] = useState(true);
  const set = (k: keyof Key) => (v: string) => setD((x) => ({ ...x, [k]: v }));
  const missing = (k: keyof Key) => !d[k].trim();
  const done = REQUIRED.filter((f) => !missing(f.key)).length;
  const err = (k: keyof Key) => (tried && REQUIRED.some((f) => f.key === k) && missing(k) ? `${REQUIRED.find((f) => f.key === k)!.label} is required` : undefined);
  // A row chosen in an F4 list fills its description at once; a typed code is looked up in the list instead
  const [picked, setPicked] = useState<Partial<Record<'material' | 'plant' | 'usage', { code: string; text: string }>>>({});
  const pick = (k: 'material' | 'plant' | 'usage') => (code: string, text: string) => setPicked((p) => ({ ...p, [k]: { code, text } }));
  const looked = {
    material: useCodeText('material', d.material, d.plant.trim()),
    plant: useCodeText('plant', d.plant),
    usage: useCodeText('usage', d.usage),
  };
  const descOf = (k: 'material' | 'plant' | 'usage') => (picked[k] && picked[k]!.code === d[k] ? picked[k]!.text : looked[k]);

  const summary = [
    d.material.trim() && `Material ${d.material.trim()}`, d.plant.trim() && `Plant ${d.plant.trim()}`, d.usage.trim() && `Usage ${d.usage.trim()}`,
    d.extMatlGroup.trim() && `Ext. Material Group ${d.extMatlGroup.trim()}`, d.brand.trim() && `Brand ${d.brand.trim()}`,
  ].filter(Boolean) as string[];

  // SAP's answer: an error opens the error dialog (the form stays as it is), a success opens the confirmation, and OK goes on to the next page
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  // SAP's information message (a question to confirm): No closes it, Yes will call SAP again (the call is added later)
  const [ask, setAsk] = useState('');
  const [created, setCreated] = useState<BomCreateResult | null>(null);

  async function create() {
    setTried(true);
    if (done < REQUIRED.length || busy) return;
    setBusy(true);
    try {
      const r = await createBom({ material: d.material, plant: d.plant, usage: d.usage });
      // the hub names the kind of message: created -> confirmation, information question -> Yes / No, error -> error dialog
      if (r.ok) setCreated(r);
      else if (r.kind === 'question') setAsk(r.message);
      else setFailure(r.message);
    } catch (e) {
      setFailure(e instanceof BomApiError ? e.message : 'The BOM could not be created.');
    } finally { setBusy(false); }
  }

  function confirmYes() {
    setAsk('');
    // TODO: the call for "Yes" (create the alternative SAP asked about) is not defined yet - for now Yes only closes the dialog and nothing is created
  }

  function next() {
    if (!created) return;
    const q = new URLSearchParams({ material: created.material || d.material.trim(), plant: created.plant || d.plant.trim(), usage: created.usage || d.usage.trim(), alternative: created.alternative });
    router.push(`/master/bom/details?${q.toString()}`);
  }

  return (
    <>
      <section className={`card nr-card ${open ? '' : 'bom-find-collapsed'}`}>
        <div className="section-head">
          <span className="section-num" aria-hidden>2</span>
          <div className="section-head-text">
            <h3>
              <button type="button" className="bom-find-toggle" aria-expanded={open} aria-controls="bom-new-form" onClick={() => setOpen((o) => !o)}>
                New BOM request: key data
                <span className={`bom-chevron ${open ? '' : 'is-closed'}`} aria-hidden><IconChevronDown size={16} /></span>
                <span className="sr-only">{open ? ' – collapse' : ' – expand to change the key data'}</span>
              </button>
            </h3>
            {!open && (
              <p className="bom-summary">
                {summary.length ? summary.map((t) => <span key={t} className="pill">{t}</span>) : <span className="muted">No key data entered</span>}
              </p>
            )}
          </div>
        </div>
        <div id="bom-new-form" hidden={!open}>
          <div className="bom-form">
            <div className="bom-form-row">
              <BomF4Field id="k-material" label="Material" value={d.material} onChange={set('material')} required error={err('material')}
                load={() => getBomF4('material', { plant: d.plant })} onPick={pick('material')} />
              <DescField id="k-material-desc" label="Material Desc." value={descOf('material')} />
            </div>
            <div className="bom-form-row">
              <BomF4Field id="k-plant" label="Plant" value={d.plant} onChange={set('plant')} required error={err('plant')}
                load={() => getBomF4('plant')} onPick={pick('plant')} />
              <DescField id="k-plant-desc" label="Plant Desc." value={descOf('plant')} />
            </div>
            <div className="bom-form-row">
              <BomF4Field id="k-usage" label="Usage" value={d.usage} onChange={set('usage')} required error={err('usage')}
                load={() => getBomF4('usage')} onPick={pick('usage')} />
              <DescField id="k-usage-desc" label="Usage Desc." value={descOf('usage')} />
            </div>
            <div className="bom-form-row">
              <div className="field">
                <label htmlFor="k-extwg" className="field-label">Ext. Material Group</label>
                <input id="k-extwg" value={d.extMatlGroup} onChange={(e) => set('extMatlGroup')(e.target.value.toUpperCase())} spellCheck={false} autoComplete="off" maxLength={18} />
              </div>
            </div>
            <div className="bom-form-row">
              <div className="field">
                <label htmlFor="k-brand" className="field-label">Brand</label>
                <input id="k-brand" value={d.brand} onChange={(e) => set('brand')(e.target.value)} spellCheck={false} autoComplete="off" maxLength={10} />
              </div>
            </div>
            <div className="bom-form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => router.push('/master/bom/search')}><IconX size={14} /> Cancel</button>
              <button type="button" className="btn btn-primary" onClick={() => void create()} disabled={busy}>{busy ? 'Creating…' : <>Create <IconArrowRight size={15} /></>}</button>
            </div>
          </div>
          {tried && done < REQUIRED.length && <div className="alert alert-error" role="alert"><p>Fill Material, Plant, Usage first.</p></div>}
        </div>
      </section>
      {ask && <ErrorModal title={/already exist/i.test(ask) ? 'BOM already exists' : ''} icon="info" message={ask} onYes={confirmYes} onClose={() => setAsk('')} />}
      {failure && <ErrorModal title="BOM couldn't be created" icon="error" message={failure} onClose={() => setFailure('')} />}
      {created && <SuccessModal title="BOM created" message={created.message || (created.alternative ? `Alternative ${created.alternative} was created.` : 'The BOM was created.')} onClose={next} />}
    </>
  );
}
