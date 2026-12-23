/**
 * EPISODE · "The Ogre's Cold" — original story, the user's narration (30 lines, 76 s), one-word pop captions.
 * Gorm (src/scene/props_ogre.js) is posed with global-time keys; villagers are library cast. Envs: ogreValley (warm) → ogreWinter.
 */
import { readFileSync } from 'node:fs';
import { variant } from '../../src/library/characters.js';
import { petrykSpec } from '../../src/library/petryk_cast.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;
const P = Math.PI;
const EMPH = new Set(['sneeze', 'roof', 'ogre', 'gorm', 'church', 'bread', 'finger', 'pie', 'stopped', 'red', 'ah', 'choo', 'mayor', 'fine', 'flour', 'cure', 'scarf', 'valley', 'barrel', 'soup', 'pot', 'cheese', 'sip', 'twitched', 'week', 'cold']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');

const hero = variant('noah', { id: 'tom', hair: 'messy', accessories: [], colors: { skin: 0xf2c59b, hair: 0x8a4a22, shirt: 0x2f6fc0, sleeve: 0x2f6fc0, inner: undefined, belt: undefined, buckle: undefined, pants: 0x5a4636, shoes: 0x2a1c10 } });
const mayor = variant('elder', { id: 'mayor', colors: { shirt: 0x7a2f4a, sleeve: 0x7a2f4a, pants: 0x2a2a3a }, accessories: [{ type: 'sash', color: 0xf5c542 }, 'glasses'] });
const girl = variant('pip', { id: 'girl', hair: 'bun', accessories: [], colors: { shirt: 0xf0708a, sleeve: 0xf0708a, pants: 0x7a4fd6 } });
const villager = (i) => petrykSpec(['mom', 'dad', 'kid', 'grandma', 'kid', 'dad'][i % 6], i + 3, true);
const granny = (i) => petrykSpec('grandma', i, true);

const SEGS = [['A_hook', 0, T(3)], ['B_gorm', T(3), T(7)], ['C_cold', T(7), T(11)], ['D_damage', T(11), T(16)], ['E_cures', T(16), T(22)], ['F_soup', T(22), T(27) - 0.25], ['G_end', T(27) - 0.25, DURATION + 0.6]];

function makeSeg([id, a, b], env, fill) {
  const snap = (t) => Math.round(t * 30) / 30, start = snap(a), end = snap(b);
  const loc = (t) => +(t - start).toFixed(3);
  const S = { id, start, end, env, cast: {}, props: {}, actions: [], shots: [], fx: [] }, gkeys = [];
  const c = {
    S, loc,
    cast: (k, spec, at, heading = 0, o = {}) => { S.cast[k] = { spec, at, heading, idle: 'idle', ...o }; },
    prop: (k, spec) => { S.props[k] = spec; },
    at: (t, who, verb, ...args) => S.actions.push([Math.max(0, loc(t)), who, verb, ...args]),
    g: (t, o) => gkeys.push([loc(t), o]),
    gorm: () => S.props.gorm = { type: 'gorm', at: [0, 0, 0], opts: { keys: gkeys } },
    shot: (t, from, to, target, tTarget, extra = {}) => S.shots.push({ t: Math.max(0, loc(t)), type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target }, to: { pos: to, target: tTarget || target }, ...extra }),
    fx: (kind, o) => S.fx.push([kind, o]),
    gust: (k, t, pos, ry, o = {}) => { S.props[k] = { type: 'sneezeGust', at: pos, ry, opts: { at: loc(t), ...o } }; },
  };
  fill(c);
  S.shots.sort((x, y) => x.t - y.t); if (S.shots[0].t > 0) S.shots[0].t = 0;
  S.actions.sort((x, y) => x[0] - y[0]);
  return S;
}

export const SEGMENTS = [
  // ═══ 1–2 · HOOK: a sneeze takes a roof off, then meet the neighbour ═══
  makeSeg(SEGS[0], 'ogreValley', (c) => {
    c.gorm();
    const sneeze = 1.25, yaw = 1.2;
    c.g(-1, { x: -2, z: -22, yaw, mouth: 0.25, headX: -0.2, eyes: 0.6, brow: 0.6, red: 0.8, smile: 0.4 });
    c.g(1.05, { mouth: 0.7, headX: -0.5, lean: -0.18, eyes: 0.15, twitch: 1 });
    c.g(sneeze, { mouth: 1, headX: 0.5, lean: 0.4, eyes: 0, twitch: 0, lsx: -0.8, rsx: -0.8 });
    c.g(2.2, { mouth: 0.1, headX: 0.1, lean: 0.05, eyes: 1, brow: -0.4, lsx: 0, rsx: 0 });
    c.g(T(2) - 0.05, {}); c.g(T(2) - 0.05, { x: -2, z: -22, yaw });
    c.g(T(2), { x: 0, z: -10, yaw: 0, red: 0, brow: 0, smile: 1.2, mouth: 0, eyes: 1, headX: 0, lean: 0 });
    c.g(T(2) + 0.7, { rsz: 2.4, rel: -0.5 }); c.g(T(2) + 1.0, { rsz: 2.0 }); c.g(T(2) + 1.3, { rsz: 2.5 }); c.g(T(2) + 1.6, { rsz: 2.0 });
    c.prop('roof', { type: 'bakeryRoof', at: [24, 8, -22], opts: { w: 13, d: 11, at: sneeze + 0.35 } });
    c.prop('mill', { type: 'ogreMill', at: [-46, 0, -10], opts: { speed: [[0, 1.2]] } });
    c.gust('gust', sneeze, [4, 28, -20], 1.35);
    [[14, -6], [18, -2], [11, 0]].forEach(([x, z], i) => { c.cast('v' + i, villager(i), [x, z], -0.6); c.at(sneeze + 0.4, 'v' + i, 'express', 'shock'); c.at(sneeze + 0.4 + i * 0.05, 'v' + i, 'play', 'reactShock'); });
    c.cast('tom', hero, [6, 26], 0.1); c.at(T(2) + 0.2, 'tom', 'express', 'happy'); c.at(T(2) + 0.3, 'tom', 'overlay', 'wave');
    c.shot(0, [20, 30, 8], [17, 30.5, 4], [-2, 28, -22], [-1, 28, -22]);                 // the face, building up
    c.shot(sneeze + 0.2, [52, 14, 14], [46, 17, 10], [22, 12, -20], [28, 20, -22], { handheld: 0.5 });   // the roof takes off
    c.shot(T(2), [6, 7, 58], [4, 9, 72], [0, 14, -10], [0, 19, -10]);                    // reveal the neighbour
  }),
  // ═══ 3–6 · GORM: name, size, windmill, pie ═══
  makeSeg(SEGS[1], 'ogreValley', (c) => {
    c.gorm();
    const t4 = T(4), t5 = T(5), t6 = T(6);
    c.g(T(3) - 1, { x: 0, z: -10, yaw: 0, smile: 1.3 });
    c.g(T(3) + 0.4, { rsz: 2.3, rel: -0.6, headZ: 0.12, eyes: 1.15 }); c.g(T(3) + 0.75, { rsz: 1.8 }); c.g(T(3) + 1.1, { rsz: 2.3 });
    c.g(t4 - 0.08, { x: 0, z: -10, yaw: 0, rsz: 0.18, headZ: 0 });
    c.g(t4, { x: -17, z: -40, yaw: 0.35, lsz: 0.4, rsz: 0.4, lean: -0.06, headY: -0.5, eyes: 1 });
    c.g(TW(4, 6) - 0.1, {}); c.g(TW(4, 6) + 0.3, { headY: 0, headX: 0.3, lsx: -0.5, rsx: -0.5, lel: -1.4, rel: -1.4, lsz: 0, rsz: 0 });   // pats his soft belly
    c.g(t5 - 0.08, { x: -17, z: -40, yaw: 0.35 });
    c.g(t5, { x: -61, z: -4, yaw: 1.25, rsx: -1.35, rsz: 0.1, rel: -0.25, lsx: 0, lel: -0.15, lsz: 0.18, headX: 0.05, lean: 0.05, headY: -0.4 });
    c.g(TW(5, 5), { rsx: -1.75 }); c.g(TW(5, 5) + 0.35, { rsx: -1.25 }); c.g(TW(5, 8), { rsx: -1.7 });
    c.g(t6 - 0.08, { x: -61, z: -4, yaw: 1.25 });
    c.g(t6, { x: 0, z: -19, yaw: 0, sit: 1, rsx: -0.7, lsx: -0.7, rsz: 0.35, lsz: 0.35, lel: -1.0, rel: -1.0, headY: 0, headX: 0.35, eyes: 1.25, smile: 1.5 });
    c.g(TW(6, 6), { mouth: 0.6, lsz: 0.9, rsz: 0.9 }); c.g(TW(6, 9), { mouth: 0.1 });
    c.prop('mill', { type: 'ogreMill', at: [-46, 0, -10], opts: { speed: [[0, 0.5], [c.loc(TW(5, 5)), 2.6], [c.loc(TW(5, 8)) + 0.6, 1.8]] } });
    c.prop('roof', { type: 'bakeryRoof', at: [24, 8, -22], opts: { w: 13, d: 11 } });
    c.prop('pie', { type: 'giantPie', at: [0, 0, 1], opts: { r: 6 } });
    [[-23, -32], [-12, -31], [-19, -29]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 1), [x, z], P + (i - 1) * 0.3); c.at(t4 + 0.2, 'v' + i, 'express', 'happy'); c.at(TW(4, 6), 'v' + i, 'play', 'cheer'); });
    [[-9, 4], [9, 4], [-6, 9], [6, 9], [0, 11]].forEach(([x, z], i) => { c.cast('b' + i, villager(i + 7), [x, z], Math.atan2(-x, 1 - z)); c.at(t6, 'b' + i, 'express', 'joy'); c.at(TW(6, 6) + i * 0.07, 'b' + i, 'play', 'cheer'); });
    c.cast('tom', hero, [-40, 14], -2.4); c.at(t5 + 0.2, 'tom', 'express', 'surprise');
    c.shot(T(3), [3, 30, 26], [2, 30.5, 21], [0, 29, -10]);
    c.shot(t4, [4, 10, 34], [8, 12, 40], [-24, 20, -44], [-24, 23, -44]);
    c.shot(TW(4, 6), [-8, 8, -8], [-10, 9, -13], [-18, 13, -40]);
    c.shot(t5, [-40, 14, 62], [-48, 18, 54], [-52, 20, -5]);
    c.shot(TW(5, 8), [-44, 26, 30], [-47, 26, 25], [-50, 25, -5]);
    c.shot(t6, [0, 10, 48], [0, 12, 42], [0, 10, -8]);
    c.shot(TW(6, 6), [22, 16, 28], [18, 18, 24], [0, 13, -12]);
  }),
  // ═══ 7–10 · THE COLD ═══
  makeSeg(SEGS[2], 'ogreWinter', (c) => {
    c.gorm();
    const t8 = T(8), t9 = T(9), t10 = T(10), boom = TW(10, 3);
    c.g(t8 - 1.2, { x: 61, z: -6, yaw: -P / 2, sit: 1, sail: 1, sick: 1, eyes: 0.5, brow: 0.8, smile: -0.6, lean: 0.16, headX: 0.22, lsx: -0.5, rsx: -0.5, lel: -1.2, rel: -1.2, lsz: 0, rsz: 0, red: 0.6 });
    c.g(t9, { red: 0.7 }); c.g(t9 + 1.0, { red: 1, eyes: 0.4 });
    c.g(t10, { mouth: 0.3, headX: -0.1, twitch: 0.6, eyes: 0.3 });
    c.g(TW(10, 1), { mouth: 0.65, headX: -0.4, lean: -0.1, twitch: 1 });
    c.g(boom - 0.12, { mouth: 0.8, headX: -0.55, lean: -0.22, eyes: 0.1 });
    c.g(boom + 0.08, { mouth: 1, headX: 0.55, lean: 0.55, eyes: 0, twitch: 0 });
    c.prop('mill', { type: 'ogreMill', at: [-46, 0, -10], opts: { speed: [[0, 1.6], [0.3, 0.9], [0.9, 0.35], [c.loc(TW(7, 6)), 0]] } });
    c.prop('roof', { type: 'bakeryRoof', at: [24, 8, -22], opts: { w: 13, d: 11 } });
    c.gust('gust', boom, [52, 22, -6], -P / 2);
    c.cast('tom', hero, [-30, 14], -2.6); c.at(T(7), 'tom', 'express', 'confused'); c.at(TW(7, 6), 'tom', 'overlay', 'headScratch');
    [[36, 8], [33, 3]].forEach(([x, z], i) => { c.cast('v' + i, villager(i), [x, z], 1.8); c.at(t9, 'v' + i, 'express', 'fear'); c.at(boom, 'v' + i, 'play', 'reactShock'); });
    c.fx('snow', { center: [20, 25, -5], area: [150, 50, 90], count: 900, seed: 4, speed: 1 });
    c.shot(T(7), [-14, 14, 36], [-24, 18, 28], [-45, 18, -8], [-45, 22, -8]);
    c.shot(t8, [14, 32, 34], [24, 27, 24], [60, 11, -6]);
    c.shot(t9, [32, 23, 4], [38, 22, 0], [59, 20, -6]);
    c.shot(boom - 0.25, [24, 18, 34], [26, 18, 38], [52, 17, -6], [48, 17, -6], { handheld: 0.7 });
  }),
  // ═══ 11–15 · THE DAMAGE ═══
  makeSeg(SEGS[3], 'ogreWinter', (c) => {
    c.gorm();
    const t11 = T(11), t12 = T(12), t13 = T(13), t14 = T(14), t15 = T(15);
    c.g(t11 - 1, { x: 61, z: -6, yaw: -P / 2, sit: 1, sail: 1, sick: 1, red: 1, eyes: 0.55, brow: 0.8, smile: -0.6, headX: 0.2 });
    c.g(t13 + 0.8, { headY: 0.35, mouth: 0.15, eyes: 1.1 }); c.g(t13 + 1.4, { eyes: 0.6 });
    c.prop('roof', { type: 'bakeryRoof', at: [24, 8, -22], opts: { w: 13, d: 11, at: 0.15 } });
    c.gust('gust', t11 - 0.05, [46, 14, -20], -P / 2 - 0.05, { spread: 16 });
    c.gust('gust2', t12 - 0.1, [34, 6, 4], -1.9, { spread: 8, n: 60 });
    c.prop('mill', { type: 'ogreMill', at: [-46, 0, -10], opts: { speed: [[0, 0]] } });
    c.prop('fly', { type: 'crate', at: [12, 0, 10], opts: {}, hidden: true });
    c.cast('mayor', mayor, [12, 10], 1.6); c.at(t11, 'mayor', 'express', 'surprise'); c.at(t12 - 0.05, 'mayor', 'ride', 'fly', [0, 0, 0]); c.at(t12, 'mayor', 'express', 'shock'); c.at(t12, 'mayor', 'play', 'panicArms');
    c.at(t12, null, 'propPath', 'fly', [[0, 12, 0, 10], [0.45, 17, 14, 17], [0.95, 24, 17, 24], [1.4, 30, 3.4, 30]]);
    c.at(t13 + 1.1, 'mayor', 'express', 'happy'); c.at(t13 + 1.1, 'mayor', 'overlay', 'wave');
    [[18, -10], [30, -8]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 2), [x, z], P); c.at(t11, 'v' + i, 'express', 'shock'); c.at(t11 + i * 0.08, 'v' + i, 'play', 'reactShock'); });
    [[-32, 6], [-28, 9], [-36, 9]].forEach(([x, z], i) => { c.cast('m' + i, villager(i + 9), [x, z], -0.2 + i * 0.25); c.at(t14, 'm' + i, 'express', 'sad'); c.at(t15 + i * 0.1, 'm' + i, 'play', 'reactSad'); });
    c.cast('tom', hero, [-32, 14], 0); c.at(t14, 'tom', 'express', 'sad'); c.at(t15, 'tom', 'overlay', 'shrug'); c.at(t14, 'tom', 'talk', 1.4);
    c.fx('snow', { center: [0, 25, 0], area: [160, 50, 110], count: 900, seed: 6, speed: 1 });
    c.shot(t11, [46, 30, 18], [42, 32, 14], [22, 10, -22], [16, 24, -26], { handheld: 0.6 });
    c.shot(t12, [2, 9, 48], [8, 9, 50], [18, 8, 17], [28, 12, 28]);
    c.shot(t13, [18, 10, 48], [23, 9, 43], [30, 6, 30]);
    c.shot(t14, [-14, 14, 40], [-20, 15, 34], [-44, 16, -8]);
    c.shot(t15, [-31, 5.5, 29], [-31.5, 5.6, 25], [-32, 5, 10]);
  }),
  // ═══ 16–21 · THE CURES ═══
  makeSeg(SEGS[4], 'ogreWinter', (c) => {
    c.gorm();
    const t16 = T(16), t17 = T(17), t18 = T(18), t19 = T(19), t20 = T(20), t21 = T(21), puff = TW(18, 1);
    c.g(t16 - 1, { x: 61, z: -6, yaw: -P / 2, sit: 1, sail: 1, sick: 1, red: 1, eyes: 0.55, brow: 0.8, smile: -0.6, headX: 0.2 });
    c.g(TW(17, 6), {}); c.g(TW(17, 6) + 0.05, { scarf: 1 }); c.g(t18 - 0.2, { smile: 0.8, eyes: 0.9, mouth: 0 });
    c.g(puff - 0.15, { headX: -0.5, mouth: 0.8, eyes: 0.1, twitch: 1 }); c.g(puff + 0.05, { headX: 0.5, mouth: 1, lean: 0.45, twitch: 0, eyes: 0 }); c.g(puff + 0.08, { scarf: 0 });
    c.g(puff + 1.0, { headX: 0.2, mouth: 0, lean: 0.16, eyes: 0.5, smile: -0.6 });
    c.g(t20 + 0.6, { eyes: 0.3, headZ: 0.14 });
    c.prop('scarfFly', { type: 'flyingScarf', at: [53, 19, -6], opts: { at: c.loc(puff + 0.08) } });
    c.S.props.scarfFly.ry = -P;
    c.gust('gust', puff, [52, 21, -6], -P / 2);
    c.prop('barrels', { type: 'barrels', at: [44, 0, -6], ry: P / 2, opts: { n: 26, spread: 10 }, hidden: true });
    c.at(t19, null, 'propShow', 'barrels', true);
    c.prop('roof', { type: 'bakeryRoof', at: [24, 8, -22], opts: { w: 13, d: 11, at: -9 } });
    [[30, -12], [34, -6], [36, 1], [33, 7], [29, 12], [26, -4], [27, 4]].forEach(([x, z], i) => { c.cast('gr' + i, granny(i), [x, z], 1.57 + ((i % 3) - 1) * 0.2); c.at(t16, 'gr' + i, 'express', 'determined'); c.at(t17 + i * 0.08, 'gr' + i, 'overlay', 'clap'); c.at(puff + 0.1, 'gr' + i, 'play', 'reactShock'); c.at(t19 - 0.05, 'gr' + i, 'show', false); });
    [[36, -14], [38, 4], [34, 12]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 4), [x, z], 1.57, { hidden: true }); c.at(t19, 'v' + i, 'show'); c.at(t19 + i * 0.1, 'v' + i, 'play', 'cheer'); c.at(t20 + 0.5, 'v' + i, 'express', 'sad'); });
    c.cast('tom', hero, [-4, 16], 0.3); c.at(t16, 'tom', 'express', 'determined'); c.at(t16, 'tom', 'talk', 0.9); c.at(t16 + 0.2, 'tom', 'overlay', 'pointUp'); c.at(t21 - 0.1, 'tom', 'faceTo', { x: 2, z: 20 }); c.at(t21 + 0.5, 'tom', 'express', 'surprise');
    c.cast('girl', girl, [2, 20], -0.5); c.at(t21, 'girl', 'express', 'happy'); c.at(t21 + 0.3, 'girl', 'overlay', 'pointUp'); c.at(TW(21, 5), 'girl', 'talk', 2.0, 1.2);
    c.fx('snow', { center: [20, 25, 0], area: [150, 50, 110], count: 900, seed: 8, speed: 1 });
    c.shot(t16, [-6, 6, 32], [-5, 6, 27], [-4, 5.5, 16]);
    c.shot(t17, [12, 18, 32], [17, 15, 26], [36, 5, -2]);
    c.shot(TW(17, 6), [20, 22, 26], [24, 23, 20], [58, 18, -6]);
    c.shot(t18, [30, 24, 40], [28, 26, 46], [56, 20, -6], [72, 24, -2], { handheld: 0.5 });
    c.shot(t19, [10, 20, 34], [18, 18, 28], [50, 8, -6]);
    c.shot(t20, [24, 14, 24], [28, 14, 18], [46, 6, -6], [52, 12, -6]);
    c.shot(t21, [7, 6, 32], [5, 5.6, 28], [-0.5, 4.6, 18]);
  }),
  // ═══ 22–26 · THE SOUP ═══
  makeSeg(SEGS[5], 'ogreWinter', (c) => {
    c.gorm();
    const t22 = T(22), t23 = T(23), t24 = T(24), t25 = T(25), t26 = T(26), t27 = T(27);
    c.g(t22 - 1, { x: 0, z: -17, yaw: 0, sit: 1, sick: 1, red: 1, eyes: 0.55, brow: 0.7, smile: -0.2, headX: 0.15, lsx: -0.2, rsx: -0.2 });
    c.g(t23 + 1, { eyes: 1.1, smile: 0.7, headX: 0.3 }); c.g(t24 + 1, { brow: -0.3 });
    c.g(t25, { lean: 0.1 }); c.g(TW(25, 3), { lean: 0.42, headX: 0.42, mouth: 0.45, eyes: 0.35, lsx: -1.1, rsx: -1.1, lel: -0.7, rel: -0.7, lsz: 0, rsz: 0 });
    c.g(t26 - 0.05, { mouth: 0.05, lean: 0.1, headX: 0, eyes: 1.25, lsx: -0.3, rsx: -0.3 });
    c.g(t26 + 0.5, { twitch: 1, eyes: 1.35 }); c.g(t27 - 1.0, { twitch: 1, mouth: 0.4, headX: -0.3, eyes: 0.4 }); c.g(t27 - 0.3, { mouth: 0.85, headX: -0.55, lean: -0.22, eyes: 0.05 });
    c.prop('broth', { type: 'ogreBroth', at: [0, 0, 1], opts: { r: 8, drops: [c.loc(t23), c.loc(t23) + 0.25, c.loc(t23) + 0.5, c.loc(t23) + 0.75, c.loc(TW(23, 4)), c.loc(TW(23, 4)) + 0.25, c.loc(TW(23, 4)) + 0.5, c.loc(TW(23, 4)) + 0.75], cheeseAt: c.loc(TW(24, 3)) } });
    c.prop('mill', { type: 'ogreMill', at: [-46, 0, -10], opts: { speed: [[0, 0]] } });
    [[-13, 5], [13, 5], [-12, -4], [12, -4], [-9, 12], [9, 12]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 1), [x, z], Math.atan2(-x, 1 - z)); c.at(t22 + i * 0.1, 'v' + i, 'express', 'happy'); c.at(t23 + i * 0.12, 'v' + i, 'play', 'point'); c.at(t25, 'v' + i, 'express', 'surprise'); });
    c.cast('tom', hero, [3, 15], P - 0.2); c.at(t22, 'tom', 'express', 'joy'); c.at(t25, 'tom', 'express', 'fear');
    c.fx('snow', { center: [0, 25, 0], area: [120, 50, 90], count: 700, seed: 9, speed: 1 });
    c.shot(t22, [26, 22, 44], [18, 18, 36], [0, 8, -3]);
    c.shot(t23, [-13, 20, 25], [-7, 19, 22], [0, 7, 1]);
    c.shot(t24, [10, 16, 22], [7, 14, 18], [1, 7, 1]);
    c.shot(t25, [0, 16, 42], [0, 17, 34], [0, 14, -10]);
    c.shot(t26, [3, 22, 16], [1.5, 22, 10], [0, 20, -13]);
    c.shot(t27 - 1.0, [0, 16, 36], [0, 18, 46], [0, 18, -14], undefined, { handheld: 0.5 });
  }),
  // ═══ 27–30 · AH-CHOO and the happy ending ═══
  makeSeg(SEGS[6], 'ogreWinter', (c) => {
    c.gorm();
    const boom = TW(27, 0) + 0.12, t28 = T(28), t29 = T(29), t30 = T(30);
    c.g(boom - 0.6, { x: 0, z: -17, yaw: 0, sit: 1, sick: 1, red: 1, mouth: 0.85, headX: -0.55, lean: -0.22, eyes: 0.05, lsx: -0.3, rsx: -0.3 });
    c.g(boom + 0.08, { mouth: 1, headX: 0.6, lean: 0.55, eyes: 0, lsx: -1.0, rsx: -1.0 });
    c.g(boom + 0.9, { mouth: 0, headX: 0, lean: 0, eyes: 1, smile: 1.4, brow: -0.3, sick: 0, lsx: 0, rsx: 0 });
    c.g(t30, { rsz: 2.3, rel: -0.5 }); c.g(t30 + 0.4, { rsz: 1.8 }); c.g(t30 + 0.8, { rsz: 2.3 }); c.g(t30 + 1.2, { rsz: 1.8 }); c.g(t30 + 1.6, { rsz: 2.3 });
    c.g(TW(30, 9), { mouth: 0.5, eyes: 0.1, headX: -0.25, twitch: 1 });
    c.gust('gust', boom, [0, 22, -9], 0, { spread: 34, n: 180 });
    c.prop('broth', { type: 'ogreBroth', at: [0, 0, 1], opts: { r: 8, drops: [-9, -9, -9, -9], cheeseAt: -9 } });
    c.at(t29 - 0.05, null, 'propShow', 'broth', false);
    c.prop('bread', { type: 'breadPile', at: [0, 0, 2], opts: { n: 90 }, hidden: true }); c.at(t29 - 0.05, null, 'propShow', 'bread', true);
    c.prop('mill', { type: 'ogreMill', at: [-46, 0, -10], opts: { speed: [[0, 0], [c.loc(boom) + 0.25, 11], [c.loc(t29), 5]] } });
    [[-13, 5], [13, 5], [-12, -4], [12, -4], [-9, 12], [9, 12], [-4, 14], [6, 16]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 1), [x, z], Math.atan2(-x, 2 - z)); c.at(boom, 'v' + i, 'play', 'reactShock'); c.at(boom, 'v' + i, 'express', 'shock'); c.at(t28 + 0.5 + i * 0.05, 'v' + i, 'express', 'joy'); c.at(t29 + i * 0.06, 'v' + i, 'play', 'cheer'); c.at(t30 + 0.3 + i * 0.06, 'v' + i, 'faceTo', { x, z: 90 }); c.at(t30 + 0.8 + i * 0.06, 'v' + i, 'overlay', 'wave'); });
    c.cast('tom', hero, [1, 19], 0); c.at(boom, 'tom', 'play', 'reactShock'); c.at(t29, 'tom', 'express', 'joy'); c.at(t29, 'tom', 'play', 'cheer'); c.at(t30, 'tom', 'express', 'happy'); c.at(t30, 'tom', 'talk', 3.0);
    c.fx('snow', { center: [0, 25, 0], area: [140, 55, 110], count: 900, seed: 11, speed: 1 });
    c.fx('confetti', { center: [0, 6, 4], count: 260, duration: 6, spread: 18, height: 24 });
    c.S.fx.pop(); c.S.actions.push([c.loc(t29), null, 'fx', 'confetti', { center: [0, 6, 4], count: 220, duration: 4, spread: 16, height: 22 }]); c.S.actions.sort((a, b) => a[0] - b[0]);
    c.shot(T(27) - 0.25, [20, 20, 30], [16, 22, 34], [0, 20, -12], undefined, { handheld: 1.0 });
    c.shot(t28, [-10, 18, 42], [-16, 22, 36], [-42, 22, -8], undefined, { handheld: 0.2 });
    c.shot(t29, [0, 9, 34], [0, 12, 40], [0, 6, 2], [0, 10, -6]);
    c.shot(t30, [8, 12, 44], [4, 16, 56], [0, 12, -8], [0, 17, -12]);
    c.shot(TW(30, 6), [0, 26, 60], [0, 46, 96], [0, 16, -16], [0, 12, -20]);
  }),
];

export function buildScenes() {
  return SEGMENTS.map((S) => {
    const words = W.filter((w) => w.t >= S.start - 0.03 && w.t < S.end - 0.03);
    const loc = (t) => +Math.max(0, t - S.start).toFixed(3);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]+$/, '').replace(/^"/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, S.end)), emph: EMPH.has(key(w.w)), line: w.line }));
    return {
      captionStyle: 'pop1', lines: [...new Set(words.map((w) => w.line))].map((n) => ({ line: n, t: loc(T(n)) })),
      id: 'og_' + S.id, title: "The Ogre's Cold · " + S.id, description: S.id, environment: S.env,
      duration: +(S.end - S.start).toFixed(3), start: S.start, cast: S.cast, props: S.props, ropes: [], actions: S.actions, shots: S.shots, captions, fx: S.fx,
    };
  });
}
