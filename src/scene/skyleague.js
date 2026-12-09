/**
 * SKY LEAGUE ENVIRONMENTS – "In this town we play a football league between the clouds."
 * ---------------------------------------------------------------------------
 * skyLeague     the hook: a gigantic floating city of 32 pitches around a tower, clouds all around (the camera rushes in)
 * skyBrazil … skyEgypt   one themed floating pitch per country (same pitch geometry, spots and scale as `soccerField`,
 *                        so every soccer clip, recipe and framing works unchanged)
 * skyFinal      the final: Brazil v Japan, gold hour, trophy, full stands
 *
 * A pitch is a rock slab with NO walls, fences or edges (the whole joke), a sea of clouds below, and distant
 * pitches in the haze. Pitch: x ∈ [−30, 30], z ∈ [−20, 20], goals at x = ±30, stands behind z = −26.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { applySurface } from './textures.js';
import { TEAMS } from '../library/kits.js';
import { hookLayout, HOOK_CLEAR } from './skyleague_layout.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const O = (o, p) => { if (p.position) o.position.copy(p.position); if ('castShadow' in p) o.castShadow = p.castShadow; return o; };
const hexs = (n) => '#' + n.toString(16).padStart(6, '0');
const SPOTS = { center: [0, 0], kickoff: [0, 0], left: [-3.5, 1], right: [3.5, 0], penaltyR: [19, 0], penaltyL: [-19, 0], goalR: [27, 0], goalL: [-27, 0], keeperR: [28.6, 0], keeperL: [-28.6, 0], wingL: [-8, 8], wingR: [8, 8], bench: [-6, 14], edge: [0, 21], edgeR: [29, 20], stand: [0, -22] };

/** sea of clouds under and around a pitch + distant mini pitches in the haze */
function sky(g, seed, { minis = 8, turf = [0x4fa83a, 0x5cba44], low = -34 } = {}) {
  const R = rng(seed);
  for (let i = 0; i < 46; i++) { const a = R() * Math.PI * 2, d = 50 + R() * 190; place(g, P.cloud({ size: 9 + R() * 12, seed: seed + i, kind: R() < 0.35 ? 'stratus' : 'cumulus' }), Math.cos(a) * d, low - R() * 36, Math.sin(a) * d, R() * 6); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + R() * 0.4, d = 170 + R() * 90; place(g, P.cloud({ size: 16 + R() * 12, seed: seed + 99 + i }), Math.cos(a) * d, -6 + R() * 40, Math.sin(a) * d, R() * 6); }
  const minisG = [];
  for (let i = 0; i < minis; i++) { const a = (i / minis) * Math.PI * 2 + R() * 0.5, d = 105 + R() * 95; const m = miniPitch({ seed: seed + 300 + i, turf }); place(g, m, Math.cos(a) * d, -14 + R() * 56, Math.sin(a) * d - 25, R() * 6, 1.1 + R() * 0.8); minisG.push([m, R() * 6, 0.1 + R() * 0.08]); }
  g.add(P.birdFlock({ count: 11, radius: 46, speed: 0.07, seed })); g.children.at(-1).position.set(0, 26, -30);
  return minisG;
}

/** simplified far pitch: rock cone + green plate with lines + two goals + one flag */
export function miniPitch({ seed = 1, turf = [0x4fa83a, 0x5cba44], flagColor } = {}) {
  const R = rng(seed), g = new THREE.Group(), W = 40, D = 26;
  const tex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = hexs(turf[i % 2]); x.fillRect(i * 32, 0, 33, 160); } x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(8, 8, 240, 144); x.beginPath(); x.moveTo(128, 8); x.lineTo(128, 152); x.stroke(); x.beginPath(); x.arc(128, 80, 22, 0, 7); x.stroke(); x.strokeRect(8, 48, 34, 64); x.strokeRect(214, 48, 34, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })));
  g.children[0].position.y = -0.5; g.children[0].receiveShadow = true;
  const geo = new THREE.ConeGeometry(W * 0.52, 16 + R() * 8, 14, 3), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + R() * 0.3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.7); } geo.computeVertexNormals();
  const cone = new THREE.Mesh(geo, M(0xa08a6a, 1, { flatShading: true, surface: 'stone', repeat: 3 })); cone.rotation.x = Math.PI; cone.position.y = -9.5; cone.castShadow = true; g.add(cone);
  for (const s of [-1, 1]) place(g, P.soccerGoal({ w: 7, h: 2.6, d: 1.8 }), s * (W / 2 - 1), 0, 0, s > 0 ? Math.PI : 0);
  place(g, P.stands({ length: 34, rows: 3, seed: seed % 9 }), 0, 0, -D / 2 - 1.5, 0, 0.7);
  place(g, P.flag({ country: ['brazil', 'japan', 'italy', 'england', 'argentina', 'netherlands', 'egypt'][seed % 7], size: 6, pole: 11 }), W / 2 - 2, 0, -D / 2 - 1);
  return g;
}

/** common pitch: slab, striped turf, lines, goals, floodlights, banner and stands in the team's colours */
function pitch(g, { seed = 1, turf = [0x4fa83a, 0x5cba44], rock = 0xa08a6a, edge = 0x5cba44, wide = 84, deep = 80, standColors, bannerText, bannerColors, bannerTextColor, flagCountry, standRows = 7, lights = true } = {}) {
  { const slab = P.skySlab({ w: wide, d: deep, depth: 26, rock, edge, seed }); slab.position.set(0, 0, -4); g.add(slab); }
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 12; i++) { x.fillStyle = hexs(turf[i % 2]); x.fillRect(i * (512 / 12), 0, 512 / 12 + 1, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep), applySurface(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 'turf', 22));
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

/** every themed pitch shares this wrapper: sky, minis that drift, update(t) */
function country({ seed, theme, decor, lighting = 'brightDay', minisTurf, tickers = [] }) {
  const g = new THREE.Group(), tick = [];
  const keep = (o) => { o.traverse((c) => { if (c.userData.tick) tick.push(c); }); return o; };
  const minis = sky(g, seed, { turf: minisTurf || theme.turf });
  pitch(g, { seed, ...theme });
  decor({ g, keep, R: rng(seed + 7), place: (o, ...a) => keep(place(g, o, ...a)) });
  const update = (t) => { for (const o of tick) o.userData.tick(t); for (const [m, ph, sp] of minis) m.position.y += Math.sin(t * sp * 2 + ph) * 0.004; };
  g.traverse((o) => { if (o.userData.tick && !tick.includes(o)) tick.push(o); });
  return { group: g, lighting, lens: 'epic', ground: 0, update, spots: SPOTS, cameraBounds: { x: [-70, 70], z: [-45, 70] } };
}

const cluster = (R, n, fn) => { for (let i = 0; i < n; i++) fn(i, R); };

export const SKY_ENVIRONMENTS = {
  // ───────────────────────── Brazil: beach pitch, palms, samba drums, hammock ─────────────────────────
  skyBrazil: () => country({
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
  }),
  // ───────────────────────── Japan: sakura, torii gates, paper lanterns ─────────────────────────
  skyJapan: () => country({
    seed: 33,
    theme: { turf: [0x4fae5a, 0x5cc268], rock: 0x8f8a86, edge: 0x6fbf6a, standColors: [0x1d4fd8, 0xffffff, 0xe94b3c, 0x1d4fd8, 0xffffff], bannerText: 'JAPAN', bannerColors: ['#ffffff', '#f2f2f2'], bannerTextColor: '#bc002d', flagCountry: 'japan' },
    decor: ({ place, R }) => {
      for (const s of [-1, 1]) place(P.torii({ w: 13, h: 9 }), s * 36.5, 0, 0, Math.PI / 2);
      cluster(R, 10, (i) => place(P.sakura({ height: 10 + R() * 4, crown: 4.5 + R() * 1.5, seed: i + 5 }), -38 + i * 8.4 + R() * 3, 0, -33 - (i % 3) * 4 + (i % 2) * 40 + (i % 2 ? 4 : 0), R() * 6));
      cluster(R, 14, (i) => place(P.paperLantern({ r: 0.9 }), -30 + i * 4.6, 9 + R() * 2, 24 + (i % 2) * 2, 0));
    },
  }),
  // ───────────────────────── Italy: Colosseum stands, cypresses, pasta ─────────────────────────
  skyItaly: () => country({
    seed: 45,
    theme: { turf: [0x4fa83a, 0x5cba44], rock: 0xb8a58a, edge: 0x7fb85a, wide: 110, deep: 92, standRows: 2, standColors: [0x1a6ae0, 0xffffff, 0xce2b37, 0x009246], bannerText: 'ITALY', bannerColors: ['#009246', '#ffffff', '#ce2b37'], bannerTextColor: '#10202c', flagCountry: 'italy' },
    decor: ({ place, R }) => {
      place(P.colosseum({ radius: 44, arc: Math.PI * 0.8, tiers: 3, h: 6.5 }), 0, 0, 12);
      for (const s of [-1, 1]) cluster(R, 4, (i) => place(P.pine({ height: 9 + R() * 3, color: 0x2a6b3a }), s * (34 + i * 3.2), 0, 22 + (i % 2) * 4));
      for (const [x, z] of [[-12, 25], [12, 25]]) place(P.teaSet({ s: 1.4 }), x, 0, z);
      place(P.pasta({}), 0, 0, 24);
    },
  }),
  // ───────────────────────── England: a private rain cloud, umbrellas, tea, red phone boxes, clock tower ─────────────────────────
  skyEngland: () => country({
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
  }),
  // ───────────────────────── Argentina: asado, sky-blue stripes, obelisk ─────────────────────────
  skyArgentina: () => country({
    seed: 69,
    theme: { turf: [0x4aa83a, 0x58b842], rock: 0xa58f6a, edge: 0x7cb85a, standColors: [0x74c0f0, 0xffffff, 0x74c0f0, 0xffffff], bannerText: 'ARGENTINA', bannerColors: ['#74c0f0', '#ffffff', '#74c0f0'], bannerTextColor: '#14181f', flagCountry: 'argentina' },
    decor: ({ place, R }) => {
      for (const [x, z] of [[-18, 25], [0, 26], [18, 25]]) place(P.parrilla({ w: 5.4 }), x, 0, z, Math.PI);
      place(P.crate({ size: 1.8 }), -9, 0, 25); place(P.crate({ size: 1.8 }), 9.5, 0, 26.5, 0.5); place(P.bench({ w: 6 }), 8.8, 0, 29, Math.PI);
      const ob = new THREE.Group(); ob.add(O(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 36, 4).rotateY(Math.PI / 4), M(0xf3efe6, 0.9, { surface: 'concrete', repeat: 2 })), { position: new THREE.Vector3(0, 18, 0), castShadow: true }));
      ob.add(O(new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 4).rotateY(Math.PI / 4), M(0xf3efe6, 0.9, { surface: 'concrete' })), { position: new THREE.Vector3(0, 38, 0) })); place(ob, 36, 0, -50);
      cluster(R, 8, (i) => place(P.tree({ height: 8 + R() * 3, crown: 3.4, seed: i + 70 }), -40 + i * 11, 0, -52 - R() * 5, R() * 6));
    },
  }),
  // ───────────────────────── Netherlands: windmills, tulips, bikes, a canal ─────────────────────────
  skyNetherlands: () => country({
    seed: 81,
    theme: { turf: [0x4fb83a, 0x60c84a], rock: 0x9a8f7c, edge: 0x66c050, standColors: [0xff7a14, 0xffffff, 0xff7a14, 0x21468b], bannerText: 'NETHERLANDS', bannerColors: ['#ff7a14', '#ff9a3a'], bannerTextColor: '#ffffff', flagCountry: 'netherlands' },
    decor: ({ g, place, R }) => {
      const canal = new THREE.Mesh(new THREE.PlaneGeometry(84, 4), new THREE.MeshStandardMaterial({ color: 0x3aa0e0, roughness: 0.5, metalness: 0, emissive: 0x1d5f95, emissiveIntensity: 0.3 })); canal.rotation.x = -Math.PI / 2; canal.position.set(0, 0.05, 27); g.add(canal);
      place(P.windmill({ h: 18, spin: 1.1, seed: 1 }), -34, 0, -34); place(P.windmill({ h: 24, spin: 0.8, seed: 2 }), 30, 0, -42); place(P.windmill({ h: 14, spin: 1.3, seed: 3 }), 0, 0, -58);
      place(P.windmill({ h: 12, spin: 1.4, seed: 4 }), 40, 0, 20, -0.8);        // the one that blows the ball back
      for (let i = 0; i < 4; i++) place(P.tulips({ length: 14, rows: 3, seed: i + 1 }), -30 + i * 20, 0, 31, 0);
      cluster(R, 6, (i) => place(P.bicycle({ color: [0xe94b3c, 0xf3c623, 0x2d63c8, 0x3fae5a][i % 4] }), -32 + i * 4.2, 0, 22.5, 0.4 + (i % 2) * 2.6));
    },
  }),
  // ───────────────────────── Egypt: pyramids, palms, torches ─────────────────────────
  skyEgypt: () => country({
    seed: 93, lighting: 'goldenHour',
    theme: { turf: [0x5aa83a, 0x68b844], rock: 0xd8b878, edge: 0xe2c887, standColors: [0xd8202e, 0xffffff, 0x14181f, 0xe2c887], bannerText: 'EGYPT', bannerColors: ['#ce1126', '#ffffff', '#000000'], bannerTextColor: '#f6c21c', flagCountry: 'egypt' },
    decor: ({ g, place, R }) => {
      const dune = new THREE.Mesh(new THREE.PlaneGeometry(84, 12), M(0xe9cf92, 1, { surface: 'stone', repeat: 8 })); dune.rotation.x = -Math.PI / 2; dune.position.set(0, 0.04, 28); dune.receiveShadow = true; g.add(dune);
      place(P.pyramid({ w: 34, h: 24 }), -4, 0, -66); place(P.pyramid({ w: 24, h: 17 }), 32, 0, -60); place(P.pyramid({ w: 18, h: 13 }), -38, 0, -50);
      cluster(R, 6, (i) => place(P.palm({ height: 9 + R() * 3, seed: i + 11 }), -36 + i * 14, 0, 25 + R() * 4, R() * 6));
      cluster(R, 6, (i) => place(P.paperLantern({ r: 0.8, color: 0xffb02e }), -30 + i * 12, 8, 21, 0));
    },
  }),
  // ───────────────────────── The final: Brazil v Japan, gold hour, trophy ─────────────────────────
  skyFinal: () => country({
    seed: 105, lighting: 'goldenHour',
    theme: { turf: [0x4fb83e, 0x62cc4a], rock: 0xb09a74, edge: 0x7cd05c, standColors: [0xffd51a, 0x1d4fd8, 0xffffff, 0x0a8f3c, 0xbc002d], bannerText: 'SKY LEAGUE FINAL', bannerColors: ['#ffb71c', '#fff0a6', '#ffb71c'], bannerTextColor: '#6a2b00', standRows: 8 },
    decor: ({ g, place, R }) => {
      place(P.trophy({ s: 1.5 }), 0, 0, -23);
      for (const [c, x] of [['brazil', -1], ['japan', 1]]) for (let i = 0; i < 3; i++) place(P.flag({ country: c, size: 6, pole: 13 }), x * (24 + i * 7), 0, -23.5);
      place(P.scoreboard({ home: 'BRA', away: 'JPN', hs: 0, as: 0, time: "90'" }), 0, 11, -58);
      const dust = P.pollen({ count: 900, size: [90, 30, 70], seed: 9, color: 0xffe9a0 }); place(dust, 0, 4, -6);
    },
  }),

  // ───────────────────────── the hook: the whole league seen from far away ─────────────────────────
  skyLeague() {
    const g = new THREE.Group(), R = rng(70), tick = [];
    const country7 = ['brazil', 'japan', 'italy', 'england', 'argentina', 'netherlands', 'egypt'];
    const turfs = [[0x3fae4a, 0x4cc255], [0x4fae5a, 0x5cc268], [0x4fa83a, 0x5cba44], [0x3f9e4a, 0x4aae55], [0x4aa83a, 0x58b842], [0x4fb83a, 0x60c84a], [0x5aa83a, 0x68b844]];
    // 32 pitches climb a spiral round the central tower; each one has its country's flag
    const minis = [];
    for (const L of hookLayout()) { const m = miniPitch({ seed: L.i + 1, turf: turfs[L.i % 7] }); place(g, m, L.x, L.y, L.z, L.ry, L.s); minis.push([m, L.ph, L.sp, L.y]); }
    // central tower with the Sky League crown
    const tower = new THREE.Group();
    tower.add(P.skyscraper({ w: 18, h: 150, d: 18, color: 0xdff1ff, seed: 3 }));
    tower.add(O(P.trophy({ s: 3.2 }), { position: new THREE.Vector3(0, 150, 0) }));
    place(g, tower, 0, 0, -150, 0.3);
    place(g, P.floatingIsland({ radius: 30, depth: 40, seed: 12, trees: 5 }), 0, -30, -150);
    for (let i = 0; i < 70; i++) {
      const a = R() * Math.PI * 2, d = 40 + R() * 340, size = 10 + R() * 18, kind = R() < 0.4 ? 'stratus' : 'cumulus', x = Math.cos(a) * d, y = -50 + R() * 230, z = -150 + Math.sin(a) * d;
      if (HOOK_CLEAR.some(([cx, cy, cz]) => Math.hypot(x - cx, y - cy, z - cz) < 40 + size * 1.6)) continue;   // never put a cloud on a camera station
      place(g, P.cloud({ size, seed: 400 + i, kind }), x, y, z, R() * 6);
    }
    // clouds on the camera's path (it rushes through them)
    for (let i = 0; i < 6; i++) place(g, P.cloud({ size: 11 + R() * 7, seed: 800 + i }), (i % 2 ? 1 : -1) * (48 + R() * 40), 20 + R() * 70, 70 - i * 26, R() * 6);   // beside the camera's lane, so the rush brushes past them
    cluster(R, 5, (i) => { const f = P.birdFlock({ count: 12, radius: 40 + i * 9, speed: 0.06 + i * 0.01, seed: i + 1 }); place(g, f, (R() - 0.5) * 100, 20 + R() * 100, -90 - R() * 80); });
    // floating balls everywhere
    for (let i = 0; i < 28; i++) { const b = P.soccerBall({ r: 1.4 + R() * 1.2 }); place(g, b, (R() - 0.5) * 260, R() * 180, -200 + R() * 150, R() * 6); }
    g.traverse((o) => { if (o.userData.tick) tick.push(o); });
    g.add(P.pollen({ count: 1400, size: [180, 120, 220], seed: 3, color: 0xfff4d0 })); g.children.at(-1).position.set(0, 60, -80);
    const update = (t) => { for (const o of tick) o.userData.tick(t); for (const [m, ph, sp, y] of minis) m.position.y = y + Math.sin(t * sp * 6.28 + ph) * 1.6; };
    return { group: g, lighting: 'brightDay', lens: 'epic', ground: -120, update, spots: { center: [0, 0], tower: [0, -150] } };
  },
};
