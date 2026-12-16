'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconArrowLeft } from '../icons';
import { BOM_BACK } from '@/lib/bomStyles';

/** Top of every Bill of Materials page except the landing page (big tiles): a Back button to the landing page */
export default function BomNav() {
  const path = (usePathname() || '').replace(/\/$/, '');
  if (path.endsWith('/master/bom')) return null;
  return (
    <div className="page-top !mb-[6px]">
      <Link href="/master/bom" className={BOM_BACK}><IconArrowLeft size={14} /> Back</Link>
    </div>
  );
}
