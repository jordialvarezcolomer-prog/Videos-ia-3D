/**
 * LUMEN CASTLE – "Faroalba", the academy of the star-lighthouse keepers (original design).
 * A fortress on a rocky islet in a mirror lake: curtain wall with merlons and 14 round towers, a great hall with a steep
 * slate roof and tall pointed windows, a central keep with corner turrets, two lighthouse towers (their lamps sweep the
 * sky), a gatehouse and a long arched bridge to the shore, lit windows, flags in the four house colours, pines on the slopes,
 * a lake with a mirrored copy of the castle, mountains and layered mist.
 * Front = +Z. Islet top at y = 0, lake at y = −38.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { M, Builder, slateMat, rng, noise2, fbm, cv, glowSprite, HOUSES, HOUSE_IDS, smooth } from './lumen_common.js';
import { sweepBeam, fogLayer, motes } from './props_lumenfx.js';

const LAKE_Y = -38;
export const stoneMat = (c = 0xb9b2a4) => M(c, 0.9, { surface: 'ashlar', repeat: 1 });

// window quads (merged, vertex-coloured, lit from within)
let _winTex;
const winTex = () => _winTex || (_winTex = cv(64, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(6, h); x.lineTo(6, 44); x.quadraticCurveTo(6, 6, w / 2, 4); x.quadraticCurveTo(w - 6, 6, w - 6, 44); x.lineTo(w - 6, h); x.closePath(); x.fill(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,200,140,0.8)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,20,5,0.75)'; x.fillRect(w / 2 - 2, 0, 4, h); x.fillRect(0, 62, w, 4); }));
export class Windows {
  constructor() { this.p = []; this.c = []; this.u = []; this.R = rng(77); }
  /** a window centred at (x,y,z) facing direction angle ry (0 = +Z), size w×h */
  add(x, y, z, ry, w = 1.6, h = 3.4, lit = 0.62, warm = 1) {
    const R = this.R, on = R() < lit, b = on ? 0.75 + R() * 0.6 : 0.05, col = [b * (1.0 * warm + 0.0), b * (0.72 + R() * 0.12), b * (0.38 + R() * 0.1)];
    const c = Math.cos(ry), s = Math.sin(ry), o = 0.06;
    for (const [dx, dy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const lx = dx * w / 2; this.p.push(x + c * lx + s * o, y + dy * h / 2, z - s * lx + c * o); this.c.push(...col); this.u.push(u, v); }
  }
  build(into) {
    const n = this.p.length / 12, idx = []; for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: winTex(), vertexColors: true, transparent: true, alphaTest: 0.4, toneMapped: false, side: THREE.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.frustumCulled = false; into.add(m);
  }
}

export function waterNormal() {
  const S = 256, c = hiCanvas(S); const x = c.getContext('2d'), im = x.createImageData(S, S), H = (u, v) => Math.sin(u * 6.283 * 3 + Math.sin(v * 6.283 * 2) * 1.4) * 0.5 + Math.sin(v * 6.283 * 4 + u * 6.283) * 0.35 + Math.sin((u + v) * 6.283 * 6) * 0.25 + Math.sin((u - v * 2) * 6.283 * 9) * 0.12;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const e = 1 / S, dx = H(i / S + e, j / S) - H(i / S - e, j / S), dy = H(i / S, j / S + e) - H(i / S, j / S - e); let nx = -dx * 4, ny = -dy * 4, nz = 1; const l = Math.hypot(nx, ny, nz); const q = (j * S + i) * 4; im.data[q] = (nx / l * 0.5 + 0.5) * 255; im.data[q + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[q + 2] = (nz / l * 0.5 + 0.5) * 255; im.data[q + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** the lake: a big reflective plane with scrolling ripples (PBR + sky IBL) */
export function lake({ size = 3000, y = LAKE_Y, color = 0x072a34, opacity = 0.8, repeat = 220 } = {}) {
  const nt = cv(256, 256, (x, w, h) => { const n = noise2(3); const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h; const a = Math.max(0, fbm(n, Math.abs(u - 0.5) * 12, Math.abs(v - 0.5) * 34, 4) - 0.45) * 2.4; const q = (j * w + i) * 4; im.data[q] = 190; im.data[q + 1] = 235; im.data[q + 2] = 240; im.data[q + 3] = Math.min(255, a * 140); } x.putImageData(im, 0, 0); });
  nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(repeat / 6, repeat / 6);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color, transparent: true, opacity }));
  m.rotation.x = -Math.PI / 2; m.position.y = y;
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: nt, transparent: true, opacity: 0.22, depthWrite: false, color: 0x9fe8e0 })); sheen.rotation.x = -Math.PI / 2; sheen.position.y = y + 0.05;
  const g = new THREE.Group(); g.add(m, sheen); g.userData.tick = (t) => { nt.offset.set(t * 0.002, t * 0.0012); };
  return g;
}

export function cone(B, mat, x, y, z, r, h, seg = 20, ry = 0) { B.add(new THREE.ConeGeometry(r, h, seg, 1), mat, { x, y: y + h / 2, z, ry, uv: [r * 2.2 / 6, h / 4] }); }
export function cyl(B, mat, x, y, z, r0, r1, h, seg = 22, uvk = 1) { B.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1), mat, { x, y: y + h / 2, z, uv: [(r0 + r1) * 3.14 / 15 * uvk, h / 15] }); }
export function box(B, mat, x, y, z, w, h, d, ry = 0) { B.add(new THREE.BoxGeometry(w, h, d), mat, { x, y: y + h / 2, z, ry, uv: [Math.max(w, d) / 16, h / 16] }); }
function merlons(B, mat, x0, z0, x1, z1, y, step = 3.2, h = 1.9, thick = 1.5) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(L / step)), a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; B.add(new THREE.BoxGeometry(thick, h, step * 0.52), mat, { x: x0 + (x1 - x0) * u, y: y + h / 2, z: z0 + (z1 - z0) * u, ry: a, uv: [0.3, 0.3] }); } }

export function lumenCastle({ seed = 5, reflect = true, flags = true, litWindows = 0.62, beams = true, beamStrength = 0.5 } = {}) {
  const R = rng(seed), g = new THREE.Group(), B = new Builder(), W = new Windows();
  W.R = rng(seed + 3);
  const stone = stoneMat(0xdccdb0), stoneD = stoneMat(0xb0a28a), stoneW = stoneMat(0xece2cc), rockM = M(0x5d564c, 0.95, { surface: 'stone' });
  const roofA = slateMat(0x2f6b78), roofB = slateMat(0x3a4f78), roofC = slateMat(0x5a3f78), roofD = slateMat(0x2c6a4a), gold = M(0xd9a93a, 0.3, { metalness: 0.8 }), wood = M(0x6a4a2a, 0.7, { surface: 'wood' });
  const roofs = [roofA, roofB, roofC, roofD];

  // ── the islet: noisy cliffs + grassy cap ──
  { const n = noise2(seed), seg = 96, rows = 14, pos = [], idx = [], uv = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, v = j / rows, ex = 1.18, ez = 0.98; const rr = (118 + (fbm(n, Math.cos(a) * 2 + 3, Math.sin(a) * 2 + 3, 4) - 0.5) * 34 + Math.sin(v * 9 + a * 7) * 5 * v) * (1 + v * 0.22) * (v < 0.04 ? 1 - (0.04 - v) * 8 : 1) * (1 + Math.sin(v * 26 + a * 5) * 0.015); const y = -v * 52 + (fbm(n, a * 3 + v * 9, v * 6, 3) - 0.5) * 12 * v; pos.push(Math.cos(a) * rr * ex * (1 - v * 0.04), y, Math.sin(a) * rr * ez * (1 - v * 0.04)); uv.push(i / seg * 14, v * 6); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const rm = new THREE.Mesh(geo, rockM); rm.castShadow = rm.receiveShadow = true; g.add(rm);
    const cap = new THREE.CircleGeometry(1, 96); cap.rotateX(-Math.PI / 2); const cp = cap.attributes.position;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); const rr = 118 + (fbm(n, Math.cos(a) * 2 + 3, Math.sin(a) * 2 + 3, 4) - 0.5) * 34; cp.setXYZ(i, x * rr * 1.18, (r > 0.9 ? 0.05 : 0.1 + Math.sin(x * 40) * 0.0) - Math.max(0, r - 0.8) * 0, z * rr * 0.98); }
    const grass = new THREE.Mesh(cap, M(0x5fa24f, 0.95, { surface: 'turf', repeat: 38 })); grass.receiveShadow = true; grass.position.y = 0.0; g.add(grass); }
  // courtyard paving
  { const p = new THREE.Mesh(new THREE.CircleGeometry(40, 48), M(0xb6ad9a, 0.9, { surface: 'stone', repeat: 6 })); p.rotation.x = -Math.PI / 2; p.scale.set(1.5, 1, 1.0); p.position.set(0, 0.12, 20); p.receiveShadow = true; g.add(p); }

  // ── curtain wall + 14 round towers ──
  const N = 14, ring = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 + 0.12, rx = 108 + Math.sin(i * 2.3) * 5, rz = 88 + Math.cos(i * 1.7) * 5; ring.push([Math.sin(a) * rx, Math.cos(a) * rz]); }
  ring.forEach(([x, z], i) => {
    const [nx, nz] = ring[(i + 1) % N], front = z > 60 && Math.abs(x) < 24;
    if (!front) { const L = Math.hypot(nx - x, nz - z), a = Math.atan2(nx - x, nz - z); B.add(new THREE.BoxGeometry(4.2, 17, L), stone, { x: (x + nx) / 2, y: 8.5, z: (z + nz) / 2, ry: a, uv: [L / 8, 17 / 8] }); B.add(new THREE.BoxGeometry(6.2, 1.2, L), stoneD, { x: (x + nx) / 2, y: 17.6, z: (z + nz) / 2, ry: a, uv: [L / 8, 0.2] }); merlons(B, stoneD, x, z, nx, nz, 18.2); for (let k = 1; k < 5; k++) { const u = k / 5; box(B, stoneD, x + (nx - x) * u, 0, z + (nz - z) * u, 2.0, 14, 2.0, a); } }
    const h = 30 + (i % 4) * 7 + R() * 5, r = 6.4 + (i % 3) * 1.1;
    cyl(B, stone, x, -6, z, r + 1.8, r, 12, 20); cyl(B, stone, x, 6, z, r, r, h - 6, 22); cyl(B, stoneD, x, h - 4, z, r, r + 1.4, 4, 22); cyl(B, stone, x, h, z, r + 1.4, r + 1.4, 3, 22);
    cone(B, roofs[i % 4], x, h + 3, z, r + 2.6, 15 + r * 1.3, 22); B.add(new THREE.SphereGeometry(0.7, 8, 6), gold, { x, y: h + 3 + 15 + r * 1.3 + 0.6, z }); B.add(new THREE.CylinderGeometry(0.08, 0.08, 4, 5), gold, { x, y: h + 3 + 15 + r * 1.3 + 3, z });
    for (let k = 0; k < 3; k++) for (const s of [0, 1.9, 3.8]) { const a = (k * 2.1 + i + s * 0.7); W.add(x + Math.sin(a) * (r + 0.02), 12 + k * ((h - 16) / 3), z + Math.cos(a) * (r + 0.02), a, 1.0, 2.8, litWindows * 0.8); }
  });

  // ── gatehouse (front) + bridge ──
  { const z = 92; for (const s of [-1, 1]) { const x = s * 15; cyl(B, stone, x, -6, z, 9.5, 8.5, 12); cyl(B, stone, x, 6, z, 8.5, 8.5, 36); cyl(B, stoneD, x, 40, z, 8.5, 9.8, 4); cone(B, roofA, x, 44, z, 11.4, 26); B.add(new THREE.SphereGeometry(0.8, 8, 6), gold, { x, y: 71, z }); for (let k = 0; k < 4; k++) W.add(x, 16 + k * 8, z + 8.55, 0, 1.1, 3, 0.8); }
    box(B, stone, 0, 0, z, 30, 30, 11); { const sh = new THREE.Shape(); sh.moveTo(-6, 0); sh.lineTo(-6, 11); sh.absarc(0, 11, 6, Math.PI, 0, true); sh.lineTo(6, 0); sh.closePath(); B.add(new THREE.ShapeGeometry(sh, 16), M(0x120e0a, 1), { x: 0, y: 0.05, z: z + 5.62, uv: [0.01, 0.01], shadow: false }); }
    box(B, stoneD, 0, 30, z, 34, 3, 12); merlons(B, stoneD, -17, z + 5.5, 17, z + 5.5, 33, 3.4); merlons(B, stoneD, -17, z - 5.5, 17, z - 5.5, 33, 3.4);
    // portcullis glow and braziers
    W.add(0, 22, z + 5.7, 0, 5, 7, 1, 1.1); }
  { const z0 = 98, z1 = 330, n = 6, span = (z1 - z0) / n; // arched bridge on piers down to the shore
    B.add(new THREE.BoxGeometry(14, 2.2, z1 - z0), stoneD, { x: 0, y: -1.3, z: (z0 + z1) / 2, uv: [1, 12] }); { const pl = new THREE.PlaneGeometry(14, z1 - z0); pl.rotateX(-Math.PI / 2); B.add(pl, stoneW, { x: 0, y: -0.15, z: (z0 + z1) / 2, uv: [1.75, (z1 - z0) / 8] }); }
    for (const s of [-1, 1]) { B.add(new THREE.BoxGeometry(1.4, 2.6, z1 - z0), stone, { x: s * 6.6, y: 1.2, z: (z0 + z1) / 2, uv: [(z1 - z0) / 8, 0.4] }); for (let k = 0; k <= n * 3; k++) { const z = z0 + (k / (n * 3)) * (z1 - z0); B.add(new THREE.BoxGeometry(1.7, 3.6, 1.7), stoneD, { x: s * 6.6, y: 1.8, z }); if (k % 3 === 0) { B.add(new THREE.CylinderGeometry(0.1, 0.1, 5.5, 5), gold, { x: s * 6.6, y: 6.5, z }); } } }
    for (let k = 0; k <= n; k++) { const z = z0 + k * span; B.add(new THREE.BoxGeometry(11, 46, 6), stone, { x: 0, y: -23 - 1, z, uv: [1, 6] }); B.add(new THREE.BoxGeometry(12, 3, 7.5), stoneD, { x: 0, y: -2.6, z }); }
    for (let k = 0; k < n; k++) { const zc = z0 + (k + 0.5) * span; const arch = new THREE.CylinderGeometry(span / 2 - 3.3, span / 2 - 3.3, 11.4, 22, 1, false, 0, Math.PI); B.add(new THREE.BoxGeometry(11.4, 9, span - 6), M(0x1a2a30, 1), { x: 0, y: -14, z: zc, shadow: false, uv: [0.01, 0.01] }); }
  }
  // ── great hall: tall pointed windows, buttresses, steep slate roof ──
  { const x = 0, z = -4, w = 84, d = 36, h = 34; box(B, stone, x, 0, z, w, h, d); box(B, stoneD, x, h, z, w + 2.4, 2, d + 2.4);
    for (let i = 0; i < 9; i++) { const bx = -w / 2 + 5 + i * ((w - 10) / 8); box(B, stoneD, bx, 0, z + d / 2 + 1.6, 3.4, 26, 3.2); box(B, stoneD, bx, 26, z + d / 2 + 0.9, 2.6, 2, 2); B.add(new THREE.ConeGeometry(1.8, 4, 4), stoneD, { x: bx, y: 30.2, z: z + d / 2 + 1.6 }); if (i < 8) { const wx = bx + (w - 10) / 16; W.add(wx, 15, z + d / 2 + 0.05, 0, 3.4, 15, litWindows * 1.3); } }
    // roof: triangular prism along X
    const rh = 30, sh = new THREE.Shape(); sh.moveTo(-(d + 4) / 2, 0); sh.lineTo(0, rh); sh.lineTo((d + 4) / 2, 0); sh.closePath(); const pr = new THREE.ExtrudeGeometry(sh, { depth: w + 4, bevelEnabled: false }); pr.rotateY(Math.PI / 2); pr.translate(-(w + 4) / 2, 0, 0);
    const uvs = pr.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) / 7, uvs.getY(i) / 7); B.add(pr, roofA, { x, y: h + 2, z });
    B.add(new THREE.BoxGeometry(w + 5, 0.9, 1.2), gold, { x, y: h + 2 + rh + 0.2, z });
    for (let i = 0; i < 5; i++) { const lx = -30 + i * 15; box(B, stoneW, lx, h + 2, z + d / 2 - 1, 5.5, 8, 4); B.add(new THREE.ConeGeometry(3.6, 7, 4, 1), roofB, { x: lx, y: h + 2 + 8 + 3.5, z: z + d / 2 - 1, ry: Math.PI / 4, uv: [1, 1] }); W.add(lx, h + 6, z + d / 2 + 1.05, 0, 1.8, 3.8, 1); }
    // rose window on the gable ends
    for (const s of [-1, 1]) W.add(s * (w / 2 + 2.05), h + 10, z, s * Math.PI / 2, 8, 12, 1, 1.15); }
  // ── central keep + corner turrets ──
  { const x = 0, z = -58, w = 30, h = 78; box(B, stone, x, 0, z, w, h, w); box(B, stoneD, x, h, z, w + 3, 3, w + 3); merlons(B, stoneD, -w / 2 - 1.5, z + w / 2 + 1.5, w / 2 + 1.5, z + w / 2 + 1.5, h + 3);
    B.add(new THREE.ConeGeometry(w * 0.74, 38, 4, 1), roofB, { x, y: h + 3 + 19, z, ry: Math.PI / 4, uv: [3, 3] }); B.add(new THREE.CylinderGeometry(0.2, 0.2, 10, 6), gold, { x, y: h + 3 + 38 + 5, z });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const tx = sx * w / 2, tz = z + sz * w / 2; cyl(B, stone, tx, 0, tz, 4.8, 4.8, h + 18, 16); cone(B, roofC, tx, h + 18, tz, 6.4, 22, 16); }
    for (let k = 0; k < 8; k++) for (const sx of [-6, 0, 6]) W.add(x + sx, 14 + k * 8, z + w / 2 + 0.05, 0, 1.5, 3.4, litWindows * 0.9); }
  // ── side wings with tall towers ──
  for (const s of [-1, 1]) { const x = s * 66, z = -26, w = 36, d = 44, h = 36; box(B, stone, x, 0, z, w, h, d); box(B, stoneD, x, h, z, w + 2, 2, d + 2);
    const rh = 24, sh = new THREE.Shape(); sh.moveTo(-w / 2 - 2, 0); sh.lineTo(0, rh); sh.lineTo(w / 2 + 2, 0); sh.closePath(); const pr = new THREE.ExtrudeGeometry(sh, { depth: d + 4, bevelEnabled: false }); pr.translate(0, 0, -(d + 4) / 2); const uv = pr.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 7, uv.getY(i) / 7); B.add(pr, roofs[s > 0 ? 2 : 3], { x, y: h + 2, z });
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) W.add(x - w / 2 + 5 + i * 8.7, 10 + k * 9, z + d / 2 + 0.05, 0, 1.8, 4, litWindows);
    const tx = s * 88, tz = 4, r = 10.5, th = 76; cyl(B, stone, tx, -4, tz, r + 3, r, 14, 26); cyl(B, stone, tx, 8, tz, r, r - 1.2, th - 8, 26); cyl(B, stoneD, tx, th, tz, r + 0.2, r + 2.4, 4, 26); cyl(B, stone, tx, th + 4, tz, r + 2.4, r + 2.4, 6, 26); cone(B, s > 0 ? roofC : roofD, tx, th + 10, tz, r + 4.4, 34, 26); B.add(new THREE.SphereGeometry(1, 8, 6), gold, { x: tx, y: th + 45, z: tz });
    for (let k = 0; k < 7; k++) for (const a of [0.3, 1.3, -0.8]) W.add(tx + Math.sin(a) * (r - 0.4), 16 + k * 8.5, tz + Math.cos(a) * (r - 0.4), a, 1.4, 3.6, litWindows); }
  // ── the two lighthouses ──
  const lampPos = [];
  for (const s of [-1, 1]) { const x = s * 122, z = -52, r0 = 9.5, H = 138; cyl(B, stone, x, -10, z, r0 + 4, r0 + 0.5, 16, 24); cyl(B, stoneW, x, 6, z, r0 + 0.5, 6.2, H - 6, 28, 1.3);
    for (let k = 0; k < 6; k++) cyl(B, M(k % 2 ? 0x8a2f2f : 0xe8dfc8, 0.9, { surface: 'stone' }), x, 16 + k * 18, z, r0 - k * 0.5 + 0.1, r0 - k * 0.5 - 0.5, 9, 28, 1.3);
    cyl(B, stoneD, x, H, z, 6.8, 9.6, 3, 28); cyl(B, stoneD, x, H + 3, z, 9.6, 9.6, 1, 28); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; B.add(new THREE.BoxGeometry(0.3, 2.4, 0.3), gold, { x: x + Math.cos(a) * 9.4, y: H + 4.8, z: z + Math.sin(a) * 9.4 }); }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.8, 9, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xcffff0, emissive: 0x9ff0ff, emissiveIntensity: 1.6, transparent: true, opacity: 0.8, side: THREE.DoubleSide, roughness: 0.2 })); lantern.position.set(x, H + 8.5, z); g.add(lantern);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 1), new THREE.MeshBasicMaterial({ color: 0xe8ffff, toneMapped: false })); core.position.set(x, H + 8.5, z); core.scale.y = 1.4; g.add(core);
    cone(B, M(0x2e3a58, 0.5, { metalness: 0.5 }), x, H + 13, z, 7.2, 12, 20); B.add(new THREE.SphereGeometry(0.9, 8, 6), gold, { x, y: H + 26, z });
    const gl = glowSprite(0xbfffff, 70, 0.8); gl.position.set(x, H + 8.5, z); g.add(gl); lampPos.push([x, H + 8.5, z, s]); }
  // ── small houses, pavilions and gardens between the wall and the hall ──
  for (let i = 0; i < 20; i++) { const a = R() * 6.283, rr = 40 + R() * 45, x = Math.sin(a) * rr * 1.1, z = Math.cos(a) * rr * 0.8 + 20; if (Math.abs(x) < 46 && z < 16 && z > -30) continue; if (Math.abs(x) < 12 && z > 40) continue; const w = 8 + R() * 8, d = 7 + R() * 6, h = 7 + R() * 7; box(B, M(0xd9cbb0, 0.9, { surface: 'stone' }), x, 0, z, w, h, d, a); const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.8, 0); sh.lineTo(0, h * 0.7); sh.lineTo(w / 2 + 0.8, 0); sh.closePath(); const pr = new THREE.ExtrudeGeometry(sh, { depth: d + 1.6, bevelEnabled: false }); pr.translate(0, 0, -(d + 1.6) / 2); const uv = pr.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) / 5, uv.getY(q) / 5); B.add(pr, roofs[i % 4], { x, y: h, z, ry: a }); W.add(x + Math.sin(a) * 0, h * 0.5, z, a, 1.2, 2.2, 0.9); }
  // ── pines on the slopes and the shore ──
  { const pine = new THREE.Group(); const trunkG = new THREE.CylinderGeometry(0.4, 0.7, 4, 6); const tiers = [[5.5, 8, 3], [4.2, 7, 7.5], [2.8, 6, 12]]; const pm = M(0x244a30, 0.9, { surface: 'foliage' }), pm2 = M(0x2b5a36, 0.9, { surface: 'foliage' });
    for (let i = 0; i < 90; i++) { const a = R() * 6.283, rr = 108 + R() * 22, x = Math.cos(a) * rr * 1.18, z = Math.sin(a) * rr * 0.98, y = -((rr - 108) / 22) * 30 * R(); if (Math.abs(x) < 20 && z > 70) continue; const s = 0.9 + R() * 1.0; B.add(trunkG, wood, { x, y: y + 2 * s, z, s }); tiers.forEach(([r, h, yy], k) => B.add(new THREE.ConeGeometry(r, h, 7, 1), k % 2 ? pm : pm2, { x, y: y + yy * s + h / 2 * s, z, s, uv: [1, 1] })); } }
  // ── the far shore the bridge lands on: a wooded headland ──
  { const n = noise2(seed + 9), geo = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const k = 1 + (fbm(n, x * 2 + 5, z * 2 + 5, 4) - 0.5) * 0.35; p.setXYZ(i, x * 150 * k, y * 26 + 0.1 - (y < 0.01 ? 40 : 0), z * 110 * k); } geo.computeVertexNormals();
    const hm = new THREE.Mesh(geo, M(0x3f7a44, 0.95, { surface: 'turf', repeat: 1 })); hm.position.set(0, 0, 395); hm.receiveShadow = true; g.add(hm);
    const pm = M(0x244a30, 0.9, { surface: 'foliage' }), pm2 = M(0x2b5a36, 0.9, { surface: 'foliage' }), trunkG = new THREE.CylinderGeometry(0.4, 0.7, 4, 6);
    for (let i = 0; i < 70; i++) { const a = R() * 6.283, rr = Math.sqrt(R()) * 0.9, x = Math.cos(a) * rr * 140, z = 395 + Math.sin(a) * rr * 100; if (Math.abs(x) < 9 && z < 330 + 60) continue; const y = 26 * Math.sqrt(Math.max(0, 1 - rr * rr)) * 0.9, s2 = 1.1 + R() * 1.2; B.add(trunkG, wood, { x, y: y + 2 * s2, z, s: s2 }); [[5.5, 8, 3], [4.2, 7, 7.5], [2.8, 6, 12]].forEach(([r, h, yy], k) => B.add(new THREE.ConeGeometry(r, h, 7, 1), k % 2 ? pm : pm2, { x, y: y + yy * s2 + h / 2 * s2, z, s: s2, uv: [1, 1] })); }
    B.add(new THREE.BoxGeometry(16, 1.0, 40), stoneW, { x: 0, y: 3, z: 335, uv: [2, 5] }); }
  // ── house flags on the towers ──
  const flagsG = new THREE.Group(); const fl = [];
  if (flags) ring.forEach(([x, z], i) => { if (i % 2) return; const house = HOUSE_IDS[(i / 2) % 4], H = HOUSES[house], geo = new THREE.PlaneGeometry(7, 4, 8, 3); geo.translate(3.5, 0, 0); const tex = cv(128, 64, (c, w, h) => { c.fillStyle = '#' + H.color.toString(16).padStart(6, '0'); c.fillRect(0, 0, w, h); c.fillStyle = '#' + H.light.toString(16).padStart(6, '0'); c.fillRect(0, h * 0.4, w, h * 0.2); }); const f = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 })); const h = 30 + (i % 4) * 7 + 3 + 15 + 6.4 * 1.3 + 8; f.position.set(x, h + 12, z); f.userData.base = geo.attributes.position.array.slice(); f.userData.ph = i; fl.push(f); flagsG.add(f); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 12, 5), gold); pole.position.set(x, h + 8, z); flagsG.add(pole); });
  g.add(flagsG);
  B.build(g); W.build(g);

  // ── the reflection: a mirrored copy under the lake (before mist and beams are added) ──
  if (reflect) { const mir = g.clone(true); mir.scale.y = -1; mir.position.y = 2 * LAKE_Y; mir.traverse((o) => { if (o.isPointLight) o.visible = false; }); g.add(mir); }
  // ── mist rolling over the lake and between the towers ──
  const mist = new THREE.Group(); [[LAKE_Y + 2, 0.32, 0x9fc8d4], [LAKE_Y + 12, 0.2, 0x8fbccb], [-14, 0.12, 0xa8d0dc], [26, 0.06, 0xb8dae6]].forEach(([y, o, c], i) => { const f = fogLayer({ w: 900, d: 900, color: c, opacity: o, speed: 0.004 + i * 0.002, seed: i + 1, tile: 3.5 }); f.position.y = y; mist.add(f); }); g.add(mist);

  // lighthouse beams
  if (beams) lampPos.forEach(([x, y, z, s], i) => { const b = sweepBeam({ length: 420, spread: 11, color: 0xbfffff, speed: 0.22 * s, phase: i * 2.4, strength: beamStrength, tilt: 0.1, wobble: 0.04 }); b.position.set(x, y, z); g.add(b); });
  g.userData.lamps = lampPos;

  g.userData.tick = (t) => { fl.forEach((f) => { const p = f.geometry.attributes.position, b = f.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 0.9 - t * 4 + f.userData.ph) * 0.12 * x); p.setY(i, b[i * 3 + 1] + Math.sin(x * 0.5 - t * 3) * 0.05 * x); } p.needsUpdate = true; f.rotation.y = Math.sin(t * 0.3 + f.userData.ph) * 0.4 + f.userData.ph; }); mist.children.forEach((m) => m.userData.tick?.(t)); g.children.forEach((c) => { if (c.userData.tick && c !== g) c.userData.tick(t); }); };
  return g;
}

/** a ring of jagged mountains with aerial perspective (colour fades to the haze) */
export function lumenMountains({ radius = 900, count = 26, height = 260, seed = 4, color = 0x2c3b52, snow = 0xdbe8f5, gap = null } = {}) {
  const R = rng(seed), g = new THREE.Group(), n = noise2(seed);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * 6.283 + R() * 0.2; if (gap && Math.abs(Math.atan2(Math.sin(a - gap[0]), Math.cos(a - gap[0]))) < gap[1]) continue;
    const h = height * (0.55 + R() * 0.7), w = h * (1.1 + R() * 0.9), geo = new THREE.ConeGeometry(w, h, 9, 6); const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h + 0.5, f = (fbm(n, p.getX(k) * 0.02 + i, p.getZ(k) * 0.02, 3) - 0.5) * (0.5 + 0.8 * (1 - y)); p.setX(k, p.getX(k) * (1 + f)); p.setZ(k, p.getZ(k) * (1 + f)); p.setY(k, p.getY(k) + (y < 0.95 ? f * h * 0.18 : 0)); }
    geo.computeVertexNormals();
    const col = new THREE.Color(color).lerp(new THREE.Color(0x4a5a78), R() * 0.4), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 1, flatShading: true }));
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.3, h * 0.28, 9, 1), new THREE.MeshStandardMaterial({ color: snow, roughness: 0.9, flatShading: true })); snowCap.position.y = h * 0.37;
    const grp = new THREE.Group(); grp.add(m, snowCap); grp.position.set(Math.sin(a) * radius * (0.9 + R() * 0.25), LAKE_Y + h / 2 - 8, Math.cos(a) * radius * (0.9 + R() * 0.25)); grp.rotation.y = R() * 6; g.add(grp);
  }
  return g;
}
