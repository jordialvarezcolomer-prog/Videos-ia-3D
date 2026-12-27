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
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { cauldron, potionShelf } from './props_hog.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const STONE = (c = 0x8d8a84, rep = 4) => M(c, 0.9, { surface: 'stone', repeat: rep });
const glowTex = (hex) => cv(64, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g = (c.g * 255) | 0, b = (c.b * 255) | 0, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, `rgba(${r},${g},${b},0.85)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
const flameSprite = (size = 4, hex = 0xffa040) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); return s; };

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
  for (const sx of [-1, 1]) { const wp = mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({ color: 0xffc66a, toneMapped: false, side: THREE.DoubleSide }), sx * 3.22, 7.6, -6); wp.rotation.y = Math.PI / 2; eng.add(wp); }
  const lamp = mesh(new THREE.SphereGeometry(0.9, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false }), 0, 5.4, 17.8); eng.add(lamp);
  const cow = mesh(new THREE.ConeGeometry(3.6, 3.4, 4), black, 0, 1.9, 19.4); cow.rotation.x = Math.PI / 2; cow.rotation.z = Math.PI / 4; eng.add(cow);
  const wheels = [], rods = [];
  for (const sx of [-1, 1]) { for (const z of [-5, 0, 5]) { const w = new THREE.Group(); w.position.set(sx * 3.4, 3.1, z); eng.add(w); const tire = mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.7, 26), red, 0, 0, 0); tire.rotation.z = Math.PI / 2; w.add(tire); const rim = mesh(new THREE.TorusGeometry(3.05, 0.2, 6, 28), black); rim.rotation.y = Math.PI / 2; w.add(rim); for (let i = 0; i < 8; i++) { const sp = mesh(new THREE.BoxGeometry(0.4, 5.6, 0.3), black); sp.rotation.x = (i / 8) * Math.PI; w.add(sp); } w.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.9, 12).rotateZ(Math.PI / 2), gold)); wheels.push(w); }
    for (const z of [3]) { const r = mesh(rbox(0.4, 0.5, 15.6, 0.1), black, sx * 4.0, 3.1, z); eng.add(r); rods.push(r); } }
  const tender = new THREE.Group(); tender.position.z = -22; g.add(tender); tender.add(mesh(rbox(6.4, 5.4, 11, 0.4), red, 0, 4.4, 0)); tender.add(mesh(rbox(5.6, 1.4, 9.6, 0.4), M(0x1a1a1a, 0.95, { surface: 'soil' }), 0, 7.4, 0)); tender.add(mesh(rbox(6.4, 1.2, 11, 0.2), black, 0, 1.9, 0));
  for (const sx of [-1, 1]) for (const z of [-3.5, 3.5]) { const w = new THREE.Group(); w.position.set(sx * 3.2, 1.9, z); tender.add(w); const t = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.5, 20), black); t.rotation.z = Math.PI / 2; w.add(t); wheels.push(w); w.userData.small = true; }
  const carriages = [];
  for (let k = 0; k < cars; k++) { const c = new THREE.Group(); c.position.z = -38 - k * 25.5; g.add(c);
    c.add(mesh(rbox(6.6, 7.6, 24, 0.9), maroon, 0, 5.6, 0)); c.add(mesh(rbox(6.8, 1.0, 24.4, 0.2), M(0xe8d9a0, 0.5), 0, 5.2, 0)); c.add(mesh(rbox(6.8, 0.5, 24.4, 0.2), gold, 0, 7.4, 0)); { const cr = mesh(new THREE.CylinderGeometry(3.4, 3.4, 24, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2), M(0x3a2a2a, 0.6), 0, 9.3, 0); cr.scale.set(1, 0.36, 1); c.add(cr); } c.add(mesh(rbox(6.4, 1.0, 24, 0.2), black, 0, 1.6, 0));
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) { const wp = mesh(new THREE.PlaneGeometry(2.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xffd48a, toneMapped: false, side: THREE.DoubleSide }), sx * 3.34, 6.2, -10 + i * 3.4); wp.rotation.y = Math.PI / 2; c.add(wp); c.add(mesh(rbox(0.2, 3.1, 2.8, 0.05), gold, sx * 3.3, 6.2, -10 + i * 3.4 + 0)); }
    for (const sx of [-1, 1]) for (const z of [-8, 8]) { const w = new THREE.Group(); w.position.set(sx * 3.2, 1.9, z); c.add(w); const t = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.5, 20), black); t.rotation.z = Math.PI / 2; w.add(t); wheels.push(w); w.userData.small = true; } carriages.push(c); }
  const puffs = []; for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.6, depthWrite: false, roughness: 1 })); m.castShadow = false; g.add(m); puffs.push(m); }
  g.userData.tick = (t) => { const w = t * 5 * speed; wheels.forEach((wh) => { wh.rotation.x = -w * (wh.userData.small ? 1.6 : 1); }); rods.forEach((r) => { r.position.y = 3.1 + Math.sin(w) * 1.1; r.position.z = 3 + Math.cos(w) * 1.1; });
    puffs.forEach((m, i) => { const u = (t * 0.55 * Math.max(0.3, speed) + i / 30) % 1; m.position.set(Math.sin(i * 7.1) * 0.7 * u * 3, 13 + u * 18, 15.6 - u * 16 * Math.min(1, speed + 0.2)); m.scale.setScalar(1.2 + u * 5.2); m.material.opacity = 0.62 * (1 - u) * Math.min(1, u * 9); }); };
  g.userData.tick(0);
  return shadowed(g);
}
export function platform9({ len = 190, seed = 3 } = {}) {
  const g = new THREE.Group(), R = rng(seed), brick = M(0x8a4a3a, 0.9, { surface: 'brick', repeat: 8 }), iron = M(0x20262e, 0.5, { metalness: 0.8, surface: 'metal' }), gold = M(0xe6b422, 0.3, { metalness: 0.9, surface: 'none' });
  g.add(mesh(rbox(26, 1.6, len, 0.2), M(0x76736c, 0.8, { surface: 'concrete', repeat: 12 }), 0, 0.8, 0)); g.add(mesh(rbox(26, 0.5, 0.6, 0.1), M(0xf0d44a, 0.5), 0, 1.7, 0));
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
