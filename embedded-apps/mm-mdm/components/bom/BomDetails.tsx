'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconBom } from '../icons';
import { getBomF4 } from '@/lib/bomApi';
import BomF4Field from './BomF4Field';
import BomItems from './BomItems';
import ErrorModal from '../setup/ErrorModal';
import { useCodeText } from './useCodeText';

/** A value shown as a read-only box under its label */
function ReadField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} value={value} readOnly aria-readonly="true" className="bom-read" />
    </div>
  );
}

/** The description beside a code: a read-only box without a label of its own, level with the code box */
function ReadDesc({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="field bom-desc-field">
      <span className="field-label" aria-hidden style={{ visibility: 'hidden' }}>&nbsp;</span>
      <input id={id} value={value} readOnly tabIndex={-1} aria-readonly="true" aria-label={label} />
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
  // the lookups are only used for a description the Create screen did not hand over
  const materialLooked = useCodeText('material', get('materialDesc') ? '' : material, plant);
  const plantLooked = useCodeText('plant', get('plantDesc') ? '' : plant);
  const usageLooked = useCodeText('usage', get('usageDesc') ? '' : usage);
  const materialDesc = get('materialDesc') || materialLooked;
  const plantDesc = get('plantDesc') || plantLooked;
  const usageDesc = get('usageDesc') || usageLooked;

  const [f, setF] = useState({ techType: 'M', altText: '', validFrom: todayIso(), validTo: '9999-12-31', baseQty: '1.000', baseUnit: '', bomStatus: '01' });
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
      <div className="bom-details-grid">
        <div>
          <h4 className="bom-basic-title">Basic Data</h4>
          <div className="bom-form">
            <div className="bom-form-row">
              <ReadField id="d-material" label="Material" value={material} />
              <ReadDesc id="d-material-desc" label="Material description" value={materialDesc} />
            </div>
            <div className="bom-form-row">
              <ReadField id="d-plant" label="Plant" value={plant} />
              <ReadDesc id="d-plant-desc" label="Plant description" value={plantDesc} />
            </div>
            <div className="bom-form-row">
              <ReadField id="d-usage" label="Usage" value={usage} />
              <ReadDesc id="d-usage-desc" label="Usage description" value={usageDesc} />
            </div>
            <div className="bom-form-row bom-form-row-pair">
              <ReadField id="d-alternative" label="Alternative" value={alternative} />
              <ReadField id="d-extwg" label="Ext. Material Group" value={extMatlGroup} />
            </div>
          </div>
        </div>
        <div>
          <h4 className="bom-basic-title bom-title-ghost" aria-hidden>Basic Data</h4>
          <div className="bom-form">
            <div className="bom-form-row bom-form-row-short">
              <div className="bom-short-f4"><BomF4Field id="d-techtype" showAll label="Tech type" value={f.techType} onChange={set('techType')} hideDescSearch load={async () => TECH_TYPES} /></div>
              <ReadDesc id="d-techtype-desc" label="Tech type description" value={TECH_TYPES.find((t) => t.value === f.techType.trim().toUpperCase())?.label ?? ''} />
            </div>
            <div className="bom-form-row bom-form-row-wide">
              <EditField id="d-alttext" label="Alt text" value={f.altText} onChange={set('altText')} error={need(f.altText)} required maxLength={40} />
            </div>
            <div className="bom-form-row bom-form-row-even">
              <DateField id="d-validfrom" label="Valid From" value={f.validFrom} onChange={set('validFrom')} />
              <DateField id="d-validto" label="Valid To" value={f.validTo} onChange={set('validTo')} />
            </div>
          </div>
        </div>
      </div>
      <div className="bom-details-grid bom-details-grid-qty">
        <div>
          <h4 className="bom-basic-title">Quantity/Status</h4>
          <div className="bom-form">
            <div className="bom-qty-row">
              <EditField id="d-baseqty" label="Base quantity" value={f.baseQty} onChange={set('baseQty')} error={need(f.baseQty)} required align="right" maxLength={14} />
              <div className="bom-unit-field">
                <BomF4Field id="d-baseunit" showAll label="UOM" required error={need(f.baseUnit)} value={f.baseUnit} onChange={set('baseUnit')} hideDescSearch columns={['UOM', 'External UOM', 'Description']} load={() => getBomF4('uom', { material })} />
              </div>
            </div>
          </div>

        </div>
        <div>
          <h4 className="bom-basic-title bom-title-ghost" aria-hidden>Quantity/Status</h4>
          <div className="bom-form">
            <div className="bom-qty-row">
              <div className="bom-short-f4"><BomF4Field id="d-bomstatus" showAll label="BOM status" value={f.bomStatus} onChange={set('bomStatus')} hideDescSearch load={async () => BOM_STATUSES} /></div>
            </div>
          </div>
        </div>
      </div>
      <h4 className="bom-basic-title bom-basic-title-next">General</h4>
      <BomItems plant={plant} />
      <div className="bom-submit-row">
        <button type="button" className="btn btn-primary" onClick={submit}>Submit</button>
      </div>
      {msg && <ErrorModal icon={msg.error ? 'error' : 'info'} title={msg.title} message={msg.text} onClose={() => setMsg(null)} />}
      <p className="muted small bom-details-note">These boxes are not saved yet: the SAP call for this step is not defined.</p>
    </section>
  );
}
