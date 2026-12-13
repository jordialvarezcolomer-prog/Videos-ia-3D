/**
 * EPISODE · "Hogwarts" — "In this town, called Hogwarts," (40 lines, the user's narration, 85 s)
 * ---------------------------------------------------------------------------
 * Harry Potter narrates (first person) in the block-toy style: a flight over the castle, the Quidditch match, the Great Hall, the stairs, the
 * dungeon, Platform 9¾ and the final duel (green against red, the golden shield, the silver stag). One segment per place/beat so they render in
 * parallel. Sets: hogGrounds, hogPitch, hogHall, hogStairs, hogDungeon, hogStation (src/scene/hogwarts.js). Cast: library/hog_cast.js.
 */
import { readFileSync } from 'node:fs';
import { HARRY, HARRY_QUID, RON, HERMIONE, HAGRID, DUMBLEDORE, SNAPE, VOLDEMORT, gryffPlayer, slythPlayer } from '../../src/library/hog_cast.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;
const EMPH = new Set(['hogwarts', 'sky', 'war', 'harry', 'potter', 'seeker', 'gryffindor', 'quidditch', 'quaffle', 'bludgers', 'snitch', 'voldemort', 'wand', 'wands', 'green', 'red', 'beams', 'protego', 'expecto', 'patronum', 'stag', 'shield', 'magic', 'dies', 'castle', 'falls', 'fading', 'dive', 'dark']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const abs = (t) => ({ __abs: t });
const P = Math.PI;

function segment(id, t0, t1, environment, fill) {
  const S = { id, environment, t0, t1, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [], envParams: undefined, lighting: undefined };
  const c = {
    S,
    cast: (k, spec) => { S.cast[k] = spec; },
    prop: (k, spec) => { S.props[k] = spec; },
    at: (n, dt, who, verb, ...args) => S.actions.push([T(n) + dt, who, verb, ...args]),
    atw: (n, k, dt, who, verb, ...args) => S.actions.push([TW(n, k) + dt, who, verb, ...args]),
    ta: (t, who, verb, ...args) => S.actions.push([t, who, verb, ...args]),
    t0: (who, verb, ...args) => S.actions.push([-1, who, verb, ...args]),
    shot: (n, spec, dt = 0) => S.shots.push({ line: n, t: T(n) + dt, ...spec }),
    shotw: (n, k, spec, dt = 0) => S.shots.push({ line: n, t: TW(n, k) + dt, ...spec }),
    shotT: (t, spec) => S.shots.push({ line: 0, t, ...spec }),
    light: (l) => { S.lighting = l; },
    env: (o) => { S.envParams = o; },
  };
  fill(c); return S;
}
const cam = (from, to, target, tTarget, extra = {}) => { const f = extra.fov ? { fov: extra.fov } : {}; const { fov, ...rest } = extra; return { type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target, ...f }, to: { pos: to, target: tTarget || target, ...f }, ...rest }; };
const talk = (c, n, k, d, dt = 0) => c.at(n, dt, k, 'talk', d);
const lerp = (a, b, u) => a + (b - a) * u;

// ─── helpers ───
/** a wand in the right hand with a glow at the given [t0, t1] absolute windows */
function wandFor(c, who, glow = [], tip = 0xffffff) {
  c.prop('wand_' + who, { type: 'wand', at: [0, -50, 0], opts: { glow: glow.map(([a, b]) => [abs(a), abs(b)]), tip } });
  c.t0(who, 'hold', 'wand_' + who, 'handR');
}
/** where the wand tip is when the caster at (x,z) looks along `heading` with the arm thrust forward */
const tipOf = (x, z, h, y = 3.5) => { const lx = -1.5, lz = 5.0; return [x + lx * Math.cos(h) + lz * Math.sin(h), y, z - lx * Math.sin(h) + lz * Math.cos(h)]; };
/** circular path keys for a broom: [dt, x, y, z] every 0.2 s */
function orbit(cx, cz, rx, rz, y, phase, dir, dur, speed = 0.45, wob = 1.2) { const k = []; for (let t = 0; t <= dur + 0.001; t += 0.2) { const a = phase + dir * speed * t; k.push([+t.toFixed(2), cx + Math.cos(a) * rx, y + Math.sin(a * 2 + phase) * wob, cz + Math.sin(a) * rz]); } return k; }
/** a rider on a broom that follows `keys` (broom faces its path; the rider rides it) */
function flyer(c, key, spec, keys, { t = 0, s = 1, offY = -1.4, offZ = -0.5, gold = true } = {}) {
  const [, x, y, z] = keys[0];
  c.prop('br_' + key, { type: 'broom', at: [x, y, z], face: 'path', opts: { s, gold } });
  c.cast(key, { spec, at: [x, z], heading: 0, idle: 'idle' });
  c.ta(t, null, 'propPath', 'br_' + key, keys.map(([dt, ...p]) => [dt, ...p]));
  c.ta(t, key, 'play', 'broomFly', { blend: 0 });
  c.ta(t, key, 'ride', 'br_' + key, [0, offY, offZ]);
}
const here = (c, who, spec, x, z, h, expr = 'neutral', extra = {}) => { c.cast(who, { spec, at: [x, z], heading: h, idle: 'idle', ...extra }); c.t0(who, 'express', expr); };

// ═══════════════════════════════ SEGMENTS ═══════════════════════════════
export const SEGMENTS = [
  // ═══ 1 · "In this town, called Hogwarts," : the castle at sunset, a slow aerial reveal ═══
  segment('A1_castle', 0, T(2), 'hogGrounds', (c) => {
    c.light('hogDusk');
    flyer(c, 'f0', gryffPlayer(1), [[0, 70, 96, -150], [1.4, -90, 90, -58]], { s: 1.6 });
    c.shotT(0, cam([0, 5, 90], [0, 50, -20], [0, 86, -245], [0, 108, -245]));
    c.shotw(1, 2, cam([-118, 72, -48], [-70, 80, -92], [-8, 92, -245], [14, 96, -245]), 0.0);
  }),
  // ═══ 2 · "the sky belongs to the Quidditch players." : cut to the real stadium: a rider through the hoops, then the whole pitch ═══
  segment('A2_flyby', T(2), T(3), 'hogPitch', (c) => {
    c.light('hogDusk');
    flyer(c, 'f1', gryffPlayer(0), [[0, 108, 24, 26], [0.5, 126, 31, 8], [0.9, 150, 36, -8]], { s: 1.5 });
    flyer(c, 'f2', slythPlayer(0), [[0, 60, 40, 60], [1.6, -80, 46, 20]], { s: 1.5, gold: false });
    flyer(c, 'f3', gryffPlayer(2), [[0, -20, 54, -70], [1.6, 110, 40, -20]], { s: 1.5 });
    for (let i = 0; i < 4; i++) { flyer(c, 'g' + i, gryffPlayer(i + 3), orbit(0, 0, 90, 50, 30 + i * 6, i * 1.4, 1, 2, 0.3), { s: 1.4 }); flyer(c, 's' + i, slythPlayer(i + 1), orbit(0, 0, 84, 46, 28 + i * 6, i * 1.4 + 0.7, -1, 2, 0.3), { s: 1.4, gold: false }); }
    c.env({ crowdAt: T(2), crowdEnd: T(3) });
    c.shotT(T(2), cam([96, 18, 14], [112, 24, 14], [132, 30, 0], [132, 30, -4]));
    c.shotw(2, 3, cam([-30, 28, 130], [-10, 34, 106], [0, 30, 0], [10, 34, -6]), -0.05);
  }),
  // ═══ 3 · "Fourteen brooms. One Quaffle, two Bludgers, and the Golden Snitch." : the pitch ═══
  segment('A3_pitch', T(3), T(4), 'hogPitch', (c) => {
    c.light('hogDusk');
    const dur = T(4) - T(3) + 0.5;
    for (let i = 0; i < 7; i++) { flyer(c, 'g' + i, gryffPlayer(i), orbit(0, 0, 80 - (i % 3) * 14, 44 - (i % 3) * 8, 26 + (i % 4) * 5, i * 0.9, 1, dur, 0.34), { s: 1.3 }); flyer(c, 's' + i, slythPlayer(i), orbit(0, 0, 76 - (i % 3) * 12, 40 - (i % 3) * 7, 24 + (i % 4) * 5, i * 0.9 + 0.45, -1, dur, 0.34), { s: 1.3, gold: false }); }
    c.prop('quaffle', { type: 'quaffle', at: [40, 32, 10] }); c.ta(0, null, 'propPath', 'quaffle', orbit(0, 0, 70, 38, 30, 1.2, 1, dur, 0.55, 2.5));
    c.prop('blud1', { type: 'bludger', at: [0, 30, 0] }); c.ta(0, null, 'propPath', 'blud1', orbit(0, 0, 60, 30, 34, 0.2, -1, dur, 0.8, 5));
    c.prop('blud2', { type: 'bludger', at: [0, 30, 0] }); c.ta(0, null, 'propPath', 'blud2', orbit(0, 0, 66, 34, 24, 2.4, 1, dur, 0.7, 5));
    c.prop('snitch', { type: 'goldenSnitch', at: [0, 30, 0] }); c.ta(0, null, 'propPath', 'snitch', orbit(0, 0, 50, 22, 40, 0.6, -1, dur, 0.95, 4));
    c.env({ crowdAt: T(3), crowdEnd: T(4) });
    c.shotT(T(3), cam([0, 44, 96], [0, 36, 74], [0, 30, 0], [0, 32, -10]));
    c.shotw(3, 2, cam([-70, 24, 64], [-52, 26, 52], [-14, 30, 10], [14, 32, 4]), -0.05);
    c.shotw(3, 4, cam([80, 28, 70], [60, 30, 60], [20, 30, 14], [-10, 30, 10]), -0.05);
    c.shotw(3, 8, cam([-20, 40, 70], [-8, 38, 60], [0, 40, 10], [-12, 40, 6]), -0.05);
  }),
  // ═══ 4 · "The staircases move. The portraits whisper." ═══
  segment('A4_stairs', T(4), T(5), 'hogStairs', (c) => {
    c.light('hogHall');
    c.shotT(T(4), cam([-8, 8, 30], [2, 22, 28], [0, 46, -10], [0, 60, -12]));
    c.shotw(4, 4, cam([-20, 30, -22], [-12, 31, -22], [-34, 38, -4], [-34, 40, 4]), -0.05);
    c.shotw(4, 5, cam([26, 38, 24], [24, 40, 20], [34, 44, -2], [34, 44, -8]), -0.05);
  }),
  // ═══ 5 · "The Forbidden Forest breathes in the dark." ═══
  segment('A5_forest', T(5), T(6), 'hogForest', (c) => {
    c.light('hogForest');
    c.shotT(T(5), cam([-3, 5.5, 52], [-1, 5, 20], [4, 8, -40], [3, 9, -60]));
    c.shotw(5, 4, cam([8, 3.0, 4], [4, 3.4, -14], [-4, 6, -70], [-6, 7, -80]), -0.1);
  }),
  // ═══ 6 · "And a war is coming to the castle." : the Dark Mark rises over the towers ═══
  segment('A6_darkmark', T(6), T(7), 'hogGrounds', (c) => {
    c.light('hogNight'); c.env({ night: 1 });
    c.prop('dark', { type: 'darkSky', at: [0, 80, -245], opts: { start: abs(T(6) + 0.05), size: 1.5, flashes: [abs(T(6) + 0.7), abs(T(6) + 1.3)] } });
    c.shotT(T(6), cam([0, 46, 150], [0, 66, 112], [0, 112, -245], [0, 118, -245]));
    c.shotw(6, 3, cam([0, 66, 112], [0, 78, 88], [0, 118, -245], [0, 128, -245]), 0.0);
  }),

  // ═══ 7–8 · Harry ═══
  segment('B1_harry', T(7), TW(8, 0) + 0.0, 'hogGrounds', (c) => {
    c.light('hogDusk');
    here(c, 'harry', HARRY, 16, -60, -0.1, 'determined');
    wandFor(c, 'harry', []);
    c.at(7, 0, 'harry', 'express', 'determined'); talk(c, 7, 'harry', 1.7, 0.1);
    c.shot(7, { type: 'push', subject: 'harry', framing: 'cowboy', az: 0.12, el: -0.08, dist: 10, push: 0.08 });
    c.atw(7, 3, -0.05, 'harry', 'overlay', 'talkGesture');
  }),
  segment('B2_seeker', TW(8, 0), T(9), 'hogGrounds', (c) => {
    c.light('hogDusk');
    flyer(c, 'hq', HARRY_QUID, [[0, -80, 52, -90], [1.5, -20, 56, -86], [3.1, 40, 62, -90]], { s: 1.2 });
    for (let i = 0; i < 3; i++) flyer(c, 'p' + i, gryffPlayer(i + 3), [[0, -120 - i * 12, 62 + i * 4, -100 - i * 8], [3.1, -10 - i * 14, 70 + i * 3, -104 - i * 8]], { s: 1.2 });
    c.at(8, 0, 'hq', 'express', 'determined');
    c.shotT(TW(8, 0), cam([-60, 24, -40], [-30, 36, -40], [-70, 54, -90], [-20, 58, -90]));
    c.shotw(8, 5, cam([10, 40, -20], [30, 52, -44], [18, 62, -90], [34, 62, -90]), 0.0);
  }),
  // ═══ 9 · the letter, the owl, Platform 9¾ and the Hogwarts Express ═══
  segment('B3_station', T(9), T(10), 'hogStation', (c) => {
    c.light('hogStation');
    c.prop('train', { type: 'steamTrain', at: [24, 0, 40], opts: { speed: 0.9, cars: 4 } });
    c.ta(TW(9, 12) - 0.2, null, 'propPath', 'train', [[0, 24, 0, 40], [3.4, 24, 0, 40]]);
    c.prop('owl', { type: 'owl', at: [-6, 24, -60], face: 'path', opts: { s: 1.2 } }); c.prop('letter', { type: 'letter', at: [-6, 22, -58], opts: { w: 2.6 } });
    c.ta(T(9), null, 'propPath', 'owl', [[0, 8, 28, 64], [1.9, -2, 14, 4], [2.6, -3, 11, -16]]);
    c.ta(T(9), null, 'propPath', 'letter', [[0, 8, 25.8, 66], [1.9, -2, 11.8, 6], [2.6, -3, 9.4, -14]]);
    here(c, 'harry', HARRY, 4, -8, P / 2, 'happy'); wandFor(c, 'harry', []);
    c.t0('harry', 'hide');
    c.ta(TW(9, 12) - 0.3, 'harry', 'show');
    c.ta(TW(9, 12) - 0.3, 'harry', 'setPosition', 2, 24, P / 2 + 0.3);
    c.ta(TW(9, 12) - 0.25, 'harry', 'moveTo', [[10, 22]], { style: 'walk' });
    c.shotT(T(9), cam([-4, 13, 90], [-4, 13, 62], [-1, 14, 4], [-3, 12, -14]));
    c.shotw(9, 8, cam([-12, 7, 10], [-8, 8, 0], [10, 8, 60], [14, 8, 60]), -0.2);
    c.shotw(9, 12, cam([8, 5.4, 0], [10, 5.6, 6], [22, 7, 24], [24, 8, 26]), -0.1);
    c.shotw(9, 15, cam([-8, 8, -16], [-2, 9, -4], [14, 14, 40], [22, 16, 44]), 0.0);
  }),
  // ═══ 10 · the Sorting Hat ═══
  segment('B4_hat', T(10), T(11), 'hogHall', (c) => {
    c.light('hogHall');
    c.cast('harry', { spec: HARRY, at: [0, -20], heading: 0, idle: 'sit', lift: 0 }); c.t0('harry', 'express', 'fear');
    c.prop('stool', { type: 'stool', at: [0, 0, -20], opts: {} });
    c.prop('hat', { type: 'sortingHat', at: [0, 0, 0], opts: { s: 1.1, talkAt: abs(T(10) + 0.3), talkEnd: abs(T(10) + 1.5) } });
    c.t0('harry', 'hold', 'hat', 'head', [0, 0.1, 0]);
    c.at(10, 0.9, 'harry', 'express', 'joy'); c.at(10, 0.2, 'harry', 'overlay', 'nod');
    c.shotT(T(10), cam([6, 7.5, -4], [3, 7.2, -9], [0, 6.2, -20], [0, 6.6, -20]));
    c.shotw(10, 4, { type: 'push', subject: 'harry', framing: 'close', az: 0.12, el: 0.02, dist: 7, push: 0.1 }, 0.0);
  }),
  // ═══ 11 · Gryffindor Tower ═══
  segment('B5_tower', T(11), T(12), 'hogGrounds', (c) => {
    c.light('hogDusk');
    here(c, 'harry', HARRY, 24, -60, 0.4, 'happy'); wandFor(c, 'harry', []);
    c.shotT(T(11), cam([34, 22, -86], [36, 50, -120], [32, 104, -215], [32, 128, -215]));
    c.shotw(11, 3, { type: 'static', framing: 'full', ease: 'camera', from: { pos: [14, 5.4, -42], target: [24, 6, -60] }, to: { pos: [16, 5.8, -44], target: [24, 6.2, -60] } }, 0.0);
    c.at(11, 0.3, 'harry', 'overlay', 'wave'); talk(c, 11, 'harry', 1.2, 0.3);
  }),
  // ═══ 12–14 · friends at the shore, Hagrid at his hut ═══
  segment('C1_friends', T(12), T(15), 'hogGrounds', (c) => {
    c.light('hogDusk');
    here(c, 'harry', HARRY, 0, -60, 0.2, 'happy'); here(c, 'ron', RON, 5.5, -58, -0.3, 'determined'); here(c, 'hermione', HERMIONE, -5.5, -58, 0.5, 'smug');
    wandFor(c, 'harry', []); wandFor(c, 'ron', []); wandFor(c, 'hermione', [[T(13) + 0.6, T(13) + 2.2]], 0xfff2c0);
    c.cast('hagrid', { spec: HAGRID, at: [-97, -28], heading: P - 0.9, idle: 'idle', scale: 1.55 }); c.t0('hagrid', 'express', 'happy');
    c.shot(12, cam([1, 5.8, -44], [3, 6.0, -48], [3, 5.6, -58], [3, 5.6, -58]));
    c.at(12, 0, 'ron', 'express', 'determined'); c.at(12, 0.3, 'ron', 'overlay', 'talkGesture');
    c.shot(13, { type: 'push', subject: 'hermione', framing: 'cowboy', az: 0.15, el: -0.03, dist: 9, push: 0.08 });
    c.at(13, 0.05, 'hermione', 'express', 'smug'); c.at(13, 0.4, 'hermione', 'overlay', 'pointUp');
    c.shot(14, cam([-62, 6, -4], [-70, 7, -10], [-97, 8, -28], [-97, 9, -28]));
    c.at(14, 0, 'hagrid', 'express', 'happy'); talk(c, 14, 'hagrid', 2, 0.2); c.at(14, 0.3, 'hagrid', 'overlay', 'wave');
  }),
  // ═══ 15 · Dumbledore at the staff table ═══
  segment('C2_dumbledore', T(15), T(16), 'hogHall', (c) => {
    c.light('hogHall');
    c.cast('dumbledore', { spec: DUMBLEDORE, at: [0, -72], heading: 0, idle: 'idle', lift: 3.0 }); c.t0('dumbledore', 'express', 'happy');
    c.at(15, 0.4, 'dumbledore', 'overlay', 'wave'); talk(c, 15, 'dumbledore', 1.6, 0.2);
    c.shotT(T(15), cam([-5, 8.4, -36], [-3, 9.2, -48], [0, 9.2, -72], [0, 9.6, -72]));
    c.shotw(15, 3, cam([2, 9.4, -52], [1, 10, -58], [0, 10.4, -72], [0, 10.6, -72]), 0.0);
  }),
  // ═══ 16 · Snape in the dungeon ═══
  segment('C3_snape', T(16), T(17), 'hogDungeon', (c) => {
    c.light('hogDungeon');
    c.cast('snape', { spec: SNAPE, at: [-2, -4], heading: -0.5, idle: 'idle' }); c.t0('snape', 'express', 'determined');
    c.at(16, 0.8, 'snape', 'faceTo', { x: 20, z: 40 }); c.at(16, 0.9, 'snape', 'express', 'smug'); c.at(16, 0.9, 'snape', 'overlay', 'armsCross');
    c.shotT(T(16), cam([-12, 7, 18], [-9, 6.4, 12], [-2, 5.4, -4], [-2, 5.4, -4]));
    c.shotw(16, 3, { type: 'push', subject: 'snape', framing: 'cowboy', az: 0.2, el: -0.02, dist: 9, push: 0.1 }, 0.0);
  }),

  // ═══ 17–21 · the Quidditch match ═══
  segment('D1_match', T(17), T(20), 'hogPitch', (c) => {
    c.light('hogDusk');
    const dur = T(20) - T(17) + 0.4;
    for (let i = 0; i < 7; i++) { flyer(c, 'g' + i, gryffPlayer(i), orbit(0, 0, 80 - (i % 3) * 14, 44 - (i % 3) * 8, 26 + (i % 4) * 5, i * 0.9 + 1, 1, dur, 0.3), { s: 1.3 }); flyer(c, 's' + i, slythPlayer(i), orbit(0, 0, 76 - (i % 3) * 12, 40 - (i % 3) * 7, 24 + (i % 4) * 5, i * 0.9 + 1.4, -1, dur, 0.3), { s: 1.3, gold: false }); }
    c.prop('quaffle', { type: 'quaffle', at: [40, 32, 10] }); c.ta(0, null, 'propPath', 'quaffle', orbit(0, 0, 70, 38, 30, 1.2, 1, dur, 0.55, 2.5));
    c.prop('blud1', { type: 'bludger', at: [0, 30, 0] }); c.ta(0, null, 'propPath', 'blud1', orbit(0, 0, 60, 30, 34, 0.2, -1, dur, 0.8, 5));
    c.prop('blud2', { type: 'bludger', at: [0, 30, 0] }); c.ta(0, null, 'propPath', 'blud2', orbit(0, 0, 66, 34, 24, 2.4, 1, dur, 0.7, 5));
    c.env({ crowdAt: T(17), crowdEnd: T(20) });
    c.shotT(T(17), cam([-10, 12, 100], [-6, 22, 88], [-90, 38, -92], [-60, 40, -92]));
    c.shot(18, cam([60, 30, 70], [44, 32, 58], [10, 30, 10], [-10, 30, 6]));
    c.shotw(18, 6, cam([-70, 24, 60], [-52, 28, 48], [-20, 30, 20], [-6, 30, 16]), -0.1);
    c.shot(19, cam([30, 40, 80], [10, 42, 70], [-40, 30, 20], [-60, 30, 12]));
  }),
  segment('D2_snitch', T(20), T(22), 'hogPitch', (c) => {
    c.light('hogDusk');
    c.prop('snitch', { type: 'goldenSnitch', at: [10, 50, 30], opts: {} }); c.ta(0, null, 'propPath', 'snitch', [[0, 40, 46, 30], [0.5, 20, 52, 26], [0.8, 26, 40, 20], [1.4, -4, 44, 16], [2.0, -10, 30, 6], [2.6, 0, 16, 0], [3.2, 6, 6, -6]]);
    flyer(c, 'harry', HARRY_QUID, [[0, 60, 70, 40], [0.5, 34, 64, 34], [1.0, 20, 60, 28], [1.5, 8, 54, 18], [2.2, -4, 30, 8], [2.8, 0, 12, -2], [3.4, 4, 5, -6]], { s: 1.2 });
    for (let i = 0; i < 4; i++) flyer(c, 's' + i, slythPlayer(i), orbit(0, 0, 70 - i * 10, 40 - i * 6, 40 + i * 4, i * 1.3, -1, 4, 0.3), { s: 1.3, gold: false });
    c.env({ crowdAt: T(21) - 0.2, crowdEnd: Infinity });
    c.shot(20, cam([-6, 50, 64], [6, 48, 44], [20, 50, 28], [14, 52, 20]));
    c.shotw(20, 3, cam([-20, 36, 30], [-4, 42, 20], [24, 52, 28], [4, 44, 18]), 0.0);
    c.shot(21, cam([-40, 6, 28], [-16, 10, 22], [0, 20, 4], [2, 10, -2]));
    c.shotw(21, 5, cam([0, 4, 40], [4, 5, 30], [2, 14, 0], [6, 6, -6]), -0.1);
  }),

  // ═══ 22 · the sky turns black ═══
  segment('E1_black', T(22), T(23), 'hogGrounds', (c) => {
    c.light('hogNight'); c.env({ night: 1 });
    c.prop('dark', { type: 'darkSky', at: [0, 80, -245], opts: { start: abs(T(22) + 0.1), size: 1.9, flashes: [abs(T(22) + 0.8), abs(T(22) + 1.3), abs(T(22) + 1.8)] } });
    here(c, 'harry', HARRY, 8, -40, 0.1, 'fear'); wandFor(c, 'harry', []);
    c.shotT(T(22), cam([-34, 24, 40], [-20, 30, 20], [0, 128, -245], [0, 150, -245]));
    c.shotw(22, 4, { type: 'push', subject: 'harry', framing: 'cowboy', az: 0.2, el: -0.18, dist: 10, push: 0.1 }, -0.1);
  }),
  // ═══ 23 · Voldemort enters the Great Hall ═══
  segment('E2_enter', T(23), T(24), 'hogHall', (c) => {
    c.light('hogHall');
    c.cast('voldemort', { spec: VOLDEMORT, at: [0, 84], heading: P, idle: 'idle' }); c.t0('voldemort', 'express', 'angry');
    c.ta(T(23) - 0.05, 'voldemort', 'moveTo', [[0, 50], [0, 20]], { style: 'walk' });
    here(c, 'harry', HARRY, 0, -6, 0, 'determined'); wandFor(c, 'harry', []);
    c.shotT(T(23), cam([0, 11, -30], [0, 11, -20], [0, 8, 84], [0, 8, 68], { fov: 62 }));
    c.shotw(23, 3, cam([-3, 5.4, 52], [-2, 5.6, 40], [0, 5.5, 12], [0, 5.6, 4]), 0.0);
  }),
  // ═══ 24–25 · the four houses stand, every wand rises ═══
  segment('E3_houses', T(24), T(26), 'hogHall', (c) => {
    c.light('hogHall');
    c.env({ standAt: T(24) + 0.2 });
    here(c, 'harry', HARRY, 0, -6, 0, 'determined'); here(c, 'ron', RON, 3.2, -11, 0, 'determined'); here(c, 'hermione', HERMIONE, -3.2, -11, 0, 'determined'); here(c, 'dumbledore', DUMBLEDORE, -1.6, -19, 0, 'determined');
    for (const w of ['harry', 'ron', 'hermione', 'dumbledore']) wandFor(c, w, w === 'harry' ? [[T(25) + 0.3, T(26)]] : []);
    c.cast('voldemort', { spec: VOLDEMORT, at: [0, 20], heading: P, idle: 'idle' }); c.t0('voldemort', 'express', 'angry');
    c.shotT(T(24), cam([-2, 20, 60], [0, 22, 48], [0, 10, -10], [0, 10, -14]));
    c.shotw(24, 5, cam([-8, 13, 38], [-6, 14, 30], [-27, 9, 2], [-27, 9, -6]), 0.0);
    c.shotw(24, 6, cam([14, 13, 38], [20, 14, 30], [27, 9, 2], [27, 9, -6]), 0.0);
    c.shotw(24, 7, cam([-1, 13, 38], [-1, 14, 30], [-9, 9, 2], [-9, 9, -6]), 0.0);
    c.shotw(24, 8, cam([8, 13, 38], [7, 14, 30], [9, 9, 2], [9, 9, -6]), 0.0);
    for (const w of ['harry', 'ron', 'hermione', 'dumbledore']) c.at(25, 0.1, w, 'overlay', 'pointUp');
    c.shot(25, cam([0, 4.6, 2], [0, 5.2, -2], [0, 5.6, -14], [0, 5.8, -14]));
    c.shotw(25, 1, cam([7, 6, 4], [5, 6.4, 0], [0, 7, -10], [0, 7.4, -10]), 0.05);
  }),
  // ═══ 26–28 · the duel begins: green against red ═══
  segment('F1_duel', T(26), T(29), 'hogHall', (c) => {
    c.light('hogHall');
    const H = [0, -6], V = [0, 20], hT = tipOf(H[0], H[1], 0), vT = tipOf(V[0], V[1], P);
    here(c, 'harry', HARRY, H[0], H[1], 0, 'determined'); here(c, 'voldemort', VOLDEMORT, V[0], V[1], P, 'angry');
    wandFor(c, 'harry', [[T(27) - 0.2, T(29) + 3]], 0xff5a40); wandFor(c, 'voldemort', [[T(26) - 0.3, T(29) + 3]], 0x6bff7a);
    c.prop('beamV', { type: 'spellBeam', at: [0, 0, 0], opts: { a: vT, b: hT, col: 0x45ff62, start: abs(T(26) + 0.25), end: abs(T(27) + 0.12), grow: 0.5, width: 1.3 } });
    c.prop('clash', { type: 'spellClash', at: [0, 0, 0], opts: { a: vT, b: hT, colA: 0x45ff62, colB: 0xff3a30, start: abs(T(27) + 0.1), end: abs(T(29) + 3), grow: 0.22, width: 1.2, tKeys: [abs(T(27)), abs(T(28)), abs(T(28) + 1.6)], uKeys: [0.8, 0.5, 0.56] } });
    c.prop('plates', { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [0, 4, 8], at: abs(T(28) + 0.05), count: 70, spread: 16, kind: 'gold', gravity: 24, life: 2.2, seed: 41 } });
    c.at(26, 0.0, 'voldemort', 'play', 'castForward'); c.at(26, 0.4, 'voldemort', 'play', 'castStrain'); c.at(26, 0.0, 'voldemort', 'express', 'angry');
    c.at(26, 0.2, 'harry', 'express', 'determined'); c.at(27, -0.1, 'harry', 'play', 'castForward'); c.at(27, 0.3, 'harry', 'play', 'castStrain'); c.at(27, 0.0, 'harry', 'express', 'angry');
    c.shotT(T(26), cam([-5.5, 5.0, -12], [-4, 5.3, -10], [1.2, 4.4, 17], [1.2, 4.4, 19], { handheld: 0.1 }));
    c.shotw(26, 4, cam([4.4, 5.4, 11], [3, 5.6, 12], [0, 4.8, 20], [0, 4.8, 20], { handheld: 0.15 }), -0.05);
    c.shot(27, cam([5, 5.8, 27], [3.4, 5.6, 25], [0, 4.6, -6], [0, 4.6, -6], { handheld: 0.15 }), -0.05);
    c.shotw(27, 4, cam([30, 13, 7], [27, 13, 7], [0, 5, 7], [0, 5, 7], { fov: 84, handheld: 0.3 }), -0.1);
    c.shot(28, cam([11, 6, 7], [6, 6.2, 7], [0, 5.2, 7], [0, 5.2, 7], { handheld: 0.5 }), 0.0);
    c.shotw(28, 4, cam([-6, 9, -16], [-4, 9.4, -12], [0, 5, 8], [0, 5, 10], { handheld: 0.6 }), -0.1);
    c.shotw(28, 6, { type: 'dutchPush', framing: 'wide', ease: 'camera', from: { pos: [-12, 7, 4], target: [0, 5, 7] }, to: { pos: [-8, 7.4, 5], target: [0, 5, 7], roll: 0.12 }, handheld: 0.5 }, -0.05);
  }),
  // ═══ 29–30 · the hall breaks: towers crack, windows explode, stones fly; his power grows ═══
  segment('F2_break', T(29), T(31), 'hogHall', (c) => {
    c.light('hogHall');
    c.env({ standAt: -10, cheerAt: Infinity, burstAt: T(29) + 0.45 });
    const H = [0, -6], V = [0, 20], hT = tipOf(H[0], H[1], 0), vT = tipOf(V[0], V[1], P);
    here(c, 'harry', HARRY, H[0], H[1], 0, 'determined'); here(c, 'voldemort', VOLDEMORT, V[0], V[1], P, 'angry');
    wandFor(c, 'harry', [[0, T(31)]], 0xff5a40); wandFor(c, 'voldemort', [[0, T(31)]], 0x6bff7a);
    c.prop('clash', { type: 'spellClash', at: [0, 0, 0], opts: { a: vT, b: hT, colA: 0x45ff62, colB: 0xff3a30, start: abs(0), end: abs(T(31) + 4), grow: 0.05, width: 1.3, tKeys: [abs(T(29)), abs(T(30)), abs(T(30) + 1.2), abs(T(31))], uKeys: [0.56, 0.62, 0.76, 0.8] } });
    for (const [i, z] of [[2, -30], [3, -6], [4, 18]]) c.prop('glass' + i, { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [38.6, 25, z], at: abs(T(29) + 0.45), count: 100, spread: 24, kind: 'glass', dir: [-1, 0, 0], gravity: 26, life: 2.6, seed: 20 + i } });
    c.prop('stones', { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [0, 46, 4], at: abs(T(29) + 0.9), count: 150, spread: 14, kind: 'stone', dir: [0, -1.2, 0], gravity: 38, life: 3, seed: 5, size: 1.4 } });
    c.prop('dust', { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [0, 6, 6], at: abs(T(30) - 0.2), count: 80, spread: 22, kind: 'gold', gravity: 22, life: 2.2, seed: 12, size: 0.9 } });
    c.at(29, 0, 'harry', 'play', 'castStrain'); c.at(29, 0, 'voldemort', 'play', 'castStrain'); c.at(30, 0.6, 'harry', 'express', 'fear'); c.at(30, 0.4, 'voldemort', 'express', 'smug');
    c.shotT(T(29), cam([-22, 14, -4], [-18, 15, -2], [39, 25, -6], [39, 25, 8], { fov: 74, handheld: 0.4 }));
    c.shotw(29, 3, { type: 'dutchPush', framing: 'wide', ease: 'camera', from: { pos: [-6, 18, 12], target: [0, 40, 6] }, to: { pos: [-4, 18, 8], target: [0, 44, 6], roll: 0.14 }, handheld: 0.6 }, 0.0);
    c.shotw(29, 5, cam([30, 12, 6], [27, 12, 6], [0, 5, 7], [0, 5, 7], { fov: 84, handheld: 0.5 }), -0.1);
    c.shot(30, { type: 'push', subject: 'harry', framing: 'cowboy', az: 0.35, el: -0.05, dist: 8.5, push: 0.14, handheld: 0.4 });
    c.shotw(30, 4, cam([-9, 8, 10], [-6, 8.4, 6], [0, 5.4, 2], [0, 5.4, -4], { handheld: 0.5 }), -0.1);
  }),
  // ═══ 31–33 · everyone fighting for me; Protego; Expecto Patronum ═══
  segment('G1_friends', T(31), TW(34, 0), 'hogHall', (c) => {
    c.light('hogHall');
    c.env({ standAt: -10 });
    const H = [0, -6], V = [0, 20], hT = tipOf(H[0], H[1], 0), vT = tipOf(V[0], V[1], P);
    here(c, 'harry', HARRY, H[0], H[1], 0, 'determined'); here(c, 'voldemort', VOLDEMORT, V[0], V[1], P, 'angry');
    here(c, 'ron', RON, 3.2, -12, 0, 'determined'); here(c, 'hermione', HERMIONE, -3.2, -12, 0, 'determined'); here(c, 'dumbledore', DUMBLEDORE, -1.4, -19, 0, 'determined'); here(c, 'snape', SNAPE, 2.4, -19, 0, 'determined');
    c.cast('hagrid', { spec: HAGRID, at: [0, -28], heading: 0, idle: 'idle', scale: 1.5 }); c.t0('hagrid', 'express', 'determined');
    for (const w of ['harry', 'voldemort']) wandFor(c, w, [[0, TW(34, 0) + 2]], w === 'harry' ? 0xff5a40 : 0x6bff7a);
    for (const w of ['ron', 'hermione', 'dumbledore', 'snape']) wandFor(c, w, [[T(31) + 0.9, T(32) + 1]], 0xfff2c0);
    c.prop('clash', { type: 'spellClash', at: [0, 0, 0], opts: { a: vT, b: hT, colA: 0x45ff62, colB: 0xff3a30, start: abs(0), end: abs(T(36) + 3), grow: 0.05, width: 1.35, tKeys: [abs(T(31)), abs(T(32)), abs(T(33) + 0.6), abs(TW(34, 0)), abs(TW(34, 4))], uKeys: [0.8, 0.72, 0.69, 0.68, 0.62] } });
    c.prop('shield', { type: 'shieldDome', at: [0, 0, -2], opts: { r: 6.6, start: abs(T(32)), end: abs(T(36) + 0.6), hits: [abs(T(32) + 0.5), abs(T(33) + 0.2), abs(TW(34, 3)), abs(TW(34, 5))], color: 0xffd35a } });
    c.at(31, 0, 'harry', 'play', 'castStrain'); c.at(31, 0, 'voldemort', 'play', 'castStrain');
    for (const w of ['ron', 'hermione', 'dumbledore', 'snape']) c.at(31, 0.5, w, 'overlay', 'pointUp');
    c.at(31, 0.4, 'harry', 'express', 'sad'); c.at(32, 0.0, 'harry', 'express', 'determined'); c.at(33, 0.0, 'harry', 'express', 'determined'); talk(c, 32, 'harry', 0.9, 0.0); talk(c, 33, 'harry', 1.1, 0.0);
    c.shot(31, cam([0, 5.4, 4.5], [0, 5.5, 2], [0, 4.8, -13], [0, 4.8, -13]));
    c.shotw(31, 3, cam([-7, 5.6, -2], [-5, 5.8, -4], [-1, 5.2, -14], [-1, 5.2, -14]), 0.0);
    c.shotw(31, 6, cam([8, 5.8, -2], [6, 6, -4], [1, 5.2, -14], [1, 5.2, -14]), -0.05);
    c.shot(32, cam([-6, 7.5, -17], [-4, 8, -14], [0, 5, 2], [0, 5, 4], { handheld: 0.2 }));
    c.shot(33, cam([-8, 6.2, -16], [-5, 7, -13], [0, 5, -4], [0, 5.4, -4], { handheld: 0.2 }));
    c.at(33, 0.2, 'harry', 'play', 'idle'); c.at(33, 0.25, 'harry', 'overlay', 'pointUp');
  }),
  // ═══ 34–36 · the silver stag, the beams break ═══
  segment('G2_stag', TW(34, 0), T(37), 'hogHall', (c) => {
    c.light('hogHall');
    c.env({ standAt: -10 });
    const H = [0, -6], V = [0, 20], hT = tipOf(H[0], H[1], 0), vT = tipOf(V[0], V[1], P);
    here(c, 'harry', HARRY, H[0], H[1], 0, 'determined'); here(c, 'voldemort', VOLDEMORT, V[0], V[1], P, 'angry');
    here(c, 'ron', RON, 3.2, -12, 0, 'happy'); here(c, 'hermione', HERMIONE, -3.2, -12, 0, 'happy'); here(c, 'dumbledore', DUMBLEDORE, -1.4, -19, 0, 'happy'); here(c, 'snape', SNAPE, 2.4, -19, 0, 'neutral');
    c.cast('hagrid', { spec: HAGRID, at: [0, -28], heading: 0, idle: 'idle', scale: 1.5 }); c.t0('hagrid', 'express', 'happy');
    wandFor(c, 'harry', [[0, T(37)]], 0xcfe6ff); wandFor(c, 'voldemort', [[0, T(37)]], 0x6bff7a);
    c.prop('clash', { type: 'spellClash', at: [0, 0, 0], opts: { a: vT, b: hT, colA: 0x45ff62, colB: 0xff3a30, start: abs(0), end: abs(T(36) + 1.3), grow: 0.05, width: 1.4, tKeys: [abs(TW(34, 0)), abs(T(35)), abs(T(36)), abs(T(36) + 0.9)], uKeys: [0.68, 0.6, 0.36, 0.06] } });
    c.prop('shield', { type: 'shieldDome', at: [0, 0, -2], opts: { r: 6.6, start: abs(0), end: abs(T(36) + 0.9), hits: [abs(TW(34, 3)), abs(T(35) + 0.3), abs(T(36) + 0.2)], color: 0xffd35a, grow: 0.01 } });
    c.prop('stag', { type: 'patronus', at: [0, 3, -6], face: 'path', opts: { s: 1.5, start: abs(TW(34, 2)), end: abs(T(36) + 1.6), gallop: 1 } });
    c.ta(TW(34, 2), null, 'propPath', 'stag', [[0, hT[0] + 0.6, 3.5, hT[2] + 0.4], [0.5, 1.2, 4.5, 1.5], [1.2, 0, 4, 8], [2.0, 0, 3.6, 16], [2.7, 0, 3.4, 24], [3.4, 0, 3.4, 34]]);
    c.at(34, 0, 'harry', 'play', 'castForward'); c.at(34, 0.5, 'harry', 'play', 'castStrain');
    c.prop('flash', { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [0, 6, 6], at: abs(T(36) + 0.9), count: 180, spread: 28, kind: 'stone', gravity: 22, life: 2.4, seed: 31, size: 0.7 } });
    c.prop('flashG', { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [0, 5, 6], at: abs(T(36) + 0.9), count: 90, spread: 20, kind: 'gold', gravity: 20, life: 2.4, seed: 32, size: 0.8 } });
    c.shot(34, cam([-8, 7, -18], [-5.4, 7.6, -14], [0, 5, -4], [0, 5.2, 2], { handheld: 0.2 }));
    c.shotw(34, 4, cam([26, 9, 4], [24, 9, 6], [0, 6, 4], [0, 6, 10], { fov: 82, handheld: 0.3 }), 0.0);
    c.shot(35, cam([24, 9, 14], [20, 9.4, 16], [0, 6, 10], [0, 6, 18], { fov: 80, handheld: 0.3 }));
    c.shotw(35, 3, cam([-4, 5.4, 30], [-2, 5.6, 26], [0, 5.2, 16], [0, 5.2, 12], { handheld: 0.3 }), 0.0);
    c.shot(36, cam([-9, 7.5, -16], [-6, 8, -12], [0, 5.4, 6], [0, 5.4, 8], { handheld: 0.5 }));
    c.shotw(36, 4, cam([22, 10, 8], [18, 10, 8], [0, 5.4, 6], [0, 5.4, 6], { fov: 78, handheld: 0.9 }), -0.1);
    c.at(36, 0.9, 'voldemort', 'express', 'shock');
  }),
  // ═══ 37 · Voldemort falls and turns to ash ═══
  segment('H1_falls', T(37), T(38), 'hogHall', (c) => {
    c.light('hogHall');
    c.env({ standAt: -10, cheerAt: T(37) + 0.8 });
    here(c, 'harry', HARRY, 0, -6, 0, 'sad'); here(c, 'voldemort', VOLDEMORT, 0, 20, P, 'shock');
    c.ta(T(37) - 0.1, 'voldemort', 'play', 'reactShock'); c.ta(T(37) + 0.5, 'voldemort', 'lie', 1);
    c.ta(T(37) + 1.4, 'voldemort', 'hide');
    c.prop('ash', { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [0, 1.5, 20], at: abs(T(37) + 1.1), count: 220, spread: 9, kind: 'ash', life: 2.4, seed: 7, size: 1.1 } });
    c.prop('ash2', { type: 'debrisBurst', at: [0, 0, 0], opts: { center: [0, 3, 20], at: abs(T(37) + 1.2), count: 140, spread: 5, kind: 'ash', life: 2.4, seed: 8, size: 0.8 } });
    c.shotT(T(37), cam([0, 7, 6], [0, 6, 9], [0, 5, 20], [0, 4, 20]));
    c.shotw(37, 1, cam([4, 5, 8], [2, 4.2, 12], [0, 2, 20], [0, 3, 20]), 0.3);
  }),
  // ═══ 38 · The Great Hall cheers. ═══
  segment('H2_cheer', T(38), TW(38, 4), 'hogHall', (c) => {
    c.light('hogHall');
    c.env({ standAt: -10, cheerAt: -5 });
    here(c, 'harry', HARRY, 0, -2, P, 'joy'); here(c, 'ron', RON, 3.4, 2, P, 'joy'); here(c, 'hermione', HERMIONE, -3.4, 2, P, 'joy');
    c.at(38, 0.2, 'harry', 'overlay', 'cheer'); c.at(38, 0.3, 'ron', 'overlay', 'cheer'); c.at(38, 0.3, 'hermione', 'overlay', 'cheer');
    c.shotT(T(38), cam([0, 9, -24], [0, 10, -20], [0, 7, 40], [0, 8, 40]));
    c.shotw(38, 2, cam([0, 4, 16], [0, 5, 10], [0, 6, -6], [0, 7, -6]), 0.0);
  }),
  // ═══ 38b · "The castle still stands." : dawn over Hogwarts ═══
  segment('H3_dawn', TW(38, 4), T(39), 'hogGrounds', (c) => {
    c.light('hogDawn');
    c.prop('motes', { type: 'magicMotes', at: [0, 0, 0], opts: { center: [0, 40, -150], area: [260, 140, 160], count: 200, hex: 0xffe9a0, size: 2.2 } });
    c.shotT(TW(38, 4), cam([-120, 50, 20], [-80, 60, -30], [0, 84, -245], [0, 88, -245]));
  }),
  // ═══ 39 · "I am Harry Potter. This is Hogwarts." ═══
  segment('H4_harry', T(39), T(40), 'hogGrounds', (c) => {
    c.light('hogDawn');
    here(c, 'harry', HARRY, 0, -62, 0, 'determined'); wandFor(c, 'harry', [[T(39) + 2, T(40)]], 0xfff2c0);
    c.prop('motes', { type: 'magicMotes', at: [0, 0, 0], opts: { center: [0, 30, -100], area: [200, 100, 140], count: 160, hex: 0xffe9a0, size: 2.0 } });
    c.at(39, 0, 'harry', 'express', 'determined'); talk(c, 39, 'harry', 2.5, 0.1); c.atw(39, 3, 0, 'harry', 'overlay', 'talkGesture');
    c.shotT(T(39), { type: 'push', subject: 'harry', framing: 'cowboy', az: 0.15, el: -0.12, dist: 10, push: 0.09 });
    c.shotw(39, 5, { type: 'push', subject: 'harry', framing: 'close', az: -0.1, el: -0.05, dist: 7, push: 0.08 }, -0.05);
  }),
  // ═══ 40 · "And in this town, magic never dies." ═══
  segment('H5_end', T(40), DURATION + 0.6, 'hogGrounds', (c) => {
    c.light('hogDawn');
    here(c, 'harry', HARRY, 0, -62, 0.2, 'happy'); wandFor(c, 'harry', [[T(40), DURATION + 0.6]], 0xfff2c0);
    c.prop('motes', { type: 'magicMotes', at: [0, 0, 0], opts: { center: [0, 40, -120], area: [240, 120, 160], count: 260, hex: 0xffe9a0, size: 2.4 } });
    c.at(40, 0.4, 'harry', 'overlay', 'pointUp'); c.at(40, 0, 'harry', 'express', 'happy');
    c.shotT(T(40), { type: 'static', framing: 'full', ease: 'camera', from: { pos: [6, 5.6, -46], target: [0, 6.4, -62] }, to: { pos: [10, 12, -30], target: [0, 20, -90] } });
    c.shotw(40, 4, cam([10, 12, -30], [-14, 40, 40], [0, 24, -110], [0, 70, -245]), 0.0);
  }),
];

// ─────────────── build: segments → scenes (local clocks) ───────────────
export function buildScenes() {
  const out = [];
  SEGMENTS.forEach((S, i) => {
    const snap = (t) => Math.round(t * 30) / 30;
    const start = i === 0 ? 0 : snap(S.t0), end = i === SEGMENTS.length - 1 ? snap(DURATION + 0.6) : snap(SEGMENTS[i + 1].t0);
    const loc = (t) => +Math.max(0, t - start).toFixed(3);
    const deep = (v) => (v && typeof v === 'object' && !Array.isArray(v) && v.__abs !== undefined ? loc(v.__abs) : Array.isArray(v) ? v.map(deep) : v);
    const shots = S.shots.map(({ line, t, ...s }) => ({ ...s, t: loc(t) })).sort((a, b) => a.t - b.t);
    if (shots[0].t > 0) shots[0].t = 0;
    const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : loc(t), ...a]);
    const props = Object.fromEntries(Object.entries(S.props).map(([k, p]) => [k, p.opts ? { ...p, opts: Object.fromEntries(Object.entries(p.opts).map(([a, v]) => [a, deep(v)])) } : p]));
    const envParams = S.envParams ? Object.fromEntries(Object.entries(S.envParams).map(([k, v]) => [k, k === 'night' ? v : Number.isFinite(v) ? loc(v) : v])) : undefined;
    const words = W.filter((w) => w.t >= start - 1e-6 && w.t < end - 1e-6);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]$/, '').replace(/^"/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      captionStyle: 'pop1', envParams, lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })),
      id: 'hw_' + S.id, title: 'Hogwarts · ' + S.id, description: `${start.toFixed(2)}-${end.toFixed(2)}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}
