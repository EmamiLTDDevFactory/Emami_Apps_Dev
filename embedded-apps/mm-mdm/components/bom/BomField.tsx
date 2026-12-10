'use client';

import { useValueHelp } from '@/lib/mmValueHelp';
import { ValueHelpField } from '../ValueHelp';

/**
 * One field of the BOM screens. With `help` it has the live SAP pick list (type a code, or F4 / the search button), like the material
 * key data. When SAP has no such list (or cannot be reached) the field falls back to free entry of the code. Without `help` it is a text input.
 */
export default function BomField({ id, label, tech, value, onChange, required, error, help, placeholder, upper = true, wide, hideDesc }: {
  id: string; label: string; tech: string; value: string; onChange: (v: string) => void;
  required?: boolean; error?: string; help?: string; placeholder?: string; upper?: boolean; wide?: boolean; hideDesc?: boolean;
}) {
  const vh = useValueHelp(help ?? '', {}, !!help);
  const cls = `field ${wide ? 'field-wide' : ''} ${error ? 'field-error' : ''}`;

  const plain = !help || (!vh.loading && (!!vh.error || vh.options.length === 0));
  if (plain) {
    return (
      <div className={cls}>
        <label htmlFor={id} className="field-label">{label}{required && <span className="req">*</span>}<span className="tech">{tech}</span></label>
        <input id={id} value={value} placeholder={placeholder} spellCheck={false} autoComplete="off" aria-invalid={!!error}
          onChange={(e) => onChange(upper ? e.target.value.toUpperCase() : e.target.value)} />
        {help && <small className="muted">SAP gave no list for this field – enter the code.</small>}
        {error && <small className="err">{error}</small>}
      </div>
    );
  }
  return (
    <ValueHelpField id={id} label={label} tech={tech} required={required} value={value} options={vh.options} onChange={onChange}
      disabled={vh.loading} hideDesc={hideDesc} disabledHint={vh.loading ? 'Loading the list from SAP…' : undefined} error={error} />
  );
}
