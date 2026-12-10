'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMdm } from '@/lib/store';
import { IconArrowRight, IconBom, IconX } from '../icons';
import BomField from './BomField';
import BomSteps from './BomSteps';

interface Key { material: string; plant: string; usage: string; extMatlGroup: string }
const REQUIRED: { key: keyof Key; label: string }[] = [
  { key: 'material', label: 'Material' }, { key: 'plant', label: 'Plant' }, { key: 'usage', label: 'Usage' },
];

/** Step 2: key data of a new BOM request: header material, plant, BOM usage and (optional) external material group */
export default function BomNew() {
  const router = useRouter();
  const { notify } = useMdm();
  const [d, setD] = useState<Key>({ material: '', plant: '', usage: '', extMatlGroup: '' });
  const [tried, setTried] = useState(false);
  const set = (k: keyof Key) => (v: string) => setD((x) => ({ ...x, [k]: v }));
  const missing = (k: keyof Key) => !d[k].trim();
  const done = REQUIRED.filter((f) => !missing(f.key)).length;
  const err = (k: keyof Key) => (tried && REQUIRED.some((f) => f.key === k) && missing(k) ? `${REQUIRED.find((f) => f.key === k)!.label} is required` : undefined);
  const pct = (done / REQUIRED.length) * 100;

  function create() {
    setTried(true);
    if (done < REQUIRED.length) return;
    // The BOM details step (components and quantities) comes with the SAP service
    notify('warning', 'The BOM details step is not available yet. Nothing was created.');
  }

  return (
    <>
      <BomSteps current={2} />
      <section className="card nr-card">
        <div className="section-head">
          <span className="section-num" aria-hidden>2</span>
          <div className="section-head-text">
            <h3>New BOM request: key data</h3>
            <p className="muted">Choose the header material, the plant and the BOM usage. Type a code, or press F4 / the search button to pick from the list.</p>
          </div>
          <span className={`section-badge ${done === REQUIRED.length ? 'is-done' : ''}`}>
            {done === REQUIRED.length ? 'Complete' : `${done} of ${REQUIRED.length}`}
            <span className="section-badge-bar"><span style={{ width: `${pct}%` }} /></span>
          </span>
        </div>
        <div className="grid-form bom-grid-3">
          <BomField id="k-material" label="Material" tech="MATNR" value={d.material} onChange={set('material')} required error={err('material')} placeholder="Header material of the BOM" />
          <BomField id="k-plant" label="Plant" tech="WERKS" value={d.plant} onChange={set('plant')} required error={err('plant')} help="WERKS" />
          <BomField id="k-usage" label="Usage" tech="STLAN" value={d.usage} onChange={set('usage')} required error={err('usage')} help="STLAN" />
          <BomField id="k-extwg" label="Ext. matl group" tech="EXTWG" value={d.extMatlGroup} onChange={set('extMatlGroup')} help="EXTWG" />
        </div>
        {tried && done < REQUIRED.length && <div className="alert alert-error" role="alert"><p>Fill Material, Plant, Usage first.</p></div>}
        <div className="bom-actions">
          <span className="muted small bom-actions-note"><IconBom size={14} /> The BOM details (components and quantities) follow in the next step.</span>
          <span className="bom-actions-btns">
            <button type="button" className="btn btn-ghost" onClick={() => router.push('/master/bom/search')}><IconX size={14} /> Cancel</button>
            <button type="button" className="btn btn-primary" onClick={create}>Create <IconArrowRight size={15} /></button>
          </span>
        </div>
      </section>
    </>
  );
}
