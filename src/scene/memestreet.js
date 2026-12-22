/**
 * MEME STREET – one long, pretty street (v2 of "In this town, every house is a meme").
 * ---------------------------------------------------------------------------
 * The street runs along -z (x = 0 is the middle of the road, 16 wide); sidewalks at |x| 8..12, lawns up to the houses.
 * Four pairs of houses, left side x = -34 (faces +x), right side x = +34 (faces -x):
 *   z = -30   k0 Petryk (L)       k1 six seven (R)
 *   z = -86   k2 HUS (L)          k3 Tung Tung Sahur (R)
 *   z = -142  k4 Cole Palmer (L)  k5 Mewing (R)
 *   z = -198  k6 NPC (L)          k7 Press F (R)
 * `plot(k)` → { x, z, ry, at(lx, lz) }: local +z points at the street (the front lawn), local x is sideways.
 * Houses with a `tick` (HUS, Tung) are PROPS placed by the episode, the rest is static scenery of the environment.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const put = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };

export const STREET = { w: 16, side: 34, zs: [-30, -86, -142, -198], end: -250 };
export const plot = (k) => {
  const left = k % 2 === 0, z = STREET.zs[k >> 1], x = left ? -STREET.side : STREET.side, ry = left ? Math.PI / 2 : -Math.PI / 2;
  const c = Math.cos(ry), s = Math.sin(ry);
  return { k, x, z, ry, left, at: (lx = 0, lz = 0) => [x + lx * c + lz * s, z - lx * s + lz * c] };
};
export const PLOTS = [0, 1, 2, 3, 4, 5, 6, 7].map(plot);

function groundAndSky(g) {
  const R = rng(5);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), M(0x78c85a, 0.95, { surface: 'grass', repeat: 200 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.05; lawn.receiveShadow = true; g.add(lawn);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28 + R() * 0.2, d = 360 + R() * 80; put(g, P.hill({ radius: 80 + R() * 70, height: 26 + R() * 40, color: i % 2 ? 0x6fb860 : 0x5ca850, seed: 50 + i }), Math.cos(a) * d, -2, -100 + Math.sin(a) * d); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.28 + R(), d = 160 + R() * 220; put(g, P.cloud({ size: 10 + R() * 10, seed: 70 + i }), Math.cos(a) * d, 80 + R() * 60, -100 + Math.sin(a) * d); }
}

function street(g) {
  const len = 380, mid = (STREET.end + 130) / 2;   // z from +130 to -250
  const road = P.road({ length: len, width: STREET.w }); road.position.set(0, 0.02, mid); g.add(road);
  for (const s of [-1, 1]) {
    const sw = P.sidewalk({ length: len, width: 4.2 }); sw.position.set(s * (STREET.w / 2 + 2.3), 0.03, mid); g.add(sw);
    const cb = P.curb({ length: len }); cb.position.set(s * (STREET.w / 2 + 0.1), 0, mid); g.add(cb);
  }
  // crossings in front of every pair and an end plaza
  for (const z of STREET.zs) for (let i = -3; i <= 3; i++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.2), M(0xffffff, 0.7, { surface: 'paint' })); st.rotation.x = -Math.PI / 2; st.position.set(i * 2, 0.045, z + 17); g.add(st); }
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(22, 48), M(0xc9b690, 0.85, { surface: 'stone', repeat: 5 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, STREET.end + 8); plaza.receiveShadow = true; g.add(plaza);
  put(g, P.fountain({ radius: 6.5 }), 0, 0, STREET.end + 8);
}

function dressing(g) {
  const R = rng(11);
  // lamps + trees + benches + cars along both pavements, string lights across the road
  for (let z = 60; z > STREET.end + 14; z -= 28) for (const s of [-1, 1]) {
    const l = P.streetLamp({ height: 10.5 }); put(g, l, s * 10.6, 0.05, z, s > 0 ? Math.PI : 0);
  }
  for (let z = 70; z > STREET.end + 20; z -= 14) for (const s of [-1, 1]) {
    if (Math.abs(((z - 70) % 28)) < 1) continue; if (R() < 0.18) continue;
    put(g, P.tree({ height: 10.5 + R() * 3, crown: 3.6 + R(), seed: Math.round(z) * 3 + (s > 0 ? 1 : 0), leaf: [0x3f9e32, 0x62c142, 0xf08ab4] }), s * 11.2, 0.05, z - 7);
  }
  [[-58, -1], [-114, 1], [-170, -1], [-226, 1]].forEach(([z, s], i) => put(g, P.car({ color: [0xe94b3c, 0x2d63c8, 0xf3c623, 0x3fae5a][i], seed: i }), s * 6.2, 0, z, 0));
  for (let z = 56; z > STREET.end + 24; z -= 28) g.add(P.stringLights({ a: [-10.6, 10.2, z - 14], b: [10.6, 10.2, z - 14], sag: 1.6, n: 26, seed: Math.round(z) }));
  for (const z of [-58, -114, -170]) for (const s of [-1, 1]) put(g, P.bench({}), s * 9.4, 0.05, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  // street furniture and small life: hydrants, mailboxes, bikes, dogs, pigeons, bins, planters
  for (let i = 0; i < 14; i++) { const z = 50 - i * 22 + R() * 6, s = i % 2 ? 1 : -1; if (Math.abs(((z + 30) % 56)) < 8) continue; put(g, P.hydrant(), s * 8.9, 0.05, z); }
  for (let i = 0; i < 10; i++) { const z = 30 - i * 29 + R() * 5, s = i % 2 ? 1 : -1; put(g, P.mailbox({ color: [0xe94b3c, 0x2d63c8, 0xf3c623][i % 3] }), s * 11.6, 0.05, z, s > 0 ? Math.PI / 2 : -Math.PI / 2); }
  for (let i = 0; i < 8; i++) { const z = 22 - i * 33, s = i % 2 ? -1 : 1; put(g, P.bicycle({ color: [0xe94b3c, 0x2d63c8, 0xf3c623, 0x3fae5a][i % 4] }), s * 11.2, 0.05, z + 3, s > 0 ? Math.PI / 2 : -Math.PI / 2); }
  for (let i = 0; i < 8; i++) { const z = 10 - i * 32 + R() * 6, s = i % 2 ? 1 : -1; put(g, P.dog({ color: [0xc8894a, 0xf3ece0, 0x3a2a1c, 0xd9b27a][i % 4] }), s * 10.2, 0.05, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.55); }
  for (let i = 0; i < 18; i++) { const z = 40 - i * 15 + R() * 5, s = i % 2 ? 1 : -1; put(g, P.pigeon({}), s * (9.2 + R() * 2.4), 0.05, z, R() * 6.28, 0.28); }
  // a far skyline closing the street, with warm lit windows
  for (let i = 0; i < 16; i++) { const a = -1 + (i / 15) * 2, h = 50 + R() * 110; put(g, P.skyscraper({ w: 18 + R() * 12, h, d: 18 + R() * 10, color: [0xbfe0ff, 0xe8d8c8, 0xd0c4f0, 0xf4e4c0][i % 4], seed: 80 + i }), a * 150, 0, -420 - R() * 60); }
}

function plotYard(g, p, { fence = true, beds = true } = {}) {
  if (fence) for (const lx of [-9, 9]) { const [fx, fz] = p.at(lx, 23); put(g, P.fence({ length: 8, height: 1.3 }), fx, 0, fz, p.ry + Math.PI / 2 + Math.PI / 2); }
  if (beds) for (const lx of [-11, 11]) { const [bx, bz] = p.at(lx, 11); put(g, P.flowerBed({ length: 6, width: 1.4, seed: p.k * 9 + lx }), bx, 0, bz, p.ry); const [sx, sz] = p.at(lx * 1.35, 17); put(g, P.bush({ size: 1.8, seed: p.k + lx }), sx, 0, sz); }
}

const NEON = [0xff3ea5, 0x3ef0ff, 0xffc83e, 0x8a5bff, 0x3eff9a, 0xff6a3e, 0x3ea0ff, 0xff3e5a];
const FRONT = [[24, 13], [34, 26], [26, 15], [26, 12], [34, 13], [24, 11], [26, 12], [28, 13]];   // [width, roof height] of each plot
function neon(g) {   // glowing frames: roof edge, kerb-side strip, plus a few coloured lights down the street
  PLOTS.forEach((p) => {
    const [w, h] = FRONT[p.k], col = NEON[p.k], mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const bar = (lx, ly, lz, bw, bh, bd) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); const [x, z] = p.at(lx, lz); m.position.set(x, ly, z); m.rotation.y = p.ry; g.add(m); };
    bar(0, h + 1.6, 8.0, w + 1, 0.28, 0.28); bar(-w / 2, h * 0.5 + 0.8, 8.0, 0.28, h, 0.28); bar(w / 2, h * 0.5 + 0.8, 8.0, 0.28, h, 0.28);
    bar(0, 0.35, 22.5, w + 4, 0.2, 0.3);                                   // glowing line at the kerb
  });
  [[-20, 0xff3ea5], [-70, 0x3ef0ff], [-125, 0xffc83e], [-180, 0xff3ea5], [-225, 0x3ef0ff]].forEach(([z, c], i) => { const L = new THREE.PointLight(c, 420, 80, 1.7); L.position.set(i % 2 ? 9 : -9, 11, z); g.add(L); });
}

function buildStreet({ houses = true, night = false, sport = false } = {}) {
    const g = new THREE.Group(); groundAndSky(g); street(g); dressing(g); if (night) neon(g);
    if (sport) {
      const mk = [() => P.footballHouse({}), () => P.hoopHouse({}), () => P.boxingHouse({}), () => P.surfHouse({}), () => P.f1House({}), () => P.skateHouse({}), () => P.tennisHouse({}), () => P.rugbyHouse({})];
      PLOTS.forEach((p) => { const [x, z] = p.at(0, 0); put(g, mk[p.k](), x, 0, z, p.ry); plotYard(g, p, { fence: false, beds: p.k % 2 === 0 }); });
      for (let z = 60; z > STREET.end + 14; z -= 40) g.add(P.sportBanners({ a: [-10.6, 12, z - 20], b: [10.6, 12, z - 20], sag: 1.6, n: 12, seed: Math.round(z) }));
    } else if (houses) {
    // 0 Petryk: pastel house, fence, name sign
    { const p = PLOTS[0], [x, z] = p.at(0, 0); put(g, P.rabbitHouse({}), x, 0, z, p.ry); plotYard(g, p, { beds: false }); }
    // 1 six seven
    { const p = PLOTS[1], [x, z] = p.at(0, -2); put(g, P.house67({}), x, 0, z, p.ry);
      for (const lx of [-15, 15]) { const [bx, bz] = p.at(lx, 15); put(g, P.bush({ size: 2.1, seed: lx + 70 }), bx, 0, bz); } }
    // 2 HUS: prop (bounces); lawn + flowers only
    { const p = PLOTS[2]; plotYard(g, p, { fence: false }); const [sx, sz] = p.at(-11, 22); put(g, P.nameSign({ text: 'SAY IT FAST', w: 6.2, h: 1.8, post: true }), sx, 0, sz, p.ry); }
    // 3 Tung: flat house with the LED clock; the log-man is a prop on the roof
    { const p = PLOTS[3], [x, z] = p.at(0, 0); put(g, P.house({ w: 26, h: 12, d: 14, color: 0x9fc2e8, roof: 0x2a3550, seed: 4, wall: 'stucco' }), x, 0, z, p.ry);
      const [cx, cz] = p.at(0, 8.3); put(g, P.clockSign({ text: '3:00 AM', w: 6.4, h: 2.4 }), cx, 9.0, cz, p.ry); plotYard(g, p); }
    // 4 Cold Palmer
    { const p = PLOTS[4], [x, z] = p.at(0, -3); put(g, P.iceStadium({}), x, 0, z, p.ry); plotYard(g, p, { fence: false, beds: false }); }
    // 5 mewing
    { const p = PLOTS[5], [x, z] = p.at(0, 0); const sh = P.mewingShop({}); put(g, sh, x, 0, z, p.ry); g.userData.pole = sh; plotYard(g, p, { fence: false }); }
    // 6 NPC
    { const p = PLOTS[6], [x, z] = p.at(0, 0); put(g, P.npcHouse({}), x, 0, z, p.ry); plotYard(g, p); }
    // 7 funeral home
    { const p = PLOTS[7], [x, z] = p.at(0, 0); put(g, P.funeralHome({}), x, 0, z, p.ry); }
    } else PLOTS.forEach((p) => plotYard(g, p, { fence: p.k % 2 === 0, beds: p.k !== 0 }));
    // the gate over the street's start
    put(g, sport ? P.welcomeGate({ text: 'SPORT STREET', w: 22, h: 4.4, post: 10 }) : P.welcomeGate({ text: 'MEME STREET', w: 24, h: 4.4, post: 10 }), 0, 0, 30, 0);
    const spots = { gate: [0, 36], start: [0, 24] }; PLOTS.forEach((p, i) => { spots['house' + i] = p.at(0, 22); });
    return { group: g, lighting: night ? 'memeNight' : sport ? 'champDay' : 'memeDusk', lens: 'epic', ground: 0, spots, cameraBounds: { x: [-200, 200], z: [-400, 200] } };
}

export const MEMESTREET_ENVIRONMENTS = {
  memeStreet: () => buildStreet({}),
  memeStreetNight: () => buildStreet({ night: true }),
  memeStreetBare: () => buildStreet({ houses: false }),
  sportStreet: () => buildStreet({ sport: true }),
};
