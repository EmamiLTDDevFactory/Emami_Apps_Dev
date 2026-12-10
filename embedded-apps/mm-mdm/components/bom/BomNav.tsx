'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconArrowLeft } from '../icons';

/** Top of every Bill of Materials page except the landing page (big tiles): a Back button to the landing page */
export default function BomNav() {
  const path = (usePathname() || '').replace(/\/$/, '');
  if (path.endsWith('/master/bom')) return null;
  return (
    <div className="page-top">
      <Link href="/master/bom" className="bom-back"><IconArrowLeft size={14} /> Back</Link>
    </div>
  );
}
