import * as THREE from 'three';

/** Indian registration number in plate form: "HR55AB1234" -> "HR 55 AB 1234". Anything else is shown as typed (upper case). */
export function formatPlate(raw: string): string {
  const v = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/.exec(v);
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : String(raw || '').toUpperCase().trim();
}

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); if (g) draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

/** Yellow commercial-vehicle plate (black letters, blue IND strip), 500 x 120 mm proportions. */
export function plateTexture(text: string): THREE.CanvasTexture {
  return canvasTex(1024, 256, (g) => {
    g.fillStyle = '#111'; rrect(g, 0, 0, 1024, 256, 26); g.fill();
    g.fillStyle = '#f6c500'; rrect(g, 10, 10, 1004, 236, 20); g.fill();
    g.fillStyle = '#1b3a8a'; g.fillRect(10, 10, 112, 236);
    g.fillStyle = '#fff'; g.font = '700 46px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('IND', 66, 214);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(66, 92, 30, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(66 + Math.cos(a) * 8, 92 + Math.sin(a) * 8); g.lineTo(66 + Math.cos(a) * 28, 92 + Math.sin(a) * 28); g.stroke(); }
    const t = text || '-- -- -- ----';
    let size = 150; g.fillStyle = '#0b0b0b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = `800 ${size}px "Arial Narrow", "Arial Black", Impact, sans-serif`; size -= 6; } while (g.measureText(t).width > 840 && size > 50);
    g.fillText(t, 578, 134);
  });
}

/** Side label on the cargo body: the indent the truck serves (indent, PO, transporter). */
export function tagTexture(lines: string[]): THREE.CanvasTexture {
  return canvasTex(1024, 256, (g) => {
    g.fillStyle = 'rgba(255,255,255,0.94)'; rrect(g, 4, 4, 1016, 248, 28); g.fill();
    g.strokeStyle = '#1e3a8a'; g.lineWidth = 8; rrect(g, 8, 8, 1008, 240, 24); g.stroke();
    g.fillStyle = '#1e3a8a'; g.textAlign = 'left'; g.textBaseline = 'middle';
    const L = lines.filter(Boolean).slice(0, 3), n = Math.max(1, L.length), rowH = 232 / n;
    L.forEach((t, i) => { let size = Math.min(i === 0 ? 76 : 54, rowH * 0.78); do { g.font = `${i === 0 ? 800 : 700} ${size}px Arial, sans-serif`; size -= 4; } while (g.measureText(t).width > 940 && size > 24); g.fillStyle = i === 0 ? '#1e3a8a' : '#334155'; g.fillText(t, 40, 12 + (i + 0.5) * rowH); });
  });
}

export interface TruckOpts { L: number; W: number; H: number; deckH: number; plate: string; tag: string[] }

/** The truck without its cargo, in three.js coordinates: x along the truck (cab at x < 0, rear door at x = L), y up (ground = 0), z across (centre = W/2).
 *  The cargo floor is at y = deckH; the cartons are placed by the viewer on top of it. Returns the group and everything that must be disposed. */
export function buildTruck(o: TruckOpts): { group: THREE.Group; dispose: () => void } {
  const { L, W, H, deckH } = o, G = new THREE.Group(), disp: { dispose: () => void }[] = [];
  const mat = <M extends THREE.Material>(m: M) => { disp.push(m); return m; };
  const geo = <T extends THREE.BufferGeometry>(g: T) => { disp.push(g); return g; };
  const put = (m: THREE.Mesh, x: number, y: number, z: number, parent: THREE.Object3D = G) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const box = (w: number, h: number, d: number, m: THREE.Material) => new THREE.Mesh(geo(new THREE.BoxGeometry(w, h, d)), m);
  const cz = W / 2;                                           // truck centre line (three z)
  const paint = mat(new THREE.MeshStandardMaterial({ color: 0x1d4f9c, roughness: 0.45, metalness: 0.25 }));
  const paintWhite = mat(new THREE.MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.5, metalness: 0.1 }));
  const dark = mat(new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.8, metalness: 0.3 }));
  const steel = mat(new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.35, metalness: 0.8 }));
  const glass = mat(new THREE.MeshStandardMaterial({ color: 0x0f2a44, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.88 }));
  const tyre = mat(new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.95 }));
  const lamp = mat(new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe08a, emissiveIntensity: 0.9 }));
  const red = mat(new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0x7a0000, emissiveIntensity: 0.5 }));
  const cabW = Math.min(W * 0.98, 2.5), cabL = 1.95, roof = 3.05, sill = deckH - 0.55;

  // ---- chassis: two ladder rails, cross members, fuel tank, rear under-run bar with reflective stripes
  const railLen = L + cabL - 0.35;
  for (const s of [-1, 1]) put(box(railLen, 0.22, 0.1, dark), (L - cabL + 0.35) / 2, deckH - 0.27, cz + s * 0.46);
  for (let x = 0.4; x < L; x += 1.1) put(box(0.1, 0.12, 0.98, dark), x, deckH - 0.3, cz);
  const tank = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.28, 0.28, 1.0, 20)), steel); tank.rotation.z = Math.PI / 2; put(tank, Math.min(L * 0.3, 2.4), deckH - 0.55, cz + 0.74);
  const bar = put(box(0.1, 0.22, W * 0.92, dark), L + 0.18, deckH - 0.45, cz);
  for (let i = 0; i < 6; i++) put(box(0.105, 0.2, W * 0.92 / 12, i % 2 ? red : paintWhite), L + 0.18, deckH - 0.45, cz - W * 0.46 + (i * 2 + 1) * (W * 0.92 / 12));
  void bar;

  // ---- wheels: front axle under the cab, one rear axle on short bodies, tandem on long ones; dual tyres at the rear
  const axles: { x: number; dual: boolean }[] = [{ x: -cabL + 0.95, dual: false }];
  if (L > 6.6) axles.push({ x: L - 2.55, dual: true }, { x: L - 1.3, dual: true }); else axles.push({ x: L - 1.25, dual: true });
  const R = 0.52, track = Math.min(W, 2.5) / 2 - 0.16;
  const wheel = (x: number, z: number) => {
    const w = new THREE.Group(); w.position.set(x, R, z);
    const t = new THREE.Mesh(geo(new THREE.CylinderGeometry(R, R, 0.3, 28)), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true; w.add(t);
    const rim = new THREE.Mesh(geo(new THREE.CylinderGeometry(R * 0.58, R * 0.58, 0.32, 20)), steel); rim.rotation.x = Math.PI / 2; w.add(rim);
    const hub = new THREE.Mesh(geo(new THREE.CylinderGeometry(R * 0.22, R * 0.22, 0.34, 12)), dark); hub.rotation.x = Math.PI / 2; w.add(hub);
    G.add(w);
  };
  for (const a of axles) {
    put(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.07, 0.07, track * 2, 10)), dark).rotateX(Math.PI / 2) as THREE.Mesh, a.x, R, cz);
    for (const s of [-1, 1]) { wheel(a.x, cz + s * track); if (a.dual) wheel(a.x, cz + s * (track - 0.32)); }
    for (const s of [-1, 1]) put(box(0.04, 0.5, 0.42, dark), a.x - R - 0.12, 0.45, cz + s * (track + 0.02));   // mud flaps
  }

  // ---- cab: side profile extruded across the width (front is at x = -cabL), then glass, grille, lamps, bumper, mirrors, steps
  const prof = new THREE.Shape();
  prof.moveTo(0, sill); prof.lineTo(0, roof); prof.lineTo(-1.22, roof); prof.lineTo(-1.74, 2.02); prof.lineTo(-cabL, 1.9); prof.lineTo(-cabL, sill + 0.05); prof.lineTo(-cabL + 0.18, sill); prof.closePath();
  const cabGeo = geo(new THREE.ExtrudeGeometry(prof, { depth: cabW, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, steps: 1 })); cabGeo.translate(0, 0, -cabW / 2);
  put(new THREE.Mesh(cabGeo, paint), 0, 0, cz);
  put(box(0.5, 0.06, cabW * 0.9, paintWhite), -0.55, roof + 0.07, cz);                                          // roof deflector
  const wsLen = Math.hypot(0.52, roof - 2.02) - 0.18, wsAng = Math.atan2(roof - 2.02, 0.52);
  const ws = new THREE.Mesh(geo(new THREE.PlaneGeometry(wsLen, cabW * 0.88)), glass); ws.rotation.x = -Math.PI / 2;
  const wsG = new THREE.Group(); wsG.rotation.z = wsAng;
  const nx = -Math.sin(wsAng), ny = Math.cos(wsAng);                                // forward-up normal of the slope, the glass sits 9 cm in front of the cab shell
  wsG.position.set(-1.48 + nx * 0.09, (roof + 2.02) / 2 + ny * 0.09, cz); wsG.add(ws); G.add(wsG);
  const winShape = new THREE.Shape(); winShape.moveTo(-0.15, 2.0); winShape.lineTo(-0.15, 2.8); winShape.lineTo(-1.15, 2.8); winShape.lineTo(-1.62, 2.06); winShape.closePath();
  const winGeo = geo(new THREE.ExtrudeGeometry(winShape, { depth: 0.02, bevelEnabled: false }));
  for (const s of [-1, 1]) { const m = new THREE.Mesh(winGeo, glass); m.position.set(0, 0, cz + s * (cabW / 2 + 0.052) - (s < 0 ? 0.02 : 0)); G.add(m); put(box(0.02, 0.9, 0.03, dark), -0.82, 1.4, cz + s * (cabW / 2 + 0.06)); }   // side glass + door seam
  put(box(0.12, 0.62, cabW * 0.66, dark), -cabL - 0.02, 0.95, cz);                                              // grille
  for (let i = 0; i < 4; i++) put(box(0.13, 0.035, cabW * 0.62, steel), -cabL - 0.025, 0.74 + i * 0.13, cz);
  for (const s of [-1, 1]) { put(box(0.1, 0.24, 0.42, lamp), -cabL - 0.02, 0.98, cz + s * (cabW / 2 - 0.34)); put(box(0.08, 0.1, 0.3, lamp), -cabL - 0.03, 0.62, cz + s * (cabW / 2 - 0.3)); }
  put(box(0.3, 0.3, cabW * 1.02, dark), -cabL - 0.1, sill + 0.05, cz);                                           // front bumper
  put(box(0.18, 0.05, 0.9, steel), -cabL - 0.02, 1.4, cz).scale.set(1, 1, 1);                                    // wiper park / logo bar
  for (const s of [-1, 1]) {                                                                                    // mirrors on arms
    put(box(0.04, 0.04, 0.34, dark), -1.45, 2.2, cz + s * (cabW / 2 + 0.17));
    put(box(0.07, 0.42, 0.2, dark), -1.45, 2.05, cz + s * (cabW / 2 + 0.36));
    put(box(0.5, 0.06, 0.22, steel), -0.7, sill + 0.15, cz + s * (cabW / 2 + 0.09));                              // cab step
  }
  const stack = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 12)), steel); put(stack, 0.25, 2.55, cz + cabW / 2 - 0.2);   // exhaust stack behind the cab
  put(box(0.3, 0.3, 0.05, paintWhite), -cabL + 0.02, 1.62, cz + cabW / 2 + 0.07).visible = false;

  // ---- cargo body: solid floor deck, front wall, translucent side walls and roof with ribs, rear doors swung open
  const deck = put(box(L, 0.08, W, mat(new THREE.MeshStandardMaterial({ color: 0x7a5c3c, roughness: 0.85 }))), L / 2, deckH - 0.04, cz); void deck;
  put(box(0.08, H, W, paintWhite), -0.04, deckH + H / 2, cz);                                                   // front wall behind the cab
  const wallMat = mat(new THREE.MeshStandardMaterial({ color: 0xcfd9e6, transparent: true, opacity: 0.13, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  for (const s of [-1, 1]) { const w = new THREE.Mesh(geo(new THREE.PlaneGeometry(L, H)), wallMat); w.position.set(L / 2, deckH + H / 2, cz + s * W / 2); G.add(w); }
  const roofM = new THREE.Mesh(geo(new THREE.PlaneGeometry(L, W)), wallMat); roofM.rotation.x = Math.PI / 2; roofM.position.set(L / 2, deckH + H, cz); G.add(roofM);
  const rib = mat(new THREE.MeshStandardMaterial({ color: 0x48546a, roughness: 0.5, metalness: 0.6 }));
  const posts = Math.max(2, Math.round(L / 1.2));
  for (let i = 0; i <= posts; i++) for (const s of [-1, 1]) put(box(0.07, H + 0.08, 0.07, rib), (L * i) / posts, deckH + H / 2, cz + s * W / 2);
  for (const s of [-1, 1]) { put(box(L + 0.08, 0.08, 0.08, rib), L / 2, deckH + H, cz + s * W / 2); put(box(L + 0.08, 0.08, 0.1, rib), L / 2, deckH + 0.04, cz + s * (W / 2 + 0.02)); }
  for (let i = 0; i <= posts; i++) put(box(0.06, 0.06, W, rib), (L * i) / posts, deckH + H, cz);               // roof bows
  put(box(0.08, 0.08, W + 0.08, rib), L, deckH + H, cz);                                                         // door header
  for (const s of [-1, 1]) { const d = box(0.05, H - 0.04, W / 2 - 0.02, paintWhite); const pv = new THREE.Group(); pv.position.set(L + 0.02, deckH + H / 2, cz + s * (W / 2)); pv.rotation.y = s * (Math.PI * 0.62); d.position.set(0, 0, -s * (W / 4 - 0.01)); d.castShadow = true; pv.add(d); G.add(pv); }   // doors open, folded back

  // ---- number plates (front and rear) and the indent label on the body sides
  const plateMat = mat(new THREE.MeshStandardMaterial({ map: plateTexture(formatPlate(o.plate)), roughness: 0.4 })); disp.push(plateMat.map as THREE.Texture);
  const pg = geo(new THREE.PlaneGeometry(0.66, 0.165));
  const front = new THREE.Mesh(pg, plateMat); front.rotation.y = -Math.PI / 2; front.position.set(-cabL - 0.262, sill + 0.22, cz); G.add(front);
  const rear = new THREE.Mesh(pg, plateMat); rear.rotation.y = Math.PI / 2; rear.position.set(L + 0.246, deckH - 0.45, cz); G.add(rear);
  put(box(0.02, 0.2, 0.72, dark), L + 0.235, deckH - 0.45, cz).castShadow = false;
  if (o.tag.filter(Boolean).length) {
    const tt = tagTexture(o.tag), tm = mat(new THREE.MeshStandardMaterial({ map: tt, roughness: 0.6, transparent: true })); disp.push(tt);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(Math.min(2.6, L * 0.5), Math.min(2.6, L * 0.5) / 4)), tm); m.position.set(Math.min(1.9, L * 0.3), deckH + H * 0.62, cz + s * (W / 2 + 0.012)); if (s < 0) m.rotation.y = Math.PI; G.add(m); }
  }
  return { group: G, dispose: () => { for (const d of disp) d.dispose(); } };
}
