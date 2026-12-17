'use client';

import { KeyboardEvent, useState } from 'react';
import { Opt } from '@/lib/mmValueHelp';
import { ValueHelpDialog, VhIcon } from '../ValueHelp';

/**
 * A free-entry code field with an F4 pick list (same look and keys as the other value-help fields): type the code, or press F4 / the search
 * button to open the list. The list is read from SAP when F4 is pressed; when SAP cannot deliver it the error is shown under the field
 * and typing still works.
 */
export default function BomF4Field({ id, label, value, onChange, load, required, error: fieldError, hideDescSearch, onPick, compact, columns, showAll, className = '' }: {
  id: string; label: string;
  /** Extra classes of the field (its size in the row it sits in) */
  className?: string;
  /** For a table cell: no label above the box (the label stays for screen readers) */
  compact?: boolean;
  /** The pick list opens with an empty search, so every value is listed even when the box already holds one (a default) */
  showAll?: boolean;
  /** Headings of a list with more than two columns */
  columns?: string[]; value: string; onChange: (v: string) => void;
  required?: boolean; error?: string;
  /** The F4 popup has only the code search box (no Description search) */
  hideDescSearch?: boolean;
  /** Called when a row of the list is chosen, with its code and its text */
  onPick?: (value: string, label: string) => void;
  /** Reads the list from SAP (called on every F4) */
  load: () => Promise<Opt[]>;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<Opt[]>([]);
  const [error, setError] = useState('');

  function openList() {
    setError('');
    setOptions([]); // the list of the last time is not shown while SAP is asked again
    setOpen(true);
    setLoading(true);
    load()
      .then((o) => setOptions(o))
      .catch((e: Error) => { setOpen(false); setError(`The list could not be read from SAP: ${e.message}`); })
      .finally(() => setLoading(false));
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'F4') { e.preventDefault(); openList(); }
  }

  return (
    <div className={`field vh-field ${error || fieldError ? 'field-error' : ''} ${className}`}>
      <label htmlFor={id} className={compact ? 'sr-only' : 'field-label'}>{label}{required && <span className="req">*</span>}</label>
      <div className="vh-row vh-no-desc">
        <div className="vh-input">
          <input id={id} value={value} spellCheck={false} autoComplete="off" onKeyDown={onKey}
            onChange={(e) => { onChange(e.target.value.toUpperCase()); setError(''); }} />
          <button type="button" className="vh-btn" onClick={openList} aria-label={`Search ${label} (F4)`} title="Value help (F4)"><VhIcon /></button>
        </div>
      </div>
      {(error || fieldError) && <small className="err">{error || fieldError}</small>}
      {open && (
        <ValueHelpDialog title={label} options={options} current={value} loading={loading} initialCode={showAll ? '' : value} hideDescSearch={hideDescSearch} columns={columns}
          onPick={(v, l) => { setOpen(false); setError(''); onChange(v); onPick?.(v, l); }} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}
