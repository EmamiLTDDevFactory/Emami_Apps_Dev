'use client';

import Link from 'next/link';
import { IconArrowRight, IconBuilding, IconCheck, IconGrid, IconLayers, IconTree } from '@/components/icons';

const TILES = [
  { href: '/admin/rules', title: 'Rules maintenance', code: 'MDM_CONFIG', desc: 'Field control and rules of the material workflow.', Icon: IconTree },
  { href: '/admin/ph-masters', title: 'Hierarchy masters', code: 'MDM_PHM', desc: 'Activate or deactivate Product, SKU, Variant and Scheme masters.', Icon: IconCheck },
  { href: '/admin/div-vertical', title: 'Division - Vertical - Sales org - Channel', code: 'MDM_DIVBV', desc: 'Business vertical of a division, sales org of a vertical, distribution channel of a sales org.', Icon: IconGrid },
  { href: '/admin/desc-rules', title: 'Description rule', code: 'MDM_DESCR', desc: 'Fixed start of the material description per business vertical.', Icon: IconTree },
  { href: '/admin/plant-map', title: 'Plant maintenance', code: 'MDM_PLANT', desc: 'Per material type, the plants and storage locations a new material is extended to automatically.', Icon: IconBuilding },
  { href: '/admin/view-fields', title: 'View field visibility', code: 'MDM_VWFLD', desc: 'Per material type and view, choose the fields that are visible for filling at every level.', Icon: IconLayers },
];

/** One side-pane entry for the master maintenance screens, shown as tiles */
export default function Page() {
  return (
    <div className="tiles maintenance-screen">
      {TILES.map(({ href, title, code, desc, Icon }) => (
        <Link key={href} href={href} className="tile">
          <span className="tile-top">
            <span className="tile-icon"><Icon size={20} /></span>
            <span className="tile-code">{code}</span>
          </span>
          <span className="tile-title">{title}</span>
          <span className="tile-desc">{desc}</span>
          <span className="tile-foot">Open <IconArrowRight size={14} /></span>
        </Link>
      ))}
    </div>
  );
}
