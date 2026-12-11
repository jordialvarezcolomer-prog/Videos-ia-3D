/**
 * SKY LEAGUE · COUNTRIES – theme + decor of every national district (shared by the single-pitch sets in skyleague.js
 * and by the 32 pitches of the hook city in skycity.js, so a country looks the same near and far).
 * decor({ g, place, R }) lays props in pitch coordinates: x ∈ [−30, 30], z ∈ [−20, 20], stands behind z = −26.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { applySurface } from './textures.js';
import { grassMaterial } from './fieldcity.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const O = (o, p) => { if (p.position) o.position.copy(p.position); if ('castShadow' in p) o.castShadow = p.castShadow; return o; };
const hexs = (n) => '#' + n.toString(16).padStart(6, '0');
const SPOTS = { center: [0, 0], kickoff: [0, 0], left: [-3.5, 1], right: [3.5, 0], penaltyR: [19, 0], penaltyL: [-19, 0], goalR: [27, 0], goalL: [-27, 0], keeperR: [28.6, 0], keeperL: [-28.6, 0], wingL: [-8, 8], wingR: [8, 8], bench: [-6, 14], edge: [0, 21], edgeR: [29, 20], stand: [0, -22] };
export { place, M, O, hexs, SPOTS };

/** common pitch: slab (optional), striped turf, lines, goals, floodlights, banner and stands in the team's colours */
/** common pitch: slab, striped turf, lines, goals, floodlights, banner and stands in the team's colours */
export function pitch(g, { seed = 1, turf = [0x4fa83a, 0x5cba44], rock = 0xa08a6a, edge = 0x5cba44, wide = 84, deep = 80, slab = true, standColors, bannerText, bannerColors, bannerTextColor, flagCountry, standRows = 7, lights = true, plot = false } = {}) {
  if (plot) return plotPitch(g, { seed, turf, wide, deep, standColors, bannerText, bannerColors, bannerTextColor, flagCountry, standRows });
  if (slab) { const slab = P.skySlab({ w: wide, d: deep, depth: 26, rock, edge, seed }); slab.position.set(0, 0, -4); g.add(slab); }
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep), grassMaterial({ colors: turf, stripes: 12, detail: [wide / 1.7, deep / 1.7], seed }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0, -4); grass.receiveShadow = true; g.add(grass);
  const line = M(0xffffff, 0.6, { surface: 'none' }), y = 0.02; let li = 0;
  const strip = (w, d, px, pz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), line); m.rotation.x = -Math.PI / 2; m.position.set(px, y + (li++) * 0.006, pz); m.receiveShadow = true; g.add(m); };
  const L = 30, W = 20;
  strip(0.3, 2 * W, 0, 0); strip(2 * L, 0.3, 0, W); strip(2 * L, 0.3, 0, -W); strip(0.3, 2 * W, -L, 0); strip(0.3, 2 * W, L, 0);
  for (const s of [-1, 1]) { strip(0.3, 18, s * (L - 8), 0); strip(8, 0.3, s * (L - 4), 9); strip(8, 0.3, s * (L - 4), -9); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 6.5, 64), line); ring.rotation.x = -Math.PI / 2; ring.position.y = y + 0.11; g.add(ring);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), line); dot.rotation.x = -Math.PI / 2; dot.position.y = y + 0.12; g.add(dot);
  place(g, P.soccerGoal({}), -L, 0, 0, 0); place(g, P.soccerGoal({}), L, 0, 0, Math.PI);
  place(g, P.stands({ length: 70, rows: standRows, colors: standColors, seed }), 0, 0, -W - 6);
  for (const s of [-1, 1]) place(g, P.stands({ length: 30, rows: 5, colors: standColors, seed: seed + s + 3 }), s * (L + 12), 0, -4, -s * Math.PI / 2);
  if (bannerText) place(g, P.banner({ text: bannerText, colors: bannerColors, textColor: bannerTextColor, w: 26, h: 5.2 }), 0, 6 + standRows * 1.2 + 4, -W - 6 - standRows * 2.2 - 1.5);
  if (flagCountry) for (const s of [-1, 1]) place(g, P.flag({ country: flagCountry, size: 6, pole: 13 }), s * 34, 0, -W - 2, 0);
  if (lights) for (const s of [-1, 1]) place(g, P.floodlight({ height: 24 }), s * 42, 0, -30, s > 0 ? -0.4 : 0.4);
  return g;
}

/** the same pitch dropped into ONE plot of the island stadium (100 × 100 studs between the grass-topped walls): no slab, no
 *  floodlights (the stadium has its masts), shallower side stands so nothing pokes through the walls */
function plotPitch(g, { seed, turf, standColors, bannerText, bannerColors, bannerTextColor, flagCountry, standRows }) {
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(98, 98), grassMaterial({ colors: turf, stripes: 12, detail: [98 / 1.7, 98 / 1.7], seed }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0.0, 0); grass.receiveShadow = true; g.add(grass);
  const line = M(0xffffff, 0.6, { surface: 'none' }), y = 0.02; let li = 0;
  const strip = (w, d, px, pz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), line); m.rotation.x = -Math.PI / 2; m.position.set(px, y + (li++) * 0.006, pz); m.receiveShadow = true; g.add(m); };
  const L = 30, W = 20;
  strip(0.3, 2 * W, 0, 0); strip(2 * L, 0.3, 0, W); strip(2 * L, 0.3, 0, -W); strip(0.3, 2 * W, -L, 0); strip(0.3, 2 * W, L, 0);
  for (const s of [-1, 1]) { strip(0.3, 18, s * (L - 8), 0); strip(8, 0.3, s * (L - 4), 9); strip(8, 0.3, s * (L - 4), -9); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 6.5, 64), line); ring.rotation.x = -Math.PI / 2; ring.position.y = y + 0.11; g.add(ring);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), line); dot.rotation.x = -Math.PI / 2; dot.position.y = y + 0.12; g.add(dot);
  place(g, P.soccerGoal({}), -L, 0, 0, 0); place(g, P.soccerGoal({}), L, 0, 0, Math.PI);
  const rows = Math.min(standRows, 4);
  place(g, P.stands({ length: 70, rows, colors: standColors, seed }), 0, 0, -W - 6);
  for (const s of [-1, 1]) place(g, P.stands({ length: 30, rows: 3, colors: standColors, seed: seed + s + 3 }), s * (L + 9), 0, -4, -s * Math.PI / 2);
  if (bannerText) place(g, P.banner({ text: bannerText, colors: bannerColors, textColor: bannerTextColor, w: 26, h: 5.2 }), 0, 6 + rows * 1.2 + 4, -W - 6 - rows * 2.2 - 1.5);
  if (flagCountry) for (const s of [-1, 1]) place(g, P.flag({ country: flagCountry, size: 6, pole: 13 }), s * 34, 0, -W - 2, 0);
  return g;
}

export const cluster = (R, n, fn) => { for (let i = 0; i < n; i++) fn(i, R); };

export const COUNTRIES = {
  // ───────────────────────── Brazil: beach pitch, palms, samba drums, hammock ─────────────────────────
  brazil: {
    seed: 21,
    theme: { turf: [0x3fae4a, 0x4cc255], rock: 0xc9a46a, edge: 0xe8cf8d, standColors: [0xffd51a, 0x0a8f3c, 0x1b4fb3, 0xffffff, 0xffd51a], bannerText: 'BRAZIL', bannerColors: ['#0a8f3c', '#ffd51a', '#1b4fb3'], bannerTextColor: '#ffffff', flagCountry: 'brazil' },
    decor: ({ g, place, R }) => {
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(84, 11), M(0xeed7a0, 1, { surface: 'stone', repeat: 8 })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.04, 26.5); sand.receiveShadow = true; g.add(sand);   // beach strip along the near touchline
      cluster(R, 9, (i) => place(P.palm({ height: 10 + R() * 4, seed: i + 3 }), -38 + i * 9.5 + R() * 2, 0, i % 3 === 0 ? 17 + R() * 3 : -52 - R() * 4, R() * 6));
      cluster(R, 2, (i) => place(P.palm({ height: 11, seed: i + 30 }), (i ? 1 : -1) * 41, 0, 22, R() * 6));
      for (const [x, z, c] of [[-14, 30, 0xe94b3c], [6, 29, 0x2d63c8], [24, 30, 0xf3c623]]) { place(P.umbrella({ color: c, s: 1.5 }), x, 0, z, R() * 3); }
      place(P.hammock({ w: 7 }), -37.5, 0, 9, Math.PI / 2, 1);          // the keeper's hammock hangs behind his goal (left)
      for (const [x, z] of [[-9, 14], [-6, 15.5], [-3, 14.2], [0, 15.6]]) place(P.drum({ color: [0xe94b3c, 0xf3c623, 0x2d63c8, 0x3fae5a][Math.abs(x) % 4], s: 1.1 }), x, 0, z + 5, R() * 6);
    },
  },
  // ───────────────────────── Japan: sakura, torii gates, paper lanterns ─────────────────────────
  japan: {
    seed: 33,
    theme: { turf: [0x4fae5a, 0x5cc268], rock: 0x8f8a86, edge: 0x6fbf6a, standColors: [0x1d4fd8, 0xffffff, 0xe94b3c, 0x1d4fd8, 0xffffff], bannerText: 'JAPAN', bannerColors: ['#ffffff', '#f2f2f2'], bannerTextColor: '#bc002d', flagCountry: 'japan' },
    decor: ({ place, R }) => {
      for (const s of [-1, 1]) place(P.torii({ w: 13, h: 9 }), s * 36.5, 0, 0, Math.PI / 2);
      cluster(R, 10, (i) => place(P.sakura({ height: 10 + R() * 4, crown: 4.5 + R() * 1.5, seed: i + 5 }), -38 + i * 8.4 + R() * 3, 0, -33 - (i % 3) * 4 + (i % 2) * 40 + (i % 2 ? 4 : 0), R() * 6));
      cluster(R, 14, (i) => place(P.paperLantern({ r: 0.9 }), -30 + i * 4.6, 9 + R() * 2, 24 + (i % 2) * 2, 0));
    },
  },
  // ───────────────────────── Italy: Colosseum stands, cypresses, pasta ─────────────────────────
  italy: {
    seed: 45,
    theme: { turf: [0x4fa83a, 0x5cba44], rock: 0xb8a58a, edge: 0x7fb85a, wide: 110, deep: 92, standRows: 2, standColors: [0x1a6ae0, 0xffffff, 0xce2b37, 0x009246], bannerText: 'ITALY', bannerColors: ['#009246', '#ffffff', '#ce2b37'], bannerTextColor: '#10202c', flagCountry: 'italy' },
    decor: ({ place, R }) => {
      place(P.colosseum({ radius: 44, arc: Math.PI * 0.8, tiers: 3, h: 6.5 }), 0, 0, 12);
      for (const s of [-1, 1]) cluster(R, 4, (i) => place(P.pine({ height: 9 + R() * 3, color: 0x2a6b3a }), s * (34 + i * 3.2), 0, 22 + (i % 2) * 4));
      for (const [x, z] of [[-12, 25], [12, 25]]) place(P.teaSet({ s: 1.4 }), x, 0, z);
      place(P.pasta({}), 0, 0, 24);
    },
  },
  // ───────────────────────── England: a private rain cloud, umbrellas, tea, red phone boxes, clock tower ─────────────────────────
  england: {
    seed: 57, lighting: 'overcast',
    theme: { turf: [0x3f9e4a, 0x4aae55], rock: 0x7f8a96, edge: 0x4f9e50, standColors: [0xf6f6f6, 0xcf142b, 0x14234d, 0xf6f6f6], bannerText: 'ENGLAND', bannerColors: ['#ffffff', '#ffffff'], bannerTextColor: '#cf142b', flagCountry: 'england' },
    decor: ({ g, place, R }) => {
      const cloud = P.rainCloud({ size: 9, fall: 17, seed: 4 }); cloud.userData.home = [0, 17, 0]; place(cloud, 0, 17, 0);
      const box = () => { const b = new THREE.Group(); b.add(new THREE.Mesh(P.rbox(2, 4.2, 2, 0.12), M(0xd8202e, 0.4, { surface: 'paint' }))); const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.2), M(0xcfe8ff, 0.1, { emissive: 0xfff2b0, emissiveIntensity: 0.4, surface: 'none' })); win.position.set(0, 2.4, 1.02); b.children[0].position.y = 2.1; b.add(win); b.traverse((o) => { o.castShadow = true; }); return b; };
      for (const x of [-38, 38]) place(box(), x, 0, 12, x > 0 ? -0.5 : 0.5);
      // clock tower behind the stands
      const tw = new THREE.Group(); tw.add(O(new THREE.Mesh(P.rbox(5.5, 30, 5.5, 0.3), M(0xc9b48a, 0.95, { surface: 'stone', repeat: 2 })), { position: new THREE.Vector3(0, 15, 0), castShadow: true }));
      tw.add(O(new THREE.Mesh(new THREE.ConeGeometry(4.3, 8, 4).rotateY(Math.PI / 4), M(0x3a6a5a, 0.7, { surface: 'metal' })), { position: new THREE.Vector3(0, 34, 0), castShadow: true }));
      const clock = P.wallClock({ r: 2.1 }); clock.position.set(0, 25, 2.8); tw.add(clock); place(tw, -26, 0, -52);
      cluster(R, 8, (i) => place(P.umbrella({ color: [0xd8202e, 0x14234d, 0xffffff][i % 3], s: 1.3 }), -28 + i * 8, 0, 24 + (i % 2) * 2.4, R() * 6));
      place(P.teaSet({ s: 1.5 }), 12, 0, 24); place(P.teaSet({ s: 1.5 }), -12, 0, 25);
    },
  },
  // ───────────────────────── Argentina: asado, sky-blue stripes, obelisk ─────────────────────────
  argentina: {
    seed: 69,
    theme: { turf: [0x4aa83a, 0x58b842], rock: 0xa58f6a, edge: 0x7cb85a, standColors: [0x74c0f0, 0xffffff, 0x74c0f0, 0xffffff], bannerText: 'ARGENTINA', bannerColors: ['#74c0f0', '#ffffff', '#74c0f0'], bannerTextColor: '#14181f', flagCountry: 'argentina' },
    decor: ({ place, R }) => {
      for (const [x, z] of [[-18, 25], [0, 26], [18, 25]]) place(P.parrilla({ w: 5.4 }), x, 0, z, Math.PI);
      place(P.crate({ size: 1.8 }), -9, 0, 25); place(P.crate({ size: 1.8 }), 9.5, 0, 26.5, 0.5); place(P.bench({ w: 6 }), 8.8, 0, 29, Math.PI);
      const ob = new THREE.Group(); ob.add(O(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 36, 4).rotateY(Math.PI / 4), M(0xf3efe6, 0.9, { surface: 'concrete', repeat: 2 })), { position: new THREE.Vector3(0, 18, 0), castShadow: true }));
      ob.add(O(new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 4).rotateY(Math.PI / 4), M(0xf3efe6, 0.9, { surface: 'concrete' })), { position: new THREE.Vector3(0, 38, 0) })); place(ob, 36, 0, -50);
      cluster(R, 8, (i) => place(P.tree({ height: 8 + R() * 3, crown: 3.4, seed: i + 70 }), -40 + i * 11, 0, -52 - R() * 5, R() * 6));
    },
  },
  // ───────────────────────── Netherlands: windmills, tulips, bikes, a canal ─────────────────────────
  netherlands: {
    seed: 81,
    theme: { turf: [0x4fb83a, 0x60c84a], rock: 0x9a8f7c, edge: 0x66c050, standColors: [0xff7a14, 0xffffff, 0xff7a14, 0x21468b], bannerText: 'NETHERLANDS', bannerColors: ['#ff7a14', '#ff9a3a'], bannerTextColor: '#ffffff', flagCountry: 'netherlands' },
    decor: ({ g, place, R }) => {
      const canal = new THREE.Mesh(new THREE.PlaneGeometry(84, 4), new THREE.MeshStandardMaterial({ color: 0x3aa0e0, roughness: 0.5, metalness: 0, emissive: 0x1d5f95, emissiveIntensity: 0.3 })); canal.rotation.x = -Math.PI / 2; canal.position.set(0, 0.05, 27); g.add(canal);
      place(P.windmill({ h: 18, spin: 1.1, seed: 1 }), -34, 0, -34); place(P.windmill({ h: 24, spin: 0.8, seed: 2 }), 30, 0, -42); place(P.windmill({ h: 14, spin: 1.3, seed: 3 }), 0, 0, -58);
      place(P.windmill({ h: 12, spin: 1.4, seed: 4 }), 40, 0, 20, -0.8);        // the one that blows the ball back
      for (let i = 0; i < 4; i++) place(P.tulips({ length: 14, rows: 3, seed: i + 1 }), -30 + i * 20, 0, 31, 0);
      cluster(R, 6, (i) => place(P.bicycle({ color: [0xe94b3c, 0xf3c623, 0x2d63c8, 0x3fae5a][i % 4] }), -32 + i * 4.2, 0, 22.5, 0.4 + (i % 2) * 2.6));
    },
  },
  // ───────────────────────── Egypt: pyramids, palms, torches ─────────────────────────
  egypt: {
    seed: 93, lighting: 'goldenHour',
    theme: { turf: [0x5aa83a, 0x68b844], rock: 0xd8b878, edge: 0xe2c887, standColors: [0xd8202e, 0xffffff, 0x14181f, 0xe2c887], bannerText: 'EGYPT', bannerColors: ['#ce1126', '#ffffff', '#000000'], bannerTextColor: '#f6c21c', flagCountry: 'egypt' },
    decor: ({ g, place, R }) => {
      const dune = new THREE.Mesh(new THREE.PlaneGeometry(84, 12), M(0xe9cf92, 1, { surface: 'stone', repeat: 8 })); dune.rotation.x = -Math.PI / 2; dune.position.set(0, 0.04, 28); dune.receiveShadow = true; g.add(dune);
      place(P.pyramid({ w: 34, h: 24 }), -4, 0, -66); place(P.pyramid({ w: 24, h: 17 }), 32, 0, -60); place(P.pyramid({ w: 18, h: 13 }), -38, 0, -50);
      cluster(R, 6, (i) => place(P.palm({ height: 9 + R() * 3, seed: i + 11 }), -36 + i * 14, 0, 25 + R() * 4, R() * 6));
      cluster(R, 6, (i) => place(P.paperLantern({ r: 0.8, color: 0xffb02e }), -30 + i * 12, 8, 21, 0));
    },
  },
  // ───────────────────────── The final: Brazil v Japan, gold hour, trophy ─────────────────────────
  final: {
    seed: 105, lighting: 'goldenHour',
    theme: { turf: [0x4fb83e, 0x62cc4a], rock: 0xb09a74, edge: 0x7cd05c, standColors: [0xffd51a, 0x1d4fd8, 0xffffff, 0x0a8f3c, 0xbc002d], bannerText: 'SKY LEAGUE FINAL', bannerColors: ['#ffb71c', '#fff0a6', '#ffb71c'], bannerTextColor: '#6a2b00', standRows: 8 },
    decor: ({ g, place, R }) => {
      place(P.trophy({ s: 1.5 }), 0, 0, -23);
      for (const [c, x] of [['brazil', -1], ['japan', 1]]) for (let i = 0; i < 3; i++) place(P.flag({ country: c, size: 6, pole: 13 }), x * (24 + i * 7), 0, -23.5);
      place(P.scoreboard({ home: 'BRA', away: 'JPN', hs: 0, as: 0, time: "90'" }), 0, 11, -58);
      const dust = P.pollen({ count: 900, size: [90, 30, 70], seed: 9, color: 0xffe9a0 }); place(dust, 0, 4, -6);
    },
  },
};
