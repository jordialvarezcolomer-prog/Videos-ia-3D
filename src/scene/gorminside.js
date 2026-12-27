/**
 * INSIDE GORM – the people who live in him and look after him (env `gormInside`), original sets.
 * A cavern under his ribs (floor y = 0, along z):
 *   z −150 throat mouth (the soup falls in from it) · z −85 the two lungs, run like giant bellows · z −30…45 Tummy Town
 *   (cottages, boardwalk, golden soup brook, the tummy bakery at x −24) · z 90 the heart hall with its drum
 * and, far away at x = 600, the NOSE ROOM: a control post whose two round windows are his nostrils.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { folk } from './gormland.js';
import { facade } from './ogrevalley.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const put = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const mesh = (g, geo, mat, x, y, z, ry = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
const beam = (g, a, b, r, mat) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7), mat); m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; g.add(m); return m; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const flesh = (seed, a, b, c) => cv(512, 512, (x, W, H) => { const r = rng(seed); x.fillStyle = a; x.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { x.fillStyle = i % 2 ? b : c; x.globalAlpha = 0.28; x.beginPath(); x.ellipse(r() * W, r() * H, 3 + r() * 24, 3 + r() * 14, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; });
const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

/** wobbly shell seen from inside */
function shell(g, geo, tex, rep, wob, x, y, z, sy = 1) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 0.11) * Math.cos(v.y * 0.13 + v.z * 0.07) + Math.sin(v.z * 0.19 + v.x * 0.05) * 0.6; v.multiplyScalar(1 + n * wob); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); tex.repeat.set(...rep);
  const m = mesh(g, geo, new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2.5, roughness: 0.55, side: THREE.BackSide }), x, y, z, 0, false); m.scale.y = sy;
  return m;
}

function cottage(g, x, z, ry, i, R) {
  const h = new THREE.Group(); put(g, h, x, 0, z, ry);
  const walls = ['#f6e2bc', '#fbf1dc', '#eecb9a', '#f3d7c4'], roofs = [0xc8452f, 0x8a4fa8, 0x2f6fc0, 0x2f8a5a, 0xd8802a];
  const w = 6 + R() * 2.4, ht = 4.6 + R() * 2;
  mesh(h, new THREE.BoxGeometry(w, ht, 5.4), new THREE.MeshStandardMaterial({ map: facade(walls[i % 4], true), emissive: 0x332008, roughness: 0.85 }), 0, ht / 2, 0);
  const roof = mesh(h, new THREE.CylinderGeometry(0.001, 0.76, 1, 4, 1).rotateY(Math.PI / 4), M(roofs[i % 5], 0.7), 0, ht + ht * 0.33, 0); roof.scale.set(w * 1.1, ht * 0.66, 6.4);
  mesh(h, new THREE.BoxGeometry(0.8, 2, 0.8), M(0x9a5a44, 0.85), w * 0.24, ht * 1.55, 0);
}

function build() {
  const g = new THREE.Group(), R = rng(19), ticks = [], wood = M(0x9a6236, 0.8, { surface: 'wood' }), bone = M(0xf1e4cc, 0.45), rope = M(0x6b5030, 0.9);
  // the cavern
  const tube = new THREE.CylinderGeometry(58, 58, 330, 96, 90, true).rotateX(Math.PI / 2);
  shell(g, tube, flesh(3, '#b4485a', '#d8707a', '#7d2838'), [6, 5], 0.075, 0, 20, -10, 0.86).userData.openRim = 'closed by the two domes';
  for (const [z, s] of [[-176, 1], [158, 1]]) shell(g, new THREE.SphereGeometry(60, 64, 40), flesh(7, '#a83c50', '#cc6470', '#6e2030'), [4, 2], 0.05, 0, 20, z + Math.sign(z) * 38, 0.86).scale.z = 0.7;
  const floorT = flesh(11, '#d2737c', '#e8949a', '#a84a5a'); floorT.repeat.set(5, 14);
  const floor = mesh(g, new THREE.PlaneGeometry(130, 380).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floorT, bumpMap: floorT, bumpScale: 3, roughness: 0.38 }), 0, 0, -10, 0, false); floor.receiveShadow = true;
  // ribs: ivory arches, each with a string of lanterns
  for (let z = -136; z <= 120; z += 32) {
    const rib = mesh(g, new THREE.TorusGeometry(50, 2.6, 14, 72, Math.PI), bone, 0, 0, z, 0, false); rib.scale.y = 1.16;
    for (let k = 1; k < 8; k++) { const a = (k / 8) * Math.PI, x = Math.cos(a) * 46, y = Math.sin(a) * 53; if (k === 4) continue; beam(g, [x, y, z], [x * 0.93, y * 0.9, z], 0.14, rope); mesh(g, new THREE.SphereGeometry(1.0, 12, 10), glow(k % 2 ? 0xffc766 : 0xffa04a), x * 0.92, y * 0.885, z, 0, false); }
  }
  for (const [x, y, z, c, i] of [[-14, 24, 0, 0xffb060, 800], [20, 20, 30, 0xffa050, 1200], [0, 30, -85, 0xff8a70, 1400], [0, 30, 92, 0xff6a70, 1500], [0, 34, -132, 0xffc070, 420]]) { const L = new THREE.PointLight(c, i, 110, 1.75); L.position.set(x, y, z); g.add(L); }
  // Tummy Town: cottages along both walls, boardwalk, soup brook with little bridges
  for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, z = -52 + Math.floor(i / 2) * 9.4, x = side * (27 + (Math.floor(i / 2) % 2) * 8); if (side < 0 && z > -16 && z < 16) continue; cottage(g, x, z, -side * 1.4 + (R() - 0.5) * 0.4, i, R); }
  for (let z = -58; z < 70; z += 1.8) mesh(g, new THREE.BoxGeometry(10, 0.36, 1.45), wood, 0, 0.2, z, (R() - 0.5) * 0.05, false);
  const brook = mesh(g, new THREE.PlaneGeometry(7, 190).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf0a030, roughness: 0.08, clearcoat: 1, emissive: 0x7a3a00, emissiveIntensity: 0.3 }), 13.5, 0.12, -40, 0, false); brook.receiveShadow = false;
  for (const z of [-34, 8, 48]) { for (let i = 0; i < 9; i++) mesh(g, new THREE.BoxGeometry(1.3, 0.35, 4), wood, 9.6 + i, 0.8 + Math.sin((i / 8) * Math.PI) * 1.6, z); for (const dz of [-2, 2]) beam(g, [9.6, 2.4, z + dz], [17.6, 2.4, z + dz], 0.14, wood); }
  // the tummy bakery: open front, oven, shelves, counter and sign
  const bk = new THREE.Group(); put(g, bk, -30, 0, 0, Math.PI / 2);
  mesh(bk, new THREE.BoxGeometry(26, 15, 1), M(0xe8b878, 0.85, { surface: 'brick', repeat: 3 }), 0, 7.5, -6);
  for (const sx of [-13, 13]) mesh(bk, new THREE.BoxGeometry(1.2, 15, 9), wood, sx, 7.5, -2);
  mesh(bk, new THREE.BoxGeometry(28, 1.2, 11), M(0xc4452f, 0.7), 0, 15.4, -1.5);
  for (const y of [4.6, 8.6, 12.4]) mesh(bk, new THREE.BoxGeometry(17, 0.45, 2.2), wood, -3.5, y, -4.6);
  mesh(bk, new THREE.SphereGeometry(4.6, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(0xb5562f, 0.85, { surface: 'brick' }), 8.8, 0, -3);
  mesh(bk, new THREE.CircleGeometry(1.9, 20, 0, Math.PI), glow(0xff8a20), 8.8, 0.2, 1.75, 0, false);
  mesh(bk, new RoundedBoxGeometry(15, 3, 2.4, 2, 0.2), wood, -3.5, 1.5, 3.4);
  put(bk, P.nameSign({ text: 'TUMMY BAKERY', w: 15, h: 2.6, post: false }), 0, 17.4, 4.4);
  // little paddle wheel in the brook and a cauldron stand under the throat
  const wheel = new THREE.Group(); put(g, wheel, 13.5, 3.4, -58); for (let i = 0; i < 8; i++) { const sp = new THREE.Group(); sp.rotation.x = (i / 8) * Math.PI * 2; wheel.add(sp); mesh(sp, new THREE.BoxGeometry(5.4, 3.2, 0.25), wood, 0, 2.2, 0); } ticks.push((t) => { wheel.rotation.x = t * 0.9; });
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.28; mesh(g, new THREE.CylinderGeometry(0.5, 0.6, 3.4, 8), wood, Math.cos(a) * 14, 1.7, -130 + Math.sin(a) * 14); }
  mesh(g, new THREE.TorusGeometry(14, 1.3, 12, 48).rotateX(Math.PI / 2), wood, 0, 3.6, -130);
  const pool = mesh(g, new THREE.CircleGeometry(13.4, 48).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf0a030, roughness: 0.1, clearcoat: 1, emissive: 0x7a3a00, emissiveIntensity: 0.28 }), 0, 2.8, -130, 0, false); pool.receiveShadow = false;
  // the throat: a round opening high in the far wall
  mesh(g, new THREE.TorusGeometry(10, 2.8, 18, 48), M(0x9a3048, 0.4), 0, 40, -156, 0, false); mesh(g, new THREE.CircleGeometry(10, 40), M(0x2a060c, 0.9), 0, 40, -157, 0, false);
  // hoses, buckets and tools lying about: a town that works
  for (let i = 0; i < 60; i++) { const x = (i % 2 ? 1 : -1) * (7 + R() * 14), z = -100 + R() * 200; if (Math.abs(x - 13.5) < 5) continue; if (i % 3 === 0) mesh(g, new THREE.CylinderGeometry(0.8, 0.65, 1.4, 14), M(0x8a8f9a, 0.4, { metalness: 0.6 }), x, 0.7, z); else if (i % 3 === 1) put(g, P.crate({ size: 1.3 + R() }), x, 0, z, R() * 3); else { const sk = M(0xd9c49a, 0.95, { surface: 'fabric' }); mesh(g, new THREE.CylinderGeometry(0.55, 0.9, 1.7, 12), sk, x, 0.85, z); mesh(g, new THREE.TorusGeometry(0.4, 0.13, 8, 16).rotateX(Math.PI / 2), M(0x8a6a3a, 0.9), x, 1.75, z); mesh(g, new THREE.ConeGeometry(0.6, 0.6, 10).rotateX(Math.PI), sk, x, 2.05, z); } }
  const people = []; for (let i = 0; i < 260; i++) { const x = (R() < 0.5 ? -1 : 1) * (6 + R() * 17), z = -105 + R() * 215; if (Math.abs(x - 13.5) < 4.4 || (x < -16 && Math.abs(z) < 18)) continue; people.push([x, 0, z, R() * 6.28, 0.82]); }
  const f = folk(people, 21); g.add(f); ticks.push(f.userData.tick);

  // ───── the nose room ─────
  const n = new THREE.Group(); put(g, n, 600, 0, 0);
  shell(n, new THREE.SphereGeometry(34, 72, 44), flesh(23, '#7da04a', '#9fc060', '#4f6a2c'), [5, 3], 0.035, 0, 12, 0, 0.82);
  mesh(n, new THREE.CircleGeometry(31, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: flesh(29, '#c46a70', '#e08a8a', '#9a4652'), roughness: 0.4 }), 0, 0.05, 0, 0, false);
  for (const sx of [-9.5, 9.5]) {
    const sky = cv(256, 256, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2f7fe0'); gr.addColorStop(1, '#cfe8ff'); x.fillStyle = gr; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; const r = rng(sx + 40); for (let i = 0; i < 5; i++) { const cx = r() * W, cy = 40 + r() * 100; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(cx + k * 12, cy + (k % 2) * 6, 14, 0, 7); x.fill(); } } x.fillStyle = '#eef4fb'; x.fillRect(0, H * 0.68, W, H * 0.32); const roofs = ['#c8452f', '#8a4fa8', '#2f6fc0', '#2f8a5a', '#d8802a']; for (let row = 0; row < 4; row++) for (let i = 0; i < 14; i++) { const k = 0.6 + row * 0.24, hx = i * 20 * k + (row % 2) * 9, hy = H * (0.67 + row * 0.085); x.fillStyle = '#f3dfb4'; x.fillRect(hx, hy, 12 * k, 10 * k); x.fillStyle = roofs[(i + row * 2) % 5]; x.beginPath(); x.moveTo(hx - 2 * k, hy); x.lineTo(hx + 6 * k, hy - 9 * k); x.lineTo(hx + 14 * k, hy); x.fill(); } });
    mesh(n, new THREE.CircleGeometry(7.4, 40), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), sx, 12, -25, sx > 0 ? -0.2 : 0.2, false);
    mesh(n, new THREE.TorusGeometry(7.8, 1.5, 14, 48), M(0x6a8a3a, 0.5), sx, 12, -24.8, sx > 0 ? -0.2 : 0.2, false);
  }
  mesh(n, new RoundedBoxGeometry(20, 2.8, 4, 2, 0.3), wood, 0, 1.4, -10);
  for (let i = -3; i <= 3; i++) { beam(n, [i * 2.6, 2.8, -10], [i * 2.6 + (i % 2) * 0.8, 6, -11], 0.22, M(0x8a8f9a, 0.3, { metalness: 0.8 })); mesh(n, new THREE.SphereGeometry(0.6, 14, 10), M(i % 2 ? 0xd8333a : 0x2f6fd0, 0.3), i * 2.6 + (i % 2) * 0.8, 6.2, -11); }
  for (const [x, z] of [[-16, -4], [16, -4]]) { mesh(n, new THREE.CylinderGeometry(2.4, 2.4, 0.5, 24), wood, x, 2.6, z); for (let k = 0; k < 3; k++) beam(n, [x + Math.cos(k * 2.1) * 1.8, 0, z + Math.sin(k * 2.1) * 1.8], [x, 2.6, z], 0.18, wood); }
  put(n, P.nameSign({ text: 'NOSE CONTROL', w: 14, h: 2.6, post: false }), 0, 22.5, -23);
  const L1 = new THREE.PointLight(0xfff0d0, 420, 80, 1.7); L1.position.set(600, 20, 6); g.add(L1); const L2 = new THREE.PointLight(0xc8ffb0, 300, 70, 1.7); L2.position.set(582, 8, -14); g.add(L2);

  return { group: g, lighting: 'gutWarm', lens: 'epic', ground: 0, spots: {}, far: 1200, cameraBounds: { x: [-60, 660], z: [-200, 190] }, shadow: { size: 80, map: 2048, far: 320, dist: 2 }, post: { ao: 1.8, grade: true }, update: (t) => ticks.forEach((k) => k(t)) };
}
export const GORMINSIDE_ENVIRONMENTS = { gormInside: build };
