/**
 * GORM LAND – the country of "The Ogre's Cold": the giant (props_giant) lies at the origin and a whole town has grown
 * around him. No house ever stands on him; its people live their days on his skin (ladders, work, walks).
 * `gormHook` (opening, nobody on him) · `gormLand` · `gormWinter` · `gormRiver` (he sits in a river) · `gormDusk`.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { village, forest, mountains, smoke, facade } from './ogrevalley.js';
import { bodyTop } from './giant_shape.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const put = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const mesh = (g, geo, mat, x, y, z, ry = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
const flat = (g, geo, mat, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.rotation.set(-Math.PI / 2, 0, rz); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const beam = (g, a, b, r, mat) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7), mat); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; g.add(m); return m; };

const KEEP = [[-190, -200, 18], [-80, -110, 15], [-58, -158, 13], [-120, 20, 40], [-72, 128, 13], [72, 135, 40]];
const RIVER_Z = 58, RIVER_W = 40;                          // the river he sits in runs east–west under his legs
/** is there room for something of radius r on the ground at (x, z)? (never on him: tested against his real outline) */
function freeFor(pose) {
  return (x, z, r = 0) => {
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (bodyTop(x + dx * (r + 3), z + dz * (r + 3), pose) > -1e8) return false;
    if (bodyTop(x, z, 'lie') > -1e8 && pose === 'lie') return false;
    if (Math.abs(x - 430) < 36 + r) return false;
    if (pose === 'sit' && Math.abs(z - RIVER_Z) < RIVER_W + 8 + r) return false;
    return !KEEP.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + r);
  };
}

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

/** wooden ladders leaning on him, so the town can go up onto its neighbour */
function ladders(g, list, pose) {
  const wood = M(0x9a6a3a, 0.85, { surface: 'wood' });
  for (const [side, z] of list) {
    let x = side * 130; while (bodyTop(x - side * 2, z, pose) === -Infinity && Math.abs(x) > 4) x -= side * 2;
    const edge = x - side * 6, top = bodyTop(edge, z, pose); if (!(top > 4)) continue;
    const foot = [x + side * (6 + top * 0.45), 0, z], head = [edge, top + 2.5, z];
    for (const dz of [-1.6, 1.6]) beam(g, [foot[0], foot[1], z + dz], [head[0], head[1], z + dz], 0.3, wood);
    const n = Math.round(Math.hypot(foot[0] - head[0], head[1]) / 2.1);
    for (let i = 1; i < n; i++) { const u = i / n; beam(g, [foot[0] + (head[0] - foot[0]) * u, head[1] * u, z - 1.6], [foot[0] + (head[0] - foot[0]) * u, head[1] * u, z + 1.6], 0.17, wood); }
  }
}

/** the little people who live their days on his skin */
function onSkin(spots, R, pose, count, box) {
  const [x0, x1, z0, z1] = box;
  for (let i = 0, n = 0; n < count && i < count * 30; i++) {
    const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), y = bodyTop(x, z, pose);
    if (!(y > 6) || Math.abs(bodyTop(x + 2.5, z, pose) - y) > 2.2 || Math.abs(bodyTop(x, z + 2.5, pose) - y) > 2.2) continue;   // only where one can stand
    spots.push([x, y - 0.15, z, R() * 6.28, 0.78]); n++;
  }
}

function build({ winter = false, skin = true, night = false, pose = 'lie' } = {}) {
  const g = new THREE.Group(), R = rng(31), ticks = [], free = freeFor(pose);
  const grass = cv(512, 512, (x, W, H) => { x.fillStyle = winter ? '#eaf1fb' : '#74b83c'; x.fillRect(0, 0, W, H); const r = rng(5), cols = winter ? ['rgba(185,205,238,.35)', 'rgba(255,255,255,.8)'] : ['rgba(50,115,25,.32)', 'rgba(185,220,80,.3)', 'rgba(235,220,80,.2)']; for (let i = 0; i < 2600; i++) { x.fillStyle = cols[i % cols.length]; x.beginPath(); x.ellipse(r() * W, r() * H, 1 + r() * 9, 1 + r() * 6, r() * 3, 0, 7); x.fill(); } });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(70, 70);
  flat(g, new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }), 0, -0.1, 0);
  const road = M(winter ? 0xcfd6e2 : 0xd9b778, 0.95, { surface: 'stone', repeat: 8 });
  
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + 0.2, r0 = 150, r1 = 520, rm = (r0 + r1) / 2; flat(g, new THREE.PlaneGeometry(10, r1 - r0), road, Math.sin(a) * rm * 0.85, 0.25 + (i % 3) * 0.01, Math.cos(a) * rm - 20, a * 0.92); }
  const water = new THREE.MeshPhysicalMaterial({ color: winter ? 0x4f8cbc : 0x23a0e0, roughness: 0.05, metalness: 0.15, clearcoat: 1 });
  flat(g, new THREE.PlaneGeometry(56, 3000), water, 430, 0.3, 0);
  if (pose === 'sit') {
    flat(g, new THREE.PlaneGeometry(3000, RIVER_W * 2), water, 0, 0.6, RIVER_Z);
    for (let i = 0; i < 260; i++) { const x = -780 + i * 6 + R() * 3; for (const s of [-1, 1]) put(g, P.rock({ size: 1.6 + R() * 1.8, color: winter ? 0xc6ccd6 : 0x9a9080, seed: (i % 20) + s }), x, 0.8, RIVER_Z + s * (RIVER_W + R() * 2)); }
    const foam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }), flecks = [];
    const under = (x, z) => bodyTop(x, z, pose) > -1e8;
    for (let z = RIVER_Z - RIVER_W + 4; z < RIVER_Z + RIVER_W - 4; z += 2.2) for (let x = -80; x < 80; x += 2) if (under(x, z) !== under(x + 2, z)) flecks.push([x + 1 + (R() - 0.5) * 2, z + (R() - 0.5) * 2, 0.7 + R() * 1.6, R() * 6.28]);
    for (let i = 0; i < 160; i++) flecks.push([(R() - 0.5) * 700, RIVER_Z + (R() - 0.5) * (RIVER_W * 2 - 8), 0.5 + R() * 1.4, R() * 6.28]);
    const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), foam, flecks.length), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    g.add(fm); ticks.push((t) => { flecks.forEach(([x, z, s, ph], i) => { const k = 0.7 + 0.35 * Math.sin(t * 2.4 + ph); fm.setMatrixAt(i, m4.compose(v.set(x, 0.75, z), q.setFromAxisAngle(up, ph), sc.set(s * k * 1.8, 0.18, s * k * 0.6))); }); fm.instanceMatrix.needsUpdate = true; });
  }
  for (const bz of [-190, 150]) for (let i = 0; i < 15; i++) mesh(g, new THREE.BoxGeometry(4.6, 1.2, 14), M(0xb9ad98, 0.9, { surface: 'stone' }), 397 + i * 4.7, 0.8 + Math.sin((i / 14) * Math.PI) * 7, bz);
  const spots = village(g, winter, 2300, 17, [30, 430], free);
  village(g, winter, 1900, 23, [430, 900], free);
  forest(g, winter, 41, free, 4200, [120, 360], 1); forest(g, winter, 43, free, 5600, [430, 620], 0); mountains(g, winter, 1080, 2.6); smoke(g, spots, 71); ticks.push(g.userData.tick);
  // patchwork fields
  const cols = winter ? ['#e3eaf6', '#d6e0f0', '#eef3fb'] : ['#e8c446', '#93c440', '#c9a03a', '#6cab34', '#dcd656', '#ab7a3c'];
  const texs = cols.map((col) => cv(128, 128, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(70,45,10,.3)'; c.lineWidth = 4; for (let y = 4; y < H; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }));
  for (let i = 0; i < 230; i++) { const a = R() * 6.28, d = 210 + R() * 620, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z, 30)) continue; flat(g, new THREE.PlaneGeometry(36 + R() * 50, 28 + R() * 46), new THREE.MeshStandardMaterial({ map: texs[i % texs.length], roughness: 1 }), x, 0.35 + i * 0.0006 + (i % 7) * 0.02, z, R() * 3.14); }   // each field on its own level: no flicker where two overlap
  // landmarks: church, bakery walls, market square, near houses along both flanks
  const stone = M(0xdccfb2, 0.85, { surface: 'stone', repeat: 4 }), slate = M(winter ? 0xe8eef8 : 0x3f567c, 0.7, { surface: 'stone' });
  const church = new THREE.Group(); put(g, church, -80, 0, -110, 0.5, 0.68);
  const [cx, cz] = [0, 0]; mesh(church, new THREE.BoxGeometry(13, 34, 13), stone, cx, 17, cz); mesh(church, new THREE.ConeGeometry(10.2, 20, 4), slate, cx, 44, cz, Math.PI / 4); mesh(church, new THREE.BoxGeometry(18, 16, 30), stone, cx, 8, cz - 20); const nave = mesh(church, new THREE.CylinderGeometry(0.01, 14, 9, 4), slate, cx, 20.4, cz - 20, Math.PI / 4); nave.scale.z = 1.6;
  const clock = mesh(church, new THREE.CircleGeometry(3.2, 28), M(0xfff6dc, 0.4), cx, 27, cz + 6.6, 0, false); mesh(church, new THREE.BoxGeometry(0.4, 2.4, 0.2), M(0x222222, 0.5), cx, 28, cz + 6.75); mesh(church, new THREE.BoxGeometry(1.8, 0.4, 0.2), M(0x222222, 0.5), cx + 0.7, 27, cz + 6.75); clock.receiveShadow = false;
  const [bx, bz] = pose === 'sit' ? [-72, 128] : [-58, -158];
  const [sqx, sqz] = pose === 'sit' ? [72, 135] : [-120, 20]; mesh(g, new THREE.BoxGeometry(14, 10, 12), M(0xf2c98a, 0.85, { surface: 'brick', repeat: 2 }), bx, 5, bz); mesh(g, new THREE.BoxGeometry(3.6, 6, 0.3), M(0x6b4326, 0.8, { surface: 'wood' }), bx, 3, bz + 6.1); for (const sx of [-4.8, 4.8]) mesh(g, new THREE.BoxGeometry(3, 3, 0.3), M(0x9fd4ff, 0.15), bx + sx, 5.6, bz + 6.1); put(g, P.nameSign({ text: 'BAKERY', w: 8, h: 2, post: false }), bx, 7.8, bz + 6.3);
  flat(g, new THREE.CircleGeometry(36, 48), M(winter ? 0xbfc8d8 : 0xc9ad84, 0.9, { surface: 'stone', repeat: 10 }), sqx, 0.4, sqz);
  const goods = [0xe23b3b, 0xf59a1c, 0x6ab82e, 0xf2d23a, 0x9a4fc0];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28, x = sqx + Math.cos(a) * 29, z = sqz + Math.sin(a) * 29, s = new THREE.Group(); put(g, s, x, 0, z, -a - Math.PI / 2); mesh(s, new RoundedBoxGeometry(7, 2.4, 3.2, 2, 0.2), M(0x9a6a3a, 0.85, { surface: 'wood' }), 0, 1.2, 0); for (const sx of [-3.2, 3.2]) mesh(s, new THREE.CylinderGeometry(0.16, 0.16, 6, 8), M(0x6b4326, 0.85), sx, 3, 1.4); for (let k = 0; k < 9; k++) { const aw = mesh(s, new THREE.BoxGeometry(0.85, 0.2, 4.6), M(k % 2 ? 0xfff6e6 : [0xd8333a, 0x2f6fd0, 0xf0a020, 0x3a9a4a][i % 4], 0.8), -3.4 + k * 0.85, 6, 0.2); aw.rotation.x = 0.22; } for (let k = 0; k < 18; k++) mesh(s, new THREE.SphereGeometry(0.4, 8, 6), M(goods[k % 5], 0.5), -2.7 + (k % 9) * 0.68, 2.8, -0.6 + Math.floor(k / 9) * 0.8, 0, false); }
  const walls = [0xf4dfb8, 0xf7ead0, 0xe9c9a0, 0xfaf0dc], roofs = [0xc4452f, 0x8a4fa8, 0x2f6fc0, 0x3a8a58, 0xd07a2a];
  // the detailed front row: real houses hugging his outline
  for (let i = 0, n = 0; n < 70 && i < 900; i++) {
    const side = i % 2 ? 1 : -1, z = -190 + R() * 380; let x = side * 4; while (!free(x, z, 9) && Math.abs(x) < 200) x += side * 4;
    x += side * R() * 16; if (!free(x, z, 7) || spots.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 9)) continue;
    spots.push([x, z, 0, 9, 7, 9]); n++;
    put(g, P.house({ w: 9 + (i % 3), h: 7 + (i % 4), d: 9, color: walls[i % 4], roof: winter ? 0xe8eef8 : roofs[i % 5], seed: i + 3, wall: 'stucco' }), x, 0, z, -side * 1.57 + (R() - 0.5) * 0.5);
  }
  for (const [x, z] of [[-120, -150], [-118, 110], [118, -60], [116, 130], [-60, 190], [50, 188]]) if (free(x, z, 4)) put(g, P.hayBale({ r: 3, len: 4.6 }), x, 2.4, z, R() * 3);
  if (skin) ladders(g, pose === 'sit' ? [[-1, 0], [1, 20], [1, 90]] : [[-1, -45], [1, -10], [-1, 30], [1, 70]], pose);
  // the tiny people: in the square, in the lanes around him, and on his skin
  const people = [];
  const crowd = (n, x0, x1, z0, z1, k = 1) => { for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!free(x, z, 0)) continue; people.push([x, 0, z, R() * 6.28, k]); } };
  crowd(240, sqx - 30, sqx + 30, sqz - 26, sqz + 26); crowd(520, -150, -40, -200, 200); crowd(520, 40, 150, -200, 200); crowd(300, -90, 90, 140, 240); crowd(600, -360, 340, -300, 340);
  if (skin) { if (pose === 'sit') onSkin(people, R, pose, 150, [-45, 45, -10, 110]); else { onSkin(people, R, pose, 70, [-34, 34, -110, -30]); onSkin(people, R, pose, 110, [-45, 45, -30, 70]); } }
  const f = folk(people, 9); g.add(f); ticks.push(f.userData.tick);
  // clouds (some low, level with his nose) and birds
  for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = 260 + R() * 800; put(g, P.cloud({ size: 22 + R() * 30, seed: 90 + i, color: winter ? 0xe4ebf6 : 0xffffff }), Math.cos(a) * (d + 260), 240 + R() * 220, Math.sin(a) * (d + 260)); }
  if (!winter) for (let i = 0; i < 4; i++) { const b = P.birdFlock({ count: 9, radius: 45, speed: 0.11, seed: i + 2 }); put(g, b, [-260, 280, -200, 240][i], 150 + i * 14, [-200, 90, 190, -260][i]); ticks.push(b.userData.tick); }
  return {
    group: g, pose, lighting: night ? 'giantDusk' : winter ? 'giantWinter' : 'giantGold', lens: 'epic', ground: 0, spots: { square: [-150, 40] }, far: 3200,
    cameraBounds: { x: [-1500, 1500], z: [-1500, 1500] }, shadow: { auto: true, map: 2048 }, post: { ao: 1.6, grade: true },
    update: (t) => ticks.forEach((k) => k?.(t)),
  };
}

export const GORMLAND_ENVIRONMENTS = {
  gormHook: () => build({ skin: false }),                                   // the opening picture: the whole town around him, nothing on him
  gormLand: () => build({}), gormWinter: () => build({ winter: true }), gormRiver: () => build({ winter: true, pose: 'sit' }), gormDusk: () => build({ winter: true, night: true }),
};
