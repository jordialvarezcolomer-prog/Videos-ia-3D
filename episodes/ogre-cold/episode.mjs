/**
 * EPISODE · "The Ogre's Cold" v3 — original story, the user's narration (30 lines, 76 s), one-word pop captions.
 * Gorm (≈ 215 studs) lies on his back; the town lives ON him (gormLand) and INSIDE him (gormInside), looking after him.
 * In the cold snap he sits up in the river (gormRiver). Ends on a snowy evening (gormDusk). All positions are world studs.
 */
import { readFileSync } from 'node:fs';
import { variant } from '../../src/library/characters.js';
import { petrykSpec } from '../../src/library/petryk_cast.js';
import { bodyTop, headPoint } from '../../src/scene/giant_shape.js';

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

// ── Gorm's poses (props_giant params) ──
const SLEEP = { sit: 0, eyes: 0, snore: 1, smile: 0.45, mouth: 0, red: 0, sad: 0, scrunch: 0, wide: 0, headX: 0, headY: 0, headZ: 0, scarf: 0, sail: 0, frost: 0, point: 0, twitch: 0, lsz: 0.16, lsx: -0.05, lsy: 0, lel: -0.92, rsz: 0.16, rsx: -0.05, rsy: 0, rel: -0.92 };
const REACH = { rsx: -1.645, rsz: 2.166, rsy: 0.153, rel: 1.82, point: 1 };          // his right hand over his chest, one finger to the windmill
const RIVER = { ...SLEEP, sit: 1, lel: -0.35, rel: -0.35, lsz: 0.3, rsz: 0.3, lsx: 0.25, rsx: 0.25, eyes: 0.85, snore: 0.4, smile: -0.1, sad: 0.8, red: 0.85, sail: 1, frost: 0, headX: 0.12 };
const MILL_CHEST = { at: [6, bodyTop(6, -62) - 0.6, -62], ry: -P / 2 };              // on his chest, sails facing his right hand
const MILL_LAP = { at: [-27, bodyTop(-27, 36, 'sit') - 1, 36], ry: 0, scale: 0.85 };  // carried on his thigh when he sits up
const BAKERY_LIE = [-58, 10, -158], BAKERY_SIT = [-72, 10, 128], SQUARE_SIT = [72, 135];
const NOSE = headPoint(0, 7.57, 1.82), EYES = headPoint(0, 8.02, 1.4), MOUTH = headPoint(0, 7.13, 1.65);
const NOSE_S = headPoint(0, 7.57, 1.82, 'sit'), EYES_S = headPoint(0, 8.02, 1.4, 'sit'), MOUTH_S = headPoint(0, 7.13, 1.65, 'sit');
const add = (a, x, y, z) => [+(a[0] + x).toFixed(2), +(a[1] + y).toFixed(2), +(a[2] + z).toFixed(2)];

// ── people ──
const round = (s) => ({ ...s, headRound: 0.45 });
const hero = round(variant('noah', { id: 'tom', hair: 'messy', accessories: [], colors: { skin: 0xf2c59b, hair: 0x8a4a22, shirt: 0x2f6fc0, sleeve: 0x2f6fc0, inner: undefined, belt: undefined, buckle: undefined, pants: 0x5a4636, shoes: 0x2a1c10 } }));
const mayor = round(variant('elder', { id: 'mayor', colors: { shirt: 0x7a2f4a, sleeve: 0x7a2f4a, pants: 0x2a2a3a }, accessories: [{ type: 'sash', color: 0xf5c542 }, 'glasses'] }));
const girl = round(variant('pip', { id: 'girl', hair: 'bun', accessories: [], colors: { shirt: 0xf0708a, sleeve: 0xf0708a, pants: 0x7a4fd6 } }));
const villager = (i) => petrykSpec(['mom', 'dad', 'kid', 'grandma', 'kid', 'dad'][i % 6], i + 3, true);
const granny = (i) => petrykSpec('grandma', i, true);
/** feet height on his skin */
const onSkin = (x, z, pose = 'lie') => +(bodyTop(x, z, pose) - 0.2).toFixed(2);

const SEGS = [
  ['01_hook', 0, T(2)], ['01b_neighbour', T(2), T(3)], ['02_gorm', T(3), T(6)], ['02b_care', T(6), TW(6, 2) - 0.05], ['03_bake', TW(6, 2) - 0.05, TW(6, 7) - 0.1], ['04_pie', TW(6, 7) - 0.1, T(7)],
  ['05_cold', T(7), T(8)], ['06_river', T(8), TW(10, 2) - 0.02], ['06_bellows', TW(10, 2) - 0.02, TW(10, 3) - 0.08], ['07_blast', TW(10, 3) - 0.08, T(15)],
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
    gorm: (base) => { gkeys.push([-90, base]); S.props.gorm = { type: 'realGiant', at: [0, 0, 0], opts: { keys: gkeys } }; },
    /** villagers standing on his skin */
    skin: (k, spec, [x, z], toward, o = {}, pose = 'lie') => c.cast(k, spec, [x, z], toward, { lift: onSkin(x, z, pose), ...o }),
    g: (t, o) => gkeys.push([loc(t), o]),
    mill: (speed, where = MILL_CHEST) => { S.props.mill = { type: 'ogreMill', ...where, opts: { speed } }; },
    roof: (at = 1e9, where = BAKERY_LIE) => { S.props.roof = { type: 'bakeryRoof', at: where, opts: { w: 14, d: 12, at } }; },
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
  // ═══ 1 · HOOK: the whole town around a sleeping colossus, nothing on him… then one sneeze ═══
  makeSeg(seg('01_hook'), 'gormHook', (c) => {
    c.gorm(SLEEP);
    const sneeze = 1.66;
    c.g(1.0, { scrunch: 0, mouth: 0 }); c.g(1.45, { mouth: 0.8, scrunch: 1, headX: -0.14 }); c.g(sneeze + 0.12, { mouth: 1, scrunch: 1, headX: 0.3 });
    c.g(2.75, { mouth: 0, scrunch: 0, headX: 0 });
    c.roof(c.loc(2.25));
    c.prop('boom', { type: 'sneezeBoom', at: add(MOUTH, 0, 6, 0), rx: -P / 2 + 0.3, opts: { at: c.loc(sneeze), size: 58 } });
    c.gust('gust', sneeze, add(MOUTH, 0, 5, 0), 0, { spread: 22, n: 220, leaf: 0.45 }, { rx: -P / 2 + 0.3, scale: 2.8 });
    [[-72, -150], [-66, -170], [-46, -142], [-74, -161]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 3), [x, z], [-110, -190]); c.at(2.3, 'v' + i, 'express', 'shock'); c.at(2.3 + i * 0.06, 'v' + i, 'play', i === 1 ? 'panicArms' : 'reactShock'); });
    c.shot(0, [0, 520, 205], [0, 430, 150], [0, 0, -12], [0, 0, -30], { fov: 46, handheld: 0.3 });
    c.shot(1.1, add(NOSE, 0, 128, 70), add(NOSE, 0, 112, 56), add(NOSE, 0, -10, -8), add(NOSE, 0, -8, -10), { fov: 42, handheld: 0.4 });
    c.shot(2.08, [-118, 34, -196], [-112, 40, -190], [-52, 24, -156], [-50, 34, -154], { fov: 62, handheld: 0.6 });
    c.shot(2.75, [-190, 130, -40], [-205, 145, -20], [-10, 30, -120], [-10, 30, -110], { fov: 50 });
  }),
  // ═══ 2 · "our neighbour is an ogre": and on his skin, a whole day is going on ═══
  makeSeg(seg('01b_neighbour'), 'gormLand', (c) => {
    c.gorm(SLEEP);
    const t2 = T(2), ogre = TW(2, 4);
    c.g(ogre, { smile: 0.45 }); c.g(ogre + 0.5, { smile: 1.2 });
    c.mill([[0, 0.8]]); c.roof(-9);
    [[-12, -56], [-4, -48], [9, -54], [15, -72], [-17, -76], [3, -88]].forEach(([x, z], i) => { c.skin('v' + i, villager(i), [x, z], [-60, 40]); c.at(t2, 'v' + i, 'express', 'happy'); c.at(ogre + i * 0.08, 'v' + i, 'overlay', i % 2 ? 'wave' : 'pointUp'); });
    c.shot(t2, [-150, 210, 110], [-105, 150, 30], [0, 30, -50], [0, 45, -80], { fov: 52 });
    c.shot(ogre - 0.15, [-38, 88, -18], [-30, 80, -30], [2, 56, -66], [2, 57, -72], { fov: 58 });
  }),
  // ═══ 3–5 · GORM: his name, his size, the windmill ═══
  makeSeg(seg('02_gorm'), 'gormLand', (c) => {
    c.gorm(SLEEP);
    const t3 = T(3), t4 = T(4), soft = TW(4, 6), t5 = T(5), turns = TW(5, 3), finger = TW(5, 8);
    c.g(t3 + 0.05, { eyes: 0 }); c.g(t3 + 0.85, { eyes: 1, smile: 1.2 }); c.g(t4 + 1.0, { eyes: 1 }); c.g(t4 + 1.6, { eyes: 0, smile: 0.7 });
    c.g(t5 - 1.1, { rsz: 0.16, rsx: -0.05, rsy: 0, rel: -0.92, point: 0 }); c.g(t5 - 0.05, { ...REACH });
    c.g(turns - 0.25, { rel: 1.82 }); c.g(turns, { rel: 1.9 }); c.g(turns + 0.35, { rel: 1.76 }); c.g(finger - 0.2, { rel: 1.8 }); c.g(finger + 0.05, { rel: 1.92 }); c.g(finger + 0.45, { rel: 1.78 });
    // a sail waits against his fingertip and is flicked away on the word
    const rest = 0.77, Q = P / 2, tn = c.loc(turns), fg = c.loc(finger), r1 = tn - 0.9, r2 = fg - 0.35;
    c.mill([[0, (rest + Q) / r1], [r1, 0], [tn, 3.2], [tn + 0.6, (2 * Q - 3.2 * 0.6) / (r2 - tn - 0.6)], [r2, 0], [fg + 0.05, 3.6], [fg + 0.65, 2.2]]);
    c.roof(-9);
    // villagers on his cheeks and brow waving at him
    [[-12, -133], [13, -131]].forEach(([x, z], i) => { c.skin('f' + i, villager(i + 1), [x, z], [0, -90]); c.at(t3, 'f' + i, 'express', 'joy'); c.at(t3 + 0.3 + i * 0.15, 'f' + i, 'overlay', 'wave'); });
    // children bouncing on his belly: softer than bread
    [[-9, -38], [-3, -44], [5, -40], [11, -46]].forEach(([x, z], i) => { c.skin('j' + i, villager(i * 2 + 2), [x, z], [24, -6]); c.at(t4, 'j' + i, 'express', 'joy'); for (let t = t4 + 0.5 + i * 0.19; t < t5; t += 0.74) c.at(t, 'j' + i, 'play', 'jump'); });
    // the millers on his chest
    [[9, -52], [15, -58], [13, -75], [-4, -50]].forEach(([x, z], i) => { c.skin('w' + i, villager(i + 8), [x, z], [6, -62]); c.at(turns, 'w' + i, 'express', 'joy'); c.at(turns + 0.2 + i * 0.1, 'w' + i, 'overlay', 'pointUp'); c.at(finger + 0.2, 'w' + i, 'play', 'cheer'); });
    c.shot(t3, add(NOSE, 0, 108, 64), add(NOSE, 0, 96, 52), add(EYES, 0, -6, 6), add(EYES, 0, -6, 4), { fov: 40 });
    c.shot(t4, [-158, 30, -138], [-150, 46, -132], [-34, 40, -128], [-30, 46, -128], { fov: 58 });
    c.shot(soft, [30, 82, -8], [22, 74, -18], [0, 56, -42], [0, 57, -42], { fov: 52 });
    c.shot(t5, [-112, 150, 20], [-94, 126, 4], [-10, 66, -74], [-4, 68, -72], { fov: 54 });
    c.shot(turns, [-58, 100, -30], [-48, 94, -38], [0, 76, -66], [0, 77, -66], { fov: 46, handheld: 0.15 });
    c.shot(finger - 0.35, [-30, 66, -40], [-26, 68, -46], [-1, 79, -68], [-2, 80, -69], { fov: 56 });
  }),
  // ═══ 6 · "In return": they keep his eyebrows tidy… ═══
  makeSeg(seg('02b_care'), 'gormLand', (c) => {
    c.gorm(SLEEP);
    const a = c.start;
    c.mill([[0, 1.4]]); c.roof(-9);
    const brow = headPoint(0.36, 8.36, 1.56), brow2 = headPoint(-0.36, 8.36, 1.56);
    [[brow, 0], [brow2, 1]].forEach(([p, i]) => {
      c.cast('b' + i, villager(i + 2), [p[0] + (i ? -5 : 5), p[2] + 5], [p[0], p[2] - 4], { lift: +(p[1] - 0.5).toFixed(2) }); c.at(a, 'b' + i, 'express', 'happy'); c.at(a, 'b' + i, 'overlay', 'clap');
      c.prop('sh' + i, { type: 'shears', at: [p[0] + (i ? -3 : 3), p[1] + 3.4, p[2] + 2], ry: Math.PI + (i ? -0.5 : 0.5), opts: { s: 1.15, speed: 2.4, phase: i * 1.3 } });
    });
    c.shot(a, add(brow, 24, 30, 30), add(brow, 18, 23, 22), add(brow, -5, 1, 0), add(brow, -5, 1, 0), { fov: 46 });
  }),
  // ═══ 6 · "we bake him a pie": the bakery in his tummy ═══
  makeSeg(seg('03_bake'), 'gormInside', (c) => {
    c.guts();
    const t6 = c.start, bake = TW(6, 3);
    c.prop('pie', { type: 'giantPie', at: [-16, 0.4, 0], scale: 1.35, opts: { r: 5 } });
    [-9.5, -4.5, 1, 6, 10].forEach((z, i) => { c.cast('k' + i, villager(i), [-30, z], [0, z], {}); c.at(t6, 'k' + i, 'express', 'happy'); for (let t = t6 + i * 0.11; t < c.end; t += 0.72) c.at(t, 'k' + i, 'overlay', 'clap'); });
    [[-8, -5], [-8, 6]].forEach(([x, z], i) => { c.cast('p' + i, villager(i + 7), [x, z], [-16, 0]); c.at(bake, 'p' + i, 'express', 'joy'); c.at(bake + i * 0.15, 'p' + i, 'play', 'cheer'); });
    c.shot(t6, [20, 30, 50], [12, 22, 36], [-20, 8, -4], [-24, 6, -2], { fov: 62 });
    c.shot(bake, [3, 13, 18], [-1, 11, 13], [-22, 4, 0], [-23, 4, 0], { fov: 56 });
  }),
  // ═══ 6b · "the size of a barn" ═══
  makeSeg(seg('04_pie'), 'gormLand', (c) => {
    c.gorm({ ...SLEEP, eyes: 1, smile: 1.2 });
    const barn = TW(6, 11), a = c.start;
    c.g(a + 0.1, { mouth: 0 }); c.g(barn - 0.15, { mouth: 1, smile: 1.1 }); c.g(barn + 0.45, { mouth: 1 }); c.g(barn + 0.6, { mouth: 0.1, eyes: 0 }); c.g(barn + 0.85, { mouth: 0.4 }); c.g(barn + 1.05, { mouth: 0, smile: 1.4 });
    c.mill([[0, 0.8]]); c.roof(-9);
    c.prop('pie', { type: 'giantPie', at: [0, 90, -40], scale: 2.3, opts: { r: 5, balloons: true } });
    c.at(a, null, 'propPath', 'pie', [[0, 0, 84, -36], [0.6, 0, 96, -84], [barn - a - 0.05, MOUTH[0], MOUTH[1] + 30, MOUTH[2] + 3], [barn - a + 0.4, MOUTH[0], MOUTH[1] + 2, MOUTH[2]]]);
    c.at(barn + 0.45, null, 'propShow', 'pie', false);
    c.at(barn - 0.05, null, 'fx', 'confetti', { center: [0, 90, -100], count: 260, duration: 3, spread: 22, height: 18 });
    [[-12, -62], [-6, -52], [8, -58], [14, -70], [-15, -84], [6, -86]].forEach(([x, z], i) => { c.skin('v' + i, villager(i + 4), [x, z], [0, -126]); c.at(a, 'v' + i, 'express', 'joy'); c.at(a + i * 0.08, 'v' + i, 'play', 'cheer'); });
    c.shot(a, [-118, 118, -10], [-100, 108, -34], [0, 72, -80], [0, 74, -96], { fov: 54 });
    c.shot(barn - 0.3, add(MOUTH, 4, 118, 70), add(MOUTH, 2, 104, 56), add(MOUTH, 0, 0, -12), add(MOUTH, 0, -2, -14), { fov: 46, handheld: 0.3 });
  }),
  // ═══ 7 · winter: the windmill on his chest stops ═══
  makeSeg(seg('05_cold'), 'gormWinter', (c) => {
    c.gorm({ ...SLEEP, frost: 0.45, red: 0.4, sad: 0.6, smile: 0 });
    const t7 = T(7), stopped = TW(7, 6);
    c.mill([[0, 1.6], [c.loc(TW(7, 4)) - 0.2, 0.9], [c.loc(TW(7, 5)), 0.35], [c.loc(stopped), 0]]); c.roof(-9);
    [[10, -50], [16, -56], [14, -76], [-3, -48], [3, -46]].forEach(([x, z], i) => { c.skin('w' + i, villager(i + 2), [x, z], [6, -62]); c.at(stopped, 'w' + i, 'express', 'sad'); c.at(stopped + i * 0.1, 'w' + i, 'play', 'reactSad'); });
    c.skin('tom', hero, [-9, -48], [-40, -20]); c.at(t7, 'tom', 'express', 'confused'); c.at(stopped, 'tom', 'overlay', 'headScratch');
    c.snow([0, 80, -60], [130, 80, 150], 1100, 1.3, 4); c.snow([-80, 120, 40], [200, 160, 200], 1200, 1.6, 5);
    c.shot(t7, [-165, 190, 120], [-128, 158, 74], [0, 30, -55], [0, 42, -68], { fov: 52 });
    c.shot(TW(7, 4) - 0.1, [-42, 90, -26], [-36, 86, -32], [3, 72, -62], [4, 68, -62], { fov: 52 });
  }),
  // ═══ 8–10a · he sits in the river, wrapped in a sail; nose red; ah… ═══
  makeSeg(seg('06_river'), 'gormRiver', (c) => {
    c.gorm(RIVER);
    const t8 = T(8), river = TW(8, 5), t9 = T(9), tomato = TW(9, 7), t10 = T(10);
    c.g(t9 - 0.1, { red: 0.9 }); c.g(t9 + 0.9, { red: 1 });
    c.g(t10 - 0.1, { headX: 0.12, mouth: 0, eyes: 0.85 }); c.g(t10 + 0.3, { mouth: 0.45, headX: -0.05, scrunch: 0.6, eyes: 0.2 }); c.g(t10 + 0.75, { mouth: 0.8, headX: -0.3, scrunch: 1, eyes: 0 });
    c.mill([[0, 0]], MILL_LAP); c.roof(1e9, BAKERY_SIT);
    [[-24, 14], [-18, 26], [22, 18], [28, 34], [19, 44]].forEach(([x, z], i) => { c.skin('w' + i, villager(i), [x, z], [0, -26], {}, 'sit'); c.at(t8, 'w' + i, 'express', 'surprise'); c.at(t9 + i * 0.1, 'w' + i, 'overlay', 'pointUp'); });
    c.snow([0, 110, 60], [240, 200, 240], 1900, 1.6, 6); c.snow([0, 150, 20], [110, 90, 110], 600, 1.4, 7);
    c.shot(t8, [-190, 130, 260], [-150, 110, 225], [0, 62, 14], [0, 70, 6], { fov: 56 });
    c.shot(river, [128, 9, 92], [108, 9, 82], [-6, 80, 4], [-4, 96, -6], { fov: 70 });
    c.shot(t9, add(NOSE_S, 26, 6, 112), add(NOSE_S, 14, 4, 92), add(NOSE_S, 0, 2, -8), add(NOSE_S, 0, 0, -8), { fov: 40 });
    c.shot(tomato - 0.3, add(NOSE_S, 6, 1, 58), add(NOSE_S, 3, 0, 49), add(NOSE_S, 0, 0, -6), add(NOSE_S, 0, 0, -6), { fov: 36, handheld: 0.1 });
    c.shot(t10, add(NOSE_S, -86, -14, 118), add(NOSE_S, -92, -26, 132), add(NOSE_S, 0, -14, -20), add(NOSE_S, 0, -8, -20), { fov: 52, handheld: 0.3 });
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
  // ═══ 10c–14 · AH-CHOO: snot rains on his people, the roof goes, the mayor lands in his beard ═══
  makeSeg(seg('07_blast'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1, mouth: 0.8, headX: -0.3, eyes: 0, scrunch: 1 });
    const boom = TW(10, 3), t11 = T(11), t12 = T(12), t13 = T(13), fine = TW(13, 5), t14 = T(14), flour = TW(14, 4);
    c.g(boom - 0.02, { mouth: 0.8, headX: -0.3 }); c.g(boom + 0.14, { mouth: 1, headX: 0.45 }); c.g(boom + 1.3, { mouth: 0, headX: 0.12, scrunch: 0, eyes: 0.8 });
    c.mill([[0, 4], [0.5, 1.2], [1.1, 0]], MILL_LAP); c.roof(c.loc(t11 + 0.25), BAKERY_SIT);
    c.prop('boom', { type: 'sneezeBoom', at: add(MOUTH_S, 0, 0, 9), rx: 0.3, opts: { at: c.loc(boom), size: 95 } });
    c.gust('gust', boom, add(MOUTH_S, 0, 0, 8), 0, { spread: 26, n: 380, leaf: 0.22 }, { rx: 0.42, scale: 4.6 });
    c.prop('snot', { type: 'mucusRain', at: [0, 0, 26], opts: { at: c.loc(boom + 0.25), area: [74, 60], height: 70, n: 170, center: [0, 26] } });
    [[-24, 14], [-18, 26], [22, 18], [28, 34], [19, 44], [-26, 40]].forEach(([x, z], i) => { c.skin('r' + i, villager(i + 1), [x, z], [0, -26], {}, 'sit'); c.at(boom, 'r' + i, 'express', 'shock'); c.at(boom + 0.5 + i * 0.07, 'r' + i, 'play', i % 2 ? 'panicArms' : 'reactShock'); });
    [[-60, 132], [-86, 134]].forEach(([x, z], i) => { c.cast('v' + i, villager(i + 3), [x, z], [-110, 180]); c.at(t11 + 0.2, 'v' + i, 'express', 'shock'); c.at(t11 + 0.2 + i * 0.08, 'v' + i, 'play', 'reactShock'); });
    // the mayor takes off… and lands in the biggest haystack in the valley: the beard
    const beard = headPoint(0.14, 6.86, 1.82, 'sit');
    c.prop('fly', { type: 'crate', at: [-56, 0, 122], opts: {}, hidden: true });
    c.cast('mayor', mayor, [-56, 122], [-40, 180]); c.at(t12 - 0.1, 'mayor', 'express', 'surprise'); c.at(t12 + 0.18, 'mayor', 'ride', 'fly', [0, 0, 0]); c.at(t12 + 0.18, 'mayor', 'express', 'shock'); c.at(t12 + 0.18, 'mayor', 'play', 'panicArms');
    c.at(t12 + 0.18, null, 'propPath', 'fly', [[0, -56, 0, 122], [0.4, -44, 92, 86], [0.85, -20, 132, 34], [t13 - t12 + 0.25, beard[0], beard[1] - 3.4, beard[2] + 1.6]]);
    c.at(fine - 0.35, 'mayor', 'express', 'happy'); c.at(fine - 0.3, 'mayor', 'overlay', 'wave');
    // the miller with nothing to grind, up on the knee
    c.skin('miller', villager(5), [-20, 46], [0, 130], {}, 'sit'); c.skin('tom', hero, [-31, 47], [0, 130], {}, 'sit');
    c.at(t14, 'miller', 'express', 'sad'); c.at(flour, 'miller', 'overlay', 'shrug'); c.at(t14, 'tom', 'express', 'sad'); c.at(flour + 0.1, 'tom', 'play', 'reactSad');
    c.snow([0, 110, 80], [260, 220, 260], 1800, 1.8, 6); c.snow([-70, 30, 130], [70, 40, 70], 380, 1.1, 8);
    c.shot(boom - 0.08, [118, 80, 268], [106, 96, 300], [0, 92, 4], [0, 84, 14], { fov: 56, handheld: 1.6 });
    c.shot(boom + 0.62, [-66, 74, 92], [-60, 68, 84], [-6, 46, 24], [-6, 45, 24], { fov: 58, handheld: 0.8 });
    c.shot(t11, [-128, 20, 186], [-122, 26, 178], [-72, 16, 128], [-66, 34, 116], { fov: 62, handheld: 0.7 });
    c.shot(t12, [-118, 70, 214], [-108, 90, 196], [-52, 14, 116], [-26, 96, 44], { fov: 62, handheld: 0.5 });
    c.shot(t13, add(beard, 40, 2, 70), add(beard, 30, 4, 54), add(beard, 0, 4, 0), add(beard, 0, 1, 0), { fov: 48 });
    c.shot(TW(13, 4) - 0.1, add(beard, 9, 3, 30), add(beard, 7, 2.5, 26), add(beard, 0, 0, 0), add(beard, 0, 0, 0), { fov: 42 });
    c.shot(t14, [-96, 82, 118], [-84, 76, 104], [-26, 58, 40], [-26, 56, 40], { fov: 56 });
    c.shot(flour - 0.1, [-44, 58, 82], [-40, 55, 76], [-25, 49, 46], [-25, 49, 46], { fov: 50 });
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
  // ═══ 16–20 · the cures, all of it on top of him ═══
  makeSeg(seg('09_cures'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1, sail: 0 });
    const t16 = T(16), t17 = T(17), took = TW(17, 6), knit = TW(17, 10), t18 = T(18), puff = TW(18, 1) + 0.1, t19 = T(19), t20 = T(20);
    c.g(knit - 0.3, { scarf: 0 }); c.g(knit, { scarf: 1, smile: 0.9, sad: 0 }); c.g(puff - 0.45, { headX: 0.12, mouth: 0, scrunch: 0 }); c.g(puff - 0.1, { headX: -0.25, mouth: 0.8, eyes: 0, scrunch: 1 }); c.g(puff + 0.05, { headX: 0.45, mouth: 1, scarf: 1 }); c.g(puff + 0.09, { scarf: 0 });
    c.g(puff + 1.2, { headX: 0.1, mouth: 0, eyes: 0.6, scrunch: 0, sad: 0.7, smile: -0.1 }); c.g(t20 + 0.8, { eyes: 0, headZ: 0.1 });
    c.mill([[0, 0]], MILL_LAP); c.roof(-9, BAKERY_SIT);
    c.skin('tom', hero, [23, 40], [44, 96], {}, 'sit'); c.at(t16, 'tom', 'express', 'determined'); c.at(t16 + 0.15, 'tom', 'overlay', 'pointUp');
    [[18, 30], [29, 30], [31, 46], [17, 48]].forEach(([x, z], i) => { c.skin('a' + i, villager(i + 1), [x, z], [44, 96], {}, 'sit'); c.at(t16, 'a' + i, 'express', 'determined'); c.at(t16 + 0.45 + i * 0.07, 'a' + i, 'play', 'cheer'); });
    // forty grandmas knitting across his lap
    let k = 0;
    for (const z of [6, 24]) for (const x of [-32, -25, -18, 17, 24, 31]) { c.skin('gr' + k, granny(k), [x, z + (k % 2)], [x * 0.4, 16], {}, 'sit'); c.at(t17, 'gr' + k, 'express', 'determined'); for (let t = t17 + (k % 5) * 0.13; t < puff; t += 0.8) c.at(t, 'gr' + k, 'overlay', 'clap'); c.at(puff + 0.1, 'gr' + k, 'play', 'reactShock'); c.at(puff + 0.1, 'gr' + k, 'express', 'shock'); c.at(t19 - 0.05, 'gr' + k, 'show', false); k++; }
    c.prop('yarn', { type: 'yarnBalls', at: [0, 33, 6], scale: 1.5, opts: { n: 14, spread: 6 } }); c.at(t19 - 0.05, null, 'propShow', 'yarn', false);
    c.prop('strip', { type: 'knitStrip', at: [-36, 45.6, 15], opts: { len: 70, w: 8, from: c.loc(t17), to: c.loc(knit) } }); c.at(knit - 0.05, null, 'propShow', 'strip', false);
    const neck = headPoint(0, 6.3, 0.6, 'sit');
    c.gust('gust', puff, add(MOUTH_S, 0, 0, 8), 0, { spread: 18, n: 200, leaf: 0.3 }, { rx: 0.25, scale: 3 });
    c.prop('scarfFly', { type: 'flyingScarf', at: add(neck, 0, -2, 4), ry: -2.5, scale: 2.7, opts: { at: c.loc(puff + 0.07) } });
    // hot water bottles all over him, then every barrel in town
    [[-25, 14, 1], [24, 26, 2], [-28, 44, 3], [27, 8, 4]].forEach(([x, z, sd], i) => { c.prop('bt' + i, { type: 'hotBottles', at: [x, bodyTop(x, z, 'sit') + 1.2, z], ry: i * 0.7, scale: 1.25, opts: { n: 26, spread: 6, seed: sd }, hidden: true }); c.at(t19 + i * 0.22, null, 'propShow', 'bt' + i, true); });
    [[-24, 22], [25, 40], [-27, 34], [22, 12], [29, 26], [-20, 8]].forEach(([x, z], i) => { const y = +bodyTop(x, z, 'sit').toFixed(1); c.prop('br' + i, { type: 'barrels', at: [x * 3.4, 0, z + 40], scale: 1.25, opts: { n: 6, spread: 3.6, seed: i + 2 }, hidden: true }); c.at(t20 + i * 0.12, null, 'propShow', 'br' + i, true); c.at(t20 + i * 0.12, null, 'propPath', 'br' + i, [[0, x * 2.6, y + 30, z + 30], [0.6, x, y, z]]); });
    [[-33, 20], [33, 36], [-20, 40], [18, 30], [34, 14], [-34, 36]].forEach(([x, z], i) => { c.skin('v' + i, villager(i + 4), [x, z], [0, 80], { hidden: true }, 'sit'); c.at(t19 - 0.05, 'v' + i, 'show'); c.at(t19 + i * 0.09, 'v' + i, 'play', 'cheer'); c.at(t20 + 0.1 + i * 0.05, 'v' + i, 'overlay', 'pointUp'); });
    c.snow([0, 100, 90], [260, 200, 260], 1700, 1.7, 9);
    c.shot(t16, [46, 58, 86], [41, 56, 78], [22, 51, 38], [22, 56, 34], { fov: 56 });
    c.shot(t17, [-64, 80, 74], [-52, 74, 64], [-22, 46, 14], [-20, 46, 14], { fov: 56 });
    c.shot(took, [34, 142, 118], [20, 126, 96], [0, 44, 16], [0, 46, 14], { fov: 54 });
    c.shot(knit - 0.1, add(neck, 30, 8, 108), add(neck, 18, 6, 92), add(neck, 0, 6, 0), add(neck, 0, 8, 0), { fov: 46 });
    c.shot(t18, [-130, 110, 190], [-156, 128, 230], add(neck, 0, 10, 0), [96, 170, -30], { fov: 60, handheld: 0.9 });
    c.shot(t19, [-92, 100, 116], [-76, 88, 100], [-8, 44, 24], [-6, 46, 22], { fov: 56 });
    c.shot(t20, [96, 96, 140], [78, 84, 118], [10, 40, 30], [6, 46, 24], { fov: 58 });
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
    c.gorm({ ...RIVER, red: 1, eyes: 0.4, sail: 0 });
    const t22 = T(22), pot = TW(22, 8), t23 = T(23), onions = TW(23, 4), t24 = T(24), cheese = TW(24, 4), t25 = T(25), one = TW(25, 2);
    c.g(t25 - 0.2, { eyes: 0.8, sad: 0.2, smile: 0.7 }); c.g(one - 0.2, { mouth: 0.1 }); c.g(one + 0.25, { mouth: 0.9, smile: 1.2 });
    c.mill([[0, 0]], MILL_LAP); c.roof(-9, BAKERY_SIT);
    const [sx, sz] = SQUARE_SIT, d0 = c.loc(t23), d1 = c.loc(onions);
    c.prop('broth', { type: 'ogreBroth', at: [sx, 0, sz], scale: 1.7, opts: { r: 8.5, drops: [d0 - 0.2, d0, d0 + 0.2, d0 + 0.4, d0 + 0.62, d0 + 0.86, d0 + 1.1, d1 - 0.1, d1 + 0.1, d1 + 0.3, d1 + 0.5, d1 + 0.7], cheeseAt: c.loc(cheese) - 0.75 } });
    [[-21, 12], [-18, -15], [0, -23], [20, -13], [22, 9], [11, 21], [-8, 23], [-25, -2]].forEach(([x, z], i) => { c.cast('v' + i, villager(i), [sx + x, sz + z], [sx, sz]); c.at(t22 + i * 0.07, 'v' + i, 'express', 'happy'); c.at(t23 + i * 0.09, 'v' + i, 'play', 'point'); c.at(onions + i * 0.07, 'v' + i, 'play', 'cheer'); c.at(cheese, 'v' + i, 'express', 'surprise'); c.at(cheese + 0.3 + i * 0.05, 'v' + i, 'overlay', 'clap'); });
    c.crowd('crowd', 46, [sx - 32, sz - 28, sx + 30, sz + 32], [sx, sz], { clear: [[sx, sz, 26]] });
    c.prop('ladle', { type: 'ladle', at: [sx - 14, 34, sz - 10], ry: P / 2, scale: 3.4, opts: {} });
    c.at(t25, null, 'propPath', 'ladle', [[0, MOUTH_S[0] + 16, MOUTH_S[1] - 22, MOUTH_S[2] + 34], [one - t25 + 0.05, MOUTH_S[0] + 1, MOUTH_S[1] - 4, MOUTH_S[2] + 12], [one - t25 + 0.9, MOUTH_S[0], MOUTH_S[1] - 2, MOUTH_S[2] + 8]]);
    c.snow([sx, 30, sz + 6], [110, 60, 110], 700, 1.3, 10); c.snow([0, 130, 40], [150, 100, 150], 800, 1.5, 11);
    c.shot(t22, [sx - 74, 50, sz + 56], [sx - 56, 40, sz + 40], [sx + 6, 10, sz - 8], [sx + 4, 10, sz - 6], { fov: 60 });
    c.shot(pot - 0.2, [sx - 40, 30, sz + 32], [sx - 34, 27, sz + 26], [sx, 10, sz], [sx, 11, sz], { fov: 54 });
    c.shot(t23, [sx - 27, 33, sz + 26], [sx - 23, 31, sz + 21], [sx, 13, sz], [sx, 13, sz], { fov: 52 });
    c.shot(onions - 0.05, [sx + 31, 30, sz - 22], [sx + 27, 29, sz - 18], [sx, 13, sz], [sx, 13, sz], { fov: 54 });
    c.shot(t24, [sx, 34, sz + 42], [sx, 29, sz + 32], [sx + 2, 20, sz + 2], [sx + 2, 17, sz + 2], { fov: 52 });
    c.shot(cheese - 0.15, [sx + 3, 34, sz + 50], [sx + 2, 31, sz + 42], [sx, 18, sz + 6], [sx, 18.5, sz + 6], { fov: 40, handheld: 0.1 });
    c.shot(t25, add(MOUTH_S, -62, 6, 108), add(MOUTH_S, -44, 4, 88), add(MOUTH_S, 4, 2, 4), add(MOUTH_S, 2, 4, -4), { fov: 50 });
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
  // ═══ 26b · outside: that nose, and someone hanging on to it ═══
  makeSeg(seg('13_twitch'), 'gormRiver', (c) => {
    c.gorm({ ...RIVER, red: 1, eyes: 0.6, sail: 0 });
    const a = c.start;
    c.g(a + 0.05, { twitch: 1, mouth: 0 }); c.g(a + 0.35, { eyes: 1, wide: 1 }); c.g(a + 0.8, { mouth: 0.4, headX: -0.1, scrunch: 0.6, wide: 0 }); c.g(c.end - 0.05, { mouth: 0.8, headX: -0.3, scrunch: 1, eyes: 0 });
    c.mill([[0, 0]], MILL_LAP); c.roof(-9, BAKERY_SIT);
    c.snow([0, 150, 30], [110, 90, 110], 500, 1.4, 12);
    c.shot(a, add(NOSE_S, 9, 2, 62), add(NOSE_S, 5, 1, 50), add(NOSE_S, 0, 0, -8), add(NOSE_S, 0, 0, -8), { fov: 40, handheld: 0.1 });
    c.shot(a + 0.62, add(NOSE_S, -54, -12, 108), add(NOSE_S, -64, -20, 124), add(NOSE_S, 0, -4, -14), add(NOSE_S, 0, -2, -14), { fov: 50, handheld: 0.6 });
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
    c.gorm({ ...RIVER, red: 1, mouth: 0.85, headX: -0.3, eyes: 0, scrunch: 1 });
    const boom = TW(27, 0) + 0.08, t28 = T(28), spun = TW(28, 2), week = TW(28, 7);
    c.g(boom - 0.02, { mouth: 0.85, headX: -0.3, sail: 1 }); c.g(boom + 0.12, { mouth: 1, headX: 0.5 }); c.g(boom + 0.14, { sail: 0 }); c.g(boom + 1.3, { mouth: 0, headX: 0.05, eyes: 1, scrunch: 0, smile: 1.3, sad: 0, red: 0.35 });
    c.prop('boom', { type: 'sneezeBoom', at: add(MOUTH_S, 0, 0, 9), rx: 0.35, opts: { at: c.loc(boom), size: 120 } });
    c.gust('gust', boom, add(MOUTH_S, 0, 0, 8), 0, { spread: 30, n: 360, leaf: 0.2 }, { rx: 0.45, scale: 4.8 });
    c.prop('snot', { type: 'mucusRain', at: [0, 0, 26], opts: { at: c.loc(boom + 0.2), area: [74, 60], height: 60, n: 130, seed: 3, center: [0, 26] } });
    c.mill([[0, 0], [c.loc(boom) + 0.3, 9], [c.loc(t28), 15], [c.loc(week) + 0.6, 11]], MILL_LAP); c.roof(-9, BAKERY_SIT);
    [[-19, 26], [-33, 24], [-20, 48], [-33, 46], [22, 24]].forEach(([x, z], i) => { c.skin('v' + i, villager(i + 1), [x, z], [-27, 36], {}, 'sit'); c.at(boom, 'v' + i, 'express', 'shock'); c.at(spun, 'v' + i, 'express', 'joy'); c.at(spun + i * 0.08, 'v' + i, 'play', 'cheer'); c.at(week + i * 0.07, 'v' + i, 'play', 'cheer'); });
    c.snow([0, 100, 140], [280, 200, 280], 1900, 1.9, 13);
    c.S.actions.push([c.loc(week), null, 'fx', 'confetti', { center: [-24, 70, 40], count: 300, duration: 4, spread: 22, height: 26 }]);
    c.shot(boom - 0.12, [132, 70, 280], [112, 104, 340], [0, 94, 0], [0, 76, 18], { fov: 58, handheld: 2.2 });
    c.shot(t28, [-62, 62, 98], [-56, 66, 90], [-27, 60, 36], [-27, 62, 36], { fov: 58, handheld: 0.8 });
    c.shot(week - 0.45, [-130, 120, 190], [-168, 150, 250], [-8, 72, 14], [0, 74, 6], { fov: 56 });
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
  // ═══ 30 · Christmas on his chest: they hope he catches a cold ═══
  makeSeg(seg('17_dusk'), 'gormDusk', (c) => {
    c.gorm({ ...SLEEP, smile: 1.1, red: 0.15, frost: 0.35 });
    const a = T(30), winter = TW(30, 3), catches = TW(30, 7), cold = TW(30, 9);
    c.g(catches - 0.15, { red: 0.2, twitch: 0, mouth: 0, scrunch: 0 }); c.g(catches + 0.1, { twitch: 1, red: 1 }); c.g(cold, { mouth: 0.45, scrunch: 0.6, headX: -0.08 }); c.g(cold + 0.5, { mouth: 0.8, scrunch: 1, headX: -0.14 }); c.g(cold + 0.85, { mouth: 0, scrunch: 0, headX: 0, twitch: 0 });
    c.mill([[0, 0.9]]); c.roof(-9);
    const tx = -11, tz = -58, ty = +bodyTop(tx, tz).toFixed(1);
    c.prop('tree', { type: 'xmasTree', at: [tx, ty - 0.5, tz], opts: { h: 22 } });
    [[[tx, ty + 20, tz], [18, 58, -40]], [[tx, ty + 20, tz], [6, 82, -62]], [[tx, ty + 20, tz], [-24, 55, -92]], [[tx, ty + 20, tz], [-20, 56, -28]]].forEach(([p, q], i) => c.prop('lights' + i, { type: 'stringLights', at: [0, 0, 0], opts: { a: p, b: q, sag: 4, n: 18, seed: i + 1 } }));
    [[-18, -48], [-4, -46], [-3, -68], [-19, -70], [6, -44], [12, -80]].forEach(([x, z], i) => { c.skin('v' + i, villager(i + 1), [x, z], [tx, tz]); c.at(a, 'v' + i, 'express', 'happy'); c.at(winter + i * 0.1, 'v' + i, 'overlay', i % 2 ? 'clap' : 'wave'); });
    c.skin('tom', hero, [3, -52], [24, -26]); c.at(a, 'tom', 'express', 'happy'); c.at(a + 0.1, 'tom', 'talk', 3.0); c.at(winter, 'tom', 'overlay', 'pointUp');
    c.snow([0, 90, -40], [100, 70, 100], 600, 1.1, 15); c.snow([0, 140, -60], [220, 160, 220], 1500, 1.6, 16); c.snow([0, 220, 140], [320, 240, 320], 1200, 2, 17);
    c.shot(a, [-50, 86, -20], [-44, 80, -28], [-9, 62, -59], [-9, 62, -60], { fov: 54 });
    c.shot(winter, [-66, 118, 6], [-84, 136, 26], [0, 50, -74], [0, 50, -80], { fov: 56 });
    c.shot(catches - 0.45, add(NOSE, 6, 112, 66), add(NOSE, 3, 96, 50), add(NOSE, 0, -6, -8), add(NOSE, 0, -6, -10), { fov: 42 });
    c.shot(cold + 0.1, [-110, 190, 90], [-150, 420, 230], [0, 40, -90], [0, 0, -26], { fov: 50 });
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
