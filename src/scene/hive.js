/**
 * HIVE ENVIRONMENT – hiveTree v2: the giant hollow tree where a whole civilisation lives (reference video v2, first 10 s).
 *   · bark trunk R=72 (green moss, ivy, brown grain) + a warm plank "street" wall at the bottom,
 *   · 11 wavy mossy TIERS (concentric, funnel-shaped: wider towards the top) with a plank boardwalk, rope railing,
 *     lumpy moss fringe, hanging vines, ferns/leaves in 8 greens and ~1500 instanced houses/mushrooms in 14 colour schemes,
 *   · a heart-shaped leafy skylight with plank bridges, bamboo cables and the stained-glass lantern (leaded glass, teal scalloped
 *     collar, balcony, golden spire), cyan ribbons, hanging strings with bulbs, fireflies, floating petals,
 *     god rays, a dragonfly and ladybirds.
 *   configure({ night:true }) → glowing mushrooms, stars through the skylight, violet air.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { rng } from '../core/spring.js';

const R_TRUNK = 70, H_TOP = 176, Y0 = 24, PITCH = 10, NT = 14, rN = R_TRUNK - 1.2;
const GREENS = [0x2f9a2a, 0x58c43a, 0x86dc3c, 0x1f7a34, 0x41b86a, 0xa6e04a, 0x14884a, 0x6ab82a].map((c) => new THREE.Color(c));
const S = (color, rough = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const cv = (w, h, f, rep) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); return t; };
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const mk = (geo, mat, x = 0, y = 0, z = 0, role, glow) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.updateMatrix(); if (role) m.userData.role = role; if (glow) m.userData.glow = glow; return m; };
const tierY = (i) => Y0 + i * PITCH;
const tierW = (i) => (i === 0 ? 16 : 10 + i * 0.5);
const wob = (a, i) => 3.0 * Math.sin(3 * a + i * 1.7) + 2.0 * Math.sin(5 * a + i * 0.9 + 2) + 1.1 * Math.sin(9 * a + i * 2.3);
const rIn = (a, i) => rN - tierW(i) - wob(a, i);

/* ───────────── textures ───────────── */
const CAPS = [
  ['stripes', 0xff8a1e, 0xfff0c8], ['stripes', 0xff4fa0, 0xffe6f2], ['stripes', 0x8a5cff, 0xe9dcff], ['stripes', 0x2fa8ff, 0xe6f6ff],
  ['dots', 0xe8262a, 0xffffff], ['stripes', 0x46d26a, 0xf4ffd0], ['dots', 0xffd23a, 0xff8a1e], ['stripes', 0x19c9bc, 0xe8fffb],
  ['dots', 0xff4fa0, 0xffffff], ['dots', 0x8a5cff, 0xffffff], ['dots', 0x2fa8ff, 0xffffff], ['stripes', 0xff6a3a, 0xffe0a8],
  ['dots', 0xb0562a, 0xffe6b8], ['stripes', 0xe83a6a, 0xffd0dc],
];
function capTexture([kind, c1, c2]) {
  return cv(128, 128, (x, W, H) => {
    x.fillStyle = hex(c1); x.fillRect(0, 0, W, H);
    if (kind === 'stripes') { x.fillStyle = hex(c2); for (let i = 0; i < 8; i += 2) x.fillRect(0, i * H / 8, W, H / 8); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 8; i++) x.fillRect(0, i * H / 8, W, 2); }
    else { x.fillStyle = hex(c2); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.beginPath(); x.arc((c + (r % 2) * 0.5) * W / 4 + W / 8, r * H / 4 + H / 8, 9, 0, 7); x.fill(); } }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  });
}
function mossTexture(seed, drips) {
  const r = rng(seed);
  return cv(512, 256, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, drips ? '#46b02e' : '#3f9e2a'); g.addColorStop(0.55, drips ? '#2f8a2a' : '#3a8a2a'); g.addColorStop(1, drips ? '#6a4a22' : '#6a5a22'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const gr = GREENS[Math.floor(r() * 8)]; x.fillStyle = `rgba(${gr.r * 255 | 0},${gr.g * 255 | 0},${gr.b * 255 | 0},${0.25 + r() * 0.4})`; x.beginPath(); x.arc(r() * W, r() * H * (drips ? 0.7 : 1), 4 + r() * 22, 0, 7); x.fill(); }
    if (drips) { for (let i = 0; i < 46; i++) { const px = r() * W, l = 20 + r() * 80; x.fillStyle = hex(GREENS[Math.floor(r() * 4)].getHex()); x.beginPath(); x.moveTo(px - 6, H * 0.3); x.lineTo(px + 6, H * 0.3); x.lineTo(px, H * 0.3 + l); x.fill(); } }
    else { for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${150 + r() * 60 | 0},${60 + r() * 30 | 0},20,0.2)`; x.beginPath(); x.arc(r() * W, r() * H, 8 + r() * 26, 0, 7); x.fill(); } }
  }, [1, 1]);
}
function grassTexture() {
  const r = rng(9);
  return cv(256, 256, (x, W, H) => {
    x.fillStyle = '#46c02a'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const gr = GREENS[Math.floor(r() * 8)]; x.fillStyle = `rgba(${gr.r * 255 | 0},${gr.g * 255 | 0},${gr.b * 255 | 0},0.55)`; x.beginPath(); x.arc(r() * W, r() * H, 6 + r() * 26, 0, 7); x.fill(); }
    for (let i = 0; i < 700; i++) { x.strokeStyle = r() < 0.5 ? '#2f8a26' : '#9be04a'; x.lineWidth = 1.4; const px = r() * W, py = r() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 5, py - 5 - r() * 8); x.stroke(); }
    for (let i = 0; i < 26; i++) { x.fillStyle = ['#ff6ab0', '#fff', '#ffd23a', '#9a7aff'][i % 4]; x.beginPath(); x.arc(r() * W, r() * H, 2.2, 0, 7); x.fill(); }
  }, [1, 1]);
}
function plankTexture(base = '#e8a64e', lines = 'rgba(110,60,20,0.5)', n = 8) {
  const r = rng(17);
  return cv(256, 256, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,220,150' : '90,45,15'},${0.08 + r() * 0.14})`; x.fillRect(0, i * H / n, W, H / n); x.fillStyle = lines; x.fillRect(0, i * H / n, W, 3); }
    for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(100,55,20,0.18)'; x.fillRect(r() * W, r() * H, 20 + r() * 80, 1.5); }
  }, [1, 1]);
}
function barkTexture(night) {
  const r = rng(3);
  return cv(1024, 1024, (x, W, H) => {
    x.fillStyle = '#9a5a1c'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 220; i++) { x.fillStyle = i % 3 ? 'rgba(60,30,10,0.4)' : 'rgba(200,140,70,0.22)'; x.fillRect(r() * W, 0, 3 + r() * 14, H); }
    for (let i = 0; i < 150; i++) { const px = r() * W, py = r() * H, rr = 30 + r() * 90, gr = GREENS[[3, 6, 3, 0, 7][Math.floor(r() * 5)]], g2 = x.createRadialGradient(px, py, 0, px, py, rr); g2.addColorStop(0, `rgba(${gr.r * 255 * 0.85 | 0},${gr.g * 255 * 0.85 | 0},${gr.b * 255 * 0.85 | 0},0.85)`); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 90; i++) { const px = r() * W; x.strokeStyle = hex(GREENS[Math.floor(r() * 8)].getHex()); x.lineWidth = 2 + r() * 3; x.beginPath(); x.moveTo(px, r() * H); x.bezierCurveTo(px + 20, r() * H, px - 20, r() * H, px + (r() - 0.5) * 40, r() * H); x.stroke(); }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(30,110,40,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }, [6, 1]);
}
function glassTexture() {
  const r = rng(11), pts = Array.from({ length: 10 }, () => [r(), r()]);
  return cv(512, 512, (x, W, H) => {
    const img = x.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let d1 = 9, d2 = 9, id = 0;
      for (let k = 0; k < pts.length; k++) for (const o of [-1, 0, 1]) for (const o2 of [-1, 0, 1]) { const dx = pts[k][0] + o - i / W, dy = pts[k][1] + o2 - j / H, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d; }
      const edge = Math.sqrt(d2) - Math.sqrt(d1), p = (j * W + i) * 4, h = (id * 53 % 100) / 100, line = edge < 0.02, cen = Math.max(0, 1 - Math.sqrt(d1) * 4.2) * 0.5;
      img.data[p] = line ? 74 : 255; img.data[p + 1] = line ? 30 : Math.min(235, 85 + h * 125 + cen * 25); img.data[p + 2] = line ? 8 : Math.min(120, 4 + h * 40 + cen * 20); img.data[p + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }, [5, 3]);
}
const wingTexture = (c1, c2) => cv(128, 64, (x, W, H) => { x.clearRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - 2, H / 2 - 3, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(30,60,90,0.8)'; x.lineWidth = 1.2; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(4, H / 2); x.lineTo(W - 6, H * i / 6); x.stroke(); } for (let i = 1; i < 9; i++) { x.beginPath(); x.moveTo(i * W / 9, 3); x.quadraticCurveTo(i * W / 9 + 6, H / 2, i * W / 9, H - 3); x.stroke(); } });

/* leaf shape (unit length along +Y) */
function leafGeo() { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.55, 0.35, 0, 1); s.quadraticCurveTo(-0.55, 0.35, 0, 0); const g = new THREE.ShapeGeometry(s, 4); return g; }

/* ───────────── house archetypes (door facing +Z, ≈ 4 studs tall) ───────────── */
function archetypes(glowWin, capMats) {
  const doorM = S(0xffffff, 0.7), wallM = S(0xffffff, 0.75), stemM = S(0xf6ecd6, 0.7), win = S(0xffe9a0, 0.4, { emissive: 0xffd060, emissiveIntensity: 0.9 });
  glowWin.push(win);
  const T = [];
  const door = (w, h, y, z) => mk(new THREE.BoxGeometry(w, h, 0.12), doorM, 0, y, z, 'door');
  const round = (r, x, y, z) => mk(new THREE.CircleGeometry(r, 12), win, x, y, z, null, 'win');
  // 0 mushroom house
  { const g = new THREE.Group();
    g.add(mk(new THREE.CylinderGeometry(0.85, 0.95, 1.7, 12), wallM, 0, 0.85, 0, 'wall'));
    g.add(mk(new THREE.SphereGeometry(1.75, 16, 9, 0, 6.2832, 0, 1.45), capMats[0], 0, 1.65, 0, 'cap'));
    g.add(door(0.6, 1.0, 0.5, 0.9)); g.add(round(0.2, 0, 1.2, 0.92)); T.push(g); }
  // 1 cottage with a gable roof
  { const g = new THREE.Group();
    g.add(mk(new THREE.BoxGeometry(2.1, 1.7, 1.9), wallM, 0, 0.85, 0, 'wall'));
    const roof = new THREE.CylinderGeometry(1.5, 1.5, 2.5, 3, 1); roof.rotateZ(Math.PI / 2); roof.rotateX(Math.PI); roof.scale(1, 1.0, 1.35); g.add(mk(roof, capMats[0], 0, 2.0, 0, 'cap'));
    g.add(door(0.55, 0.95, 0.48, 0.97)); g.add(round(0.28, -0.65, 1.1, 0.96)); T.push(g); }
  // 2 acorn house
  { const g = new THREE.Group();
    g.add(mk(new THREE.SphereGeometry(1.1, 12, 9).scale(1, 1.15, 1), wallM, 0, 1.2, 0, 'wall'));
    g.add(mk(new THREE.SphereGeometry(1.4, 14, 8, 0, 6.2832, 0, 1.25), capMats[0], 0, 1.75, 0, 'cap'));
    g.add(mk(new THREE.CylinderGeometry(0.06, 0.1, 0.5, 6), S(0x5a3a18), 0, 3.2, 0));
    g.add(door(0.5, 0.85, 0.45, 1.06)); g.add(round(0.2, 0.55, 1.4, 0.98)); T.push(g); }
  // 3 pointed-hat tower
  { const g = new THREE.Group();
    g.add(mk(new THREE.CylinderGeometry(0.8, 0.9, 2.3, 12), wallM, 0, 1.15, 0, 'wall'));
    g.add(mk(new THREE.ConeGeometry(1.15, 1.9, 12), capMats[0], 0, 3.2, 0, 'cap'));
    g.add(mk(new THREE.SphereGeometry(0.2, 8, 6), S(0xffd24a, 0.4, { emissive: 0xffd24a, emissiveIntensity: 0.5 }), 0, 4.25));
    g.add(door(0.5, 0.9, 0.46, 0.86)); g.add(round(0.22, 0, 1.7, 0.86)); T.push(g); }
  // 4 beehive dome (all striped)
  { const g = new THREE.Group();
    g.add(mk(new THREE.SphereGeometry(1.7, 16, 10, 0, 6.2832, 0, 1.75).scale(1, 0.95, 1), capMats[0], 0, 0.4, 0, 'cap'));
    g.add(door(0.6, 1.0, 0.5, 1.58)); g.add(round(0.25, 0.8, 1.3, 1.34)); T.push(g); }
  // 5 glowing mushroom (no house)
  { const g = new THREE.Group();
    g.add(mk(new THREE.CylinderGeometry(0.22, 0.32, 1.5, 8), stemM, 0, 0.75, 0, 'wall'));
    g.add(mk(new THREE.SphereGeometry(1.2, 14, 8, 0, 6.2832, 0, 1.5), capMats[0], 0, 1.4, 0, 'cap')); T.push(g); }
  return T;
}

/** instanced copy of a template: caps are split by material variant, walls/doors take per-instance colours */
function instance(T, entries, parent, capMats) {
  T.updateMatrixWorld(true);
  T.traverse((o) => {
    if (!o.isMesh) return;
    const role = o.userData.role, m = new THREE.Matrix4();
    const make = (mat, list) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(o.geometry, mat, list.length);
      list.forEach((e, i) => { m.multiplyMatrices(e.m, o.matrix); im.setMatrixAt(i, m); if (role === 'wall') im.setColorAt(i, e.wall); else if (role === 'door') im.setColorAt(i, e.door); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; parent.add(im);
    };
    if (role === 'cap') capMats.forEach((cm, ci) => make(cm, entries.filter((e) => e.cap === ci)));
    else make(o.material, entries);
  });
}

/* ───────────── the environment ───────────── */
export const HIVE_ENVIRONMENTS = {
  hiveTree() {
    const g = new THREE.Group(), R = rng(5), live = [], glowWin = [], night = { on: false };
    const Y = new THREE.Vector3(0, 1, 0);
    // trunk wall: bark/moss above the street, vertical warm planks below
    const bt = barkTexture();
    const wallM = new THREE.MeshStandardMaterial({ map: bt, side: THREE.BackSide, roughness: 0.95 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(R_TRUNK, R_TRUNK, H_TOP + 24 - Y0, 96, 1, true), wallM); trunk.position.y = Y0 + (H_TOP + 24 - Y0) / 2 - 2; trunk.receiveShadow = true; trunk.userData.openRim = 'leafy skylight'; g.add(trunk);
    const streetTex = plankTexture('#e0903a', 'rgba(90,40,10,0.7)', 6); streetTex.repeat.set(36, 1);
    const streetWall = new THREE.Mesh(new THREE.CylinderGeometry(R_TRUNK, R_TRUNK, Y0 + 2, 96, 1, true), new THREE.MeshStandardMaterial({ map: streetTex, side: THREE.BackSide, roughness: 0.85 })); streetWall.position.y = (Y0 + 2) / 2 - 1; streetWall.receiveShadow = true; g.add(streetWall);
    const floorTex = plankTexture('#e89a40', 'rgba(90,40,10,0.7)', 8); floorTex.repeat.set(12, 12);
    const sunTex = cv(256, 256, (x, W, H) => { x.clearRect(0, 0, W, H); for (let i = 0; i < 6; i++) { x.save(); x.translate(W / 2, H / 2); x.rotate(-0.5); x.fillStyle = `rgba(90,40,5,${0.22 + (i % 2) * 0.1})`; x.fillRect(-W, -H / 2 + i * 46, W * 2, 20 + (i % 3) * 8); x.restore(); } });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R_TRUNK + 2, 64), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    sunTex.repeat.set(2, 2); const sunO = new THREE.Mesh(new THREE.CircleGeometry(R_TRUNK, 48), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false })); sunO.rotation.x = -Math.PI / 2; sunO.position.y = 0.06; g.add(sunO);
    // heart-shaped leafy skylight
    const hole = new THREE.Path(), holeR = (a) => 40 + 3.5 * Math.sin(2 * a + 1) + 2.2 * Math.sin(5 * a) + 4 * Math.max(0, Math.cos(a - 1.2)) ** 6 * -1;
    for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, rr = holeR(a); i ? hole.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : hole.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const shape = new THREE.Shape(); shape.absarc(0, 0, R_TRUNK + 2, 0, Math.PI * 2, false); shape.holes.push(hole);
    const ceilTex = mossTexture(21, false); ceilTex.repeat.set(3, 3);
    const ceil = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), new THREE.MeshStandardMaterial({ map: ceilTex, side: THREE.DoubleSide, roughness: 0.95 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H_TOP + 2; g.add(ceil);
    const sky = new THREE.Mesh(new THREE.CircleGeometry(95, 48), new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false, fog: false })); sky.rotation.x = Math.PI / 2; sky.position.y = H_TOP + 34; g.add(sky);
    const starTex = cv(512, 512, (x, W, H) => { const r = rng(2); x.fillStyle = '#071a44'; x.fillRect(0, 0, W, H); for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(255,255,${200 + r() * 55 | 0},${0.35 + r() * 0.65})`; x.beginPath(); x.arc(r() * W, r() * H, r() * 1.9 + 0.4, 0, 7); x.fill(); } });
    // leaves around the skylight rim
    const LG = leafGeo(), leafM = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.6 });
    const rimLeaves = new THREE.InstancedMesh(LG, leafM, 420), mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler();
    for (let i = 0; i < 420; i++) { const a = R() * 6.2832, rr = holeR(a) + 1 + R() * 3.5, s = 3 + R() * 4.5; ee.set(-Math.PI / 2 + (R() - 0.5) * 0.9, 0, 0); qq.setFromEuler(ee); const q2 = new THREE.Quaternion().setFromAxisAngle(Y, a + Math.PI / 2 + (R() - 0.5) * 2); qq.premultiply(q2); mm.compose(new THREE.Vector3(Math.cos(a) * rr, H_TOP + 1.8 + R() * 2.5, Math.sin(a) * rr), qq, new THREE.Vector3(s * 0.7, s, s)); rimLeaves.setMatrixAt(i, mm); rimLeaves.setColorAt(i, GREENS[i % 8]); }
    g.add(rimLeaves);
    const nightWeb = new THREE.Group(); nightWeb.visible = false; g.add(nightWeb);
    // plank bridges across the skylight
    const bridgeTex = plankTexture('#f0a640', 'rgba(110,50,10,0.7)', 12), railM = S(0xb86a28, 0.7);
    bridgeTex.repeat.set(1, 1);
    const bridge = (len, w, x, y, z, ry, parent = g) => { const b = new THREE.Group(); const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, w), new THREE.MeshStandardMaterial({ map: bridgeTex.clone(), roughness: 0.8 })); deck.material.map.repeat.set(len / 3, 1); deck.material.map.needsUpdate = true; deck.castShadow = true; b.add(deck);
      for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 0.35), railM); rail.position.set(0, 1.9, s * (w / 2 - 0.2)); b.add(rail); for (let k = 0; k <= len / 4; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.9, 6), railM); p.position.set(-len / 2 + k * 4, 0.9, s * (w / 2 - 0.2)); b.add(p); } }
      b.position.set(x, y, z); b.rotation.y = ry; parent.add(b); };
    bridge(86, 5.2, 3, H_TOP + 3.2, 4, -0.55); bridge(78, 4, 0, H_TOP + 2.6, 0, 0.55); bridge(70, 3.6, 0, H_TOP + 2.4, 0, 1.7);
    for (let k = 0; k < 6; k++) { const a = (k + 0.5) * Math.PI / 3; bridge(25, 3, Math.cos(a) * 24, H_TOP + 2.2, Math.sin(a) * 24, -a - Math.PI / 2); }
    // night: the well opens onto a starry void at the bottom, crossed by ladders/bridges (seen from above)
    bridge(100, 3.4, 0, 5, 0, 0.5, nightWeb); bridge(96, 3.4, 0, 6, 0, 1.6, nightWeb); bridge(92, 3.4, 0, 7, 0, 2.7, nightWeb);
    for (let k = 0; k < 6; k++) { const a = (k + 0.5) * Math.PI / 3; bridge(32, 2.6, Math.cos(a) * 30, 5.5, Math.sin(a) * 30, -a - Math.PI / 2, nightWeb); }
    { const RW = rng(77), ropeM = new THREE.MeshBasicMaterial({ color: 0xa89868, toneMapped: false }), rungG = new THREE.BoxGeometry(0.22, 0.22, 1.9), railG = new THREE.BoxGeometry(1, 0.2, 0.2);
      const ladder = (len, x, y, z, ry, tilt) => { const L = new THREE.Group(); for (const sd of [-1, 1]) { const rl = new THREE.Mesh(railG, ropeM); rl.scale.x = len; rl.position.z = sd * 0.95; L.add(rl); } for (let q = 0; q <= len / 1.3; q++) { const rg = new THREE.Mesh(rungG, ropeM); rg.position.x = -len / 2 + q * 1.3; L.add(rg); } L.position.set(x, y, z); L.rotation.set(0, ry, tilt); nightWeb.add(L); };
      for (let k = 0; k < 16; k++) { const a = RW() * Math.PI, off = (RW() - 0.5) * 80, len = 40 + RW() * 50, y = 28 + RW() * 66; ladder(len, -Math.sin(a) * off, y, Math.cos(a) * off, a, (RW() - 0.5) * 0.25); }
      for (let k = 0; k < 2; k++) { const a = RW() * Math.PI, off = 20 + RW() * 20; bridge(50 + RW() * 30, 3.0, -Math.sin(a) * off, 25 + RW() * 70, Math.cos(a) * off, a, nightWeb); } }
    nightWeb.traverse((o) => { if (o.isMesh && o.material.emissive && o.material.map) { o.material = o.material.clone(); o.material.emissive.set(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.85; o.material.needsUpdate = true; } });
    const starFloor = new THREE.Mesh(new THREE.CircleGeometry(R_TRUNK, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false })); starFloor.rotation.x = -Math.PI / 2; starFloor.position.y = -4; starFloor.visible = false; g.add(starFloor);

    /* ── tiers ── */
    const grassM = new THREE.MeshStandardMaterial({ map: grassTexture(), side: THREE.DoubleSide, roughness: 0.9 }), grassTx = grassM.map; grassTx.repeat.set(1 / 10, 1 / 10);
    const topTex = plankTexture('#e8a64e', 'rgba(90,40,10,0.7)', 6); topTex.repeat.set(1 / 7, 1 / 7); const topM = new THREE.MeshStandardMaterial({ map: topTex, side: THREE.DoubleSide, roughness: 0.8 });
    const lipTex = mossTexture(31, true), lipM = new THREE.MeshStandardMaterial({ map: lipTex, side: THREE.DoubleSide, roughness: 0.9 });
    const underTex = mossTexture(41, false), underM = new THREE.MeshStandardMaterial({ map: underTex, side: THREE.DoubleSide, roughness: 1 }); underTex.repeat.set(5, 2);
    const walkTex = plankTexture('#e89a42', 'rgba(90,40,10,0.8)', 4), walkM = new THREE.MeshStandardMaterial({ map: walkTex, side: THREE.DoubleSide, roughness: 0.8 });
    const nightRim = new THREE.Group(); nightRim.visible = false; g.add(nightRim);
    for (const [lv, r0] of [[0, 33], [1, 44]]) { const sh = new THREE.Shape(); sh.absarc(0, 0, rN - 0.4, 0, 6.2832, false); const hole = new THREE.Path(); for (let k = 0; k <= 120; k++) { const a = (k / 120) * 6.2832, rr = r0 + 2.6 * Math.sin(3 * a + lv) + 1.8 * Math.sin(5 * a + 2 * lv + 1) + 1.0 * Math.sin(9 * a); k ? hole.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : hole.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } sh.holes.push(hole);
      const gm = new THREE.ShapeGeometry(sh, 8), uv = gm.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, gm.attributes.position.getX(q) / 10, gm.attributes.position.getY(q) / 10);
      const m = new THREE.Mesh(gm, grassM); m.rotation.x = -Math.PI / 2; m.position.y = tierY(lv) + 0.5; m.receiveShadow = true; nightRim.add(m); }
    const NA = 220, tierMeshes = [];
    for (let i = 0; i < NT; i++) {
      const y = tierY(i), top = [], lip = [], und = [], walk = [], tu = [], lu = [], uu = [], wu = [], idx = [];
      let arc = 0; const pr = [];
      for (let k = 0; k <= NA; k++) { const a = (k / NA) * Math.PI * 2, ri = rIn(a, i), c = Math.cos(a), s = Math.sin(a); if (k) arc += Math.hypot(c * ri - pr[0], s * ri - pr[1]); pr[0] = c * ri; pr[1] = s * ri;
        const yy = y + 0.25 * Math.sin(a * 4 + i);
        top.push(c * ri, yy, s * ri, c * rN, yy, s * rN); tu.push(c * ri, s * ri, c * rN, s * rN);
        lip.push(c * ri, yy + 0.15, s * ri, c * (ri + 1.4), yy - 3.4, s * (ri + 1.4)); lu.push(arc / 9, 0, arc / 9, 1);
        und.push(c * (ri + 1.4), yy - 3.4, s * (ri + 1.4), c * rN, yy - 3.4, s * rN); uu.push(c * ri * 0.06, s * ri * 0.06, c * rN * 0.06, s * rN * 0.06);
        walk.push(c * (ri + 0.6), yy + 0.12, s * (ri + 0.6), c * (ri + 3.0), yy + 0.12, s * (ri + 3.0)); wu.push(arc / 2.4, 0, arc / 2.4, 1);
        if (k) { const b = (k - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
      const mkG = (p, u) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); ge.setIndex(idx); ge.computeVertexNormals(); return ge; };
      const t1 = new THREE.Mesh(mkG(top, tu), grassM), t2 = new THREE.Mesh(mkG(lip, lu), lipM), t3 = new THREE.Mesh(mkG(und, uu), underM), t4 = new THREE.Mesh(mkG(walk, wu), walkM);
      [t1, t2, t3, t4].forEach((m) => { m.receiveShadow = true; m.castShadow = true; g.add(m); }); tierMeshes.push(t1);
    }
    // moss fringe (lumpy bushes along the lip), ferns, vines, railing
    const bushN = NT * 130, bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), S(0xffffff, 0.85), bushN);
    const fernN = NT * 160, ferns = new THREE.InstancedMesh(LG, leafM, fernN);
    const vineN = NT * 42, vStem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.05, 1, 4), S(0x2f7a2a, 0.8), vineN), vLeaf = new THREE.InstancedMesh(LG, leafM, vineN * 6);
    const postN = NT * 56, posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.2, 1.9, 6), S(0xb86a28, 0.7), postN), ropeN = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.14, 0.14), S(0xf6ecd0, 0.8), postN), knobs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 8, 6), S(0xb86a28, 0.7), postN);
    let bi = 0, fi = 0, vi = 0, vl = 0, pi = 0; const sc3 = new THREE.Vector3(), p3 = new THREE.Vector3(), qv = new THREE.Quaternion();
    for (let i = 0; i < NT; i++) {
      const y = tierY(i);
      for (let k = 0; k < 130; k++) { const a = (k / 130) * 6.2832 + R() * 0.05, ri = rIn(a, i), rr = k % 3 ? ri + 0.2 + R() * 0.8 : ri + 5 + R() * (rN - ri - 6), s = 0.7 + R() * 1.0; sc3.set(s * 1.3, s * 0.8, s * 1.3); p3.set(Math.cos(a) * rr, y + 0.1 + R() * 0.4, Math.sin(a) * rr); qq.setFromAxisAngle(Y, R() * 6); mm.compose(p3, qq, sc3); bushes.setMatrixAt(bi, mm); bushes.setColorAt(bi++, GREENS[Math.floor(R() * 8)]); }
      for (let k = 0; k < 160; k++) { const a = R() * 6.2832, ri = rIn(a, i), rr = ri + 3.6 + R() * Math.max(1, rN - ri - 4.6), s = 1.0 + R() * 1.8; ee.set(-0.9 + R() * 0.6, 0, 0); qq.setFromEuler(ee); qq.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, R() * 6.28)); mm.compose(new THREE.Vector3(Math.cos(a) * rr, y + 0.2, Math.sin(a) * rr), qq, new THREE.Vector3(s * 0.8, s * 1.2, s)); ferns.setMatrixAt(fi, mm); ferns.setColorAt(fi++, GREENS[Math.floor(R() * 8)]); }
      for (let k = 0; k < 42; k++) { const a = (k / 42) * 6.2832 + R() * 0.1, ri = rIn(a, i), rr = ri + 0.9, L = 2.5 + R() * 7, x0 = Math.cos(a) * rr, z0 = Math.sin(a) * rr; sc3.set(1, L, 1); p3.set(x0, y - 1.2 - L / 2, z0); mm.compose(p3, qq.identity(), sc3); vStem.setMatrixAt(vi++, mm);
        for (let l = 0; l < 6; l++) { const ly = y - 1.2 - (l + 0.5) / 6 * L; ee.set(0.3, (l % 2 ? 1 : -1) * 1.4 + R(), (l % 2 ? 1 : -1) * 0.8); qq.setFromEuler(ee); qq.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, a)); const s = 0.8 + R() * 0.8; mm.compose(new THREE.Vector3(x0, ly, z0), qq, new THREE.Vector3(s, s, s)); vLeaf.setMatrixAt(vl, mm); vLeaf.setColorAt(vl++, GREENS[Math.floor(R() * 8)]); } }
      for (let k = 0; k < 56; k++) { const a1 = (k / 56) * 6.2832, a2 = ((k + 1) / 56) * 6.2832, r1 = rIn(a1, i) + 0.6, r2 = rIn(a2, i) + 0.6, yy1 = y + 0.12 + 0.25 * Math.sin(a1 * 4 + i), yy2 = y + 0.12 + 0.25 * Math.sin(a2 * 4 + i), A = new THREE.Vector3(Math.cos(a1) * r1, yy1, Math.sin(a1) * r1), B = new THREE.Vector3(Math.cos(a2) * r2, yy2, Math.sin(a2) * r2);
        mm.compose(A.clone().add(new THREE.Vector3(0, 0.95, 0)), qq.identity(), new THREE.Vector3(1, 1, 1)); posts.setMatrixAt(pi, mm); mm.compose(A.clone().add(new THREE.Vector3(0, 2.0, 0)), qq.identity(), new THREE.Vector3(1, 1, 1)); knobs.setMatrixAt(pi, mm);
        const d = B.clone().sub(A); qv.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize()); mm.compose(A.clone().add(B).multiplyScalar(0.5).add(new THREE.Vector3(0, 1.55, 0)), qv, new THREE.Vector3(d.length(), 1, 1)); ropeN.setMatrixAt(pi++, mm); }
    }
    [bushes, ferns, vStem, vLeaf, posts, ropeN, knobs].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; g.add(m); });
    vLeaf.count = vl; bushes.count = bi; ferns.count = fi;

    // houses
    const capMats = CAPS.map((c) => { const t = capTexture(c); if (c[0] === 'dots') t.repeat.set(3, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, flatShading: true, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0 }); });
    const giants = new THREE.Group(); giants.visible = false; g.add(giants);
    { const RG = rng(303), capG = new THREE.SphereGeometry(1, 7, 4, 0, 6.2832, 0, 1.5), stemG = new THREE.CylinderGeometry(0.3, 0.42, 1, 8), stemM2 = S(0xf2e6c8, 0.7);
      for (let i = 2; i < 8; i++) for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.2832 + RG() * 0.5 + i, ri = rIn(a, i), sc = 5 + RG() * 6, x = Math.cos(a) * (ri + 2.5 + RG() * 4), z = Math.sin(a) * (ri + 2.5 + RG() * 4), y = tierY(i) + 0.15 + 0.25 * Math.sin(a * 4 + i);
        const m = new THREE.Group(), cap = new THREE.Mesh(capG, capMats[(k * 3 + i) % capMats.length]); cap.scale.set(sc, sc * 0.75, sc); cap.position.y = sc * 0.9; cap.castShadow = true; const st = new THREE.Mesh(stemG, stemM2); st.scale.set(sc, sc * 0.9, sc); st.position.y = sc * 0.45; m.add(st, cap); m.position.set(x, y, z); m.rotation.y = RG() * 6; giants.add(m); } }
    const wallCols = [0xf6ecd6, 0xdfe8c8, 0xf2dcb0, 0xe8f0f6, 0xf6d8d0, 0xd8f0e0].map((c) => new THREE.Color(c)), doorCols = [0xc8312f, 0xff8a1e, 0x19a89c, 0x8a5cff, 0x2f7ad8, 0xe0509a].map((c) => new THREE.Color(c));
    const T = archetypes(glowWin, capMats), per = T.map(() => []), wts = [0.28, 0.2, 0.14, 0.14, 0.14, 0.1];
    const pickT = () => { let u = R(), k = 0; while (k < 5 && u > wts[k]) { u -= wts[k]; k++; } return k; };
    for (let i = 0; i < NT; i++) {
      const W = tierW(i), rows = 1;
      for (let row = 0; row < rows; row++) {
        const N = Math.floor(6.2832 * (rN - W + 4.5) / 9);
        for (let k = 0; k < N; k++) {
          const a = (k / N) * 6.2832 + R() * 0.03, rr = rIn(a, i) + 5.2 + (R() - 0.5) * 1.6, t = pickT(), s = (t === 5 ? 1.1 : 1.45) + R() * 0.5, y = tierY(i) + 0.15 + 0.25 * Math.sin(a * 4 + i);
          const m = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), new THREE.Quaternion().setFromAxisAngle(Y, -a - Math.PI / 2 + (R() - 0.5) * 0.5), new THREE.Vector3(s, s, s));
          per[t].push({ m, cap: Math.floor(R() * CAPS.length), wall: wallCols[Math.floor(R() * 6)], door: doorCols[Math.floor(R() * 6)] });
        }
      }
    }
    T.forEach((t, k) => instance(t, per[k], g, capMats));

    /* ── the lantern ── */
    const lan = new THREE.Group(); lan.position.y = 110; lan.scale.setScalar(0.6); g.add(lan);
    const gl = glassTexture(), glM = new THREE.MeshStandardMaterial({ map: gl, emissiveMap: gl, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.3, side: THREE.DoubleSide });
    const RL = 10, prof = [], low = 14, up = 22; for (let k = 0; k <= low; k++) { const s = k / low; prof.push([RL * Math.pow(s, 0.85), -21 + 21 * s]); } for (let k = 1; k <= up; k++) { const p = (k / up) * Math.PI / 2; prof.push([RL * Math.cos(p), 14 * Math.sin(p)]); }
    prof[0][0] = 0.15; prof[prof.length - 1][0] = 0.3;
    lan.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40), glM));
    const bars = S(0x6a3a18, 0.55);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, pts = prof.filter((_, j) => j % 2 === 0 || j === prof.length - 1).map(([r, y]) => new THREE.Vector3(Math.cos(a) * (r + 0.25), y, Math.sin(a) * (r + 0.25))); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.13, 5, false), bars); lan.add(tube); }
    for (const [yy, rr] of [[0.8, RL + 0.1], [5.5, RL * 0.89], [10.3, RL * 0.55], [-7, RL * 0.5 + 1.4]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.32, 6, 40), bars); t.rotation.x = Math.PI / 2; t.position.y = yy; lan.add(t); }
    // teal scalloped collar
    const col = new THREE.LatheGeometry([new THREE.Vector2(3.5, 12.6), new THREE.Vector2(7, 10.8), new THREE.Vector2(14.6, 8.0)], 40), cp = col.attributes.position;
    for (let k = 0; k < cp.count; k++) { const x = cp.getX(k), z = cp.getZ(k), r = Math.hypot(x, z); if (r > 12) { const a = Math.atan2(z, x), sc = 1 + 0.07 * Math.cos(a * 10); cp.setX(k, x * sc); cp.setZ(k, z * sc); cp.setY(k, cp.getY(k) - 0.9 * Math.abs(Math.cos(a * 5)) + 0.4); } } col.computeVertexNormals();
    lan.add(new THREE.Mesh(col, S(0x16909c, 0.7, { side: THREE.DoubleSide, emissive: 0x0a5560, emissiveIntensity: 0.6 })));
    for (let k = 0; k < 16; k++) { const a2 = k / 16 * Math.PI * 2, bl = new THREE.Mesh(LG, S(k % 2 ? 0x12808e : 0x16909c, 0.7, { side: THREE.DoubleSide, emissive: 0x0a5560, emissiveIntensity: 0.6 })); bl.scale.set(2.6, 2.4, 1); bl.position.set(Math.cos(a2) * 12.2, 8.0, Math.sin(a2) * 12.2); bl.rotation.set(0, -a2 + Math.PI / 2, 0); bl.rotateX(-1.4); lan.add(bl); }
    for (const [yy, rr] of [[-6.2, RL * 0.62], [4.4, RL * 0.93]]) { const gb = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.42, 6, 40), S(0xd8a830, 0.35, { emissive: 0x6a4a08, emissiveIntensity: 0.5 })); gb.rotation.x = Math.PI / 2; gb.position.y = yy; lan.add(gb); }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7.5, 16), S(0xe6b432, 0.45, { emissive: 0xa07818, emissiveIntensity: 0.9 })); spire.position.y = 16.2; lan.add(spire);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe27a).multiplyScalar(1.5), toneMapped: false })); bulb.position.y = 20.4; lan.add(bulb);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x66e8d8).multiplyScalar(1.4), toneMapped: false })); tip.position.y = -22; lan.add(tip);
    // balcony
    const woodM = S(0xb86a28, 0.7), deckM = new THREE.MeshStandardMaterial({ map: plankTexture('#d68a3a', 'rgba(70,30,5,0.8)', 4), roughness: 0.8 });
    const deck = new THREE.Mesh(new THREE.RingGeometry(RL - 0.5, RL + 3, 40), deckM); deck.rotation.x = -Math.PI / 2; deck.position.y = -1.4; deck.material.side = THREE.DoubleSide; lan.add(deck);
    const dr = new THREE.Mesh(new THREE.TorusGeometry(RL + 3, 0.5, 6, 48), woodM); dr.rotation.x = Math.PI / 2; dr.position.y = -1.6; lan.add(dr);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(RL + 2.6, 0.28, 6, 48), woodM); rail.rotation.x = Math.PI / 2; rail.position.y = 1.4; lan.add(rail);
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.8, 5), woodM); p.position.set(Math.cos(a) * (RL + 2.6), 0, Math.sin(a) * (RL + 2.6)); lan.add(p); if (k % 3 === 0) { const bl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(GREENS[k % 8]).multiplyScalar(1.1) })); bl.position.set(p.position.x, 1.7, p.position.z); lan.add(bl); } }
    const hero = { on: false };
    const lanLight = new THREE.PointLight(0xffc860, 120, 120, 1.6); lan.add(lanLight);
    // bamboo cables
    const bambooM = S(0x6a7a28, 0.55, { emissive: 0x2e3e0c, emissiveIntensity: 0.7 }), ringM = S(0x2e3a12, 0.7), bracketM = S(0x6a3a14, 0.7);
    for (let k = 0; k < 6; k++) { if (k % 2) continue; const a = k / 6 * Math.PI * 2 + 0.3, top = new THREE.Vector3(Math.cos(a) * 34, H_TOP + 1, Math.sin(a) * 34), bot = new THREE.Vector3(Math.cos(a) * 2.5, 131, Math.sin(a) * 2.5), d = top.clone().sub(bot), len = d.length();
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, len, 8), bambooM); b.position.copy(top.clone().add(bot).multiplyScalar(0.5)); b.quaternion.setFromUnitVectors(Y, d.clone().normalize()); b.castShadow = true; g.add(b);
      const anch = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 5), bracketM); anch.position.copy(top); anch.lookAt(0, top.y, 0); g.add(anch); const knot = new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6), bracketM); knot.position.copy(bot); g.add(knot);
      for (let n = 1; n < 14; n++) { if (n % 2) { const lf = new THREE.Mesh(LG, S(GREENS[(k + n) % 8], 0.6, { side: THREE.DoubleSide })); lf.position.copy(bot.clone().add(d.clone().multiplyScalar(n / 14))); lf.scale.setScalar(2.4); lf.rotation.set(0.3 * n, n, 0.6); g.add(lf); } }
      for (let n = 1; n < 9; n++) { const nr = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.16, 5, 12), ringM); nr.position.copy(bot.clone().add(d.clone().multiplyScalar(n / 9))); nr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize()); g.add(nr); } }
    // ribbons of light + hanging strings with bulbs
    const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7fdcff).multiplyScalar(0.95), transparent: true, opacity: 0.9, toneMapped: false });
    for (const [bx, bz, h, ry] of [[-24, -14, 125, 0.4], [26, 16, 140, -0.6], [-6, -36, 100, 1.2], [8, 38, 110, 0.2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, 0.25), beamM); b.position.set(bx, H_TOP - h / 2 - 4, bz); b.rotation.y = ry; g.add(b); const rg = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.28, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); rg.position.set(bx, H_TOP - h - 4, bz); g.add(rg); }
    const strM = new THREE.MeshBasicMaterial({ color: 0xf6f0d8, transparent: true, opacity: 0.35 });
    for (let k = 0; k < 16; k++) { const a = R() * 6.28, rr = 6 + R() * 42, h = 28 + R() * (H_TOP - 50), b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 4), strM); b.position.set(Math.cos(a) * rr, H_TOP - h / 2, Math.sin(a) * rr); g.add(b);
      const bu = new THREE.Mesh(new THREE.SphereGeometry(0.28 + R() * 0.22, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color([0xff7ac8, 0x7ae0ff, 0xffd24a, 0xa890ff, 0x8aff7a][k % 5]).multiplyScalar(1.5), toneMapped: false })); bu.position.set(b.position.x, H_TOP - h, b.position.z); if (Math.hypot(b.position.x + 16, b.position.z - 28) < 15) { bu.visible = false; b.visible = false; } g.add(bu); }
    // god rays
    const rayTex = cv(8, 64, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,240,170,0.9)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
    const rayM = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }), rays = [];
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832 + R(), rr = 14 + R() * 30, ray = new THREE.Mesh(new THREE.CylinderGeometry(2 + R() * 2, 5 + R() * 4, 130, 10, 1, true), rayM); ray.position.set(Math.cos(a) * rr, H_TOP - 62, Math.sin(a) * rr); ray.rotation.z = (R() - 0.5) * 0.25; ray.rotation.x = (R() - 0.5) * 0.25; g.add(ray); rays.push(ray); }
    // fireflies, petals (discs) and glow points
    const mkPoints = (n, col, size, spread, big) => { const pa = new Float32Array(n * 3), base = new Float32Array(n * 3), r = rng(n); for (let i = 0; i < n; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * (R_TRUNK - 6); base[i * 3] = Math.cos(a) * rr; base[i * 3 + 1] = 4 + r() * (H_TOP - 8); base[i * 3 + 2] = Math.sin(a) * rr; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pa, 3));
      const c = cv(32, 32, (x) => { const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); });
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size, map: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })); pts.frustumCulled = false;
      const upd = (t) => { for (let i = 0; i < n; i++) { pa[i * 3] = base[i * 3] + Math.sin(t * 0.4 + i) * spread; pa[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.3 + i * 1.7) * spread * 1.4; pa[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.35 + i * 0.7) * spread; } geo.attributes.position.needsUpdate = true; };
      upd(0); g.add(pts); live.push(upd); return pts; };
    const flies = mkPoints(420, 0xfff0a0, 0.55, 2.5), flies2 = mkPoints(160, 0x9affb0, 0.4, 3);
    const petalN = 150, petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.6, 8), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), petalN), pbase = [], pcols = [0xff7ac8, 0x6ae0ff, 0xb08aff, 0xaaff5a, 0xffa0d8].map((c) => new THREE.Color(c));
    for (let i = 0; i < petalN; i++) { const a = R() * 6.28, rr = 8 + R() * 38; pbase.push([Math.cos(a) * rr, 30 + R() * (H_TOP - 50), Math.sin(a) * rr, R() * 6]); petals.setColorAt(i, pcols[i % 5]); }
    petals.frustumCulled = false; g.add(petals);
    live.push((t) => { for (let i = 0; i < petalN; i++) { const p = pbase[i], s = 0.6 + (i % 3) * 0.22; ee.set(t * 0.8 + p[3], t * 0.6, 0); qq.setFromEuler(ee); mm.compose(new THREE.Vector3(p[0] + Math.sin(t * 0.3 + p[3]) * 3, p[1] + Math.sin(t * 0.5 + p[3] * 2) * 2.5, p[2] + Math.cos(t * 0.3 + p[3]) * 3), qq, new THREE.Vector3(s, s, s)); petals.setMatrixAt(i, mm); } petals.instanceMatrix.needsUpdate = true; });

    // dragonfly and ladybirds
    const wingA = wingTexture('rgba(170,255,240,0.85)', 'rgba(150,170,255,0.85)'), wingMat = new THREE.MeshBasicMaterial({ map: wingA, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const dragon = new THREE.Group(), flapW = [];
    { const bm = S(0x22b868, 0.35, { emissive: 0x0a5a30, emissiveIntensity: 0.4 }); for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.62 - k * 0.035, 8, 6), S(k % 2 ? 0x1fa0c8 : 0x22b868, 0.35)); s.position.z = -k * 1.05; s.scale.z = 1.5; dragon.add(s); }
      const th = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), bm); th.position.z = 1.0; dragon.add(th); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), S(0x2a6ac8, 0.3)); hd.position.z = 2.3; dragon.add(hd);
      for (const sx of [-0.45, 0.45]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), S(0x14304a, 0.2)); ey.position.set(sx, 0.2, 2.8); dragon.add(ey); }
      for (const s of [-1, 1]) for (const z of [1.3, 0.2]) { const wp = new THREE.Group(), w = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.6), wingMat); w.position.x = s * 2.6; w.rotation.x = Math.PI / 2; wp.add(w); wp.position.set(0, 0.7, z); wp.userData.s = s; dragon.add(wp); flapW.push(wp); } }
    dragon.scale.setScalar(1.7);
    const mkLady = (sc) => { const l = new THREE.Group(), lw = [];
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 10, 0, 6.2832, 0, 1.6).scale(1, 0.75, 1.25), S(0xd8281f, 0.25)); shell.position.y = 0.2; l.add(shell);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 6), S(0x14120f, 0.5)); hd.position.set(0, 0.2, 1.8); l.add(hd);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 3.2), S(0x14120f, 0.5)); seam.position.set(0, 1.1, -0.1); l.add(seam);
      for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), S(0x14120f, 0.6)); d.position.set((k % 2 ? 0.65 : -0.65), 0.92 - Math.abs(k - 2.5) * 0.06, -0.9 + Math.floor(k / 2) * 0.8); l.add(d); }
      for (const s of [-1, 1]) { const wp = new THREE.Group(), w = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), wingMat); w.position.x = s * 1.6; w.rotation.x = Math.PI / 2; wp.add(w); wp.position.set(0, 0.9, 0); wp.userData.s = s; l.add(wp); lw.push(wp); }
      l.scale.setScalar(sc); l.userData.wings = lw; return l; };
    const lady = mkLady(1.9), lady2 = mkLady(1.5), lady3 = mkLady(1.3);
    g.add(dragon, lady, lady2, lady3);
    live.push((t) => {
      const th = t * 0.45 + 0.9; dragon.position.set(Math.cos(th) * 22, 118 + Math.sin(t * 1.1) * 3, Math.sin(th) * 22); dragon.rotation.y = Math.atan2(-Math.sin(th) * 1, Math.cos(th) * 1) + 0; dragon.rotation.z = Math.sin(t * 1.3) * 0.15;
      const fl = Math.sin(t * 30) * 0.55; flapW.forEach((w) => { w.rotation.z = fl * w.userData.s; });
      const l1 = t * 0.6 + 3.2; lady.position.set(Math.cos(l1) * 17, 102 + Math.sin(t * 2) * 1.5, Math.sin(l1) * 17); lady.rotation.y = -l1; lady.userData.wings.forEach((w) => { w.rotation.z = Math.sin(t * 40) * 0.5 * w.userData.s; });
      const l2 = -t * 0.35 + 5.2; lady2.position.set(Math.cos(l2) * 24, 74 + Math.sin(t * 1.7) * 2, Math.sin(l2) * 24); lady2.rotation.y = -l2 + Math.PI; lady2.userData.wings.forEach((w) => { w.rotation.z = Math.sin(t * 38) * 0.5 * w.userData.s; });
      const l3 = t * 0.25 + 1.5; lady3.position.set(Math.cos(l3) * 26, 138 + Math.sin(t * 1.5), Math.sin(l3) * 26); lady3.rotation.y = -l3; lady3.userData.wings.forEach((w) => { w.rotation.z = Math.sin(t * 36) * 0.5 * w.userData.s; });
    });

    // S1 hero flight paths (frame coords u,v ∈ [-1,1] at ~36 studs from the balcony camera): [t,u,v]
    const kf = (a, t) => { if (t <= a[0][0]) return a[0]; for (let i = 1; i < a.length; i++) if (t <= a[i][0]) { const k = (t - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return [t, a[i - 1][1] + (a[i][1] - a[i - 1][1]) * k, a[i - 1][2] + (a[i][2] - a[i - 1][2]) * k]; } return a[a.length - 1]; };
    const PD = [[0, 1.3, 0.6], [0.8, 0.95, 0.62], [1.4, 0.55, 0.55], [2.0, 0.1, 0.45], [2.6, -0.2, 0.36]], PL1 = [[0, -1.3, 0.46], [0.8, -0.94, 0.44], [1.4, -0.6, 0.4], [2.0, 0.2, 0.2], [2.6, 0.6, 0.5]], PL2 = [[0, 0.9, -0.15], [0.8, 0.6, -0.2], [1.6, 0.2, -0.45], [2.6, -0.15, -0.55]];
    const orbitUpdate = live[live.length - 1];
    live[live.length - 1] = (t) => {
      if (hero.on && t < 2.7) {
        const at = (P, x) => { const q = kf(P, t); return [x, 105 + q[2] * 30, -4 + q[1] * 17]; };
        const d = at(PD, -3), a = at(PL1, -2), b = at(PL2, -1);
        dragon.position.set(...d); dragon.rotation.set(0, Math.PI, Math.sin(t * 2) * 0.15); lady.position.set(...a); lady.rotation.set(0, 0, 0); lady2.position.set(...b); lady2.rotation.set(0, Math.PI, 0);
        const fl = Math.sin(t * 30) * 0.55; flapW.forEach((w) => { w.rotation.z = fl * w.userData.s; }); [lady, lady2].forEach((l) => l.userData.wings.forEach((w) => { w.rotation.z = Math.sin(t * 40) * 0.5 * w.userData.s; }));
        dragon.scale.setScalar(1.2); lady.scale.setScalar(1.1); lady2.scale.setScalar(1.0);
      } else { dragon.scale.setScalar(1.7); lady.scale.setScalar(1.9); lady2.scale.setScalar(1.5); orbitUpdate(t); }
    };
    const tierTints = [];
    const result = {
      group: g, lighting: 'hiveDay', lens: 'epic', ground: 0, spots: { street: [0, 20] }, cameraBounds: { x: [-52, 52], z: [-52, 52] },
      update: (t) => { live.forEach((f) => f(t)); },
      configure: (p) => {
        night.on = !!p.night; hero.on = !!p.hero; const n = night.on;
        capMats.forEach((m) => { m.emissiveIntensity = n ? 0.75 : 0.16; }); glowWin.forEach((m) => { m.emissiveIntensity = n ? 2.0 : 0.9; });
        glM.emissiveIntensity = n ? 0.95 : 0.7; lanLight.intensity = n ? 260 : 120;
        sky.material.map = n ? starTex : null; floor.visible = !n; sunO.visible = !n; starFloor.visible = n; starFloor.material.map = n ? starTex : null; starFloor.material.needsUpdate = true; nightWeb.visible = n; giants.visible = n; nightRim.visible = n; dragon.visible = !n; lady.visible = !n; sky.material.color.set(n ? 0xffffff : 0xfff6dc); sky.material.needsUpdate = true;
        flies.material.opacity = n ? 0.85 : 0.4; flies2.visible = n; petals.visible = !n; rayM.opacity = n ? 0.0 : 0.06;
        wallM.color.set(n ? 0xe0b890 : 0xffffff); ceil.material.color.set(n ? 0x8a96d0 : 0xffffff); grassM.color.set(n ? 0xffffff : 0xffffff); grassM.emissive.set(n ? 0xffffff : 0x000000); grassM.emissiveMap = grassM.map; grassM.emissiveIntensity = n ? 0.7 : 0; grassM.needsUpdate = true; lipM.color.set(n ? 0xc0d8c0 : 0xffffff); lipM.emissive.set(n ? 0xffffff : 0x000000); lipM.emissiveMap = lipM.map; lipM.emissiveIntensity = n ? 0.4 : 0; lipM.needsUpdate = true; walkM.emissive.set(n ? 0xffffff : 0x000000); walkM.emissiveMap = walkM.map; walkM.emissiveIntensity = n ? 0.35 : 0; walkM.needsUpdate = true; underM.color.set(n ? 0x7a86b8 : 0xffffff);
        streetWall.material.color.set(n ? 0x8a80b0 : 0xffffff); floor.material.color.set(n ? 0x8a80b0 : 0xffffff);
      },
    };
    return result;
  },
};

/* ───────────── hero street houses ───────────── */
function boardTex(c1, c2) { return cv(128, 128, (x, W, H) => { x.fillStyle = c1; x.fillRect(0, 0, W, H); x.fillStyle = c2; for (let i = 0; i < 8; i++) x.fillRect(i * 16, 0, 2, H); x.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 8; i += 2) x.fillRect(i * 16 + 2, 0, 14, H); }); }
function scaleTex(base) { return cv(128, 128, (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const cx = c * 16 + (r % 2) * 8, cy = r * 16 + 8; x.fillStyle = r % 2 ? '#e8e8e8' : '#ffffff'; x.beginPath(); x.arc(cx, cy, 8.5, 0, Math.PI); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.5; x.stroke(); } }); }
function stripeRoof(c1, c2) { return cv(64, 64, (x, W, H) => { x.fillStyle = c1; x.fillRect(0, 0, W, H); x.fillStyle = c2; for (let i = 0; i < 8; i += 2) x.fillRect(0, i * 8, W, 8); }); }
export function hiveHouse({ kind = 0, size = 3.4, color = 0xd94a8c } = {}) {
  const g = new THREE.Group(), k = kind % 4, tint = new THREE.Color(color);
  const win = (r, x, y, z) => { const w = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CircleGeometry(r, 16), S(0xbfe8ff, 0.2, { emissive: 0x6aa0c8, emissiveIntensity: 0.3 })); w.add(gl); const fr = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.14, 6, 20), S(0x7a4a22, 0.6)); w.add(fr); for (const rz of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2, r * 0.12, 0.05), S(0x7a4a22, 0.6)); b.rotation.z = rz; w.add(b); } w.position.set(x, y, z); return w; };
  const door = (w, h, y, z, c) => { const d = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), S(c, 0.6)); body.position.y = h / 2; d.add(body); const arch = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.14, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2), S(c, 0.6)); arch.position.y = h; d.add(arch); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), S(0xfff6e0, 0.4)); kn.position.set(w * 0.28, h * 0.5, 0.1); d.add(kn); const fr = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.04, 0.06, 5, 14, Math.PI), S(0x5a3a18, 0.7)); fr.position.y = h; fr.position.z = 0.08; d.add(fr); d.position.set(0, y, z); return d; };
  const flowerBox = (x, y, z, w = 1.2) => { const b = new THREE.Group(); b.add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, 0.35), S(0xb86a28, 0.7))); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), S([0xff7ac8, 0xffd24a, 0xb08aff][i % 3], 0.5)); f.position.set((i - 2.5) * w / 6, 0.25, 0); b.add(f); } b.position.set(x, y, z); return b; };
  if (k === 0) { // tower: cream planks, blue scalloped roof, yellow ball
    const bt = boardTex('#f4efdc', '#b8aa88'); bt.repeat.set(3, 1);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 3.4, 20), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 })).translateY(1.7));
    const rt = scaleTex('#9ad0ff'); rt.repeat.set(4, 2); const rm = new THREE.MeshStandardMaterial({ map: rt, color: tint, roughness: 0.55 });
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.7 - i * 0.28, 1.35 - i * 0.1, 18), rm); c.position.y = 3.5 + i * 0.85; g.add(c); }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), S(0xffd24a, 0.4, { emissive: 0xaa8010, emissiveIntensity: 0.5 })).translateY(5.9));
    g.add(door(0.8, 1.2, 0, 1.22, 0xd9304a)); g.add(win(0.34, 0.5, 2.2, 1.18)); g.add(win(0.34, -0.5, 2.7, 1.1)); g.add(flowerBox(-0.7, 1.0, 1.3, 0.9));
  } else if (k === 1) { // cottage: pale green planks, red/white striped gable roof
    const bt = boardTex('#dfeccc', '#a8b890'); bt.repeat.set(2, 1);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 2.4), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 })).translateY(1.2));
    const st = stripeRoof('#d9304a', '#ffe8e8'); const roofM = new THREE.MeshStandardMaterial({ map: st, roughness: 0.6, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 1.9), roofM); p.position.set(0, 3.1, s * 0.95); p.rotation.x = s * 0.62; g.add(p); }
    const gab = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.7, 3), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 })); gab.rotation.z = Math.PI / 2; gab.rotation.y = Math.PI / 2; gab.scale.set(1, 1, 1); gab.position.set(0, 2.7, 0); gab.rotation.set(0, 0, Math.PI / 2); g.add(gab);
    g.add(door(0.75, 1.2, 0, 1.22, 0xd9304a)); g.add(win(0.4, -0.85, 1.6, 1.22)); g.add(win(0.4, 0.95, 1.6, 1.22)); g.add(flowerBox(0.95, 0.95, 1.35)); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.4), S(0x9a6a4a, 0.8)).translateX(0.9).translateY(3.7).translateZ(-0.4));
  } else if (k === 2) { // acorn: cream trunk, teal scaled cap
    const bt = boardTex('#f1e6c8', '#b8a070'); bt.repeat.set(3, 1);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 2.6, 20), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 })).translateY(1.3));
    const ct = scaleTex('#2fb8b0'); ct.repeat.set(4, 2); const cm = new THREE.MeshStandardMaterial({ map: ct, color: tint, roughness: 0.5 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1.85, 22, 12, 0, 6.2832, 0, 1.45), cm).translateY(2.4));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.7, 6), S(0x5a8a2a, 0.6)).translateY(4.35));
    g.add(door(0.85, 1.2, 0, 1.46, 0xff8a1e)); g.add(win(0.36, 0.95, 1.9, 1.2)); g.add(win(0.36, -0.95, 1.9, 1.2)); g.add(flowerBox(0, 0.9, 1.65, 1.0));
  } else { // pear: pale trunk, yellow cone roof with leaf stem
    const bt = boardTex('#f4efdc', '#b8aa88'); bt.repeat.set(3, 1);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 2.4, 18), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 })).translateY(1.2));
    g.add(new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.6, 18), S(color, 0.55)).translateY(3.65));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.7, 6), S(0x4a7a22, 0.6)).translateY(5.2));
    const lf = new THREE.Mesh(leafGeo(), S(0x58c43a, 0.6, { side: THREE.DoubleSide })); lf.position.set(0, 5.3, 0); lf.scale.setScalar(0.8); lf.rotation.z = -0.8; g.add(lf);
    g.add(door(0.7, 1.1, 0, 1.0, 0xe8801e)); g.add(win(0.3, 0, 2.7, 0.9)); g.add(flowerBox(0, 0.9, 1.15, 0.8));
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.scale.setScalar(size); return g;
}

/** wooden balcony: planks, posts with ball tops, cream rope, flowers and a berry crate (the foreground of the first shot) */
export function hiveBalcony({ r = 11 } = {}) {
  const g = new THREE.Group(), pt = plankTexture('#ec9e3e', 'rgba(110,50,10,0.7)', 6); pt.repeat.set(3, 3);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.8, 40), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.8 })); deck.position.y = -0.4; deck.receiveShadow = true; g.add(deck);
  const wood = S(0xb06a2a, 0.7), rope = S(0xf4ead0, 0.8);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.95) continue; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 8), wood); post.position.set(Math.cos(a) * (r - 0.6), 1.8, Math.sin(a) * (r - 0.6)); post.castShadow = true; g.add(post);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), wood); ball.position.set(post.position.x, 3.8, post.position.z); g.add(ball);
    const a2 = (k + 1) / 24 * Math.PI * 2, x1 = Math.cos(a) * (r - 0.6), z1 = Math.sin(a) * (r - 0.6), x2 = Math.cos(a2) * (r - 0.6), z2 = Math.sin(a2) * (r - 0.6);
    const len = Math.hypot(x2 - x1, z2 - z1), rp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 6), rope); rp.position.set((x1 + x2) / 2, 2.8, (z1 + z2) / 2); rp.rotation.z = Math.PI / 2; rp.rotation.y = -Math.atan2(z2 - z1, x2 - x1); g.add(rp); }
  const petalCols = [0xff4a3a, 0xff7ac8, 0xffd24a, 0xb08aff, 0xff8a2a];
  for (let c = 0; c < 6; c++) { const a = -0.5 + c * 0.22, rr = r - 2.2 - (c % 2) * 0.8, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr + 2;
    for (let f = 0; f < 4; f++) { const fx = cx + (f - 1.5) * 0.7, fz = cz + (f % 2) * 0.5, h = 1.3 + (f % 3) * 0.4; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 5), S(0x2f8a2a, 0.6)); st.position.set(fx, h / 2, fz); g.add(st);
      for (let p = 0; p < 5; p++) { const pa = p / 5 * 6.28, pe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 7, 5), S(petalCols[(c + p % 2 + f) % 5], 0.45)); pe.scale.set(1, 0.4, 1); pe.position.set(fx + Math.cos(pa) * 0.34, h, fz + Math.sin(pa) * 0.34); g.add(pe); }
      const ce = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), S(0xffe070, 0.5)); ce.position.set(fx, h + 0.08, fz); g.add(ce);
      const lf = new THREE.Mesh(leafGeo(), S(0x58c43a, 0.6, { side: THREE.DoubleSide })); lf.position.set(fx, 0.4, fz); lf.scale.setScalar(0.9); lf.rotation.set(-0.4, f * 1.7, 0.5); g.add(lf); } }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 1.6), S(0xc07a38, 0.7)); crate.position.set(r - 3.2, 0.5, -2.4); g.add(crate);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), S(0xe02a2a, 0.35)); b.position.set(r - 3.2 + (i % 3 - 1) * 0.6, 1.1, -2.4 + (Math.floor(i / 3) - 1) * 0.45); g.add(b); }
  return g;
}
