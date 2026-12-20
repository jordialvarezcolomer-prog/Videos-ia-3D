/**
 * EPISODE · "Meme Street" — "In this town, every house is a meme." (31 lines, the user's narration, 85 s)
 * ---------------------------------------------------------------------------
 * One long street (env `memeStreet`, src/scene/memestreet.js). Houses (plot k, side): 0 Petryk (L)  1 six seven (R)  2 HUS (L)
 * 3 Tung Tung Sahur (R)  4 Cole Palmer (L)  5 Mewing (R)  6 NPC (L)  7 Press F (R).  Plot-local +z = toward the street.
 * HUS and the Tung log-man are PROPS with a tick (the HUS house jumps on each of the four "HUS"); the rest is scenery.
 * Segments: one per house + hook + finale, so they render in parallel.
 */
import { readFileSync } from 'node:fs';
import { HUS, kid67, PALMER, petrykSpec } from '../../src/library/meme_cast.js';
import { mewer, npc, mourner } from '../../src/library/memestreet_cast.js';
import { PLOTS } from '../../src/scene/memestreet.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;
const EMPH = new Set(['town', 'house', 'meme', 'petryk', 'except', 'six', 'seven', 'hus', 'jumps', 'bat', 'knocks', 'tung', 'sahur', 'cold', 'palmer', 'mewing', 'jawline', 'sigma', 'npc', 'weather', 'funeral', 'press', 'f', 'respect', 'rent', 'eight']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const abs = (t) => ({ __abs: t });
const P = Math.PI;

function segment(id, first, last, fill) {
  const S = { id, environment: 'memeStreet', first, last, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const c = {
    S,
    cast: (k, spec) => { S.cast[k] = spec; },
    prop: (k, spec) => { S.props[k] = spec; },
    at: (n, dt, who, verb, ...args) => S.actions.push([T(n) + dt, who, verb, ...args]),
    atw: (n, k, dt, who, verb, ...args) => S.actions.push([TW(n, k) + dt, who, verb, ...args]),
    t0: (who, verb, ...args) => S.actions.push([-1, who, verb, ...args]),
    shot: (n, spec, dt = 0) => S.shots.push({ line: n, t: T(n) + dt, ...spec }),
    shotw: (n, k, spec, dt = 0) => S.shots.push({ line: n, t: TW(n, k) + dt, ...spec }),
    fx: (kind, opts) => S.fx.push([kind, opts]),
  };
  fill(c); return S;
}
const cam = (from, to, target, tTarget) => ({ type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target }, to: { pos: to, target: tTarget || target } });
const talk = (c, n, k, d, dt = 0) => c.at(n, dt, k, 'talk', d);
const pl = PLOTS;
const A = (k, lx, lz) => pl[k].at(lx, lz);
const L = (k, lx, ly, lz) => { const [x, z] = pl[k].at(lx, lz); return [x, ly, z]; };
const hd = (k, extra = 0) => pl[k].ry + extra;
const hus = (c, at, heading, expr = 'neutral') => { c.cast('hus', { spec: HUS, at, heading, idle: 'idle' }); c.t0('hus', 'express', expr); };
const husAt = (c, k, lx = 0, lz = 25, extra = 0.0, expr = 'neutral') => { hus(c, A(k, lx, lz), hd(k, extra), expr); };


// every house alive at once (hook + finale, local clock = segment clock); `tmax` = how long the loops run
function alive(c, { bounces = [], heights = [], tmax = 12, tung = true } = {}) {
  const [hx, hz] = A(2, 0, 0); c.prop('husHouse', { type: 'husHouse', at: [hx, 0, hz], ry: pl[2].ry, opts: { bounces, heights, dur: 0.22 } });
  const [tx, tz] = A(3, 0, -0.5); c.prop('tung', { type: 'tungBat', at: [tx, 12.2, tz], ry: pl[3].ry, opts: { s: 1.5, knocks: tung ? Array.from({ length: Math.floor(tmax / 0.6) }, (_, i) => 0.5 + i * 0.6) : [] } });
  [[-10, 22], [-3, 26], [5, 23], [11, 26]].forEach(([lx, lz], i) => { const [x, z] = A(1, lx, lz); c.cast('kid' + i, { spec: kid67(i), at: [x, z], heading: hd(1), idle: 'idleBouncy' }); for (let t = 0.2 + i * 0.05; t < tmax; t += 1.3) c.S.actions.push([t, 'kid' + i, 'play', 'sixSeven']); });
  const [px, pz] = A(4, 1.5, 20); c.cast('palmer', { spec: PALMER, at: [px, pz], heading: hd(4, P / 2), idle: 'idle' }); c.S.actions.push([0.2, 'palmer', 'play', 'coldHug']);
  [[-6, 15], [0, 17], [6, 15]].forEach(([lx, lz], i) => { const [x, z] = A(5, lx, lz); c.cast('mew' + i, { spec: mewer(i), at: [x, z], heading: hd(5), idle: 'idle' }); c.S.actions.push([0.4 + i * 0.2, 'mew' + i, 'overlay', 'armsCross']); });
  [[-9, 13], [-3, 13], [3, 13], [9, 13], [-6, 19], [0, 19], [6, 19]].forEach(([lx, lz], i) => { const [x, z] = A(6, lx, lz); c.cast('npc' + i, { spec: npc(i), at: [x, z], heading: hd(6), idle: 'idle' }); for (let t = 0.3; t < tmax; t += 1.2) c.S.actions.push([t, 'npc' + i, 'overlay', 'wave']); });
  for (let i = 0; i < 7; i++) { const [x, z] = A(7, (i % 2 ? 1.5 : -1.5), 8.5 + i * 1.6); c.cast('m' + i, { spec: mourner(i), at: [x, z], heading: hd(7, P), idle: 'idleSad' }); for (let t = 0.8 + i * 0.05; t < tmax; t += 2.2) c.S.actions.push([t, 'm' + i, 'overlay', 'nod']); }
  const [kx, kz] = A(0, 3, 16); c.cast('pk', { spec: petrykSpec('kid', 0), at: [kx, kz], heading: hd(0, 0.2), idle: 'idleBouncy' }); c.S.actions.push([0.2, 'pk', 'express', 'joy']); c.S.actions.push([0.3, 'pk', 'talk', tmax, 1.6]);
}
// people walking and chatting on both pavements near house-pair z (plain shirts, no text)
function life(c, k, n = 8, seed = 31, hs = [0, 25]) {
  const z = pl[k].z, hw = A(k, hs[0], hs[1]);
  for (const [i, x0, x1] of [[0, -11.6, -9.0], [1, 9.2, 11.8]]) c.prop('walkers' + i, { type: 'crowd', at: [0, 0, 0], opts: { count: n, area: [x0, z - 26, x1, z + 26], face: [0, z], clear: [[hw[0], hw[1], 9]], spacing: 7, seed: seed + i + k, plain: true, templates: 8, wave: 0.5, speed: 1 } });
}

// ═══════════════════════════════ SEGMENTS ═══════════════════════════════
export const SEGMENTS = [
  // ═══ 1–3 · HOOK: a fast montage of the houses in action, then the narrator at the gate ═══
  segment('A_hook', 1, 3, (c) => {
    c.S.local = true;
    hus(c, [0, 26], 0, 'determined');
    alive(c, { bounces: [0.6, 0.95, 1.3, 3.0], heights: [2.2, 3.2, 4.8, 3.0], tmax: 7 });
    c.shot(1, cam([0, 64, 130], [0, 36, 86], [0, 4, -100], [0, 5, -96]), 0);
    c.shot(1, cam(L(2, 0, 9, 46), L(2, 0, 10, 40), L(2, 0, 12, 0)), 0.5);      // HUS jumps
    c.shot(1, cam(L(6, -2, 5.2, 40), L(6, 3, 5.6, 33), L(6, 0, 6, 12)), 0.92);  // NPC wave
    c.shot(1, cam(L(7, 0, 7, 46), L(7, 0, 8, 40), L(7, 0, 13, 0)), 1.3);       // F
    c.shot(1, cam(L(1, 0, 8.5, 48), L(1, 0, 9.5, 42), L(1, 0, 13, 0)), 1.68);  // 67
    c.shot(1, cam(L(3, 0, 8, 46), L(3, 0, 12, 40), L(3, 0, 18, 0)), 2.02);     // Tung
    c.shot(1, cam(L(5, 0, 5.4, 40), L(5, 0, 5.8, 32), L(5, 0, 9, 8)), 2.3);    // mewing
    c.at(2, 0, 'hus', 'express', 'sad'); talk(c, 2, 'hus', 1.7, 0.1); c.atw(2, 4, 0, 'hus', 'overlay', 'shrug');
    c.shot(2, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.15, el: -0.03, dist: 9, push: 0.07 });
    c.at(3, 0, 'hus', 'express', 'happy'); talk(c, 3, 'hus', 1.3, 0.05); c.atw(3, 1, 0, 'hus', 'overlay', 'wave');
    c.shot(3, cam([-7, 5.4, 58], [-3, 5.2, 48], [0, 6.5, 26]));
    c.shotw(3, 3, cam([6, 9, 44], [3, 8.5, 40], [0, 9, 30], [0, 9, 30]), -0.1);
  }),
  // ═══ 4–5 · HOUSE ONE: PETRYK — the rabbit house and the kid who shouts it ═══
  segment('B_petryk', 4, 5, (c) => {
    const iP = W.filter((w) => w.line === 4).findIndex((w) => /petryk/i.test(w.w));
    hus(c, A(0, 0, 25), hd(0, 0.0), 'neutral');
    const [kx, kz] = A(0, 2, 15); c.cast('pk', { spec: petrykSpec('kid', 0), at: [kx, kz], heading: hd(0, 0.15), idle: 'idleBouncy' }); c.t0('pk', 'express', 'happy');
    life(c, 0, 4, 31, [0, 25]);
    c.at(4, 0, 'hus', 'express', 'neutral');
    c.shot(4, cam(L(0, -3, 12, 54), L(0, 0, 10, 44), L(0, 0, 9, 0)));
    c.shotw(4, 3, cam(L(0, 12, 5.2, 36), L(0, 8, 5.4, 31), L(0, 2, 5.4, 15)), -0.1);
    c.S.actions.push([TW(4, iP) - 0.08, 'pk', 'express', 'joy']); c.S.actions.push([TW(4, iP) - 0.05, 'pk', 'talk', 0.9, 1.5]); c.S.actions.push([TW(4, iP) - 0.05, 'pk', 'overlay', 'cheer']);
    c.shotw(4, iP, cam(L(0, 9, 6.2, 31), L(0, 6, 6.0, 27), L(0, 2, 6.0, 15)), -0.15);
    c.S.actions.push([T(5) - 0.02, 'pk', 'faceTo', { x: A(0, 0, 25)[0], z: A(0, 0, 25)[1] }]); c.S.actions.push([T(5) + 0.05, 'pk', 'overlay', 'point']); c.S.actions.push([T(5), 'pk', 'express', 'smug']);
    c.at(5, 0, 'hus', 'express', 'sad'); c.atw(5, 2, 0, 'hus', 'overlay', 'shrug');
    c.shot(5, cam(L(0, 6, 5.4, 36), L(0, 2, 5.6, 30), L(0, 1, 5.4, 14)));
    c.shotw(5, 2, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.3, el: 0.0, dist: 8.5, push: 0.08 }, -0.1);
  }),
  // ═══ 6–8 · HOUSE TWO: SIX SEVEN ═══
  segment('C_sixseven', 6, 8, (c) => {
    const spots = [[-10, 22], [-6, 26.5], [-1.5, 22.5], [3.5, 26.5], [8, 22], [12.5, 26]];
    spots.forEach(([lx, lz], i) => { const [x, z] = A(1, lx, lz); c.cast('kid' + i, { spec: kid67(i), at: [x, z], heading: hd(1, ((i % 3) - 1) * 0.12), idle: 'idleBouncy' }); c.t0('kid' + i, 'express', 'happy'); c.S.actions.push([T(7) - 0.05 + i * 0.04, 'kid' + i, 'play', 'sixSeven']); });
    husAt(c, 1, 16, 26, 0.5); life(c, 1, 4, 31, [16, 26]);
    c.shot(6, cam(L(1, 0, 11, 56), L(1, 0, 12, 44), L(1, 0, 13, 0)));
    c.at(6, 0, 'hus', 'express', 'surprise');
    c.shotw(6, 7, cam(L(1, -9, 7, 42), L(1, -6, 7.4, 36), L(1, -2, 13, 0)), -0.05);
    c.at(7, 0, 'hus', 'express', 'confused');
    c.shot(7, cam(L(1, 0, 4.8, 44), L(1, 2, 5.2, 36), L(1, 0, 5.4, 22)));
    c.shotw(7, 6, cam(L(1, -8, 5.6, 40), L(1, -3, 5.8, 35), L(1, 2, 5.4, 22)), -0.1);
    c.at(8, 0, 'hus', 'express', 'sad'); talk(c, 8, 'hus', 1.7, 0.1); c.atw(8, 3, 0, 'hus', 'overlay', 'headShake');
    c.shot(8, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.35, el: -0.04, dist: 8.5, push: 0.08 });
    for (let i = 0; i < 6; i++) c.at(8, 0, 'kid' + i, 'express', 'happy');
  }),
  // ═══ 9–12 · HOUSE THREE: HUS (the house jumps on every HUS) ═══
  segment('D_hus', 9, 12, (c) => {
    const bounces = [TW(11, 0), TW(11, 1), TW(11, 2), TW(11, 3), TW(12, 4)];
    const [hx, hz] = A(2, 0, 0);
    c.prop('husHouse', { type: 'husHouse', at: [hx, 0, hz], ry: pl[2].ry, opts: { bounces: bounces.map(abs), heights: [1.5, 2.1, 2.9, 4.8, 5.6], dur: 0.2 } });
    husAt(c, 2, 12, 26, 0.35); life(c, 2, 4, 31, [12, 26]);
    c.at(9, 0, 'hus', 'express', 'joy'); c.at(9, 0.2, 'hus', 'overlay', 'pointUp');
    c.shot(9, cam(L(2, 4, 8, 58), L(2, 2, 9, 46), L(2, 0, 11, 0)));
    c.shotw(9, 3, cam(L(2, -10, 6, 42), L(2, -6, 7, 36), L(2, 0, 12, 0)), -0.05);
    c.at(10, 0, 'hus', 'express', 'smug'); talk(c, 10, 'hus', 2.8, 0.1); c.atw(10, 5, 0, 'hus', 'overlay', 'pointUp');
    c.shot(10, { type: 'push', subject: 'hus', framing: 'cowboy', az: -0.3, el: 0.0, dist: 9, push: 0.08 });
    // 11 · HUS HUS HUS HUS: four cuts, four jumps
    c.atw(11, 0, -0.05, 'hus', 'express', 'joy'); talk(c, 11, 'hus', 1.0, 0.0);
    c.shotw(11, 0, cam(L(2, 0, 9, 52), L(2, 0, 9.5, 48), L(2, 0, 11, 0)), -0.06);
    c.shotw(11, 1, cam(L(2, -14, 3.4, 40), L(2, -12, 3.8, 36), L(2, 0, 11, 0)), -0.06);
    c.shotw(11, 2, cam(L(2, 14, 7.4, 40), L(2, 12, 8, 36), L(2, 0, 11, 0)), -0.06);
    c.shotw(11, 3, cam(L(2, 0, 3.0, 36), L(2, 0, 3.6, 40), L(2, 0, 12, 0)), -0.06);
    c.S.actions.push([TW(11, 3) - 0.02, null, 'fx', 'confetti', { center: [A(2, 0, 22)[0], 6, A(2, 0, 22)[1]], count: 200, duration: 3, spread: 16, height: 20 }]);
    // 12 · "And the whole house jumps."
    c.at(12, 0, 'hus', 'express', 'shock');
    c.shot(12, cam(L(2, 0, 13, 66), L(2, 0, 13, 56), L(2, 0, 11, 0)), 0);
    c.shotw(12, 3, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: L(2, 4, 4, 38), target: L(2, 0, 9, 0) }, to: { pos: L(2, 2, 5, 34), target: L(2, 0, 16, 0) } }, -0.08);
  }),
  // ═══ 13–15 · HOUSE FOUR: TUNG TUNG SAHUR ═══
  segment('E_tung', 13, 15, (c) => {
    const knocks = [TW(14, 7), TW(14, 8), TW(14, 9), TW(14, 10), TW(14, 11)];
    const [x, z] = A(3, 0, -0.5);
    c.prop('tung', { type: 'tungBat', at: [x, 12.2, z], ry: pl[3].ry, opts: { s: 1.5, knocks: knocks.map(abs) } });
    husAt(c, 3, 10, 26, 0.4); life(c, 3, 4, 31, [10, 26]);
    c.shot(13, cam(L(3, 0, 12, 60), L(3, 0, 14, 50), L(3, 0, 18, 0)));
    c.shotw(13, 7, cam(L(3, 0, 8, 42), L(3, 0, 12, 36), L(3, 0, 24, 0)), -0.1);
    c.at(14, 0, 'hus', 'express', 'sleepy');
    c.shot(14, cam(L(3, 0, 6.5, 34), L(3, 0, 7.2, 29), L(3, 0, 9.5, 8.4)));
    c.shotw(14, 7, cam(L(3, 14, 6, 46), L(3, 11, 8, 42), L(3, 0, 22, 0)), -0.1);
    c.shotw(14, 8, cam(L(3, -16, 10, 44), L(3, -13, 12, 40), L(3, 0, 24, 0)), -0.12);
    c.shotw(14, 10, cam(L(3, 0, 5, 40), L(3, 0, 9, 35), L(3, 0, 25, 0)), -0.06);
    c.shotw(14, 11, cam(L(3, 4, 10, 46), L(3, 2, 14, 40), L(3, 0, 26, 0)), -0.12);
    c.at(15, 0, 'hus', 'express', 'sleepy'); c.at(15, 0.1, 'hus', 'overlay', 'facepalm'); talk(c, 15, 'hus', 1.9, 0.9);
    c.shot(15, { type: 'push', subject: 'hus', framing: 'cowboy', az: -0.05, el: 0.0, dist: 8.5, push: 0.08 });
  }),
  // ═══ 16–18 · HOUSE FIVE: COLE PALMER ═══
  segment('F_palmer', 16, 18, (c) => {
    const [gx, gz] = A(4, 0, 9.2);
    c.prop('goal', { type: 'soccerGoal', at: [gx, 0, gz], ry: pl[4].ry - P / 2, opts: { w: 12, h: 4.6, d: 3.2 } });
    const [bx, bz] = A(4, 0, 17); c.prop('ball', { type: 'soccerBall', at: [bx, 0, bz], opts: { r: 0.55 } });
    const [px, pz] = A(4, 1.5, 20); c.cast('palmer', { spec: PALMER, at: [px, pz], heading: hd(4, P), idle: 'idle' }); c.t0('palmer', 'express', 'determined');
    const [cx, cz] = A(4, 0, 16);
    c.fx('snow', { center: [cx, 9, cz], area: [40, 22, 40], count: 420, seed: 8, speed: 1 });
    husAt(c, 4, 14, 26, 0.3); life(c, 4, 4, 31, [14, 26]);
    c.shot(16, cam(L(4, -4, 7.5, 56), L(4, -2, 8.5, 46), L(4, 0, 9, -2)));
    c.at(16, 0, 'palmer', 'overlay', 'armsCross');
    c.shotw(16, 2, { type: 'push', subject: 'palmer', framing: 'cowboy', az: -0.2, el: -0.02, dist: 9.5, push: 0.06 }, -0.1);
    c.S.actions.push([T(17) - 0.8, 'palmer', 'faceTo', { x: A(4, 0, 9)[0], z: A(4, 0, 9)[1] }]);
    c.S.actions.push([T(17) - 0.75, 'palmer', 'moveTo', [A(4, 0.45, 17.6)], { style: 'run' }]);
    c.S.actions.push([T(17) - 0.3, 'palmer', 'play', 'kick']);
    c.S.actions.push([T(17) + 0.02, null, 'propThrow', 'ball', A(4, -1.0, 8.0), { duration: 0.4, height: 1.2, bounces: 0, roll: 0.3 }]);
    c.shot(17, cam(L(4, 17, 5.2, 38), L(4, 14, 5.4, 34), L(4, -1, 3.0, 13)));
    c.shotw(17, 1, cam(L(4, 14, 4.2, 30), L(4, 9, 4.0, 22), L(4, -1, 2.6, 10)), 0.0);
    c.atw(17, 1, 0.1, 'palmer', 'express', 'joy');
    c.atw(17, 2, -0.1, 'palmer', 'faceTo', { x: A(4, 0, 60)[0], z: A(4, 0, 60)[1] });
    c.shotw(17, 2, { type: 'push', subject: 'palmer', framing: 'cowboy', az: 0.15, el: -0.02, dist: 9.5, push: 0.1 }, -0.12);
    c.atw(17, 2, 0.0, 'palmer', 'express', 'fear'); c.atw(17, 2, 0.05, 'palmer', 'play', 'coldHug', { blend: 0.15 });
    c.at(18, 0, 'palmer', 'express', 'fear'); c.atw(18, 3, -0.05, 'palmer', 'express', 'smug');
    c.shot(18, { type: 'push', subject: 'palmer', framing: 'cowboy', az: 0.1, el: -0.02, dist: 8.5, push: 0.1 });
    c.shotw(18, 3, { type: 'push', subject: 'palmer', framing: 'close', az: 0.12, el: 0.0, dist: 6.2, push: 0.07 }, -0.1);
  }),
  // ═══ 19–21 · HOUSE SIX: MEWING ═══
  segment('G_mewing', 19, 21, (c) => {
    const spots = [[-9, 14.5], [-3, 17], [3, 14.5], [9, 17]];
    spots.forEach(([lx, lz], i) => { const [x, z] = A(5, lx, lz); c.cast('mew' + i, { spec: mewer(i), at: [x, z], heading: hd(5, ((i % 2) ? -1 : 1) * 0.1), idle: 'idle' }); c.t0('mew' + i, 'express', 'neutral'); c.S.actions.push([T(20) + i * 0.15, 'mew' + i, 'overlay', 'armsCross']); c.S.actions.push([T(21) + 0.6 + i * 0.1, 'mew' + i, 'overlay', 'headScratch']); });
    husAt(c, 5, 6, 27, 0.5); life(c, 5, 4, 31, [6, 27]);
    c.shot(19, cam(L(5, -2, 9, 56), L(5, 0, 10, 46), L(5, -1, 9, 0)));
    c.shotw(19, 4, cam(L(5, 12, 6, 42), L(5, 8, 6.4, 36), L(5, -2, 6.4, 8)), -0.05);
    c.at(19, 0, 'hus', 'express', 'surprise');
    c.shot(20, cam(L(5, -6, 5.4, 34), L(5, 4, 5.6, 30), L(5, 0, 5.8, 15)));
    c.shotw(20, 5, { type: 'push', subject: 'mew1', framing: 'close', az: 0.2, el: 0.0, dist: 5.6, push: 0.08 }, -0.05);
    c.at(20, 0, 'hus', 'express', 'confused');
    c.shot(21, cam(L(5, 8, 5.2, 32), L(5, 0, 5.4, 28), L(5, -2, 5.8, 15)));
    c.shotw(21, 5, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.3, el: 0.0, dist: 8.5, push: 0.08 }, -0.05);
    c.at(21, 0, 'hus', 'express', 'sad'); talk(c, 21, 'hus', 1.1, 0.1);
  }),
  // ═══ 22–25 · HOUSE SEVEN: NPC ═══
  segment('H_npc', 22, 25, (c) => {
    const spots = [[-9, 13], [-3, 13], [3, 13], [9, 13], [-6, 19], [0, 19], [6, 19]];
    spots.forEach(([lx, lz], i) => { const [x, z] = A(6, lx, lz); c.cast('npc' + i, { spec: npc(i), at: [x, z], heading: hd(6), idle: 'idle' }); c.t0('npc' + i, 'express', 'neutral'); });
    for (let t = T(22) + 0.4; t < T(25) + 2.6; t += 1.6) for (let i = 0; i < spots.length; i++) c.S.actions.push([t, 'npc' + i, 'overlay', 'wave']);
    husAt(c, 6, 12, 27, 0.55); life(c, 6, 4, 31, [12, 27]);
    c.shot(22, cam(L(6, 0, 9, 56), L(6, 0, 10, 46), L(6, 0, 9, 0)));
    c.shotw(22, 3, cam(L(6, -14, 6, 42), L(6, -10, 6.2, 36), L(6, 0, 6, 12)), -0.05);
    c.shot(23, cam(L(6, 0, 4.8, 36), L(6, 3, 5.2, 30), L(6, 0, 5.4, 15)));
    c.shotw(23, 3, cam(L(6, -4, 12, 38), L(6, 2, 11, 33), L(6, 0, 5, 15)), -0.1);
    c.shot(24, cam(L(6, 12, 5.6, 34), L(6, 4, 5.8, 30), L(6, -2, 5.4, 15)));
    c.shotw(24, 5, cam(L(6, -10, 5.2, 36), L(6, -4, 5.4, 31), L(6, 0, 5.4, 14)), -0.05);
    c.at(25, 0, 'hus', 'express', 'confused'); talk(c, 25, 'hus', 1.5, 0.1);
    c.shot(25, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.25, el: 0.0, dist: 8.5, push: 0.08 });
    c.shotw(25, 7, cam(L(6, 8, 5.2, 36), L(6, 3, 5.4, 31), L(6, 0, 5.2, 14)), -0.1);
  }),
  // ═══ 26–28 · HOUSE EIGHT: PRESS F ═══
  segment('I_pressF', 26, 28, (c) => {
    const n = 9;
    for (let i = 0; i < n; i++) { const [x, z] = A(7, (i % 2 ? 1.5 : -1.5), 8.5 + i * 1.6); c.cast('m' + i, { spec: mourner(i), at: [x, z], heading: hd(7, P), idle: 'idleSad' }); c.t0('m' + i, 'express', 'sad'); }
    husAt(c, 7, 12, 26, 0.5); life(c, 7, 4, 31, [12, 26]);
    const iF = W.filter((w) => w.line === 27).length - 1;
    for (let i = 0; i < n; i++) c.S.actions.push([TW(27, iF) - 0.05 + i * 0.05, 'm' + i, 'overlay', 'nod']);
    c.shot(26, cam(L(7, -4, 10, 58), L(7, 0, 11, 46), L(7, 0, 9, 0)));
    c.shotw(26, 4, cam(L(7, 14, 6, 42), L(7, 10, 6.4, 36), L(7, 0, 6.4, 8)), -0.05);
    c.shot(27, cam(L(7, -7, 4.4, 38), L(7, 2, 4.8, 34), L(7, 0, 5.2, 14)));
    c.shotw(27, 4, cam(L(7, 3, 13, 40), L(7, 0, 12, 33), L(7, 0, 4.4, 14)), -0.1);
    c.shotw(27, iF, cam(L(7, -3, 4.2, 34), L(7, 0, 4.6, 29), L(7, 0, 5.0, 12)), -0.18);
    c.at(28, 0, 'hus', 'express', 'sad'); talk(c, 28, 'hus', 1.7, 0.1);
    c.shot(28, { type: 'push', subject: 'hus', framing: 'cowboy', az: -0.3, el: 0.0, dist: 8.5, push: 0.08 });
  }),
  // ═══ 29–31 · FINALE: eight houses, eight memes ═══
  segment('J_finale', 29, 31, (c) => {
    c.S.local = true;
    hus(c, [0, 20], 0, 'happy');
    alive(c, { bounces: Array.from({ length: 14 }, (_, i) => 0.4 + i * 0.6), heights: Array.from({ length: 14 }, (_, i) => 1.8 + (i % 4)), tmax: 10 });
    c.shot(29, cam([0, 90, 70], [0, 64, 30], [0, 2, -80], [0, 2, -100]));
    c.at(29, 0, 'hus', 'express', 'happy');
    c.shotw(29, 3, cam([-4, 5.6, 24], [-2, 5.8, 14], [-10, 8, -30], [-12, 9, -60]), -0.05);
    c.shotw(29, 6, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.0, el: -0.03, dist: 9, push: 0.1 }, -0.1);
    c.at(30, 0, 'hus', 'express', 'sad'); talk(c, 30, 'hus', 2.4, 0.1); c.atw(30, 3, 0, 'hus', 'overlay', 'shrug');
    c.shot(30, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.25, el: 0.0, dist: 8.5, push: 0.08 });
    c.at(31, 0, 'hus', 'express', 'joy'); talk(c, 31, 'hus', 2.8, 0.0); c.at(31, 0.4, 'hus', 'overlay', 'wave');
    c.shot(31, { type: 'push', subject: 'hus', framing: 'full', az: 0.0, el: -0.05, dist: 11, push: 0.07 });
    c.S.actions.push([T(31) - 0.05, null, 'fx', 'confetti', { center: [0, 3, 14], count: 240, duration: 4, spread: 12, height: 14 }]);
  }),
];

// ─────────────── build: segments → scenes (local clocks) ───────────────
export function buildScenes() {
  const out = [];
  SEGMENTS.forEach((S, i) => {
    const snap = (t) => Math.round(t * 30) / 30;
    const start = i === 0 ? 0 : snap(T(S.first)), end = i === SEGMENTS.length - 1 ? snap(DURATION + 0.6) : snap(T(SEGMENTS[i + 1].first));
    const loc = (t) => +Math.max(0, t - start).toFixed(3);
    const fix = (v) => (v && v.__abs !== undefined ? loc(v.__abs) : v);
    const shots = S.shots.map(({ line, t, ...s }) => ({ ...s, t: loc(t) })).sort((a, b) => a.t - b.t);
    if (shots[0].t > 0) shots[0].t = 0;
    const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : (S.local ? +Math.max(0, t).toFixed(3) : loc(t)), ...a]);
    const props = Object.fromEntries(Object.entries(S.props).map(([k, p]) => [k, p.opts ? { ...p, opts: Object.fromEntries(Object.entries(p.opts).map(([a, v]) => [a, Array.isArray(v) ? v.map(fix) : fix(v)])) } : p]));
    const words = W.filter((w) => w.t >= start - 1e-6 && w.t < end - 1e-6);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]$/, '').replace(/^"/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      captionStyle: 'pop1', lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })), envParams: S.envParams,
      id: 'ms_' + S.id, title: 'Meme Street · ' + S.id, description: `lines ${S.first}-${S.last}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}
