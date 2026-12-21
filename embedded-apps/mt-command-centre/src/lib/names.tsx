'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

/** "Name (code)" - both, so users who know the SAP code and users who know the name find it. */
export const named = (name: string | null | undefined, code: string | null | undefined): string => {
  const c = String(code ?? '').trim();
  const n = String(name ?? '').trim();
  if (!c) return n;
  return n && n !== c ? `${n} (${c})` : c;
};

/** Name with the SAP code after it in lighter text. */
export function Named({ name, code }: { name?: string | null; code?: string | null }) {
  const c = String(code ?? '').trim();
  const n = String(name ?? '').trim();
  if (!n || n === c) return <>{c || n}</>;
  return <>{n}{c && <span className="font-normal text-faint"> ({c})</span>}</>;
}

// small SAP lists (plants, sales orgs) loaded once per session from the same value help as the drop-downs
const cache: Record<string, Promise<Record<string, string>>> = {};
function load(field: string) {
  if (!cache[field]) {
    cache[field] = api.vh(field).then((r) => Object.fromEntries(r.values.map((v) => [v.code, v.text])), () => { delete cache[field]; return {}; });
  }
  return cache[field];
}

/** { code: SAP name } for a small value-help list such as plant or salesOrg. */
export function useNames(field: string): Record<string, string> {
  const [map, setMap] = useState<Record<string, string>>({});
  useEffect(() => { let live = true; void load(field).then((m) => { if (live) setMap(m); }); return () => { live = false; }; }, [field]);
  return map;
}
