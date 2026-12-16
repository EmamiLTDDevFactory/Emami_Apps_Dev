'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BomApiError, BomCreateResult, createBom, getBomF4 } from '@/lib/bomApi';
import { IconArrowRight, IconChevronDown, IconX } from '../icons';
import ErrorModal from '../setup/ErrorModal';
import SuccessModal from '../setup/SuccessModal';
import { BOM_DESC_INPUT, BOM_FIND_TOGGLE, BOM_SUMMARY, bomChevron, bomCollapsed } from '@/lib/bomStyles';
import BomF4Field from './BomF4Field';

/** A form row: the code on the left, its description beside it (one pair per row) */
const FORM_ROW = 'grid grid-cols-[minmax(200px,290px)_minmax(0,1fr)] items-start gap-[14px] max-[640px]:grid-cols-1';
/** The boxes of the form (also the search box of the F4 pop-up that opens from it) */
const FORM = 'grid gap-[10px] max-w-[780px] [&_.field>input]:!h-[34px] [&_.field>input]:!text-[13px] [&_.field>input]:!px-[10px] [&_.field>input]:!py-0';

interface Key { material: string; plant: string; usage: string; extMatlGroup: string; brand: string }
const REQUIRED: { key: keyof Key; label: string }[] = [
  { key: 'material', label: 'Material' }, { key: 'plant', label: 'Plant' }, { key: 'usage', label: 'Usage' },
];

/** The description beside a code field: filled in from the list, not typed, and without a label of its own */
function DescField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="field">
      {/* an invisible label keeps the box level with the code input beside it */}
      <span className="field-label" aria-hidden style={{ visibility: 'hidden' }}>&nbsp;</span>
      <input id={id} className={BOM_DESC_INPUT} value={value} readOnly tabIndex={-1} aria-readonly="true" aria-label={label} />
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
  // A row chosen in an F4 list fills its description at once; a typed code has no description (SAP is asked only when F4 is pressed, not while typing)
  const [picked, setPicked] = useState<Partial<Record<'material' | 'plant' | 'usage', { code: string; text: string }>>>({});
  const pick = (k: 'material' | 'plant' | 'usage') => (code: string, text: string) => setPicked((p) => ({ ...p, [k]: { code, text } }));
  const descOf = (k: 'material' | 'plant' | 'usage') => (picked[k] && picked[k]!.code === d[k] ? picked[k]!.text : '');

  const summary = [
    d.material.trim() && `Material ${d.material.trim()}`, d.plant.trim() && `Plant ${d.plant.trim()}`, d.usage.trim() && `Usage ${d.usage.trim()}`,
    d.extMatlGroup.trim() && `Ext. Material Group ${d.extMatlGroup.trim()}`, d.brand.trim() && `Brand ${d.brand.trim()}`,
  ].filter(Boolean) as string[];

  // SAP's answer: an error opens the error dialog (the form stays as it is), a success opens the confirmation, and OK goes on to the next page
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  // SAP's information message (a question to confirm): No closes it, Yes will call SAP again (the call is added later)
  const [ask, setAsk] = useState<BomCreateResult | null>(null);
  const [created, setCreated] = useState<BomCreateResult | null>(null);

  async function create() {
    setTried(true);
    if (done < REQUIRED.length || busy) return;
    setBusy(true);
    try {
      const r = await createBom({ material: d.material, plant: d.plant, usage: d.usage });
      // the hub names the kind of message: created -> confirmation, information question -> Yes / No, error -> error dialog
      if (r.ok) setCreated(r);
      else if (r.kind === 'question') setAsk(r);
      else setFailure(r.message);
    } catch (e) {
      setFailure(e instanceof BomApiError ? e.message : 'The BOM could not be created.');
    } finally { setBusy(false); }
  }

  // The details page opens with what was chosen here: material, plant, usage (with their descriptions), the alternative and the external material group
  function openDetails(r: BomCreateResult) {
    const q = new URLSearchParams({
      material: r.material || d.material.trim(), plant: r.plant || d.plant.trim(), usage: r.usage || d.usage.trim(), alternative: r.alternative,
      materialDesc: descOf('material'), plantDesc: descOf('plant'), usageDesc: descOf('usage'), extMatlGroup: d.extMatlGroup.trim(),
    });
    router.push(`/master/bom/details?${q.toString()}`);
  }

  // Yes on SAP's question goes on to the details page of that alternative. The call that makes SAP create it comes later (not defined yet), so nothing is created here.
  function confirmYes() {
    const r = ask;
    setAsk(null);
    if (r) openDetails(r);
  }

  function next() {
    if (created) openDetails(created);
  }

  return (
    <>
      <section className={`card nr-card${bomCollapsed(open)}`}>
        <div className="section-head">
          <span className="section-num" aria-hidden>2</span>
          <div className="section-head-text">
            <h3>
              <button type="button" className={BOM_FIND_TOGGLE} aria-expanded={open} aria-controls="bom-new-form" onClick={() => setOpen((o) => !o)}>
                New BOM request: key data
                <span className={bomChevron(open)} aria-hidden><IconChevronDown size={16} /></span>
                <span className="sr-only">{open ? ' – collapse' : ' – expand to change the key data'}</span>
              </button>
            </h3>
            {!open && (
              <p className={BOM_SUMMARY}>
                {summary.length ? summary.map((t) => <span key={t} className="pill">{t}</span>) : <span className="muted">No key data entered</span>}
              </p>
            )}
          </div>
        </div>
        <div id="bom-new-form" hidden={!open}>
          <div className={FORM}>
            <div className={FORM_ROW}>
              <BomF4Field showAll id="k-material" label="Material" value={d.material} onChange={set('material')} required error={err('material')}
                load={() => getBomF4('material', { plant: d.plant })} onPick={pick('material')} />
              <DescField id="k-material-desc" label="Material Desc." value={descOf('material')} />
            </div>
            <div className={FORM_ROW}>
              <BomF4Field showAll id="k-plant" label="Plant" value={d.plant} onChange={set('plant')} required error={err('plant')}
                load={() => getBomF4('plant')} onPick={pick('plant')} />
              <DescField id="k-plant-desc" label="Plant Desc." value={descOf('plant')} />
            </div>
            <div className={FORM_ROW}>
              <BomF4Field showAll id="k-usage" label="Usage" value={d.usage} onChange={set('usage')} required error={err('usage')}
                load={() => getBomF4('usage')} onPick={pick('usage')} />
              <DescField id="k-usage-desc" label="Usage Desc." value={descOf('usage')} />
            </div>
            <div className={FORM_ROW}>
              <div className="field">
                <label htmlFor="k-extwg" className="field-label">Ext. Material Group</label>
                <input id="k-extwg" value={d.extMatlGroup} onChange={(e) => set('extMatlGroup')(e.target.value.toUpperCase())} spellCheck={false} autoComplete="off" maxLength={18} />
              </div>
            </div>
            <div className={FORM_ROW}>
              <div className="field">
                <label htmlFor="k-brand" className="field-label">Brand</label>
                <input id="k-brand" value={d.brand} onChange={(e) => set('brand')(e.target.value)} spellCheck={false} autoComplete="off" maxLength={10} />
              </div>
            </div>
            <div className="flex items-center gap-[8px] pt-[4px]">
              <button type="button" className="btn btn-ghost !h-[34px] !text-[13px] !px-[16px] !py-0" onClick={() => router.push('/master/bom/search')}><IconX size={14} /> Cancel</button>
              <button type="button" className="btn btn-primary !h-[34px] !text-[13px] !px-[16px] !py-0" onClick={() => void create()} disabled={busy}>{busy ? 'Creating…' : <>Create <IconArrowRight size={15} /></>}</button>
            </div>
          </div>
          {tried && done < REQUIRED.length && <div className="alert alert-error" role="alert"><p>Fill Material, Plant, Usage first.</p></div>}
        </div>
      </section>
      {ask && <ErrorModal title={/already exist/i.test(ask.message) ? 'BOM already exists' : ''} icon="info" message={ask.message} onYes={confirmYes} onClose={() => setAsk(null)} />}
      {failure && <ErrorModal title="BOM couldn't be created" icon="error" message={failure} onClose={() => setFailure('')} />}
      {created && <SuccessModal title="BOM created" message={created.message || (created.alternative ? `Alternative ${created.alternative} was created.` : 'The BOM was created.')} onClose={next} />}
    </>
  );
}
