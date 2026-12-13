/**
 * MEME TOWN – "In this town, every house is a meme."
 * ---------------------------------------------------------------------------
 * Six giant houses stand on a ring around a round plaza (fountain, gate sign). Every house is a meme:
 *   k=0 Petryk (everybody inside is named Petryk)   k=1 six seven (the house is the numerals 6 and 7)
 *   k=2 Cold Palmer (ice stadium + frozen pitch)    k=3 Tung Tung Sahur (flat roof, LED clock, wooden bat-man)
 *   k=4 Ohio (corn, DUCK BANK, WELCOME TO OHIO)     k=5 Skibidi (a toilet)
 * Plot frame: `plot(k)` → { x, z, ry, at(lx, lz) }; local +z points to the plaza (the front yard), local x is sideways.
 * Ring road r 26–38, plaza r < 26, houses at r = 72. Hus starts on the plaza.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };

export const MEME = { R: 72, ring: [27, 39], plaza: 26 };
export const plot = (k, r = MEME.R) => {
  const a = (k * Math.PI) / 3, x = r * Math.sin(a), z = -r * Math.cos(a), ry = Math.atan2(-x, -z);
  const c = Math.cos(ry), s = Math.sin(ry);
  return { k, x, z, ry, at: (lx = 0, lz = 0) => [x + lx * c + lz * s, z - lx * s + lz * c], dir: (dx, dz) => ry + Math.atan2(dx, dz) };
};
/** heading (Character.faceTo uses world yaw: +z = 0) that looks at plot-local direction (dx, dz) */
export const PLOTS = [0, 1, 2, 3, 4, 5].map((k) => plot(k));

function terrain(g, seed) {
  const R = rng(seed);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), M(0x7fd05a, 0.95, { surface: 'grass', repeat: 240 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; g.add(ground);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28 + R() * 0.3, d = 360 + R() * 70; place(g, P.hill({ radius: 90 + R() * 70, height: 28 + R() * 40, color: i % 2 ? 0x6fc060 : 0x5fb050, seed: seed + i }), Math.cos(a) * d, -1, Math.sin(a) * d, R() * 6); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28 + R(); const d = 160 + R() * 200; place(g, P.cloud({ size: 10 + R() * 9, seed: seed + 40 + i }), Math.cos(a) * d, 70 + R() * 60, Math.sin(a) * d, R() * 6); }
}

function ground(g) {
  // ring road with dashes, plaza, spokes
  const ring = new THREE.Mesh(new THREE.RingGeometry(MEME.ring[0], MEME.ring[1], 96, 1), M(0x4f535d, 0.9, { surface: 'asphalt', repeat: 40 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.receiveShadow = true; g.add(ring);
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.05, 2.4), M(0xfff1b0, 0.7, { surface: 'none' }), 70), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 70; i++) { const a = (i / 70) * 6.2832, rr = (MEME.ring[0] + MEME.ring[1]) / 2; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2); dash.setMatrixAt(i, m4.compose(pp.set(Math.cos(a) * rr, 0.07, Math.sin(a) * rr), q, one)); }
  g.add(dash);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(MEME.plaza, 72), M(0xb4a587, 0.85, { surface: 'stone', repeat: 7 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.05; plaza.receiveShadow = true; g.add(plaza);
  const pr = new THREE.Mesh(new THREE.RingGeometry(MEME.plaza - 0.8, MEME.plaza, 72), M(0xd4482b, 0.7)); pr.rotation.x = -Math.PI / 2; pr.position.y = 0.07; g.add(pr);
  PLOTS.forEach((pl) => { // the road from the ring to every front gate
    const a = MEME.ring[1] - 1, b = MEME.R - 22, len = b - a, mid = (a + b) / 2, rr = (pl.k * Math.PI) / 3;
    const sp = new THREE.Group(); sp.position.set(Math.sin(rr) * mid, 0, -Math.cos(rr) * mid); sp.rotation.y = pl.ry; g.add(sp);
    sp.add(P.road({ length: len, width: 9 }));
    const pavL = P.sidewalk({ length: len, width: 3 }); pavL.position.x = -6.4; sp.add(pavL); const pavR = P.sidewalk({ length: len, width: 3 }); pavR.position.x = 6.4; sp.add(pavR);
  });
  // the road across the plaza gaps: a short link between spokes and plaza
  PLOTS.forEach((pl) => { const rr = (pl.k * Math.PI) / 3, mid = (MEME.plaza + MEME.ring[0]) / 2; const sp = new THREE.Group(); sp.position.set(Math.sin(rr) * mid, 0, -Math.cos(rr) * mid); sp.rotation.y = pl.ry; g.add(sp); const rd = P.road({ length: MEME.ring[0] - MEME.plaza + 1, width: 9 }); sp.add(rd); });
}

function lawnAndTrees(g) {
  const R = rng(13);
  // trees along the outer ring edge and behind the houses
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.2832 + R() * 0.06, rr = 98 + R() * 36; if (((a / (Math.PI / 3)) % 1) < 0.2 || ((a / (Math.PI / 3)) % 1) > 0.8) continue; place(g, P.tree({ height: 9 + R() * 5, crown: 3.3 + R() * 1.4, seed: 600 + i }), Math.cos(a) * rr, 0, Math.sin(a) * rr, R() * 6); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832 + 0.15, rr = MEME.plaza - 2.2; place(g, P.bench({}), Math.cos(a) * rr, 0.05, Math.sin(a) * rr, -a); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832 + 0.26, rr = 40.6; place(g, P.lampPost({ height: 9 }), Math.cos(a) * rr, 0.05, Math.sin(a) * rr, -a + Math.PI / 2); }
}

function flatHouse(w, h, d, color, seed) {
  const g = new THREE.Group(), R = rng(seed);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(color, 0.85, { surface: 'stucco', repeat: 3 })); wall.position.set(0, h / 2, 0); wall.castShadow = wall.receiveShadow = true; g.add(wall);
  for (const [sx, sz, ww, dd] of [[0, d / 2 - 0.2, w + 0.6, 0.8], [0, -d / 2 + 0.2, w + 0.6, 0.8]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.2, dd), M(0xf4efe6, 0.6)); p.position.set(sx, h + 0.6, sz); p.castShadow = true; g.add(p); }
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, d), M(0xf4efe6, 0.6)); p.position.set(sx * (w / 2 - 0.2), h + 0.6, 0); p.castShadow = true; g.add(p); }
  const gl = M(0xa9d8ff, 0.1, { metalness: 0.8, surface: 'none', emissive: 0x1d3550, emissiveIntensity: 0.35 }), fr = M(0xf4efe6, 0.5);
  for (let f = 0; f < 2; f++) for (let c = 0; c < 4; c++) { const x = (c - 1.5) * (w / 4), y = 3.2 + f * 4.6; if (f === 0 && (c === 1 || c === 2)) continue; for (const [ww, hh, zz, mm] of [[2.4, 2.8, 0.1, fr], [1.9, 2.3, 0.14, gl]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, 0.2), mm); o.position.set(x, y, d / 2 + zz); g.add(o); } }
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.8, 0.3), M(0x3b2a5a, 0.5, { surface: 'wood' })); door.position.set(0, 2.5, d / 2 + 0.12); g.add(door);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.4, 2.4), M(0xe94b3c, 0.6)); awn.position.set(0, 5.4, d / 2 + 1.1); g.add(awn);
  return g;
}

export const MEME_ENVIRONMENTS = {
  memeTown() {
    const g = new THREE.Group(); terrain(g, 33); ground(g); lawnAndTrees(g);
    // centre: fountain + the gate sign
    place(g, P.fountain({ radius: 6.5 }), 0, 0, 0);
    // 0 · Petryk: a calm pastel house, a fence, PETRYK everywhere
    { const p = PLOTS[0], [x, z] = p.at(0, 0); place(g, P.house({ w: 24, h: 12, d: 14, color: 0xffd9a0, roof: 0x3a6fd0, seed: 7, wall: 'stucco' }), x, 0, z, p.ry);
      [[-14, 6], [14, 6]].forEach(([lx, lz], i) => { const [fx, fz] = p.at(lx, lz + 6); place(g, P.fence({ length: 14, height: 1.4 }), fx, 0, fz, p.ry + Math.PI / 2); });
      const [sx, sz] = p.at(9, 20); place(g, P.nameSign({ text: 'PETRYK', w: 5.6, h: 1.8, post: true }), sx, 0, sz, p.ry);
      const [mx, mz] = p.at(-9, 19); place(g, P.mailbox({ color: 0xe94b3c }), mx, 0, mz, p.ry);
      for (const lx of [-12, 12]) { const [bx, bz] = p.at(lx, 9); place(g, P.bush({ size: 1.8, seed: lx + 40 }), bx, 0, bz); }
      const [tx, tz] = p.at(-22, -2); place(g, P.tree({ height: 12, crown: 4.2, seed: 91 }), tx, 0, tz); }
    // 1 · six seven: the house is the numerals
    { const p = PLOTS[1], [x, z] = p.at(0, -2); place(g, P.house67({}), x, 0, z, p.ry);
      for (const lx of [-17, 17]) { const [bx, bz] = p.at(lx, 14); place(g, P.bush({ size: 2.0, seed: lx + 70 }), bx, 0, bz); }
      for (const [lx, c] of [[-10, 0xe94b3c], [10, 0x2d63c8]]) { const [cx, cz] = p.at(lx, 13); const b = P.bench({}); place(g, b, cx, 0, cz, p.ry); } }
    // 2 · Cold Palmer: stadium + frozen pitch (the pitch is part of the plot: lawn in front, goal at its far end)
    { const p = PLOTS[2], [x, z] = p.at(0, -4); place(g, P.iceStadium({}), x, 0, z, p.ry);
      const [px, pz] = p.at(0, 21); place(g, P.smallPitch({ w: 38, d: 24 }), px, 0, pz, p.ry);
      for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const [tx, tz] = p.at(sx * (26 + (i % 2) * 3), 14 - i * 5); place(g, P.pine ? P.pine({ height: 11 + (i % 3) * 2 }) : P.tree({ height: 11, crown: 3.2, seed: 880 + i }), tx, 0, tz); } }
    // 3 · Tung Tung Sahur: a plain flat-roofed house, LED clock, a bed on the lawn?  no: just the house; the bat stands on the roof
    { const p = PLOTS[3], [x, z] = p.at(0, 0); place(g, flatHouse(24, 12, 14, 0x9fc2e8, 4), x, 0, z, p.ry);
      const [cx, cz] = p.at(0, 8.3); const clk = P.clockSign({ text: '3:00 AM', w: 6.4, h: 2.4 }); place(g, clk, cx, 9.3, cz, p.ry);
      for (const lx of [-14, 14]) { const [bx, bz] = p.at(lx, 10); place(g, P.bush({ size: 1.9, seed: lx + 20 }), bx, 0, bz); }
      const [mx, mz] = p.at(-10, 18); place(g, P.nameSign({ text: 'NO SLEEP', w: 5.4, h: 1.7, post: true }), mx, 0, mz, p.ry); }
    // 4 · Ohio: corn, a farmhouse, DUCK BANK and the road sign
    { const p = PLOTS[4];
      const [bx, bz] = p.at(0, -2); place(g, P.duckBank({}), bx, 0, bz, p.ry);
      for (const [lx, lz, rows, cols] of [[-31, -6, 10, 7], [31, -6, 10, 7], [-9, -34, 8, 18], [16, -34, 8, 14]]) { const [cx, cz] = p.at(lx, lz); place(g, P.cornField({ rows, cols, seed: 400 + Math.round(lx), height: 8 }), cx, 0, cz, p.ry); }
      const [fx, fz] = p.at(-23, 6); place(g, P.house({ w: 10, h: 6.5, d: 8, color: 0xf5e6c8, roof: 0xb5452f, seed: 2, wall: 'stucco' }), fx, 0, fz, p.ry + 0.3);
      const [sx, sz] = p.at(-6, 21); place(g, P.roadSign({}), sx, 0, sz, p.ry + 0.12); }
    // 5 · Skibidi: the toilet
    { const p = PLOTS[5], [x, z] = p.at(0, 0); place(g, P.skibidiToilet({ s: 1.45 }), x, 0, z, p.ry);
      for (const lx of [-17, 17]) { const [bx, bz] = p.at(lx, 10); place(g, P.bush({ size: 1.9, seed: lx + 99 }), bx, 0, bz); }
      const [mx, mz] = p.at(-12, 17); place(g, P.nameSign({ text: 'FLUSH ME', w: 5.4, h: 1.7, post: true }), mx, 0, mz, p.ry); }
    // the gate: MEME STREET over the road to the first house
    const gateP = plot(0.5, 56); const gate = P.welcomeGate({ text: 'MEME STREET', w: 24, h: 4.4, post: 10 }); place(g, gate, gateP.x, 0, gateP.z, gateP.ry);
    { const ep = plot(0.5, 96), er = new THREE.Group(); er.position.set(ep.x, 0, ep.z); er.rotation.y = ep.ry; g.add(er); er.add(P.road({ length: 120, width: 9 })); for (const sx of [-6.4, 6.4]) { const sw = P.sidewalk({ length: 120, width: 3 }); sw.position.x = sx; er.add(sw); } }
    const spots = { center: [0, 0] }; PLOTS.forEach((p, i) => { spots['house' + i] = p.at(0, 18); });
    return { group: g, lighting: 'brightDay', lens: 'epic', ground: 0, spots, cameraBounds: { x: [-200, 200], z: [-200, 200] } };
  },
};
