/**
 * HOGWARTS PROPS (3/3) – places: the Great Hall, the moving-staircase hall, Snape's dungeon, Platform 9¾ with the Hogwarts Express, the lake.
 * ---------------------------------------------------------------------------
 *  greatHall      80 × 184 × 52: four house tables with benches, plates and goblets, the raised staff table with golden chairs, the golden
 *                 owl lectern, four house banners, 16 tall moonlit windows (they can blow out at `burstAt`), an enchanted night-sky ceiling with
 *                 rafters, torches, ~220 floating candles and ~220 students that stand up (`standAt`) and cheer (`cheerAt`..`cheerEnd`)
 *  grandStairs    a 70 × 70 × 130 stairwell: five stone flights that swing between landings, 14 talking portraits, torches, candles, armour
 *  dungeon        vaulted potions classroom: three bubbling cauldrons, shelves of glowing jars, hanging herbs, a long desk
 *  steamTrain     the red Hogwarts Express (engine, tender and four carriages, spinning wheels, steam puffs); platform9  the station
 *  lakeWater      the black lake
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { floatingCandles, instancedPeople, portrait, cauldron, potionShelf } from './props_hog.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const STONE = (c = 0x8d8a84, rep = 4) => M(c, 0.9, { surface: 'stone', repeat: rep });
const glowTex = (hex) => cv(64, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g = (c.g * 255) | 0, b = (c.b * 255) | 0, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, `rgba(${r},${g},${b},0.85)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
const flameSprite = (size = 4, hex = 0xffa040) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); return s; };

function crest(kind, w, h) {
  return cv(256, Math.round(256 * h / w), (x, W, H) => {
    const P = { g: ['#9b1c1c', '#e0b432'], s: ['#1f6a3a', '#cfd6dc'], r: ['#1f3f8a', '#b8793a'], h: ['#e8c832', '#1a1a1a'] }[kind];
    x.fillStyle = P[0]; x.fillRect(0, 0, W, H); x.fillStyle = P[1]; x.fillRect(0, 0, W, 12); x.fillRect(0, H - 28, W, 12);
    for (let i = 0; i < 4; i++) { x.fillRect(10 + i * ((W - 20) / 4), H - 16, 3, 14); } x.fillStyle = P[1]; x.strokeStyle = P[1];
    const cx = W / 2, cy = H * 0.4; x.beginPath(); x.moveTo(cx - 70, cy - 70); x.lineTo(cx + 70, cy - 70); x.lineTo(cx + 70, cy + 20); x.quadraticCurveTo(cx + 60, cy + 90, cx, cy + 110); x.quadraticCurveTo(cx - 60, cy + 90, cx - 70, cy + 20); x.closePath(); x.lineWidth = 8; x.stroke();
    x.fillStyle = P[1];
    if (kind === 'g') { for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; x.beginPath(); x.ellipse(cx + Math.cos(a) * 34, cy - 4 + Math.sin(a) * 34, 14, 22, a + 1.57, 0, 6.283); x.fill(); } x.fillStyle = P[0]; x.beginPath(); x.ellipse(cx, cy - 2, 26, 30, 0, 0, 6.283); x.fill(); x.fillStyle = P[1]; x.beginPath(); x.moveTo(cx - 14, cy - 8); x.lineTo(cx - 4, cy + 6); x.lineTo(cx - 20, cy + 6); x.fill(); x.beginPath(); x.moveTo(cx + 14, cy - 8); x.lineTo(cx + 4, cy + 6); x.lineTo(cx + 20, cy + 6); x.fill(); x.fillRect(cx - 5, cy + 6, 10, 14); }
    if (kind === 's') { x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + 36, cy - 52); x.bezierCurveTo(cx - 60, cy - 36, cx + 60, cy + 10, cx - 36, cy + 48); x.stroke(); x.beginPath(); x.arc(cx + 38, cy - 52, 14, 0, 6.283); x.fill(); }
    if (kind === 'r') { x.beginPath(); x.moveTo(cx, cy - 40); x.lineTo(cx + 80, cy - 14); x.lineTo(cx + 46, cy + 8); x.lineTo(cx + 66, cy + 40); x.lineTo(cx, cy + 20); x.lineTo(cx - 66, cy + 40); x.lineTo(cx - 46, cy + 8); x.lineTo(cx - 80, cy - 14); x.closePath(); x.fill(); x.fillStyle = P[0]; x.beginPath(); x.arc(cx, cy - 12, 12, 0, 6.283); x.fill(); }
    if (kind === 'h') { x.beginPath(); x.ellipse(cx, cy + 4, 46, 38, 0, 0, 6.283); x.fill(); x.fillStyle = '#e8e0d0'; x.fillRect(cx - 8, cy - 34, 16, 64); x.fillStyle = P[1]; x.beginPath(); x.arc(cx - 30, cy - 28, 8, 0, 6.283); x.arc(cx + 30, cy - 28, 8, 0, 6.283); x.fill(); }
  });
}

// ───────────────────────────── Great Hall ─────────────────────────────
export function greatHall({ seed = 3, standAt = Infinity, cheerAt = Infinity, cheerEnd = Infinity, burstAt = Infinity, candles = 220 } = {}) {
  const g = new THREE.Group(), R = rng(seed), halfW = 40, L = 92, H = 52, stone = STONE(0x7e7a74, 6), dark = STONE(0x4a4742, 3), wood = M(0x5a3a1e, 0.65, { surface: 'wood', repeat: 4 }), gold = M(0xd8a82a, 0.3, { metalness: 0.9, surface: 'none' });
  // floor, walls, back wall with arches
  const floor = mesh(new THREE.PlaneGeometry(halfW * 2, L * 2), M(0x5b5852, 0.9, { surface: 'stone', repeat: 22 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2; g.add(floor);
  for (const sx of [-1, 1]) { g.add(mesh(rbox(3, H, L * 2, 0.4), stone, sx * (halfW + 1.5), H / 2, 0)); for (let i = 0; i < 12; i++) g.add(mesh(rbox(3, H, 2.6, 0.2), dark, sx * (halfW - 0.1), H / 2, -L + 8 + i * 16.6)); }
  g.add(mesh(rbox(halfW * 2 + 6, H, 3, 0.4), stone, 0, H / 2, -L - 1.5)); g.add(mesh(rbox(halfW * 2 + 6, H, 3, 0.4), stone, 0, H / 2, L + 1.5));
  // tall moonlit windows (arched panes, mullions); the ones on +x can blow out at burstAt
  const panes = [], moon = new THREE.MeshBasicMaterial({ color: 0x8fb0ff, toneMapped: false, transparent: true, opacity: 0.9 });
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -L + 14 + i * 24, win = new THREE.Group(); win.position.set(sx * (halfW - 0.2), 25, z); win.rotation.y = -sx * Math.PI / 2; g.add(win);
    const pane = new THREE.Group(); win.add(pane); pane.add(mesh(new THREE.PlaneGeometry(9, 26), moon, 0, -2, 0.1)); const arch = mesh(new THREE.CircleGeometry(4.5, 22, 0, Math.PI), moon, 0, 11, 0.1); pane.add(arch);
    for (let k = -1; k <= 1; k++) pane.add(mesh(rbox(0.3, 24, 0.3, 0.05), dark, k * 3, -1, 0.22)); for (let k = 0; k < 5; k++) pane.add(mesh(rbox(9, 0.3, 0.3, 0.05), dark, 0, -9 + k * 6, 0.22));
    win.add(mesh(rbox(10.6, 28.5, 0.6, 0.15), dark, 0, -1.5, -0.05)); win.add(mesh(new THREE.TorusGeometry(5.3, 0.55, 8, 24, Math.PI), dark, 0, 11.7, -0.05));
    panes.push({ pane, sx, i }); }
  // ceiling: the enchanted night sky + rafters
  const skyT = cv(1024, 1024, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#060a1c'); gr.addColorStop(1, '#16203c'); x.fillStyle = gr; x.fillRect(0, 0, W, H); const r = rng(4); for (let i = 0; i < 460; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; x.beginPath(); x.arc(r() * W, r() * H, 0.6 + r() * 1.6, 0, 6.28); x.fill(); } for (let i = 0; i < 50; i++) { x.fillStyle = `rgba(30,40,70,${0.1 + r() * 0.2})`; x.beginPath(); x.ellipse(r() * W, r() * H, 60 + r() * 140, 20 + r() * 40, r(), 0, 6.28); x.fill(); } });
  const sky = mesh(new THREE.PlaneGeometry(halfW * 2, L * 2), new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false, color: 0xbfc8e8 }), 0, H + 4, 0); sky.rotation.x = Math.PI / 2; g.add(sky);
  for (let i = 0; i < 16; i++) { const z = -L + 8 + i * 11.8, arc = new THREE.Group(); arc.position.z = z; g.add(arc); for (let k = 0; k < 14; k++) { const a0 = (k / 14) * Math.PI, a1 = ((k + 1) / 14) * Math.PI, x0 = Math.cos(a0) * halfW * 0.96, y0 = H - 6 + Math.sin(a0) * 9, x1 = Math.cos(a1) * halfW * 0.96, y1 = H - 6 + Math.sin(a1) * 9, len = Math.hypot(x1 - x0, y1 - y0); const b = mesh(rbox(len + 0.4, 1.6, 2.2, 0.2), wood, (x0 + x1) / 2, (y0 + y1) / 2, 0); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); arc.add(b); } }
  // house tables + benches + plates/goblets (instanced)
  const tabX = [-27, -9, 9, 27], robe = [0x5a1414, 0x1a2a5a, 0x6a5214, 0x14441e], hair = [0x2a1a10, 0x6a4a22, 0xc9a24a, 0x14100c, 0xa23c1e];
  const nPlate = tabX.length * 2 * 30, plates = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 0.8, 0.12, 14), gold, nPlate), cups = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.2, 0.8, 8), gold, nPlate), m4 = new THREE.Matrix4(); let pi = 0;
  const spots = [];
  tabX.forEach((tx, ti) => {
    g.add(mesh(rbox(6.4, 0.5, 118, 0.12), M(0x6a4326, 0.6, { surface: 'wood', repeat: 6 }), tx, 4.1, -2)); for (const dz of [-52, -26, 0, 26, 52]) for (const sx of [-1, 1]) g.add(mesh(rbox(0.7, 4.1, 0.7, 0.1), wood, tx + sx * 2.6, 2.05, dz));
    g.add(mesh(rbox(6.8, 0.2, 118.4, 0.06), M(0xb9b09a, 0.85, { surface: 'fabric' }), tx, 4.42, -2));
    for (const sx of [-1, 1]) { g.add(mesh(rbox(1.7, 0.4, 118, 0.1), wood, tx + sx * 4.6, 2.5, -2)); for (const dz of [-50, -20, 10, 40]) g.add(mesh(rbox(0.5, 2.5, 1.2, 0.1), wood, tx + sx * 4.6, 1.25, dz));
      for (let k = 0; k < 28; k++) { const z = -56 + k * 4.2, ry = sx > 0 ? -Math.PI / 2 : Math.PI / 2; spots.push([tx + sx * 4.6, 3.4, z, ry, robe[ti], hair[Math.floor(R() * hair.length)]]); if (k % 1 === 0 && pi < nPlate) { m4.makeTranslation(tx + sx * 1.8, 4.6, z); plates.setMatrixAt(pi, m4); m4.makeTranslation(tx + sx * 0.6, 4.95, z + 1.1); cups.setMatrixAt(pi++, m4); } } }
  });
  plates.count = cups.count = pi; g.add(plates, cups); [plates, cups].forEach((m) => { m.castShadow = true; });
  const people = instancedPeople({ spots, standAt, cheerAt, cheerEnd, seed: seed + 1 }); g.add(people);
  // staff table on a dais, nine golden chairs, a lectern with the golden owl
  g.add(mesh(rbox(70, 3.0, 22, 0.3), M(0x5a5650, 0.7, { surface: 'stone', repeat: 4 }), 0, 1.5, -L + 12)); g.add(mesh(rbox(60, 0.6, 5.6, 0.12), M(0x6a4326, 0.6, { surface: 'wood', repeat: 5 }), 0, 7.4, -L + 14)); g.add(mesh(rbox(60.4, 0.2, 5.8, 0.05), M(0xf0e8d4, 0.8, { surface: 'fabric' }), 0, 7.75, -L + 14));
  for (let i = 0; i < 9; i++) { const x = -24 + i * 6, big = i === 4; g.add(mesh(rbox(3.2, 0.6, 3.0, 0.1), gold, x, 4.4, -L + 10.2)); g.add(mesh(rbox(3.2, big ? 9.5 : 7.6, 0.7, 0.2), gold, x, big ? 8.7 : 7.8, -L + 8.6)); if (big) { g.add(mesh(new THREE.ConeGeometry(0.5, 1.4, 6), gold, x - 1.4, 14, -L + 8.6)); g.add(mesh(new THREE.ConeGeometry(0.5, 1.4, 6), gold, x + 1.4, 14, -L + 8.6)); } }
  const owl = new THREE.Group(); owl.position.set(-30, 3.0, -L + 36); g.add(owl); owl.add(mesh(rbox(3, 6.5, 3, 0.2), wood, 0, 3.2, 0)); owl.add(mesh(new THREE.SphereGeometry(1.6, 14, 10), gold, 0, 8, 0)); owl.add(mesh(new THREE.SphereGeometry(1.1, 12, 10), gold, 0, 9.9, 0.4)); for (const sx of [-1, 1]) owl.add(mesh(new THREE.BoxGeometry(0.2, 3.2, 2.2), gold, sx * 1.9, 8, -0.2));
  // banners behind the staff table
  ['g', 'r', 'h', 's'].forEach((k, i) => { const x = -27 + i * 18, tex = crest(k, 11, 32), b = mesh(new THREE.PlaneGeometry(11, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }), x, 33, -L + 0.4); b.castShadow = false; g.add(b); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 12.5, 8).rotateZ(Math.PI / 2), gold, x, 49.4, -L + 0.5)); });
  // torches (with a few real lights) + candles
  const lights = [], torchPos = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) torchPos.push([sx * (halfW - 1), 13, -L + 14 + i * 24 + 12, sx]);
  torchPos.forEach(([x, y, z, sx]) => { g.add(mesh(rbox(0.6, 3.2, 0.6, 0.1), M(0x2a2a2e, 0.5, { metalness: 0.7, surface: 'metal' }), x, y, z)); const f = flameSprite(4.2, 0xff9a30); f.position.set(x - sx * 0.1, y + 2.4, z); g.add(f); });
  [[-26, 22, -50], [26, 22, -50], [-26, 22, 30], [26, 22, 30], [0, 26, -70], [0, 28, 0]].forEach(([x, y, z], i) => { const l = new THREE.PointLight(0xff9a50, 240, 110, 1.6); l.position.set(x, y, z); g.add(l); lights.push(l); });
  const cand = floatingCandles({ count: candles, area: [-36, 30, -80, 36, 44, 84], seed: seed + 2 }); g.add(cand);
  g.userData.windows = panes.map((p) => [p.sx * (halfW - 0.5), 25, -L + 14 + p.i * 24]);
  g.userData.tick = (t) => { people.userData.tick(t); cand.userData.tick(t); const burst = t >= burstAt; panes.forEach(({ pane, sx, i }) => { pane.visible = !(burst && sx > 0 && (i === 2 || i === 3 || i === 4)); }); lights.forEach((l, i) => { l.intensity = 240 * (1 + Math.sin(t * 7 + i * 1.7) * 0.06); }); };
  g.userData.tick(0);
  return shadowed(g, true, true);
}

// ───────────────────────────── the stairwell ─────────────────────────────
export function grandStairs({ seed = 2 } = {}) {
  const g = new THREE.Group(), R = rng(seed), stone = STONE(0x817c74, 5), dark = STONE(0x4d4a46, 3), wood = M(0x5a3a1e, 0.65, { surface: 'wood', repeat: 2 }), W = 70, H = 130;
  const fl = mesh(new THREE.PlaneGeometry(W, W), M(0x5b5852, 0.9, { surface: 'stone', repeat: 12 }), 0, 0, 0); fl.rotation.x = -Math.PI / 2; g.add(fl);
  for (const [x, z, ry] of [[-W / 2, 0, Math.PI / 2], [W / 2, 0, -Math.PI / 2], [0, -W / 2, 0], [0, W / 2, Math.PI]]) { const w = new THREE.Group(); w.position.set(x, 0, z); w.rotation.y = ry; g.add(w); w.add(mesh(rbox(W + 4, H, 3, 0.3), stone, 0, H / 2, -1.5)); for (let i = 0; i < 5; i++) w.add(mesh(rbox(5, H, 2.2, 0.3), dark, -W / 2 + 6 + i * 14.5, H / 2, 0.4)); for (let k = 0; k < 6; k++) w.add(mesh(new THREE.TorusGeometry(W * 0.5, 1.0, 6, 24, Math.PI).rotateZ(0), dark, 0, 20 + k * 21 - 4, 0.8)).scale.set(1, 0.14, 1); }
  const ceil = mesh(new THREE.PlaneGeometry(W + 4, W + 4), M(0x4a4742, 0.9, { surface: 'stone', repeat: 8 }), 0, H, 0); ceil.rotation.x = Math.PI / 2; g.add(ceil);
  // landings every 26 studs on two opposite walls, then five swinging flights
  const flights = [];
  const flight = (x, y, z, ry, len, phase, swing) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, z); g.add(pivot); const body = new THREE.Group(); pivot.add(body); body.rotation.y = ry;
    const n = 24; for (let i = 0; i < n; i++) body.add(mesh(rbox(9, 0.7, 1.7, 0.1), stone, 0, 0.3 + i * 1.0, i * 1.5));
    body.add(mesh(rbox(9.6, 0.9, n * 1.62, 0.2), dark, 0, -0.5 + n * 0.5, n * 0.75)).rotation.x = -Math.atan2(1.0, 1.5);
    for (const sx of [-1, 1]) { const rail = mesh(rbox(0.5, 0.5, 40, 0.1), wood, sx * 4.6, 4.2 + n * 0.5, n * 0.75); rail.rotation.x = -Math.atan2(1.0, 1.5); body.add(rail); for (let i = 0; i < n; i += 3) body.add(mesh(rbox(0.3, 3.4, 0.3, 0.05), wood, sx * 4.6, 2.2 + i, i * 1.5)); }
    flights.push({ pivot, ry, phase, swing }); return pivot;
  };
  for (let k = 0; k < 5; k++) { const y = 3 + k * 24, x = (k % 2 ? 1 : -1) * 18; g.add(mesh(rbox(22, 1.6, 22, 0.2), stone, (k % 2 ? 1 : -1) * 24, y - 0.8, (k % 3 - 1) * 4)); flight(x, y, -12 + (k % 2) * 6, k % 2 ? Math.PI : 0, 24, k * 1.3, 1.1 + (k % 2) * 0.4); }
  // portraits, torches, armour
  for (let i = 0; i < 14; i++) { const wall = i % 4, y = 6 + Math.floor(i / 4) * 22 + R() * 4, u = -22 + R() * 44, p = portrait({ w: 5 + R() * 2, h: 7 + R() * 2, seed: i + 1, who: i }), pos = [[-W / 2 + 1.6, u, Math.PI / 2], [W / 2 - 1.6, u, -Math.PI / 2], [u, -W / 2 + 1.6, 0], [u, W / 2 - 1.6, Math.PI]][wall]; if (wall < 2) p.position.set(pos[0], y, pos[1]); else p.position.set(pos[0], y, pos[1]); p.rotation.y = pos[2]; g.add(p); }
  const lights = [];
  for (let i = 0; i < 16; i++) { const a = i * 1.57 + 0.3, x = Math.cos(a) * (W / 2 - 1.5) * (i % 2 ? 1 : 0.2) + (i % 2 ? 0 : (i % 4 - 1.5) * 20), z = (i % 2 ? -1 : 1) * (W / 2 - 1.2), y = 12 + Math.floor(i / 4) * 24; g.add(mesh(rbox(0.6, 3, 0.6, 0.1), M(0x2a2a2e, 0.5, { metalness: 0.7, surface: 'metal' }), x, y, z)); const f = flameSprite(4, 0xff9a30); f.position.set(x, y + 2.3, z); g.add(f); }
  [[0, 20, 0], [0, 60, 0], [0, 100, 0], [-20, 40, 20]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffa060, 900, 150, 1.4); l.position.set(x, y, z); g.add(l); lights.push(l); });
  const cand = floatingCandles({ count: 90, area: [-26, 8, -26, 26, 120, 26], seed: seed + 5 }); g.add(cand);
  g.userData.tick = (t) => { cand.userData.tick(t); flights.forEach(({ pivot, ry, phase, swing }) => { const c = Math.sin(t * 0.42 + phase); pivot.rotation.y = smooth(clamp01(c * 1.6 * 0.5 + 0.5)) * Math.PI * swing - Math.PI * swing * 0.5; }); g.children.forEach((c) => c.userData.tick?.(t)); lights.forEach((l, i) => { l.intensity = 900 * (1 + Math.sin(t * 6 + i) * 0.05); }); };
  g.userData.tick(0);
  return shadowed(g, true, true);
}

// ───────────────────────────── the dungeon ─────────────────────────────
export function dungeon({ seed = 4 } = {}) {
  const g = new THREE.Group(), R = rng(seed), stone = STONE(0x5c5e5a, 4), brick = M(0x4a4a46, 0.9, { surface: 'brick', repeat: 5 }), wood = M(0x4a2e18, 0.7, { surface: 'wood' });
  const fl = mesh(new THREE.PlaneGeometry(60, 52), M(0x45474a, 0.55, { surface: 'stone', repeat: 12 }), 0, 0, 0); fl.rotation.x = -Math.PI / 2; g.add(fl);
  for (const sx of [-1, 1]) g.add(mesh(rbox(2, 22, 52, 0.3), brick, sx * 30, 11, 0)); g.add(mesh(rbox(62, 22, 2, 0.3), brick, 0, 11, -26)); g.add(mesh(rbox(62, 22, 2, 0.3), brick, 0, 11, 26));
  const vault = mesh(new THREE.CylinderGeometry(30, 30, 52, 32, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), stone, 0, 14, 0); vault.rotation.set(0, Math.PI / 2, Math.PI / 2); vault.scale.set(1, 1, 0.55); g.add(vault);
  for (let i = 0; i < 6; i++) { const z = -22 + i * 8.8; for (let k = 0; k < 10; k++) { const a0 = (k / 10) * Math.PI, a1 = ((k + 1) / 10) * Math.PI, x0 = Math.cos(a0) * 28, y0 = 14 + Math.sin(a0) * 16, x1 = Math.cos(a1) * 28, y1 = 14 + Math.sin(a1) * 16; const b = mesh(rbox(Math.hypot(x1 - x0, y1 - y0) + 0.4, 1.4, 1.6, 0.15), STONE(0x3e403e, 2), (x0 + x1) / 2, (y0 + y1) / 2, z); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); g.add(b); } }
  const cols = [0x5fe05a, 0xb040e0, 0xff9a30]; [[-14, -6], [12, 4], [-2, 14]].forEach(([x, z], i) => { const c = cauldron({ s: 1.5, color: cols[i] }); c.position.set(x, 0, z); g.add(c); });
  [[-27, -10], [-27, 8], [27, -8], [27, 10]].forEach(([x, z], i) => { const s = potionShelf({ w: 16, rows: 4, seed: i + 2 }); s.position.set(x, 0, z); s.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(s); });
  g.add(mesh(rbox(26, 0.7, 6, 0.15), wood, 0, 5, -20)); for (const sx of [-1, 1]) g.add(mesh(rbox(1, 5, 4.4, 0.1), wood, sx * 11, 2.5, -20));
  for (let i = 0; i < 6; i++) { const x = -9 + i * 3.6; g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.3, 10), new THREE.MeshStandardMaterial({ color: [0x5fe05a, 0xb040e0, 0xff9a30, 0x40c0ff, 0xff4a6a, 0xf0e050][i], emissive: [0x5fe05a, 0xb040e0, 0xff9a30, 0x40c0ff, 0xff4a6a, 0xf0e050][i], emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }), x, 5.95, -20));}
  g.add(mesh(new THREE.SphereGeometry(0.9, 12, 10), M(0xe8e0cc, 0.6), 11, 5.8, -20.5)); g.add(mesh(new THREE.BoxGeometry(0.9, 0.5, 0.8), M(0xe8e0cc, 0.6), 11, 5.2, -19.8));
  for (let i = 0; i < 12; i++) { const x = -22 + R() * 44, z = -20 + R() * 40, h = 3 + R() * 2.5; const stem = mesh(new THREE.CylinderGeometry(0.04, 0.04, h, 4), M(0x3a2a14, 0.9), x, 22 - h / 2, z); g.add(stem); for (let k = 0; k < 4; k++) g.add(mesh(new THREE.ConeGeometry(0.28, 1.0, 5), M([0x4a6a2a, 0x7a8a3a, 0x6a4a2a][k % 3], 0.9, { surface: 'fabric' }), x + (k - 1.5) * 0.12, 22 - h - 0.3, z)); }
  const L1 = new THREE.PointLight(0xffa060, 420, 70, 1.6); L1.position.set(-24, 14, -22); g.add(L1); const L2 = new THREE.PointLight(0xffa060, 420, 70, 1.6); L2.position.set(24, 14, 22); g.add(L2);
  g.userData.tick = (t) => { g.children.forEach((c) => c.userData.tick?.(t)); };
  g.userData.tick(0);
  return shadowed(g, true, true);
}

// ───────────────────────────── station + train ─────────────────────────────
export function steamTrain({ speed = 1, cars = 4 } = {}) {
  const g = new THREE.Group(), red = M(0xa81818, 0.42, { surface: 'plastic' }), black = M(0x16181c, 0.4, { metalness: 0.7, surface: 'metal' }), gold = M(0xe6b422, 0.3, { metalness: 0.9, surface: 'none' }), maroon = M(0x7a1a1c, 0.5, { surface: 'plastic' });
  const eng = new THREE.Group(); g.add(eng);
  const boiler = mesh(new THREE.CylinderGeometry(2.9, 2.9, 18, 28), red, 0, 5.4, 6); boiler.rotation.x = Math.PI / 2; eng.add(boiler);
  for (const z of [-1, 4, 9, 13]) { const band = mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.45, 28), gold, 0, 5.4, z); band.rotation.x = Math.PI / 2; eng.add(band); }
  const smoke = mesh(new THREE.CylinderGeometry(2.95, 2.95, 3, 28), black, 0, 5.4, 16.6); smoke.rotation.x = Math.PI / 2; eng.add(smoke);
  eng.add(mesh(new THREE.CylinderGeometry(0.9, 1.3, 5.2, 18), black, 0, 9.4, 15.6)); eng.add(mesh(new THREE.CylinderGeometry(1.6, 0.9, 1.0, 18), black, 0, 12.2, 15.6));
  eng.add(mesh(new THREE.SphereGeometry(1.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 8.2, 8)); eng.add(mesh(new THREE.SphereGeometry(1.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 8.2, 2));
  eng.add(mesh(rbox(6.4, 7.8, 6.8, 0.3), red, 0, 6.8, -6)); eng.add(mesh(rbox(7.2, 0.7, 7.6, 0.2), black, 0, 10.9, -6)); eng.add(mesh(rbox(6.4, 1.2, 25, 0.2), black, 0, 1.9, 4.5));
  for (const sx of [-1, 1]) eng.add(mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({ color: 0xffc66a, toneMapped: false, side: THREE.DoubleSide }), sx * 3.22, 7.6, -6)).rotation.y = Math.PI / 2;
  const lamp = mesh(new THREE.SphereGeometry(0.9, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false }), 0, 5.4, 17.8); eng.add(lamp);
  const cow = mesh(new THREE.ConeGeometry(3.6, 3.4, 4), black, 0, 1.9, 19.4); cow.rotation.x = Math.PI / 2; cow.rotation.z = Math.PI / 4; eng.add(cow);
  const wheels = [], rods = [];
  for (const sx of [-1, 1]) { for (const z of [-5, 0, 5]) { const w = new THREE.Group(); w.position.set(sx * 3.4, 3.1, z); eng.add(w); const tire = mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.7, 26), red, 0, 0, 0); tire.rotation.z = Math.PI / 2; w.add(tire); const rim = mesh(new THREE.TorusGeometry(3.05, 0.2, 6, 28), black); rim.rotation.y = Math.PI / 2; w.add(rim); for (let i = 0; i < 8; i++) { const sp = mesh(new THREE.BoxGeometry(0.4, 5.6, 0.3), black); sp.rotation.x = (i / 8) * Math.PI; w.add(sp); } w.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.9, 12).rotateZ(Math.PI / 2), gold)); wheels.push(w); }
    for (const z of [3]) { const r = mesh(rbox(0.4, 0.5, 15.6, 0.1), black, sx * 4.0, 3.1, z); eng.add(r); rods.push(r); } }
  const tender = new THREE.Group(); tender.position.z = -22; g.add(tender); tender.add(mesh(rbox(6.4, 5.4, 11, 0.4), red, 0, 4.4, 0)); tender.add(mesh(rbox(5.6, 1.4, 9.6, 0.4), M(0x1a1a1a, 0.95, { surface: 'soil' }), 0, 7.4, 0)); tender.add(mesh(rbox(6.4, 1.2, 11, 0.2), black, 0, 1.9, 0));
  for (const sx of [-1, 1]) for (const z of [-3.5, 3.5]) { const w = new THREE.Group(); w.position.set(sx * 3.2, 1.9, z); tender.add(w); const t = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.5, 20), black); t.rotation.z = Math.PI / 2; w.add(t); wheels.push(w); w.userData.small = true; }
  const carriages = [];
  for (let k = 0; k < cars; k++) { const c = new THREE.Group(); c.position.z = -38 - k * 25.5; g.add(c);
    c.add(mesh(rbox(6.6, 7.6, 24, 0.9), maroon, 0, 5.6, 0)); c.add(mesh(rbox(6.8, 1.0, 24.4, 0.2), M(0xe8d9a0, 0.5), 0, 5.2, 0)); c.add(mesh(rbox(6.8, 0.5, 24.4, 0.2), gold, 0, 7.4, 0)); c.add(mesh(new THREE.CylinderGeometry(3.4, 3.4, 24, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2), M(0x3a2a2a, 0.6), 0, 9.3, 0)).scale.set(1, 0.36, 1); c.add(mesh(rbox(6.4, 1.0, 24, 0.2), black, 0, 1.6, 0));
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) { c.add(mesh(new THREE.PlaneGeometry(2.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xffd48a, toneMapped: false, side: THREE.DoubleSide }), sx * 3.34, 6.2, -10 + i * 3.4)).rotation.y = Math.PI / 2; c.add(mesh(rbox(0.2, 3.1, 2.8, 0.05), gold, sx * 3.3, 6.2, -10 + i * 3.4 + 0)); }
    for (const sx of [-1, 1]) for (const z of [-8, 8]) { const w = new THREE.Group(); w.position.set(sx * 3.2, 1.9, z); c.add(w); const t = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.5, 20), black); t.rotation.z = Math.PI / 2; w.add(t); wheels.push(w); w.userData.small = true; } carriages.push(c); }
  const puffs = []; for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.6, depthWrite: false, roughness: 1 })); m.castShadow = false; g.add(m); puffs.push(m); }
  g.userData.tick = (t) => { const w = t * 5 * speed; wheels.forEach((wh) => { wh.rotation.x = -w * (wh.userData.small ? 1.6 : 1); }); rods.forEach((r) => { r.position.y = 3.1 + Math.sin(w) * 1.1; r.position.z = 3 + Math.cos(w) * 1.1; });
    puffs.forEach((m, i) => { const u = (t * 0.55 * Math.max(0.3, speed) + i / 30) % 1; m.position.set(Math.sin(i * 7.1) * 0.7 * u * 3, 13 + u * 18, 15.6 - u * 16 * Math.min(1, speed + 0.2)); m.scale.setScalar(1.2 + u * 5.2); m.material.opacity = 0.62 * (1 - u) * Math.min(1, u * 9); }); };
  g.userData.tick(0);
  return shadowed(g);
}
export function platform9({ len = 190, seed = 3 } = {}) {
  const g = new THREE.Group(), R = rng(seed), brick = M(0x8a4a3a, 0.9, { surface: 'brick', repeat: 8 }), iron = M(0x20262e, 0.5, { metalness: 0.8, surface: 'metal' }), gold = M(0xe6b422, 0.3, { metalness: 0.9, surface: 'none' });
  g.add(mesh(rbox(26, 1.6, len, 0.2), M(0x76736c, 0.8, { surface: 'concrete', repeat: 12 }), 0, 0.8, 0)); g.add(mesh(rbox(26, 0.5, 0.6, 0.1), M(0xf0d44a, 0.5), 0, 1.7, 0)).scale.set(1, 1, 1);
  g.add(mesh(rbox(0.7, 1.7, len, 0.1), M(0xf0d44a, 0.6), -12.6, 1.4, 0));
  for (let i = 0; i < 9; i++) { const z = -len / 2 + 12 + i * (len - 24) / 8; for (const sx of [-1, 1]) { g.add(mesh(rbox(1.5, 30, 1.5, 0.2), iron, sx * 11.5, 16, z)); } g.add(mesh(rbox(24, 1.1, 1.1, 0.1), iron, 0, 31, z)); for (let k = 0; k < 8; k++) { const a0 = (k / 8) * Math.PI, a1 = ((k + 1) / 8) * Math.PI, x0 = Math.cos(a0) * 12, y0 = 31 + Math.sin(a0) * 8, x1 = Math.cos(a1) * 12, y1 = 31 + Math.sin(a1) * 8; const b = mesh(rbox(Math.hypot(x1 - x0, y1 - y0) + 0.3, 0.9, 0.9, 0.1), iron, (x0 + x1) / 2, (y0 + y1) / 2, z); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); g.add(b); } }
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe0f0, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, emissive: 0x6a8aa8, emissiveIntensity: 0.3 }); const roof = mesh(new THREE.CylinderGeometry(12, 12, len, 28, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateY(0), glass, 0, 31, 0); roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.scale.set(1, 1, 0.7); roof.castShadow = false; roof.visible = false; g.add(roof);
  // the sign: 9 ¾
  const sign = new THREE.Group(); sign.position.set(-9.5, 0, 4); g.add(sign); sign.add(mesh(rbox(0.7, 18, 0.7, 0.1), iron, 0, 9, 0)); const disc = mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.5, 32), iron, 0, 18.5, 0); disc.rotation.x = Math.PI / 2; sign.add(disc);
  const face = mesh(new THREE.CircleGeometry(3.9, 32), new THREE.MeshBasicMaterial({ map: cv(256, 256, (x, W) => { x.fillStyle = '#1c3a7a'; x.fillRect(0, 0, W, W); x.fillStyle = '#f4f0e0'; x.font = '900 150px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('9¾', W / 2, W / 2 + 8); x.strokeStyle = '#e6b422'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 118, 0, 6.28); x.stroke(); }), toneMapped: false }), 0, 18.5, 0.27); sign.add(face);
  const face2 = face.clone(); face2.rotation.y = Math.PI; face2.position.z = -0.27; sign.add(face2);
  // a brick pillar wall ahead (the barrier) + luggage trolleys, trunks and owl cages
  const bar = new THREE.Group(); bar.position.set(0, 0, len / 2 - 8); g.add(bar); bar.add(mesh(rbox(26, 14, 3, 0.2), brick, 0, 7.5, 0)); for (const sx of [-1, 1]) bar.add(mesh(rbox(2.6, 20, 3.4, 0.2), brick, sx * 12.2, 10, 0));
  const sc = new THREE.Group(); g.add(sc); for (let i = 0; i < 7; i++) { const x = -6 + (i % 2) * 11 + (R() - 0.5) * 3, z = -50 + i * 18 + R() * 5; const trunk = mesh(rbox(3.6, 2.4, 2.2, 0.2), M([0x5a3a1e, 0x1f3a2a, 0x6a1c1c][i % 3], 0.7, { surface: 'wood' }), x, 2.8, z); trunk.rotation.y = R() * 3; sc.add(trunk); sc.add(mesh(rbox(3.8, 0.35, 2.4, 0.1), gold, x, 3.6, z).rotateY(trunk.rotation.y)); if (i % 2 === 0) { const cg = new THREE.Group(); cg.position.set(x, 4.5, z); sc.add(cg); const cage = mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.0, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x777777, wireframe: true }), 0, 1.0, 0); cg.add(cage); cg.add(mesh(new THREE.SphereGeometry(0.7, 10, 8), M(0xf6f4ee, 0.8, { surface: 'fabric' }), 0, 0.8, 0)); } }
  for (let i = 0; i < 6; i++) { const z = -len / 2 + 20 + i * 30, l = new THREE.Group(); l.position.set(-11.4, 0, z); g.add(l); l.add(mesh(rbox(0.6, 10, 0.6, 0.1), iron, 0, 5.8, 0)); l.add(mesh(new THREE.SphereGeometry(0.95, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe8b0, toneMapped: false }), 0, 11.3, 0)); }
  const steam = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false, roughness: 1 })); m.castShadow = false; g.add(m); steam.push(m); }
  const lt = new THREE.PointLight(0xfff0c8, 400, 110, 1.5); lt.position.set(0, 24, 0); g.add(lt);
  g.userData.tick = (t) => { steam.forEach((m, i) => { const u = (t * 0.12 + i / 12) % 1, z = -len / 2 + (i * 47 % 100) / 100 * len; m.position.set(2 + (i % 5) * 4 + Math.sin(t * 0.5 + i) * 2, 3.5 + u * 5, z); m.scale.set(3 + u * 4, 1.0 + u * 1.2, 3 + u * 4); m.material.opacity = 0.1 * Math.sin(u * Math.PI); }); };
  g.userData.tick(0);
  return shadowed(g, true, true);
}

// ───────────────────────────── the black lake ─────────────────────────────
export function lakeWater({ w = 900, d = 700 } = {}) {
  const g = new THREE.Group();
  const nrm = cv(512, 512, (x, W, H) => { x.fillStyle = '#8080ff'; x.fillRect(0, 0, W, H); const r = rng(5); for (let i = 0; i < 600; i++) { const a = 100 + r() * 55, b = 100 + r() * 55; x.strokeStyle = `rgba(${a},${b},255,0.35)`; x.lineWidth = 2 + r() * 5; x.beginPath(); const px = r() * W, py = r() * H; x.moveTo(px, py); x.quadraticCurveTo(px + 30 + r() * 40, py + (r() - 0.5) * 20, px + 60 + r() * 80, py + (r() - 0.5) * 30); x.stroke(); } });
  nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.repeat.set(w / 40, d / 40); nrm.colorSpace = THREE.NoColorSpace;
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x0a1c24, roughness: 0.22, metalness: 0.15, normalMap: nrm, normalScale: new THREE.Vector2(0.5, 0.5), clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.9 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.3; m.receiveShadow = true; g.add(m);
  g.userData.tick = (t) => { nrm.offset.set(t * 0.004, t * 0.0025); };
  return g;
}
