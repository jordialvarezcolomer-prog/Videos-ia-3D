/**
 * LUMEN STAIRS – "the Wandering Stairs": a tall atrium whose staircases swing between the landings, hung with portraits of
 * the academy's former keepers (original painted characters that wink and tip their hats), house banners, a huge brass
 * star-lens chandelier, moonlit arched windows. Local frame: floor y = 0, the atrium spans x,z ∈ [−56, 56], ceiling at 170.
 *
 *  Landings (14×14):  L1 (0,16,−10)  L2 (−34,32,−10)  L3 (34,32,−10)  L4 (−34,48,−38)
 *  Flights:  A  floor → L1 (static, heading −Z)   B  L1 → L2 (static)   C  L1 → L3 (swings at swingAt)   E  L2 → L4 (static)
 *  stairsHeight(x,z) gives the walkable height of the static flights and landings (for the characters' feet).
 */
import * as THREE from 'three';
import { M, Builder, rng, mesh, cv, hex, smooth, clamp01, HOUSES, HOUSE_IDS, banner, glowSprite, slateMat } from './lumen_common.js';
import { motes } from './props_lumenfx.js';

const RISE = 0.53, RUN = 0.8, WIDTH = 6;
export const LANDINGS = { L1: [0, 16, -10], L2: [-34, 32, -10], L3: [34, 32, -10], L4: [-34, 48, -38] };
/** flights: start (bottom centre of the first tread), heading h (0 → −Z, π/2 → −X, −π/2 → +X), steps */
export const FLIGHTS = {
  A: { at: [0, 0, 20], h: 0, steps: 30 },
  B: { at: [-7, 16, -10], h: Math.PI / 2, steps: 30 },
  E: { at: [-34, 32, -17], h: 0, steps: 30 },
  C: { at: [7, 16, -10], h: -Math.PI / 2, steps: 30, moving: true },
};
const flightEnd = (f) => { const L = f.steps * RUN, d = [-Math.sin(f.h), -Math.cos(f.h)]; return [f.at[0] + d[0] * L, f.at[1] + f.steps * RISE, f.at[2] + d[1] * L]; };

/** walkable height under (x,z) from the static flights and landings (0 on the floor) */
export function stairsHeight(x, z) {
  let y = 0;
  for (const [, [cx, cy, cz]] of Object.entries(LANDINGS)) if (Math.abs(x - cx) <= 7 && Math.abs(z - cz) <= 7) y = Math.max(y, cy);
  for (const f of Object.values(FLIGHTS)) { if (f.moving) continue; const dx = x - f.at[0], dz = z - f.at[2], fx = -Math.sin(f.h), fz = -Math.cos(f.h), along = dx * fx + dz * fz, side = dx * -fz + dz * fx; if (Math.abs(side) <= WIDTH / 2 && along >= -0.4 && along <= f.steps * RUN + 0.4) y = Math.max(y, f.at[1] + Math.min(f.steps, Math.max(0, Math.floor(along / RUN) + 1)) * RISE); }
  return y;
}

function flightGeo(B, mats, { steps, width = WIDTH }) {
  const { stone, stoneD, wood, brass } = mats, L = steps * RUN, H = steps * RISE, ang = Math.atan2(H, L), len = Math.hypot(L, H);
  for (let i = 0; i < steps; i++) B.add(new THREE.BoxGeometry(width, 0.42, RUN + 0.02), stone, { x: 0, y: (i + 1) * RISE - 0.21, z: -(i + 0.5) * RUN, uv: [width / 8, 0.1] });
  for (let i = 0; i < steps; i += 1) B.add(new THREE.BoxGeometry(width, RISE, 0.1), stoneD, { x: 0, y: (i + 0.5) * RISE, z: -i * RUN, uv: [width / 8, 0.1] });
  // stringers + solid underside
  for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.7, 2.6, len + 0.8), stoneD, { x: s * (width / 2 + 0.35), y: H / 2 + 0.4, z: -L / 2, rx: ang, uv: [len / 8, 0.4] });
  B.add(new THREE.BoxGeometry(width, 1.6, len + 0.6), stoneD, { x: 0, y: H / 2 - 0.9, z: -L / 2, rx: ang, uv: [1, len / 8] });
  // balusters + handrail
  for (const s of [-1, 1]) {
    for (let i = 0; i <= steps; i += 2) B.add(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 6), brass, { x: s * (width / 2 + 0.35), y: i * RISE + 1.4, z: -i * RUN });
    B.add(new THREE.BoxGeometry(0.34, 0.3, len + 0.4), wood, { x: s * (width / 2 + 0.35), y: H / 2 + 2.62, z: -L / 2, rx: ang });
    for (const e of [0, steps]) B.add(new THREE.SphereGeometry(0.4, 10, 8), brass, { x: s * (width / 2 + 0.35), y: e * RISE + 2.7, z: -e * RUN });
  }
}
function landingGeo(B, mats, [cx, cy, cz], size = 14, openSides = []) {
  const { stone, stoneD, wood, brass } = mats;
  B.add(new THREE.BoxGeometry(size, 1.6, size), stone, { x: cx, y: cy - 0.8, z: cz, uv: [size / 8, size / 8] }); B.add(new THREE.BoxGeometry(size + 1.4, 1.2, size + 1.4), stoneD, { x: cx, y: cy - 2.2, z: cz, uv: [2, 0.3] });
  B.add(new THREE.CylinderGeometry(size * 0.4, size * 0.2, 12, 8), stoneD, { x: cx, y: cy - 8, z: cz, uv: [2, 2] });
  for (const [sx, sz, w, d] of [[0, -1, size, 0.4], [0, 1, size, 0.4], [-1, 0, 0.4, size], [1, 0, 0.4, size]]) {
    const key = sx + ',' + sz; if (openSides.includes(key)) continue;
    B.add(new THREE.BoxGeometry(w, 0.32, d), wood, { x: cx + sx * size / 2, y: cy + 2.6, z: cz + sz * size / 2 });
    const n = Math.round(size / 1.6); for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * size; B.add(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 6), brass, { x: cx + (sx ? sx * size / 2 : u), y: cy + 1.3, z: cz + (sz ? sz * size / 2 : u) }); }
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(new THREE.CylinderGeometry(0.3, 0.3, 3.2, 8), brass, { x: cx + sx * size / 2, y: cy + 1.6, z: cz + sz * size / 2 });
}

// ─────────────────────────────── PORTRAITS ───────────────────────────────
const KEEPERS = [
  { n: 'CAPITANA ODRIN', skin: '#e0a878', coat: '#2b4a8a', hat: 'cap', hair: '#d9d9e0', beard: false, brow: '#c0c0c8' },
  { n: 'MAESTRO QUILLON', skin: '#f2c59b', coat: '#6a2f6e', hat: 'goggles', hair: '#3a2a1a', beard: true, brow: '#3a2a1a' },
  { n: 'LADY SEREN', skin: '#c68a5a', coat: '#1f6a5a', hat: 'bun', hair: '#16110d', beard: false, brow: '#16110d' },
  { n: 'ABUELO MARTELO', skin: '#f6d2b0', coat: '#8a5a2a', hat: 'none', hair: '#f0f0f0', beard: true, brow: '#e8e8e8' },
  { n: 'VASH LA SORDA', skin: '#a8693c', coat: '#a83a3a', hat: 'cap', hair: '#2b1b10', beard: false, brow: '#2b1b10' },
  { n: 'TIO BRONCE', skin: '#e0a878', coat: '#3a6a2a', hat: 'goggles', hair: '#7a4a1a', beard: true, brow: '#7a4a1a' },
];
function portraitTex(k, wink, seed) {
  return cv(256, 320, (x, w, h) => {
    const R = rng(seed), gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, ['#3a2a4a', '#24384a', '#4a3a24', '#2a4a3a'][seed % 4]); gr.addColorStop(1, '#10141c'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    // faint lighthouse in the background
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(190, 90, 22, 130); x.beginPath(); x.moveTo(184, 90); x.lineTo(218, 90); x.lineTo(201, 66); x.fill(); x.fillStyle = 'rgba(255,230,160,0.55)'; x.beginPath(); x.arc(201, 82, 8, 0, 7); x.fill();
    x.fillStyle = k.coat; x.fillRect(46, 214, 164, 110); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(46, 214, 164, 12); x.fillStyle = '#d9a93a'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(128, 236 + i * 20, 5, 0, 7); x.fill(); }
    x.fillStyle = k.skin; x.fillRect(100, 188, 56, 36); const hy = wink === 2 ? -4 : 0;
    x.fillRect(66, 70 + hy * 0, 124, 126); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(66, 170, 124, 26);
    x.fillStyle = k.hair; if (k.hat !== 'cap') x.fillRect(62, 58, 132, 30); x.fillRect(58, 70, 12, 70); x.fillRect(186, 70, 12, 70);
    if (k.hat === 'bun') { x.beginPath(); x.arc(128, 48, 26, 0, 7); x.fill(); }
    if (k.hat === 'cap') { x.fillStyle = '#10223a'; x.fillRect(58, 46 - (wink === 2 ? 10 : 0), 140, 36); x.fillStyle = '#d9a93a'; x.fillRect(110, 52 - (wink === 2 ? 10 : 0), 36, 20); x.fillStyle = '#0a1626'; x.fillRect(54, 80 - (wink === 2 ? 10 : 0), 148, 10); }
    if (k.hat === 'goggles') { x.fillStyle = '#5a3a1a'; x.fillRect(62, 74, 132, 10); x.fillStyle = '#9fe8ff'; x.beginPath(); x.arc(100, 78, 14, 0, 7); x.arc(156, 78, 14, 0, 7); x.fill(); }
    x.fillStyle = k.brow; x.fillRect(80, 106, 36, 8); x.fillRect(140, 106, 36, 8);
    x.fillStyle = '#17171d'; if (wink === 1) { x.fillRect(86, 128, 24, 6); } else { x.beginPath(); x.ellipse(98, 130, 9, 12, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(100, 124, 4, 4); x.fillStyle = '#17171d'; }
    x.beginPath(); x.ellipse(158, 130, 9, 12, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(160, 124, 4, 4);
    x.fillStyle = 'rgba(224,100,100,0.25)'; x.beginPath(); x.arc(82, 158, 12, 0, 7); x.arc(176, 158, 12, 0, 7); x.fill();
    if (k.beard) { x.fillStyle = k.hair; x.fillRect(74, 164, 108, 40); x.fillStyle = '#7a1f26'; x.fillRect(110, 168, 36, 8); } else { x.fillStyle = '#7a1f26'; x.fillRect(108, 168, 40, wink === 2 ? 14 : 8); x.fillStyle = '#fff'; x.fillRect(112, 168, 32, 4); }
    x.fillStyle = k.hair; if (k.hat === 'none' || k.beard) x.fillRect(100, 150, 56, 8);
  });
}
export function portrait({ who = 0, w = 5.2, h = 6.6, seed = 1, period = 5 } = {}) {
  const k = KEEPERS[who % KEEPERS.length], g = new THREE.Group(), R = rng(seed * 7 + who);
  const gold = M(0xd9a93a, 0.35, { metalness: 0.8 }), wood = M(0x4a2f18, 0.6, { surface: 'wood' });
  const frame = new THREE.Group();
  frame.add(mesh(new THREE.BoxGeometry(w + 1.1, h + 1.1, 0.5), gold, 0, 0, -0.1)); frame.add(mesh(new THREE.BoxGeometry(w + 0.5, h + 0.5, 0.56), wood, 0, 0, -0.08));
  const tex = [0, 1, 2].map((q) => portraitTex(k, q, who * 3 + 1));
  const mat = new THREE.MeshStandardMaterial({ map: tex[0], roughness: 0.7, emissive: 0x151515, emissiveMap: tex[0] });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); pic.position.z = 0.2; frame.add(pic);
  const plate = mesh(new THREE.BoxGeometry(w * 0.7, 0.55, 0.12), gold, 0, -h / 2 - 0.9, 0.05); frame.add(plate);
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.66, 0.46), new THREE.MeshBasicMaterial({ map: cv(256, 36, (x, ww, hh) => { x.fillStyle = '#3a2408'; x.font = '900 24px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k.n, ww / 2, hh / 2 + 1, ww - 10); }), transparent: true })); nm.position.set(0, -h / 2 - 0.9, 0.13); frame.add(nm);
  g.add(frame); const ph = R() * period, cur = { f: -1 };
  g.userData.tick = (t) => { const u = ((t + ph) % period) / period; const f = u > 0.8 && u < 0.86 ? 1 : u > 0.9 && u < 0.97 ? 2 : 0; if (f !== cur.f) { cur.f = f; mat.map = tex[f]; mat.emissiveMap = tex[f]; mat.needsUpdate = true; } frame.rotation.z = Math.sin(t * 0.7 + ph) * 0.006; };
  g.userData.tick(0);
  return g;
}

export function portraitSpots() {
  const SZ = 56, spots = [];
  for (let lv = 0; lv < 3; lv++) for (let c = -4; c <= 3; c++) { if ((lv + c) % 2 !== 0) continue; spots.push([c * 12.2 + 6.1, 22 + lv * 34, -SZ + 0.35, 0]); }
  for (let lv = 0; lv < 3; lv++) for (let c = -3; c <= 3; c++) { if ((lv + c) % 2 === 0) continue; spots.push([c * 12.2 + 6.1, 10 + lv * 34, -SZ + 0.4, 0]); }
  for (const s of [-1, 1]) for (let lv = 0; lv < 3; lv++) for (let c = -3; c <= 2; c++) if ((lv + c + (s > 0 ? 1 : 0)) % 2 === 0) spots.push([s * (SZ - 0.4), 12 + lv * 30, c * 14 + 4, s * -Math.PI / 2]);
  return spots;
}
// ─────────────────────────────── THE ATRIUM ───────────────────────────────
export function lumenStairs({ seed = 3, swingAt = Infinity, swingDur = 2.2, backAt = Infinity, portraits = 26 } = {}) {
  const R = rng(seed), g = new THREE.Group(), B = new Builder();
  const stone = M(0xcfc3aa, 0.92, { surface: 'stone' }), stoneD = M(0x9a8e78, 0.92, { surface: 'stone' }), wood = M(0x5a3a1c, 0.6, { surface: 'wood' }), brass = M(0xd9a93a, 0.3, { metalness: 0.85 }), floorM = M(0x8a7f6e, 0.8, { surface: 'stone', repeat: 1 });
  const mats = { stone, stoneD, wood, brass }, SZ = 56, H = 170;
  // floor: chequerboard marble
  { const tex = cv(512, 512, (x, w, h) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? '#d8cfba' : '#6e6554'; x.fillRect(i * 64, j * 64, 64, 64); } }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(9, 9);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(SZ * 2, SZ * 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl); }
  // walls with arched recesses and window bays
  for (const [nx, nz, ry] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) {
    const wg = new THREE.Group(); wg.position.set(nx * SZ, 0, nz * SZ); wg.rotation.y = ry;
    const wb = new Builder(); wb.add(new THREE.BoxGeometry(SZ * 2 + 4, H, 3), stone, { x: 0, y: H / 2, z: -1.5, uv: [SZ / 6, H / 8] });
    for (let lv = 0; lv < 5; lv++) { wb.add(new THREE.BoxGeometry(SZ * 2 + 4, 1.6, 4.4), stoneD, { x: 0, y: lv * 34 + 1, z: -1 }); }
    for (let c = -4; c <= 4; c++) { wb.add(new THREE.BoxGeometry(3.4, H, 4.2), stoneD, { x: c * 12.2, y: H / 2, z: -1.2, uv: [0.5, H / 8] }); }
    wb.build(wg);
    // arched windows with moonlight
    for (let lv = 0; lv < 4; lv++) for (let c = -4; c < 4; c++) { if ((lv + c) % 2 === 0) continue; const sh = new THREE.Shape(); sh.moveTo(-3.2, 0); sh.lineTo(-3.2, 12); sh.absarc(0, 12, 3.2, Math.PI, 0, true); sh.lineTo(3.2, 0); sh.closePath(); const win = new THREE.Mesh(new THREE.ShapeGeometry(sh, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9fb8ff).multiplyScalar(lv > 2 ? 1.2 : 0.8), toneMapped: false })); win.position.set(c * 12.2 + 6.1, lv * 34 + 6, 0.12); wg.add(win); const fr = mesh(new THREE.BoxGeometry(0.4, 16, 0.5), stoneD, c * 12.2 + 6.1 - 3.4, lv * 34 + 14, 0.05); wg.add(fr); wg.add(mesh(new THREE.BoxGeometry(0.4, 16, 0.5), stoneD, c * 12.2 + 6.1 + 3.4, lv * 34 + 14, 0.05)); wg.add(mesh(new THREE.BoxGeometry(0.4, 0.4, 7), stoneD, c * 12.2 + 6.1, lv * 34 + 6, 0.05)); }
    g.add(wg);
  }
  // ceiling + skylight + the star-lens chandelier
  { const ce = new THREE.Mesh(new THREE.PlaneGeometry(SZ * 2, SZ * 2), M(0x2a2a40, 1)); ce.rotation.x = Math.PI / 2; ce.position.y = H; g.add(ce); const sky = new THREE.Mesh(new THREE.CircleGeometry(24, 40), new THREE.MeshBasicMaterial({ color: 0x4f6bd0, toneMapped: false })); sky.rotation.x = Math.PI / 2; sky.position.y = H - 0.1; g.add(sky); }
  const chand = new THREE.Group(); chand.position.set(0, 112, -6);
  { for (let r = 0; r < 3; r++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(6 + r * 4.4, 0.45, 8, 48), brass); ring.rotation.x = Math.PI / 2; ring.position.y = -r * 2.4; ring.castShadow = true; chand.add(ring); for (let i = 0; i < 12 + r * 6; i++) { const a = i / (12 + r * 6) * 6.283, cx = Math.cos(a) * (6 + r * 4.4), cz = Math.sin(a) * (6 + r * 4.4); const can = mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 8), M(0xf5ecd3, 0.8), cx, -r * 2.4 + 1.1, cz); chand.add(can); const fl = glowSprite(0xffc870, 2.6, 0.85); fl.position.set(cx, -r * 2.4 + 2.2, cz); chand.add(fl); } }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 1), new THREE.MeshBasicMaterial({ color: 0xe8ffff, toneMapped: false })); core.scale.y = 1.5; chand.add(core); chand.add(glowSprite(0xaff4ff, 28, 0.7));
    const chain = mesh(new THREE.CylinderGeometry(0.2, 0.2, 60, 6), brass, 0, 30, 0); chand.add(chain); const lt = new THREE.PointLight(0xffe1a8, 520, 130, 1.5); chand.add(lt); g.add(chand); g.userData.chand = chand; }
  // landings + flights
  const staticB = B; Object.values(LANDINGS).forEach((p) => landingGeo(staticB, mats, p, 14, p === LANDINGS.L4 ? [] : []));
  for (const [k, f] of Object.entries(FLIGHTS)) { if (f.moving) continue; const fb = new Builder(); flightGeo(fb, mats, f); const fg = new THREE.Group(); fg.position.set(...f.at); fg.rotation.y = f.h; fb.build(fg); g.add(fg); }
  B.build(g);
  // moving flight C: pivots about its bottom start
  const fbC = new Builder(); flightGeo(fbC, mats, FLIGHTS.C); const C = new THREE.Group(); const pivot = new THREE.Group(); pivot.position.set(...FLIGHTS.C.at); fbC.build(C); pivot.add(C); g.add(pivot);
  const sw = { swingAt, swingDur, backAt }; g.userData.cfg = (o = {}) => Object.assign(sw, o);
  const rotAt = (t) => FLIGHTS.C.h + (Math.PI / 2) * (smooth(clamp01((t - sw.swingAt) / sw.swingDur)) - smooth(clamp01((t - sw.backAt) / sw.swingDur)));
  // wall portraits next to the flights and in the void sides
  const pw = new THREE.Group(); const spots = portraitSpots();
  spots.slice(0, portraits).forEach(([x, y, z, ry], i) => { const p = portrait({ who: i, seed: i + 1, period: 4 + (i % 5) }); p.position.set(x, y, z); p.rotation.y = ry; p.scale.setScalar(1.45); pw.add(p); }); g.add(pw);
  // banners of the four houses on the back wall
  HOUSE_IDS.forEach((id, i) => { const b = banner({ house: id, w: 6, h: 22, sway: 0.02, seed: i }); b.position.set(-30 + i * 20, 122, -SZ + 0.6); pw.add(b); });
  // tall floating candles and dust
  const cand = new THREE.Group(); for (let i = 0; i < 70; i++) { const x = (R() - 0.5) * 100, z = (R() - 0.5) * 100, y = 6 + R() * 110; if (Math.abs(x) < 8 && Math.abs(z + 10) < 8) continue; const c = mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.4, 7), M(0xf5ecd3, 0.8), 0, 0, 0); const fl = glowSprite(0xffc870, 2.4, 0.8); fl.position.y = 1.2; const gg = new THREE.Group(); gg.add(c, fl); gg.position.set(x, y, z); gg.userData.ph = R() * 6; cand.add(gg); } g.add(cand);
  g.add(motes({ count: 220, size: [100, 120, 100], center: [0, 60, 0], color: 0xd8e4ff, px: 0.55, opacity: 0.5, speed: 0.2, rise: 0.05 }));
  g.userData.tick = (t) => { pivot.rotation.y = rotAt(t); pw.children.forEach((p) => p.userData.tick?.(t)); cand.children.forEach((c) => { c.position.y += Math.sin(t * 0.8 + c.userData.ph) * 0.004; }); chand.rotation.y = t * 0.05; g.children.forEach((c) => { if (c.userData.tick && c !== g) c.userData.tick(t); }); };
  return g;
}
