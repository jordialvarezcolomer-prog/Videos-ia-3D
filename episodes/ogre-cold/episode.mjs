/**
 * EPISODE · "The Ogre's Cold" v3 — original story, the user's narration (30 lines, 76 s), one-word pop captions.
 * Gorm (≈ 215 studs) lies on his back; the town lives ON him (gormLand) and INSIDE him (gormInside), looking after him.
 * In the cold snap he sits up in the river (gormRiver). Ends on a snowy evening (gormDusk). All positions are world studs.
 */
import { readFileSync } from 'node:fs';
import { variant } from '../../src/library/characters.js';
import { petrykSpec } from '../../src/library/petryk_cast.js';
import { bodyTop } from '../../src/scene/gorm_shape.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;
const P = Math.PI;
const EMPH = new Set(['sneeze', 'roof', 'ogre', 'gorm', 'church', 'bread', 'finger', 'pie', 'barn', 'stopped', 'red', 'tomato', 'ah', 'choo', 'mayor', 'fine', 'flour', 'cure', 'scarf', 'valley', 'barrel', 'soup', 'pot', 'cheese', 'sip', 'twitched', 'week', 'cold']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');

// ── Gorm's poses ──
const SLEEP = { lie: 1, sit: 0, curl: 0, px: 0, pz: 0, yaw: 0, headX: 0.3, headZ: 0, eyes: 0, snore: 1, smile: 1.1, mouth: 0.05, brow: -0.1, red: 0, sick: 0, sail: 0, scarf: 0, belt: 1, lsx: 0.42, lsz: 0.24, lel: -0.06, rsx: 0.42, rsz: 0.24, rel: -0.06 };
const REACH = { rsx: 0.3, rsz: 1.5, rel: -0.1 };                        // right arm out sideways, finger by the windmill
const RIVER = { ...SLEEP, sit: 1, px: 330, pz: -30, yaw: -0.45, headX: 0.16, eyes: 0.3, snore: 0.5, smile: -0.12, brow: 0.7, red: 0.8, sick: 1, sail: 1, lsx: -0.45, rsx: -0.45, lel: -0.45, rel: -0.45, lsz: 0.2, rsz: 0.2 };
// sitting in the river: face ≈ (311,147,10) looking (−0.43,0,0.9) · mouth ≈ (308,128,16) · neck ≈ (319,114,−10)
const FACE_RY = -0.45;
const MILL = { at: [152, 0, -2], ry: -P / 2, scale: 1.6 };              // hub (142,38,−2), sails facing the village: his fingertip (142,45,−11) pushes a blade
const MOUTH = [0, 76, -52];                                             // lying
const BAKERY_ROOF = [-112, 10, -96];

// ── people ──
const round = (s) => ({ ...s, headRound: 0.45 });
const hero = round(variant('noah', { id: 'tom', hair: 'messy', accessories: [], colors: { skin: 0xf2c59b, hair: 0x8a4a22, shirt: 0x2f6fc0, sleeve: 0x2f6fc0, inner: undefined, belt: undefined, buckle: undefined, pants: 0x5a4636, shoes: 0x2a1c10 } }));
const mayor = round(variant('elder', { id: 'mayor', colors: { shirt: 0x7a2f4a, sleeve: 0x7a2f4a, pants: 0x2a2a3a }, accessories: [{ type: 'sash', color: 0xf5c542 }, 'glasses'] }));
const girl = round(variant('pip', { id: 'girl', hair: 'bun', accessories: [], colors: { shirt: 0xf0708a, sleeve: 0xf0708a, pants: 0x7a4fd6 } }));
const villager = (i) => petrykSpec(['mom', 'dad', 'kid', 'grandma', 'kid', 'dad'][i % 6], i + 3, true);
const granny = (i) => petrykSpec('grandma', i, true);
/** feet height on top of him (the deck sits ≈ 1 stud over the skin) */
const onBelly = (x, z) => bodyTop(x, z) + 1.0;
const walkZ = (x) => 8 + Math.sin(x * 0.12) * 3;

const SEGS = [
  ['01_hook', 0, T(3)], ['02_gorm', T(3), T(6)], ['03_bake', T(6), TW(6, 7) - 0.1], ['04_pie', TW(6, 7) - 0.1, T(7)],
  ['05_cold', T(7), TW(10, 2) - 0.02], ['06_bellows', TW(10, 2) - 0.02, TW(10, 3) - 0.08], ['07_blast', TW(10, 3) - 0.08, T(15)],
  ['08_nobread', T(15), T(16)], ['09_cures', T(16), T(21)], ['10_girl', T(21), T(22)], ['11_soup', T(22), TW(25, 3) - 0.15],
  ['12_inside', TW(25, 3) - 0.15, TW(26, 2) + 0.55], ['13_twitch', TW(26, 2) + 0.55, T(27) - 0.62], ['14_lungs', T(27) - 0.62, T(27) - 0.04],
  ['15_achoo', T(27) - 0.04, T(29)], ['16_bread', T(29), T(30)], ['17_dusk', T(30), DURATION + 0.6],
];
const seg = (id) => SEGS.find((s) => s[0] === id);

function makeSeg([id, a, b], env, fill) {
  const snap = (t) => Math.round(t * 30) / 30, start = snap(a), end = snap(b);
  const loc = (t) => +(t - start).toFixed(3);
  const S = { id, start, end, env, cast: {}, props: {}, actions: [], shots: [], fx: [] }, gkeys = [];
  let n = 0;
  const c = {
    S, loc, start, end,
    /** a villager at (x, z) facing `toward` [x, z]; `lift` = feet height */
    cast: (k, spec, [x, z], toward = null, o = {}) => { S.cast[k] = { spec, at: [x, z], heading: toward ? Math.atan2(toward[0] - x, toward[1] - z) : 0, idle: 'idle', ...o }; },
    prop: (k, spec) => { S.props[k] = spec; },
    at: (t, who, verb, ...args) => S.actions.push([Math.max(0, loc(t)), who, verb, ...args]),
    gorm: (base) => { gkeys.push([-90, base]); S.props.gorm = { type: 'gormGiant', at: [0, 0, 0], opts: { keys: gkeys } }; },
    g: (t, o) => gkeys.push([loc(t), o]),
    mill: (speed) => { S.props.mill = { type: 'ogreMill', ...MILL, opts: { speed } }; },
    roof: (at = 1e9) => { S.props.roof = { type: 'bakeryRoof', at: BAKERY_ROOF, opts: { w: 14, d: 12, at } }; },
    crowd: (k, count, area, face, o = {}) => { S.props[k] = { type: 'crowd', at: [0, 0, 0], opts: { count, area, face, plain: true, spacing: 3.6, seed: 11 + (n++) * 7 + count, templates: 10, wave: 0.25, from: null, mode: 'idle', ...o } }; },
    /** camera move from → to (positions), looking at target (→ target2) */
    shot: (t, from, to, target, target2, extra = {}) => S.shots.push({ t: Math.max(0, loc(t)), type: 'static', framing: 'wide', ease: 'camera', fov: 62, handheld: 0.02, from: { pos: from, target }, to: { pos: to, target: target2 || target }, ...extra }),
    fx: (kind, o) => S.fx.push([kind, o]),
    snow: (center, area = [70, 46, 70], count = 500, size = 1.6, seed = 4) => S.fx.push(['snow', { center, area, count, size, seed, speed: 1 }]),
    gust: (k, t, pos, ry, o = {}, d = {}) => { S.props[k] = { type: 'sneezeGust', at: pos, ry, ...d, opts: { at: loc(t), ...o } }; },
    /** ropes from the lungs down to the people who work them */
    haul: (spots) => { S.ropes = spots.map(([x, z]) => ({ a: { prop: 'lungs', off: [Math.sign(x) * 15, 19, 6] }, b: [x, 3.4, z], radius: 0.22, color: 0xe8d2a0, sag: 1.5 })); },
    /** the organs that live in every inside shot */
    guts: (lungs = [[0, 0.3], [1.6, 0.62], [3.2, 0.3], [4.8, 0.62], [6.4, 0.3]]) => { S.props.lungs = { type: 'gutLungs', at: [0, 0, -85], opts: { keys: lungs } }; S.props.heart = { type: 'gutHeart', at: [0, 4, 92], scale: 0.78, opts: {} }; },
  };
  fill(c);
  S.shots.sort((x, y) => x.t - y.t); if (S.shots[0].t > 0) S.shots[0].t = 0;
  S.actions.sort((x, y) => x[0] - y[0]);
  return S;
}

export const SEGMENTS = [
  // ═══ 1–2 · HOOK: the sleeping colossus sneezes, the bakery roof flies; then the whole valley ═══
  makeSeg(seg('01_hook'), 'gormLand', (c) => {
    c.gorm(SLEEP);
    const sneeze = 1.66, t2 = T(2);
    c.g(1.05, {}); c.g(1.5, { mouth: 0.75, headX: 0.12, twitch: 1, brow: 0.6 });
    c.g(sneeze + 0.1, { mouth: 1, headX: 0.55, twitch: 0 });
    c.g(2.7, { mouth: 0.05, headX: 0.3, brow: -0.1 }); 
    c.g(TW(2, 4), {}); c.g(TW(2, 4) + 0.3, { smile: 1.7, mouth: 0.16 }); c.g(TW(2, 4) + 0.9, { mouth: 0.05, smile: 1.1 });
    c.mill([[0, 0.8]]); c.roof(c.loc(2.3));
    c.prop('boom', { type: 'sneezeBoom', at: [0, 82, -54], rx: -P / 2 + 0.45, opts: { at: c.loc(sneeze), size: 40 } });
    c.gust('gust', sneeze, [0, 80, -52], 0, { spread: 24, n: 200 }, { rx: -P / 2 + 0.45, scale: 2.4 });
    // people in the foreground of the first shot and around the bakery
    [[-150, -44], [-146, -50], [-139, -40], [-153, -55]].forEach(([x, z], i) => { c.cast('f' + i, villager(i), [x, z], [-60, -80]); c.at(sneeze + 0.1, 'f' + i, 'express', 'shock'); c.at(sneeze + 0.15 + i * 0.07, 'f' + i, 'play', 'reactShock'); });
    [[-104, -80], [-98, -86], [-120, -80]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 3), [x, z], [-150, -70]); c.at(2.35, 'v' + i, 'express', 'shock'); c.at(2.35 + i * 0.06, 'v' + i, 'play', i === 1 ? 'panicArms' : 'reactShock'); });
    c.crowd('crowd', 30, [-140, -70, -96, -40], [-60, -70]);
    c.shot(0, [-112, 190, 84], [-58, 184, 52], [-8, 52, -58], [-2, 60, -66], { fov: 52 });
    c.shot(1.12, [4, 162, 26], [2, 152, 10], [0, 76, -68], [0, 78, -70], { fov: 50, handheld: 0.4 });
    c.shot(2.02, [-168, 8, -106], [-170, 12, -104], [-84, 26, -86], [-84, 38, -92], { fov: 64, handheld: 0.5 });
    c.shot(t2, [-150, 118, 130], [-285, 235, 250], [0, 52, -30], [0, 22, -6], { fov: 56 });
  }),
  // ═══ 3–5 · GORM: his name, his size, the windmill ═══
  makeSeg(seg('02_gorm'), 'gormLand', (c) => {
    c.gorm(SLEEP);
    const t3 = T(3), t4 = T(4), soft = TW(4, 6), t5 = T(5), turns = TW(5, 3), finger = TW(5, 8);
    c.g(t3 + 0.05, { eyes: 0 }); c.g(t3 + 0.85, { eyes: 1, smile: 1.7, mouth: 0.1 }); c.g(t4, { mouth: 0.05 }); c.g(t4 + 1.2, { eyes: 0, smile: 1.2 });
    c.g(t5 - 1.1, {}); c.g(t5 - 0.05, { ...REACH });
    c.g(turns - 0.25, {}); c.g(turns, { rsz: 1.57 }); c.g(turns + 0.35, { rsz: 1.45 }); c.g(finger - 0.2, {}); c.g(finger + 0.05, { rsz: 1.58 }); c.g(finger + 0.45, { rsz: 1.46 });
    // timed so that a sail waits against his fingertip (angle ≡ 0.65 mod a quarter turn) and is flicked away on the word
    const rest = 0.65, Q = P / 2, tn = c.loc(turns), fg = c.loc(finger), r1 = tn - 0.9, r2 = fg - 0.35;
    c.mill([[0, (rest + Q) / r1], [r1, 0], [tn, 3.2], [tn + 0.6, (rest + 3 * Q - (rest + Q) - 3.2 * 0.6) / (r2 - tn - 0.6)], [r2, 0], [fg + 0.05, 3.6], [fg + 0.65, 2.2]]);
    c.S.props.mill.at = [153, 0, -2];
    c.roof();
    // kids bouncing on his belly
    [-9, -4.5, 4.5, 9].forEach((x, i) => { const z = walkZ(x); c.cast('j' + i, villager(i * 2 + 2), [x, z], [24, 46], { lift: onBelly(x, z) }); c.at(t4, 'j' + i, 'express', 'joy'); for (let t = t4 + 0.5 + i * 0.19; t < t5; t += 0.74) c.at(t, 'j' + i, 'play', 'jump'); });
    // villagers watching the finger at work
    [[136, 24], [131, 17], [139, 31], [127, 27]].forEach(([x, z], i) => { c.cast('w' + i, villager(i + 8), [x, z], [147, -8]); c.at(turns, 'w' + i, 'express', 'joy'); c.at(turns + 0.2 + i * 0.1, 'w' + i, 'overlay', 'pointUp'); c.at(finger + 0.2, 'w' + i, 'play', 'cheer'); });
    c.crowd('crowd', 36, [104, 14, 140, 52], [150, -10]);
    c.shot(t3, [16, 160, 22], [9, 148, 2], [0, 76, -70], [0, 76, -72], { fov: 46 });
    c.shot(t4, [-278, 14, -18], [-268, 36, -24], [-90, 40, -72], [-80, 54, -70], { fov: 58 });
    c.shot(soft, [-6, 101, -24], [-3, 97, -15], [0, 89, 9], [0, 90, 9], { fov: 52 });
    c.shot(t5, [62, 118, 138], [84, 92, 118], [132, 28, -8], [136, 32, -8], { fov: 58 });
    c.shot(turns, [104, 62, 52], [112, 55, 42], [145, 40, -2], [145, 40, -2], { fov: 52, handheld: 0.15 });
    c.shot(finger - 0.35, [112, 20, 26], [116, 24, 18], [142, 41, -8], [142, 42, -9], { fov: 58 });
  }),
  // ═══ 6 · "we bake him a pie": the bakery in his tummy ═══
  makeSeg(seg('03_bake'), 'gormInside', (c) => {
    c.guts();
    const t6 = T(6), bake = TW(6, 3);
    c.prop('pie', { type: 'giantPie', at: [-16, 0.4, 0], scale: 1.35, opts: { r: 5 } });
    [-9.5, -4.5, 1, 6, 10].forEach((z, i) => { c.cast('k' + i, villager(i), [-30, z], [0, z], {}); c.at(t6, 'k' + i, 'express', 'happy'); for (let t = t6 + i * 0.11; t < c.end; t += 0.72) c.at(t, 'k' + i, 'overlay', 'clap'); });
    [[-8, -5], [-8, 6]].forEach(([x, z], i) => { c.cast('p' + i, villager(i + 7), [x, z], [-16, 0]); c.at(bake, 'p' + i, 'express', 'joy'); c.at(bake + i * 0.15, 'p' + i, 'play', 'cheer'); });
    c.shot(t6, [20, 30, 50], [12, 22, 36], [-20, 8, -4], [-24, 6, -2], { fov: 62 });
    c.shot(bake, [3, 13, 18], [-1, 11, 13], [-22, 4, 0], [-23, 4, 0], { fov: 56 });
  }),
  // ═══ 6b · "the size of a barn" ═══
  makeSeg(seg('04_pie'), 'gormLand', (c) => {
    c.gorm({ ...SLEEP, eyes: 1, smile: 1.6 });
    const barn = TW(6, 11), a = c.start;
    c.g(a + 0.1, { mouth: 0.08 }); c.g(barn - 0.15, { mouth: 0.95, smile: 1.5 }); c.g(barn + 0.45, { mouth: 0.95 }); c.g(barn + 0.6, { mouth: 0.1, eyes: 0 }); c.g(barn + 0.85, { mouth: 0.4 }); c.g(barn + 1.05, { mouth: 0.05, smile: 1.8 });
    c.mill([[0, 0.8]]); c.roof();
    c.prop('pie', { type: 'giantPie', at: [-78, 40, -52], scale: 2.7, opts: { r: 5, balloons: true } });
    c.at(a, null, 'propPath', 'pie', [[0, -78, 46, -52], [0.6, -52, 92, -52], [barn - a - 0.05, 0, 99, -52], [barn - a + 0.4, 0, 76, -54]]);
    c.at(barn + 0.45, null, 'propShow', 'pie', false);
    c.at(barn - 0.05, null, 'fx', 'confetti', { center: [0, 96, -40], count: 260, duration: 3, spread: 22, height: 18 });
    c.crowd('crowd', 40, [-128, -80, -96, -24], [-40, -55], { mode: 'cheer' });
    c.shot(a, [-168, 62, 6], [-150, 74, -6], [-34, 74, -58], [-24, 78, -58], { fov: 56 });
    c.shot(barn - 0.3, [10, 168, 30], [6, 156, 14], [0, 78, -60], [0, 76, -64], { fov: 52, handheld: 0.3 });
  }),
  // ═══ 7–10a · winter: the windmill stops; he sits in the river, nose red; ah… ═══
  makeSeg(seg('05_cold'), 'gormRiver', (c) => {
    c.gorm(RIVER);
    const t7 = T(7), stopped = TW(7, 6), t8 = T(8), river = TW(8, 5), t9 = T(9), tomato = TW(9, 7), t10 = T(10);
    c.g(t9 - 0.1, { red: 0.85 }); c.g(t9 + 0.9, { red: 1 });
    c.g(t10 - 0.1, {}); c.g(t10 + 0.25, { mouth: 0.35, headX: -0.05, twitch: 1, eyes: 0.3, brow: 0.9 }); c.g(t10 + 0.5, { mouth: 0.6, headX: -0.2 }); c.g(t10 + 0.75, { mouth: 0.75, headX: -0.35, eyes: 0.1 });
    c.mill([[0, 1.8], [0.5, 1.0], [1.1, 0.4], [c.loc(stopped), 0]]); c.roof();
    [[124, 18], [119, 27], [128, 32], [116, 15]].forEach(([x, z], i) => { c.cast('w' + i, villager(i + 2), [x, z], [150, 0]); c.at(stopped, 'w' + i, 'express', 'sad'); c.at(stopped + i * 0.1, 'w' + i, 'play', 'reactSad'); });
    c.cast('tom', hero, [122, 36], [96, 46]); c.at(t7, 'tom', 'express', 'confused'); c.at(stopped, 'tom', 'overlay', 'headScratch');
    c.crowd('crowd', 26, [198, 18, 236, 74], [320, 0]);
    c.snow([-120, 26, 0], [120, 60, 120], 900, 1.5, 4); c.snow([124, 20, 32], [60, 40, 60], 420, 1.2, 5); c.snow([240, 50, 80], [160, 110, 160], 1200, 1.6, 6); c.snow([290, 150, 60], [90, 70, 90], 500, 1.2, 7);
    c.shot(t7, [-74, 46, 80], [-92, 38, 68], [-180, 22, -30], [-176, 20, -30], { fov: 62 });
    c.shot(TW(7, 4), [94, 9, 52], [100, 11, 46], [152, 34, 2], [152, 32, 2], { fov: 68 });
    c.shot(t8, [150, 44, 132], [176, 34, 112], [316, 88, -4], [316, 92, -4], { fov: 64 });
    c.shot(river, [214, 26, 176], [228, 24, 156], [312, 84, 4], [312, 102, 4], { fov: 66 });
    c.shot(t9, [262, 156, 112], [271, 154, 94], [309, 146, 12], [309, 147, 12], { fov: 48 });
    c.shot(tomato - 0.3, [281, 151, 77], [284, 150, 70], [308, 148, 14], [308, 148, 14], { fov: 42, handheld: 0.1 });
    c.shot(t10, [216, 92, 156], [206, 84, 172], [314, 120, 6], [314, 130, 4], { fov: 56, handheld: 0.3 });
  }),
  // ═══ 10b · inside: the lungs fill like bellows ═══
  makeSeg(seg('06_bellows'), 'gormInside', (c) => {
    c.guts([[0, 0.3], [0.8, 1.05]]);
    const a = c.start;
    const crew = [[-5, -54], [5, -54], [-8, -61], [8, -61], [-3.5, -64], [3.5, -64]];
    crew.forEach(([x, z], i) => { c.cast('v' + i, villager(i), [x, z], [x * 3, -85]); c.at(a, 'v' + i, 'express', 'fear'); c.at(a + i * 0.05, 'v' + i, 'play', 'panicArms'); });
    c.haul(crew);
    c.shot(a, [0, 9, -22], [0, 13, -32], [0, 20, -85], [0, 24, -85], { fov: 70, handheld: 1.0 });
  }),
  // ═══ 10c–14 · AH-CHOO: the roof, the mayor, the haystack, no flour ═══
  makeSeg(seg('07_blast'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1, mouth: 0.8, headX: -0.4, eyes: 0.08, brow: 0.9 });
    const boom = TW(10, 3), t11 = T(11), t12 = T(12), t13 = T(13), fine = TW(13, 5), t14 = T(14), flour = TW(14, 4);
    c.g(boom - 0.05, {}); c.g(boom + 0.12, { mouth: 1, headX: 0.65, eyes: 0, twitch: 0 }); c.g(boom + 1.2, { mouth: 0.1, headX: 0.3, eyes: 0.4 });
    c.g(t13 + 0.5, { eyes: 0.9, brow: 0.9, smile: -0.3 });
    c.mill([[0, 4], [0.5, 1.2], [1.1, 0]]); c.roof(c.loc(t11 + 0.25));
    c.prop('boom', { type: 'sneezeBoom', at: [303, 132, 28], rx: 0.36, ry: FACE_RY, opts: { at: c.loc(boom), size: 105 } });
    c.gust('gust', boom, [300, 130, 32], FACE_RY, { spread: 28, n: 420 }, { rx: 0.36, scale: 5.4 });
    c.gust('gustB', t11 - 0.1, [-96, 16, -78], -2.2, { spread: 16, n: 120 }, { scale: 0.9 });
    c.crowd('crowd', 30, [200, 20, 240, 80], [320, 0], { mode: 'idle' });
    [[218, 34], [224, 44], [212, 48]].forEach(([x, z], i) => { c.cast('r' + i, villager(i + 1), [x, z], [310, 0]); c.at(boom, 'r' + i, 'express', 'shock'); c.at(boom + i * 0.05, 'r' + i, 'play', 'reactShock'); });
    [[-104, -80], [-121, -82]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 3), [x, z], [-140, -60]); c.at(t11 + 0.2, 'v' + i, 'express', 'shock'); c.at(t11 + 0.2 + i * 0.08, 'v' + i, 'play', 'reactShock'); });
    // the mayor takes off and lands in the hay
    c.prop('fly', { type: 'crate', at: [-80, 0, -56], opts: {}, hidden: true });
    c.cast('mayor', mayor, [-80, -56], [-66, -36]); c.at(t12 - 0.1, 'mayor', 'express', 'surprise'); c.at(t12 + 0.18, 'mayor', 'ride', 'fly', [0, 0, 0]); c.at(t12 + 0.18, 'mayor', 'express', 'shock'); c.at(t12 + 0.18, 'mayor', 'play', 'panicArms');
    c.at(t12 + 0.18, null, 'propPath', 'fly', [[0, -80, 0, -56], [0.4, -82, 20, -57], [0.85, -89, 25, -58], [t13 - t12 + 0.25, -96, 4.6, -60]]);
    c.at(fine - 0.35, 'mayor', 'express', 'happy'); c.at(fine - 0.3, 'mayor', 'overlay', 'wave');
    // the miller with nothing to grind
    c.cast('miller', villager(5), [134, 16], [112, 34]); c.cast('tom', hero, [130, 23], [110, 36]);
    c.at(t14, 'miller', 'express', 'sad'); c.at(flour, 'miller', 'overlay', 'shrug'); c.at(t14, 'tom', 'express', 'sad'); c.at(flour + 0.1, 'tom', 'play', 'reactSad');
    c.prop('sacks', { type: 'emptySacks', at: [129, 0, 25], opts: { n: 9, spread: 7 } });
    c.snow([250, 60, 140], [200, 140, 200], 1500, 1.7, 6); c.snow([-110, 20, -70], [70, 40, 70], 420, 1.1, 8); c.snow([126, 16, 30], [50, 34, 50], 300, 1, 9);
    c.shot(boom - 0.08, [150, 62, 200], [132, 70, 236], [286, 108, 24], [276, 104, 30], { fov: 60, handheld: 1.6 });
    c.shot(t11, [-168, 8, -106], [-171, 12, -103], [-86, 24, -88], [-84, 40, -92], { fov: 64, handheld: 0.7 });
    c.shot(t12, [-62, 7, -34], [-60, 9, -32], [-83, 8, -56], [-88, 20, -58], { fov: 62, handheld: 0.5 });
    c.shot(t13, [-76, 12, -40], [-80, 10, -45], [-96, 8, -61], [-96, 5, -60], { fov: 56 });
    c.shot(TW(13, 4) - 0.1, [-86, 9, -49], [-87.5, 8.6, -51], [-96, 7.4, -60], [-96, 7.4, -60], { fov: 48 });
    c.shot(t14, [108, 10, 46], [113, 11, 41], [150, 28, -2], [146, 24, 0], { fov: 66 });
    c.shot(flour - 0.1, [116, 8, 42], [119, 7, 38], [132, 5, 20], [132, 5, 20], { fov: 52 });
  }),
  // ═══ 15 · no flour, no bread ═══
  makeSeg(seg('08_nobread'), 'gormInside', (c) => {
    c.guts();
    const a = T(15), bread = TW(15, 4);
    [-7, -2, 4, 9].forEach((z, i) => { c.cast('k' + i, villager(i), [-24, z], [0, z]); c.at(a, 'k' + i, 'express', 'sad'); c.at(a + 0.2 + i * 0.12, 'k' + i, 'play', i % 2 ? 'headScratch' : 'reactSad'); });
    c.prop('sacks', { type: 'emptySacks', at: [-19, 0.4, 1], ry: P / 2, opts: { n: 8, spread: 8 } });
    c.shot(a, [2, 16, 22], [-3, 13, 16], [-30, 6, 0], [-30, 6, 0], { fov: 58 });
    c.shot(bread - 0.15, [-13, 6, 9], [-14.5, 6, 7], [-24, 4.6, 1], [-24, 4.6, 1], { fov: 52 });
  }),
  // ═══ 16–20 · the cures: scarf, hot water bottles, every barrel ═══
  makeSeg(seg('09_cures'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1 });
    const t16 = T(16), t17 = T(17), took = TW(17, 6), knit = TW(17, 10), t18 = T(18), puff = TW(18, 1) + 0.1, t19 = T(19), t20 = T(20);
    c.g(knit - 0.3, {}); c.g(knit, { scarf: 1, smile: 0.8, eyes: 0.8 }); c.g(puff - 0.45, {}); c.g(puff - 0.1, { headX: -0.35, mouth: 0.8, eyes: 0.05, twitch: 1 }); c.g(puff + 0.05, { headX: 0.6, mouth: 1, twitch: 0 }); c.g(puff + 0.05, { scarf: 1 }); c.g(puff + 0.09, { scarf: 0 });
    c.g(puff + 1.2, { headX: 0.2, mouth: 0.05, eyes: 0.4 }); c.g(t20 + 0.8, { eyes: 0, headZ: 0.12 });
    c.mill([[0, 0]]); c.roof(-9);
    c.cast('tom', hero, [213, 40], [198, 54]); c.at(t16, 'tom', 'express', 'determined'); c.at(t16 + 0.15, 'tom', 'overlay', 'pointUp');
    [[220, 33], [222, 45], [228, 38], [226, 52]].forEach(([x, z], i) => { c.cast('a' + i, villager(i + 1), [x, z], [198, 54]); c.at(t16, 'a' + i, 'express', 'determined'); c.at(t16 + 0.45 + i * 0.07, 'a' + i, 'play', 'cheer'); });
    // forty grandmas knitting on the bank
    let k = 0;
    for (const x of [222, 231, 240]) for (const z of [-12, -4, 4, 12, 20]) { if (x === 240 && z > 12) continue; c.cast('gr' + k, granny(k), [x, z + (x % 2) * 3], [190, z + 6]); c.at(t17, 'gr' + k, 'express', 'determined'); for (let t = t17 + (k % 5) * 0.13; t < puff; t += 0.8) c.at(t, 'gr' + k, 'overlay', 'clap'); c.at(puff + 0.1, 'gr' + k, 'play', 'reactShock'); c.at(puff + 0.1, 'gr' + k, 'express', 'shock'); c.at(t19 - 0.05, 'gr' + k, 'show', false); k++; }
    c.prop('yarn', { type: 'yarnBalls', at: [214, 0, 4], scale: 1.6, opts: { n: 18, spread: 9 } }); c.at(t19 - 0.05, null, 'propShow', 'yarn', false);
    c.prop('strip', { type: 'knitStrip', at: [236, 0, 6], ry: 0.05, opts: { len: 72, w: 17, from: c.loc(t17), to: c.loc(knit) } }); c.at(knit - 0.05, null, 'propShow', 'strip', false);
    c.gust('gust', puff, [302, 130, 30], -0.7, { spread: 18, n: 200 }, { rx: 0.25, scale: 3 });
    c.prop('scarfFly', { type: 'flyingScarf', at: [318, 112, -6], ry: -2.5, scale: 5.4, opts: { at: c.loc(puff + 0.07) } });
    // hot water bottles, then every barrel in town
    [[286, 0, 34, 1], [254, 0, 66, 2], [300, 0, 56, 3], [262, 0, 30, 4]].forEach(([x, y, z, sd], i) => { c.prop('bt' + i, { type: 'hotBottles', at: [x, 4, z], ry: i * 0.7, scale: 3, opts: { n: 34, spread: 7, seed: sd }, hidden: true }); c.at(t19 + i * 0.22, null, 'propShow', 'bt' + i, true); });
    for (let i = 0; i < 9; i++) { const x = 196 - (i % 3) * 16, z = 26 + Math.floor(i / 3) * 17; c.prop('br' + i, { type: 'barrels', at: [x, 0, z], scale: 2.4, opts: { n: 7, spread: 4, seed: i + 2 }, hidden: true }); c.at(t20 - 0.05, null, 'propShow', 'br' + i, true); c.at(t20, null, 'propPath', 'br' + i, [[0, x, 0, z], [1.9, x + 52, 0, z - 4]]); }
    [[190, 30], [186, 46], [180, 38], [194, 58], [172, 52], [184, 22]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 4), [x, z], [300, 20], { hidden: true }); c.at(t19 - 0.05, 'v' + i, 'show'); c.at(t19 + i * 0.09, 'v' + i, 'play', 'cheer'); c.at(t20 + 0.1 + i * 0.05, 'v' + i, 'overlay', 'pointUp'); });
    c.crowd('crowd', 34, [190, 40, 236, 90], [320, 0], { seed: 31 });
    c.snow([220, 24, 40], [90, 56, 90], 520, 1.2, 8); c.snow([260, 70, 110], [220, 150, 200], 1300, 1.7, 9);
    c.shot(t16, [200, 7.5, 52], [203.5, 7, 48.5], [214, 6.4, 40], [214, 6.8, 40], { fov: 52 });
    c.shot(t17, [194, 30, -30], [200, 25, -20], [236, 4, 4], [236, 5, 4], { fov: 62 });
    c.shot(took, [172, 66, 62], [182, 54, 46], [250, 8, 2], [254, 14, 0], { fov: 56 });
    c.shot(knit - 0.1, [236, 132, 118], [244, 128, 104], [318, 108, -6], [318, 112, -6], { fov: 54 });
    c.shot(t18, [150, 96, 224], [118, 118, 272], [296, 124, 4], [96, 180, 92], { fov: 62, handheld: 0.9 });
    c.shot(t19, [210, 34, 112], [220, 26, 96], [284, 14, 36], [296, 40, 20], { fov: 64 });
    c.shot(t20, [146, 30, 86], [158, 24, 76], [204, 8, 38], [236, 16, 30], { fov: 62 });
  }),
  // ═══ 21 · the little girl, by his heart ═══
  makeSeg(seg('10_girl'), 'gormInside', (c) => {
    c.guts();
    const a = T(21), ill = TW(21, 5), soup = TW(21, 11);
    c.cast('girl', girl, [3, 117], [6, 134]); c.at(a, 'girl', 'express', 'happy'); c.at(a + 0.25, 'girl', 'overlay', 'pointUp'); c.at(ill, 'girl', 'talk', 2.2, 1.2); c.at(soup, 'girl', 'express', 'joy');
    [[-6, 115], [11, 113], [-9, 121]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + (i === 1 ? 0 : 5)), [x, z], [3, 117]); c.at(a, 'v' + i, 'express', 'sad'); c.at(soup - 0.1 + i * 0.08, 'v' + i, 'express', 'surprise'); });
    c.shot(a, [15, 9, 146], [10, 8, 138], [1, 13, 100], [2, 11, 104], { fov: 60 });
    c.shot(ill - 0.1, [8, 6.4, 129], [6, 6.2, 127], [2.4, 5.6, 116], [2.6, 5.6, 116], { fov: 48 });
    c.shot(soup - 0.35, [-8, 12, 140], [-5, 11, 135], [2, 12, 102], [2, 12, 102], { fov: 62 });
  }),
  // ═══ 22–25a · the town fountain becomes a pot; carrots, onions, one brave cheese; a sip ═══
  makeSeg(seg('11_soup'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1, eyes: 0.3 });
    const t22 = T(22), pot = TW(22, 8), t23 = T(23), onions = TW(23, 4), t24 = T(24), cheese = TW(24, 4), t25 = T(25), one = TW(25, 2);
    c.g(t25 - 0.2, { eyes: 0.7, brow: -0.1, smile: 0.6 }); c.g(one - 0.2, { mouth: 0.1 }); c.g(one + 0.25, { mouth: 0.85, smile: 1.4 });
    c.mill([[0, 0]]); c.roof(-9);
    const d0 = c.loc(t23), d1 = c.loc(onions);
    c.prop('broth', { type: 'ogreBroth', at: [-150, 0, 40], scale: 1.7, opts: { r: 8.5, drops: [d0 - 0.2, d0, d0 + 0.2, d0 + 0.4, d0 + 0.62, d0 + 0.86, d0 + 1.1, d1 - 0.1, d1 + 0.1, d1 + 0.3, d1 + 0.5, d1 + 0.7], cheeseAt: c.loc(cheese) - 0.75 } });
    const ring = [[-171, 52], [-168, 25], [-150, 17], [-130, 27], [-128, 49], [-139, 61], [-158, 63], [-175, 38]];
    ring.forEach(([x, z], i) => { c.cast('v' + i, villager(i), [x, z], [-150, 40]); c.at(t22 + i * 0.07, 'v' + i, 'express', 'happy'); c.at(t23 + i * 0.09, 'v' + i, 'play', 'point'); c.at(onions + i * 0.07, 'v' + i, 'play', 'cheer'); c.at(cheese, 'v' + i, 'express', 'surprise'); c.at(cheese + 0.3 + i * 0.05, 'v' + i, 'overlay', 'clap'); });
    c.crowd('crowd', 46, [-182, 12, -120, 72], [-150, 40], { clear: [[-150, 40, 26]] });
    // the ladle on its way to his mouth
    c.prop('ladle', { type: 'ladle', at: [262, 96, 62], ry: 2.2, scale: 4.4, opts: {} });
    c.at(t25, null, 'propPath', 'ladle', [[0, 262, 96, 62], [one - t25 + 0.05, 300, 122, 28], [one - t25 + 0.9, 304, 124, 24]]);
    c.snow([-150, 30, 46], [110, 60, 110], 700, 1.3, 10); c.snow([270, 120, 80], [130, 90, 130], 700, 1.3, 11);
    c.shot(t22, [-224, 50, 96], [-206, 40, 80], [-134, 10, 32], [-138, 10, 34], { fov: 60 });
    c.shot(pot - 0.2, [-190, 30, 72], [-184, 27, 66], [-150, 10, 40], [-150, 11, 40], { fov: 54 });
    c.shot(t23, [-177, 33, 66], [-173, 31, 61], [-150, 13, 40], [-150, 13, 40], { fov: 52 });
    c.shot(onions - 0.05, [-119, 30, 18], [-123, 29, 22], [-150, 13, 40], [-150, 13, 40], { fov: 54 });
    c.shot(t24, [-150, 34, 82], [-150, 29, 72], [-148, 20, 42], [-148, 17, 42], { fov: 52 });
    c.shot(cheese - 0.15, [-147, 34, 90], [-148, 31, 82], [-150, 18, 46], [-150, 18.5, 46], { fov: 40, handheld: 0.1 });
    c.shot(t25, [232, 142, 122], [250, 138, 98], [304, 122, 26], [308, 128, 18], { fov: 56 });
  }),
  // ═══ 25b–26a · inside: the soup arrives; the nose room panics ═══
  makeSeg(seg('12_inside'), 'gormInside', (c) => {
    c.guts();
    const a = c.start, t26 = T(26), tw = TW(26, 2);
    c.prop('fall', { type: 'soupFall', at: [0, 3, -149], opts: { from: -1.2, height: 37 } });
    [[-9, -112], [9, -112], [-6, -106], [6, -108], [-13, -118], [13, -116]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 2), [x, z], [0, -96]); c.at(a, 'v' + i, 'express', 'joy'); c.at(a + i * 0.06, 'v' + i, 'play', 'cheer'); });
    c.prop('alarm', { type: 'noseAlarm', at: [600, 0, 0], opts: { at: c.loc(tw) - 0.45 } });
    [[592, -5], [597, -6], [603, -6], [608, -5]].forEach(([x, z], i) => { c.cast('n' + i, villager(i + 1), [x, z], [x + (i - 1.5) * 1.4, -20]); c.at(tw - 0.4, 'n' + i, 'faceTo', { x: 600, z: 20 }); c.at(tw - 0.4, 'n' + i, 'express', 'shock'); c.at(tw - 0.35 + i * 0.05, 'n' + i, 'play', 'panicArms'); });
    c.shot(a, [2, 17, -84], [0, 16, -97], [0, 17, -145], [0, 16, -145], { fov: 66, handheld: 0.3 });
    c.shot(t26, [588, 14, 17], [594, 12, 12], [601, 10, -12], [601, 10, -12], { fov: 62, handheld: 0.2 });
    c.shot(tw - 0.2, [606, 7, 7], [604, 7.4, 5], [599, 9, -12], [599, 10, -12], { fov: 66, handheld: 1.2 });
  }),
  // ═══ 26b · outside: that nose ═══
  makeSeg(seg('13_twitch'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1, eyes: 0.5, brow: 0.2 });
    const a = c.start;
    c.g(a + 0.05, { twitch: 1 }); c.g(a + 0.35, { eyes: 1.25 }); c.g(a + 0.8, { mouth: 0.35, headX: -0.1, brow: 0.9 }); c.g(c.end - 0.05, { mouth: 0.75, headX: -0.4, eyes: 0.1 });
    c.mill([[0, 0]]); c.roof(-9);
    c.snow([285, 150, 60], [90, 70, 90], 500, 1.5, 12);
    c.shot(a, [276, 154, 82], [284, 150, 70], [308, 148, 14], [308, 148, 14], { fov: 44, handheld: 0.1 });
    c.shot(a + 0.85, [262, 122, 116], [250, 114, 134], [310, 138, 10], [312, 142, 8], { fov: 50, handheld: 0.6 });
  }),
  // ═══ · inside: the bellows again, at bursting point ═══
  makeSeg(seg('14_lungs'), 'gormInside', (c) => {
    c.guts([[0, 0.45], [0.55, 1.2]]);
    const a = c.start;
    const crew = [[-5, -52], [5, -52], [-8, -60], [8, -60]];
    crew.forEach(([x, z], i) => { c.cast('v' + i, villager(i + 4), [x, z], [x, -20]); c.at(a, 'v' + i, 'express', 'shock'); c.at(a, 'v' + i, 'play', 'panicArms'); });
    c.haul(crew);
    c.shot(a, [0, 12, -28], [0, 10, -20], [0, 22, -85], [0, 22, -85], { fov: 72, handheld: 1.8 });
  }),
  // ═══ 27–28 · AH-CHOO; the windmill spins for a week ═══
  makeSeg(seg('15_achoo'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1, mouth: 0.85, headX: -0.45, eyes: 0.05, brow: 0.9 });
    const boom = TW(27, 0) + 0.08, t28 = T(28), spun = TW(28, 2), week = TW(28, 7);
    c.g(boom + 0.08, { sail: 1 }); c.g(boom + 0.1, { mouth: 1, headX: 0.7, eyes: 0 }); c.g(boom + 0.12, { sail: 0 }); c.g(boom + 1.3, { mouth: 0.06, headX: 0.2, eyes: 1, smile: 1.7, brow: -0.2, red: 0.45, sick: 0 });
    c.prop('boom', { type: 'sneezeBoom', at: [303, 132, 28], rx: 0.4, ry: FACE_RY, opts: { at: c.loc(boom), size: 130 } });
    c.gust('gust', boom, [300, 130, 34], FACE_RY, { spread: 30, n: 340 }, { rx: 0.4, scale: 4.4 });
    c.gust('gust2', t28 - 0.1, [176, 36, 8], -P / 2, { spread: 16, n: 150 }, { scale: 0.9 });
    c.mill([[0, 0], [c.loc(boom) + 0.3, 9], [c.loc(t28), 15], [c.loc(week) + 0.6, 11]]); c.roof(-9);
    [[126, 16], [122, 25], [130, 31], [119, 19], [134, 26]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 1), [x, z], [152, 2]); c.at(t28, 'v' + i, 'express', 'shock'); c.at(spun, 'v' + i, 'express', 'joy'); c.at(spun + i * 0.08, 'v' + i, 'play', 'cheer'); c.at(week + i * 0.07, 'v' + i, 'play', 'cheer'); });
    c.crowd('crowd', 34, [184, 26, 230, 70], [310, 0], { mode: 'cheer', seed: 51 });
    c.snow([240, 60, 160], [240, 160, 240], 1700, 1.8, 13); c.snow([130, 20, 30], [60, 40, 60], 380, 1.1, 14);
    c.S.actions.push([c.loc(week), null, 'fx', 'confetti', { center: [140, 14, 18], count: 300, duration: 4, spread: 22, height: 26 }]);
    c.shot(boom - 0.12, [180, 40, 190], [140, 66, 290], [290, 112, 20], [272, 96, 34], { fov: 62, handheld: 2.2 });
    c.shot(t28, [103, 10, 44], [108, 13, 38], [152, 32, 2], [152, 34, 2], { fov: 66, handheld: 0.8 });
    c.shot(week - 0.45, [34, 58, 164], [8, 78, 200], [204, 58, 8], [206, 68, 10], { fov: 60 });
  }),
  // ═══ 29 · never so much bread ═══
  makeSeg(seg('16_bread'), 'gormInside', (c) => {
    c.guts();
    const a = T(29), much = TW(29, 5);
    [[-19, -8, 1.3], [-18, 7, 1.1], [-27, 0, 1.0], [-9, -15, 0.9], [-10, 15, 0.9]].forEach(([x, z, s], i) => { c.prop('br' + i, { type: 'breadPile', at: [x, 0.4, z], scale: s, opts: { n: 80, seed: i + 3 } }); });
    [[-12, -2], [-11, 4], [-22, -15], [-22, 15], [-6, -8], [-6, 10]].forEach(([x, z], i) => { c.cast('v' + i, villager(i), [x, z], [8, z]); c.at(a, 'v' + i, 'express', 'joy'); c.at(a + i * 0.09, 'v' + i, 'play', 'cheer'); c.at(much + i * 0.07, 'v' + i, 'play', 'cheer'); });
    c.S.actions.push([c.loc(a), null, 'fx', 'confetti', { center: [-14, 10, 0], count: 220, duration: 4, spread: 12, height: 14 }]);
    c.shot(a, [22, 26, 34], [12, 19, 26], [-20, 6, 0], [-20, 6, 0], { fov: 62 });
    c.shot(much - 0.2, [4, 11, 17], [1, 10, 13], [-18, 6, 0], [-18, 6, 0], { fov: 58 });
  }),
  // ═══ 30 · a snowy evening: they hope he catches a cold ═══
  makeSeg(seg('17_dusk'), 'gormDusk', (c) => {
    c.gorm({ ...SLEEP, smile: 1.7, red: 0.15 });
    const a = T(30), winter = TW(30, 3), catches = TW(30, 7), cold = TW(30, 9);
    c.g(catches - 0.15, {}); c.g(catches + 0.1, { twitch: 1, red: 0.9 }); c.g(cold, { mouth: 0.4, headX: 0.12, brow: 0.6 }); c.g(cold + 0.5, { mouth: 0.75, headX: 0.04 }); c.g(cold + 0.85, { mouth: 0.05, headX: 0.3, twitch: 0, brow: -0.1 });
    c.mill([[0, 0.9]]); c.roof();
    [[-5, -2], [-2.5, -5.5], [4, -5], [5.5, -0.5]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 1), [x, z], [14, 30], { lift: onBelly(x, z) }); c.at(a, 'v' + i, 'express', 'happy'); c.at(winter + i * 0.1, 'v' + i, 'overlay', 'wave'); });
    { const x = 0, z = 1; c.cast('tom', hero, [x, z], [8, 22], { lift: onBelly(x, z) }); c.at(a, 'tom', 'express', 'happy'); c.at(a + 0.1, 'tom', 'talk', 3.0); c.at(winter, 'tom', 'overlay', 'pointUp'); }
    c.prop('fire', { type: 'campfire', at: [3.6, onBelly(3.6, 1.5) - 0.2, 1.5], opts: { s: 1.1 } });
    c.snow([12, 108, 34], [60, 40, 60], 420, 1.1, 15); c.snow([0, 140, -40], [200, 140, 200], 1400, 1.5, 16); c.snow([-160, 140, 160], [220, 180, 220], 1200, 2, 17);
    c.shot(a, [9, 93, 23], [6.5, 91, 18], [0.6, 86, 0], [0.4, 86.4, 0.5], { fov: 54 });
    c.shot(winter, [-46, 122, 68], [-58, 140, 82], [2, 80, -20], [2, 76, -36], { fov: 60 });
    c.shot(catches - 0.45, [10, 166, 22], [6, 153, 4], [0, 77, -68], [0, 78, -70], { fov: 48 });
    c.shot(cold + 0.1, [-130, 130, 120], [-320, 275, 290], [0, 56, -40], [0, 20, -4], { fov: 56 });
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
      duration: +(S.end - S.start).toFixed(3), start: S.start, cast: S.cast, props: S.props, ropes: S.ropes || [], actions: S.actions, shots: S.shots, captions, fx: S.fx,
    };
  });
}
