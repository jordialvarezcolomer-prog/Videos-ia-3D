/**
 * THE FORBIDDEN FOREST – an ancient, misty, moonlit forest you can read: gnarled trees with flared roots, curving branches, leaf canopies
 * and hanging moss; ferns, rocks, fallen logs, glowing mushrooms, wisps; several layers of ground fog and cold light shafts; pairs of
 * glowing eyes in the dark. Lit by a cool moon from behind plus a few soft blue fill lights, so every layer is separated by fog and rim light
 * without ever going black.   hogForest: path along −z from (0, 0, 60); trees line it at x ≈ ±8…40.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { toonMat } from '../rig/Character.js';
import { applySurface } from './textures.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.8, e) => toonMat(c, r, e);
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const glowTex = (hex) => cv(64, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g = (c.g * 255) | 0, b = (c.b * 255) | 0, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, `rgba(${r},${g},${b},0.8)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
const smoothTex = () => cv(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); });

function tube(curve, r0, r1, segs = 20, radial = 9) {
  const g = new THREE.TubeGeometry(curve, segs, 1, radial, false), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const ring = Math.floor(i / (radial + 1)), t = ring / segs; curve.getPointAt(Math.min(1, t), c); v.fromBufferAttribute(p, i).sub(c).multiplyScalar(r0 + (r1 - r0) * t).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

/** one gnarled ancient tree; origin at the foot, faces any way */
export function gnarledTree({ h = 30, seed = 1, bark, leaf, moss } = {}) {
  const R = rng(seed * 17 + 3), g = new THREE.Group();
  const barkM = bark || (() => { const m = new THREE.MeshStandardMaterial({ color: 0x3a3026, roughness: 0.95 }); applySurface(m, 'bark', 2); return m; })();
  const leafM = leaf || new THREE.MeshStandardMaterial({ color: 0x1d3a2a, roughness: 0.9, flatShading: true });
  const mossM = moss || new THREE.MeshStandardMaterial({ color: 0x6f8a58, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  // trunk: a leaning, twisting taper with a swollen base
  const pts = []; let x = 0, z = 0; const lean = [(R() - 0.5) * 3, (R() - 0.5) * 3];
  for (let i = 0; i <= 8; i++) { const y = (i / 8) * h; x += (R() - 0.5) * 1.6 + lean[0] * 0.12; z += (R() - 0.5) * 1.6 + lean[1] * 0.12; pts.push(new THREE.Vector3(x, y, z)); }
  const trunkCurve = new THREE.CatmullRomCurve3(pts);
  const trunk = new THREE.Mesh(tube(trunkCurve, 2.6 + R(), 0.7, 28, 12), barkM); trunk.castShadow = trunk.receiveShadow = true; g.add(trunk);
  // flared roots
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + R(), L = 5 + R() * 5; const rc = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * 1.0, 3.2, Math.sin(a) * 1.0), new THREE.Vector3(Math.cos(a) * L * 0.45, 1.5, Math.sin(a) * L * 0.45), new THREE.Vector3(Math.cos(a) * L, -0.4, Math.sin(a) * L)]); const m = new THREE.Mesh(tube(rc, 1.5, 0.35, 8, 7), barkM); m.castShadow = m.receiveShadow = true; g.add(m); }
  // branches reaching out and up, each ending in a canopy lump, with hanging moss
  const nb = 6 + Math.floor(R() * 4);
  for (let i = 0; i < nb; i++) {
    const u = 0.35 + (i / nb) * 0.62, p0 = trunkCurve.getPointAt(Math.min(1, u)), a = R() * 6.283, L = 7 + R() * 9, up = 3 + R() * 5;
    const p1 = p0.clone().add(new THREE.Vector3(Math.cos(a) * L * 0.5, up * 0.2 + 1, Math.sin(a) * L * 0.5)), p2 = p0.clone().add(new THREE.Vector3(Math.cos(a + 0.4) * L, up, Math.sin(a + 0.4) * L));
    const bc = new THREE.CatmullRomCurve3([p0, p1, p2]), br = new THREE.Mesh(tube(bc, 0.9 - u * 0.4, 0.14, 10, 6), barkM); br.castShadow = true; g.add(br);
    for (let k = 0; k < 3; k++) { const c = bc.getPointAt(0.55 + k * 0.22), s = 2.6 + R() * 2.6; const lump = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), leafM); lump.position.copy(c).add(new THREE.Vector3((R() - 0.5) * 2, R() * 1.5, (R() - 0.5) * 2)); lump.scale.y = 0.7; lump.castShadow = true; g.add(lump); }
    for (let k = 0; k < 4; k++) { const c = bc.getPointAt(0.35 + R() * 0.6), ml = 2.5 + R() * 5; const strand = new THREE.Mesh(new THREE.PlaneGeometry(0.5, ml, 1, 4), mossM); strand.position.copy(c).add(new THREE.Vector3(0, -ml / 2, 0)); strand.rotation.y = R() * 3; g.add(strand); }
  }
  g.userData.height = h;
  return g;
}

export function buildForest() {
  const g = new THREE.Group(), R = rng(21);
  // ground: dark loam with moss patches and leaf litter (colour + bump)
  const gt = cv(1024, 1024, (x, W, H) => { x.fillStyle = '#1c1a14'; x.fillRect(0, 0, W, H); const r = rng(5); for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${30 + r() * 40 | 0},${40 + r() * 50 | 0},${20 + r() * 20 | 0},${0.15 + r() * 0.3})`; x.beginPath(); x.ellipse(r() * W, r() * H, 10 + r() * 60, 6 + r() * 30, r() * 3, 0, 6.28); x.fill(); } for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(${70 + r() * 50 | 0},${50 + r() * 30 | 0},${20},${0.25 + r() * 0.4})`; x.save(); x.translate(r() * W, r() * H); x.rotate(r() * 6.28); x.beginPath(); x.ellipse(0, 0, 5 + r() * 8, 2.5 + r() * 4, 0, 0, 6.28); x.fill(); x.restore(); } });
  gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(26, 26);
  const gm = new THREE.MeshStandardMaterial({ map: gt, bumpMap: gt, bumpScale: 1.5, roughness: 0.95 }); const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), gm); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.1; ground.receiveShadow = true; g.add(ground);
  // the path: pale packed earth winding between the trees
  const path = new THREE.Mesh(new THREE.PlaneGeometry(9, 400, 1, 40), M(0x3a3226, 0.95, { surface: 'soil', repeat: 30 })); { const p = path.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * 0.05) * 3); path.geometry.computeVertexNormals(); } path.rotation.x = -Math.PI / 2; path.position.set(0, 0.0, -140); path.receiveShadow = true; g.add(path);
  // shared materials for the big trees
  const barkM = new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 0.95 }); applySurface(barkM, 'bark', 2);
  const leafM = new THREE.MeshStandardMaterial({ color: 0x1c3a30, roughness: 0.9, flatShading: true });
  // near-ish gnarled trees lining the path, in depth (every one is a different seed), then a thick wall of dark pines instanced behind
  const used = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1, z = 40 - Math.floor(i / 2) * 11 - R() * 5, x = side * (9 + R() * 22);
    const t = gnarledTree({ h: 28 + R() * 20, seed: i + 1, bark: barkM, leaf: leafM }); t.position.set(x, 0, z); t.rotation.y = R() * 6.28; g.add(t); used.push([x, z]);
  }
  for (let i = 0; i < 20; i++) { const x = (R() < 0.5 ? -1 : 1) * (48 + R() * 60), z = 30 - R() * 260; const t = gnarledTree({ h: 34 + R() * 20, seed: 90 + i, bark: barkM, leaf: leafM }); t.position.set(x, 0, z); t.rotation.y = R() * 6.28; g.add(t); }
  const N = 520, tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.9, 8, 7), barkM, N), tiers = [[6, 8, 7.6], [4.9, 7, 12.4], [3.4, 6, 16.6]].map(([r, h]) => new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshStandardMaterial({ color: 0x14301f, roughness: 0.95, flatShading: true }), N));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(); let n = 0;
  for (let i = 0; i < N * 3 && n < N; i++) { const x = (R() - 0.5) * 420, z = 60 - R() * 360; if (Math.abs(x) < 70 && z > -240 && R() < 0.9) continue; const sc = 1.1 + R() * 1.9; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28); tr.setMatrixAt(n, m4.compose(p3.set(x, 4 * sc, z), q, s3.set(sc, sc, sc))); [[8, 7.6], [12.4, 12.4], [16.6, 16.6]].forEach((tt, k) => { tiers[k].setMatrixAt(n, m4.compose(p3.set(x, (tt[0] + 0.2) * sc, z), q, s3.set(sc, sc, sc))); tiers[k].setColorAt(n, col.set(0x14301f).offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.03)); }); n++; }
  [tr, ...tiers].forEach((m) => { m.count = n; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); });
  // undergrowth: ferns (instanced curved fans), rocks, fallen logs, glowing mushrooms
  const fernG = new THREE.PlaneGeometry(1.6, 5, 1, 4); { const p = fernG.attributes.position; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) + 2.5) / 5; p.setZ(i, y * y * 2.2); p.setX(i, p.getX(i) * (1 - y * 0.8)); } fernG.translate(0, 2.5, 0); }
  const FN = 700, ferns = new THREE.InstancedMesh(fernG, new THREE.MeshStandardMaterial({ color: 0x2f5a34, roughness: 0.9, side: THREE.DoubleSide }), FN);
  for (let i = 0; i < FN; i++) { const x = (R() - 0.5) * 120, z = 60 - R() * 260; if (Math.abs(x) < 3.5) { i--; continue; } const clump = 0.5 + R() * 0.5; q.setFromEuler(new THREE.Euler(-0.15, R() * 6.28, 0)); ferns.setMatrixAt(i, m4.compose(p3.set(x, 0, z), q, s3.set(clump, clump, clump))); ferns.setColorAt(i, col.set(0x2f5a34).offsetHSL((R() - 0.5) * 0.06, 0, (R() - 0.5) * 0.08)); }
  ferns.frustumCulled = false; ferns.receiveShadow = true; g.add(ferns);
  const RN = 90, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), M(0x4a4a48, 0.95, { surface: 'stone', repeat: 2 }), RN);
  for (let i = 0; i < RN; i++) { const x = (R() - 0.5) * 110, z = 60 - R() * 250, s = 0.6 + R() * 2.4; q.setFromEuler(new THREE.Euler(R(), R() * 6, R())); rocks.setMatrixAt(i, m4.compose(p3.set(x, s * 0.3, z), q, s3.set(s * 1.4, s * 0.8, s))); }
  rocks.castShadow = rocks.receiveShadow = true; rocks.frustumCulled = false; g.add(rocks);
  for (let i = 0; i < 12; i++) { const L = 8 + R() * 10, log = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, L, 10), barkM); log.rotation.z = Math.PI / 2; log.rotation.y = R() * 3; log.position.set((R() - 0.5) * 60, 1.0, 40 - R() * 200); log.castShadow = log.receiveShadow = true; g.add(log); }
  const MN = 110, capG = new THREE.SphereGeometry(0.6, 10, 6, 0, 6.283, 0, 1.7), caps = new THREE.InstancedMesh(capG, new THREE.MeshBasicMaterial({ color: 0x7fd8ff, toneMapped: false }), MN), stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 6), M(0xcfe8f0, 0.7, { surface: 'none' }), MN), mglow = [];
  for (let i = 0; i < MN; i++) { const cx = (R() - 0.5) * 70, cz = 50 - R() * 220, s = 0.7 + R() * 1.6; q.identity(); caps.setMatrixAt(i, m4.compose(p3.set(cx, 0.9 * s, cz), q, s3.set(s, s, s))); stems.setMatrixAt(i, m4.compose(p3.set(cx, 0.4 * s, cz), q, s3.set(s, s, s))); caps.setColorAt(i, col.set([0x6fd0ff, 0x9a8aff, 0x6affc0][i % 3])); if (i % 6 === 0) mglow.push([cx, 1.2, cz, [0x6fd0ff, 0x9a8aff, 0x6affc0][i % 3]]); }
  caps.frustumCulled = stems.frustumCulled = false; g.add(caps, stems);
  const sprites = new THREE.Group(); g.add(sprites);
  mglow.forEach(([x, y, z, c]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8 })); s.position.set(x, y, z); s.scale.setScalar(6); sprites.add(s); });
  // glowing eyes in the undergrowth
  const eyeCols = [0xffd23a, 0x6aff8a, 0xff4a2a, 0xffd23a]; const eg = new THREE.SphereGeometry(0.34, 8, 6);
  for (let i = 0; i < 34; i++) { const side = i % 2 ? 1 : -1, x = side * (14 + R() * 34), z = 20 - R() * 150, y = 1.0 + R() * 4.0, m = new THREE.MeshBasicMaterial({ color: eyeCols[i % 4], toneMapped: false }), a = R() * 6.28, gap = 0.5 + R() * 0.6; for (const sx of [-1, 1]) { const e = new THREE.Mesh(eg, m); e.position.set(x + Math.cos(a) * sx * gap, y, z - Math.sin(a) * sx * gap); e.scale.set(1, 0.55 + R() * 0.4, 0.5); g.add(e); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(eyeCols[i % 4]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.7 })); gl.position.copy(e.position); gl.scale.setScalar(2.6); g.add(gl); } }
  // fog: ground-hugging layers at three heights (big soft sprites), plus cold light shafts and drifting wisps
  const fogT = smoothTex(), fogs = [];
  for (const [y, n2, sc, op, hex] of [[1.2, 60, 56, 0.15, 0x7a98a8], [6, 40, 70, 0.09, 0x6a88a0], [15, 28, 90, 0.06, 0x5a7894]]) for (let i = 0; i < n2; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogT, transparent: true, opacity: op * (0.6 + R() * 0.6), depthWrite: false, color: hex })); s.position.set((R() - 0.5) * 140, y + R() * 3, 60 - R() * 260); s.scale.set(sc * (0.8 + R() * 0.8), sc * 0.34, 1); g.add(s); fogs.push([s, R() * 6.28, y]); }
  const shaftT = cv(64, 256, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(170,215,255,0.8)'); gr.addColorStop(1, 'rgba(170,215,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); const g2 = x.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, W, H); });
  const shafts = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(7 + R() * 7, 70, 12, 1, true), new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set((R() - 0.5) * 70, 34, 30 - R() * 190); m.rotation.set(0.2, 0, -0.35); g.add(m); shafts.push(m); }
  const wN = 150, wisps = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex(0x9fe8ff), size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true })); wisps.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wN * 3), 3)); wisps.frustumCulled = false; g.add(wisps);
  const wd = Array.from({ length: wN }, () => [(R() - 0.5) * 60, R(), 50 - R() * 200, R() * 6.28, 0.4 + R()]);
  // soft cool fill lights so the foreground trees are readable
  const L1 = new THREE.PointLight(0x7aa8ff, 900, 120, 1.7); L1.position.set(-6, 14, -10); g.add(L1); const L2 = new THREE.PointLight(0x6affc0, 500, 100, 1.7); L2.position.set(12, 6, -50); g.add(L2); const L3 = new THREE.PointLight(0x9a8aff, 500, 100, 1.7); L3.position.set(-10, 6, -90); g.add(L3);
  g.userData.tick = (t) => { fogs.forEach(([s, ph, y], i) => { s.position.y = y + Math.sin(t * 0.25 + ph) * 0.8; s.position.x += Math.sin(t * 0.1 + ph) * 0.004; }); shafts.forEach((m, i) => { m.material.opacity = 0.10 + Math.sin(t * 0.7 + i) * 0.03; }); const a = wisps.geometry.attributes.position.array; wd.forEach(([x, u, z, ph, sp], i) => { const k = (t * 0.06 * sp + u) % 1; a[i * 3] = x + Math.sin(t * 0.5 * sp + ph) * 3; a[i * 3 + 1] = 0.8 + k * 9; a[i * 3 + 2] = z + Math.cos(t * 0.4 * sp + ph) * 3; }); wisps.geometry.attributes.position.needsUpdate = true; sprites.children.forEach((s, i) => { s.material.opacity = 0.65 + Math.sin(t * 1.7 + i) * 0.2; }); L1.intensity = 900 * (1 + Math.sin(t * 1.3) * 0.08); };
  g.userData.tick(0);
  return g;
}
