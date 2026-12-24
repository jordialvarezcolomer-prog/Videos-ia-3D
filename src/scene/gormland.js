/**
 * GORM LAND – the country of "The Ogre's Cold" (v3): Gorm (props_gormgiant) lies on his back at the origin and the town
 * lives on him and around him. `gormLand` (golden morning) · `gormWinter` (snow, he still lies there) · `gormRiver`
 * (winter, no town on his belly: he sits up in the river) · `gormDusk` (snowy evening, lit windows).
 *   river x = +330 · square (−150, 40) · church (−190, −60) · bakery (−112, −96) (roof = prop) · mill by his right hand
 *   door in the sole of his left boot (−20, 112) · houses, paths, stairs and lanterns on his chest and belly
 * Thousands of tiny block folk are instanced here; the named villagers are cast by the episode.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { village, forest, mountains, smoke, facade } from './ogrevalley.js';
import { bodyTop } from './gorm_shape.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const put = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const mesh = (g, geo, mat, x, y, z, ry = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
const flat = (g, geo, mat, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.rotation.set(-Math.PI / 2, 0, rz); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const beam = (g, a, b, r, mat) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7), mat); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; g.add(m); return m; };

const KEEP = [[157, 2, 30], [290, 50, 68], [222, 14, 40], [-150, 40, 40], [-190, -60, 18], [-112, -96, 14], [106, 44, 40], [0, 150, 30], [-20, 135, 18]];
const free = (x, z, r = 0) => !(Math.abs(x) < 86 + r && z > -125 - r && z < 128 + r) && Math.abs(x - 330) > 36 + r && !KEEP.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + r);

/** instanced Roblox-style little people; `spots` = [x, y, z, yaw, scale]; they bob and some wave (tick) */
export function folk(spots, seed = 1) {
  const g = new THREE.Group(), R = rng(seed), n = spots.length;
  const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.65 });
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 2, 0.98), mat(), n * 2), torso = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 1), mat(), n);
  const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 2, 0.9).translate(0, -0.8, 0), mat(), n * 2), head = new THREE.InstancedMesh(new RoundedBoxGeometry(1.25, 1.2, 1.2, 1, 0.45), mat(), n);
  const hair = new THREE.InstancedMesh(new THREE.BoxGeometry(1.38, 0.55, 1.34), mat(), n), eyes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.24, 0.06), M(0x1c140e, 0.4), n * 2);
  const shirts = [0xd8473a, 0x2f6fc0, 0x3a9a4a, 0xf0a020, 0x9a4fc0, 0xf2e9da, 0xe86a9a, 0x2fa8a0], pants = [0x3a3f55, 0x6a4a30, 0x444444, 0x2f4a6a], skins = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xb87a4c], hairs = [0x2b1b10, 0x6a4a22, 0xc9a24a, 0x14100c, 0x9a3c1e, 0xd9d9d9];
  const c = new THREE.Color(), pick = (a) => c.set(a[Math.floor(R() * a.length)]);
  const P0 = spots.map(([x, y, z, yaw, s], i) => {
    const sh = pick(shirts).getHex(), pa = pick(pants).getHex(), sk = pick(skins).getHex();
    torso.setColorAt(i, c.set(sh)); arms.setColorAt(i * 2, c.set(sh)); arms.setColorAt(i * 2 + 1, c.set(sh)); legs.setColorAt(i * 2, c.set(pa)); legs.setColorAt(i * 2 + 1, c.set(pa)); head.setColorAt(i, c.set(sk)); hair.setColorAt(i, pick(hairs));
    return { x, y, z, yaw, s: s || 1, ph: R() * 6.28, wave: R() < 0.22 };
  });
  const all = [legs, torso, arms, head, hair, eyes]; all.forEach((m) => { m.castShadow = m === torso || m === legs || m === head; m.receiveShadow = true; m.frustumCulled = false; g.add(m); });
  const base = new THREE.Matrix4(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
  const local = (mesh, k, x, y, z, rq) => mesh.setMatrixAt(k, m4.compose(v.set(x, y, z), rq || q2.identity(), one).premultiply(base));
  g.userData.tick = (t) => {
    P0.forEach((p, i) => {
      const bob = Math.abs(Math.sin(t * 2.6 + p.ph)) * 0.16;
      q.setFromAxisAngle(Y, p.yaw + Math.sin(t * 0.7 + p.ph) * 0.25);
      base.compose(v.set(p.x, p.y + bob * p.s, p.z), q, sc.setScalar(p.s));
      local(legs, i * 2, -0.5, 1, 0); local(legs, i * 2 + 1, 0.5, 1, 0); local(torso, i, 0, 3, 0); local(head, i, 0, 4.62, 0); local(hair, i, 0, 5.25, -0.02); local(eyes, i * 2, -0.26, 4.68, 0.62); local(eyes, i * 2 + 1, 0.26, 4.68, 0.62);
      for (const s of [-1, 1]) { const up = p.wave && s > 0; local(arms, i * 2 + (s > 0 ? 1 : 0), s * 1.48, 3.75, 0, up ? q2.setFromAxisAngle(Z, 2.5 + Math.sin(t * 7 + p.ph) * 0.4) : q2.setFromAxisAngle(X, Math.sin(t * 2.6 + p.ph) * 0.18 * s)); }
    });
    for (const m of all) m.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0);
  return g;
}

function cottage(g, winter, x, y, z, ry, w, h, d, k) {
  const house = new THREE.Group(); put(g, house, x, y, z, ry);
  const walls = ['#f6e2bc', '#fbf1dc', '#eecb9a', '#f3d7c4'], roofs = [0xc8452f, 0x8a4fa8, 0x2f6fc0, 0x2f8a5a, 0xd8802a];
  mesh(house, new THREE.BoxGeometry(w + 1.6, 0.5, d + 1.6), M(0x8a5a30, 0.85, { surface: 'wood' }), 0, -0.05, 0);              // timber deck it stands on
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(house, new THREE.CylinderGeometry(0.22, 0.22, 3.4, 6), M(0x6b4326, 0.85), sx * (w / 2 + 0.5), -1.8, sz * (d / 2 + 0.5));
  mesh(house, new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: facade(walls[k % 4], winter), roughness: 0.85 }), 0, h / 2 + 0.2, 0);
  const roof = mesh(house, new THREE.CylinderGeometry(0.001, 0.76, 1, 4, 1).rotateY(Math.PI / 4), M(winter ? 0xf0f5fd : roofs[k % 5], 0.75), 0, h + 0.2 + h * 0.34, 0); roof.scale.set(w * 1.08, h * 0.68, d * 1.14);
  mesh(house, new THREE.BoxGeometry(0.8, 2, 0.8), M(0x9a5a44, 0.85), w * 0.24, h + h * 0.55, 0);
  return house;
}

/** the town that lives on his chest and belly, with plank walks, lanterns, stairs from the ground and the boot door */
function onHim(g, winter, night) {
  const R = rng(83), wood = M(0x9a6a3a, 0.85, { surface: 'wood' }), rope = M(0x6b5030, 0.9), spots = [];
  for (let k = 0; spots.length < 46 && k < 4000; k++) {
    const x = (R() - 0.5) * 72, z = -34 + R() * 76, y = bodyTop(x, z);
    if (y < 52 || (z < -26 && Math.abs(x) < 24) || Math.abs(x - Math.sin(z * 0.11) * 3) < 6 || Math.abs(z - 8 - Math.sin(x * 0.12) * 3) < 5 || spots.some((s) => Math.hypot(s[0] - x, s[2] - z) < 9.2)) continue;
    spots.push([x, y, z]);
  }
  spots.forEach(([x, y, z], i) => cottage(g, winter, x, y + 1.1, z, Math.atan2(x, z - 70) * 0.5 + (R() - 0.5) * 0.8, 4.6 + R() * 1.6, 3.4 + R() * 1.4, 4.2, i));
  // plank walk down the middle of him and across
  const plank = (x, z, ry) => { const y = bodyTop(x, z); if (y > 0) mesh(g, new THREE.BoxGeometry(4.2, 0.3, 1.5), wood, x, y + 0.9, z, ry, false); };
  for (let z = -22; z < 52; z += 1.9) plank(Math.sin(z * 0.11) * 3, z, 0);
  for (let x = -34; x <= 34; x += 1.9) plank(x, 8 + Math.sin(x * 0.12) * 3, Math.PI / 2);
  // lanterns, bushes, flags
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false });
  for (let i = 0; i < 70; i++) { const x = (R() - 0.5) * 74, z = -30 + R() * 78, y = bodyTop(x, z); if (y < 48) continue; if (i % 2) { mesh(g, new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6), rope, x, y + 1.6, z); mesh(g, new THREE.SphereGeometry(night ? 0.55 : 0.34, 8, 6), glow, x, y + 3.4, z, 0, false); } else mesh(g, new THREE.IcosahedronGeometry(1 + R(), 1), M(winter ? 0xe8f0f8 : 0x4f9a34, 0.9), x, y + 0.8, z); }
  // stairs up both flanks (ground → belly), resting against him
  for (const [side, zc] of [[-1, 10], [1, -8], [-1, 40]]) {
    let x1 = side * 8; while (bodyTop(x1 + side, zc) > 56) x1 += side;
    const top = [x1, bodyTop(x1, zc) + 1, zc], foot = [side * 84, 0, zc + 14], n = 46;
    for (let i = 0; i <= n; i++) { const u = i / n, x = foot[0] + (top[0] - foot[0]) * u, y = foot[1] + (top[1] - foot[1]) * u, z = foot[2] + (top[2] - foot[2]) * u; mesh(g, new THREE.BoxGeometry(2.2, 0.35, 5), wood, x, y, z, 0, i % 3 === 0); if (i % 7 === 0 && y > 3) beam(g, [x, y, z - 2], [x, 0, z - 2], 0.35, wood), beam(g, [x, y, z + 2], [x, 0, z + 2], 0.35, wood); }
    for (const dz of [-2.5, 2.5]) { beam(g, [foot[0], 3, foot[2] + dz], [top[0], top[1] + 3, top[2] + dz], 0.18, rope); for (let i = 0; i <= 14; i++) { const u = i / 14; beam(g, [foot[0] + (top[0] - foot[0]) * u, foot[1] + (top[1] - foot[1]) * u, zc + 14 * (1 - u) + dz], [foot[0] + (top[0] - foot[0]) * u, foot[1] + (top[1] - foot[1]) * u + 3, zc + 14 * (1 - u) + dz], 0.14, wood); } }
  }
  // the way in: an arched door in the sole of his left boot, with its stairs and a sign
  const dx = -20.4, dz = 110.5;
  mesh(g, new RoundedBoxGeometry(12, 17, 1.2, 3, 0.5), M(0x5a3818, 0.8, { surface: 'wood' }), dx, 17, dz);
  mesh(g, new THREE.CircleGeometry(6, 24, 0, Math.PI), M(0x5a3818, 0.8, { surface: 'wood' }), dx, 25.5, dz + 0.65, 0, false);
  mesh(g, new THREE.PlaneGeometry(8, 12), new THREE.MeshBasicMaterial({ color: 0xffb457, toneMapped: false }), dx, 15.5, dz + 0.66, 0, false);
  for (const s of [-1, 1]) { mesh(g, new THREE.BoxGeometry(1.4, 14, 1), wood, dx + s * 4.6, 16, dz + 0.9); mesh(g, new THREE.SphereGeometry(0.9, 10, 8), glow, dx + s * 6.6, 20, dz + 1.4, 0, false); }
  for (let i = 0; i < 16; i++) mesh(g, new THREE.BoxGeometry(11, 0.6, 2.2), wood, dx, 9.3 - i * 0.6, dz + 1.8 + i * 1.7);
  put(g, P.nameSign({ text: 'THIS WAY IN', w: 11, h: 2.6, post: false }), dx, 30.5, dz + 1.3);
  return spots;
}

function build({ winter = false, belly = true, night = false } = {}) {
  const g = new THREE.Group(), R = rng(31), ticks = [];
  const grass = cv(512, 512, (x, W, H) => { x.fillStyle = winter ? '#eaf1fb' : '#74b83c'; x.fillRect(0, 0, W, H); const r = rng(5), cols = winter ? ['rgba(185,205,238,.35)', 'rgba(255,255,255,.8)'] : ['rgba(50,115,25,.32)', 'rgba(185,220,80,.3)', 'rgba(235,220,80,.2)']; for (let i = 0; i < 2600; i++) { x.fillStyle = cols[i % cols.length]; x.beginPath(); x.ellipse(r() * W, r() * H, 1 + r() * 9, 1 + r() * 6, r() * 3, 0, 7); x.fill(); } });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(70, 70);
  flat(g, new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }), 0, -0.1, 0);
  const road = M(winter ? 0xcfd6e2 : 0xd9b778, 0.95, { surface: 'stone', repeat: 8 });
  flat(g, new THREE.CircleGeometry(36, 48), M(winter ? 0xbfc8d8 : 0xc9ad84, 0.9, { surface: 'stone', repeat: 10 }), -150, 0.2, 40);
  for (const [x, z, w, l, rz] of [[-150, 330, 12, 560, 0], [-430, 40, 12, 540, Math.PI / 2], [-90, 46, 10, 90, Math.PI / 2], [-150, -300, 11, 420, 0.3], [40, 330, 11, 400, -0.35], [210, -40, 10, 220, Math.PI / 2], [-330, -210, 9, 360, 0.95], [-20, 210, 9, 190, 0]]) flat(g, new THREE.PlaneGeometry(w, l), road, x, 0.25, z, rz);
  flat(g, new THREE.PlaneGeometry(56, 3000), new THREE.MeshPhysicalMaterial({ color: winter ? 0x4f8cbc : 0x23a0e0, roughness: 0.05, metalness: 0.15, clearcoat: 1 }), 330, 0.3, 0);
  for (let i = 0; i < 300; i++) { const z = -900 + i * 6 + R() * 3; for (const sx of [-1, 1]) put(g, P.rock({ size: 1.4 + R() * 1.6, color: winter ? 0xc6ccd6 : 0x9a9080, seed: (i % 20) + sx }), 330 + sx * (29 + R() * 2), 0.6, z); }
  for (const bz of [-160, 130]) for (let i = 0; i < 15; i++) mesh(g, new THREE.BoxGeometry(4.6, 1.2, 14), M(0xb9ad98, 0.9, { surface: 'stone' }), 297 + i * 4.7, 0.8 + Math.sin((i / 14) * Math.PI) * 7, bz);
  const spots = village(g, winter, 1500, 17, [95, 430], free);
  village(g, winter, 1900, 23, [430, 900], free);
  forest(g, winter, 41, free, 5200, [110, 360], 1); forest(g, winter, 43, free, 5600, [430, 620], 0); mountains(g, winter, 1080, 2.6); smoke(g, spots, 71); ticks.push(g.userData.tick);
  // patchwork fields
  const cols = winter ? ['#e3eaf6', '#d6e0f0', '#eef3fb'] : ['#e8c446', '#93c440', '#c9a03a', '#6cab34', '#dcd656', '#ab7a3c'];
  const texs = cols.map((col) => cv(128, 128, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(70,45,10,.3)'; c.lineWidth = 4; for (let y = 4; y < H; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }));
  for (let i = 0; i < 230; i++) { const a = R() * 6.28, d = 210 + R() * 620, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z, 30)) continue; flat(g, new THREE.PlaneGeometry(36 + R() * 50, 28 + R() * 46), new THREE.MeshStandardMaterial({ map: texs[i % texs.length], roughness: 1 }), x, 0.35 + (i % 7) * 0.02, z, R() * 3.14); }
  // landmarks: church, bakery walls, market square, near houses along both flanks
  const stone = M(0xdccfb2, 0.85, { surface: 'stone', repeat: 4 }), slate = M(winter ? 0xe8eef8 : 0x3f567c, 0.7, { surface: 'stone' });
  const [cx, cz] = [-190, -60]; mesh(g, new THREE.BoxGeometry(13, 34, 13), stone, cx, 17, cz); mesh(g, new THREE.ConeGeometry(10.2, 20, 4), slate, cx, 44, cz, Math.PI / 4); mesh(g, new THREE.BoxGeometry(18, 16, 30), stone, cx, 8, cz - 20); const nave = mesh(g, new THREE.CylinderGeometry(0.01, 14, 9, 4), slate, cx, 20.4, cz - 20, Math.PI / 4); nave.scale.z = 1.6;
  const clock = mesh(g, new THREE.CircleGeometry(3.2, 28), M(0xfff6dc, 0.4), cx, 27, cz + 6.6, 0, false); mesh(g, new THREE.BoxGeometry(0.4, 2.4, 0.2), M(0x222222, 0.5), cx, 28, cz + 6.75); mesh(g, new THREE.BoxGeometry(1.8, 0.4, 0.2), M(0x222222, 0.5), cx + 0.7, 27, cz + 6.75); clock.receiveShadow = false;
  const [bx, bz] = [-112, -96]; mesh(g, new THREE.BoxGeometry(14, 10, 12), M(0xf2c98a, 0.85, { surface: 'brick', repeat: 2 }), bx, 5, bz); mesh(g, new THREE.BoxGeometry(3.6, 6, 0.3), M(0x6b4326, 0.8, { surface: 'wood' }), bx, 3, bz + 6.1); for (const sx of [-4.8, 4.8]) mesh(g, new THREE.BoxGeometry(3, 3, 0.3), M(0x9fd4ff, 0.15), bx + sx, 5.6, bz + 6.1); put(g, P.nameSign({ text: 'BAKERY', w: 8, h: 2, post: false }), bx, 7.8, bz + 6.3);
  const goods = [0xe23b3b, 0xf59a1c, 0x6ab82e, 0xf2d23a, 0x9a4fc0];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28, x = -150 + Math.cos(a) * 29, z = 40 + Math.sin(a) * 29, s = new THREE.Group(); put(g, s, x, 0, z, -a - Math.PI / 2); mesh(s, new RoundedBoxGeometry(7, 2.4, 3.2, 2, 0.2), M(0x9a6a3a, 0.85, { surface: 'wood' }), 0, 1.2, 0); for (const sx of [-3.2, 3.2]) mesh(s, new THREE.CylinderGeometry(0.16, 0.16, 6, 8), M(0x6b4326, 0.85), sx, 3, 1.4); for (let k = 0; k < 9; k++) { const aw = mesh(s, new THREE.BoxGeometry(0.85, 0.2, 4.6), M(k % 2 ? 0xfff6e6 : [0xd8333a, 0x2f6fd0, 0xf0a020, 0x3a9a4a][i % 4], 0.8), -3.4 + k * 0.85, 6, 0.2); aw.rotation.x = 0.22; } for (let k = 0; k < 18; k++) mesh(s, new THREE.SphereGeometry(0.4, 8, 6), M(goods[k % 5], 0.5), -2.7 + (k % 9) * 0.68, 2.8, -0.6 + Math.floor(k / 9) * 0.8, 0, false); }
  const walls = [0xf4dfb8, 0xf7ead0, 0xe9c9a0, 0xfaf0dc], roofs = [0xc4452f, 0x8a4fa8, 0x2f6fc0, 0x3a8a58, 0xd07a2a];
  for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1, x = side * (94 + R() * 24), z = -130 + (i / 46) * 280 + R() * 8; if (KEEP.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr * 0.8)) continue; put(g, P.house({ w: 9 + (i % 3), h: 7 + (i % 4), d: 9, color: walls[i % 4], roof: winter ? 0xe8eef8 : roofs[i % 5], seed: i + 3, wall: 'stucco' }), x, 0, z, -side * 1.57 + (R() - 0.5) * 0.5); }
  for (const [x, z] of [[-90, 70], [92, -40], [96, 90], [-40, 140], [30, 135]]) put(g, P.hayBale({ r: 3, len: 4.6 }), x, 2.4, z, R() * 3);
  // the haystack the mayor lands in: a dome of straw
  { const hay = new THREE.Group(); put(g, hay, -96, 0, -60); const straw = M(0xe2b84a, 0.95, { surface: 'fabric', repeat: 3 }), tip = M(0xf2d272, 0.9);
    mesh(hay, new THREE.SphereGeometry(6, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), straw, 0, 0, 0).scale.y = 0.85;
    const n = 520, st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 4), tip, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) { const a = R() * 6.28, h = R(), rr = Math.sqrt(1 - h * h) * 6; v.set(Math.cos(a) * rr, h * 5.1, Math.sin(a) * rr); q.setFromUnitVectors(up, new THREE.Vector3(v.x + (R() - 0.5) * 5, v.y + (R() - 0.5) * 5, v.z + (R() - 0.5) * 5).normalize()); st.setMatrixAt(i, m4.compose(v, q, one)); }
    st.castShadow = true; hay.add(st); }
  if (belly) onHim(g, winter, night);
  // the tiny people: square, lanes beside him, and on his belly
  const people = [];
  const crowd = (n, x0, x1, z0, z1, k = 1) => { for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (Math.abs(x) < 80 && z > -112 && z < 112) continue; if (Math.hypot(x + 96, z + 60) < 17 || Math.hypot(x - 130, z - 24) < 24) continue; people.push([x, 0, z, R() * 6.28, k]); } };
  crowd(230, -180, -120, 14, 68); crowd(320, -132, -84, -130, 150); crowd(300, 84, 130, -130, 150); crowd(260, -90, 90, 116, 200); crowd(500, -340, 260, -260, 320);
  if (belly) for (let i = 0; i < 420; i++) { const x = (R() - 0.5) * 80, z = -32 + R() * 84, y = bodyTop(x, z); if (y > 46) people.push([x, y + 0.7, z, R() * 6.28, 0.62]); }
  const f = folk(people, 9); g.add(f); ticks.push(f.userData.tick);
  // clouds (some low, level with his nose) and birds
  for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = 260 + R() * 800; put(g, P.cloud({ size: 22 + R() * 30, seed: 90 + i, color: winter ? 0xe4ebf6 : 0xffffff }), Math.cos(a) * (d + 260), 240 + R() * 220, Math.sin(a) * (d + 260)); }
  if (!winter) for (let i = 0; i < 4; i++) { const b = P.birdFlock({ count: 9, radius: 45, speed: 0.11, seed: i + 2 }); put(g, b, [-90, 110, -40, 60][i], 100 + i * 14, [-40, 20, 90, -120][i]); ticks.push(b.userData.tick); }
  return {
    group: g, lighting: night ? 'giantDusk' : winter ? 'giantWinter' : 'giantGold', lens: 'epic', ground: 0, spots: { square: [-150, 40] }, far: 3200,
    cameraBounds: { x: [-1500, 1500], z: [-1500, 1500] }, shadow: { auto: true, map: 2048 }, post: { ao: 1.6, grade: true },
    update: (t) => ticks.forEach((k) => k?.(t)),
  };
}

export const GORMLAND_ENVIRONMENTS = {
  gormLand: () => build({}), gormWinter: () => build({ winter: true }), gormRiver: () => build({ winter: true, belly: false }), gormDusk: () => build({ winter: true, night: true }),
};
