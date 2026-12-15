'use client';

import { useEffect, useState } from 'react';
import { BomF4Name, getBomF4 } from '@/lib/bomApi';

// Plant and usage lists are small and the same for everyone: read once, then reused for every description lookup
const listCache = new Map<BomF4Name, Promise<{ value: string; label: string }[]>>();
function cachedList(name: 'plant' | 'usage') {
  let p = listCache.get(name);
  if (!p) {
    p = getBomF4(name);
    p.catch(() => listCache.delete(name));
    listCache.set(name, p);
  }
  return p;
}

/** Description of a code that was typed or picked (from the same F4 list, looked up after a short pause; empty when the list does not have it) */
export function useCodeText(name: BomF4Name, code: string, plant = ''): string {
  const [text, setText] = useState('');
  useEffect(() => {
    const c = code.trim().toUpperCase().replace(/^0+(?=.)/, '');
    if (!c) { setText(''); return undefined; }
    let alive = true;
    const t = window.setTimeout(() => {
      const list = name === 'material' || name === 'component' ? getBomF4(name, { material: c, plant }) : cachedList(name as 'plant' | 'usage');
      list
        .then((rows) => { if (alive) setText(rows.find((o) => o.value.toUpperCase().replace(/^0+(?=.)/, '') === c)?.label ?? ''); })
        .catch(() => { if (alive) setText(''); });
    }, 400);
    return () => { alive = false; window.clearTimeout(t); };
  }, [name, code, plant]);
  return text;
}
