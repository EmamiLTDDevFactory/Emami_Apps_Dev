'use client';

import { useSearchParams } from 'next/navigation';
import { IconBom } from '../icons';

/** Step 3 of a new BOM: the BOM details (components and quantities). Reached after SAP created the BOM; the screen itself is not built yet. */
export default function BomDetails() {
  const q = useSearchParams();
  const chips = [
    ['Material', q.get('material')], ['Plant', q.get('plant')], ['Usage', q.get('usage')], ['Alternative', q.get('alternative')],
  ].filter(([, v]) => v) as [string, string][];
  return (
    <section className="card nr-card">
      <div className="section-head">
        <span className="section-num" aria-hidden>3</span>
        <div className="section-head-text">
          <h3>BOM details</h3>
          {chips.length > 0 && <p className="bom-summary">{chips.map(([k, v]) => <span key={k} className="pill">{k} {v}</span>)}</p>}
        </div>
      </div>
      <div className="empty">
        <span className="empty-icon" aria-hidden><IconBom size={22} /></span>
        <p><strong>The BOM was created in SAP.</strong><br /><span className="muted">The components and quantities screen is not built yet.</span></p>
      </div>
    </section>
  );
}
