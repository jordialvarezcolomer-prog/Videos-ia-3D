/**
 * LUMEN COMMON – shared pieces of the "Lumengarde" academy world (an ORIGINAL setting: apprentice keepers of the star-lighthouses).
 *  HOUSES      the four houses of the academy, each with its own name, colours and emblem
 *  crestTexture(house)  canvas emblem on a shield (sunburst, wave, comet, fir)
 *  banner / flag helpers, a seeded canvas painter, small mesh helpers shared by the lumen_* modules.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

export const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
export const rbox = (w, h, d, r = 0.1, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
export const smooth = (x) => x * x * (3 - 2 * x);
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export { rng };

export const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');

/** the four houses of the Lumengarde academy (all invented: name, colours and emblem are ours) */
export const HOUSES = {
  alba:    { id: 'alba',    name: 'ALBA',    motto: 'LUZ AL AMANECER', color: 0xf0a41a, dark: 0x8a5a08, light: 0xfff0c4, emblem: 'sun' },
  marea:   { id: 'marea',   name: 'MAREA',   motto: 'FLUYE Y GUIA',    color: 0x17aeb3, dark: 0x0b5f68, light: 0xd8f6f4, emblem: 'wave' },
  cometa:  { id: 'cometa',  name: 'COMETA',  motto: 'MAS ALLA',        color: 0x7b4fd6, dark: 0x3d2478, light: 0xe6dcff, emblem: 'comet' },
  abeto:   { id: 'abeto',   name: 'ABETO',   motto: 'RAICES FIRMES',   color: 0x3a9d4e, dark: 0x1c5a2a, light: 0xe6f1cf, emblem: 'fir' },
};
export const HOUSE_IDS = Object.keys(HOUSES);

/** draws a house emblem centred at (cx,cy) with radius r */
export function drawEmblem(x, kind, cx, cy, r, col, line = '#1a1308') {
  x.save(); x.translate(cx, cy); x.fillStyle = col; x.strokeStyle = line; x.lineWidth = r * 0.06; x.lineJoin = 'round'; x.lineCap = 'round';
  if (kind === 'sun') {
    x.beginPath(); x.arc(0, 0, r * 0.38, 0, 7); x.fill(); x.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, l = i % 2 ? 0.78 : 0.98; x.beginPath(); x.moveTo(Math.cos(a - 0.14) * r * 0.5, Math.sin(a - 0.14) * r * 0.5); x.lineTo(Math.cos(a) * r * l, Math.sin(a) * r * l); x.lineTo(Math.cos(a + 0.14) * r * 0.5, Math.sin(a + 0.14) * r * 0.5); x.closePath(); x.fill(); x.stroke(); }
  } else if (kind === 'wave') {
    for (let k = 0; k < 3; k++) { const y = (k - 1) * r * 0.5; x.beginPath(); x.moveTo(-r * 0.95, y + r * 0.1); for (let i = 0; i <= 24; i++) { const u = i / 24; x.lineTo(-r * 0.95 + u * r * 1.9, y + Math.sin(u * Math.PI * 3) * r * 0.2); } x.lineWidth = r * 0.2; x.strokeStyle = col; x.stroke(); }
  } else if (kind === 'comet') {
    x.beginPath(); x.arc(r * 0.35, -r * 0.3, r * 0.34, 0, 7); x.fill(); x.stroke();
    for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(r * 0.2, -r * 0.5 + i * r * 0.14); x.quadraticCurveTo(-r * 0.4, -r * 0.1 + i * r * 0.28, -r * 0.95, r * 0.75 - i * r * 0.1); x.quadraticCurveTo(-r * 0.3, r * 0.1 + i * r * 0.2, r * 0.45, -r * 0.18 + i * r * 0.14); x.fill(); }
  } else if (kind === 'fir') {
    for (let k = 0; k < 3; k++) { const y = -r * 0.75 + k * r * 0.5, w = r * (0.5 + k * 0.28); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + r * 0.66); x.lineTo(-w, y + r * 0.66); x.closePath(); x.fill(); x.stroke(); }
    x.fillRect(-r * 0.1, r * 0.55, r * 0.2, r * 0.38);
  } else if (kind === 'star') {
    x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke();
  }
  x.restore();
}

const crestCache = new Map();
/** shield-shaped crest (portrait canvas 256×320) for a house */
export function crestTexture(house) {
  const H = HOUSES[house]; if (!H) return null;
  if (!crestCache.has(house)) crestCache.set(house, cv(256, 320, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.beginPath(); x.moveTo(14, 14); x.lineTo(w - 14, 14); x.lineTo(w - 14, h * 0.55); x.quadraticCurveTo(w - 20, h * 0.86, w / 2, h - 10); x.quadraticCurveTo(20, h * 0.86, 14, h * 0.55); x.closePath();
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hex(H.color)); g.addColorStop(1, hex(H.dark)); x.fillStyle = g; x.fill();
    x.lineWidth = 10; x.strokeStyle = hex(H.light); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#2a1c08'; x.stroke();
    drawEmblem(x, H.emblem, w / 2, h * 0.43, 82, hex(H.light), '#2a1c08');
  }));
  return crestCache.get(house);
}

/** a long banner (house colours, emblem, gold tassels) hanging from y=h down to 0, facing +Z. */
export function banner({ house = 'alba', w = 4, h = 12, sway = 0.03, seed = 1 } = {}) {
  const H = HOUSES[house], g = new THREE.Group();
  const tex = cv(256, 768, (x, W, Hh) => {
    const gr = x.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, hex(H.color)); gr.addColorStop(1, hex(H.dark)); x.fillStyle = gr; x.fillRect(0, 0, W, Hh * 0.93);
    x.beginPath(); x.moveTo(0, Hh * 0.93); x.lineTo(W / 2, Hh); x.lineTo(W, Hh * 0.93); x.fill();
    x.strokeStyle = hex(H.light); x.lineWidth = 10; x.strokeRect(14, 14, W - 28, Hh * 0.9 - 28);
    drawEmblem(x, H.emblem, W / 2, Hh * 0.34, 78, hex(H.light), '#2a1c08');
    x.fillStyle = hex(H.light); x.font = '900 40px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.fillText(H.name, W / 2, Hh * 0.62, W - 40);
    x.font = '700 18px Arial'; x.fillText(H.motto, W / 2, Hh * 0.68, W - 40);
  });
  const geo = new THREE.PlaneGeometry(w, h, 6, 14); geo.translate(0, -h / 2, 0);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide });
  const cloth = new THREE.Mesh(geo, m); cloth.castShadow = true; g.add(cloth);
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, w + 0.8, 8), M(0x6a4a22, 0.5, { metalness: 0.5 }), 0, 0.05, 0.05).rotateZ(Math.PI / 2));
  const base = geo.attributes.position.array.slice(), ph = seed * 1.7;
  g.userData.tick = (t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = base[i * 3 + 1], k = Math.min(1, -y / h); p.setZ(i, Math.sin(t * 1.6 + ph + y * 0.5) * sway * h * k * 0.6 + Math.sin(t * 2.7 + base[i * 3] * 1.2) * 0.04 * k); } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.userData.tick(0);
  return g;
}

/** soft round glow sprite texture shared by flares, lamps and motes */
let _glow;
export const glowTexture = () => _glow || (_glow = cv(128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }));
export function glowSprite(color = 0xffd890, size = 3, opacity = 0.9) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  s.scale.setScalar(size); return s;
}

/** value-noise helper (deterministic) for terrain and fog textures */
export function noise2(seed = 1) {
  const R = rng(seed), P = new Float32Array(256 * 256).map(() => R());
  const at = (x, y) => P[((y & 255) << 8) | (x & 255)];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; };
}
export const fbm = (n, x, y, o = 4) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f); f *= 2; a *= 0.5; } return s; };

// ─────────────── merged-geometry builder (hundreds of pieces → a handful of draw calls) ───────────────
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export class Builder {
  constructor() { this.groups = new Map(); }
  /** add geo with material `mat` (key = mat.uuid). place = {x,y,z,rx,ry,rz,s:[x,y,z]|n, uv:[su,sv]} */
  add(geo, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, uv = null, shadow = true } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (uv) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * uv[0], a.getY(i) * uv[1]); }
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); if (typeof s === 'number') _s.set(s, s, s); else _s.set(...s); _p.set(x, y, z);
    g.applyMatrix4(_m4.compose(_p, _q, _s));
    const k = mat.uuid + (shadow ? '' : 'n'); if (!this.groups.has(k)) this.groups.set(k, { mat, geos: [], shadow }); this.groups.get(k).geos.push(g);
  }
  build(into) { for (const { mat, geos, shadow } of this.groups.values()) { const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.castShadow = shadow; m.receiveShadow = true; into.add(m); geos.forEach((g) => g.dispose()); } this.groups.clear(); return into; }
}

/** slate / shingle texture (grayscale map, tinted by the material colour) */
let _slate;
export function slateMat(color = 0x3b5a6a, rough = 0.7) {
  _slate ||= cv(256, 256, (x, w, h) => { const R = rng(9); x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); const rows = 16, cols = 8; for (let j = 0; j < rows; j++) for (let i = 0; i <= cols; i++) { const ox = (j % 2) * w / cols / 2, v = 120 + R() * 110; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); const X = i * w / cols + ox - w / cols / 2, Y = j * h / rows; x.roundRect(X + 1, Y, w / cols - 2, h / rows * 1.15, [0, 0, 7, 7]); x.fill(); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(X + 1, Y + h / rows - 3, w / cols - 2, 4); } });
  _slate.wrapS = _slate.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ color, map: _slate, roughness: rough, metalness: 0.05 });
}
