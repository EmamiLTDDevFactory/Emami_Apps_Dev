'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconBom } from '../icons';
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

/** A box the user fills in */
function EditField({ id, label, value, onChange, required, maxLength, align }: {
  id: string; label: string; value: string; onChange: (v: string) => void; required?: boolean; maxLength?: number; align?: 'right';
}) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}{required && <span className="req">*</span>}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} spellCheck={false} autoComplete="off" style={align ? { textAlign: align } : undefined} />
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

  const [f, setF] = useState({ bomGroup: '', bomText: '', altText: '', baseQty: '', baseUnit: '', bomStatus: '', authGroup: '', labOffice: '', size: '' });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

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
              <ReadField id="d-alternative" label="Alternative" value={alternative} />
            </div>
            <div className="bom-form-row">
              <ReadField id="d-usage" label="Usage" value={usage} />
              <ReadDesc id="d-usage-desc" label="Usage description" value={usageDesc} />
            </div>
            <div className="bom-form-row">
              <ReadField id="d-techtype" label="Tech type" value="" />
              <ReadDesc id="d-techtype-desc" label="Tech type description" value="Simple BOM" />
            </div>
            <div className="bom-form-row">
              <EditField id="d-bomgroup" label="BOM group" value={f.bomGroup} onChange={set('bomGroup')} maxLength={3} />
            </div>
            <div className="bom-form-row bom-form-row-wide">
              <EditField id="d-bomtext" label="BOM text" value={f.bomText} onChange={set('bomText')} maxLength={40} />
            </div>
            <div className="bom-form-row bom-form-row-wide">
              <EditField id="d-alttext" label="Alt text" value={f.altText} onChange={set('altText')} maxLength={40} />
            </div>
            <div className="bom-form-row">
              <ReadField id="d-extwg" label="Ext. Material Group" value={extMatlGroup} />
              <ReadDesc id="d-extwg-desc" label="Ext. Material Group description" value="" />
            </div>
          </div>
        </div>

        <div>
          <h4 className="bom-basic-title">Quantity/Long text</h4>
          <div className="bom-form">
            <div className="bom-form-row">
              <EditField id="d-baseqty" label="Base quantity" value={f.baseQty} onChange={set('baseQty')} required align="right" maxLength={14} />
              <div className="field bom-unit-field">
                <span className="field-label" aria-hidden style={{ visibility: 'hidden' }}>&nbsp;</span>
                <input id="d-baseunit" value={f.baseUnit} onChange={(e) => set('baseUnit')(e.target.value.toUpperCase())} maxLength={3} aria-label="Unit of the base quantity" spellCheck={false} autoComplete="off" />
              </div>
            </div>
            <div className="bom-form-row">
              <EditField id="d-bomstatus" label="BOM status" value={f.bomStatus} onChange={set('bomStatus')} maxLength={2} />
            </div>
            <div className="bom-form-row">
              <EditField id="d-authgroup" label="Auth. group" value={f.authGroup} onChange={set('authGroup')} maxLength={4} />
            </div>
          </div>

          <h4 className="bom-basic-title bom-basic-title-next">Additional data</h4>
          <div className="bom-form">
            <div className="bom-form-row">
              <EditField id="d-lab" label="Lab/Office" value={f.labOffice} onChange={set('labOffice')} maxLength={3} />
              <ReadDesc id="d-lab-desc" label="Lab/Office description" value="" />
            </div>
            <div className="bom-form-row bom-form-row-wide">
              <EditField id="d-size" label="Size/dimensions" value={f.size} onChange={set('size')} maxLength={32} />
            </div>
          </div>
        </div>
      </div>
      <p className="muted small bom-details-note">These boxes are not saved yet: the SAP call for this step is not defined.</p>
    </section>
  );
}
