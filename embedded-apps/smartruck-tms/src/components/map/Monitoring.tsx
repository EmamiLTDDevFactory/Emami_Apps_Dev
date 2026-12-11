'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import type * as Leaflet from 'leaflet';
import { useTms } from '../../lib/store';
import { Card, PageHead, Pill, fmtDT } from '../ui';
import type { Shipment } from '../../lib/types';

/* On-road monitoring: every dispatch that has left and not yet been delivered, with its last known position. Positions come from ULIP / Gati Shakti when it is connected, otherwise from manual
   checkpoints and the system's own estimate along the lane - the source is always shown, so nobody mistakes an estimate for a GPS fix. */
const BASE = '/apps/smartruck-tms';
const ON_ROAD = ['In Transit', 'At Delivery'];
const STALE_H = 3;

interface Row { s: Shipment; lat: number; lon: number; at: string; source: string; place: string; plant: string; lane: string; health: 'ok' | 'stale' | 'late'; ageH: number | null; etaIn: number | null }
const esc = (x: unknown) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
const COLOR = { ok: '#16a34a', stale: '#f59e0b', late: '#dc2626' };

export default function Monitoring() {
  const t = useTms();
  const [plant, setPlant] = useState(''), [lane, setLane] = useState(''), [sel, setSel] = useState(''), [q, setQ] = useState(''), [blocked, setBlocked] = useState(false), [ready, setReady] = useState(false);
  const mapEl = useRef<HTMLDivElement>(null), mapRef = useRef<Leaflet.Map | null>(null), layerRef = useRef<Leaflet.LayerGroup | null>(null), LRef = useRef<typeof Leaflet | null>(null), fitted = useRef(false);
  const city = (id: string) => t.db.locs.find((l) => l.id === id)?.city ?? id;

  const rows: Row[] = useMemo(() => t.db.shipments.filter((s) => ON_ROAD.includes(s.status) && !(s.status === 'At Delivery' && s.receipt)).map((s) => {
    const from = t.db.locs.find((l) => l.id === s.fromLocId), to = t.db.locs.find((l) => l.id === s.toLocId);
    const ev = [...(s.events ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
    let lat = 0, lon = 0, at = '', source = 'Estimated', place = '';
    if (s.pos) { lat = s.pos.lat; lon = s.pos.lon; at = s.pos.at; source = s.pos.source || 'ULIP'; place = ev?.place ?? ''; }
    else if (ev && (ev.lat || ev.lon)) { lat = ev.lat; lon = ev.lon; at = ev.at; source = ev.source; place = ev.place; }
    else if (from && to) { const p = Math.min(1, Math.max(0, s.progress ?? 0)); lat = from.lat + (to.lat - from.lat) * p; lon = from.lon + (to.lon - from.lon) * p; at = s.departedAt ?? ''; place = 'Estimated along the lane'; }
    const ageH = at ? (t.now - Date.parse(at)) / 3600_000 : null, etaIn = s.etaAt ? (Date.parse(s.etaAt) - t.now) / 3600_000 : null;
    const ind = t.db.indents?.find((i) => i.id === s.indentId), pl = ind?.poRef ? ind.poRef.poKey.split('>')[0] : '';
    const health: Row['health'] = s.delayFlag || (s.plannedArrival && s.etaAt && Date.parse(s.etaAt) > Date.parse(s.plannedArrival) + 2 * 3600_000) ? 'late' : (source === 'Estimated' || (ageH != null && ageH > STALE_H)) ? 'stale' : 'ok';
    return { s, lat, lon, at, source, place, plant: pl || city(s.fromLocId), lane: `${city(s.fromLocId)} → ${city(s.toLocId)}`, health, ageH, etaIn };
  }).filter((r) => r.lat || r.lon), [t.db, t.now]);   // eslint-disable-line react-hooks/exhaustive-deps

  const plants = [...new Set(rows.map((r) => r.plant))].sort(), lanes = [...new Set(rows.filter((r) => !plant || r.plant === plant).map((r) => r.lane))].sort();
  const shown = rows.filter((r) => (!plant || r.plant === plant) && (!lane || r.lane === lane) && (!q || `${r.s.sin} ${r.s.vehicleNo} ${r.s.driver}`.toLowerCase().includes(q.toLowerCase())));
  const kpi = { road: shown.length, late: shown.filter((r) => r.health === 'late').length, stale: shown.filter((r) => r.health === 'stale').length, soon: shown.filter((r) => r.etaIn != null && r.etaIn >= 0 && r.etaIn <= 6).length };

  useEffect(() => {
    let dead = false; let ro: ResizeObserver | undefined;
    (async () => {
      const L = (await import('leaflet')).default; if (dead || !mapEl.current || mapRef.current) return; LRef.current = L;
      const map = L.map(mapEl.current, { minZoom: 4, maxZoom: 17 }).setView([22.5, 80], 5);
      let ok = 0, bad = 0;
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' });
      tiles.on('tileload', () => { ok++; setBlocked(false); }); tiles.on('tileerror', () => { bad++; if (!ok && bad >= 4) setBlocked(true); }); tiles.addTo(map);
      map.createPane('indiaBase'); (map.getPane('indiaBase') as HTMLElement).style.zIndex = '150';
      fetch(`${BASE}/india-states.json`).then((r) => (r.ok ? r.json() : null)).then((g) => { if (g && mapRef.current) L.geoJSON(g, { pane: 'indiaBase', interactive: false, style: { fillColor: '#f8fafc', fillOpacity: 1, color: '#94a3b8', weight: 1 } }).addTo(map); }).catch(() => null);
      setTimeout(() => { if (!ok) setBlocked(true); }, 8000);
      layerRef.current = L.layerGroup().addTo(map); mapRef.current = map; setReady(true); setTimeout(() => map.invalidateSize(), 50);
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => mapRef.current?.invalidateSize()); ro.observe(mapEl.current); }
    })();
    return () => { dead = true; ro?.disconnect(); if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; layerRef.current = null; } };
  }, []);

  useEffect(() => {
    const L = LRef.current, layer = layerRef.current, map = mapRef.current; if (!ready || !L || !layer || !map) return;
    layer.clearLayers(); const pts: [number, number][] = [];
    for (const r of shown) {
      const from = t.db.locs.find((l) => l.id === r.s.fromLocId), to = t.db.locs.find((l) => l.id === r.s.toLocId);
      if (sel === r.s.sin && from && to) L.polyline([[from.lat, from.lon], [r.lat, r.lon], [to.lat, to.lon]], { color: '#6366f1', weight: 3, dashArray: '6 6' }).addTo(layer);
      const c = COLOR[r.health], big = sel === r.s.sin ? 26 : 20;
      const icon = L.divIcon({ className: '', iconSize: [big, big], iconAnchor: [big / 2, big / 2], popupAnchor: [0, -big / 2], html: `<span style="display:flex;align-items:center;justify-content:center;width:${big}px;height:${big}px;border-radius:50%;background:${c};border:3px solid #fff;box-shadow:0 0 0 1px rgba(15,23,42,.5);color:#fff;font:700 10px system-ui">🚚</span>` });
      const m = L.marker([r.lat, r.lon], { icon, title: `${r.s.vehicleNo}` }).addTo(layer);
      m.bindPopup(`<div style="min-width:200px;font:12px/1.45 system-ui"><b>${esc(r.s.vehicleNo)}</b> · ${esc(r.s.sin)}<br>${esc(r.lane)}<br>Dispatch plant ${esc(r.plant)}<br>${esc(r.source)} · ${r.at ? esc(new Date(r.at).toLocaleString('en-IN')) : 'no fix'}<br>${r.etaIn != null ? `ETA in ${Math.max(0, Math.round(r.etaIn))} h` : ''}</div>`);
      m.on('click', () => setSel(r.s.sin)); pts.push([r.lat, r.lon]);
    }
    if (pts.length && !fitted.current) { map.fitBounds(pts, { padding: [40, 40], maxZoom: 9 }); fitted.current = true; }
  }, [shown, sel, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const focus = (r: Row) => { setSel(r.s.sin); mapRef.current?.setView([r.lat, r.lon], Math.max(mapRef.current.getZoom(), 8)); };
  const tone = { ok: 'green', stale: 'amber', late: 'red' } as const;
  return (
    <div className="space-y-4">
      <PageHead title="On-road Monitoring" sub="Dispatches that have left and are not yet delivered: where they are now" />
      <div className="rounded-xl bg-amberBg px-4 py-2 text-xs font-bold text-amber">Positions come from ULIP / Gati Shakti once it is connected; until then they are manual checkpoints and the system&apos;s estimate along the lane. The source of every position is shown.</div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['On the road', kpi.road, 'blue'], ['Delayed', kpi.late, 'red'], [`No fresh position (> ${STALE_H} h or estimated)`, kpi.stale, 'amber'], ['Arriving within 6 h', kpi.soon, 'green']].map(([l, v, c]) => <div key={String(l)} className="card p-3"><div className="text-[11px] font-extrabold uppercase tracking-wide text-inkSoft">{l}</div><div className={`text-3xl font-extrabold tabular-nums ${c === 'red' && Number(v) ? 'text-red' : ''}`}>{v}</div></div>)}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-inkSoft">
        <select className="input !w-auto !py-1.5 text-xs" value={plant} onChange={(e) => { setPlant(e.target.value); setLane(''); }}><option value="">All dispatch plants</option>{plants.map((p) => <option key={p}>{p}</option>)}</select>
        <select className="input !w-auto !py-1.5 text-xs" value={lane} onChange={(e) => setLane(e.target.value)}><option value="">All lanes</option>{lanes.map((l) => <option key={l}>{l}</option>)}</select>
        <input type="search" className="input !w-56 !py-1.5 text-xs" placeholder="Trip, vehicle or driver" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="ml-auto flex items-center gap-3 font-semibold"><span><i className="mr-1 inline-block h-3 w-3 rounded-full bg-green" />on time</span><span><i className="mr-1 inline-block h-3 w-3 rounded-full bg-amber" />no fresh position</span><span><i className="mr-1 inline-block h-3 w-3 rounded-full bg-red" />delayed</span></span>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-border"><div ref={mapEl} className="h-[460px] w-full bg-[#dbe7f3]" />
        {blocked && <div className="absolute right-3 top-3 z-[1000] max-w-[19rem] rounded-xl bg-white/95 p-2 text-xs font-bold text-amber shadow">The street map is blocked on this network; trucks are shown on India&apos;s outline.</div>}</div>
      <Card pad={false}>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-appBg text-left text-xs text-inkSoft"><th className="px-3 py-2">Trip</th><th>Vehicle · driver</th><th>Dispatch plant</th><th>Lane</th><th>Left</th><th>Last position</th><th>Source</th><th>ETA</th><th>State</th></tr></thead><tbody>
          {shown.map((r) => <tr key={r.s.sin} className={`cursor-pointer border-t border-border/60 hover:bg-appBg/60 ${sel === r.s.sin ? 'bg-rust/5' : ''}`} onClick={() => focus(r)}>
            <td className="px-3 py-2 font-bold">{r.s.sin}</td><td>{r.s.vehicleNo}<div className="hint">{r.s.driver}</div></td><td>{r.plant}</td><td>{r.lane}</td><td>{r.s.departedAt ? fmtDT(r.s.departedAt) : '—'}</td>
            <td>{r.place || '—'}<div className="hint">{r.at ? `${r.ageH != null ? (r.ageH < 1 ? `${Math.round(r.ageH * 60)} min` : `${r.ageH.toFixed(1)} h`) : ''} ago` : ''}</div></td><td>{r.source}</td><td>{r.s.etaAt ? fmtDT(r.s.etaAt) : '—'}</td><td><Pill tone={tone[r.health]}>{r.health === 'ok' ? 'On time' : r.health === 'late' ? 'Delayed' : 'No fresh fix'}</Pill></td></tr>)}
          {shown.length === 0 && <tr><td colSpan={9} className="px-3 py-6 text-center text-sm text-inkSoft">No dispatch is on the road{plant || lane || q ? ' for this filter' : ''}.</td></tr>}
        </tbody></table></div>
      </Card>
    </div>
  );
}
