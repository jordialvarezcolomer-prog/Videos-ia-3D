/**
 * SKY ROCK + CLOUDS – the body of the floating island and the volumetric clouds around it (Sky League hook v5).
 *   islandRock   a deep, craggy underside: strata of dark brown earth and sandstone, flat-shaded facets, a grassy lip,
 *                hanging stalactites, roots and boulders, thin waterfalls
 *   cumulus      a real 3D cloud: ~40 shaded puffs (lit by the sun, bluish belly, bright crown, flat base)
 *   cloudSea     a dense layer of cumulus/stratus below and round the island
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../core/spring.js';

// ───────────────────────── cheap 3D value noise ─────────────────────────
const hash3 = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(x - xi), v = sm(y - yi), w = sm(z - zi), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v), L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
}
export const fbm = (x, y, z, o = 4) => { let a = 0.5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s / 0.9375; };

// ───────────────────────── the rock ─────────────────────────
const PAL = { grass: [0x5f9a3c, 0x4f8a34], soil: [0x4a2f1c, 0x5a3a24, 0x3b2515], earth: [0x6e4a2e, 0x7d5636, 0x5a3b25], sand: [0x9a7448, 0x8a6840, 0xa88458], deep: [0x2f1f14, 0x3a2719, 0x27190f] };
const col = (n) => new THREE.Color(n);

export function islandRock({ a = 357, b = 289, depth = 250, seed = 5, cap = false, calmTop = 0 } = {}) {
  const g = new THREE.Group(), R = rng(seed), uvs = [], A = 480, H = 110, pos = [], colr = [], idx = [];
  const radius = (t) => Math.pow(Math.max(0, 1 - Math.pow(t, 1.35)), 0.56);            // bulbous shoulder, then a long taper
  const point = (i, h) => {
    const th = (i / A) * Math.PI * 2, t = h / H, c = Math.cos(th), s = Math.sin(th), w = calmTop ? Math.min(1, t / calmTop) : 1;   // calmTop: the rim is a perfect circle, the crags grow below it
    const strata = Math.sin(t * 47 + fbm(c * 1.5, t * 4, s * 1.5, 2) * 9) * 0.022 + Math.sin(t * 19) * 0.018;      // ledges
    const lobe = 1 + w * (0.13 * Math.sin(th * 3 + 1.2) + 0.08 * Math.sin(th * 5 - 0.4) + 0.05 * Math.sin(th * 9 + t * 6));
    const crag = 1 + w * ((fbm(c * 2.6 + 4, t * 5.5, s * 2.6, 5) - 0.5) * (0.4 + t * 0.55) + (fbm(c * 1.1 + 9, t * 2.2, s * 1.1, 3) - 0.5) * 0.3);
    const saw = ((t * 13 + fbm(c * 1.4, 3, s * 1.4, 2) * 2.2) % 1), shelf = (saw < 0.82 ? saw * 0.06 : (1 - saw) * 0.33) * (1 - t) * 0.9;
    const r = radius(t) * lobe * crag * (1 + w * (strata * (1 - t) - shelf)) ;
    const y = -depth * Math.pow(t, 1.18) * (0.78 + 0.3 * fbm(c * 1.2, 9, s * 1.2, 2)) + (fbm(c * 5, t * 9, s * 5, 3) - 0.5) * 14 * t;
    return [c * a * r, y - 0.45, s * b * r, t, th];
  };
  const rows = [];
  for (let h = 0; h <= H; h++) { const row = []; for (let i = 0; i < A; i++) row.push(point(i, h)); rows.push(row); }
  for (let h = 0; h <= H; h++) for (let i = 0; i < A; i++) {
    const [x, y, z, t, th] = rows[h][i];
    pos.push(x, y, z); uvs.push(i / A * 150, t * 44);
    const n = fbm(x * 0.03, y * 0.03, z * 0.03, 3), band = Math.sin(t * 60 + n * 7) * 0.5 + 0.5;
    let c;
    if (t < 0.018) c = col(PAL.grass[(h + i) % 2]).lerp(col(PAL.soil[0]), t / 0.018 * 0.6);
    else if (t < 0.075) c = col(PAL.soil[(i >> 2) % 3]).lerp(col(PAL.earth[0]), (t - 0.018) / 0.057);
    else c = col(PAL.earth[0]).lerp(col(PAL.sand[0]), band * 0.85 * (1 - t * 0.5)).lerp(col(PAL.deep[0]), Math.min(1, Math.max(0, (t - 0.4) / 0.6)) * 0.65).multiplyScalar(0.8 + 0.4 * n);
    colr.push(c.r, c.g, c.b);
  }
  for (let h = 0; h < H; h++) for (let i = 0; i < A; i++) { const i2 = (i + 1) % A, p = h * A, q = (h + 1) * A; idx.push(p + i, q + i, p + i2, p + i2, q + i, q + i2); }
  let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx);
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  { const c = geo.attributes.color, nn = geo.attributes.normal, mossC = col(0x4f8a34), clay = col(0x8a4a2a), tan = col(0xb08a5a);
    for (let f = 0; f < c.count; f += 3) {
      const k = 0.78 + R() * 0.44, ny = (nn.getY(f) + nn.getY(f + 1) + nn.getY(f + 2)) / 3, tone = R();
      for (let v = 0; v < 3; v++) {
        const cc = new THREE.Color(c.getX(f + v), c.getY(f + v), c.getZ(f + v));
        if (tone < 0.14) cc.lerp(clay, 0.45); else if (tone > 0.9) cc.lerp(tan, 0.4);          // reddish clay and pale sandstone streaks
        if (ny > 0.5) cc.lerp(mossC, Math.min(0.75, (ny - 0.5) * 1.6));                        // moss on every ledge that faces the sky
        c.setXYZ(f + v, cc.r * k, cc.g * k, cc.b * k);
      }
    } }
  const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#a0a0a0'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 2600; k++) { const v = 90 + Math.random() * 130; x.fillStyle = `rgba(${v},${v},${v},0.5)`; const w = 2 + Math.random() * 10; x.fillRect(Math.random() * 256, Math.random() * 256, w, 1 + Math.random() * 3); } x.strokeStyle = 'rgba(30,20,12,0.55)'; x.lineWidth = 1.4; for (let k = 0; k < 26; k++) { x.beginPath(); let px = Math.random() * 256, py = Math.random() * 256; x.moveTo(px, py); for (let q = 0; q < 9; q++) { px += (Math.random() - 0.5) * 34; py += Math.random() * 26 - 6; x.lineTo(px, py); } x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 4.5, vertexColors: true, flatShading: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide }));
  rock.castShadow = true; rock.receiveShadow = true; g.add(rock);
  if (cap) {   // the lawn that tops the island: a fan from the centre to the rim (slightly domed up to the rim so it never meets the stadium floor)
    const cp = [0, -0.8, 0], cu = [0, 0], ci = [];
    for (let i = 0; i < A; i++) { const [x, y, z] = rows[0][i]; cp.push(x, y, z); cu.push(x, z); ci.push(0, 1 + (i + 1) % A, 1 + i); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu.map((v) => v / 128), 2)); cg.setIndex(ci); cg.computeVertexNormals();
    const lawn = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#4f9a3a' : '#5fae45'; x.fillRect(i * 32, 0, 33, 256); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const top = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ map: lawn, roughness: 0.95, side: THREE.DoubleSide })); top.receiveShadow = true; g.add(top);
  }
  // surface point at (angle, layer) for dressing
  const at = (th, t) => { const h = Math.min(H, Math.max(0, Math.round(t * H))), i = Math.round(((th % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * A) % A, p = rows[h][i]; return p; };
  // hanging stalactites, boulders and roots
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
  const spike = (r, L, seedK, dark) => {
    const gg = new THREE.ConeGeometry(r, L, 7, 4, true), p = gg.attributes.position, cc = [];
    for (let k = 0; k < p.count; k++) { const q = 0.75 + R() * 0.5; p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q); p.setY(k, p.getY(k) + (R() - 0.5) * L * 0.06); const tt = (p.getY(k) + L / 2) / L, c = col(PAL.earth[seedK % 3]).lerp(col(PAL.deep[0]), dark * (1 - tt) + 0.2).multiplyScalar(0.85 + R() * 0.3); cc.push(c.r, c.g, c.b); }
    gg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); gg.rotateX(Math.PI); gg.computeVertexNormals(); return gg.toNonIndexed();
  };
  for (let n = 0; n < 70; n++) { const th = R() * 6.283, t = 0.12 + R() * 0.6, [x, y, z] = at(th, t), L = 24 + R() * 70 * (1 - t * 0.5), m = new THREE.Mesh(spike(4 + R() * 9, L, n, 0.5 + t * 0.4), rockMat); m.position.set(x * 0.93, y - L * 0.38, z * 0.93); m.castShadow = true; g.add(m); }
  for (let n = 0; n < 70; n++) { const th = R() * 6.283, t = 0.03 + R() * 0.5, [x, y, z] = at(th, t), r = 7 + R() * 16, ge = new THREE.IcosahedronGeometry(r, 1), p = ge.attributes.position, cc = []; for (let k = 0; k < p.count; k++) { const q = 0.78 + R() * 0.44; p.setXYZ(k, p.getX(k) * q, p.getY(k) * q * 0.8, p.getZ(k) * q); const c = col(PAL.sand[n % 3]).lerp(col(PAL.deep[0]), 0.35).multiplyScalar(0.8 + R() * 0.3); cc.push(c.r, c.g, c.b); } ge.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); ge.computeVertexNormals(); const m = new THREE.Mesh(ge.toNonIndexed(), rockMat); m.position.set(x * 1.0, y, z * 1.0); m.castShadow = true; g.add(m); }
  const rootMat = new THREE.MeshStandardMaterial({ color: 0x3a2514, roughness: 1 });
  for (let n = 0; n < 150; n++) { const th = R() * 6.283, [x, y, z] = at(th, 0.015 + R() * 0.03), L = 8 + R() * 30, m = new THREE.Mesh(new THREE.ConeGeometry(0.5 + R() * 0.7, L, 5), rootMat); m.rotation.x = Math.PI; m.position.set(x * 0.985, y - L / 2 + 1, z * 0.985); m.rotation.z = (R() - 0.5) * 0.4; g.add(m); }
  // glowing crystals in the dark
  const crys = new THREE.MeshStandardMaterial({ color: 0x8fe9ff, emissive: 0x39c0f0, emissiveIntensity: 1.5, roughness: 0.2, flatShading: true });
  for (let n = 0; n < 30; n++) { const th = R() * 6.283, t = 0.18 + R() * 0.6, [x, y, z] = at(th, t), c = new THREE.Mesh(new THREE.OctahedronGeometry(2.5 + R() * 3.5), crys); c.scale.y = 2.4; c.position.set(x * 1.0, y - 2, z * 1.0); c.rotation.set(R() * 0.6, R() * 6, R() * 0.6); g.add(c); }
  // thin waterfalls over the rim
  const wf = new THREE.MeshStandardMaterial({ color: 0xe9f7ff, emissive: 0xaedfff, emissiveIntensity: 0.55, transparent: true, opacity: 0.74, roughness: 0.3 });
  for (let n = 0; n < 9; n++) { const th = (n / 9) * 6.283 + 0.4, [x, y, z] = at(th, 0.02), len = 130 + R() * 100, f = new THREE.Mesh(new THREE.CylinderGeometry(3 + R() * 2.4, 1.1, len, 10, 1, true), wf); f.position.set(x * 1.0, y - len / 2, z * 1.0); g.add(f); }
  g.userData.surface = at; return g;
}

// ───────────────────────── clouds ─────────────────────────
let CLOUD = null;
const cloudRes = () => CLOUD ||= (() => {
  // a lumpy, smooth-shaded puff (icosphere 3, welded, displaced by noise) with a cottony noise map and a soft sprite halo
  let geo = new THREE.IcosahedronGeometry(1, 3); geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = mergeVertices(geo, 1e-4);
  const p = geo.attributes.position, uv = [];
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), d = 1 + (fbm(x * 2.1 + 7, y * 2.1, z * 2.1, 3) - 0.5) * 0.34 + (noise3(x * 6, y * 6 + 3, z * 6) - 0.5) * 0.07; p.setXYZ(k, x * d, y * d, z * d); uv.push(Math.atan2(z, x) / 6.283 + 0.5, Math.asin(Math.max(-1, Math.min(1, y))) / 3.1416 + 0.5); }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  const tc = document.createElement('canvas'); tc.width = tc.height = 256; const tx = tc.getContext('2d'), id = tx.createImageData(256, 256);
  for (let yy = 0; yy < 256; yy++) for (let xx = 0; xx < 256; xx++) { const n = fbm(xx / 40, yy / 40, 1.7, 4), v = 214 + n * 52; const o = (yy * 256 + xx) * 4; id.data[o] = v; id.data[o + 1] = v + 2; id.data[o + 2] = Math.min(255, v + 8); id.data[o + 3] = 255; }
  tx.putImageData(id, 0, 0); const map = new THREE.CanvasTexture(tc); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hx = hc.getContext('2d'), gr = hx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(240,247,255,0.35)'); gr.addColorStop(1, 'rgba(235,244,255,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 128, 128);
  const halo = new THREE.CanvasTexture(hc); halo.colorSpace = THREE.SRGBColorSpace;
  return { geo, mat: new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 1, metalness: 0, emissive: 0xe6efff, emissiveIntensity: 0.3, fog: true }), halo: new THREE.SpriteMaterial({ map: halo, color: 0xf2f7ff, opacity: 0.14, transparent: true, depthWrite: false, fog: true }) };
})();
const BELLY = new THREE.Color(0xa8bde6), CROWN = new THREE.Color(0xffffff), WARM = new THREE.Color(0xfff1dc);
/** a 3D cumulus: `size` ≈ its half width; flat base at y = 0 */
export function cumulus({ size = 30, seed = 1, flat = 0 } = {}) {
  const { geo, mat, halo } = cloudRes(), R = rng(seed), n = 30 + Math.floor(R() * 12), m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, rr = Math.sqrt(R()) * size * (flat ? 1.4 : 0.8), k = 1 - Math.min(1, rr / (size * (flat ? 1.4 : 0.8))), h = size * (flat ? 0.18 : 0.62) * (k * k) * (0.5 + R() * 0.7), s = size * (flat ? 0.22 : 0.3) * (0.45 + 0.75 * k + R() * 0.25);
    o.position.set(Math.cos(a) * rr, s * 0.55 + h, Math.sin(a) * rr * 0.8); o.scale.set(s, s * (flat ? 0.5 : 0.78), s); o.rotation.set(0, R() * 6, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    c.copy(BELLY).lerp(CROWN, Math.min(1, (o.position.y - s * 0.3) / (size * 0.75) + 0.28)).lerp(WARM, 0.12 * R()); m.setColorAt(i, c);
  }
  m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; const g = new THREE.Group(); g.add(m);
  for (let i = 0; i < 9; i++) { const q = new THREE.Sprite(halo); const a = R() * 6.283, rr = Math.sqrt(R()) * size * 0.75; q.position.set(Math.cos(a) * rr, size * (0.12 + R() * 0.45), Math.sin(a) * rr * 0.8); q.scale.setScalar(size * (0.9 + R() * 0.9)); g.add(q); }   // soft halo: blurs the silhouette like real vapour
  return g;
}
