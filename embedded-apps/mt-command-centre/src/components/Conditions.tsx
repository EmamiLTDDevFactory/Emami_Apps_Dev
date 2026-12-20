'use client';
/**
 * "Pick a field, pick a condition, give values" builder - used for short-stock segments and stock pick rules.
 * Codes come from SAP value helps (names in plain words, code in small print); numbers and dates are typed;
 * a group is AND (all must be true), groups are OR (any group).
 */
import { Plus, Trash2 } from 'lucide-react';
import type { Condition } from '@/lib/types';
import { Button, ValuePicker, cx, inputCls } from './ui';

export interface FieldMeta { label: string; type: 'code' | 'number' | 'date' | 'bool'; vh?: string; options?: string[]; unit?: string; help?: string }

export const OP_LABEL: Record<string, string> = {
  in: 'is one of', notIn: 'is not', startsWith: 'starts with', isTrue: 'is yes', isFalse: 'is no',
  gt: 'more than', gte: 'at least', lt: 'less than', lte: 'at most', between: 'between',
  before: 'before', after: 'after', withinDays: 'within next N days', notWithinDays: 'not within N days',
};

export function ConditionRow({ c, fields, ops, onChange, onRemove }: {
  c: Condition; fields: Record<string, FieldMeta>; ops: Record<string, string[]>; onChange: (c: Condition) => void; onRemove: () => void;
}) {
  const f = fields[c.field];
  const allowed = f ? ops[f.type] || [] : [];
  const setField = (field: string) => {
    const nf = fields[field];
    onChange({ field, op: (ops[nf.type] || [])[0] || 'in', values: [] });
  };
  return (
    <div className="rounded-xl border border-line bg-panel p-3">
      <div className="grid gap-2 sm:grid-cols-[1.3fr_1fr_auto]">
        <select aria-label="Field" value={c.field} onChange={(e) => setField(e.target.value)} className={inputCls}>
          {Object.entries(fields).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Condition" value={c.op} onChange={(e) => onChange({ ...c, op: e.target.value, values: e.target.value === 'between' ? c.values.slice(0, 2) : c.values.slice(0, 1) })} className={inputCls}>
          {allowed.map((o) => <option key={o} value={o}>{OP_LABEL[o] || o}</option>)}
        </select>
        <button type="button" onClick={onRemove} aria-label="Remove condition" className="hidden min-h-[44px] items-center justify-center rounded-xl px-3 text-faint hover:bg-sunken hover:text-bad sm:flex"><Trash2 size={18} /></button>
      </div>
      {f && !['isTrue', 'isFalse'].includes(c.op) && (
        <div className="mt-2">
          {f.type === 'code' && f.vh && <ValuePicker field={f.vh} label={f.label} value={c.values.map(String)} onChange={(v) => onChange({ ...c, values: v })} />}
          {f.type === 'code' && !f.vh && f.options && (
            <div className="flex flex-wrap gap-2">
              {f.options.map((o) => {
                const on = c.values.includes(o);
                return <button key={o} type="button" onClick={() => onChange({ ...c, values: on ? c.values.filter((x) => x !== o) : [...c.values, o] })}
                  className={cx('min-h-[40px] rounded-full px-3 text-sm font-semibold', on ? 'bg-accent text-white' : 'border border-line bg-panel')}>{o.charAt(0) + o.slice(1).toLowerCase()}</button>;
              })}
            </div>
          )}
          {f.type === 'code' && !f.vh && !f.options && (
            <input className={inputCls} placeholder="Type values, separated by commas" value={c.values.join(', ')}
              onChange={(e) => onChange({ ...c, values: e.target.value.split(/[,\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean) })} />
          )}
          {(f.type === 'number' || ['withinDays', 'notWithinDays'].includes(c.op)) && (
            <div className="flex items-center gap-2">
              <input type="number" inputMode="decimal" className={inputCls} value={c.values[0] ?? ''} placeholder={f.unit || (c.op.includes('Days') ? 'days' : '')}
                onChange={(e) => onChange({ ...c, values: [e.target.value === '' ? '' : Number(e.target.value), ...(c.op === 'between' ? [c.values[1] ?? ''] : [])] })} />
              {c.op === 'between' && <><span className="text-sm text-muted">and</span>
                <input type="number" inputMode="decimal" className={inputCls} value={c.values[1] ?? ''} onChange={(e) => onChange({ ...c, values: [c.values[0] ?? '', e.target.value === '' ? '' : Number(e.target.value)] })} /></>}
              {f.unit && <span className="text-sm text-muted">{f.unit}</span>}
            </div>
          )}
          {f.type === 'date' && !['withinDays', 'notWithinDays'].includes(c.op) && (
            <div className="flex items-center gap-2">
              <input type="date" className={inputCls} value={String(c.values[0] ?? '')} onChange={(e) => onChange({ ...c, values: [e.target.value, ...(c.op === 'between' ? [c.values[1] ?? ''] : [])] })} />
              {c.op === 'between' && <><span className="text-sm text-muted">and</span><input type="date" className={inputCls} value={String(c.values[1] ?? '')} onChange={(e) => onChange({ ...c, values: [c.values[0] ?? '', e.target.value] })} /></>}
            </div>
          )}
          {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
        </div>
      )}
      <button type="button" onClick={onRemove} className="mt-2 text-xs font-semibold text-bad sm:hidden">Remove</button>
    </div>
  );
}

/** AND list. */
export function ConditionList({ list, fields, ops, onChange, addLabel = 'Add a condition', firstField }: {
  list: Condition[]; fields: Record<string, FieldMeta>; ops: Record<string, string[]>; onChange: (l: Condition[]) => void; addLabel?: string; firstField?: string;
}) {
  const add = () => {
    const field = firstField && fields[firstField] ? firstField : Object.keys(fields)[0];
    onChange([...list, { field, op: (ops[fields[field].type] || [])[0], values: [] }]);
  };
  return (
    <div className="space-y-2">
      {list.map((c, i) => (
        <div key={i}>
          {i > 0 && <p className="py-1 text-center text-2xs font-bold uppercase tracking-wide text-faint">and</p>}
          <ConditionRow c={c} fields={fields} ops={ops} onChange={(n) => onChange(list.map((x, j) => (j === i ? n : x)))} onRemove={() => onChange(list.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Button kind="ghost" icon={<Plus size={16} />} onClick={add}>{addLabel}</Button>
    </div>
  );
}

/** OR of AND groups. Empty = everything. */
export function ConditionGroups({ groups, fields, ops, onChange, emptyText }: {
  groups: Condition[][]; fields: Record<string, FieldMeta>; ops: Record<string, string[]>; onChange: (g: Condition[][]) => void; emptyText: string;
}) {
  return (
    <div className="space-y-3">
      {!groups.length && <p className="rounded-xl bg-sunken px-3 py-2 text-sm text-muted">{emptyText}</p>}
      {groups.map((g, i) => (
        <div key={i}>
          {i > 0 && <p className="py-1 text-center text-xs font-bold uppercase tracking-wide text-accent">or</p>}
          <div className="rounded-2xl border border-dashed border-accent/40 bg-accent/5 p-3">
            <ConditionList list={g} fields={fields} ops={ops} onChange={(l) => onChange(l.length ? groups.map((x, j) => (j === i ? l : x)) : groups.filter((_, j) => j !== i))} />
          </div>
        </div>
      ))}
      <Button kind="secondary" icon={<Plus size={16} />} onClick={() => { const field = Object.keys(fields)[0]; onChange([...groups, [{ field, op: (ops[fields[field].type] || [])[0], values: [] }]]); }}>
        {groups.length ? 'Add another group (OR)' : 'Limit to some orders'}
      </Button>
    </div>
  );
}

/** Plain-language summary of a condition (cards, lists). */
/** SAP names per value-help field, as the API returns them: { customerGroup: { Z1: 'Key accounts' } }. */
export type CodeTexts = Record<string, Record<string, string>>;

/** Fixed option codes in plain words. */
const OPTION_TEXT: Record<string, string> = { UNRESTRICTED: 'Unrestricted', QUALITY: 'In quality inspection', BLOCKED: 'Blocked', RESTRICTED: 'Restricted' };

export function describe(c: Condition, fields: Record<string, FieldMeta>, texts: CodeTexts = {}): string {
  const f = fields[c.field];
  if (!f) return c.field;
  if (c.op === 'isTrue') return f.label;
  if (c.op === 'isFalse') return `not ${f.label.toLowerCase()}`;
  // "Key accounts (Z1)" when SAP has a name for the code, the code alone when it has none
  const named = (v: unknown) => {
    const code = String(v);
    const text = f.vh ? texts[f.vh]?.[code] : f.options ? OPTION_TEXT[code] : undefined;
    return text && text !== code ? (f.vh ? `${text} (${code})` : text) : code;
  };
  const v = c.op === 'between' ? `${c.values[0]} and ${c.values[1]}` : c.values.slice(0, 4).map(named).join(', ') + (c.values.length > 4 ? ` +${c.values.length - 4}` : '');
  return `${f.label} ${OP_LABEL[c.op] || c.op} ${v}${f.unit && f.type === 'number' ? ` ${f.unit}` : ''}`;
}
