/**
 * EPISODE · "Memes" — "In this town, every house is a meme." (23 lines, the user's narration, 63 s)
 * ---------------------------------------------------------------------------
 * Six houses on a ring around a round plaza (set `memeTown`, src/scene/memes.js; plot frame = PLOTS[k].at(lx, lz)):
 *   0 Petryk   1 six seven   2 Cold Palmer   3 Tung Tung Sahur   4 Ohio   5 Skibidi toilet
 * voice.flac = the user's voice with their meme sound over the narrator's "Petryk". Cast: library/meme_cast.js (+ petryk_cast.js).
 * One segment per house (+ the finale where every house is alive at once), so they render in parallel.
 */
import { readFileSync } from 'node:fs';
import { HUS, kid67, PALMER, ohioGuy, skibidiHead, petrykSpec } from '../../src/library/meme_cast.js';
import { PLOTS, plot as PLOT_AT } from '../../src/scene/memes.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;
const EMPH = new Set(['town', 'house', 'meme', 'only', 'petryk', 'except', 'six', 'seven', 'cold', 'palmer', 'bat', 'knocks', 'tung', 'sahur', 'ohio', 'shark', 'duck', 'bank', 'toilet', 'skibidi', 'sing', 'shower', 'normal', 'welcome', 'bro']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const abs = (t) => ({ __abs: t });
const P = Math.PI;

function segment(id, first, last, fill) {
  const S = { id, environment: 'memeTown', first, last, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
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
// plot-local helpers
const pl = PLOTS;
const A = (k, lx, lz) => pl[k].at(lx, lz);                      // world [x, z]
const L = (k, lx, ly, lz) => { const [x, z] = pl[k].at(lx, lz); return [x, ly, z]; };   // world [x, y, z]
const face = (k, dx, dz) => { const [x0, z0] = pl[k].at(0, 0), [x1, z1] = pl[k].at(dx, dz); return { x: x1, z: z1 }; };   // world point in plot coords
const hd = (k, extra = 0) => pl[k].ry + extra;                  // heading toward the plaza (+ extra)

// ─── shared casts: every house keeps its people so a house looks the same in its own segment and in the finale ───
const hus = (c, at, heading, expr = 'neutral') => { c.cast('hus', { spec: HUS, at, heading, idle: 'idle' }); c.t0('hus', 'express', expr); };

function petrykYard(c, { turnAt = Infinity, pointAt = Infinity, hushere = true } = {}) {
  const common = { count: 28, area: [-27, -64, 27, -53], face: [0, -49], spacing: 3.7, seed: 41, clear: [[0, -49, 5.2]], templates: 12, wave: 0.3 };
  if (pointAt === Infinity) c.prop('crowd', { type: 'crowd', at: [0, 0, 0], opts: { ...common, from: P, turnAt: turnAt === Infinity ? Infinity : abs(turnAt), mode: 'idle' } });
  else c.prop('crowd', { type: 'crowd', at: [0, 0, 0], opts: { ...common, from: null, mode: 'point' } });
}
function kids67(c, { startAt = 0 } = {}) {
  const spots = [[-10, 22], [-6, 25], [-1.5, 22.5], [3.5, 25], [8, 22], [12.5, 24.5]];
  spots.forEach(([lx, lz], i) => { const [x, z] = A(1, lx, lz); c.cast('kid' + i, { spec: kid67(i), at: [x, z], heading: hd(1, ((i % 3) - 1) * 0.12), idle: 'idleBouncy' }); c.t0('kid' + i, 'express', 'happy'); if (startAt !== Infinity) c.S.actions.push([startAt + i * 0.05, 'kid' + i, 'overlay', 'sixSeven']); });
}
function palmerPitch(c, { start = 'idle' } = {}) {
  const [gx, gz] = A(2, 0, 11.4);
  c.prop('goal', { type: 'soccerGoal', at: [gx, 0, gz], ry: pl[2].ry - P / 2, opts: { w: 12, h: 4.6, d: 3.2 } });
  const [bx, bz] = A(2, 0, 19.5); c.prop('ball', { type: 'soccerBall', at: [bx, 0, bz], opts: { r: 0.55 } });
  const [px, pz] = A(2, 1.5, 22.5); c.cast('palmer', { spec: PALMER, at: [px, pz], heading: hd(2, P), idle: 'idle' }); c.t0('palmer', 'express', 'determined');
  const [cx, cz] = A(2, 0, 20);
  c.fx('snow', { center: [cx, 9, cz], area: [64, 22, 54], count: 420, seed: 8, speed: 1 });
}
function tungRoof(c, knocks) {
  const [x, z] = A(3, 0, -0.5);
  c.prop('tung', { type: 'tungBat', at: [x, 12.2, z], ry: pl[3].ry, opts: { s: 1.5, knocks: knocks.map(abs) } });
}
// ═══════════════════════════════ SEGMENTS ═══════════════════════════════

export const SEGMENTS = [
  // ═══ 1–5 · HOOK + HOUSE ONE: PETRYK ═══
  segment('A_petryk', 1, 5, (c) => {
    const iP = W.filter((w) => w.line === 4).findIndex((w) => /petryk/i.test(w.w));
    hus(c, [0, 9], 0, 'determined');
    // 1 · hook: the six-seven house, then the ice stadium, then the whole ring from above
    c.shot(1, cam(L(1, 0, 9, 58), L(1, 0, 10, 50), L(1, 0, 13, 0)));
    c.shotw(1, 3, cam(L(2, 0, 8, 58), L(2, 0, 9, 50), L(2, 0, 9, -2)));
    c.shotw(1, 7, cam([0, 66, 126], [0, 46, 92], [0, 6, -20]));
    // 2 · "And I'm the only guy who lives in all of them."
    c.at(2, 0, 'hus', 'express', 'sad'); talk(c, 2, 'hus', 1.9, 0.1);
    c.shot(2, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.15, el: -0.03, dist: 9, push: 0.07 });
    c.atw(2, 4, 0.0, 'hus', 'overlay', 'shrug');
    // 3 · "Bro, welcome to my street."  (Hus stands under the MEME STREET gate, the camera looks out at him from the plaza)
    const g0 = PLOT_AT(0.5, 30), g1 = PLOT_AT(0.5, 14), g2 = PLOT_AT(0.5, 17), gt = PLOT_AT(0.5, 54);
    c.S.actions.push([T(3) - 0.05, 'hus', 'setPosition', g0.x, g0.z, g0.ry]);
    c.at(3, 0, 'hus', 'express', 'happy'); talk(c, 3, 'hus', 1.4, 0.05); c.atw(3, 1, 0, 'hus', 'overlay', 'wave');
    c.shot(3, cam([g1.x, 5.4, g1.z], [g2.x, 5.2, g2.z], [g0.x, 5.0, g0.z]));
    c.shotw(3, 4, cam([PLOT_AT(0.5, 16).x, 8.5, PLOT_AT(0.5, 16).z], [PLOT_AT(0.5, 22).x, 8.0, PLOT_AT(0.5, 22).z], [gt.x, 8, gt.z]), -0.1);
    // 4 · House one: everybody inside is named Petryk
    c.S.actions.push([T(4) - 0.05, 'hus', 'setPosition', 0, -49, 0]);
    petrykYard(c, { turnAt: TW(4, iP) });
    c.at(4, 0, 'hus', 'express', 'neutral');
    c.shot(4, cam([-32, 8.5, -20], [-24, 8.0, -26], [0, 7, -64]));
    c.shotw(4, 4, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [6, 5.2, -35], target: [0, 5.5, -54] }, to: { pos: [4, 5.0, -38], target: [0, 5.4, -54] } }, -0.2);
    c.shotw(4, iP, cam([3, 6.0, -33], [1, 5.6, -36], [0, 5.2, -52]), -0.12);
    // 5 · "Everyone. Except me."  (all the Petryks point at him)
    c.S.props.crowdPoint = { type: 'crowd', at: [0, 0, 0], opts: { count: 28, area: [-27, -64, 27, -53], face: [0, -49], spacing: 3.7, seed: 41, clear: [[0, -49, 5.2]], templates: 12, wave: 0.3, from: null, mode: 'point' }, hidden: true };
    c.S.actions.push([T(5) - 0.02, null, 'propShow', 'crowd', false]); c.S.actions.push([T(5) - 0.02, null, 'propShow', 'crowdPoint', true]);
    c.at(5, 0, 'hus', 'express', 'sad'); c.at(5, 0.1, 'hus', 'faceTo', { x: 0, z: 10 }); c.atw(5, 2, -0.1, 'hus', 'express', 'sad'); c.atw(5, 2, 0, 'hus', 'overlay', 'shrug'); talk(c, 5, 'hus', 0.5, TW(5, 2) - T(5));
    c.shot(5, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.1, el: 0.0, dist: 9, push: 0.08 });
    c.shotw(5, 1, cam([-9, 6.0, -33], [-5, 5.8, -37], [0, 5.4, -55]), -0.1);
  }),

  // ═══ 6–9 · HOUSE TWO: SIX SEVEN ═══
  segment('B_sixseven', 6, 9, (c) => {
    kids67(c, { startAt: T(8) });
    const [hx, hz] = A(1, 9, 33);
    c.cast('hus', { spec: HUS, at: [hx, hz], heading: hd(1, 0.5), idle: 'idle' }); c.t0('hus', 'express', 'neutral');
    c.shot(6, cam(L(1, 0, 9, 60), L(1, 0, 10, 52), L(1, 0, 13, 0)));
    c.at(6, 0, 'hus', 'express', 'surprise');
    c.shotw(6, 7, cam(L(1, -8, 10, 40), L(1, -8, 10.5, 35), L(1, -8, 13, 0)), -0.05);
    c.shotw(6, 8, cam(L(1, 9, 10, 40), L(1, 9, 10.5, 35), L(1, 9, 13, 0)), -0.05);
    c.at(7, 0, 'hus', 'express', 'confused'); talk(c, 7, 'hus', 1.1, 0.1); c.at(7, 0.2, 'hus', 'overlay', 'shrug');
    c.shot(7, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.3, el: -0.03, dist: 8.5, push: 0.08 });
    c.shot(8, cam(L(1, -3, 4.6, 43), L(1, 0, 4.9, 38), L(1, 0, 5.2, 24)));
    c.shotw(8, 5, cam(L(1, -2, 5.6, 40), L(1, 3, 5.8, 36), L(1, 1, 5.2, 24)), -0.1);
    c.shotw(8, 7, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: L(1, 0, 3.6, 40), target: L(1, 0, 6.2, 24) }, to: { pos: L(1, 0, 4.2, 37), target: L(1, 0, 6.4, 24) } }, -0.1);
    for (let i = 0; i < 6; i++) { c.atw(8, 5, 0.0 + i * 0.03, 'kid' + i, 'express', 'joy'); talk(c, 8, 'kid' + i, 0.9, TW(8, 5) - T(8)); }
    c.at(9, 0, 'hus', 'express', 'sad'); talk(c, 9, 'hus', 1.9, 0.1); c.atw(9, 3, 0, 'hus', 'overlay', 'headShake');
    c.shot(9, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.35, el: -0.04, dist: 8.5, push: 0.08 });
    for (let i = 0; i < 6; i++) c.at(9, 0, 'kid' + i, 'express', 'happy');
  }),

  // ═══ 10–12 · HOUSE THREE: COLD PALMER ═══
  segment('C_palmer', 10, 12, (c) => {
    palmerPitch(c);
    const [hx, hz] = A(2, -9, 36);
    c.cast('hus', { spec: HUS, at: [hx, hz], heading: hd(2, 0.2), idle: 'idle' }); c.t0('hus', 'express', 'neutral');
    c.shot(10, cam(L(2, -4, 7.5, 58), L(2, -2, 8.5, 50), L(2, 0, 9, -2)));
    c.shotw(10, 2, { type: 'push', subject: 'palmer', framing: 'cowboy', az: -0.2, el: -0.02, dist: 9.5, push: 0.06 }, -0.1);
    c.at(10, 0, 'palmer', 'express', 'determined'); c.at(10, 0.1, 'palmer', 'overlay', 'armsCross');
    // 11 · He scores (run → kick → ball into the net), then hugs himself, shivering
    c.S.actions.push([T(11) - 0.8, 'palmer', 'faceTo', { x: A(2, 0, 11)[0], z: A(2, 0, 11)[1] }]);
    c.S.actions.push([T(11) - 0.75, 'palmer', 'moveTo', [A(2, 0.45, 20.6)], { style: 'run' }]);
    c.S.actions.push([T(11) - 0.3, 'palmer', 'play', 'kick']);
    c.S.actions.push([T(11) + 0.02, null, 'propThrow', 'ball', A(2, -1.0, 9.0), { duration: 0.4, height: 1.2, bounces: 0, roll: 0.3 }]);
    c.shot(11, cam(L(2, 17, 5.2, 36), L(2, 14, 5.4, 32), L(2, -1, 3.0, 14)));
    c.shotw(11, 1, cam(L(2, 14, 4.2, 30), L(2, 9, 4.0, 22), L(2, -1, 2.6, 11)), 0.0);
    c.atw(11, 1, 0.1, 'palmer', 'express', 'joy');
    c.atw(11, 2, -0.1, 'palmer', 'faceTo', { x: A(2, 0, 60)[0], z: A(2, 0, 60)[1] });
    c.shotw(11, 2, { type: 'push', subject: 'palmer', framing: 'cowboy', az: 0.15, el: -0.02, dist: 9.5, push: 0.1 }, -0.12);
    c.atw(11, 2, 0.0, 'palmer', 'express', 'fear'); c.atw(11, 2, 0.05, 'palmer', 'play', 'coldHug', { blend: 0.15 });
    c.shotw(11, 5, cam(L(2, 7, 4.4, 33), L(2, 5, 4.6, 29), L(2, 0, 4.2, 22)), -0.1);
    // 12 · "Because it's cold. Cold Palmer."
    c.at(12, 0, 'palmer', 'express', 'fear'); c.atw(12, 3, -0.05, 'palmer', 'express', 'smug');
    c.shot(12, { type: 'push', subject: 'palmer', framing: 'cowboy', az: 0.1, el: -0.02, dist: 8.5, push: 0.1 });
    c.shotw(12, 3, { type: 'push', subject: 'palmer', framing: 'close', az: 0.12, el: 0.0, dist: 6.2, push: 0.07 }, -0.1);
  }),

  // ═══ 13–15 · HOUSE FOUR: TUNG TUNG SAHUR ═══
  segment('D_tung', 13, 15, (c) => {
    const knocks = [TW(14, 7), TW(14, 8), TW(14, 9), TW(14, 10), TW(14, 11)];
    tungRoof(c, knocks);
    const [hx, hz] = A(3, 10, 36);
    c.cast('hus', { spec: HUS, at: [hx, hz], heading: hd(3, 0.4), idle: 'idle' }); c.t0('hus', 'express', 'neutral');
    c.shot(13, cam(L(3, 0, 12, 62), L(3, 0, 14, 54), L(3, 0, 18, 0)));
    c.shotw(13, 7, cam(L(3, 0, 8, 40), L(3, 0, 12, 34), L(3, 0, 24, 0)), -0.1);
    c.at(14, 0, 'hus', 'express', 'sleepy');
    c.shot(14, cam(L(3, 0, 6.5, 30), L(3, 0, 7.2, 25), L(3, 0, 9.5, 8.4)));
    c.shotw(14, 7, cam(L(3, 14, 6, 46), L(3, 11, 8, 42), L(3, 0, 22, 0)), -0.1);
    c.shotw(14, 8, cam(L(3, -16, 10, 40), L(3, -13, 12, 36), L(3, 0, 24, 0)), -0.12);
    c.shotw(14, 10, cam(L(3, 0, 5, 36), L(3, 0, 9, 31), L(3, 0, 25, 0)), -0.06);
    c.shotw(14, 11, cam(L(3, 4, 10, 44), L(3, 2, 14, 38), L(3, 0, 26, 0)), -0.12);
    c.at(15, 0, 'hus', 'express', 'sleepy'); c.at(15, 0.1, 'hus', 'faceTo', { x: A(3, 14, 80)[0], z: A(3, 14, 80)[1] }); c.at(15, 0.1, 'hus', 'overlay', 'facepalm'); talk(c, 15, 'hus', 1.9, 0.9);
    c.shot(15, { type: 'push', subject: 'hus', framing: 'cowboy', az: -0.05, el: 0.0, dist: 8.5, push: 0.08 });
  }),

  // ═══ 16–18 · HOUSE FIVE: OHIO ═══
  segment('E_ohio', 16, 18, (c) => {
    const [hx, hz] = A(4, 8, 36);
    c.cast('hus', { spec: HUS, at: [hx, hz], heading: hd(4, 0.3), idle: 'idle' }); c.t0('hus', 'express', 'neutral');
    c.cast('ohio', { spec: ohioGuy, at: A(4, -30, 24), heading: pl[4].ry + 1.45, idle: 'idle', hidden: true });
    c.prop('shark', { type: 'landShark', at: [A(4, -23.5, 24)[0], 0, A(4, -23.5, 24)[1]], ry: pl[4].ry + 1.45, opts: { s: 1.15 }, hidden: true });
    c.S.ropes.push({ a: { who: 'ohio', slot: 'handR' }, b: { prop: 'shark', off: [0, 2.2, 3.3] }, sag: 0.09, color: 0xe94b3c, radius: 0.07 });
    const [dkx, dkz] = A(4, 13.1, 14.2);
    c.prop('duck', { type: 'bankDuck', at: [dkx, 4.4, dkz], ry: pl[4].ry, opts: { s: 1.15 } });
    c.shot(16, cam(L(4, -6, 9, 62), L(4, -3, 9.5, 52), L(4, -3, 10, 0)));
    c.shotw(16, 4, cam(L(4, -12, 6, 42), L(4, -9, 6.5, 37), L(4, -6, 10.5, 21)), -0.1);
    c.at(16, 0, 'hus', 'express', 'neutral');
    c.at(17, 0, 'hus', 'express', 'confused'); c.at(17, 0.1, 'hus', 'overlay', 'headScratch'); talk(c, 17, 'hus', 2.2, 0.5);
    c.shot(17, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.3, el: -0.02, dist: 8.5, push: 0.08 });
    c.shotw(17, 5, cam(L(4, 12, 7, 46), L(4, 9, 7.5, 42), L(4, -2, 9, 6)), -0.1);
    // 18 · a guy walks his shark. A duck runs the bank. Only in Ohio.
    const s18 = T(18) - 0.3;
    c.S.actions.push([s18, 'ohio', 'show']);
    c.S.actions.push([s18, 'ohio', 'moveTo', [A(4, -12, 23.4), A(4, 4, 23.6)], { style: 'walk' }]);
    c.S.actions.push([s18, null, 'propShow', 'shark', true]);
    const sp = (lx) => [A(4, lx, 23.6)[0], 0, A(4, lx, 23.6)[1]];
    c.S.actions.push([s18, null, 'propPath', 'shark', [[0, ...sp(-23.5)], [3.3, ...sp(-7.7)], [7.0, ...sp(10.1)]]]);
    c.at(18, 0, 'ohio', 'express', 'happy');
    c.shot(18, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: L(4, -10, 5.0, 40), target: L(4, -25.5, 3.6, 24) }, to: { pos: L(4, -8, 5.2, 38), target: L(4, -21, 3.6, 24) } });
    c.shotw(18, 4, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: L(4, -6, 3.6, 36), target: L(4, -17.5, 3.0, 24) }, to: { pos: L(4, -3, 3.8, 34), target: L(4, -14, 3.0, 24) } }, -0.1);
    c.shotw(18, 5, cam(L(4, 24, 6.4, 36), L(4, 19, 7.2, 30), L(4, 13.1, 6.8, 14.2)), -0.1);
    c.shotw(18, 10, cam(L(4, 6, 12, 56), L(4, 2, 14, 62), L(4, 0, 6, 8)), -0.1);
  }),

  // ═══ 19–21 · HOUSE SIX: SKIBIDI ═══
  segment('F_skibidi', 19, 21, (c) => {
    const [px, pz] = A(5, 0, 3.3), s = 5.2;
    c.cast('skibidi', { spec: { ...skibidiHead, headOnly: true }, at: [px, pz], heading: hd(5), idle: 'skibidiBop', lift: -9.0, scale: s, float: -30 });
    c.t0('skibidi', 'express', 'smug');
    const [hx, hz] = A(5, 14, 36);
    c.cast('hus', { spec: HUS, at: [hx, hz], heading: hd(5, 0.3), idle: 'idle' }); c.t0('hus', 'express', 'neutral');
    c.shot(19, cam(L(5, 0, 12, 60), L(5, 0, 13, 52), L(5, 0, 13, 0)));
    c.shotw(19, 4, cam(L(5, 10, 8, 36), L(5, 7, 9, 32), L(5, 0, 11, 2)), -0.1);
    c.at(19, 0, 'hus', 'express', 'surprise');
    // 20 · a head pops out and starts to sing
    const tp = T(20) + 0.45;
    c.S.actions.push([tp, 'skibidi', 'land']); c.S.actions.push([tp, 'skibidi', 'express', 'smug']);
    c.shot(20, cam(L(5, 16, 8, 42), L(5, 13, 9, 38), L(5, 0, 12, 3)));
    c.shotw(20, 4, cam(L(5, 6, 19, 40), L(5, 4, 19.5, 35), L(5, 0, 14.5, 3.3)), -0.1);
    c.shotw(20, 8, cam(L(5, 0, 16, 36), L(5, 0, 16.5, 30), L(5, 0, 15.5, 3.3)), -0.05);
    c.atw(20, 8, -0.05, 'skibidi', 'express', 'joy'); c.S.actions.push([TW(20, 8) - 0.05, 'skibidi', 'talk', 1.9, 1.3]);
    c.shotw(20, 11, cam(L(5, -9, 19, 30), L(5, 5, 18.5, 29), L(5, 0, 15.5, 3.3)), -0.1);
    c.at(20, 0, 'hus', 'express', 'shock');
    c.at(21, 0, 'hus', 'express', 'sad'); c.at(21, 0.05, 'hus', 'faceTo', { x: A(5, 0, 80)[0], z: A(5, 0, 80)[1] }); talk(c, 21, 'hus', 2.4, 0.1); c.atw(21, 3, 0, 'hus', 'overlay', 'headShake');
    c.shot(21, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.35, el: 0.0, dist: 8.5, push: 0.08 });
    c.at(21, 0, 'skibidi', 'express', 'smug');
  }),

  // ═══ 22–23 · FINALE: six houses, six memes, one normal guy ═══
  segment('G_finale', 22, 23, (c) => {
    petrykYard(c, { pointAt: 0 });
    hus(c, [0, 10], 0, 'happy');
    kids67(c, { startAt: 0 });
    palmerPitch(c); c.S.actions.push([0, 'palmer', 'play', 'coldHug']);
    tungRoof(c, [0.4, 0.9, 1.4, 1.9, 2.4, 2.9, 3.4, 3.9, 4.4, 4.9, 5.4]);
    c.cast('ohio', { spec: ohioGuy, at: A(4, -4, 23.6), heading: pl[4].ry + 1.45, idle: 'idle' });
    c.prop('shark', { type: 'landShark', at: [A(4, 0.8, 23.6)[0], 0, A(4, 0.8, 23.6)[1]], ry: pl[4].ry + 1.45, opts: { s: 1.15 } });
    c.S.ropes.push({ a: { who: 'ohio', slot: 'handR' }, b: { prop: 'shark', off: [0, 2.2, 3.3] }, sag: 0.09, color: 0xe94b3c, radius: 0.07 });
    c.prop('duck', { type: 'bankDuck', at: [A(4, 13.1, 14.2)[0], 4.4, A(4, 13.1, 14.2)[1]], ry: pl[4].ry, opts: { s: 1.15 } });
    c.cast('skibidi', { spec: { ...skibidiHead, headOnly: true }, at: A(5, 0, 3.3), heading: hd(5), idle: 'skibidiBop', lift: -9.0, scale: 5.2 });
    c.t0('skibidi', 'express', 'joy'); c.S.actions.push([0.2, 'skibidi', 'talk', 8, 1.2]);
    // 22 · the whole ring from above, orbiting down; 23 · Hus welcomes us
    c.shot(22, cam([0, 108, 96], [-30, 82, 78], [0, 2, -12], [0, 2, -14]));
    c.at(22, 0, 'hus', 'express', 'happy');
    c.shotw(22, 3, cam([0, 6.5, 6], [0, 6.5, 6], [-34, 11, -62], [34, 11, -56]), -0.05);
    c.shotw(22, 6, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.0, el: -0.03, dist: 9, push: 0.1 }, -0.1);
    c.at(23, 0, 'hus', 'express', 'joy'); talk(c, 23, 'hus', 2.0, 0.0); c.at(23, 0.3, 'hus', 'overlay', 'wave');
    c.shot(23, { type: 'push', subject: 'hus', framing: 'full', az: 0.0, el: -0.05, dist: 11, push: 0.07 });
    c.S.actions.push([T(23) - 0.05, null, 'fx', 'confetti', { center: [0, 3, 14], count: 220, duration: 4, spread: 12, height: 14 }]);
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
    const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : loc(t), ...a]);
    const props = Object.fromEntries(Object.entries(S.props).map(([k, p]) => [k, p.opts ? { ...p, opts: Object.fromEntries(Object.entries(p.opts).map(([a, v]) => [a, Array.isArray(v) ? v.map(fix) : fix(v)])) } : p]));
    const words = W.filter((w) => w.t >= start - 1e-6 && w.t < end - 1e-6);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]$/, '').replace(/^"/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      captionStyle: 'pop1', lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })), envParams: S.envParams,
      id: 'me_' + S.id, title: 'Memes · ' + S.id, description: `lines ${S.first}-${S.last}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}
