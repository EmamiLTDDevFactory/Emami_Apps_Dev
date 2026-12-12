'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Button, Input } from '@/components/ui';
import { amountHint, sanitizeAmountInput } from '@/lib/format';
import { searchVendors, type VendorHit as Hit } from '@/lib/vendorSearch';
import { RankChip } from './Bits';
import type { DraftVendor } from './logic';

const MENU_HEIGHT = 224; // matches max-h-56

/**
 * Vendor quote rows (log #22/#33/#34/#46/#52). Every cell patches ITS OWN row by id (never the whole array), the row key is the
 * stable id, and the per-row vendor-name search keeps its own results and debounce timer, so adding, removing or searching in
 * one row can never erase what is typed in another. Quality and Total Cost are not shown (log #138) but keep their defaults.
 *
 * The match list renders through a portal into document.body, positioned with fixed coordinates measured from the input's own
 * row (see menuStyle()). Rendering it in place (position: absolute inside the table cell) put it inside the table's own
 * horizontal-scroll wrapper (overflow-x-auto), which clips anything below the wrapper's own box - the matches were only
 * visible by scrolling that wrapper, not the input they belong to. A portal escapes that clipping entirely.
 */
export default function VendorTable({ vendors, onPatch, onSelect, onRemove }: {
  vendors: DraftVendor[];
  onPatch: (id: string, p: Partial<DraftVendor>) => void;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [hits, setHits] = useState<Record<string, Hit[]>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [openId, setOpenId] = useState('');
  const [, forceReposition] = useState(0);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const latest = useRef<Record<string, string>>({});
  const anchors = useRef<Record<string, HTMLDivElement | null>>({});

  // While a menu is open, keep its position correct as the page (or the table's own horizontal scroller) scrolls or resizes.
  useEffect(() => {
    if (!openId) return;
    const onMove = () => forceReposition((t) => t + 1);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [openId]);

  function menuStyle(id: string): CSSProperties {
    const el = anchors.current[id];
    if (!el) return { display: 'none' };
    const rect = el.getBoundingClientRect();
    const openUp = window.innerHeight - rect.bottom < MENU_HEIGHT + 12 && rect.top > MENU_HEIGHT;
    return {
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      ...(openUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
    };
  }

  function search(id: string, term: string) {
    clearTimeout(timers.current[id]);
    latest.current[id] = term;
    const t = term.trim();
    if (t.length < 2) { setHits((h) => ({ ...h, [id]: [] })); setBusy((b) => ({ ...b, [id]: false })); return; }
    setBusy((b) => ({ ...b, [id]: true }));
    timers.current[id] = setTimeout(async () => {
      let found: Hit[] = [];
      try {
        // Server-side search (see lib/vendorSearch.ts) - the vendor master itself (~57k rows) is
        // cached and searched on the server, so this is just a small request/response per keystroke.
        found = await searchVendors(t);
      } catch { found = []; }
      if (latest.current[id] !== term) return; // a newer keystroke owns this row now
      setHits((h) => ({ ...h, [id]: found }));
      setBusy((b) => ({ ...b, [id]: false }));
    }, 300);
  }

  return (
    <div className="scroll-glass overflow-x-auto">
      <table className="glass-table w-full min-w-[640px] border-separate border-spacing-0 text-[12px]">
        <thead>
          <tr>
            <th className="w-14 px-3 py-2 text-left text-[11px] font-bold">Rank</th>
            <th className="px-3 py-2 text-center text-[11px] font-bold">Vendor</th>
            <th className="w-40 px-3 py-2 text-center text-[11px] font-bold">Quote (₹)</th>
            <th className="w-32 px-3 py-2 text-right text-[11px] font-bold">Delivery (days)</th>
            <th className="w-20 px-3 py-2 text-center text-[11px] font-bold">Select</th>
            <th className="w-12 px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {vendors.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-sap-muted">Add at least one vendor quote.</td></tr>}
          {vendors.map((v) => (
            <tr key={v.id} className="border-b border-sap-line align-top">
              <td className="border-b border-sap-line px-3 py-2"><RankChip rank={v.rank} /></td>
              <td className="relative border-b border-sap-line px-3 py-2">
                <div ref={(el) => { anchors.current[v.id] = el; }}>
                  <Input
                    className="w-full" placeholder="Search vendor name..." autoComplete="off" value={v.name} aria-label="Vendor name"
                    onFocus={() => setOpenId(v.id)} onBlur={() => setTimeout(() => setOpenId((o) => (o === v.id ? '' : o)), 150)}
                    onChange={(e) => { onPatch(v.id, { name: e.target.value, lifnr: '' }); search(v.id, e.target.value); setOpenId(v.id); }}
                  />
                </div>
                {v.lifnr && <div className="mt-0.5 text-[10.5px] text-sap-muted">Vendor code {v.lifnr}</div>}
                {openId === v.id && v.name.trim().length >= 2 && typeof document !== 'undefined' && createPortal(
                  <ul role="listbox" style={menuStyle(v.id)} className="z-50 max-h-56 overflow-auto rounded-lg border border-sap-line bg-white py-1 text-[12px] shadow-card">
                    {busy[v.id] && <li className="px-3 py-1.5 text-sap-muted">Searching…</li>}
                    {!busy[v.id] && !(hits[v.id]?.length) && <li className="px-3 py-1.5 text-sap-muted">No vendor-master match. The name you typed is saved as it is.</li>}
                    {(hits[v.id] ?? []).map((h, i) => (
                      <li key={h.lifnr + '|' + i} role="option" aria-selected={false} className="cursor-pointer px-3 py-1.5 hover:bg-plum-soft"
                        onMouseDown={(e) => { e.preventDefault(); onPatch(v.id, { name: h.name, lifnr: h.lifnr }); setHits((s) => ({ ...s, [v.id]: [] })); setOpenId(''); }}>
                        {h.name}{h.lifnr && <span className="ml-2 text-[10.5px] text-sap-muted">{h.lifnr}</span>}
                      </li>
                    ))}
                  </ul>,
                  document.body
                )}
              </td>
              <td className="border-b border-sap-line px-3 py-2">
                <Input className="w-full text-right" type="text" inputMode="decimal" aria-label="Quote" value={v.quote} onChange={(e) => onPatch(v.id, { quote: sanitizeAmountInput(e.target.value) })} />
                {amountHint(v.quote) && <div className="mt-0.5 text-right text-[10.5px] text-sap-muted">{amountHint(v.quote)}</div>}
              </td>
              <td className="border-b border-sap-line px-3 py-2"><Input className="w-full text-right" type="number" inputMode="numeric" min="0" aria-label="Delivery days" value={v.deliveryDays} onChange={(e) => onPatch(v.id, { deliveryDays: e.target.value })} /></td>
              <td className="border-b border-sap-line px-3 py-2 text-center"><input type="radio" name="vendorSelect" aria-label={`Select ${v.name || 'vendor'}`} checked={v.selected} onChange={() => onSelect(v.id)} /></td>
              <td className="border-b border-sap-line px-3 py-2 text-center"><Button variant="danger" aria-label="Remove vendor" className="!px-2" onClick={() => onRemove(v.id)}>{'×'}</Button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
