'use client';

import { useEffect, useState } from 'react';
import { getBomF4 } from '@/lib/bomApi';
import { IconCheck, IconX } from '../icons';
import BomF4Field from './BomF4Field';

interface Item {
  id: number; selected: boolean; item: number; itemCat: string; component: string; compDesc: string; quantity: string; scrap: string;
  text1: string; text2: string; production: boolean; sparePart: string; costing: string; bulk: boolean; storageLoc: string;
}

const newItem = (n: number): Item => ({ id: n, selected: false, item: n * 10, itemCat: 'L', component: '', compDesc: '', quantity: '', scrap: '0.00', text1: '', text2: '', production: true, sparePart: '', costing: '', bulk: false, storageLoc: '' });
const FIRST_ROWS = 10;
const DETAIL_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" />
  </svg>
);

/** One row of the items table; the component description comes by itself once a component is typed or picked */
function ItemRow({ it, plant, onChange, onDetail }: { it: Item; plant: string; onChange: (p: Partial<Item>) => void; onDetail: () => void }) {
  // the description comes from the F4 list (the row that was picked); a typed code has none and nothing is asked from SAP while typing
  const desc = it.compDesc;
  return (
    <tr className={it.selected ? 'bom-item-selected' : undefined}>
      <td className="bom-item-check"><input type="checkbox" checked={it.selected} onChange={(e) => onChange({ selected: e.target.checked })} aria-label={`Select item ${it.item}`} /></td>
      <td><button type="button" className="bom-item-detail" onClick={onDetail} disabled={!it.component.trim()} aria-label={`Details of item ${it.item}`} title={it.component.trim() ? 'Details' : 'Select a component first'}>{DETAIL_ICON}</button></td>
      <td>{it.item}</td>
      <td className="bom-item-cat">
        <BomF4Field id={`i-cat-${it.id}`} showAll label="Item Category" compact value={it.itemCat} onChange={(v) => onChange({ itemCat: v })} hideDescSearch load={() => getBomF4('itemcat')} />
      </td>
      <td className="bom-item-comp">
        <BomF4Field id={`i-comp-${it.id}`} showAll label="Component" compact value={it.component} onChange={(v) => onChange({ component: v, compDesc: '' })} onPick={(_v, l) => onChange({ compDesc: l })} hideDescSearch
          load={() => getBomF4('component', { plant })} />
      </td>
      <td className="bom-item-desc" title={desc}>{desc}</td>
      <td><input className="bom-item-input bom-item-num" value={it.quantity} onChange={(e) => onChange({ quantity: e.target.value.replace(/[^0-9.,]/g, '') })} aria-label={`Quantity of item ${it.item}`} inputMode="decimal" maxLength={14} /></td>
      <td><input className="bom-item-input bom-item-num" value={it.scrap} onChange={(e) => onChange({ scrap: e.target.value.replace(/[^0-9.,]/g, '') })} aria-label={`Component scrap of item ${it.item}`} inputMode="decimal" maxLength={7} /></td>
    </tr>
  );
}

/** Status / long text of one item (opened with the Detail icon) */
function ItemDialog({ it, onOk, onCancel }: { it: Item; onOk: (p: Partial<Item>) => void; onCancel: () => void }) {
  const [d, setD] = useState({ text1: it.text1, text2: it.text2, sparePart: it.sparePart, costing: it.costing, bulk: it.bulk, storageLoc: it.storageLoc });
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onCancel(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="su-success-overlay" role="presentation" onClick={onCancel}>
      <div className="bom-item-dialog" role="dialog" aria-modal="true" aria-label={`Item ${it.item}`} onClick={(e) => e.stopPropagation()}>
        <div className="bom-item-dialog-head">
          <h4 className="bom-basic-title">Status/Long Text</h4>
          <h4 className="bom-basic-title">Item {it.item}</h4>
        </div>
        <div className="bom-item-dialog-body">
          <h5 className="bom-item-sub">Item Text</h5>
          <div className="field">
            <label htmlFor="id-text1" className="field-label">Item Text 1</label>
            <input id="id-text1" value={d.text1} onChange={(e) => setD({ ...d, text1: e.target.value })} maxLength={40} autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="id-text2" className="field-label">Item Text 2</label>
            <input id="id-text2" value={d.text2} onChange={(e) => setD({ ...d, text2: e.target.value })} maxLength={40} autoComplete="off" />
          </div>
          <h5 className="bom-item-sub">Item Status</h5>
          <label className="bom-item-tick">
            <input type="checkbox" checked disabled readOnly /> Production Relevant
          </label>
                    <div className="bom-item-short-row">
            <BomF4Field id="id-spare" showAll label="Spare Part Indicator" value={d.sparePart} onChange={(v) => setD({ ...d, sparePart: v })} hideDescSearch load={() => getBomF4('sparepart')} />
            <BomF4Field id="id-costing" showAll label="Costing Relevancy" value={d.costing} onChange={(v) => setD({ ...d, costing: v })} hideDescSearch load={() => getBomF4('costrel')} />
          </div>
          <h5 className="bom-item-sub">Additional Data</h5>
          <div className="bom-item-additional">
            <label className="bom-item-tick">
              <input type="checkbox" checked={d.bulk} onChange={(e) => setD({ ...d, bulk: e.target.checked })} /> Bulk Material
            </label>
            <div className="bom-item-short"><BomF4Field id="id-storage" showAll label="Prod. Storage Location" value={d.storageLoc} onChange={(v) => setD({ ...d, storageLoc: v })} hideDescSearch load={() => getBomF4('storloc')} /></div>
          </div>
        </div>
        <div className="bom-item-dialog-actions">
          <button type="button" className="bom-item-ok" onClick={() => onOk(d)} aria-label="OK" title="OK"><IconCheck size={18} /></button>
          <button type="button" className="bom-item-cancel" onClick={onCancel} aria-label="Cancel" title="Cancel"><IconX size={18} /></button>
        </div>
      </div>
    </div>
  );
}

/** The items (components) of the BOM: a table like the SAP item overview, with a dialog for the status and long text of an item. Nothing is saved yet. */
export default function BomItems({ plant }: { plant: string }) {
  const [rows, setRows] = useState<Item[]>(() => Array.from({ length: FIRST_ROWS }, (_, i) => newItem(i + 1)));
  const [open, setOpen] = useState<number | null>(null);
  const patch = (id: number) => (p: Partial<Item>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const allSelected = rows.length > 0 && rows.every((r) => r.selected);
  const current = rows.find((r) => r.id === open);

  return (
    <div className="bom-items">
      <div className="table-wrap bom-items-wrap">
        <table className="table bom-items-table">
          <thead>
            <tr>
              <th className="bom-item-check"><input type="checkbox" checked={allSelected} onChange={(e) => setRows((r) => r.map((x) => ({ ...x, selected: e.target.checked })))} aria-label="Select all items" /></th>
              <th>Detail</th><th>Item</th><th className="bom-item-cat">Item Category</th><th>Component</th><th>Component Description</th><th>Quantity</th><th>Component Scrap</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((it) => <ItemRow key={it.id} it={it} plant={plant} onChange={patch(it.id)} onDetail={() => setOpen(it.id)} />)}
          </tbody>
        </table>
      </div>
      {current && <ItemDialog it={current} onOk={(p) => { patch(current.id)(p); setOpen(null); }} onCancel={() => setOpen(null)} />}
    </div>
  );
}
