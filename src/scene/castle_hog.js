/**
 * HOGWARTS CASTLE v2 – a much richer castle with real masonry, slate and lit lancet windows painted into mip-mapped textures
 * (so nothing shimmers or pixelates at a distance) plus relief (bump) maps, flared spires, buttresses, gables, dormers, chimneys,
 * crenellated wall-walks, a clock tower, the Astronomy tower, the Gryffindor tower with its banner, a gatehouse and the covered
 * viaduct on stone piers.
 * ---------------------------------------------------------------------------
 *  castle({seed, rock})  faces +Z (front courtyard side); plateau at y = 34; units are studs.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { applySurface } from './textures.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const mkCanvas = (w, h) => { const c = hiCanvas(w, h); return c; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

const BAY = { w: 12, h: 15, n: 4 };            // one bay = 12 × 15 studs; the atlas holds 4 bays side by side (a different lit/unlit pattern)
const cache = {};

/** masonry + windows, returns { map, bump, emit } for a wall kind: 'gothic' (pair of pointed windows), 'lancet' (one very tall), 'tower' (small slits), 'plain' */
function wallTextures(kind) {
  if (cache[kind]) return cache[kind];
  const PX = 40, W = BAY.w * BAY.n * PX, H = BAY.h * PX, R = rng(kind.length * 31 + 7);
  const cm = mkCanvas(W, H), cb = mkCanvas(W, H), ce = mkCanvas(W, H), m = cm.getContext('2d'), b = cb.getContext('2d'), e = ce.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H); b.fillStyle = 'rgb(120,120,120)'; b.fillRect(0, 0, W, H);
  // masonry: courses of ashlar blocks, each with its own tone, chips and mortar
  m.fillStyle = '#7e786d'; m.fillRect(0, 0, W, H);
  let y = 0; while (y < H) {
    const ch = 26 + Math.floor(R() * 14); let x = -R() * 60;
    while (x < W) {
      const cw = 70 + Math.floor(R() * 90), t = 0.86 + R() * 0.26, warm = R() * 10, r = 128 * t + warm, g = 120 * t + warm * 0.6, bl = 108 * t;
      m.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`; m.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
      const gr = m.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.16)'); m.fillStyle = gr; m.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
      b.fillStyle = `rgb(${150 + R() * 30 | 0},${150 + R() * 30 | 0},${150 + R() * 30 | 0})`; b.fillRect(x + 3, y + 3, cw - 6, ch - 6);
      for (let k = 0; k < 3; k++) { m.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.1})`; m.fillRect(x + R() * cw, y + R() * ch, 2 + R() * 7, 1 + R() * 3); }
      x += cw;
    }
    y += ch;
  }
  // weathering streaks and moss, heavier toward the bottom
  for (let i = 0; i < 260; i++) { const x = R() * W, h = 40 + R() * 220, yy = R() * H * 0.8; const g = m.createLinearGradient(0, yy, 0, yy + h); g.addColorStop(0, 'rgba(20,18,14,0.0)'); g.addColorStop(1, `rgba(20,18,14,${0.07 + R() * 0.09})`); m.fillStyle = g; m.fillRect(x, yy, 2 + R() * 5, h); }
  for (let i = 0; i < 140; i++) { const x = R() * W, yy = H * (0.72 + R() * 0.28); m.fillStyle = `rgba(${50 + R() * 30 | 0},${80 + R() * 30 | 0},${40},${0.12 + R() * 0.2})`; m.beginPath(); m.ellipse(x, yy, 6 + R() * 26, 3 + R() * 9, 0, 0, 6.28); m.fill(); }
  // stringcourses (ledges) at the bay edges
  for (let n = 0; n < BAY.n; n++) { const x0 = n * BAY.w * PX; m.fillStyle = '#a39d90'; m.fillRect(x0, H - 26, BAY.w * PX, 26); m.fillRect(x0, 0, BAY.w * PX, 10); b.fillStyle = 'rgb(190,190,190)'; b.fillRect(x0, H - 26, BAY.w * PX, 26); b.fillRect(x0, 0, BAY.w * PX, 10); m.fillStyle = 'rgba(0,0,0,0.35)'; m.fillRect(x0, H - 28, BAY.w * PX, 3); }
  const lit = [true, true, false, true];
  const win = (cx, top, w, h, n, pane) => {   // pointed-arch window with a stone surround, mullion and transom, glowing if lit
    const arch = (x0, y0, ww, hh, f) => { f.beginPath(); f.moveTo(x0, y0 + hh); f.lineTo(x0, y0 + ww * 0.7); f.quadraticCurveTo(x0, y0, x0 + ww / 2, y0 - ww * 0.55); f.quadraticCurveTo(x0 + ww, y0, x0 + ww, y0 + ww * 0.7); f.lineTo(x0 + ww, y0 + hh); f.closePath(); };
    const x0 = cx - w / 2;
    arch(x0 - 9, top - 6, w + 18, h + 14, m); m.fillStyle = '#b4ae9f'; m.fill(); arch(x0 - 9, top - 6, w + 18, h + 14, b); b.fillStyle = 'rgb(205,205,205)'; b.fill();
    arch(x0, top, w, h, m); if (pane) { const gl = m.createLinearGradient(0, top, 0, top + h); gl.addColorStop(0, '#ffe3a0'); gl.addColorStop(0.55, '#ffb24a'); gl.addColorStop(1, '#e8782a'); m.fillStyle = gl; } else { const gl = m.createLinearGradient(0, top, 0, top + h); gl.addColorStop(0, '#2e3d58'); gl.addColorStop(1, '#101828'); m.fillStyle = gl; } m.fill();
    arch(x0, top, w, h, b); b.fillStyle = 'rgb(35,35,35)'; b.fill();
    if (pane) { arch(x0, top, w, h, e); const ge = e.createLinearGradient(0, top, 0, top + h); ge.addColorStop(0, '#ffd88a'); ge.addColorStop(1, '#ff8a30'); e.fillStyle = ge; e.fill(); }
    for (const f of [m, b]) { f.strokeStyle = f === m ? '#4a443c' : 'rgb(190,190,190)'; f.lineWidth = 5; f.beginPath(); f.moveTo(cx, top - w * 0.4); f.lineTo(cx, top + h); f.stroke(); for (let k = 1; k <= 3; k++) { const yy = top + w * 0.65 + k * (h - w * 0.65) / 4; f.beginPath(); f.moveTo(x0, yy); f.lineTo(x0 + w, yy); f.stroke(); } }
    if (!pane) { m.fillStyle = 'rgba(160,190,230,0.12)'; arch(x0, top, w, h * 0.5, m); m.fill(); }
    m.fillStyle = '#9a9488'; m.fillRect(x0 - 12, top + h, w + 24, 12); b.fillStyle = 'rgb(200,200,200)'; b.fillRect(x0 - 12, top + h, w + 24, 12);   // sill
  };
  for (let n = 0; n < BAY.n; n++) {
    const x0 = n * BAY.w * PX, L = lit[n];
    if (kind === 'gothic') { win(x0 + BAY.w * PX * 0.3, 120, 118, 270, n, L); win(x0 + BAY.w * PX * 0.7, 120, 118, 270, n, lit[(n + 1) % 4]); }
    else if (kind === 'lancet') { win(x0 + BAY.w * PX * 0.5, 62, 150, 440, n, L); }
    else if (kind === 'tower') { win(x0 + BAY.w * PX * 0.5, 170, 78, 210, n, L); }
  }
  // soft darkening at the bay seams so the repeat is invisible
  return (cache[kind] = { map: tex(cm), bump: tex(cb, false), emit: tex(ce) });
}
function slateTextures() {
  if (cache.slate) return cache.slate;
  const S = 512, cm = mkCanvas(S, S), cb = mkCanvas(S, S), m = cm.getContext('2d'), b = cb.getContext('2d'), R = rng(77);
  m.fillStyle = '#2d3752'; m.fillRect(0, 0, S, S); b.fillStyle = 'rgb(100,100,100)'; b.fillRect(0, 0, S, S);
  const rows = 16, rh = S / rows;
  for (let r = rows; r >= 0; r--) { const cw = 32, off = (r % 2) * cw / 2; for (let x = -cw; x < S + cw; x += cw) { const t = 0.78 + R() * 0.45, cx = x + off, y = r * rh; m.fillStyle = `rgb(${(46 * t) | 0},${(58 * t) | 0},${(86 * t) | 0})`; m.beginPath(); m.moveTo(cx + 1, y - rh * 0.9); m.lineTo(cx + cw - 1, y - rh * 0.9); m.lineTo(cx + cw - 1, y + rh * 0.25); m.quadraticCurveTo(cx + cw / 2, y + rh * 0.62, cx + 1, y + rh * 0.25); m.closePath(); m.fill(); b.fillStyle = `rgb(${150 + R() * 40 | 0},${150 + R() * 40 | 0},${150 + R() * 40 | 0})`; b.beginPath(); b.moveTo(cx + 2, y - rh * 0.85); b.lineTo(cx + cw - 2, y - rh * 0.85); b.lineTo(cx + cw - 2, y + rh * 0.2); b.quadraticCurveTo(cx + cw / 2, y + rh * 0.55, cx + 2, y + rh * 0.2); b.closePath(); b.fill(); m.strokeStyle = 'rgba(0,0,0,0.45)'; m.lineWidth = 1.5; m.stroke(); const g = m.createLinearGradient(0, y - rh, 0, y + rh * 0.5); g.addColorStop(0, 'rgba(120,150,200,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); m.fillStyle = g; m.fill(); } }
  for (let i = 0; i < 70; i++) { m.fillStyle = `rgba(60,90,50,${0.08 + R() * 0.12})`; m.beginPath(); m.ellipse(R() * S, R() * S, 8 + R() * 30, 4 + R() * 12, 0, 0, 6.28); m.fill(); }
  return (cache.slate = { map: tex(cm), bump: tex(cb, false) });
}

const wallMat = (kind) => { const T = wallTextures(kind), m = new THREE.MeshStandardMaterial({ map: T.map, bumpMap: T.bump, bumpScale: 3.2, emissiveMap: T.emit, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.94, metalness: 0 }); return m; };
const slateMat = (tint = 0xffffff) => { const T = slateTextures(); return new THREE.MeshStandardMaterial({ map: T.map, bumpMap: T.bump, bumpScale: 2.5, roughness: 0.55, metalness: 0.15, color: tint }); };
const MATS = {};
const wm = (k) => (MATS[k] ??= wallMat(k));
export const masonryMat = (k = 'plain') => wm(k);
export const slateMaterial = () => (MATS.slate ??= slateMat());
export const BAYSIZE = BAY;
const SL = () => (MATS.slate ??= slateMat());

/** set UVs of a geometry so 1 UV = one atlas (4 bays × 1 bay) horizontally and one bay vertically, per face size */
function uvBox(geo, w, h, d) {
  const uv = geo.attributes.uv, n = geo.attributes.normal, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (ny > 0.5) { u = p.getX(i) / (BAY.w * BAY.n); v = p.getZ(i) / BAY.h; } else if (nx > 0.5) { u = (p.getZ(i) + d / 2) / (BAY.w * BAY.n); v = (p.getY(i) + h / 2) / BAY.h; } else { u = (p.getX(i) + w / 2) / (BAY.w * BAY.n); v = (p.getY(i) + h / 2) / BAY.h; }
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true; return geo;
}
function uvCyl(geo, r, h) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (2 * Math.PI * r) / (BAY.w * BAY.n) , uv.getY(i) * h / BAY.h); return geo; }
function uvLathe(geo, scaleU, scaleV) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * scaleU, uv.getY(i) * scaleV); return geo; }

export function castle({ seed = 4, rock = true } = {}) {
  const g = new THREE.Group(), R = rng(seed), base = 34;
  const stoneD = M(0x6a665e, 0.9, { surface: 'stone', repeat: 3 }), trim = M(0xa7a193, 0.85, { surface: 'stone', repeat: 4 });
  const addTo = (parent, o) => { parent.add(o); return o; };
  const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
  // ── the crag: layered cliff, dark at the waterline, mossy ledges, a few pines clinging to it
  if (rock) {
    const geo = new THREE.CylinderGeometry(0.8, 1.12, base + 14, 96, 28, true), p = geo.attributes.position, v = new THREE.Vector3(), cols = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), y = v.y / (base + 14) + 0.5;
      const ledge = Math.floor(y * 9), n = Math.sin(a * 5 + y * 9) * 0.06 + Math.sin(a * 11 - y * 6) * 0.04 + Math.sin(a * 23 + y * 17) * 0.025 + Math.sin(a * 41 + ledge) * 0.012 + (ledge % 2 ? 0.03 : -0.02);
      v.x *= 1 + n; v.z *= 1 + n; v.y += Math.sin(a * 7 + y * 3) * 0.8; p.setXYZ(i, v.x, v.y, v.z);
      const moss = Math.max(0, Math.sin(a * 9 + y * 21)) * y * y; c.setHSL(0.085 - moss * 0.02, 0.18 + moss * 0.3, 0.07 + y * 0.12 + (ledge % 2 ? 0.035 : 0)); c.g += moss * 0.05; cols.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }); applySurface(rm, 'stone', 10);
    const r = new THREE.Mesh(geo, rm); r.scale.set(118, 1, 58); r.position.y = (base + 14) / 2 - 14; r.castShadow = r.receiveShadow = true; r.userData.openRim = 'stands under the water of the lake'; g.add(r);
    const top = new THREE.Mesh(new THREE.CircleGeometry(1, 72), M(0x4f6a3a, 0.95, { surface: 'grass', repeat: 24 })); top.rotation.x = -Math.PI / 2; top.scale.set(94, 46, 1); top.position.y = base + 0.05; top.receiveShadow = true; g.add(top);
  }
  const block = (x, z, w, h, d, kind = 'gothic', y0 = base) => { const geo = uvBox(new THREE.BoxGeometry(w, h, d), w, h, d); const b = new THREE.Mesh(geo, [wm(kind), wm(kind), stoneD, stoneD, wm(kind), wm(kind)]); b.position.set(x, y0 + h / 2, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const crenel = (x, z, w, d, y, rows = 1) => { const grp = new THREE.Group(); grp.position.set(x, y, z); g.add(grp); const nx = Math.floor(w / 3.2); for (let i = 0; i < nx; i++) for (const sz of [-1, 1]) grp.add(mesh(rbox(1.9, 1.7, 1.2, 0.1), trim, -w / 2 + 1.6 + i * 3.2, 0.85, sz * (d / 2 - 0.6))); const nz = Math.floor(d / 3.2); for (let i = 0; i < nz; i++) for (const sx of [-1, 1]) grp.add(mesh(rbox(1.2, 1.7, 1.9, 0.1), trim, sx * (w / 2 - 0.6), 0.85, -d / 2 + 1.6 + i * 3.2)); grp.add(mesh(rbox(w + 0.6, 0.7, d + 0.6, 0.1), trim, 0, -0.35, 0)); };
  const gable = (x, z, w, d, y, rise, along = 'x') => {   // steep slate gable roof over a rectangular block, with end walls, ridge cresting and dormers
    const grp = new THREE.Group(); grp.position.set(x, y, z); g.add(grp); const half = (along === 'x' ? d : w) / 2 + 1.0, len = (along === 'x' ? w : d) + 2.0, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
    for (const s of [-1, 1]) { const slab = new THREE.Mesh(uvLathe(new THREE.BoxGeometry(len, 0.9, slope), len / 16, slope / 16), SL()); slab.position.set(0, rise / 2, s * half / 2); slab.rotation.x = -s * ang; slab.castShadow = slab.receiveShadow = true; const hold = new THREE.Group(); hold.add(slab); if (along === 'z') hold.rotation.y = Math.PI / 2; grp.add(hold); }
    const ridge = mesh(rbox(len + 0.4, 0.7, 0.9, 0.15), trim, 0, rise + 0.2, 0); if (along === 'z') ridge.rotation.y = Math.PI / 2; grp.add(ridge);
    for (let i = 0; i < Math.floor(len / 5); i++) { const fin = mesh(new THREE.ConeGeometry(0.28, 1.2, 5), trim, -len / 2 + 2.5 + i * 5, rise + 0.9, 0); if (along === 'z') { fin.position.set(0, rise + 0.9, -len / 2 + 2.5 + i * 5); } grp.add(fin); }
    for (let i = 0; i < Math.floor(len / 14); i++) { const dx = -len / 2 + 8 + i * 14, dz = half * 0.42, dm = new THREE.Group(); dm.position.set(along === 'x' ? dx : dz, rise * 0.4, along === 'x' ? dz : dx); grp.add(dm); dm.add(mesh(rbox(3.4, 3.6, 3.2, 0.1), wm('tower'), 0, 1.6, 0)); const dr = mesh(new THREE.ConeGeometry(2.7, 2.4, 4), SL(), 0, 4.8, 0); dr.rotation.y = Math.PI / 4; dm.add(dr); if (along === 'z') dm.rotation.y = Math.PI / 2; }
    return grp;
  };
  const spire = (x, y, z, r, h, flare = 1.3, tint = 0xffffff) => {   // flared witch's-hat spire with a gilded finial and a flag
    const prof = [[r * flare, 0], [r * flare * 1.02, 0.5], [r * 1.05, h * 0.12], [r * 0.82, h * 0.3], [r * 0.52, h * 0.55], [r * 0.26, h * 0.82], [0.04, h]].map(([a, b]) => new THREE.Vector2(a, b));
    const sp = new THREE.Mesh(uvLathe(new THREE.LatheGeometry(prof, 28), r * 2.2 / 16 * 3, h / 16 * 1.6), SL()); sp.position.set(x, y, z); sp.castShadow = sp.receiveShadow = true; g.add(sp);
    g.add(mesh(new THREE.SphereGeometry(0.5, 10, 8), M(0xe6b422, 0.3, { metalness: 0.9, surface: 'none' }), x, y + h + 0.3, z)); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 6), M(0x2a2a2a, 0.5), x, y + h + 2.5, z));
    return sp;
  };
  const flags = [];
  const flag = (x, y, z, col) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2, 8, 2), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.8 })); f.position.set(x + 2.2, y, z); f.castShadow = true; g.add(f); flags.push(f); };
  const tower = (x, z, r, h, spireH, { kind = 'tower', flagCol, balcony = false, flare = 1.28 } = {}) => {
    const geo = uvCyl(new THREE.CylinderGeometry(r, r * 1.07, h, 36, 1), r, h), t = new THREE.Mesh(geo, wm(kind)); t.position.set(x, base + h / 2, z); t.castShadow = t.receiveShadow = true; g.add(t);
    for (let k = 0; k < 4; k++) { const ring = mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.1, 0.8, 36), trim, x, base + 4 + k * (h - 8) / 3, z); g.add(ring); }
    g.add(mesh(new THREE.CylinderGeometry(r * 1.3, r * 1.02, 2.4, 36), trim, x, base + h + 0.6, z));
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.add(rot(mesh(rbox(1.5, 2.2, 1.2, 0.12), stoneD, x + Math.cos(a) * r * 1.26, base + h + 2.6, z + Math.sin(a) * r * 1.26), 0, -a, 0)); }
    if (balcony) { g.add(rot(mesh(new THREE.TorusGeometry(r * 1.45, 0.4, 8, 36), trim, x, base + h - 8, z), Math.PI / 2, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.7, 36), trim, x, base + h - 8.4, z)); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; g.add(mesh(rbox(0.3, 2.2, 0.3, 0.05), trim, x + Math.cos(a) * r * 1.42, base + h - 7.2, z + Math.sin(a) * r * 1.42)); } }
    spire(x, base + h + 1.5, z, r, spireH, flare); if (flagCol) flag(x, base + h + spireH + 4.4, z, flagCol);
    return t;
  };
  const buttress = (x, z, h, ry) => { const b = new THREE.Group(); b.position.set(x, base, z); b.rotation.y = ry; g.add(b); b.add(mesh(rbox(2.2, h, 3.4, 0.2), stoneD, 0, h / 2, 1.2)); const cap = mesh(new THREE.ConeGeometry(1.7, 3.4, 4), trim, 0, h + 1.7, 1.2); cap.rotation.y = Math.PI / 4; b.add(cap); const slope = mesh(rbox(2.0, h * 0.5, 2.2, 0.15), stoneD, 0, h * 0.78, 2.6); slope.rotation.x = 0.4; b.add(slope); };
  const chimneys = (x, y, z, n, w) => { for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + 0.5) * w / n; g.add(mesh(rbox(1.7, 5.5 + (i % 3) * 1.5, 1.7, 0.12), M(0x8a5a44, 0.9, { surface: 'brick', repeat: 2 }), cx, y + 2.8, z)); g.add(mesh(rbox(2.2, 0.6, 2.2, 0.1), trim, cx, y + 5.7 + (i % 3) * 1.5, z)); } };

  // ── the Great Hall wing (left): long block, lancet windows, buttresses, steep gable
  block(-62, 10, 72, 30, 22, 'lancet'); crenel(-62, 10, 72, 22, base + 30, 1); gable(-62, 10, 72, 22, base + 30.5, 15, 'x');
  for (let i = 0; i < 9; i++) { buttress(-62 - 32 + i * 8, 22.6, 24, 0); }
  chimneys(-62, base + 36, 6, 4, 22);
  // ── the central keep: tall block, gothic windows, big gable, corner turrets
  block(0, 0, 48, 52, 34, 'gothic'); crenel(0, 0, 48, 34, base + 52, 1); gable(0, 0, 48, 34, base + 52.5, 22, 'x'); chimneys(0, base + 60, -6, 5, 30);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tower(sx * 25, sz * 18, 4.6, 58, 24, { flagCol: sx === 1 && sz === 1 ? 0xc9a24a : 0x7a1c1c });
  // ── the right wing + the Gryffindor tower
  block(52, 6, 54, 38, 24, 'gothic'); crenel(52, 6, 54, 24, base + 38, 1); gable(52, 6, 54, 24, base + 38.5, 16, 'x'); chimneys(52, base + 44, 0, 4, 20);
  tower(30, 22, 8.6, 72, 34, { flagCol: 0xa81c1c, balcony: true });
  // ── the Astronomy tower (slender, tall, with a balcony ring) and the clock tower
  tower(-20, -32, 6.6, 98, 40, { balcony: true, flagCol: 0x1c1c22 });
  { const cw = 16, ch = 66, ck = block(48, -26, cw, ch, cw, 'tower'); crenel(48, -26, cw, cw, base + ch, 1); const roof = new THREE.Mesh(uvLathe(new THREE.ConeGeometry(cw * 0.78, 24, 4), 2.4, 1.8), SL()); roof.rotation.y = Math.PI / 4; roof.position.set(48, base + ch + 12.6, -26); roof.castShadow = true; g.add(roof);
    const clockT = new THREE.CanvasTexture(((c) => { const x = c.getContext('2d'); x.fillStyle = '#f2e9cc'; x.beginPath(); x.arc(128, 128, 120, 0, 6.28); x.fill(); x.strokeStyle = '#6a5224'; x.lineWidth = 12; x.stroke(); x.fillStyle = '#2a1c0a'; x.font = '700 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i * Math.PI / 6 - Math.PI / 2; x.fillText(n, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); }); x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 52); x.stroke(); x.lineWidth = 12; x.beginPath(); x.moveTo(128, 128); x.lineTo(176, 148); x.stroke(); return c; })(mkCanvas(256, 256)));
    clockT.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.CircleGeometry(5.4, 40), new THREE.MeshStandardMaterial({ map: clockT, emissive: 0xffe9a8, emissiveMap: clockT, emissiveIntensity: 0.5, roughness: 0.5 })); face.position.set(48, base + 52, -26 + cw / 2 + 0.2); g.add(face);
    g.add(mesh(new THREE.TorusGeometry(5.6, 0.5, 8, 40), trim, 48, base + 52, -26 + cw / 2 + 0.25)); }
  // ── more towers around the ring (varied), the gatehouse, curtain walls with wall-walks
  tower(-96, -4, 7.2, 52, 26, { flagCol: 0x1f6a3a }); tower(-86, 24, 5.4, 40, 20, { flagCol: 0xe0b432 }); tower(88, -8, 7.4, 58, 28, { flagCol: 0x2a4f9b }); tower(80, 30, 5.2, 36, 18); tower(-38, 28, 5.0, 44, 20); tower(10, -30, 6.2, 70, 30); tower(-52, -26, 5.6, 56, 24, { flagCol: 0x7a1c1c }); tower(68, -30, 4.8, 48, 20);
  for (const [x, z, w, d, ry] of [[-30, 46, 76, 4, 0], [52, 46, 52, 4, 0], [-106, 16, 40, 4, Math.PI / 2], [96, 10, 46, 4, Math.PI / 2]]) { const wall = new THREE.Group(); wall.position.set(x, base, z); wall.rotation.y = ry; g.add(wall); const gm = uvBox(new THREE.BoxGeometry(w, 18, d), w, 18, d); const wb = new THREE.Mesh(gm, [wm('plain'), wm('plain'), stoneD, stoneD, wm('plain'), wm('plain')]); wb.position.y = 9; wb.castShadow = wb.receiveShadow = true; wall.add(wb); for (let i = 0; i < Math.floor(w / 3.2); i++) wall.add(mesh(rbox(1.9, 1.8, d * 1.1, 0.1), trim, -w / 2 + 1.6 + i * 3.2, 18.9, 0)); for (let i = 0; i < 9; i++) wall.add(mesh(rbox(1.4, 12, 2.2, 0.2), stoneD, -w / 2 + 5 + i * (w - 10) / 8, 6, d / 2 + 1)); }
  { const gate = new THREE.Group(); gate.position.set(11, base, 46); g.add(gate); const gm = uvBox(new THREE.BoxGeometry(24, 34, 12), 24, 34, 12); const gb = new THREE.Mesh(gm, [wm('plain'), wm('plain'), stoneD, stoneD, wm('plain'), wm('plain')]); gb.position.y = 17; gb.castShadow = true; gate.add(gb);
    const archGeo = new THREE.CylinderGeometry(6.4, 6.4, 12.4, 28, 1, false, 0, Math.PI); archGeo.rotateX(Math.PI / 2); gate.add(mesh(archGeo, M(0x0c0a08, 0.95), 0, 12, 0)); gate.add(mesh(rbox(12.8, 12, 12.4, 0.1), M(0x0c0a08, 0.95), 0, 6, 0)); gate.add(mesh(rbox(14.6, 1.2, 12.8, 0.2), trim, 0, 18.6, 0));
    for (let i = 0; i < 8; i++) gate.add(rot(mesh(new THREE.ConeGeometry(0.26, 4, 5), M(0x20242a, 0.4, { metalness: 0.8, surface: 'none' }), -5.6 + i * 1.6, 14.6, 6.4), Math.PI, 0, 0));
    gate.add(rot(mesh(new THREE.ConeGeometry(15, 15, 4), SL(), 0, 41.5, 0), 0, Math.PI / 4, 0)); for (const sx of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 5, 6), M(0x3a3a3a, 0.4), 11 + sx * 11, base + 21.5, 46)); } }
  // ── the covered viaduct on stone piers (with arches and a slate roof)
  { const br = new THREE.Group(); br.position.set(-8, base - 2, 73); g.add(br); const wd = M(0x4a3a2a, 0.85, { surface: 'wood', repeat: 6 });
    br.add(mesh(rbox(10, 2.2, 76, 0.3), wd, 0, 1.2, 0)); const roofB = new THREE.Mesh(uvLathe(new THREE.CylinderGeometry(7.4, 7.4, 78, 4, 1, false, Math.PI / 4, Math.PI / 2).rotateX(Math.PI / 2), 5, 5), SL()); roofB.position.y = 8.6; roofB.scale.y = 0.62; roofB.castShadow = true; br.add(roofB);
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) br.add(mesh(rbox(0.8, 8, 0.8, 0.1), wd, sx * 4.6, 5.6, -36 + i * 12)); for (const sx of [-1, 1]) br.add(mesh(rbox(0.6, 0.6, 76, 0.1), wd, sx * 4.6, 9.6, 0));
    for (let i = 0; i < 4; i++) { br.add(mesh(rbox(6.4, 44, 6.4, 0.5), stoneD, 0, -22, -28 + i * 19)); br.add(mesh(rbox(9, 2.4, 9, 0.4), trim, 0, -1.5, -28 + i * 19)); const arch = mesh(new THREE.TorusGeometry(7, 1.1, 8, 20, Math.PI), stoneD, 0, -2.8, -18.5 + i * 19 - 0); arch.rotation.y = Math.PI / 2; if (i < 3) br.add(arch); } }
  // ── a boathouse and a dock under the cliff, and warm lamps along the wall-walk (real glow)
  { const bh = new THREE.Group(); bh.position.set(-70, 0, 62); g.add(bh); bh.add(mesh(rbox(18, 6, 12, 0.3), M(0x4a3a2a, 0.85, { surface: 'wood', repeat: 4 }), 0, 3.2, 0)); const bRoof = mesh(new THREE.ConeGeometry(11, 5, 4), SL(), 0, 8.4, 0); bRoof.rotation.y = Math.PI / 4; bRoof.scale.z = 0.7; bh.add(bRoof); bh.add(mesh(rbox(22, 0.5, 5, 0.1), M(0x5a4a3a, 0.85, { surface: 'wood' }), 0, 0.9, 9)); }
  const lamps = []; for (let i = 0; i < 14; i++) { const x = -90 + i * 14, l = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd07a, toneMapped: false })); l.position.set(x, base + 20.5, 48.4); g.add(l); lamps.push(l); }
  g.userData.tick = (t) => { flags.forEach((f, i) => { const p = f.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const u = (p.getX(k) + 2.1) / 4.2; p.setZ(k, Math.sin(u * 6 - t * 4 + i) * 0.45 * u); } p.needsUpdate = true; }); lamps.forEach((l, i) => { l.scale.setScalar(1 + Math.sin(t * 9 + i * 1.7) * 0.1); }); };
  g.userData.tick(0);
  g.userData.size = { w: 210, h: 160 };
  return g;
}
