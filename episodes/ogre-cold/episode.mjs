/**
 * EPISODE · "The Ogre's Cold" v2 — original story, the user's narration (30 lines, 76 s), one-word pop captions.
 * Gorm is huge (scale 1.6) and asleep on his side behind the village square; in the cold snap he dozes sitting in the river.
 * Envs: ogreValley (golden) → ogreWinter. Positions below are WORLD studs; `G()` converts them for the rig (local = world / S).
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
const P = Math.PI, K = 1.6;
const EMPH = new Set(['sneeze', 'roof', 'ogre', 'gorm', 'church', 'bread', 'finger', 'pie', 'stopped', 'red', 'ah', 'choo', 'mayor', 'fine', 'flour', 'cure', 'scarf', 'valley', 'barrel', 'soup', 'pot', 'cheese', 'sip', 'twitched', 'week', 'cold']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const G = (x, z, y = 0) => ({ x: x / K, z: z / K, y: y / K });

// his two resting poses
const SLEEP = { ...G(30, -26, 13), yaw: 0, lie: 1, curl: 0.75, headZ: -1.05, headX: 0.05, eyes: 0, snore: 1, smile: 1.1, mouth: 0.06, sit: 0, lean: 0, brow: -0.1, rsx: -0.75, rsz: 0.2, rel: -0.9, lsx: -0.35, lsz: 0.2, lel: -0.5 };
const DOZE = { ...G(91, -14), yaw: -P / 2, lie: 0, curl: 0, headZ: 0.16, headX: 0.28, eyes: 0, snore: 0.6, smile: -0.5, sit: 1, lean: 0.14, sail: 1, sick: 1, red: 0.7, brow: 0.7, lsx: -0.5, rsx: -0.5, lel: -1.2, rel: -1.2, lsz: 0, rsz: 0 };
const MILL = { at: [-37, 0, -32], ry: 0 };            // behind his head: the raised finger reaches the sails
const MOUTH = [-13.4, 13, -17];

const round = (s) => ({ ...s, headRound: 0.45 });
const hero = round(variant('noah', { id: 'tom', hair: 'messy', accessories: [], colors: { skin: 0xf2c59b, hair: 0x8a4a22, shirt: 0x2f6fc0, sleeve: 0x2f6fc0, inner: undefined, belt: undefined, buckle: undefined, pants: 0x5a4636, shoes: 0x2a1c10 } }));
const mayor = round(variant('elder', { id: 'mayor', colors: { shirt: 0x7a2f4a, sleeve: 0x7a2f4a, pants: 0x2a2a3a }, accessories: [{ type: 'sash', color: 0xf5c542 }, 'glasses'] }));
const girl = round(variant('pip', { id: 'girl', hair: 'bun', accessories: [], colors: { shirt: 0xf0708a, sleeve: 0xf0708a, pants: 0x7a4fd6 } }));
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
    gorm: () => { S.props.gorm = { type: 'gorm', at: [0, 0, 0], opts: { keys: gkeys, s: K } }; },
    mill: (speed) => { S.props.mill = { type: 'ogreMill', ...MILL, opts: { speed } }; },
    roof: (at = 1e9) => { S.props.roof = { type: 'bakeryRoof', at: [-40, 9, 8], opts: { w: 14, d: 12, at } }; },
    crowd: (k, count, area, face, o = {}) => { S.props[k] = { type: 'crowd', at: [0, 0, 0], opts: { count, area, face, plain: true, spacing: 3.6, seed: 11 + k.length + count, templates: 10, wave: 0.2, from: null, mode: 'idle', ...o } }; },
    shot: (t, from, to, target, tTarget, extra = {}) => S.shots.push({ t: Math.max(0, loc(t)), type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target }, to: { pos: to, target: tTarget || target }, ...extra }),
    fx: (kind, o) => S.fx.push([kind, o]),
    gust: (k, t, pos, ry, o = {}) => { S.props[k] = { type: 'sneezeGust', at: pos, ry, opts: { at: loc(t), ...o } }; },
    zs: (until = 1e9) => { S.props.zs = { type: 'sleepZs', at: [-20, 24, -18], opts: { s: 1.9, until } }; },
  };
  fill(c);
  S.shots.sort((x, y) => x.t - y.t); if (S.shots[0].t > 0) S.shots[0].t = 0;
  S.actions.sort((x, y) => x[0] - y[0]);
  return S;
}

export const SEGMENTS = [
  // ═══ 1–2 · HOOK: the sleeper sneezes, a roof flies; then the whole valley and the neighbour ═══
  makeSeg(SEGS[0], 'ogreValley', (c) => {
    c.gorm(); c.mill([[0, 1.0]]);
    const sneeze = 1.25;
    c.g(-1, { ...SLEEP, red: 0.85 });
    c.g(0.95, { mouth: 0.6, headX: -0.3, twitch: 1, brow: 0.6 });
    c.g(sneeze, { mouth: 1, headX: 0.42, twitch: 0, curl: 0.95 });
    c.g(2.3, { mouth: 0.06, headX: 0.05, curl: 0.75, brow: -0.1 });
    c.g(T(2), { red: 0 });
    c.roof(sneeze + 0.3); c.zs(0.2);
    c.gust('gust', sneeze, MOUTH, -0.85, { spread: 20, n: 150 });
    c.crowd('crowd', 46, [-32, -2, 30, 22], [-14, -18]);
    [[-34, 18], [-30, 15], [-38, 22]].forEach(([x, z], i) => { c.cast('v' + i, villager(i), [x, z], 2.4); c.at(sneeze + 0.35, 'v' + i, 'express', 'shock'); c.at(sneeze + 0.35 + i * 0.06, 'v' + i, 'play', 'reactShock'); });
    c.cast('tom', hero, [2, 40], 0.05); c.at(T(2) + 0.1, 'tom', 'express', 'happy'); c.at(T(2) + 0.2, 'tom', 'overlay', 'wave');
    c.shot(0, [-10, 22, 30], [-13, 19, 24], [-18, 13, -20]);                                                   // the huge sleeping face
    c.shot(sneeze + 0.2, [-4, 30, 62], [-10, 34, 56], [-34, 9, 6], [-38, 22, 2], { handheld: 0.7 });           // the roof takes off
    c.shot(T(2), [-62, 50, 58], [-44, 70, 92], [-6, 8, -20], [-2, 6, -24]);                                        // the whole valley and him
  }),
  // ═══ 3–6 · GORM: name, size, windmill, pie ═══
  makeSeg(SEGS[1], 'ogreValley', (c) => {
    c.gorm();
    const t4 = T(4), t5 = T(5), t6 = T(6), finger = TW(5, 5);
    c.g(T(3) - 1, { ...SLEEP });
    c.g(T(3) + 0.3, { smile: 1.6, mouth: 0.12 }); c.g(t4, { mouth: 0.06, smile: 1.1 });
    c.g(t5 - 0.2, { rsx: -0.75, rsz: 0.2, rel: -0.9 }); c.g(t5 + 0.6, { rsx: -0.1, rsz: -2.85, rel: -0.1 });
    c.g(finger - 0.2, {}); c.g(finger, { rsz: -3.05 }); c.g(finger + 0.3, { rsz: -2.8 }); c.g(TW(5, 8), { rsz: -3.05 }); c.g(TW(5, 8) + 0.3, { rsz: -2.85 });
    c.g(t6 - 0.08, {}); c.g(t6, { rsx: -0.75, rsz: 0.2, rel: -0.9 });
    c.g(TW(6, 5), { mouth: 0.1 }); c.g(TW(6, 7), { mouth: 0.75, smile: 1.5 }); c.g(TW(6, 9), { mouth: 0.2 }); c.g(TW(6, 9) + 0.25, { mouth: 0.6 }); c.g(TW(6, 9) + 0.55, { mouth: 0.1 });
    c.mill([[0, 0.5], [c.loc(finger), 3.0], [c.loc(finger) + 0.7, 1.5], [c.loc(TW(5, 8)), 2.8], [c.loc(TW(5, 8)) + 0.7, 1.4]]);
    c.roof(); c.zs();
    c.crowd('crowd', 34, [-34, 4, 30, 24], [0, -20]);
    // children bouncing on his belly: "softer than bread"
    [[0, -24], [5, -27], [10, -23]].forEach(([x, z], i) => { c.cast('j' + i, villager(i * 2 + 2), [x, z], (i - 1) * 0.3, { lift: 24.5 }); c.at(t4, 'j' + i, 'express', 'joy'); for (let t = t4 + i * 0.22; t < t5; t += 0.8) c.at(t, 'j' + i, 'play', 'jump'); });
    c.prop('pie', { type: 'giantPie', at: [-12, 6.5, -9], opts: { r: 5.4 } });
    c.at(TW(6, 9) + 0.55, null, 'propShow', 'pie', false);
    [[-17, -7], [-8, -6], [-15, -11]].forEach(([x, z], i) => { c.cast('b' + i, villager(i + 7), [x, z], P + (i - 1) * 0.4, { lift: 6.5 }); c.at(t6, 'b' + i, 'express', 'joy'); c.at(TW(6, 6) + i * 0.07, 'b' + i, 'overlay', 'pointUp'); });
    c.cast('tom', hero, [-24, 22], -0.3); c.at(t5 + 0.2, 'tom', 'express', 'surprise');
    c.shot(T(3), [-30, 17, 22], [-24, 18, 20], [-18, 13, -20]);                                                // face, on his name
    c.shot(t4, [-70, 40, 30], [-54, 58, 56], [-2, 14, -26], [2, 12, -28]);                                        // longer than the church is tall
    c.shot(TW(4, 6), [14, 36, 16], [10, 34, 10], [4, 25, -26]);                                                 // soft belly bouncing
    c.shot(t5, [-40, 34, 32], [-34, 32, 26], [-24, 22, -22], [-26, 23, -23]);                                      // the finger and the sails
    c.shot(finger + 0.5, [-22, 32, 14], [-24, 31, 8], [-30, 25, -24]);
    c.shot(t6, [-22, 22, 30], [-20, 20, 24], [-13, 9, -12]);                                                    // the pie arrives
    c.shot(TW(6, 6), [-4, 19, 14], [-8, 18, 10], [-14, 10, -15]);
  }),
  // ═══ 7–10 · THE COLD: winter, the mill stops, he dozes in the river ═══
  makeSeg(SEGS[2], 'ogreWinter', (c) => {
    c.gorm();
    const t8 = T(8), t9 = T(9), t10 = T(10), boom = TW(10, 3);
    c.g(-1, { ...SLEEP, sail: 0, red: 0.5, sick: 1 }); c.g(t8 - 0.06, { ...SLEEP, red: 0.5 }); c.g(t8 - 0.02, { ...DOZE });
    c.g(t9, { red: 0.75 }); c.g(t9 + 1.0, { red: 1, eyes: 0.4 });
    c.g(t10, { mouth: 0.3, headX: -0.1, twitch: 0.6, eyes: 0.25, headZ: 0 });
    c.g(TW(10, 1), { mouth: 0.65, headX: -0.4, lean: -0.1, twitch: 1 });
    c.g(boom - 0.12, { mouth: 0.8, headX: -0.55, lean: -0.22, eyes: 0.1 });
    c.g(boom + 0.08, { mouth: 1, headX: 0.55, lean: 0.55, eyes: 0, twitch: 0 });
    c.mill([[0, 1.6], [0.3, 0.9], [0.9, 0.35], [c.loc(TW(7, 6)), 0]]); c.roof();
    c.gust('gust', boom, [80, 31, -14], -P / 2, { spread: 30, n: 170 });
    c.crowd('crowd', 24, [44, -2, 68, 28], [90, -14]);
    c.cast('tom', hero, [-18, 20], -0.6); c.at(T(7), 'tom', 'express', 'confused'); c.at(TW(7, 6), 'tom', 'overlay', 'headScratch');
    c.fx('snow', { center: [20, 30, -5], area: [190, 60, 120], count: 1100, seed: 4, speed: 1 });
    c.shot(T(7), [-62, 30, 22], [-52, 33, 14], [-34, 20, -30], [-34, 22, -30]);
    c.shot(t8, [30, 46, 48], [44, 40, 36], [90, 16, -14]);
    c.shot(t9, [42, 34, 4], [52, 33, -2], [86, 31, -14]);
    c.shot(boom - 0.25, [30, 30, 52], [34, 30, 58], [76, 28, -14], [72, 28, -12], { handheld: 0.8 });
  }),
  // ═══ 11–15 · THE DAMAGE ═══
  makeSeg(SEGS[3], 'ogreWinter', (c) => {
    c.gorm();
    const t11 = T(11), t12 = T(12), t13 = T(13), t14 = T(14), t15 = T(15);
    c.g(t11 - 1, { ...DOZE, red: 1, eyes: 0.45 });
    c.g(t13 + 0.8, { headY: 0.35, mouth: 0.15, eyes: 1.1 }); c.g(t13 + 1.4, { eyes: 0.3 });
    c.roof(0.15); c.mill([[0, 0]]);
    c.gust('gust', t11 - 0.05, [-12, 18, 18], -1.95, { spread: 18 });
    c.prop('fly', { type: 'crate', at: [10, 0, 12], opts: {}, hidden: true });
    c.cast('mayor', mayor, [10, 12], 0.2); c.at(t11, 'mayor', 'express', 'surprise'); c.at(t12 - 0.05, 'mayor', 'ride', 'fly', [0, 0, 0]); c.at(t12, 'mayor', 'express', 'shock'); c.at(t12, 'mayor', 'play', 'panicArms');
    c.at(t12, null, 'propPath', 'fly', [[0, 10, 0, 12], [0.45, 17, 16, 17], [0.95, 26, 20, 23], [1.4, 34, 3.6, 26]]);
    c.at(t13 + 1.1, 'mayor', 'express', 'happy'); c.at(t13 + 1.1, 'mayor', 'overlay', 'wave');
    [[-32, 18], [-28, 21]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 2), [x, z], 2.6); c.at(t11, 'v' + i, 'express', 'shock'); c.at(t11 + i * 0.08, 'v' + i, 'play', 'reactShock'); });
    c.crowd('crowd', 26, [-26, -4, 4, 12], [0, 20], { seed: 23 });
    [[-8, 22], [-4, 25], [-12, 25]].forEach(([x, z], i) => { c.cast('m' + i, villager(i + 9), [x, z], -0.2 + i * 0.25); c.at(t14, 'm' + i, 'express', 'sad'); c.at(t15 + i * 0.1, 'm' + i, 'play', 'reactSad'); });
    c.cast('tom', hero, [-8, 29], 0); c.at(t14, 'tom', 'express', 'sad'); c.at(t15, 'tom', 'overlay', 'shrug'); c.at(t14, 'tom', 'talk', 1.4);
    c.fx('snow', { center: [0, 30, 0], area: [180, 60, 130], count: 1100, seed: 6, speed: 1 });
    c.shot(t11, [-6, 34, 46], [-12, 36, 40], [-38, 12, 6], [-44, 24, 2], { handheld: 0.6 });
    c.shot(t12, [-2, 12, 52], [6, 12, 54], [16, 9, 17], [30, 14, 23]);
    c.shot(t13, [18, 14, 48], [24, 12, 42], [34, 5, 26]);
    c.shot(t14, [-12, 24, 34], [-18, 27, 26], [-36, 20, -30]);
    c.shot(t15, [-7, 6, 46], [-7.5, 6, 41], [-8, 5, 25]);
  }),
  // ═══ 16–21 · THE CURES ═══
  makeSeg(SEGS[4], 'ogreWinter', (c) => {
    c.gorm();
    const t16 = T(16), t17 = T(17), t18 = T(18), t19 = T(19), t20 = T(20), t21 = T(21), puff = TW(18, 1);
    c.g(t16 - 1, { ...DOZE, red: 1, eyes: 0.5, headZ: 0 });
    c.g(TW(17, 6), {}); c.g(TW(17, 6) + 0.05, { scarf: 1 }); c.g(t18 - 0.2, { smile: 0.8, eyes: 0.9, mouth: 0 });
    c.g(puff - 0.15, { headX: -0.5, mouth: 0.8, eyes: 0.1, twitch: 1 }); c.g(puff + 0.05, { headX: 0.5, mouth: 1, lean: 0.45, twitch: 0, eyes: 0 }); c.g(puff + 0.08, { scarf: 0 });
    c.g(puff + 1.0, { headX: 0.25, mouth: 0, lean: 0.14, eyes: 0.4, smile: -0.5 });
    c.g(t20 + 0.6, { eyes: 0, headZ: 0.18 });
    c.prop('scarfFly', { type: 'flyingScarf', at: [82, 29, -14], ry: -P, s: K, opts: { at: c.loc(puff + 0.08) } });
    c.gust('gust', puff, [80, 32, -14], -P / 2, { spread: 28 });
    c.prop('bottles', { type: 'hotBottles', at: [68, 0, -14], ry: P / 2, opts: { n: 90, spread: 13 }, hidden: true }); c.at(t19, null, 'propShow', 'bottles', true);
    c.prop('yarn', { type: 'yarnBalls', at: [58, 0, -4], ry: P / 2, opts: { n: 16, spread: 10 } }); c.at(t19 - 0.05, null, 'propShow', 'yarn', false);
    c.roof(-9); c.mill([[0, 0]]);
    [[56, -22], [60, -16], [62, -9], [59, -2], [55, 4], [52, -12], [53, -4], [63, -26]].forEach(([x, z], i) => { c.cast('gr' + i, granny(i), [x, z], 1.57 + ((i % 3) - 1) * 0.2); c.at(t16, 'gr' + i, 'express', 'determined'); c.at(t17 + i * 0.08, 'gr' + i, 'overlay', 'clap'); c.at(puff + 0.1, 'gr' + i, 'play', 'reactShock'); c.at(t19 - 0.05, 'gr' + i, 'show', false); });
    [[56, -28], [58, 2], [54, -6], [50, -20]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 4), [x, z], 1.57, { hidden: true }); c.at(t19, 'v' + i, 'show'); c.at(t19 + i * 0.1, 'v' + i, 'play', 'cheer'); c.at(t20 + 0.5, 'v' + i, 'express', 'sad'); });
    c.crowd('crowd', 30, [34, -6, 52, 32], [90, -14], { seed: 31 });
    c.cast('tom', hero, [-4, 17], 0.2); c.at(t16, 'tom', 'express', 'determined'); c.at(t16, 'tom', 'talk', 0.9); c.at(t16 + 0.2, 'tom', 'overlay', 'pointUp'); c.at(t21 - 0.1, 'tom', 'faceTo', { x: 2, z: 21 }); c.at(t21 + 0.5, 'tom', 'express', 'surprise');
    c.cast('girl', girl, [2, 21], -0.5); c.at(t21, 'girl', 'express', 'happy'); c.at(t21 + 0.3, 'girl', 'overlay', 'pointUp'); c.at(TW(21, 5), 'girl', 'talk', 2.0, 1.2);
    c.fx('snow', { center: [30, 30, 0], area: [190, 60, 130], count: 1100, seed: 8, speed: 1 });
    c.shot(t16, [-6, 6.5, 33], [-5, 6.2, 28], [-4, 5.5, 17]);
    c.shot(t17, [30, 24, 34], [36, 20, 26], [58, 6, -8]);
    c.shot(TW(17, 6), [36, 36, 30], [42, 37, 22], [86, 28, -14]);
    c.shot(t18, [40, 38, 52], [36, 42, 60], [82, 30, -12], [106, 38, -4], { handheld: 0.6 });
    c.shot(t19, [18, 34, 44], [30, 30, 34], [74, 12, -14]);
    c.shot(t20, [44, 18, 24], [48, 20, 16], [68, 8, -14], [78, 22, -14]);
    c.shot(t21, [7, 6.2, 35], [5, 5.8, 31], [-0.5, 4.6, 19]);
  }),
  // ═══ 22–26 · THE SOUP ═══
  makeSeg(SEGS[5], 'ogreWinter', (c) => {
    c.gorm();
    const t22 = T(22), t23 = T(23), t24 = T(24), t25 = T(25), t26 = T(26), t27 = T(27), sip = TW(25, 3);
    c.g(t22 - 1, { ...SLEEP, sick: 1, red: 1, brow: 0.7, smile: -0.2, snore: 0.6 });
    c.g(t24 + 0.6, { brow: -0.2, smile: 0.6 });
    c.g(sip - 0.3, { mouth: 0.1 }); c.g(sip, { mouth: 0.8, smile: 1.4 }); c.g(sip + 0.5, { mouth: 0.05 });
    c.g(t26 - 0.05, {}); c.g(t26 + 0.15, { eyes: 1.25, headZ: -0.1 }); c.g(t26 + 0.6, { twitch: 1, eyes: 1.35 }); c.g(t27 - 1.0, { twitch: 1, mouth: 0.4, headX: -0.3, eyes: 0.4 }); c.g(t27 - 0.3, { mouth: 0.85, headX: -0.5, eyes: 0.05 });
    const d0 = c.loc(t23), d1 = c.loc(TW(23, 4));
    c.prop('broth', { type: 'ogreBroth', at: [-26, 0, 6], opts: { r: 8.5, drops: [d0, d0 + 0.22, d0 + 0.44, d0 + 0.66, d0 + 0.88, d1, d1 + 0.22, d1 + 0.44, d1 + 0.66, d1 + 0.88], cheeseAt: c.loc(TW(24, 3)) } });
    c.prop('ladle', { type: 'ladle', at: [-20, 9, 2], ry: -0.9, opts: {} });
    c.at(t25 - 0.1, null, 'propPath', 'ladle', [[0, -20, 9, 2], [0.8, -13, 18, -5], [sip - t25 + 0.1, -12.5, 14.5, -14], [sip - t25 + 0.9, -12.5, 13.5, -14]]);
    c.mill([[0, 0]]); c.roof(-9);
    c.crowd('crowd', 40, [-12, 6, 30, 26], [-18, -8], { seed: 41 });
    [[-37, 8], [-36, 16], [-29, 19], [-20, 18], [-15, 12]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 1), [x, z], Math.atan2(-26 - x, 6 - z)); c.at(t22 + i * 0.1, 'v' + i, 'express', 'happy'); c.at(t23 + i * 0.12, 'v' + i, 'play', 'point'); c.at(t25, 'v' + i, 'express', 'surprise'); });
    c.cast('tom', hero, [-12, -8], P - 0.4, { lift: 6.5 }); c.at(t22, 'tom', 'express', 'joy'); c.at(t25, 'tom', 'overlay', 'pointUp'); c.at(t26, 'tom', 'express', 'fear');
    c.fx('snow', { center: [-8, 30, 0], area: [150, 60, 100], count: 900, seed: 9, speed: 1 });
    c.shot(t22, [-62, 40, 48], [-52, 34, 40], [-20, 7, -4]);
    c.shot(t23, [-40, 30, 30], [-34, 28, 26], [-26, 6, 6]);
    c.shot(t24, [-16, 25, 26], [-20, 22, 22], [-25, 7, 6]);
    c.shot(t25, [-38, 24, 30], [-30, 20, 20], [-14, 13, -10], [-14, 13, -15]);
    c.shot(t26, [-13, 18, 16], [-15, 16, 8], [-18, 13, -18]);
    c.shot(t27 - 1.0, [-10, 18, 32], [-6, 22, 46], [-17, 13, -20], undefined, { handheld: 0.6 });
  }),
  // ═══ 27–30 · AH-CHOO, the mill spins, bread, and back to sleep ═══
  makeSeg(SEGS[6], 'ogreWinter', (c) => {
    c.gorm();
    const boom = TW(27, 0) + 0.12, t28 = T(28), t29 = T(29), t30 = T(30);
    c.g(boom - 0.6, { ...SLEEP, sick: 1, red: 1, mouth: 0.85, headX: -0.5, eyes: 0.05, curl: 0.55, snore: 0 });
    c.g(boom + 0.08, { mouth: 1, headX: 0.5, curl: 1, eyes: 0 });
    c.g(boom + 1.0, { mouth: 0.06, headX: 0.05, curl: 0.75, sick: 0, red: 0.55, smile: 1.6, snore: 1, brow: -0.2 });
    c.g(TW(30, 9), { mouth: 0.45, headX: -0.25, twitch: 1 }); c.g(TW(30, 9) + 0.6, { mouth: 0.06, headX: 0.05, twitch: 0 });
    c.gust('gust', boom, MOUTH, 0.25, { spread: 40, n: 220 });
    c.mill([[0, 0], [c.loc(boom) + 0.25, 12], [c.loc(t29), 5]]); c.roof(-9);
    c.prop('bread', { type: 'breadPile', at: [-18, 0, 6], opts: { n: 160 }, hidden: true }); c.at(t29 - 0.05, null, 'propShow', 'bread', true);
    c.S.props.zs = { type: 'sleepZs', at: [-20, 24, -18], opts: { s: 1.9 }, hidden: true }; c.at(t30, null, 'propShow', 'zs', true);
    c.crowd('crowd', 60, [-30, 12, 30, 34], [-14, -18], { seed: 51, mode: 'cheer' });
    [[-30, 10], [-9, 6], [-28, 16], [-6, 12], [-20, 17], [-12, 19]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 1), [x, z], Math.atan2(-18 - x, 6 - z)); c.at(boom, 'v' + i, 'play', 'reactShock'); c.at(boom, 'v' + i, 'express', 'shock'); c.at(t28 + 0.5 + i * 0.05, 'v' + i, 'express', 'joy'); c.at(t29 + i * 0.06, 'v' + i, 'play', 'cheer'); });
    c.cast('tom', hero, [-14, 24], 0); c.at(boom, 'tom', 'play', 'reactShock'); c.at(t29, 'tom', 'express', 'joy'); c.at(t29, 'tom', 'play', 'cheer'); c.at(t30, 'tom', 'express', 'happy'); c.at(t30, 'tom', 'talk', 3.0); c.at(t30 + 0.4, 'tom', 'overlay', 'wave');
    c.fx('snow', { center: [0, 30, 0], area: [170, 60, 130], count: 1100, seed: 11, speed: 1 });
    c.S.actions.push([c.loc(t29), null, 'fx', 'confetti', { center: [-18, 8, 6], count: 260, duration: 4, spread: 18, height: 24 }]);
    c.shot(T(27) - 0.25, [-8, 24, 34], [-4, 28, 42], [-17, 14, -18], undefined, { handheld: 1.0 });
    c.shot(t28, [-56, 30, 20], [-46, 36, 12], [-35, 22, -30], undefined, { handheld: 0.2 });
    c.shot(t29, [-22, 14, 40], [-20, 18, 46], [-17, 6, 6], [-16, 10, -6]);
    c.shot(t30, [-34, 24, 44], [-26, 28, 54], [-14, 10, -16]);
    c.shot(TW(30, 6), [-52, 46, 58], [-72, 100, 128], [-10, 8, -20], [-4, 0, -28]);
  }),
];

export function buildScenes() {
  return SEGMENTS.map((S) => {
    const words = W.filter((w) => w.t >= S.start - 0.03 && w.t < S.end - 0.03);
    const loc = (t) => +Math.max(0, t - S.start).toFixed(3);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]+$/, '').replace(/^"/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, S.end)), emph: EMPH.has(key(w.w)), line: w.line }));
    return {
      captionStyle: 'pop1', lines: [...new Set(words.map((w) => w.line))].map((n) => ({ line: n, t: loc(T(n)) })), keepScenery: true,
      id: 'og_' + S.id, title: "The Ogre's Cold · " + S.id, description: S.id, environment: S.env,
      duration: +(S.end - S.start).toFixed(3), start: S.start, cast: S.cast, props: S.props, ropes: [], actions: S.actions, shots: S.shots, captions, fx: S.fx,
    };
  });
}
