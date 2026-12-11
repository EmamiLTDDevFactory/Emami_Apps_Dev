'use client';
/**
 * Lane wise shipments: road km between the plants' places (T001W city), worked out by the hub backend (route-distance: OpenStreetMap geocoding + OSRM road
 * route, kept per place pair, no key needed; see backend/routeDistance.js). Pairs not worked out yet come back 'pending' and are asked again.
 */
import { useEffect, useMemo, useState } from 'react';
import { distKey, fetchDistances, placeKey, type Dist } from '../freight/distance';

export interface CityPair { from: string; to: string }
const MAX_ROUNDS = 8;

/** distinct, usable city pairs (both given, different plants may share a city: same place = 0 km, left to the server) */
export function uniquePairs(pairs: CityPair[]): CityPair[] {
  const m = new Map<string, CityPair>();
  for (const p of pairs) { const a = placeKey(p.from), b = placeKey(p.to); if (a && b && !m.has(distKey(a, b))) m.set(distKey(a, b), { from: a, to: b }); }
  return [...m.values()];
}

export function useDistances(pairs: CityPair[]): { dist: Map<string, Dist>; busy: boolean; error: string } {
  const list = useMemo(() => uniquePairs(pairs), [pairs]);
  const sig = list.map((p) => distKey(p.from, p.to)).join('~');
  const [dist, setDist] = useState<Map<string, Dist>>(new Map());
  const [state, setState] = useState({ busy: false, error: '' });
  useEffect(() => {
    if (!list.length) { setState({ busy: false, error: '' }); return; }
    const ac = new AbortController();
    let live = true;
    (async () => {
      setState({ busy: true, error: '' });
      let todo = list;
      try {
        for (let round = 0; round < MAX_ROUNDS && todo.length && live; round++) {
          const got = new Map<string, Dist>();
          for (let i = 0; i < todo.length && live; i += 100) {
            const part = await fetchDistances(todo.slice(i, i + 100), ac.signal);
            part.forEach((v, k) => got.set(k, v));
            if (live) setDist((d) => { const n = new Map(d); part.forEach((v, k) => n.set(k, v)); return n; });
          }
          todo = todo.filter((p) => { const v = got.get(distKey(p.from, p.to)); return !v || v.status === 'pending'; });
        }
        if (live) setState({ busy: false, error: '' });
      } catch (e) { if (live && !ac.signal.aborted) setState({ busy: false, error: e instanceof Error ? e.message : String(e) }); }
    })();
    return () => { live = false; ac.abort(); };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return { dist, busy: state.busy, error: state.error };
}

/** km of a city pair when known and above 0 */
export const kmOf = (dist: Map<string, Dist>, a: string, b: string): number | null => { const v = dist.get(distKey(a, b)); return v && v.km !== null && v.km > 0 ? v.km : null; };
