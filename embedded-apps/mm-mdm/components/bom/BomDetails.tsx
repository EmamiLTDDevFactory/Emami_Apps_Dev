'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconBom } from '../icons';
import { getBomF4 } from '@/lib/bomApi';
import BomF4Field from './BomF4Field';
import BomItems from './BomItems';
import ErrorModal from '../setup/ErrorModal';
import { BOM_DESC_INPUT, BOM_TITLE, BOM_TITLE_SM } from '@/lib/bomStyles';

/** The two columns of the details page and the sizes of the boxes in them (every box, typed, F4 or read-only, has the same height, font and width) */
const GRID = [
  'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-[28px] max-w-[900px] max-[980px]:grid-cols-[minmax(0,1fr)]',
  '[&_.field>input]:!h-[28px] [&_.field>input]:!text-[11.5px] [&_.field>input]:!px-[8px] [&_.field>input]:!py-0 [&_.field>input]:!rounded-[8px]',
  '[&_.field>input[readonly]]:!bg-[var(--subtle)] [&_.field>input[readonly]]:!text-[color:var(--ink-2)] [&_.field>input[readonly]]:cursor-default',
  '[&_.field_.field-label]:!text-[10.5px] [&_.field_.field-label]:!mb-[3px]',
  '[&_.vh-row_.vh-input]:!h-[28px] [&_.vh-row_.vh-input_input]:!h-[28px] [&_.vh-row_.vh-input_input]:!text-[11.5px] [&_.vh-row_.vh-input_input]:![font-family:inherit] [&_.vh-row_.vh-input_input]:!px-[8px]',
  '[&_.vh-row_.vh-btn]:!w-[28px] [&_.vh-field]:!m-0',
].join(' ');
const FORM = 'grid gap-[8px]';
const ROW = 'grid items-start gap-[10px]';
const ROW_DEFAULT = `${ROW} grid-cols-[minmax(80px,110px)_minmax(0,1fr)]`;
const ROW_WIDE = `${ROW} grid-cols-[minmax(0,1fr)]`;
const ROW_EVEN = `${ROW} grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`;
const ROW_PAIR = `${ROW} grid-cols-[minmax(80px,110px)_minmax(80px,110px)]`;
const ROW_SHORT = `${ROW} grid-cols-[76px_minmax(0,1fr)]`;
/** A one- or two-character F4 box (Tech type, BOM status) */
const SHORT_F4 = 'w-[76px] [&_.vh-field_.vh-row]:!w-[76px] [&_.vh-field_.vh-row_.vh-input]:!w-[76px]';
/** Base quantity and UOM (and BOM status) on one line: each is a column with a label line of one fixed height, then a 28px box; an error text does not push the others */
const QTY_ROW = [
  'grid grid-cols-[110px_110px] items-start gap-[14px]',
  '[&>*]:!flex [&>*]:!flex-col [&>*]:!m-0 [&>*]:!p-0 [&>*]:!min-w-0 [&>*]:relative',
  '[&_.err]:!absolute [&_.err]:!top-full [&_.err]:!left-0 [&_.err]:!w-[220px] [&_.err]:!mt-[2px]',
  '[&_.field>.field-label.field-label]:!block [&_.field>.field-label.field-label]:!h-[16px] [&_.field>.field-label.field-label]:!leading-[16px] [&_.field>.field-label.field-label]:!mt-0 [&_.field>.field-label.field-label]:!mb-[4px] [&_.field>.field-label.field-label]:!text-[10.5px]',
  '[&_.vh-field_.field-label.field-label]:!block [&_.vh-field_.field-label.field-label]:!h-[16px] [&_.vh-field_.field-label.field-label]:!leading-[16px] [&_.vh-field_.field-label.field-label]:!mt-0 [&_.vh-field_.field-label.field-label]:!mb-[4px] [&_.vh-field_.field-label.field-label]:!text-[10.5px]',
  '[&_.vh-row]:!w-[110px] [&_.vh-row]:!m-0 [&_.vh-row_.vh-input]:!w-[110px] [&_.vh-row_.vh-input]:!m-0',
].join(' ');

/** A value shown as a read-only box under its label */
function ReadField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} value={value} readOnly aria-readonly="true" className="focus:!shadow-none focus:!border-[color:var(--line)]" />
    </div>
  );
}

/** The description beside a code: a read-only box without a label of its own, level with the code box */
function ReadDesc({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="field">
      <span className="field-label" aria-hidden style={{ visibility: 'hidden' }}>&nbsp;</span>
      <input id={id} className={BOM_DESC_INPUT} value={value} readOnly tabIndex={-1} aria-readonly="true" aria-label={label} />
    </div>
  );
}

/** Technical types of a BOM (the fixed values of the SAP field): a blank code is a simple BOM */
const TECH_TYPES = [{ value: '', label: 'Simple BOM' }, { value: 'V', label: 'Variant BOM' }, { value: 'M', label: 'Multiple BOM' }];

/** BOM statuses (code and description) */
const BOM_STATUSES = [{ value: '01', label: 'Active' }, { value: '02', label: 'Inactive' }, { value: '03', label: 'Active with history requirement' }];

const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** A date box (shown by the browser in the user's own format) */
function DateField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} max="9999-12-31" />
    </div>
  );
}

/** A box the user fills in */
function EditField({ id, label, value, onChange, required, maxLength, align, error }: {
  id: string; label: string; value: string; onChange: (v: string) => void; required?: boolean; maxLength?: number; align?: 'right'; error?: string;
}) {
  return (
    <div className={`field ${error ? 'field-error' : ''}`}>
      <label htmlFor={id} className="field-label">{label}{required && <span className="req">*</span>}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} spellCheck={false} autoComplete="off" style={align ? { textAlign: align } : undefined} />
      {error && <small className="err">{error}</small>}
    </div>
  );
}

/**
 * Step 3 of a new BOM: BOM details, laid out like the SAP screen (Basic Data | Quantity/Long text and Additional data). The material, plant, alternative,
 * usage and external material group, with the descriptions, come from the Create screen (in the address); a description that was not passed is looked up
 * from the same lists. The other boxes are for the user to fill in: they are not saved anywhere yet (no SAP call for this step exists yet).
 */
export default function BomDetails() {
  const q = useSearchParams();
  const get = (k: string) => (q.get(k) ?? '').trim();
  const material = get('material'), plant = get('plant'), usage = get('usage'), alternative = get('alternative'), extMatlGroup = get('extMatlGroup');
  const materialDesc = get('materialDesc');
  const plantDesc = get('plantDesc');
  const usageDesc = get('usageDesc');

  const [f, setF] = useState({ techType: 'M', altText: '', comment: '', validFrom: todayIso(), validTo: '9999-12-31', baseQty: '1.000', baseUnit: '', bomStatus: '01' });
  const [tried, setTried] = useState(false);
  const need = (v: string) => (tried && !v.trim() ? 'Required' : '');
  const [msg, setMsg] = useState<{ text: string; title: string; error?: boolean } | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  function submit() {
    setTried(true);
    const missing = [!f.altText.trim() && 'Alt text', !f.baseQty.trim() && 'Base quantity', !f.baseUnit.trim() && 'UOM'].filter(Boolean);
    if (missing.length) setMsg({ title: 'Please fill in the required fields', text: missing.join(', '), error: true });
    else setMsg({ title: '', text: 'Submit is not connected to SAP yet: the SAP call for this step is not defined.' });
  }

  return (
    <section className="card nr-card">
      <div className="section-head">
        <span className="section-num" aria-hidden><IconBom size={15} /></span>
        <div className="section-head-text">
          <h3>BOM details</h3>
        </div>
      </div>
      <div className={GRID}>
        <div>
          <h4 className={BOM_TITLE_SM}>Basic Data</h4>
          <div className={FORM}>
            <div className={ROW_DEFAULT}>
              <ReadField id="d-material" label="Material" value={material} />
              <ReadDesc id="d-material-desc" label="Material description" value={materialDesc} />
            </div>
            <div className={ROW_DEFAULT}>
              <ReadField id="d-plant" label="Plant" value={plant} />
              <ReadDesc id="d-plant-desc" label="Plant description" value={plantDesc} />
            </div>
            <div className={ROW_DEFAULT}>
              <ReadField id="d-usage" label="Usage" value={usage} />
              <ReadDesc id="d-usage-desc" label="Usage description" value={usageDesc} />
            </div>
            <div className={ROW_PAIR}>
              <ReadField id="d-alternative" label="Alternative" value={alternative} />
              <ReadField id="d-extwg" label="Ext. Material Group" value={extMatlGroup} />
            </div>
          </div>
        </div>
        <div>
          <h4 className={`${BOM_TITLE_SM} invisible`} aria-hidden>Basic Data</h4>
          <div className={FORM}>
            <div className={ROW_SHORT}>
              <div className={SHORT_F4}><BomF4Field id="d-techtype" showAll label="Tech type" value={f.techType} onChange={set('techType')} hideDescSearch load={async () => TECH_TYPES} /></div>
              <ReadDesc id="d-techtype-desc" label="Tech type description" value={TECH_TYPES.find((t) => t.value === f.techType.trim().toUpperCase())?.label ?? ''} />
            </div>
            <div className={ROW_WIDE}>
              <EditField id="d-alttext" label="Alt text" value={f.altText} onChange={set('altText')} error={need(f.altText)} required maxLength={40} />
            </div>
            <div className={ROW_EVEN}>
              <DateField id="d-validfrom" label="Valid From" value={f.validFrom} onChange={set('validFrom')} />
              <DateField id="d-validto" label="Valid To" value={f.validTo} onChange={set('validTo')} />
            </div>
          </div>
        </div>
      </div>
      <div className={`${GRID} mt-[20px]`}>
        <div>
          <h4 className={BOM_TITLE_SM}>Quantity/Status</h4>
          <div className={FORM}>
            <div className={QTY_ROW}>
              <EditField id="d-baseqty" label="Base quantity" value={f.baseQty} onChange={set('baseQty')} error={need(f.baseQty)} required align="right" maxLength={14} />
              <div>
                <BomF4Field id="d-baseunit" showAll label="UOM" required error={need(f.baseUnit)} value={f.baseUnit} onChange={set('baseUnit')} hideDescSearch columns={['UOM', 'External UOM', 'Description']} load={() => getBomF4('uom', { material })} />
              </div>
            </div>
          </div>

        </div>
        <div>
          <h4 className={`${BOM_TITLE_SM} invisible`} aria-hidden>Quantity/Status</h4>
          <div className={FORM}>
            <div className={QTY_ROW}>
              <div className={SHORT_F4}><BomF4Field id="d-bomstatus" showAll label="BOM status" value={f.bomStatus} onChange={set('bomStatus')} hideDescSearch load={async () => BOM_STATUSES} /></div>
            </div>
          </div>
        </div>
      </div>
      <h4 className={`${BOM_TITLE} !mt-[26px]`}>General</h4>
      <BomItems plant={plant} />
      <div className="flex items-end justify-between gap-[16px] max-w-[900px] mt-[14px]">
        <div className="field w-1/2 [&_label.field-label]:!text-[10.5px]">
          <label htmlFor="d-comment" className="field-label">Comment</label>
          <textarea id="d-comment" className="w-full !text-[12px] [font-family:inherit] !px-[10px] !py-[8px] !border-[color:var(--line)] !rounded-[8px] !bg-white text-[color:var(--ink)] focus:outline-none focus:!border-[color:var(--accent)]" rows={3} value={f.comment} onChange={(e) => set('comment')(e.target.value)} maxLength={500} spellCheck />
        </div>
        <div className="flex justify-end">
          <button type="button" className="btn btn-primary !h-[34px] !text-[13px] !px-[22px] !py-0" onClick={submit}>Submit</button>
        </div>
      </div>
      {msg && <ErrorModal icon={msg.error ? 'error' : 'info'} title={msg.title} message={msg.text} onClose={() => setMsg(null)} />}
      <p className="muted small !mt-[14px]">These boxes are not saved yet: the SAP call for this step is not defined.</p>
    </section>
  );
}
