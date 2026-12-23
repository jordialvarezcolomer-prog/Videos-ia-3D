/**
 * OGRE VALLEY – the village of "The Ogre's Cold". `ogreValley` (autumn-warm) and `ogreWinter` (snow, cold light).
 * Layout (studs): village square at (0, 0) with the fountain spot; houses on a horseshoe behind and beside; church (-34,-46);
 * bakery (24,-20) (its roof is a prop); windmill spot (-46,-8) (prop); river along x = +62 (Gorm sits in it); haystack (30, 14).
 * The square's front (+z) is open for the camera.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const put = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const flat = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };

export const SPOTS = { mill: [-46, -10], river: [62, -6], bakery: [24, -22], hay: [30, 30], church: [-34, -48] };

function build(winter) {
  const g = new THREE.Group(), R = rng(31);
  flat(g, new THREE.PlaneGeometry(1400, 1400), M(winter ? 0xeef3fa : 0x77b84e, 0.95, { surface: winter ? 'stucco' : 'grass', repeat: 180 }), 0, -0.05, 0);
  flat(g, new THREE.CircleGeometry(24, 48), M(winter ? 0xbfc6d0 : 0xbda888, 0.9, { surface: 'stone', repeat: 6 }), 0, 0.03, 0);
  for (const [x, z, w, l, ry] of [[-28, -5, 6, 30, Math.PI / 2], [30, 4, 6, 26, Math.PI / 2], [0, 40, 7, 40, 0]]) { const p = flat(g, new THREE.PlaneGeometry(w, l), M(winter ? 0xcfd4dc : 0xc2a574, 0.95, { surface: 'stone', repeat: 4 }), x, 0.04, z); p.rotation.z = ry; }
  // the river with its banks and stones
  flat(g, new THREE.PlaneGeometry(26, 700), new THREE.MeshPhysicalMaterial({ color: winter ? 0x5f9cc4 : 0x2f9fd0, roughness: 0.08, metalness: 0.1, clearcoat: 1 }), 62, 0.06, 0);
  for (let i = 0; i < 90; i++) { const z = -150 + i * 3.6 + R() * 2; for (const sx of [-1, 1]) put(g, P.rock({ size: 0.7 + R() * 0.9, color: winter ? 0xc6ccd6 : 0x9a9080, seed: i + sx }), 62 + sx * (13 + R()), 0.3, z); }
  const roofs = [0xc4452f, 0x8a4fa8, 0x2f6fc0, 0x3a8a58, 0xd07a2a], walls = [0xf4dfb8, 0xf7ead0, 0xe9c9a0, 0xfaf0dc];
  const houses = [[-40, -30, 0.7], [-22, -38, 0.3], [-6, -42, 0.05], [10, -40, -0.2], [40, -34, -0.6], [-58, 26, 1.3], [-48, 46, 1.5], [44, -52, -1.4], [-56, -34, 0.8], [6, -64, 0], [-18, -66, 0.2], [30, -58, -0.3], [-62, 16, 1.4], [40, 36, -1.6]];
  houses.forEach(([x, z, ry], i) => {
    const w = 8 + (i % 3), h = 6 + (i % 4);
    put(g, P.house({ w, h, d: 8, color: walls[i % 4], roof: winter ? 0xe8eef8 : roofs[i % 5], seed: i + 3, wall: 'stucco' }), x, 0, z, ry);
  });
  // church
  const [cx, cz] = SPOTS.church, stone = M(0xd8ccb4, 0.85, { surface: 'stone', repeat: 3 });
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  box(9, 18, 9, cx, 9, cz, stone); const sp = new THREE.Mesh(new THREE.ConeGeometry(7, 11, 4), M(winter ? 0xe8eef8 : 0x4a5a78, 0.7, { surface: 'stone' })); sp.position.set(cx, 23.5, cz); sp.rotation.y = Math.PI / 4; sp.castShadow = true; g.add(sp);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(2, 24), M(0xfff6dc, 0.4)); clock.position.set(cx, 14, cz + 4.55); g.add(clock); box(0.25, 1.5, 0.1, cx, 14.6, cz + 4.65, M(0x222222, 0.5)); box(1.1, 0.25, 0.1, cx + 0.45, 14, cz + 4.65, M(0x222222, 0.5));
  // bakery walls (the roof is a prop) and its sign
  const [bx, bz] = SPOTS.bakery; box(12, 8, 10, bx, 4, bz, M(0xf2c98a, 0.85, { surface: 'brick', repeat: 2 })); box(3, 5, 0.3, bx, 2.5, bz + 5.1, M(0x6b4326, 0.8, { surface: 'wood' })); for (const sx of [-4, 4]) box(2.4, 2.4, 0.3, bx + sx, 4.6, bz + 5.1, M(0x9fd4ff, 0.15));
  put(g, P.nameSign({ text: 'BAKERY', w: 6, h: 1.6, post: false }), bx, 6.2, bz + 5.3);
  put(g, P.hayBale({ r: 2.1, len: 3.4 }), SPOTS.hay[0], 1.7, SPOTS.hay[1], 1.35); put(g, P.hayBale({ r: 1.5, len: 2.4 }), SPOTS.hay[0] + 4.5, 1.2, SPOTS.hay[1] - 2, 1.0);
  // trees, hills, clouds, fences, bunting
  for (let i = 0; i < 150; i++) {
    const a = R() * 6.2832, d = 72 + R() * 150, x = Math.cos(a) * d, z = Math.sin(a) * d - 20; if (Math.abs(x - 62) < 20 || (z > 30 && Math.abs(x) < 40)) continue;
    put(g, winter || i % 3 === 0 ? P.pine({ height: 9 + R() * 7, color: winter ? 0x4f7a68 : 0x2f7a3a, seed: i }) : P.tree({ height: 8 + R() * 5, crown: 3 + R() * 1.6, seed: i, leaf: i % 2 ? [0xd98a2c, 0xe8a832, 0xc4652a] : [0x3f9e32, 0x5cbf3a, 0x7fd64a] }), x, 0, z);
  }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28 + R() * 0.2, d = 300 + R() * 90; put(g, P.hill({ radius: 80 + R() * 70, height: 45 + R() * 70, color: winter ? 0xdfe8f4 : i % 2 ? 0x6aa85a : 0x80b060, seed: 60 + i, snow: winter }), Math.cos(a) * d, -3, Math.sin(a) * d - 30); }
  for (let i = 0; i < 18; i++) { const a = R() * 6.28, d = 170 + R() * 200; put(g, P.cloud({ size: 11 + R() * 10, seed: 90 + i, color: winter ? 0xdde4ee : 0xffffff }), Math.cos(a) * d, 85 + R() * 60, Math.sin(a) * d); }
  for (const [x, z, ry] of [[-16, 24, 0], [16, 24, 0], [-24, 16, 1.57], [24, 14, 1.57]]) put(g, P.fence({ length: 12, height: 1.5 }), x, 0, z, ry);
  g.add(P.bunting({ a: [-22, 13, -20], b: [22, 13, -20], sag: 2, n: 22, seed: 3 }));
  return { group: g, lighting: winter ? 'ogreWinter' : 'champDay', lens: 'epic', ground: 0, spots: { square: [0, 0] }, cameraBounds: { x: [-300, 300], z: [-300, 300] } };
}

export const OGRE_ENVIRONMENTS = { ogreValley: () => build(false), ogreWinter: () => build(true) };
