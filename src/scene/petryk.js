/**
 * PETRYK ENVIRONMENTS – "In this town, everyone's name is Petryk."
 * ---------------------------------------------------------------------------
 * petrykTown   bright suburban street: colourful houses (every lawn sign says PETRYK … except one: BRUNO), a town square with a
 *              fountain and a police station at the far end. Street along z; the road is x ∈ [-7, 7]; houses at x = ±27;
 *              Hus's house is the teal one on the right at z = -30; the cabbage garden sits at the left, z = +52.
 * petrykJail   a corridor of cells (the one in the middle is the hero's), warm bulb, daylight window.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };

const COLS = [0xffd9a0, 0xbfe3f5, 0xf5c4d4, 0xfff0a8, 0xc8f0c0, 0xe8dcf8, 0xf7b7a3, 0xd6c3f5, 0xffd0e0, 0xb9eadf, 0xffe2b8, 0xcfe0ff];
const ROOFS = [0xd9482b, 0x3a6fd0, 0x8a3fb0, 0xe27a1c, 0x2f8f5a, 0xc23a5a, 0x2d63c8, 0xf5c542];
/** [side, z, color, roof, w, h, d] – right side hits z = -30 (the hero's teal house); left side is offset by 7.5 */
export const HOUSES = [];
for (let k = 0; k < 14; k++) for (const s of [-1, 1]) {
  const z = s > 0 ? 45 - k * 15 : 22.5 - k * 15; if (z < -150 || (s > 0 && z === -30)) continue;
  const i = k * 2 + (s > 0 ? 1 : 0);
  HOUSES.push([s, z, COLS[(i * 5 + 3) % COLS.length], ROOFS[(i * 3 + 1) % ROOFS.length], 12 + (i * 7) % 4, 8 + (i * 5) % 4, 11 + (i % 3)]);
}
HOUSES.push([1, -30, 0x52c7b8, 0xf5c542, 15, 10, 12]);
const BACK = []; // a second row behind the first one (seen between the front houses)
for (let k = 0; k < 9; k++) for (const s of [-1, 1]) BACK.push([s, 40 - k * 20 - (s > 0 ? 6 : 0), COLS[(k * 3 + (s > 0 ? 5 : 1)) % COLS.length], ROOFS[(k * 5 + (s > 0 ? 2 : 6)) % ROOFS.length], 15, 11 + (k % 3) * 2, 13]);

function terrain(g, seed) {
  const R = rng(seed);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), M(0x7fd05a, 0.95, { surface: 'grass', repeat: 220 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; g.add(ground);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28 + R() * 0.3, d = 330 + R() * 60; place(g, P.hill({ radius: 90 + R() * 70, height: 28 + R() * 34, color: i % 2 ? 0x6fc060 : 0x5fb050, seed: seed + i }), Math.cos(a) * d, -1, Math.sin(a) * d - 60, R() * 6); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28 + R(); const d = 150 + R() * 150; place(g, P.cloud({ size: 9 + R() * 8, seed: seed + 40 + i }), Math.cos(a) * d, 60 + R() * 60, Math.sin(a) * d - 60, R() * 6); }
}

function street(g, { len = [-190, 70] } = {}) {
  const mid = (len[0] + len[1]) / 2, L = len[1] - len[0];
  place(g, P.road({ length: L, width: 14 }), 0, 0, mid);
  for (const s of [-1, 1]) place(g, P.sidewalk({ length: L, width: 8 }), s * 11, 0.02, mid);
}

function house(g, [s, z, color, roof, w, h, d], i, name) {
  const ry = s < 0 ? Math.PI / 2 : -Math.PI / 2, f = s < 0 ? Math.PI / 2 : -Math.PI / 2;
  place(g, P.house({ w, h, d, color, roof, seed: i + 3 }), s * (21 + d / 2 + 2), 0, z, ry);
  place(g, P.fence({ length: 13, height: 1.3 }), s * 17.2, 0, z, Math.PI / 2);
  place(g, P.nameSign({ text: name, w: 3.2, h: 1.0, post: true }), s * 15.2, 0, z + 4.6, f);
  place(g, P.mailbox({ color: [0x2d63c8, 0xe94b3c, 0x3fae5a][i % 3] }), s * 15.4, 0, z - 5.2, f);
  place(g, P.flowerBed({ length: 6, seed: i }), s * 19.2, 0, z - 0.5, 0);
  place(g, P.bush({ size: 1.7, seed: i }), s * 19.8, 0, z + 5.4); place(g, P.bush({ size: 1.5, seed: i + 5 }), s * 19.8, 0, z - 5.6);
  if (i % 3 === 0) place(g, P.tree({ height: 8 + (i % 4), crown: 3.2, curve: 0.3, seed: i + 50 }), s * (28 + d / 2 + 6), 0, z + 6.5);   // back-garden tree
}

export const PETRYK_ENVIRONMENTS = {
  petrykTown() {
    const g = new THREE.Group(); terrain(g, 21); street(g);
    HOUSES.forEach((h, i) => house(g, h, i, h[2] === 0x52c7b8 && h[1] === -30 ? 'HUS' : 'PETRYK'));
    BACK.forEach(([s, z, color, roof, w, h, d], i) => { place(g, P.house({ w, h, d, color, roof, seed: 90 + i }), s * 58, 0, z, s < 0 ? Math.PI / 2 : -Math.PI / 2); place(g, P.hedge({ length: 12 }), s * 49, 0, z, Math.PI / 2); });
    for (let i = 0; i < 40; i++) { const rr = rng(i + 400), s = rr() < 0.5 ? -1 : 1; place(g, P.tree({ height: 8 + rr() * 5, crown: 3 + rr() * 1.6, seed: i + 300 }), s * (36 + rr() * 60), 0, 60 - rr() * 230, rr() * 6); }
    // street life: benches, bins (crates), hydrants, parked cars, bikes
    for (let z = 36; z > -120; z -= 30) { place(g, P.bench({}), 9.2, 0, z, -Math.PI / 2); place(g, P.bench({}), -9.2, 0, z - 12, Math.PI / 2); }
    [[-4.6, 36, 0xe85d4e], [4.6, 28, 0x4aa6e0, 1], [-4.6, -44, 0xf2c230], [4.6, -70, 0x7ad07a, 1], [-4.6, -60, 0xf08ab0]].forEach(([x, z, c, f]) => place(g, P.car({ color: c }), x, 0, z, f ? Math.PI : 0));
    for (const z of [30, -48, -92]) place(g, P.bicycle?.({}) ?? new THREE.Group(), -13.5, 0, z, 0.4);
    // shops around the square
    [[-30, -118, 0xffd6a5], [30, -118, 0xbde0fe], [-32, -140, 0xcaffbf], [32, -140, 0xffc6ff], [-30, -96, 0xfdffb6], [30, -96, 0xa0c4ff]].forEach(([x, z, c], i) => place(g, P.building({ w: 14, h: 15 + (i % 3) * 3, d: 12, color: c, seed: i }), x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2));
    // trees on the verge, a lamp every other house, parked cars, hydrant
    const R = rng(9);
    for (let z = 40; z > -150; z -= 22) for (const s of [-1, 1]) { place(g, P.tree({ height: 8 + R() * 3, crown: 3 + R(), curve: 0.2, seed: Math.round(z) + s * 7 }), s * 14.3, 0.1, z - 9.5); }
    for (let z = 30; z > -150; z -= 22) for (const s of [-1, 1]) place(g, P.lampPost({ height: 8.5 }), s * 14.9, 0.1, z - 3, s > 0 ? Math.PI : 0);
    place(g, P.car({ color: 0xe85d4e }), -4.6, 0, -58); place(g, P.car({ color: 0x4aa6e0 }), 4.6, 0, 14, Math.PI); place(g, P.hydrant(), 9, 0.1, -12);
    // town square + fountain + gazebo of bunting
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(36, 56), M(0xe9e2d0, 0.8, { surface: 'stone', repeat: 8 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, -128); plaza.receiveShadow = true; g.add(plaza);
    place(g, P.fountain({ radius: 6 }), 0, 0, -128);
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; place(g, P.bench({}), Math.cos(a) * 22, 0, -128 + Math.sin(a) * 22, -a + Math.PI / 2); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.28; place(g, P.tree({ height: 9, crown: 3.4, seed: 70 + k }), Math.cos(a) * 31, 0, -128 + Math.sin(a) * 31); }
    g.add(P.bunting({ a: [-13.8, 8.6, -104], b: [13.8, 8.6, -104], sag: 1.6, seed: 4 })); g.add(P.bunting({ a: [-13.8, 8.6, -22], b: [13.8, 8.6, -22], sag: 1.6, seed: 8 }));
    // police station at the far end, facing the street
    place(g, P.house({ w: 26, h: 12, d: 15, color: 0x7b9ad8, roof: 0x2b3a66, seed: 4, wall: 'stucco' }), 0, 0, -176, 0);
    place(g, P.nameSign({ text: 'POLICE', w: 11, h: 2.6, color: '#1d3f8a', ink: '#ffffff', post: false }), 0, 4.9, -168.4, 0);
    // the sign of the town
    place(g, P.nameSign({ text: 'PETRYK TOWN', w: 9, h: 2.2, post: true }), -9.5, 0.1, 58, 0.2);
    return { group: g, lighting: 'brightDay', lens: 'epic', ground: 0, spots: { center: [0, 0], bruno: [14, -30], square: [0, -128], front: [0, -22], garden: [-30, 52], station: [0, -160] }, cameraBounds: { x: [-90, 90], z: [-175, 120] } };
  },

  petrykJail() {
    const g = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), M(0x7e8087, 0.85, { surface: 'stone', repeat: 30 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; floor.receiveShadow = true; g.add(floor);
    const brick = M(0xb4a089, 0.9, { surface: 'brick', repeat: 8 });
    const wallM = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.2), brick); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = m.castShadow = true; g.add(m); };
    wallM(120, 16, 0, 8, 34, Math.PI); wallM(120, 16, -52, 8, 0, Math.PI / 2); wallM(120, 16, 52, 8, 0, -Math.PI / 2); wallM(120, 16, 0, 8, -34, 0);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(220, 120), M(0xb8b2a8, 0.95, { emissive: 0x8a8478, emissiveIntensity: 0.35 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 16; g.add(ceil);
    const cell = P.jailCell({}); cell.position.set(0, 0, 0); g.add(cell);
    for (const s of [-1, 1]) { const c2 = P.jailCell({ lamp: false }); c2.position.set(s * 21, 0, 0); g.add(c2); }
    place(g, P.nameSign({ text: 'NO CABBAGE SOUP', w: 8, h: 1.8, color: '#e8e2d0', ink: '#b3231c', post: false }), 0, 9.5, 33.3, Math.PI);
    const lamp = new THREE.PointLight(0xffe6b0, 260, 60, 1.6); lamp.position.set(0, 13, 18); g.add(lamp);
    return { group: g, lighting: 'jail', lens: 'epic', ground: 0, spots: { cell: [0, -1], corridor: [0, 14], door: [0, 7.5] }, cameraBounds: { x: [-48, 48], z: [-28, 31] } };
  },
};
