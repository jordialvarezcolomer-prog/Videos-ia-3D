/**
 * LUMEN PLACES – the fog forest, the great hall and the old-lighthouse terrace of Lumengarde (original sets).
 *  lumenForest   ancient trunks in layered mist, a winding path, glowing star-mushrooms, a crater clearing with the fallen star shard
 *  lumenHall     the Hall of Four Tables: house banners, long tables, instanced students, floating candles, a starry ceiling
 *                that can be snuffed out (props: starDome flat) and a lens window over the high table
 *  lumenTerrace  the duel terrace at the foot of the Old Lighthouse: runic ring in the paving, braziers, ruined arches, low
 *                parapet, the lake far below, the castle across the water
 */
import * as THREE from 'three';
import { M, Builder, rng, mesh, cv, hex, smooth, clamp01, noise2, fbm, HOUSES, HOUSE_IDS, banner, glowSprite, slateMat } from './lumen_common.js';
import { fogLayer, motes, starDome, starFragment } from './props_lumenfx.js';
import { lumenCrowd } from './lumen_stadium.js';
import { seatedCrowd } from './props_court.js';
import { studentSpec } from '../library/lumen_cast.js';
import { lumenCastle, lumenMountains, lake } from './lumen_castle.js';

// ───────────────────────────── FOREST ─────────────────────────────
export const FOREST = { pathX: (z) => Math.sin(z * 0.045) * 6 + Math.sin(z * 0.11) * 1.6, clearing: [0, -70], clearingR: 24 };
export function lumenForest({ seed = 8, trees = 230 } = {}) {
  const R = rng(seed), g = new THREE.Group(), B = new Builder(), n = noise2(seed);
  const bark = M(0x4a3a2c, 0.95, { surface: 'bark', repeat: 1 }), barkD = M(0x33281f, 0.95, { surface: 'bark', repeat: 1 }), leaf = M(0x24523a, 0.9, { surface: 'foliage', repeat: 1 }), leaf2 = M(0x2f6a46, 0.9, { surface: 'foliage', repeat: 1 });
  // ground: dark moss with a pale path
  const gt = cv(512, 512, (x, w, h) => { x.fillStyle = '#25402b'; x.fillRect(0, 0, w, h); const RR = rng(3); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${40 + RR() * 40},${80 + RR() * 70},${50 + RR() * 30},0.3)`; x.beginPath(); x.arc(RR() * w, RR() * h, 1 + RR() * 5, 0, 7); x.fill(); } }); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(30, 30);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 70, 70), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 })); gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true;
  const gp = gm.geometry.attributes.position; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = -gp.getY(i), px = FOREST.pathX(z), dpath = Math.abs(x - px), clear = Math.hypot(x - FOREST.clearing[0], z - FOREST.clearing[1]); const hh = (fbm(n, x * 0.05, z * 0.05, 3) - 0.5) * 2.4 * Math.min(1, Math.max(0, (dpath - 5) / 8)) * Math.min(1, clear / 20); gp.setZ(i, hh); } gm.geometry.computeVertexNormals(); g.add(gm);
  // path ribbon
  { const pts = [], idx = [], uv = []; for (let i = 0; i <= 60; i++) { const z = 60 - i * 3.5, x = FOREST.pathX(z); pts.push(x - 3.2, 0.05, z, x + 3.2, 0.05, z); uv.push(0, i / 4, 1, i / 4); } for (let i = 0; i < 60; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals(); const pm = new THREE.Mesh(ge, M(0x8a7658, 1, { surface: 'soil', repeat: 1 })); pm.receiveShadow = true; g.add(pm); }
  // ancient trees
  for (let i = 0; i < trees; i++) {
    const z = 70 - R() * 290, px = FOREST.pathX(z); let x = (R() < 0.5 ? -1 : 1) * (14 + Math.pow(R(), 1.5) * 115) + px;
    if (Math.hypot(x - FOREST.clearing[0], z - FOREST.clearing[1]) < FOREST.clearingR) continue; if (z > 40 && Math.abs(x - px) < 12) continue;
    const r = 1.4 + R() * 2.2, h = 46 + R() * 40, lean = (R() - 0.5) * 0.06, bm = R() < 0.5 ? bark : barkD;
    B.add(new THREE.CylinderGeometry(r * 0.72, r, h, 9, 1), bm, { x, y: h / 2, z, rz: lean, rx: lean * 0.7, uv: [r * 1.2, h / 14] });
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + R(); B.add(new THREE.ConeGeometry(r * 0.75, 6 + R() * 5, 6, 1), bm, { x: x + Math.cos(a) * r * 0.9, y: 2.2, z: z + Math.sin(a) * r * 0.9, rz: Math.cos(a) * 0.5, rx: -Math.sin(a) * 0.5, uv: [1, 1] }); }
    for (let k = 0; k < 4; k++) { const a = R() * 6.283, y0 = h * (0.5 + R() * 0.4); B.add(new THREE.CylinderGeometry(r * 0.2, r * 0.32, 14 + R() * 8, 6), bm, { x: x + Math.cos(a) * 3, y: y0, z: z + Math.sin(a) * 3, rz: Math.cos(a) * 1.0, rx: -Math.sin(a) * 1.0, uv: [0.6, 1] }); }
    for (let k = 0; k < 5; k++) B.add(new THREE.IcosahedronGeometry(7 + R() * 6, 1), k % 2 ? leaf : leaf2, { x: x + (R() - 0.5) * 16, y: h + (R() - 0.3) * 8, z: z + (R() - 0.5) * 16, s: [1, 0.7, 1], uv: [2, 2] });
  }
  // undergrowth: ferns, fallen logs, boulders (kept away from the path)
  const fern = M(0x2f7a4a, 0.9, { surface: 'foliage', repeat: 1 });
  for (let i = 0; i < 160; i++) { const z = 60 - R() * 220, px = FOREST.pathX(z), x = px + (R() < 0.5 ? -1 : 1) * (6 + R() * 40); if (Math.hypot(x, z + 70) < 20) continue; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; B.add(new THREE.ConeGeometry(0.5, 3.4, 4), fern, { x: x + Math.cos(a) * 0.7, y: 1.2, z: z + Math.sin(a) * 0.7, rz: Math.cos(a) * 0.9, rx: -Math.sin(a) * 0.9, s: 0.8 + R() * 0.8, uv: [1, 1] }); } }
  for (let i = 0; i < 9; i++) { const z = 40 - R() * 190, px = FOREST.pathX(z), x = px + (R() < 0.5 ? -1 : 1) * (14 + R() * 30); B.add(new THREE.CylinderGeometry(1.1, 1.3, 14, 8), barkD, { x, y: 1.2, z, rz: Math.PI / 2, ry: R() * 3, uv: [1, 1] }); }
  B.build(g);
  // star-mushrooms (glowing) along the path
  const glowM = [];
  for (let i = 0; i < 46; i++) { const z = 55 - R() * 170, x = FOREST.pathX(z) + (R() < 0.5 ? -1 : 1) * (4.5 + R() * 9), s = 0.5 + R() * 0.9, c = [0x7fe8ff, 0x9fffd0, 0xb8a0ff][i % 3]; const m = new THREE.Group(); m.position.set(x, 0, z); m.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 1.1 * s, 6), M(0xe6ecd8, 0.8), 0, 0.5 * s, 0)); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 12, 8, 0, 6.283, 0, 1.5), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5, roughness: 0.5 })); cap.position.y = 1.0 * s; m.add(cap); const gl = glowSprite(c, 1.7 * s, 0.16); gl.position.y = 1.2 * s; m.add(gl); g.add(m); glowM.push([cap, gl, R() * 6]); }
  // the crater clearing: scorched ring + the fallen star shard
  { const cr = new THREE.Mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshStandardMaterial({ color: 0x0f0e12, roughness: 1 })); cr.rotation.x = -Math.PI / 2; cr.position.set(FOREST.clearing[0], 0.08, FOREST.clearing[1]); g.add(cr); const glow = new THREE.Mesh(new THREE.RingGeometry(2.4, 6.4, 40), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(FOREST.clearing[0], 0.12, FOREST.clearing[1]); g.add(glow);
    for (let i = 0; i < 14; i++) { const a = R() * 6.283, d = 6 + R() * 5; const r = mesh(new THREE.DodecahedronGeometry(0.5 + R() * 0.9, 0), M(0x4a4a52, 0.95, { surface: 'stone' }), FOREST.clearing[0] + Math.cos(a) * d, 0.3, FOREST.clearing[1] + Math.sin(a) * d); r.rotation.set(R() * 3, R() * 3, R() * 3); g.add(r); } }
  // mist: upright sheets at many depths + low horizontal veils
  const mist = new THREE.Group();
  for (let i = 0; i < 18; i++) { const f = fogLayer({ w: 150, d: 36, vertical: true, color: 0xa6cfd0, opacity: 0.09 + (i % 3) * 0.03, speed: 0.006 + (i % 4) * 0.002, seed: i + 1, tile: 2.2 }); f.position.set((R() - 0.5) * 40 + FOREST.pathX(-i * 14 + 30), 12 + (i % 3) * 3, 40 - i * 13); f.rotation.y = (R() - 0.5) * 0.3; mist.add(f); }
  [[1.4, 0.26], [4.5, 0.16], [10, 0.1]].forEach(([y, o], i) => { const f = fogLayer({ w: 400, d: 400, color: 0xb4dcdc, opacity: o, speed: 0.01 + i * 0.004, seed: 20 + i, tile: 4 }); f.position.y = y; mist.add(f); }); g.add(mist);
  g.add(motes({ count: 260, size: [90, 24, 200], center: [0, 8, -40], color: 0xbfffe0, px: 0.9, opacity: 0.9, speed: 0.5, rise: 0.04, seed: 3 }));
  g.userData.tick = (t) => { mist.children.forEach((m) => m.userData.tick?.(t)); g.children.forEach((c) => { if (c.userData.tick && c !== g) c.userData.tick(t); }); glowM.forEach(([cap, gl, ph]) => { const k = 0.8 + 0.2 * Math.sin(t * 1.3 + ph); cap.material.emissiveIntensity = 1.5 * k; gl.material.opacity = 0.16 * k; }); };
  return g;
}

// ───────────────────────────── GREAT HALL ─────────────────────────────
export const HALL = { W: 78, z0: 46, z1: -170, H: 74, tableX: [-27, -9, 9, 27], tableZ: [30, -120] };
export function lumenHall({ seed = 5, snuffAt = Infinity, snuffEnd = Infinity, relightAt = Infinity, relightEnd = Infinity, cheerAt = Infinity, cheerEnd = Infinity, fans = true } = {}) {
  const R = rng(seed), g = new THREE.Group(), B = new Builder(), { W, z0, z1, H } = HALL;
  const stone = M(0xb9ab94, 0.9, { surface: 'ashlar' }), stoneD = M(0x8a7d68, 0.9, { surface: 'ashlar' }), wood = M(0x6a4528, 0.6, { surface: 'wood' }), woodD = M(0x3f2a16, 0.6, { surface: 'wood' }), brass = M(0xd9a93a, 0.3, { metalness: 0.85 }), floorM = M(0x7e725f, 0.8, { surface: 'stone', repeat: 1 });
  const Lz = z0 - z1, cz = (z0 + z1) / 2;
  const ft = cv(512, 512, (x) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? '#8a7d68' : '#5f5546'; x.fillRect(i * 64, j * 64, 64, 64); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(W / 16, Lz / 16);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, Lz), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.4, metalness: 0.05 })); fl.rotation.x = -Math.PI / 2; fl.position.z = cz; fl.receiveShadow = true; g.add(fl);
  // walls, pillars and arches
  for (const s of [-1, 1]) { B.add(new THREE.BoxGeometry(2, H, Lz), stone, { x: s * (W / 2 + 1), y: H / 2, z: cz, uv: [Lz / 8, H / 8] }); for (let i = 0; i <= 10; i++) { const z = z0 - 6 - i * ((Lz - 12) / 10); B.add(new THREE.BoxGeometry(5, H, 5), stoneD, { x: s * (W / 2 - 2), y: H / 2, z, uv: [0.6, H / 8] }); B.add(new THREE.BoxGeometry(5.6, 1.6, 5.6), stoneD, { x: s * (W / 2 - 2), y: 1.2, z }); } }
  B.add(new THREE.BoxGeometry(W + 4, H, 2), stone, { x: 0, y: H / 2, z: z1 - 1, uv: [W / 8, H / 8] }); B.add(new THREE.BoxGeometry(W + 4, H, 2), stone, { x: 0, y: H / 2, z: z0 + 1, uv: [W / 8, H / 8] });
  for (let i = 0; i < 11; i++) { const z = z0 - 6 - i * ((Lz - 12) / 10); B.add(new THREE.BoxGeometry(W, 3.2, 3.4), stoneD, { x: 0, y: H - 6, z }); B.add(new THREE.BoxGeometry(W, 1.6, 2), woodD, { x: 0, y: H - 8, z }); }
  // ceiling beams in dark wood
  B.add(new THREE.BoxGeometry(W, 1.4, Lz), M(0x14152c, 1), { x: 0, y: H + 0.5, z: cz, shadow: false });
  // tall windows on the side walls (cold blue night through the glass)
  const win = (x, z, ry) => { const sh = new THREE.Shape(); sh.moveTo(-3.4, 0); sh.lineTo(-3.4, 22); sh.absarc(0, 22, 3.4, Math.PI, 0, true); sh.lineTo(3.4, 0); sh.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6f8cff).multiplyScalar(0.85), toneMapped: false })); m.position.set(x, 14, z); m.rotation.y = ry; g.add(m); };
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) win(s * (W / 2 - 0.05), z0 - 12 - i * ((Lz - 12) / 10) - 2, -s * Math.PI / 2);
  // dais at the far end + high table + lens window
  B.add(new THREE.BoxGeometry(W - 6, 3.2, 26), stoneD, { x: 0, y: 1.6, z: z1 + 13, uv: [6, 2] }); B.add(new THREE.BoxGeometry(46, 0.5, 6), woodD, { x: 0, y: 5.6, z: z1 + 8 }); B.add(new THREE.BoxGeometry(46, 2.4, 5.6), wood, { x: 0, y: 4.4, z: z1 + 8, uv: [8, 0.5] });
  for (let i = 0; i < 7; i++) B.add(new THREE.BoxGeometry(3.2, 1.2, 3.2), woodD, { x: -18 + i * 6, y: 3.9, z: z1 + 3.4 });
  B.add(new THREE.BoxGeometry(5.2, 12, 1.6), M(0x5a1f2d, 0.7, { surface: 'fabric' }), { x: 0, y: 9.2, z: z1 + 2 }); B.add(new THREE.BoxGeometry(6.6, 1.2, 2), brass, { x: 0, y: 15.8, z: z1 + 2 });
  const lens = new THREE.Group(); lens.position.set(0, 44, z1 + 0.4);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(13, 1.1, 12, 48), brass); ring.castShadow = true; lens.add(ring); const gl = new THREE.Mesh(new THREE.CircleGeometry(12.5, 48), new THREE.MeshBasicMaterial({ color: 0xcfeaff, toneMapped: false })); gl.position.z = -0.1; lens.add(gl); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, sp = mesh(new THREE.BoxGeometry(0.4, 12.5, 0.5), brass, 0, 0, 0.1); sp.rotation.z = a; sp.geometry.translate(0, 6.2, 0); lens.add(sp); } lens.add(glowSprite(0xbfe0ff, 60, 0.6)); }
  g.add(lens);
  // the four long tables (house colours), benches, plates, goblets
  const seats = [], tableG = new THREE.Group();
  HALL.tableX.forEach((tx, ti) => { const hs = HOUSES[HOUSE_IDS[ti]], tl = z0 - 12 - (z1 + 30);
    B.add(new THREE.BoxGeometry(6.4, 0.5, tl), wood, { x: tx, y: 4.4, z: z0 - 12 - tl / 2, uv: [1, tl / 8] }); B.add(new THREE.BoxGeometry(2.2, 0.08, tl - 2), M(hs.color, 0.7, { surface: 'fabric' }), { x: tx, y: 4.7, z: z0 - 12 - tl / 2, uv: [1, tl / 4], shadow: false });
    for (let i = 0; i <= 12; i++) { const z = z0 - 12 - i * (tl / 12); for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.7, 4.2, 0.7), woodD, { x: tx + s * 2.8, y: 2.1, z }); }
    for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(2.0, 0.5, tl), woodD, { x: tx + s * 5.2, y: 2.3, z: z0 - 12 - tl / 2, uv: [0.4, tl / 8] });
    const n = Math.floor(tl / 2.7); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const z = z0 - 12 - 1.4 - i * (tl / n); seats.push({ x: tx + s * 5.2, y: 2.55, z, ry: -s * Math.PI / 2, s: 0.92 + R() * 0.12, house: HOUSE_IDS[ti] }); B.add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 8), brass, { x: tx + s * 2.0, y: 4.85, z: z + 0.4 }); if (i % 2 === 0) B.add(new THREE.CylinderGeometry(0.32, 0.2, 0.8, 8), M(0xcfd8e8, 0.2, { metalness: 0.6 }), { x: tx + s * 1.2, y: 5.2, z: z - 0.5 }); }
  });
  // banners on the long walls
  const bg = new THREE.Group(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const hs = HOUSE_IDS[(i + (s > 0 ? 2 : 0)) % 4], b = banner({ house: hs, w: 7, h: 30, sway: 0.015, seed: i + (s > 0 ? 4 : 0) }); b.position.set(s * (W / 2 - 0.2), 52, z0 - 22 - i * 38); b.rotation.y = -s * Math.PI / 2; bg.add(b); } g.add(bg);
  // far banner of the four houses over the high table
  HOUSE_IDS.forEach((id, i) => { const b = banner({ house: id, w: 7, h: 26, sway: 0.015, seed: 9 + i }); b.position.set(-30 + i * 20, 64, z1 + 0.6); bg.add(b); });
  // sconces and floating candles
  const lights = []; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = z0 - 6 - i * ((Lz - 12) / 10), px = s * (W / 2 - 4.7); B.add(new THREE.CylinderGeometry(0.3, 0.2, 1.4, 6), brass, { x: px, y: 22, z }); const fl = glowSprite(0xffb460, 5, 0.9); fl.position.set(px, 23.6, z); g.add(fl); lights.push(fl); }
  B.build(g);
  const cand = new THREE.Group(); for (let i = 0; i < 160; i++) { const x = (R() - 0.5) * (W - 8), z = z0 - 14 - R() * (Lz - 40), y = 16 + R() * 34; const c = mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 7), M(0xf5ecd3, 0.8)), fl = glowSprite(0xffc870, 3.0, 0.9); fl.position.y = 1.4; const q = new THREE.Group(); q.add(c, fl); q.position.set(x, y, z); q.userData.ph = R() * 6; q.userData.y0 = y; cand.add(q); } g.add(cand);
  for (const z of [z0 - 40, z0 - 100]) { const lt = new THREE.PointLight(0xffd9a0, 320, 110, 1.5); lt.position.set(0, 40, z); g.add(lt); }
  const lt2 = new THREE.PointLight(0xbfe0ff, 360, 90, 1.5); lt2.position.set(0, 40, z1 + 10); g.add(lt2);
  // enchanted ceiling of stars (snuffed out by the shadow, relit by the light)
  const stars = starDome({ count: 1500, flat: { cx: 0, cz, w: W, d: Lz, y: H - 0.4, ox: 0, oz: z1, max: Lz }, snuffAt, snuffEnd, relightAt, relightEnd, size: 2.6, seed: 4 }); g.add(stars);
  // students
  // the first part of the hall (door → middle) is made of REAL 3D characters in robes and pointed hats; the far end is instanced
  const reals = [], far = []; const realSeats = {};
  seats.forEach((st) => { if (st.z <= 40 && st.z >= -30) (realSeats[st.house] ||= []).push([st.x, st.y - 0.1, st.z, st.ry]); else far.push(st); });
  if (fans) Object.entries(realSeats).forEach(([house, list], hi) => { const rc = seatedCrowd({ seats: list, specs: Array.from({ length: 12 }, (_, i) => studentSpec(house, i + hi * 3)), seed: 20 + hi, fidget: 0.3, lookAt: [0, -150], cheerAt, cheerEnd }); g.add(rc); reals.push(rc); });
  let cr = null; if (fans) { cr = lumenCrowd(seed + 2, far, { cheerAt, cheerEnd, baseCheer: 0.04, seated: true }); g.add(cr); }
  g.userData.tick = (t) => { cr?.userData.tick(t); reals.forEach((r) => r.userData.tick(t)); stars.userData.tick(t); bg.children.forEach((b) => b.userData.tick?.(t)); cand.children.forEach((q) => { q.position.y = q.userData.y0 + Math.sin(t * 0.7 + q.userData.ph) * 0.5; }); lights.forEach((l, i) => { l.material.opacity = 0.8 + 0.12 * Math.sin(t * 6 + i * 1.7) * Math.sin(t * 2.3 + i); }); };
  g.userData.seats = seats; g.userData.cfg = (o = {}) => { stars.userData.cfg(o); cr?.userData.cfg(o); reals.forEach((r) => r.userData.cfg?.(o)); };
  return g;
}

// ───────────────────────────── DUEL TERRACE ─────────────────────────────
export function lumenTerrace({ seed = 6, snuffAt = Infinity, snuffEnd = Infinity, relightAt = Infinity, relightEnd = Infinity, runeAt = Infinity } = {}) {
  const R = rng(seed), g = new THREE.Group(), B = new Builder();
  const stone = M(0xb9ae98, 0.92, { surface: 'stone' }), stoneD = M(0x8a7f6c, 0.92, { surface: 'stone' }), stoneL = M(0xd6ccb4, 0.9, { surface: 'stone' }), brass = M(0xd9a93a, 0.3, { metalness: 0.85 });
  const RADIUS = 62;
  const pave = cv(1024, 1024, (x, w, h) => { x.fillStyle = '#9d927c'; x.fillRect(0, 0, w, h); const RR = rng(2); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = 150 + RR() * 40; x.fillStyle = `rgb(${v},${v - 8},${v - 24})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } x.strokeStyle = 'rgba(40,30,20,0.5)'; x.lineWidth = 3; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); } });
  pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(7, 7);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(RADIUS, 72), new THREE.MeshStandardMaterial({ map: pave, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  B.add(new THREE.CylinderGeometry(RADIUS + 1.5, RADIUS + 6, 10, 72, 1, true), stoneD, { y: -5, uv: [30, 1] });
  // runic compass ring (glows from runeAt)
  const rune = cv(1024, 1024, (x, w, h) => { x.translate(w / 2, h / 2); x.strokeStyle = '#ffffff'; x.lineWidth = 8; for (const r of [440, 400, 250]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.lineWidth = 6; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; x.beginPath(); x.moveTo(Math.cos(a) * 400, Math.sin(a) * 400); x.lineTo(Math.cos(a) * 440, Math.sin(a) * 440); x.stroke(); } x.lineWidth = 10; x.beginPath(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? 110 : 360; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.stroke(); });
  const rm = new THREE.MeshBasicMaterial({ map: rune, color: 0x7fe0ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); const rp = new THREE.Mesh(new THREE.PlaneGeometry(RADIUS * 1.7, RADIUS * 1.7), rm); rp.rotation.x = -Math.PI / 2; rp.position.y = 0.1; g.add(rp);
  // rim: low parapet with gaps, buttress posts with braziers
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + 0.1, x = Math.cos(a) * (RADIUS - 1), z = Math.sin(a) * (RADIUS - 1); if (a > 0.5 && a < 2.5) continue; /* the front stays open to the lake */ if (i % 5 === 2) continue; B.add(new THREE.BoxGeometry(7, 3.2 + (i % 3) * 0.5, 2), stone, { x, y: 1.6, z, ry: -a + Math.PI / 2, uv: [1, 0.5] }); if (i % 4 === 0) { B.add(new THREE.BoxGeometry(2.6, 6, 2.6), stoneD, { x, y: 3, z }); } }
  // ruined arches around the back
  for (let i = 0; i < 4; i++) { const a = -Math.PI + 0.4 + i * 0.75 + 0.3, x = Math.cos(a) * (RADIUS - 5), z = Math.sin(a) * (RADIUS - 5), ry = -a + Math.PI / 2; const gx = new THREE.Group(); gx.position.set(x, 0, z); gx.rotation.y = ry; for (const s of [-1, 1]) { const c = mesh(new THREE.BoxGeometry(3.6, 26 - (i % 2) * 6 * (s > 0 ? 1 : 0), 3.6), stoneL, s * 7, 13 - (i % 2) * 3 * (s > 0 ? 1 : 0), 0); gx.add(c); } if (i % 2 === 0) { const arc = new THREE.Mesh(new THREE.TorusGeometry(7, 1.7, 8, 20, Math.PI), stoneL); arc.position.y = 26; arc.castShadow = true; gx.add(arc); } g.add(gx); }
  // the Old Lighthouse: a dead beacon, the lamp of the stars gone dark
  { const x = 0, z = -RADIUS + 4; B.add(new THREE.CylinderGeometry(11, 14, 14, 24), stoneD, { x, y: 7, z, uv: [8, 2] }); B.add(new THREE.CylinderGeometry(8, 11, 96, 24), M(0xe3dcc6, 0.9, { surface: 'stone' }), { x, y: 62, z, uv: [8, 8] }); for (let k = 0; k < 5; k++) B.add(new THREE.CylinderGeometry(8.2 - k * 0.5, 8.2 - k * 0.5, 5, 24), M(0x7a2f2f, 0.9, { surface: 'stone' }), { x, y: 22 + k * 19, z }); B.add(new THREE.CylinderGeometry(10, 8, 3, 24), stoneD, { x, y: 111, z }); const lampG = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 9, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x223044, roughness: 0.2, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); lampG.position.set(x, 117.5, z); g.add(lampG); const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 1), new THREE.MeshBasicMaterial({ color: 0x0b0e18 })); core.position.set(x, 117.5, z); core.scale.y = 1.4; g.add(core); g.userData.core = core; B.add(new THREE.ConeGeometry(7.2, 12, 18), M(0x2e3a58, 0.5, { metalness: 0.5 }), { x, y: 128, z });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(6, 10), new THREE.MeshBasicMaterial({ color: 0x0a0806 })); door.position.set(0, 5, z + 14.05); g.add(door); }
  // braziers
  const flames = []; for (let i = 0; i < 8; i++) { const a = -0.2 + i * 0.42 + Math.PI * 0.95, x = Math.cos(a) * (RADIUS - 8), z = Math.sin(a) * (RADIUS - 8); if (z > 36) continue; B.add(new THREE.CylinderGeometry(1.0, 0.5, 4.6, 8), brass, { x, y: 2.3, z }); B.add(new THREE.CylinderGeometry(1.9, 1.1, 1.3, 10), brass, { x, y: 5.1, z }); const f = glowSprite(0xff9a3c, 7, 0.9); f.position.set(x, 7, z); g.add(f); flames.push(f); const L = new THREE.PointLight(0xffa050, 40, 40, 1.8); L.position.set(x, 7.5, z); g.add(L); }
  B.build(g);
  // below: the lake, the far castle, mountains
  const lk = lake({ color: 0x0a2b3a, opacity: 0.9 }); lk.position.y = -85; g.add(lk);
  const mt = lumenMountains({ radius: 1200, height: 360, seed: 12, color: 0x28334f }); mt.position.y = -48; g.add(mt);
  const far = lumenCastle({ seed: 5, reflect: false, beams: false, litWindows: 0.5, flags: false }); far.position.set(40, -47, 520); far.scale.setScalar(1.0); far.rotation.y = Math.PI; g.add(far);
  const stars = starDome({ count: 2200, snuffAt, snuffEnd, relightAt, relightEnd, origin: [0, 0.35, -1], size: 2.5 }); g.add(stars);
  const au = fogLayer({ w: 700, d: 700, color: 0x2a3070, opacity: 0.18, speed: 0.004, seed: 4, tile: 3.5 }); au.position.y = -20; g.add(au);
  g.userData.cfg = (o = {}) => { stars.userData.cfg(o); if (o.runeAt !== undefined) runeAt = o.runeAt; };
  g.userData.tick = (t) => { rm.opacity = clamp01((t - runeAt) / 1.2) * (0.55 + 0.2 * Math.sin(t * 2)); stars.userData.tick(t); au.userData.tick(t); lk.userData.tick?.(t); far.userData.tick?.(t); flames.forEach((f, i) => { f.material.opacity = 0.75 + 0.2 * Math.sin(t * 9 + i * 1.9) * Math.sin(t * 5 + i); f.scale.setScalar(6.5 + Math.sin(t * 8 + i) * 0.8); }); };
  return g;
}
