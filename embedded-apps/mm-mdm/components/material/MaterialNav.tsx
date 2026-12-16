'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconArrowLeft } from '../icons';
import { BOM_BACK } from '@/lib/bomStyles';

/** Top of every Material Master page except the landing page (tiles): a Back button to the landing page */
export default function MaterialNav() {
  const path = (usePathname() || '').replace(/\/$/, '');
  if (path.endsWith('/master/material')) return null;
  return (
    <div className="page-top">
      <Link href="/master/material" className={BOM_BACK}><IconArrowLeft size={14} /> Back</Link>
    </div>
  );
}
