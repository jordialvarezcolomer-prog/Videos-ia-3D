/**
 * OGRE VALLEY – the big village of "The Ogre's Cold": `ogreValley` (golden morning) and `ogreWinter`.
 * Gorm sleeps on his side along x (head at −x) around z = −26, his face toward +z, on the meadow behind the square.
 *   square (0, 0) r 24 · scaffold at his mouth (−12, −9) · bakery (−40, 8) (roof = prop) · church (46, −42) · river x = +92
 * Hundreds of instanced houses in districts, thousands of trees, patchwork fields, roads, market, mountains with snow caps,
 * chimney smoke. Big sets need a wide shadow map (returned as `shadow`).
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const put = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const mesh = (g, geo, mat, x, y, z, ry = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
const flat = (g, geo, mat, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.rotation.set(-Math.PI / 2, 0, rz); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export const SPOTS = { square: [0, 0], scaffold: [-12, -9], bakery: [-40, 8], church: [46, -42], river: [92, -14], hay: [34, 26] };

// places where no scattered house or tree may stand (x, z, radius)
const KEEP = [[0, 4, 34], [-14, -26, 24], [14, -26, 24], [-34, -24, 16], [30, -26, 16], [-40, 8, 12], [46, -42, 12], [92, -14, 30], [0, 52, 26], [-6, -12, 18]];
const free = (x, z, r = 0) => !KEEP.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + r) && Math.abs(x - 92) > 18;

export function facade(wall, winter) {
  return cv(256, 256, (x, W, H) => {
    x.fillStyle = wall; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(90,55,30,.85)'; for (const xx of [0, W / 2 - 5, W - 10]) x.fillRect(xx, 0, 10, H); x.fillRect(0, H * 0.46, W, 10); x.fillRect(0, 0, W, 10);
    const win = (wx, wy) => { x.fillStyle = '#6b4326'; x.fillRect(wx - 6, wy - 6, 66, 66); x.fillStyle = winter ? '#ffd27a' : '#7fc4ee'; x.fillRect(wx, wy, 54, 54); x.strokeStyle = '#fff6e0'; x.lineWidth = 6; x.strokeRect(wx, wy, 54, 54); x.beginPath(); x.moveTo(wx + 27, wy); x.lineTo(wx + 27, wy + 54); x.moveTo(wx, wy + 27); x.lineTo(wx + 54, wy + 27); x.stroke(); };
    win(38, 40); win(166, 40); win(166, 160);
    x.fillStyle = '#5a3418'; x.fillRect(44, 150, 56, 106); x.fillStyle = '#e0b84a'; x.beginPath(); x.arc(88, 205, 5, 0, 7); x.fill();
  });
}

/** instanced half-timbered houses: body with a painted facade, pitched roof, chimney */
export function village(g, winter, count, seed, ring, isFree = free) {
  const R = rng(seed), walls = ['#f6e2bc', '#fbf1dc', '#eecb9a', '#f3d7c4'], roofs = winter ? [0xf2f6fd, 0xe4ecf8, 0xd5e2f4] : [0xc8452f, 0xb23a2a, 0x8a4fa8, 0x2f6fc0, 0x2f8a5a, 0xd8802a];
  const spots = [];
  for (let k = 0; spots.length < count && k < count * 30; k++) {
    const a = R() * 6.2832, d = ring[0] + Math.sqrt(R()) * (ring[1] - ring[0]), x = Math.cos(a) * d, z = Math.sin(a) * d - 20;
    if (!isFree(x, z, 5) || (isFree === free && z > 34 && Math.abs(x) < 36 + (z - 34) * 0.6) || spots.some((s) => (s[0] - x) ** 2 + (s[1] - z) ** 2 < 90)) continue;
    spots.push([x, z, Math.atan2(-x, -z) + (R() - 0.5) * 1.1, 6 + R() * 3, 4.5 + R() * 3, 5.5 + R() * 2]);
  }
  const body = new THREE.BoxGeometry(1, 1, 1), roofGeo = new THREE.CylinderGeometry(0.001, 0.76, 1, 4, 1).rotateY(Math.PI / 4), chim = new THREE.BoxGeometry(1, 1, 1);
  const groups = walls.map((w) => spots.filter((_, i) => i % walls.length === walls.indexOf(w)));
  const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const roofM = new THREE.InstancedMesh(roofGeo, new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true }), spots.length), chimM = new THREE.InstancedMesh(chim, M(0x9a5a44, 0.85), spots.length);
  let n = 0;
  groups.forEach((list, wi) => {
    const im = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ map: facade(walls[wi], winter), roughness: 0.85 }), list.length);
    list.forEach(([x, z, ry, w, h, d], i) => {
      q.setFromAxisAngle(up, ry);
      im.setMatrixAt(i, m4.compose(v.set(x, h / 2, z), q, sc.set(w, h, d)));
      roofM.setMatrixAt(n, m4.compose(v.set(x, h + h * 0.34, z), q, sc.set(w * 1.02, h * 0.68, d * 1.08)));
      roofM.setColorAt(n, col.set(roofs[Math.floor(R() * roofs.length)]));
      chimM.setMatrixAt(n, m4.compose(v.set(x + Math.cos(ry) * w * 0.22, h + h * 0.55, z - Math.sin(ry) * w * 0.22), q, sc.set(0.9, 2.2, 0.9)));
      n++;
    });
    im.castShadow = im.receiveShadow = true; g.add(im);
  });
  for (const im of [roofM, chimM]) { im.castShadow = im.receiveShadow = true; g.add(im); }
  return spots;
}

export function forest(g, winter, seed, isFree = free, N = 4200, reach = [74, 330], detail = 1) {
  const R = rng(seed), pts = [];
  for (let k = 0; pts.length < N && k < N * 6; k++) {
    // clumps: pick a clump centre, then scatter inside it
    const a = R() * 6.2832, d = reach[0] + Math.pow(R(), 0.7) * reach[1], cx = Math.cos(a) * d, cz = Math.sin(a) * d - 20;
    for (let j = 0; j < 14 && pts.length < N; j++) { const x = cx + (R() - 0.5) * 30, z = cz + (R() - 0.5) * 30; if (isFree(x, z, 3) && !(isFree === free && z > 30 && Math.abs(x) < 40 + (z - 30) * 0.6)) pts.push([x, z, 0.75 + R() * 0.8, R()]); }
  }
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.55, 2.6, 6), M(0x6e4424, 0.9), N);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, detail), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), N);
  const pine = new THREE.InstancedMesh(new THREE.ConeGeometry(2.4, 6.2, 8), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), N);
  const tip = new THREE.InstancedMesh(new THREE.ConeGeometry(1.75, 4.2, 8), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), N);
  const greens = winter ? [0x4d7564, 0x5a8270, 0x6d9684] : [0x2f7d30, 0x3f9a34, 0x55ab38, 0x2c6b34], autumn = winter ? [0xdfe8f2, 0xcfdbe8] : [0xe0902a, 0xf0b432, 0xcc5a28, 0x8fb93a];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  let nc = 0, np = 0;
  pts.forEach(([x, z, k, r], i) => {
    trunk.setMatrixAt(i, m4.compose(v.set(x, 1.2 * k, z), q, s.setScalar(k)));
    if (r < 0.55) { pine.setMatrixAt(np, m4.compose(v.set(x, 4.8 * k, z), q, s.setScalar(k))); pine.setColorAt(np, c.set(greens[Math.floor(r * 97) % greens.length])); tip.setMatrixAt(np, m4.compose(v.set(x, 7.2 * k, z), q, s.setScalar(k))); tip.setColorAt(np, winter ? c.set(0xf0f5fc) : c.set(greens[Math.floor(r * 53) % greens.length]).offsetHSL(0, 0, 0.05)); np++; }
    else { crown.setMatrixAt(nc, m4.compose(v.set(x, 4.4 * k, z), q, s.set(k, k * 1.12, k))); crown.setColorAt(nc, c.set(r > 0.82 ? autumn[Math.floor(r * 71) % autumn.length] : greens[Math.floor(r * 31) % greens.length])); nc++; }
  });
  crown.count = nc; pine.count = np; tip.count = np; trunk.count = pts.length;
  for (const im of [trunk, crown, pine, tip]) { im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); }
}

export function mountains(g, winter, ring = 470, k = 1) {
  const R = rng(91);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.2832 + R() * 0.15, d = ring + R() * 90 * k, h = (80 + R() * 110) * k, r = (75 + R() * 55) * k;
    const geo = new THREE.ConeGeometry(r, h, 11, 8), pos = geo.attributes.position, cols = [], c = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k) / h + 0.5, n = Math.sin(pos.getX(k) * 0.11 + i) * Math.cos(pos.getZ(k) * 0.13);
      pos.setX(k, pos.getX(k) * (1 + n * 0.16)); pos.setZ(k, pos.getZ(k) * (1 + n * 0.16));
      if (y > 0.66 + n * 0.08 || (winter && y > 0.3 + n * 0.1)) c.set(0xf4f8ff); else c.set(winter ? 0x8ea4c4 : y > 0.4 ? 0x6f7f9a : 0x4f8a50);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    mesh(g, geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d - 30, 0, false);
  }
}

function fields(g, winter) {
  const R = rng(57), cols = winter ? [0xe6edf7, 0xdae4f1, 0xf2f6fc] : [0xe4c24a, 0x8fbf3e, 0xc7a23c, 0x6faa36, 0xd8d05a, 0xa8763c];
  for (let i = 0; i < 70; i++) {
    const a = R() * 6.2832, d = 110 + R() * 230, x = Math.cos(a) * d, z = Math.sin(a) * d - 20; if (!free(x, z, 14)) continue;
    const w = 18 + R() * 26, l = 14 + R() * 24, rz = R() * 3.14;
    const tex = cv(128, 128, (c, W, H) => { c.fillStyle = '#' + new THREE.Color(cols[i % cols.length]).getHexString(); c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(70,45,10,.28)'; c.lineWidth = 4; for (let y = 4; y < H; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } });
    flat(g, new THREE.PlaneGeometry(w, l), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }), x, 0.08 + (i % 5) * 0.012, z, rz);
  }
}

function market(g, winter) {
  const R = rng(63), wood = M(0x9a6a3a, 0.85, { surface: 'wood' }), goods = [0xe23b3b, 0xf59a1c, 0x6ab82e, 0xf2d23a, 0x9a4fc0];
  // striped stalls, carts, sacks and crates around the square
  for (const [x, z, ry, c] of [[-28, 6, 0.9, 0xd8333a], [-25, 18, 1.2, 0x2f6fd0], [27, 0, -1.0, 0xf0a020], [26, 14, -1.3, 0x3a9a4a], [-22, -8, 0.4, 0x9a4fc0], [22, -10, -0.5, 0xd8333a]]) {
    const s = new THREE.Group(); put(g, s, x, 0, z, ry);
    mesh(s, new RoundedBoxGeometry(6, 2.2, 3, 2, 0.2), wood, 0, 1.1, 0);
    for (const sx of [-2.8, 2.8]) for (const sz of [-1.3, 1.3]) mesh(s, new THREE.CylinderGeometry(0.14, 0.14, 5.4, 8), wood, sx, 2.7, sz);
    for (let i = 0; i < 8; i++) { const a = mesh(s, new THREE.BoxGeometry(0.85, 0.2, 4), M(i % 2 ? 0xfff6e6 : c, 0.8, { surface: 'fabric' }), -2.98 + i * 0.85, 5.55, 0.2); a.rotation.x = 0.22; }
    for (let i = 0; i < 26; i++) mesh(s, new THREE.SphereGeometry(0.34, 10, 8), M(goods[i % goods.length], 0.5), -2.5 + (i % 9) * 0.62, 2.45 + (i > 17 ? 0.4 : 0), -0.7 + Math.floor(i / 9) * 0.6);
  }
  for (let i = 0; i < 46; i++) {
    const a = R() * 6.2832, d = 25 + R() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 24 && Math.abs(x) < 16) continue;
    if (i % 3 === 0) put(g, P.crate({ size: 1.2 + R() * 0.8 }), x, 0, z, R() * 3);
    else if (i % 3 === 1) { const sack = mesh(g, new THREE.SphereGeometry(1, 14, 10), M(0xd9c49a, 0.95, { surface: 'fabric' }), x, 0.9, z, R()); sack.scale.set(0.9, 1.1, 0.8); }
    else mesh(g, new THREE.CylinderGeometry(0.8, 0.8, 1.8, 14), wood, x, 0.9, z);
  }
  // the scaffold by his mouth: deck, posts, braces, ladder
  const [sx, sz] = SPOTS.scaffold, sg = new THREE.Group(); put(g, sg, sx, 0, sz);
  mesh(sg, new THREE.BoxGeometry(13, 0.6, 8), wood, 0, 6.2, 0);
  for (const x of [-6, 0, 6]) for (const z of [-3.6, 3.6]) mesh(sg, new THREE.CylinderGeometry(0.28, 0.32, 6.2, 8), wood, x, 3.1, z);
  for (const x of [-3, 3]) { const b = mesh(sg, new THREE.BoxGeometry(8, 0.25, 0.25), wood, x, 3.1, 3.7); b.rotation.z = x > 0 ? 0.72 : -0.72; }
  for (const x of [7.2, 8.8]) { const r = mesh(sg, new THREE.BoxGeometry(0.22, 8.2, 0.22), wood, x, 3.6, 3.2); r.rotation.z = 0.12; }
  for (let i = 0; i < 9; i++) mesh(sg, new THREE.BoxGeometry(1.7, 0.18, 0.22), wood, 8.4 - i * 0.1, 0.6 + i * 0.75, 3.2);
}

export function smoke(g, spots, seed) {
  const R = rng(seed), tex = cv(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const puffs = [];
  spots.filter((_, i) => i % 9 === 0).slice(0, 36).forEach(([x, z, , , h]) => { for (let k = 0; k < 4; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.4 })); g.add(s); puffs.push({ s, x, z, y: h * 1.9, ph: k / 4 + R() * 0.1 }); } });
  const tick = (t) => puffs.forEach((p) => { const u = (t * 0.14 + p.ph) % 1; p.s.position.set(p.x + u * 4, p.y + u * 9, p.z); p.s.scale.setScalar(1 + u * 4); p.s.material.opacity = 0.45 * (1 - u); });
  tick(0); g.userData.tick = tick;
}

function build(winter) {
  const g = new THREE.Group(), R = rng(31);
  const grass = cv(512, 512, (x, W, H) => { x.fillStyle = winter ? '#eef3fb' : '#72b23f'; x.fillRect(0, 0, W, H); const r = rng(5), cols = winter ? ['rgba(190,210,240,.35)', 'rgba(255,255,255,.8)'] : ['rgba(60,120,30,.3)', 'rgba(170,210,80,.3)', 'rgba(230,220,90,.18)']; for (let i = 0; i < 2600; i++) { x.fillStyle = cols[i % cols.length]; x.beginPath(); x.ellipse(r() * W, r() * H, 1 + r() * 9, 1 + r() * 6, r() * 3, 0, 7); x.fill(); } });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(36, 36);
  flat(g, new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }), 0, -0.05, 0);
  flat(g, new THREE.CircleGeometry(24, 64), M(winter ? 0xc3cbd8 : 0xc4ac86, 0.9, { surface: 'stone', repeat: 8 }), 0, 0.05, 0);
  const road = M(winter ? 0xd5dbe6 : 0xcfae78, 0.95, { surface: 'stone', repeat: 6 });
  for (const [x, z, w, l, rz] of [[0, 90, 9, 140, 0], [-80, 6, 7, 120, Math.PI / 2], [50, 14, 7, 62, Math.PI / 2], [-58, -70, 6, 130, 0.7], [44, -84, 6, 120, -0.55], [150, -14, 8, 96, Math.PI / 2]]) flat(g, new THREE.PlaneGeometry(w, l), road, x, 0.1, z, rz);
  // river, banks, a stone bridge
  flat(g, new THREE.PlaneGeometry(28, 900), new THREE.MeshPhysicalMaterial({ color: winter ? 0x5f9cc4 : 0x2b9ed6, roughness: 0.06, metalness: 0.15, clearcoat: 1 }), 92, 0.14, 0);
  for (let i = 0; i < 130; i++) { const z = -230 + i * 3.6 + R() * 2; for (const sx of [-1, 1]) put(g, P.rock({ size: 0.8 + R() * 1.1, color: winter ? 0xc6ccd6 : 0x9a9080, seed: i + sx }), 92 + sx * (14.5 + R()), 0.3, z); }
  for (let i = 0; i < 11; i++) mesh(g, new THREE.BoxGeometry(3.4, 0.9, 9), M(0xb9ad98, 0.9, { surface: 'stone' }), 76.5 + i * 3.1, 0.6 + Math.sin((i / 10) * Math.PI) * 3.4, 44);
  const spots = village(g, winter, 520, 17, [44, 235]);
  village(g, winter, 130, 23, [250, 340]);
  forest(g, winter, 41); fields(g, winter); mountains(g, winter); market(g, winter); smoke(g, spots, 71);
  // church with tower, spire and clock
  const [cx, cz] = SPOTS.church, stone = M(0xdccfb2, 0.85, { surface: 'stone', repeat: 4 }), slate = M(winter ? 0xe8eef8 : 0x3f567c, 0.7, { surface: 'stone' });
  const bx = (w, h, d, x, y, z, m) => mesh(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  bx(10, 24, 10, cx, 12, cz, stone); mesh(g, new THREE.ConeGeometry(7.8, 15, 4), slate, cx, 31.5, cz, Math.PI / 4); bx(14, 12, 22, cx, 6, cz - 15, stone); const nave = mesh(g, new THREE.CylinderGeometry(0.01, 10.6, 7, 4), slate, cx, 15.4, cz - 15, Math.PI / 4); nave.scale.z = 1.6;
  const clock = new THREE.Mesh(new THREE.CircleGeometry(2.4, 28), M(0xfff6dc, 0.4)); clock.position.set(cx, 19, cz + 5.05); g.add(clock); bx(0.3, 1.8, 0.1, cx, 19.7, cz + 5.15, M(0x222222, 0.5)); bx(1.3, 0.3, 0.1, cx + 0.5, 19, cz + 5.15, M(0x222222, 0.5));
  for (const y of [6, 11]) for (const sx of [-2.6, 2.6]) bx(1.6, 3, 0.2, cx + sx, y, cz + 5.05, M(0x5a86c8, 0.2));
  // bakery walls (its roof is a prop) and sign
  const [kx, kz] = SPOTS.bakery; mesh(g, new THREE.BoxGeometry(13, 9, 11), M(0xf2c98a, 0.85, { surface: 'brick', repeat: 2 }), kx, 4.5, kz); bx(3.4, 5.6, 0.3, kx, 2.8, kz + 5.6, M(0x6b4326, 0.8, { surface: 'wood' })); for (const sx of [-4.4, 4.4]) bx(2.8, 2.8, 0.3, kx + sx, 5, kz + 5.6, M(0x9fd4ff, 0.15));
  put(g, P.nameSign({ text: 'BAKERY', w: 7, h: 1.8, post: false }), kx, 6.9, kz + 5.8);
  // near houses (full detail) framing the square
  const walls = [0xf4dfb8, 0xf7ead0, 0xe9c9a0, 0xfaf0dc], roofs = [0xc4452f, 0x8a4fa8, 0x2f6fc0, 0x3a8a58, 0xd07a2a];
  [[-44, 24, 1.4], [-50, 40, 1.6], [-54, -6, 1.1], [42, 6, -1.4], [46, 24, -1.6], [54, -10, -1.2], [-62, -30, 0.7], [66, -38, -0.8], [40, 44, -1.9], [-42, 58, 1.9], [62, 14, -1.5], [-66, 12, 1.5]].forEach(([x, z, ry], i) => put(g, P.house({ w: 9 + (i % 3), h: 7 + (i % 4), d: 9, color: walls[i % 4], roof: winter ? 0xe8eef8 : roofs[i % 5], seed: i + 3, wall: 'stucco' }), x, 0, z, ry));
  const [hx, hz] = SPOTS.hay; put(g, P.hayBale({ r: 2.1, len: 3.4 }), hx, 1.7, hz, 1.35); put(g, P.hayBale({ r: 1.5, len: 2.4 }), hx + 4.5, 1.2, hz - 2, 1.0);
  for (let i = 0; i < 16; i++) { const x = -20 - R() * 14, z = -36 + R() * 10; put(g, P.hayBale({ r: 1.6 + R(), len: 2.6 }), x, 1.2 + R() * 1.4, z, R() * 3); }   // the straw pillow
  for (let i = 0; i < 28; i++) { const a = R() * 6.2832, d = 120 + R() * 180; put(g, P.cloud({ size: 13 + R() * 14, seed: 90 + i, color: winter ? 0xe2e9f4 : 0xffffff }), Math.cos(a) * d * 1.5, 95 + R() * 75, Math.sin(a) * d * 1.5); }
  for (const [x, z, ry] of [[-17, 27, 0], [17, 27, 0], [-13, 40, 1.57], [13, 40, 1.57], [-13, 56, 1.57], [13, 56, 1.57]]) put(g, P.fence({ length: 13, height: 1.6 }), x, 0, z, ry);
  for (const z of [30, 52]) g.add(P.bunting({ a: [-14, 11, z], b: [14, 11, z], sag: 1.6, n: 18, seed: z }));
  return {
    group: g, lighting: winter ? 'ogreWinter' : 'ogreGold', lens: 'epic', ground: 0, spots: { square: [0, 0] },
    cameraBounds: { x: [-400, 400], z: [-400, 400] }, shadow: { size: 105, map: 4096, far: 520, dist: 2.4 },
    update: (t) => g.userData.tick(t),
  };
}

export const OGRE_ENVIRONMENTS = { ogreValley: () => build(false), ogreWinter: () => build(true) };
