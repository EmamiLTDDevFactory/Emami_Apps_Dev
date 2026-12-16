'use client';

import { useEffect, useState } from 'react';
import { getBomF4 } from '@/lib/bomApi';
import { IconCheck, IconX } from '../icons';
import BomF4Field from './BomF4Field';
import { BOM_TITLE_PLAIN } from '@/lib/bomStyles';

/** The items table: sticky centred headings, small centred cells, and short F4 boxes whose values sit in the middle */
const TABLE = [
  '[&_th]:!sticky [&_th]:top-0 [&_th]:z-[1] [&_th]:!bg-[var(--subtle)] [&_th]:!text-[11px] [&_th]:!text-center',
  '[&_td]:!text-[11.5px] [&_td]:!text-center [&_td]:!align-middle',
  '[&_.vh-field]:!m-0',
  '[&_.vh-row_.vh-input]:!h-[26px] [&_.vh-input_input]:!h-[26px] [&_.vh-input_input]:!text-[11.5px] [&_.vh-input_input]:!px-[6px] [&_.vh-input_input]:!text-center',
  '[&_.vh-row_.vh-btn]:!w-[26px]',
].join(' ');
const CELL_CHECK = 'w-[32px]';
const NOWRAP = '!whitespace-nowrap';
/** Item Category holds one character: a short column and a short F4 box (the heading wraps onto two lines) */
const CELL_CAT = 'w-[64px] min-w-0 [&_.vh-field]:!mx-auto [&_.vh-row]:mx-auto [&_.vh-row]:!w-[58px] [&_.vh-row_.vh-input]:!w-[58px]';
const CELL_COMP = 'w-[170px] [&_.vh-field]:!mx-auto [&_.vh-row]:mx-auto';
const CELL_DESC = 'max-w-[220px] overflow-hidden text-ellipsis whitespace-nowrap text-[color:var(--accent)]';
const NUM_INPUT = 'h-[24px] w-[62px] text-[11.5px] px-[6px] py-0 rounded-[7px] border border-solid border-[color:var(--line)] bg-white text-[color:var(--ink)] outline-none shadow-none focus:border-[color:var(--accent)] text-right';
const DETAIL_BTN = '!h-[26px] !w-[30px] !inline-flex !items-center !justify-center !border !border-solid !border-[color:var(--line)] !rounded-[7px] !bg-[var(--card,#fff)] !text-[color:var(--ink-2)] !cursor-pointer hover:!bg-[var(--accent-soft)] hover:!text-[color:var(--accent)] disabled:!opacity-40 disabled:!cursor-not-allowed disabled:!bg-[var(--subtle)] disabled:!text-[color:var(--ink-2)]';
/** The item dialog: its labels have one font, size and weight; the boxes are 28px high */
const DIALOG = [
  'bg-white rounded-[14px] pt-[18px] px-[22px] pb-[16px] w-[min(440px,92vw)] shadow-[0_20px_50px_rgba(15,23,42,0.25)]',
  '[&_.field>input]:!h-[28px] [&_.field>input]:!text-[11.5px] [&_.field>input]:!px-[8px] [&_.field>input]:!py-0',
  '[&_.field_.field-label]:!text-[12px] [&_.field_.field-label]:!font-semibold [&_.field_.field-label]:!leading-[16px] [&_.field_.field-label]:![font-family:inherit] [&_.field_.field-label]:!text-[color:var(--ink-2)]',
  '[&_.vh-row_.vh-input]:!h-[28px] [&_.vh-row_.vh-input]:!text-[11.5px] [&_.vh-row_.vh-input_input]:!h-[28px] [&_.vh-row_.vh-input_input]:!text-[11.5px]',
].join(' ');
const SUB = '!mt-[10px] !mx-0 !mb-0 !text-[15px] font-extrabold text-[color:var(--ink)]';
const TICK = 'flex items-center gap-[8px] text-[12px] [font-family:inherit] font-semibold leading-[16px] text-[color:var(--ink-2)] [&_input]:w-[16px] [&_input]:h-[16px]';
const DIALOG_BTN = 'w-[38px] h-[32px] rounded-[9px] inline-flex items-center justify-center cursor-pointer border border-solid';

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
    <tr className={it.selected ? 'bg-[var(--accent-soft)]' : undefined}>
      <td className={CELL_CHECK}><input type="checkbox" checked={it.selected} onChange={(e) => onChange({ selected: e.target.checked })} aria-label={`Select item ${it.item}`} /></td>
      <td><button type="button" className={DETAIL_BTN} onClick={onDetail} disabled={!it.component.trim()} aria-label={`Details of item ${it.item}`} title={it.component.trim() ? 'Details' : 'Select a component first'}>{DETAIL_ICON}</button></td>
      <td>{it.item}</td>
      <td className={CELL_CAT}>
        <BomF4Field id={`i-cat-${it.id}`} showAll label="Item Category" compact value={it.itemCat} onChange={(v) => onChange({ itemCat: v })} hideDescSearch load={() => getBomF4('itemcat')} />
      </td>
      <td className={CELL_COMP}>
        <BomF4Field id={`i-comp-${it.id}`} showAll label="Component" compact value={it.component} onChange={(v) => onChange({ component: v, compDesc: '' })} onPick={(_v, l) => onChange({ compDesc: l })} hideDescSearch
          load={() => getBomF4('component', { plant })} />
      </td>
      <td className={CELL_DESC} title={desc}>{desc}</td>
      <td><input className={NUM_INPUT} value={it.quantity} onChange={(e) => onChange({ quantity: e.target.value.replace(/[^0-9.,]/g, '') })} aria-label={`Quantity of item ${it.item}`} inputMode="decimal" maxLength={14} /></td>
      <td><input className={NUM_INPUT} value={it.scrap} onChange={(e) => onChange({ scrap: e.target.value.replace(/[^0-9.,]/g, '') })} aria-label={`Component scrap of item ${it.item}`} inputMode="decimal" maxLength={7} /></td>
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
      <div className={DIALOG} role="dialog" aria-modal="true" aria-label={`Item ${it.item}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-end justify-between gap-[12px] mb-[6px]">
          <h4 className={BOM_TITLE_PLAIN}>Status/Long Text</h4>
          <h4 className={BOM_TITLE_PLAIN}>Item {it.item}</h4>
        </div>
        <div className="grid gap-[8px]">
          <h5 className={SUB}>Item Text</h5>
          <div className="field">
            <label htmlFor="id-text1" className="field-label">Item Text 1</label>
            <input id="id-text1" value={d.text1} onChange={(e) => setD({ ...d, text1: e.target.value })} maxLength={40} autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="id-text2" className="field-label">Item Text 2</label>
            <input id="id-text2" value={d.text2} onChange={(e) => setD({ ...d, text2: e.target.value })} maxLength={40} autoComplete="off" />
          </div>
          <h5 className={SUB}>Item Status</h5>
          <label className={TICK}>
            <input type="checkbox" checked disabled readOnly /> Production Relevant
          </label>
                    <div className="flex gap-[16px] items-end [&>*]:w-[128px] [&_.vh-row]:!w-[76px] [&_.vh-row_.vh-input]:!w-[76px]">
            <BomF4Field id="id-spare" showAll label="Spare Part Indicator" value={d.sparePart} onChange={(v) => setD({ ...d, sparePart: v })} hideDescSearch load={() => getBomF4('sparepart')} />
            <BomF4Field id="id-costing" showAll label="Costing Relevancy" value={d.costing} onChange={(v) => setD({ ...d, costing: v })} hideDescSearch load={() => getBomF4('costrel')} />
          </div>
          <h5 className={SUB}>Additional Data</h5>
          <div className="grid gap-[8px]">
            <label className={`${TICK} whitespace-nowrap`}>
              <input type="checkbox" checked={d.bulk} onChange={(e) => setD({ ...d, bulk: e.target.checked })} /> Bulk Material
            </label>
            <div className="w-max [&_.field-label]:!whitespace-nowrap [&_.vh-row]:!w-[90px] [&_.vh-row_.vh-input]:!w-[90px]"><BomF4Field id="id-storage" showAll label="Prod. Storage Location" value={d.storageLoc} onChange={(v) => setD({ ...d, storageLoc: v })} hideDescSearch load={() => getBomF4('storloc')} /></div>
          </div>
        </div>
        <div className="flex justify-end gap-[8px] mt-[14px]">
          <button type="button" className={`${DIALOG_BTN} !border-transparent !bg-[#16a34a] !text-white`} onClick={() => onOk(d)} aria-label="OK" title="OK"><IconCheck size={18} /></button>
          <button type="button" className={`${DIALOG_BTN} !bg-white !text-[#dc2626] !border-[#fca5a5]`} onClick={onCancel} aria-label="Cancel" title="Cancel"><IconX size={18} /></button>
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
    <div className="max-w-[900px] mt-[8px]">
      <div className="table-wrap !max-h-[360px] !overflow-auto border border-solid border-[color:var(--line)] rounded-[10px]">
        <table className={`table ${TABLE}`}>
          <thead>
            <tr>
              <th className={`${CELL_CHECK} ${NOWRAP}`}><input type="checkbox" checked={allSelected} onChange={(e) => setRows((r) => r.map((x) => ({ ...x, selected: e.target.checked })))} aria-label="Select all items" /></th>
              <th className={NOWRAP}>Detail</th><th className={NOWRAP}>Item</th><th className={`${CELL_CAT} !whitespace-normal leading-[1.2]`}>Item Category</th><th className={NOWRAP}>Component</th><th className={NOWRAP}>Component Description</th><th className={NOWRAP}>Quantity</th><th className={NOWRAP}>Component Scrap</th>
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
