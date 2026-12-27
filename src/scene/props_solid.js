/**
 * SOLID WORLD – pieces that keep the geometry honest (user's rules, 2026-12-27):
 *   splitProp     ANY library prop really cut in two by an impact: both halves are separate, closed models (rooms, floors and
 *                 furniture show in the cut), they topple apart onto a heap of rubble while bricks, planks and tiles fly and settle
 *   hangingSign   a board on two ropes under a beam with its posts in the ground;  heldSign  a placard on a stick (verb `hold`)
 *   groundText    toy letters lying on the ground; the Director turns them so the camera of the scene reads them (userData.readable)
 *   treeCrown     leafy crown that closes the top of a trunk, a shaft or the edge of a set;  rootFlare  roots and soil that close its foot
 * Signs carry userData.sign: the geometry audit (audit.js) reports any of them that touches nothing.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { hiCanvas } from '../core/quality.js';
import { toonMat } from '../rig/Character.js';
import { applySurface } from './textures.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, r = 0.05) => P.rbox(w, h, d, r);

// ─────────────────────────────── REAL CUT ───────────────────────────────
/** convex hull of 2D points, counter-clockwise */
export function hull2(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (q) => { const h = []; for (const v of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], v) <= 1e-9) h.pop(); h.push(v); } h.pop(); return h; };
  return p.length < 3 ? [] : [...half(p), ...half(p.reverse())];
}
const area2 = (h) => Math.abs(h.reduce((s, a, i) => { const b = h[(i + 1) % h.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

/**
 * Cuts a geometry (already in the object's space) by the plane x = 0. Triangles that cross it are divided, with their normals, UVs
 * and colours interpolated on the cut. Returns [left (x<0), right (x>0)] and the outline of the section as [z, y] points.
 */
export function cutGeometry(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, names = ['position', 'normal', 'uv', 'color'].filter((n) => g.attributes[n]);
  const A = names.map((n) => g.attributes[n]), size = A.map((a) => a.itemSize), out = [names.map(() => []), names.map(() => [])], ring = [];
  const vert = (i) => A.map((a) => Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k)));
  const lerpV = (a, b, u) => a.map((v, n) => v.map((x, k) => x + (b[n][k] - x) * u));
  const put = (s, v) => v.forEach((c, n) => out[s][n].push(...c));
  for (let i = 0; i < A[0].count; i += 3) {
    const V = [vert(i), vert(i + 1), vert(i + 2)];
    for (const s of [0, 1]) {
      const inside = (v) => (s ? v[0][0] >= 0 : v[0][0] < 0), poly = [];
      for (let k = 0; k < 3; k++) {
        const a = V[k], b = V[(k + 1) % 3]; if (inside(a)) poly.push(a);
        if (inside(a) !== inside(b)) { const c = lerpV(a, b, a[0][0] / (a[0][0] - b[0][0])); c[0][0] = 0; poly.push(c); if (!s) ring.push([c[0][2], c[0][1]]); }
      }
      for (let k = 1; k + 1 < poly.length; k++) { put(s, poly[0]); put(s, poly[k]); put(s, poly[k + 1]); }
    }
  }
  const build = (o) => { if (!o[0].length) return null; const r = new THREE.BufferGeometry(); names.forEach((n, i) => r.setAttribute(n, new THREE.Float32BufferAttribute(o[i], size[i]))); return r; };
  return { sides: [build(out[0]), build(out[1])], ring };
}

/** flat face closing a section: outline [z, y] in the plane x = 0, looking towards ±x; `hole` leaves the rooms open */
function capFace(outline, mat, side, hole = null) {
  const sh = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y))); if (hole) sh.holes.push(new THREE.Path(hole.map(([z, y]) => new THREE.Vector2(z, y))));
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); p.setXYZ(i, 0, y, z); uv.setXY(i, z / 4, y / 4); }
  const ix = g.index.array; if (side > 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];   // (z,y) → a face that looks to +x or −x
  g.computeVertexNormals(); if (Math.sign(g.attributes.normal.getX(0)) !== side) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); }
  const m = mesh(g, mat); return m;
}

const PAPERS = ['#f0a9b8', '#8fc7e8', '#f5d272', '#a6d6a0', '#c9a9e6'];
const paper = (() => { const c = {}; return (i) => (c[i % 5] ||= (() => { const k = hiCanvas(256), x = k.getContext('2d'); x.fillStyle = PAPERS[i % 5]; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(255,255,255,0.35)'; for (let q = 0; q < 8; q++) x.fillRect(q * 32, 0, 12, 256); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide }); })()); })();

/**
 * Open rooms behind the section of a building: floors, papered walls and furniture, `depth` into the half (dir = ±1).
 * near / far = [z0, z1] of the inside at the cut and at the bottom of the rooms: the outer walls may run at an angle to the cut.
 */
function rooms(near, far, y0, y1, depth, dir, R) {
  const g = new THREE.Group(), n = Math.max(1, Math.round((y1 - y0) / 5)), fh = (y1 - y0) / n, wood = M(0xb9793f, 0.7, { surface: 'wood', repeat: 2 }), W = far[1] - far[0], cz = (far[0] + far[1]) / 2, X = dir * depth;
  const wall = (a, b, y, m) => { // vertical quad between two points of the plan [x, z]
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 4, q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([a[0], y, a[1], b[0], y, b[1], b[0], y + fh, b[1], a[0], y + fh, a[1]], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, fh / 4, 0, fh / 4], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals();
    const o = new THREE.Mesh(q, m); o.receiveShadow = true; g.add(o);
  };
  const slab = (y, h) => { const s = new THREE.Shape([[0, near[0]], [X, far[0]], [X, far[1]], [0, near[1]]].map(([x, z]) => new THREE.Vector2(x, -z))), e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); e.rotateX(-Math.PI / 2); g.add(mesh(e, wood, 0, y, 0)); };
  for (let i = 0; i < n; i++) {
    const y = y0 + i * fh, p = paper(i + Math.floor(R() * 5));
    wall([X, far[0]], [X, far[1]], y, p); for (const k of [0, 1]) wall([0, near[k]], [X, far[k]], y, p);
    slab(y, 0.35); if (i === n - 1) slab(y1 - 0.3, 0.3);
    const s = Math.min(1.1, fh / 5, W / 6), f = new THREE.Group(); f.position.set(X * 0.55, y + 0.35, cz + (i % 2 ? -1 : 1) * W * 0.14); f.scale.setScalar(s); g.add(f);
    if (i % 2) { f.add(mesh(box(2, 0.7, 3.2, 0.12), M(0x8a5a32, 0.6, { surface: 'wood' }), 0, 0.45, 0), mesh(box(1.9, 0.45, 2.9, 0.18), M(0xe94b3c, 0.85, { surface: 'fabric' }), 0, 0.95, 0.1), mesh(box(1.5, 0.4, 0.8, 0.18), M(0xffffff, 0.85, { surface: 'fabric' }), 0, 1.3, -1.1)); }
    else { f.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.18, 24), wood, 0, 1.45, 0), mesh(new THREE.CylinderGeometry(0.16, 0.3, 1.4, 12), wood, 0, 0.7, 0), mesh(box(0.8, 1.7, 0.8, 0.1), M(0x2d63c8, 0.7), 0, 0.85, 1.7), mesh(new THREE.SphereGeometry(0.28, 14, 10), M(0xf3c623, 0.5), 0.2, 1.75, 0.2)); }
    g.add(mesh(box(0.1, 1.1 * s, 1.4 * s, 0.04), M(0xf3c623, 0.5), dir * (depth - 0.08), y + fh * 0.62, cz - (i % 2 ? -1 : 1) * W * 0.22));
  }
  return g;
}

const DEBRIS = ['brick', 'plank', 'tile', 'chunk'];
/**
 * Any library prop, cut for real.
 *   opts: { of: 'house' | any prop, opts: its options, at: second of the impact (≤ 0 = already broken), angle: direction of the cut (rad),
 *           offset: distance of the cut from the centre, tilt: lean of each half (rad), gap: opening at the ground, debris: pieces, seed }
 * Before the impact the untouched prop is shown; from that instant two closed halves replace it and fall apart.
 */
export function splitProp({ of = 'house', opts = {}, at = 1, angle = 0.35, offset = 0, tilt = 0.24, gap = 1.6, debris = 70, seed = 3, object = null } = {}) {
  const g = new THREE.Group(), whole = object || P[of](opts), R = rng(seed); g.add(whole); whole.updateWorldMatrix(true, true);
  const axis = new THREE.Group(); axis.rotation.y = angle; axis.position.set(Math.cos(angle) * offset, 0, -Math.sin(angle) * offset); g.add(axis); axis.updateMatrix();
  const toCut = axis.matrix.clone().invert(), halves = [new THREE.Group(), new THREE.Group()], bb = new THREE.Box3();
  const pieces = [];
  whole.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position || !o.visible) return;
    const many = o.isInstancedMesh ? o.count : 1;
    for (let i = 0; i < Math.min(many, 400); i++) {
      const mx = toCut.clone().multiply(o.matrixWorld); if (o.isInstancedMesh) { const q = new THREE.Matrix4(); o.getMatrixAt(i, q); mx.multiply(q); }
      const geo = o.geometry.clone().applyMatrix4(mx); geo.computeBoundingBox(); bb.union(geo.boundingBox);
      const b = geo.boundingBox, vol = (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z);
      if (b.max.x <= 0 || b.min.x >= 0) pieces.push({ o, sides: b.max.x <= 0 ? [geo, null] : [null, geo], ring: [], vol });
      else pieces.push({ o, geo, y0: b.min.y, ...cutGeometry(geo), vol });
    }
  });
  const main = pieces.filter((p) => p.ring.length > 5 && p.y0 < (bb.max.y - bb.min.y) * 0.25).sort((a, b) => b.vol - a.vol)[0], H = bb.max.y, wallMat = main ? (Array.isArray(main.o.material) ? main.o.material[0] : main.o.material) : M(0xd8cdb8);
  const inner = M(0xc9b08a, 0.95, { surface: 'brick', repeat: 1 });
  for (const s of [0, 1]) {
    const dir = s ? 1 : -1, half = halves[s];
    for (const p of pieces) {
      if (p.sides[s]) { const m = mesh(p.sides[s], p.o.material); half.add(m); }
      if (p.ring.length < 3) continue;
      const h = hull2(p.ring), a = h.length > 2 ? area2(h) : 0; if (a < 0.02) continue;
      if (p === main && a > 12) {
        const t = 0.45, deep = Math.min(4.5, (s ? bb.max.x : -bb.min.x) * 0.6), zs = h.map((v) => v[0]), ys = h.map((v) => v[1]);
        const z0 = Math.min(...zs) + t, z1 = Math.max(...zs) - t, y0 = Math.min(...ys) + 0.3, y1 = Math.max(...ys) - t, open = [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
        const back = cutGeometry(p.geo.clone().translate(-dir * deep, 0, 0)).ring.map((v) => v[0]);     // the same body, cut at the bottom of the rooms
        const far = back.length ? [Math.min(...back) + t, Math.max(...back) - t] : [z0, z1];
        half.add(capFace(h, inner, -dir, open), rooms([z0, z1], far, y0, y1, deep, dir, rng(seed + 9)));
        // torn edge: broken courses of brick stick out of the section, all around it, at the same places of both halves
        const E = rng(seed + 21); for (let i = 0; i < h.length; i++) { const A = h[i], B = h[(i + 1) % h.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); for (let k = 0; k < Math.floor(L / 0.5); k++) { const u = (k + E()) * 0.5 / L, who = E() < 0.5 ? 0 : 1, l = 0.2 + E() * 0.75; if (u > 1 || who !== s) continue; const m = mesh(box(l, 0.34, 0.5, 0.04), E() < 0.5 ? inner : wallMat, -dir * l * 0.42, THREE.MathUtils.clamp(A[1] + (B[1] - A[1]) * u, y0, y1 + 0.2), THREE.MathUtils.clamp(A[0] + (B[0] - A[0]) * u, z0 - 0.22, z1 + 0.22)); m.rotation.x = (E() - 0.5) * 0.3; half.add(m); } }
      } else half.add(capFace(h, Array.isArray(p.o.material) ? p.o.material[0] : p.o.material, -dir));
    }
    // each half topples around the outer edge of its base
    const pivot = new THREE.Group(), x = s ? bb.max.x : bb.min.x; pivot.position.set(x, 0, 0); half.position.x = -x; pivot.add(half); axis.add(pivot); half.userData.pivot = pivot; half.userData.x = x;
  }
  // rubble heap in the opening: it holds the inner edge of both halves, so nothing hangs in the air
  const heap = new THREE.Group(), D = bb.max.z - bb.min.z, mats = [inner, wallMat, M(0xb9793f, 0.75, { surface: 'wood' }), M(0x9aa0a8, 0.9, { surface: 'concrete' })]; axis.add(heap);
  const lift = Math.sin(tilt) * Math.max(bb.max.x, -bb.min.x);
  for (let i = 0; i < 90; i++) { const e = R(), s = 0.6 + R() * 1.2, r2 = R(), zz = (R() - 0.5) * D * 0.96, hgt = lift * (1 - Math.abs(r2 - 0.5) * 1.5) * R(); const m = mesh(box(s * 1.3, s * 0.7, s, 0.08), mats[Math.floor(e * 4)], (r2 - 0.5) * (gap + lift * 5), Math.max(s * 0.25, hgt), zz); m.rotation.set((R() - 0.5) * 0.9, R() * 6.28, (R() - 0.5) * 0.9); heap.add(m); }
  // flying pieces: ballistic, one bounce, then they stay where they fell
  const G = 34, bits = Array.from({ length: debris }, (_, i) => {
    const kind = DEBRIS[i % 4], s = 0.6 + R() * 0.8, geo = kind === 'brick' ? box(0.9 * s, 0.42 * s, 0.5 * s) : kind === 'plank' ? box(2.4 * s, 0.16, 0.42 * s, 0.03) : kind === 'tile' ? box(0.9 * s, 0.14, 0.8 * s, 0.04) : box(0.8 * s, 0.7 * s, 0.75 * s, 0.12);
    const m = mesh(geo, kind === 'plank' ? mats[2] : kind === 'tile' ? wallMat : mats[i % 2 ? 0 : 3]), rest = kind === 'chunk' ? 0.33 * s : kind === 'brick' ? 0.21 * s : 0.08;
    const p0 = [(R() - 0.5) * 1.2, H * (0.12 + 0.86 * R()), (R() - 0.5) * D * 0.9], v = [(R() < 0.5 ? -1 : 1) * (4 + R() * 13), 3 + R() * 13, (R() - 0.5) * 22]; axis.add(m);
    const T = (v[1] + Math.sqrt(v[1] ** 2 + 2 * G * (p0[1] - rest))) / G, vb = Math.sqrt(v[1] ** 2 + 2 * G * (p0[1] - rest)) * 0.28, T2 = (2 * vb) / G;
    return { m, p0, v, T, T2, vb, rest, spin: [(R() - 0.5) * 16, (R() - 0.5) * 12, (R() - 0.5) * 16], yaw: R() * 6.28 };
  });
  const soft = (u, k) => { const w = Math.max(0, u); return 1 - Math.exp(-k * w) * (Math.cos(k * 1.35 * w) + 0.35 * Math.sin(k * 1.35 * w)); };
  g.userData.tick = (t) => {
    const u = t - at, broken = u >= 0; whole.visible = !broken; axis.visible = broken; if (!broken) return;
    whole.userData.tick?.(at);
    const k = at <= 0 ? 1 : soft(u, 3.1), fall = at <= 0 ? 1 : Math.min(1, u * 2.2);
    halves.forEach((h, s) => { const dir = s ? 1 : -1, p = h.userData.pivot; p.rotation.z = -dir * tilt * (s ? 1 : 0.8) * k; p.position.x = h.userData.x + dir * gap * 0.5 * k; });
    heap.position.y = -lift * 1.2 * (1 - fall) ** 2; heap.visible = at <= 0 || u > 0.06;
    for (const b of bits) {
      const w = at <= 0 ? 99 : u, a = Math.min(w, b.T), c = Math.min(Math.max(0, w - b.T), b.T2), s = 0.35, ground = w >= b.T;
      b.m.position.set(b.p0[0] + b.v[0] * (a + c * s), ground ? b.rest + b.vb * c - (G / 2) * c * c : b.p0[1] + b.v[1] * a - (G / 2) * a * a, b.p0[2] + b.v[2] * (a + c * s));
      const settle = Math.min(1, Math.max(0, w - b.T) / Math.max(0.05, b.T2)), q = 1 - settle * settle * (3 - 2 * settle), turn = a + c * 0.5; b.m.rotation.set(b.spin[0] * turn % 6.283 * q, b.yaw + b.spin[1] * turn, b.spin[2] * turn % 6.283 * q);
    }
  };
  g.userData.tick(at <= 0 ? 0 : -1); g.userData.halves = halves; g.userData.radius = Math.max(bb.max.x, bb.max.z);
  return g;
}

// ─────────────────────────────── SIGNS WITH SUPPORT ───────────────────────────────
const boardTex = (text, w, h, color, ink) => { const k = 512 / w, H = Math.round(h * k), c = hiCanvas(512, H), x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 512, H); x.strokeStyle = '#8a5a2a'; x.lineWidth = 12; x.strokeRect(6, 6, 500, H - 12); x.fillStyle = ink; x.font = `900 ${H * 0.55}px "Arial Black", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, H * 0.53, 460); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
function board(text, w, h, color, ink) {
  const g = new THREE.Group(); g.add(mesh(box(w, h, 0.25, 0.08), M(0x8a5a2a, 0.8, { surface: 'wood' })));
  const face = new THREE.MeshStandardMaterial({ map: boardTex(text, w, h, color, ink), roughness: 0.7 });
  for (const s of [1, -1]) { const f = mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), face, 0, 0, s * 0.14); f.rotation.y = s > 0 ? 0 : Math.PI; g.add(f); }   // readable from both sides, never mirrored
  return g;
}
/** a board hanging from two ropes under a beam; the posts go 0.6 into the ground. It sways as one piece. */
export function hangingSign({ text = 'HELLO', w = 7, h = 2.2, color = '#f1d9a0', ink = '#3a2410', height = 8, drop = 1.8 } = {}) {
  const g = new THREE.Group(), wood = M(0x7a4c28, 0.85, { surface: 'wood', repeat: 2 }), X = w / 2 + 1.1;
  for (const s of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, height + 0.6, 14), wood, s * X, height / 2 - 0.3, 0), mesh(new THREE.SphereGeometry(0.8, 14, 8), M(0x7a5634, 0.95, { surface: 'soil' }), s * X, -0.45, 0)); }
  g.add(mesh(box(2 * X + 1.4, 0.55, 0.55, 0.1), wood, 0, height, 0));
  const sway = new THREE.Group(); sway.position.y = height - 0.27; g.add(sway); const rope = M(0xd9c9a3, 0.9, { surface: 'fabric' });
  for (const s of [-1, 1]) { sway.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, drop, 8), rope, s * w * 0.36, -drop / 2, 0)); const k = mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 18), rope, s * w * 0.36, 0.27, 0); k.rotation.y = Math.PI / 2; sway.add(k); }
  const b = board(text, w, h, color, ink); b.position.y = -drop - h / 2 + 0.05; sway.add(b);
  g.userData.sign = 'ropes'; g.userData.tick = (t) => { sway.rotation.x = Math.sin(t * 1.5) * 0.045; };
  return g;
}
/** placard on a stick; the origin is the grip, so `hold` puts it in a fist */
export function heldSign({ text = 'NO!', w = 3.6, h = 1.9, color = '#fbf6e6', ink = '#b3231c', stick = 3.4 } = {}) {
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, stick + 0.8, 10), M(0xa9743c, 0.8, { surface: 'wood' }), 0, stick / 2 - 0.4, -0.16)); const b = board(text, w, h, color, ink); b.position.y = stick + h / 2 - 0.3; g.add(b); g.userData.sign = 'held'; return g;
}

// ─────────────────────────────── LETTERS ON THE GROUND ───────────────────────────────
// strokes on a 4 × 6 grid (x right, y up)
const L = { A: '00,26,40;12,32', B: '00,06,36,45,44,33,03;33,42,41,30,00', C: '45,36,16,05,01,10,30,41', D: '00,06,26,44,42,20,00', E: '46,06,00,40;03,33', F: '46,06,00;03,33', G: '45,36,16,05,01,10,30,41,43,23', H: '00,06;40,46;03,43', I: '20,26;10,30;16,36', J: '46,41,30,10,01', K: '00,06;46,03,40', L: '06,00,40', M: '00,06,23,46,40', N: '00,06,40,46', O: '10,01,05,16,36,45,41,30,10', P: '00,06,36,45,44,33,03', Q: '10,01,05,16,36,45,41,30,10;22,40', R: '00,06,36,45,44,33,03;23,40', S: '45,36,16,05,04,13,33,42,41,30,10,01', T: '06,46;26,20', U: '06,01,10,30,41,46', V: '06,20,46', W: '06,10,23,30,46', X: '00,46;06,40', Y: '06,23,46;23,20', Z: '06,46,00,40',
  0: '10,01,05,16,36,45,41,30,10', 1: '15,26,20;10,30', 2: '05,16,36,45,44,00,40', 3: '05,16,36,45,44,33,42,41,30,10,01;13,33', 4: '30,36,02,42', 5: '46,06,03,33,42,41,30,10,01', 6: '45,36,16,05,01,10,30,41,42,33,03', 7: '06,46,10', 8: '13,04,05,16,36,45,44,33,42,41,30,10,01,02,13,33', 9: '01,10,30,41,45,36,16,05,04,13,43', '!': '26,22;20,20', '?': '05,16,36,45,44,23,22;20,20', '-': '13,33', '+': '13,33;22,24', '.': '20,20' };
const ACCENT = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ñ: 'N', Ç: 'C' };
/** 3D toy letters lying on the ground, baseline towards +Z (towards the reader). size = height of a letter along the ground. */
export function groundText({ text = 'SOS', size = 6, thick = 0.7, color = 0xe94b3c, colors = null, surface: kind = 'plastic', stroke = 0.17 } = {}) {
  const g = new THREE.Group(), k = size / 6, s = size * stroke, adv = 4 * k + s * 1.9, T = [...text.toUpperCase()], W = T.length * adv - s * 0.9; let n = 0;
  T.forEach((ch, i) => {
    const strokes = L[ACCENT[ch] || ch]; if (!strokes) return; const m = M(colors ? colors[n++ % colors.length] : color, 0.55, { surface: kind }), x0 = -W / 2 + s / 2 + i * adv, l = new THREE.Group(); l.name = 'letter ' + ch; g.add(l);
    const at = (p) => [x0 + p[0] * k, size / 2 - p[1] * k], seen = new Set();
    const dot = ([x, z]) => { const id = x.toFixed(2) + z.toFixed(2); if (seen.has(id)) return; seen.add(id); l.add(mesh(new THREE.CylinderGeometry(s / 2, s / 2, thick, 24), m, x, thick / 2, z)); };
    const line = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); dot(a); dot(b); if (d < 0.01) return; const q = mesh(new THREE.BoxGeometry(d, thick - 0.004, s), m, (a[0] + b[0]) / 2, thick / 2 - 0.002, (a[1] + b[1]) / 2); q.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); l.add(q); };
    for (const st of strokes.split(';')) { const pts = st.split(',').map((p) => at([+p[0], +p[1]])); for (let j = 1; j < pts.length; j++) line(pts[j - 1], pts[j]); }
    if (ACCENT[ch] && ch !== 'Ç') line(at([ch === 'Ñ' ? 1 : 2, 7]), at([3, ch === 'Ñ' ? 7 : 7.6]));
  });
  g.userData.readable = true; g.userData.width = W;
  return g;
}
/** Yaw that makes a text on the ground at `pos` read upright from a camera at `cam` (its baseline is the side nearest to the camera). */
export const readableYaw = (pos, cam) => Math.atan2(cam.x - pos.x, cam.z - pos.z);

// ─────────────────────────────── ORGANIC ENDS ───────────────────────────────
const LEAVES = [0x2f8f2a, 0x46a834, 0x63bf3f, 0x86d24c];
/** leafy crown closing a trunk / shaft / edge of radius r. hole = radius left open for the light (0 = closed dome); inward: also covers the wall from inside */
export function treeCrown({ r = 12, height = 0, hole = 0, seed = 4, leaf = LEAVES, inward = true } = {}) {
  const g = new THREE.Group(), R = rng(seed), H = height || r * 0.45, b = r * 0.24, geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.09 * Math.sin(v.x * 9 + v.y * 4) + 0.08 * Math.sin(v.z * 11 - v.y * 7); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } geo.computeVertexNormals();
  const spots = [], ring = (rad, y, n, s) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R() * 0.5; spots.push([Math.cos(a) * rad * (0.95 + R() * 0.1), y + (R() - 0.5) * s * 0.6, Math.sin(a) * rad * (0.95 + R() * 0.1), s * (0.8 + R() * 0.45)]); } };
  ring(r * 1.04, 0, 22, b); ring(r * 1.12, H * 0.28, 22, b * 1.15); if (inward) ring(r * 0.93, -b * 0.5, 22, b * 0.85);
  const m0 = hole / r; for (let q = 0.86; q > Math.max(0.04, m0); q -= 0.17) ring(r * q, H * Math.sqrt(1 - q * q * 0.8), Math.max(3, Math.round(24 * q)), b * 1.25);
  if (!hole) spots.push([0, H, 0, b * 1.4]);
  leaf.forEach((c, j) => { const mine = spots.filter((_, i) => i % leaf.length === j), im = new THREE.InstancedMesh(geo, applySurface(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), 'foliage', 2), mine.length), d = new THREE.Object3D(); mine.forEach((s, i) => { d.position.set(s[0], s[1], s[2]); d.scale.set(s[3], s[3] * 0.85, s[3]); d.rotation.set(R(), R() * 6, R()); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.castShadow = im.receiveShadow = true; g.add(im); });
  g.userData.groundCover = true; g.userData.cap = 'top';
  return g;
}
/** buttress roots and a skirt of soil that carry a trunk of radius r into the ground (y = 0). inside: for the wall seen from within */
export function rootFlare({ r = 12, spread = 0, height = 0, n = 13, seed = 6, color = 0x7a4a26, soil = 0x6a4a2c, inside = false } = {}) {
  const g = new THREE.Group(), R = rng(seed), S = spread || r * 0.55, H = height || r * 0.7, bark = applySurface(new THREE.MeshStandardMaterial({ color, roughness: 0.92 }), 'bark', 2), dir = inside ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const a = ((i + (R() - 0.5) * 0.5) / n) * 6.283, L2 = S * (0.7 + R() * 0.6), h = H * (0.6 + R() * 0.55), w = (r * 6.283) / n * 0.3 * (0.8 + R() * 0.5), bend = (R() - 0.5) * 0.35, at = (d, y, b) => new THREE.Vector3(Math.cos(a + b) * (r + dir * d), y, Math.sin(a + b) * (r + dir * d));
    const c = new THREE.CatmullRomCurve3([at(-w * 0.4, h, 0), at(w * 0.3, h * 0.45, bend * 0.1), at(L2 * 0.4, h * 0.13 + w * 0.2, bend * 0.4), at(L2, -w * 0.5, bend)]), geo = new THREE.TubeGeometry(c, 18, w, 10, false), p = geo.attributes.position;
    for (let k = 0; k <= 18; k++) { const o = c.getPoint(k / 18), f = 1 - 0.62 * (k / 18); for (let q = 0; q <= 10; q++) { const j = k * 11 + q; p.setXYZ(j, o.x + (p.getX(j) - o.x) * f, o.y + (p.getY(j) - o.y) * f, o.z + (p.getZ(j) - o.z) * f); } } geo.computeVertexNormals(); g.add(mesh(geo, bark));
  }
  const skirt = new THREE.TorusGeometry(r + dir * S * 0.12, S * 0.3, 10, 64); skirt.rotateX(Math.PI / 2); skirt.scale(1, 0.5, 1); g.add(mesh(skirt, M(soil, 0.95, { surface: 'soil', repeat: 6 })));
  g.userData.groundCover = true; g.userData.cap = 'bottom';
  return g;
}

/**
 * The ground of a set as a floating piece of land with a natural end: wobbly outline, turf that rolls over the edge, layered rock that
 * narrows into roots below, and a belt of trees and bushes between the set and the void. rx, rz = half sizes; keep = [hx, hz] of the
 * area the set uses (nothing is planted there). Its top is 0.06 under y = 0, so the set's own floors lie on it.
 */
export function worldIsland({ rx = 80, rz = 80, x = 0, z = 0, keep = [45, 45], depth = 0, color = 0x55ad3a, surface: kind = 'grass', trees = 22, bushes = 46, seed = 8 } = {}) {
  const g = new THREE.Group(), R = rng(seed), N = 160, D = depth || Math.min(rx, rz) * 0.75, ph = [R() * 6, R() * 6, R() * 6];
  const out = (a) => { const c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 2.7) + Math.pow(Math.abs(s), 2.7), -1 / 2.7), w = 1 + 0.035 * Math.sin(a * 5 + ph[0]) + 0.025 * Math.sin(a * 9 + ph[1]) + 0.012 * Math.sin(a * 17 + ph[2]); return [c * k * w * rx, s * k * w * rz]; };
  const loft = (rows, tile) => { // rows: [scale, y, bump]
    const P2 = [], uv = [], ix = [];
    rows.forEach(([k, y, b], j) => { for (let i = 0; i <= N; i++) { const a = (i / N) * 6.2832, [ox, oz] = out(a), q = 1 + (b || 0) * (Math.sin(a * 23 + j * 2.1) * 0.5 + Math.sin(a * 41 - j * 1.3) * 0.3 + Math.sin(a * 11 + j) * 0.4); P2.push(ox * k * q, y + (b || 0) * 6 * Math.sin(a * 13 + j * 3), oz * k * q); uv.push(tile ? ox * k * q / tile : i / N * 40, tile ? oz * k * q / tile : y / 9); } });
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q;
  };
  const turf = applySurface(new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }), kind, 1), rock = applySurface(new THREE.MeshStandardMaterial({ color: 0xc9a77c, roughness: 0.95, side: THREE.DoubleSide }), 'cliff', 1, 0.45);
  g.add(mesh(loft([[0, -0.06], [0.5, -0.06], [0.94, -0.06], [0.985, -0.3], [1.0, -1.2], [0.995, -2.6, 0.01], [0.982, -4.2, 0.02]], 9), turf));
  g.add(mesh(loft([[0.985, -1.5], [0.97, -D * 0.1, 0.02], [0.93, -D * 0.2, 0.03], [0.9, -D * 0.24, 0.02], [0.78, -D * 0.42, 0.04], [0.74, -D * 0.47, 0.02], [0.5, -D * 0.72, 0.05], [0.24, -D * 0.92, 0.06], [0, -D]]), rock));
  const bark = applySurface(new THREE.MeshStandardMaterial({ color: 0x6b4326, roughness: 0.9 }), 'bark', 2);
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, [ox, oz] = out(a), l = 3 + R() * D * 0.12, y = -1.5 - R() * 2, v = (k, dy) => new THREE.Vector3(ox * k, y + dy, oz * k); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0.97, 0.5), v(1.0, -l * 0.3), v(0.975, -l * 0.7), v(0.94, -l)]), 14, 0.25 + R() * 0.3, 7), bark)); }
  const plant = (n, make, k0, k1) => { for (let i = 0, t = 0; i < n && t < n * 12; t++) { const a = ((i + R()) / n) * 6.283, k = k0 + R() * (k1 - k0), [ox, oz] = out(a), px = ox * k, pz = oz * k; if (Math.abs(px) < keep[0] && Math.abs(pz) < keep[1]) { i += 0.2; continue; } const o = make(i); o.position.set(px, -0.06, pz); o.rotation.y = R() * 6; o.userData.occluder = false; g.add(o); i++; } };
  plant(trees, (i) => P.tree({ height: 9 + R() * 7, crown: 3.6 + R() * 1.8, seed: 700 + Math.floor(i) }), 0.72, 0.9); plant(bushes, (i) => P.bush({ size: 1.6 + R() * 2.2, seed: 800 + Math.floor(i) }), 0.88, 0.965);
  g.position.set(x, 0, z); g.userData.groundCover = true; g.userData.cap = 'edge';
  return g;
}
