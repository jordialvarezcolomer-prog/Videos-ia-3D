/**
 * THE GREAT HALL (v2) – 80 × 184 × 52 with real masonry walls, pointed moonlit windows with tracery, ribbed vault under an enchanted sky,
 * four house tables dressed with runners, candelabra, roast platters, pies and goblets, house banners over each table and on the walls,
 * suits of armour, torches, the raised staff table with golden chairs, and ~220 students drawn as small detailed people:
 * robe + striped house scarf, face with eyes/brows/mouth (3 expressions), 5 hair styles, pointed hats on some, hands on the table.
 * They stand up at `standAt` and cheer between `cheerAt` and `cheerEnd`; the +x windows blow out at `burstAt`.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { masonryMat } from './castle_hog.js';
import { floatingCandles } from './props_hog.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const glowTex = (hex) => cv(64, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g = (c.g * 255) | 0, b = (c.b * 255) | 0, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, `rgba(${r},${g},${b},0.85)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
const flame = (size, hex = 0xff9a30) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); return s; };

function crest(kind, w, h) {
  return cv(256, Math.round(256 * h / w), (x, W, H) => {
    const P = { g: ['#9b1c1c', '#e0b432'], s: ['#1f6a3a', '#cfd6dc'], r: ['#1f3f8a', '#b8793a'], h: ['#e8c832', '#1a1a1a'] }[kind];
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, P[0]); gr.addColorStop(1, '#000'); x.fillStyle = P[0]; x.fillRect(0, 0, W, H); x.globalAlpha = 0.25; x.fillStyle = gr; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    x.fillStyle = P[1]; x.fillRect(0, 0, W, 14); x.fillRect(0, H - 34, W, 14); for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(8 + i * ((W - 16) / 8) - 9, H - 20); x.lineTo(8 + i * ((W - 16) / 8) + 9, H - 20); x.lineTo(8 + i * ((W - 16) / 8), H - 2); x.fill(); }
    const cx = W / 2, cy = H * 0.4; x.strokeStyle = P[1]; x.lineWidth = 8; x.beginPath(); x.moveTo(cx - 70, cy - 74); x.lineTo(cx + 70, cy - 74); x.lineTo(cx + 70, cy + 18); x.quadraticCurveTo(cx + 62, cy + 92, cx, cy + 112); x.quadraticCurveTo(cx - 62, cy + 92, cx - 70, cy + 18); x.closePath(); x.stroke(); x.fillStyle = P[1];
    if (kind === 'g') { for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; x.beginPath(); x.ellipse(cx + Math.cos(a) * 34, cy - 4 + Math.sin(a) * 34, 14, 22, a + 1.57, 0, 6.283); x.fill(); } x.fillStyle = P[0]; x.beginPath(); x.ellipse(cx, cy - 2, 26, 30, 0, 0, 6.283); x.fill(); x.fillStyle = P[1]; x.beginPath(); x.moveTo(cx - 14, cy - 8); x.lineTo(cx - 4, cy + 6); x.lineTo(cx - 20, cy + 6); x.fill(); x.beginPath(); x.moveTo(cx + 14, cy - 8); x.lineTo(cx + 4, cy + 6); x.lineTo(cx + 20, cy + 6); x.fill(); x.fillRect(cx - 5, cy + 6, 10, 14); }
    if (kind === 's') { x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + 36, cy - 52); x.bezierCurveTo(cx - 60, cy - 36, cx + 60, cy + 10, cx - 36, cy + 48); x.stroke(); x.beginPath(); x.arc(cx + 38, cy - 52, 14, 0, 6.283); x.fill(); }
    if (kind === 'r') { x.beginPath(); x.moveTo(cx, cy - 40); x.lineTo(cx + 80, cy - 14); x.lineTo(cx + 46, cy + 8); x.lineTo(cx + 66, cy + 40); x.lineTo(cx, cy + 20); x.lineTo(cx - 66, cy + 40); x.lineTo(cx - 46, cy + 8); x.lineTo(cx - 80, cy - 14); x.closePath(); x.fill(); x.fillStyle = P[0]; x.beginPath(); x.arc(cx, cy - 12, 12, 0, 6.283); x.fill(); }
    if (kind === 'h') { x.beginPath(); x.ellipse(cx, cy + 4, 46, 38, 0, 0, 6.283); x.fill(); x.fillStyle = '#e8e0d0'; x.fillRect(cx - 8, cy - 34, 16, 64); x.fillStyle = P[1]; x.beginPath(); x.arc(cx - 30, cy - 28, 8, 0, 6.283); x.arc(cx + 30, cy - 28, 8, 0, 6.283); x.fill(); }
  });
}

/** detailed instanced students. spots: [x, y, z, ry, house(0..3), seed] */
function students({ spots, standAt, cheerAt, cheerEnd, seed }) {
  const g = new THREE.Group(), R = rng(seed), n = spots.length;
  const HOUSE = [[0xa81c1c, 0xe0b432], [0x1f3f8a, 0xb8793a], [0xe0c030, 0x1a1a1a], [0x1f6a3a, 0xcfd6dc]];
  const skins = [0xf6d2b0, 0xf0c8a0, 0xd9a273, 0xa8693c, 0x7a4a2a], hairs = [0x14100c, 0x6a4a22, 0xc9a24a, 0xa23c1e, 0x2a1a10, 0xe8e0d0];
  const robe = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.85, 1.15, 2.3, 10), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.85 }), n);
  const scarfA = new THREE.InstancedMesh(new THREE.TorusGeometry(0.72, 0.2, 6, 12), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n), scarfB = new THREE.InstancedMesh(new THREE.TorusGeometry(0.74, 0.1, 6, 12), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.68, 14, 12), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
  const arms = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.24, 1.7, 7), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.85 }), n * 2), hands = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n * 2);
  const hairG = [new THREE.SphereGeometry(0.72, 10, 8, 0, 6.283, 0, 1.75), new THREE.SphereGeometry(0.76, 10, 8, 0, 6.283, 0, 2.4), new THREE.SphereGeometry(0.8, 10, 8)];
  const hairM = hairG.map((geo) => new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n));
  const hats = new THREE.InstancedMesh(new THREE.ConeGeometry(0.62, 1.7, 10), new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.9 }), n), brims = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.98, 0.98, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.9 }), n);
  const faceTex = [0, 1, 2].map((v) => cv(128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(64 + s * 24, 58, 11, v === 2 ? 5 : 14, 0, 0, 6.28); x.fill(); } x.fillStyle = '#1c1410'; for (const s of [-1, 1]) { x.beginPath(); x.arc(64 + s * 24, 60, 6.5, 0, 6.28); x.fill(); } x.strokeStyle = '#2a1a10'; x.lineWidth = 6; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 12, 36 - (v === 1 ? 6 : 0)); x.lineTo(64 + s * 38, 38 + (v === 0 ? 0 : -4)); x.stroke(); } x.strokeStyle = '#7a2a24'; x.lineWidth = 7; x.beginPath(); if (v === 1) { x.fillStyle = '#5a1a14'; x.ellipse(64, 96, 14, 10, 0, 0, 6.28); x.fill(); } else x.arc(64, 82, 22, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); if (v === 0) { x.fillStyle = 'rgba(230,110,110,0.45)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(64 + s * 38, 86, 10, 6, 0, 0, 6.28); x.fill(); } } }));
  const faces = faceTex.map((t) => new THREE.InstancedMesh(new THREE.PlaneGeometry(1.28, 1.28), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), n));
  const col = new THREE.Color(), cnt = { f: [0, 0, 0], h: [0, 0, 0], hat: 0 }, P = [];
  spots.forEach(([x, y, z, ry, hs], i) => { const [a, b] = HOUSE[hs], sk = skins[Math.floor(R() * skins.length)], hr = hairs[Math.floor(R() * hairs.length)]; const fv = Math.floor(R() * 3), hv = Math.floor(R() * 3), hat = R() < 0.1; scarfA.setColorAt(i, col.set(a)); scarfB.setColorAt(i, col.set(b)); head.setColorAt(i, col.set(sk)); hands.setColorAt(i * 2, col.set(sk)); hands.setColorAt(i * 2 + 1, col.set(sk)); P.push({ fv, hv, hat, hr, sk, sc: 0.92 + R() * 0.2, ph: R() * 6.28, fi: cnt.f[fv]++, hi: cnt.h[hv]++, hti: hat ? cnt.hat++ : -1 }); });
  P.forEach((p, i) => { hairM[p.hv].setColorAt(p.hi, col.set(p.hr)); });
  hairM.forEach((m, k) => { m.count = cnt.h[k]; }); faces.forEach((m, k) => { m.count = cnt.f[k]; }); hats.count = brims.count = cnt.hat;
  const all = [robe, scarfA, scarfB, head, arms, hands, ...hairM, hats, brims, ...faces]; all.forEach((m) => { m.frustumCulled = false; m.castShadow = true; g.add(m); }); faces.forEach((m) => { m.castShadow = false; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qq = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  g.userData.tick = (t) => {
    const stand = smooth(clamp01((t - standAt) / 1.1)), cheer = t >= cheerAt && t < cheerEnd;
    spots.forEach(([x, y, z, ry], i) => {
      const pp = P[i], k = stand, hop = (cheer ? Math.abs(Math.sin(t * 6 + pp.ph)) * 0.6 : Math.sin(t * 1.4 + pp.ph) * 0.04), yy = y + k * 1.5 + hop, sc = pp.sc;
      q.setFromAxisAngle(up, ry); s3.set(sc, sc, sc);
      robe.setMatrixAt(i, m4.compose(p.set(x, yy + 0.2 * sc, z), q, s3));
      const lookY = Math.sin(t * 0.6 + pp.ph) * 0.35 * (1 - k * 0.7); qq.setFromAxisAngle(up, ry + lookY);
      const hy = yy + 1.95 * sc; scarfA.setMatrixAt(i, m4.compose(p.set(x, hy - 0.15, z), new THREE.Quaternion().setFromEuler(e.set(Math.PI / 2, 0, 0)).premultiply(q), s3)); scarfB.setMatrixAt(i, m4.compose(p.set(x, hy - 0.42, z), new THREE.Quaternion().setFromEuler(e.set(Math.PI / 2, 0, 0)).premultiply(q), s3));
      head.setMatrixAt(i, m4.compose(p.set(x, hy + 0.6 * sc, z), qq, s3));
      hairM[pp.hv].setMatrixAt(pp.hi, m4.compose(p.set(x, hy + 0.7 * sc + 0.02, z), qq, s3));
      const fwd = new THREE.Vector3(0, 0, 0.64 * sc).applyQuaternion(qq); faces[pp.fv].setMatrixAt(pp.fi, m4.compose(p.set(x + fwd.x, hy + 0.58 * sc, z + fwd.z), qq, s3));
      if (pp.hat) { hats.setMatrixAt(pp.hti, m4.compose(p.set(x, hy + 1.65 * sc, z), qq, s3)); brims.setMatrixAt(pp.hti, m4.compose(p.set(x, hy + 0.98 * sc, z), qq, s3)); }
      for (const sx of [-1, 1]) { const up2 = cheer ? 1 : 0; e.set(cheer ? -2.6 + Math.sin(t * 9 + pp.ph + sx) * 0.4 : -1.0, 0, sx * (cheer ? 0.3 : 0.1)); const ar = new THREE.Quaternion().setFromEuler(e).premultiply(q); const off = new THREE.Vector3(sx * 1.0, 0.9 * sc, 0).applyQuaternion(q); const ap = new THREE.Vector3(0, -0.8 * sc, 0).applyQuaternion(ar); arms.setMatrixAt(i * 2 + (sx > 0 ? 1 : 0), m4.compose(p.set(x + off.x - ap.x * 0, yy + off.y + 0.0 + ap.y * 0.5 * (cheer ? -1 : 1) * 0 + (cheer ? 0.6 : -0.1), z + off.z), ar, s3)); const hp = new THREE.Vector3(0, -1.7 * sc, 0).applyQuaternion(ar); hands.setMatrixAt(i * 2 + (sx > 0 ? 1 : 0), m4.compose(p.set(x + off.x + hp.x, yy + off.y + hp.y + (cheer ? 0.6 : -0.1), z + off.z + hp.z), q, s3)); }
    });
    [robe, scarfA, scarfB, head, arms, hands, ...hairM, hats, brims, ...faces].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
  g.userData.tick(0); return g;
}

export function greatHall({ seed = 3, standAt = Infinity, cheerAt = Infinity, cheerEnd = Infinity, burstAt = Infinity, candles = 220 } = {}) {
  const g = new THREE.Group(), R = rng(seed), halfW = 40, L = 92, H = 52, wall = masonryMat('plain'), stone = M(0x7e7a74, 0.9, { surface: 'stone', repeat: 6 }), dark = M(0x4a4742, 0.9, { surface: 'stone', repeat: 3 }), wood = M(0x5a3a1e, 0.65, { surface: 'wood', repeat: 4 }), gold = M(0xd8a82a, 0.3, { metalness: 0.9, surface: 'none' });
  const flagTex = cv(512, 512, (x, W) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#8a8478' : '#58544c'; x.fillRect(i * 64, j * 64, 64, 64); const r = rng(i * 7 + j); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 3; x.strokeRect(i * 64 + 1, j * 64 + 1, 62, 62); for (let k = 0; k < 22; k++) { x.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.06})`; x.fillRect(i * 64 + r() * 60, j * 64 + r() * 60, 3 + r() * 16, 2); } } }); flagTex.wrapS = flagTex.wrapT = THREE.RepeatWrapping; flagTex.repeat.set(10, 22);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, L * 2), new THREE.MeshStandardMaterial({ map: flagTex, bumpMap: flagTex, bumpScale: 0.6, roughness: 0.55, metalness: 0.08 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  for (const sx of [-1, 1]) { const wl = mesh(new THREE.BoxGeometry(3, H, L * 2), wall, sx * (halfW + 1.5), H / 2, 0); g.add(wl); for (let i = 0; i < 13; i++) g.add(mesh(rbox(3.4, H, 3.0, 0.3), stone, sx * (halfW - 0.2), H / 2, -L + 4 + i * 15.3)); g.add(mesh(rbox(3.6, 1.6, L * 2, 0.2), dark, sx * (halfW - 0.2), 15, 0)); g.add(mesh(rbox(3.6, 1.6, L * 2, 0.2), dark, sx * (halfW - 0.2), H - 7, 0)); }
  g.add(mesh(new THREE.BoxGeometry(halfW * 2 + 6, H, 3), wall, 0, H / 2, -L - 1.5)); g.add(mesh(new THREE.BoxGeometry(halfW * 2 + 6, H, 3), wall, 0, H / 2, L + 1.5));
  // pointed windows with tracery
  const panes = [], moon = new THREE.MeshBasicMaterial({ color: 0x8fb0ff, toneMapped: false, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const ptShape = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(-w / 2, h / 2 - w * 0.6); s.quadraticCurveTo(-w / 2, h / 2, 0, h / 2 + w * 0.3); s.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - w * 0.6); s.lineTo(w / 2, -h / 2); s.closePath(); return s; };
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) {
    const z = -L + 14 + i * 24, win = new THREE.Group(); win.position.set(sx * (halfW - 0.4), 25, z); win.rotation.y = -sx * Math.PI / 2; g.add(win);
    const pane = new THREE.Group(); win.add(pane); const glass = new THREE.Mesh(new THREE.ShapeGeometry(ptShape(9, 26)), moon); glass.position.z = 0.15; pane.add(glass);
    const bars = new THREE.Group(); pane.add(bars); for (let k = -1; k <= 1; k++) bars.add(mesh(rbox(0.3, 25, 0.3, 0.05), dark, k * 3, -0.5, 0.3)); for (let k = 0; k < 5; k++) bars.add(mesh(rbox(9, 0.3, 0.3, 0.05), dark, 0, -9 + k * 5.2, 0.3)); const rose = mesh(new THREE.TorusGeometry(1.7, 0.2, 6, 20), dark, 0, 10.5, 0.3); bars.add(rose);
    const frame = mesh(new THREE.ExtrudeGeometry((() => { const s = ptShape(11.4, 28.6); s.holes.push(new THREE.Path(ptShape(9, 26).getPoints(20).reverse())); return s; })(), { depth: 0.9, bevelEnabled: false }), stone, 0, -1.2, -0.3); win.add(frame);
    win.add(mesh(rbox(12.4, 0.8, 1.4, 0.1), stone, 0, -14.8, 0.1)); panes.push({ pane, sx, i });
  }
  // house banners along the side walls between the windows
  [0, 1, 2, 3].forEach((k, n) => { for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { if ((i + n) % 4 !== k) continue; const z = -L + 26 + i * 48, b = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 18), new THREE.MeshStandardMaterial({ map: crest(['g', 'r', 'h', 's'][k], 5.4, 18), roughness: 0.85, side: THREE.DoubleSide })); b.position.set(sx * (halfW - 1.6), 30, z); b.rotation.y = -sx * Math.PI / 2; g.add(b); } });
  // the enchanted ceiling and its ribs
  const skyT = cv(1024, 1024, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#060a1c'); gr.addColorStop(1, '#16203c'); x.fillStyle = gr; x.fillRect(0, 0, W, H); const r = rng(4); for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; x.beginPath(); x.arc(r() * W, r() * H, 0.6 + r() * 1.6, 0, 6.28); x.fill(); } for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(30,40,70,${0.1 + r() * 0.2})`; x.beginPath(); x.ellipse(r() * W, r() * H, 60 + r() * 140, 20 + r() * 40, r(), 0, 6.28); x.fill(); } });
  const sky = mesh(new THREE.PlaneGeometry(halfW * 2, L * 2), new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false, color: 0xbfc8e8 }), 0, H + 4, 0); sky.rotation.x = Math.PI / 2; g.add(sky);
  for (let i = 0; i < 16; i++) { const z = -L + 8 + i * 11.8, arc = new THREE.Group(); arc.position.z = z; g.add(arc); for (let k = 0; k < 14; k++) { const a0 = (k / 14) * Math.PI, a1 = ((k + 1) / 14) * Math.PI, x0 = Math.cos(a0) * halfW * 0.96, y0 = H - 6 + Math.sin(a0) * 9, x1 = Math.cos(a1) * halfW * 0.96, y1 = H - 6 + Math.sin(a1) * 9, len = Math.hypot(x1 - x0, y1 - y0); const b = mesh(rbox(len + 0.4, 1.7, 2.4, 0.2), wood, (x0 + x1) / 2, (y0 + y1) / 2, 0); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); arc.add(b); } }
  // tables, benches, runners in house colours, candelabra, platters, pies, goblets
  const tabX = [-27, -9, 9, 27], HC = [[0xa81c1c, 0xe0b432], [0x1f3f8a, 0xb8793a], [0xe0c030, 0x1a1a1a], [0x1f6a3a, 0xcfd6dc]];
  const nPl = tabX.length * 2 * 29, plates = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 0.8, 0.12, 14), gold, nPl), cups = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.2, 0.9, 8), gold, nPl), food = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.7 }), nPl), m4 = new THREE.Matrix4(), col = new THREE.Color(); let pi = 0;
  const spots = [];
  tabX.forEach((tx, ti) => {
    g.add(mesh(rbox(6.4, 0.5, 118, 0.12), M(0x6a4326, 0.6, { surface: 'wood', repeat: 6 }), tx, 4.1, -2)); for (const dz of [-52, -26, 0, 26, 52]) for (const sx of [-1, 1]) g.add(mesh(rbox(0.8, 4.1, 0.8, 0.1), wood, tx + sx * 2.6, 2.05, dz));
    g.add(mesh(rbox(5.0, 0.12, 117.6, 0.05), M(HC[ti][0], 0.85, { surface: 'fabric' }), tx, 4.4, -2)); g.add(mesh(rbox(5.4, 0.1, 117.8, 0.05), M(HC[ti][1], 0.85, { surface: 'fabric' }), tx, 4.38, -2));
    for (let k = 0; k < 8; k++) { const z = -52 + k * 15, cd = new THREE.Group(); cd.position.set(tx, 4.5, z); g.add(cd); cd.add(mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.4, 10), gold, 0, 0.2, 0)); cd.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 6), gold, 0, 1.6, 0)); for (const sx of [-1, 0, 1]) { cd.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.9, 7), M(0xf4ecd2, 0.7, { surface: 'none' }), sx * 0.9, 3.2 - Math.abs(sx) * 0.5, 0)); const f = flame(2.0, 0xffb040); f.position.set(sx * 0.9, 3.85 - Math.abs(sx) * 0.5, 0); cd.add(f); } cd.add(mesh(rbox(1.8, 0.14, 0.14, 0.04), gold, 0, 2.7, 0)); }
    for (const sx of [-1, 1]) { g.add(mesh(rbox(1.8, 0.4, 118, 0.1), wood, tx + sx * 4.6, 2.5, -2)); for (const dz of [-50, -20, 10, 40]) g.add(mesh(rbox(0.5, 2.5, 1.2, 0.1), wood, tx + sx * 4.6, 1.25, dz));
      for (let k = 0; k < 28; k++) { const z = -56 + k * 4.2, ry = sx > 0 ? -Math.PI / 2 : Math.PI / 2; spots.push([tx + sx * 4.6, 3.4, z, ry, ti, 0]); if (pi < nPl) { m4.makeTranslation(tx + sx * 1.8, 4.62, z); plates.setMatrixAt(pi, m4); m4.makeTranslation(tx + sx * 0.6, 5.05, z + 1.1); cups.setMatrixAt(pi, m4); m4.makeTranslation(tx + sx * 1.8, 5.0, z); m4.scale(new THREE.Vector3(1, 0.6 + (k % 3) * 0.2, 1)); food.setMatrixAt(pi, m4); food.setColorAt(pi, col.set([0xb8742a, 0xe2801c, 0x7aa84a, 0xc86a3a, 0xd8a050][k % 5])); pi++; } } }
  });
  plates.count = cups.count = food.count = pi; g.add(plates, cups, food);
  const people = students({ spots, standAt, cheerAt, cheerEnd, seed: seed + 1 }); g.add(people);
  // the staff table on its dais, nine golden chairs, the owl lectern, armour along the walls
  g.add(mesh(rbox(70, 3.0, 22, 0.3), M(0x5a5650, 0.7, { surface: 'stone', repeat: 4 }), 0, 1.5, -L + 12)); g.add(mesh(rbox(60, 0.6, 5.6, 0.12), M(0x6a4326, 0.6, { surface: 'wood', repeat: 5 }), 0, 7.4, -L + 14)); g.add(mesh(rbox(60.4, 0.2, 5.8, 0.05), M(0xd8d0bc, 0.8, { surface: 'fabric' }), 0, 7.75, -L + 14));
  for (let i = 0; i < 9; i++) { const x = -24 + i * 6, big = i === 4; g.add(mesh(rbox(3.2, 0.6, 3.0, 0.1), gold, x, 4.4, -L + 10.2)); g.add(mesh(rbox(3.2, big ? 9.5 : 7.6, 0.7, 0.2), gold, x, big ? 8.7 : 7.8, -L + 8.6)); if (big) { g.add(mesh(new THREE.ConeGeometry(0.5, 1.4, 6), gold, x - 1.4, 14, -L + 8.6)); g.add(mesh(new THREE.ConeGeometry(0.5, 1.4, 6), gold, x + 1.4, 14, -L + 8.6)); } }
  const owl = new THREE.Group(); owl.position.set(-30, 3.0, -L + 36); g.add(owl); owl.add(mesh(rbox(3, 6.5, 3, 0.2), wood, 0, 3.2, 0)); owl.add(mesh(new THREE.SphereGeometry(1.6, 14, 10), gold, 0, 8, 0)); owl.add(mesh(new THREE.SphereGeometry(1.1, 12, 10), gold, 0, 9.9, 0.4)); for (const sx of [-1, 1]) owl.add(mesh(new THREE.BoxGeometry(0.2, 3.2, 2.2), gold, sx * 1.9, 8, -0.2));
  ['g', 'r', 'h', 's'].forEach((k, i) => { const x = -27 + i * 18, b = mesh(new THREE.PlaneGeometry(11, 32), new THREE.MeshStandardMaterial({ map: crest(k, 11, 32), roughness: 0.85, side: THREE.DoubleSide }), x, 33, -L + 0.4); b.castShadow = false; g.add(b); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 12.5, 8).rotateZ(Math.PI / 2), gold, x, 49.4, -L + 0.5)); });
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -L + 24 + i * 30; const a = new THREE.Group(); a.position.set(sx * (halfW - 2.6), 0, z); a.rotation.y = -sx * Math.PI / 2; g.add(a); const mt = M(0x9aa2ac, 0.35, { metalness: 0.9, surface: 'metal' }); a.add(mesh(rbox(3.6, 1.6, 3.6, 0.2), stone, 0, 0.8, 0)); a.add(mesh(rbox(2.2, 3.6, 1.4, 0.3), mt, 0, 4.2, 0)); a.add(mesh(new THREE.SphereGeometry(0.95, 14, 10), mt, 0, 6.6, 0)); for (const s of [-1, 1]) { a.add(mesh(rbox(0.7, 3.2, 0.7, 0.15), mt, s * 1.6, 4.2, 0)); a.add(mesh(rbox(0.8, 2.6, 0.8, 0.15), mt, s * 0.6, 2.2, 0)); } }
  // torches with real light, floating candles
  const lights = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -L + 14 + i * 24 + 12, x = sx * (halfW - 1.2); g.add(mesh(rbox(0.6, 3.2, 0.6, 0.1), M(0x2a2a2e, 0.5, { metalness: 0.7, surface: 'metal' }), x, 13, z)); const f = flame(4.4, 0xff9a30); f.position.set(x - sx * 0.1, 15.4, z); g.add(f); }
  [[-26, 22, -50], [26, 22, -50], [-26, 22, 30], [26, 22, 30], [0, 26, -70], [0, 28, 0]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xff9a50, 240, 110, 1.6); l.position.set(x, y, z); g.add(l); lights.push(l); });
  const cand = floatingCandles({ count: candles, area: [-36, 30, -80, 36, 44, 84], seed: seed + 2 }); g.add(cand);
  g.userData.windows = panes.map((p) => [p.sx * (halfW - 0.5), 25, -L + 14 + p.i * 24]);
  g.userData.tick = (t) => { people.userData.tick(t); cand.userData.tick(t); const burst = t >= burstAt; panes.forEach(({ pane, sx, i }) => { pane.visible = !(burst && sx > 0 && (i === 2 || i === 3 || i === 4)); }); lights.forEach((l, i) => { l.intensity = 240 * (1 + Math.sin(t * 7 + i * 1.7) * 0.06); }); };
  g.userData.tick(0);
  g.traverse((o) => { if (o.isMesh && !o.material.transparent) o.receiveShadow = true; });
  return g;
}
