/**
 * EPISODE · "Sky League" (108 lines, the user's voice, ~100 s)
 * ---------------------------------------------------------------------------
 * In this town we play a football league between the clouds: 32 floating pitches, every pitch a country,
 * one rule (never kick the ball out). The narrator is the referee. One camera shot per voice line (cut on
 * the line's first word; align.json = forced alignment of the real audio). One SEGMENT per set; every
 * asset is from the library: src/scene/skyleague.js (sets), props_league.js (props), library/kits.js (kits).
 */
import { readFileSync } from 'node:fs';
import { playerSpec, keeperSpec, fanSpec, REFEREE, TEAMS } from '../../src/library/kits.js';
import { FRAMING, SHOT_TYPES, lensFov, lensScale } from '../../src/camera/CameraRig.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname; // the user's song, looped from 0 s, cut dead at the end
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const EMPH = new Set(['sky', 'league', 'clouds', 'thirty-two', 'thirty', 'two', 'country', 'rule', 'never', 'ever', 'sky', 'referee', 'walls', 'fences', 'gravity', 'floats', 'badly', 'falls', 'forever', 'four', 'hundred', 'cow', 'kickoff', 'brazil', 'beach', 'samba', 'dancing', 'capoeira', 'upside', 'hammock', 'never', 'wakes', 'japan', 'blossoms', 'bow', 'robot', 'sorry', 'clean', 'italy', 'colosseums', 'shakespeare', 'dramatically', 'edge', 'pasta', 'england', 'raining', 'always', 'umbrellas', 'tea', 'home', 'comes', 'argentina', 'barbecue', 'tongs', 'argument', 'wrong', 'right', 'netherlands', 'windmills', 'bike', 'bikes', 'blow', 'seven', 'egypt', 'pyramids', 'mummy', 'bandages', 'concedes', 'blinks', 'old', 'final', 'penalty', 'golden', 'trembles', 'wakes', 'kicks', 'hard', 'out', 'falls', 'gasps', 'silence', 'back', 'tonight', 'versus']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');

// ─────────────── authoring helpers ───────────────
function segment(id, environment, first, last, fill) {
  const S = { id, environment, first, last, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const c = {
    S,
    cast: (k, spec) => { S.cast[k] = spec; },
    prop: (k, spec) => { S.props[k] = spec; },
    at: (n, dt, who, verb, ...args) => S.actions.push([T(n) + dt, who, verb, ...args]),
    t0: (who, verb, ...args) => S.actions.push([-1, who, verb, ...args]),
    shot: (n, spec) => S.shots.push({ line: n, t: T(n), ...spec }),
    enter: (n, dt, k, spec) => { S.cast[k] = { ...spec, hidden: true }; S.actions.push([T(n) + dt, k, 'show']); },
  };
  fill(c); return S;
}
const P = Math.PI;
/** a player in a national kit: floats a little (gravity quit last spring) */
const pl = (c, k, team, n, at, heading = 0, float = 1.3, extra = {}) => c.cast(k, { spec: playerSpec(team, n), at, heading, float, ...extra });
const gk = (c, k, team, at, heading = 0, float = 1, extra = {}) => c.cast(k, { spec: keeperSpec(team), at, heading, float, ...extra });
const ref = (c, at = [2, -3], heading = 0.3, float = 3.4) => { c.cast('ref', { spec: REFEREE, at, heading, float }); c.t0('ref', 'express', 'smug'); };
const ball = (c, k = 'ball', at = [0, 0], opts = {}) => c.prop(k, { type: opts.golden ? 'goldenBall' : 'soccerBall', at, bob: [0.25, 0.25, 0] });
/** the ref talks the line */
const say = (c, n, dt = 0, d) => c.at(n, dt, 'ref', 'talk', d ?? 1.2);
/** a kick: run-up from `from`, kick, ball thrown to `to` (propThrow 0.3 s after the kick starts) */
function kick(c, n, dt, who, from, ballKey, to, o = {}) {
  const d = o.dir ?? [1, 0];
  c.at(n, dt, who, 'setPosition', from[0], from[1], o.heading ?? Math.atan2(d[0], d[1]));
  c.at(n, dt, who, 'moveTo', [[from[0] + d[0] * (o.run ?? 5), from[1] + d[1] * (o.run ?? 5)]], { style: 'run' });
  if (o.setBall !== false) c.at(n, dt, null, 'propSet', ballKey, [from[0] + d[0] * ((o.run ?? 5) + 1.35), from[1] + d[1] * ((o.run ?? 5) + 1.35)]);
  c.at(n, dt + 0.95, who, 'play', 'kick');
  c.at(n, dt + 1.25, null, 'propThrow', ballKey, to, { duration: o.duration ?? 0.8, height: o.height ?? 2.6, bounces: o.bounces ?? 0, roll: 0.4 });
}

// ═══════════════════════════════ SEGMENTS ═══════════════════════════════
export const SEGMENTS = [
  // ═══ 1–10 · HOOK · the round island IS the stadium (see episodes/sky-hook): hero frame, fly-over, the referee, the kick, the city far below ═══
  segment('A_hook', 'skyIsland', 1, 10, (c) => {
    const RX = 50, RZ = 250, keep = (spec) => ({ keep: true, ...spec });
    c.cast('ref', { spec: REFEREE, at: [RX, RZ], heading: 0, float: 3.4 }); c.t0('ref', 'express', 'smug');
    c.prop('ball', { type: 'soccerBall', at: [RX + 3, RZ + 3], bob: [0.25, 0.25, 0] });
    for (const n of [6, 7, 8, 9, 10]) c.at(n, 0, 'ref', 'talk', n === 8 ? 0.6 : n === 7 ? 1.3 : 1.6);
    c.shot(1, keep({ hook: true, type: 'static', framing: 'extremeWide', ease: 'camera', trim: [0, 0], handheld: 0.004, from: { pos: [30, 120, 330], target: [30, 0, 170] }, to: { pos: [0, 330, 720], target: [0, -60, 40] } }));
    c.shot(2, keep({ type: 'static', framing: 'extremeWide', ease: 'linear', trim: [0, 0], handheld: 0.004, from: { pos: [-190, 20, 250], target: [-70, 1, 250] }, to: { pos: [110, 20, 250], target: [230, 1, 250] } }));
    c.shot(3, keep({ type: 'crane', subject: [0, -150, 40], framing: 'extremeWide', az: 0.9, el: -0.12, dist: 520, rise: 0.5, orbit: -0.55, push: 0.12 }));
    c.shot(4, keep({ type: 'push', subject: [0, 10, 20], framing: 'extremeWide', az: 0.0, el: 0.85, dist: 380, push: 0.08 }));
    c.shot(5, keep({ type: 'static', framing: 'wide', ease: 'linear', trim: [0, 0], handheld: 0.004, from: { pos: [-210, 12, 330], target: [-200, 40, 300] }, to: { pos: [-80, 12, 330], target: [-70, 46, 300] } }));   // every pitch is a country: the giant flags, no people
    c.shot(6, keep({ type: 'static', subject: 'ref', framing: 'wide', az: 0.0, el: -0.22, dist: 15 }));
    c.cast('kicker', { spec: playerSpec('brazil', 7), at: [RX, 340], heading: 0, float: 1.0 });
    c.prop('ball2', { type: 'soccerBall', at: [RX, 347.6] });
    c.at(7, 0.0, 'kicker', 'setPosition', RX, 340, 0); c.at(7, 0.0, null, 'propSet', 'ball2', [RX, 347.6]);
    c.at(7, 0.05, 'kicker', 'moveTo', [[RX, 345.6]], { style: 'run' }); c.at(7, 0.5, 'kicker', 'play', 'kick');
    c.at(7, 0.8, null, 'propPath', 'ball2', [[0, RX, 0.8, 347.6], [0.5, RX, 16, 368], [1.0, RX, 44, 396], [1.7, RX, 56, 436], [2.6, RX, 42, 490], [4.2, RX, -260, 600]]);
    c.S.envParams = { ballsFrom: T(7) + 1.5, cityFrom: T(9) - 0.05, cityTo: T(10) };
    c.shot(7, keep({ type: 'truck', subject: 'kicker', framing: 'full', az: P - 0.5, el: 0.1, dist: 15, truck: 0.08 }));
    c.shot(8, keep({ type: 'static', subject: 'ref', framing: 'cowboy', az: 0.0, el: 0.0, dist: 9 })); c.at(8, 0, 'ref', 'express', 'determined');
    c.shot(9, keep({ near: 60, type: 'push', subject: [0, -1130, 2000], framing: 'extremeWide', az: P, el: 0.75, dist: 1500, push: 0.06 }));
    c.shot(10, keep({ type: 'static', subject: 'ref', framing: 'cowboy', az: -0.15, el: -0.12, dist: 8 })); c.at(10, 0.0, 'ref', 'express', 'smug');
  }),

  // ═══ 11–24 · WELCOME TO THE SKY LEAGUE: no walls, the ball falls forever, the cow kept it ═══
  segment('C_league', 'isLeague', 11, 24, (c) => {
    ref(c, [-4, 4], 0.4, 3.0);
    pl(c, 'br1', 'brazil', 7, [-14, 3], P / 2, 1.0); pl(c, 'br2', 'brazil', 10, [-10, -4], P / 2, 2.2);
    pl(c, 'jp1', 'japan', 11, [12, 4], -P / 2, 1.8); pl(c, 'jp2', 'japan', 7, [16, -3], -P / 2, 0.8);
    gk(c, 'jpk', 'japan', [27.5, 0], -P / 2, 1.0);
    ball(c, 'ball', [0, 1.5]);
    // the lost balls sleeping in the clouds OUTSIDE the stadium rim (the plot is at the front: rim at z ≈ 160); the cow that kept one
    for (let i = 0; i < 9; i++) c.prop('lost' + i, { type: 'soccerBall', at: [-60 + i * 14 + (i % 3) * 3, -30 - (i % 4) * 9, 196 + (i % 5) * 12], bob: [0.6, 0.12, i], opts: { r: 3 } });
    c.prop('cowCloud', { type: 'cloud', at: [14, -52, 238], opts: { size: 12, seed: 5, kind: 'cumulus' } });
    c.prop('cow', { type: 'cow', at: [14, -33, 238], ry: 0.4, bob: [0.5, 0.18, 0], opts: {} });
    c.prop('cowBall', { type: 'soccerBall', at: [15.2, -31.2, 239.8], bob: [0.5, 0.18, 0.6], opts: { r: 1.1 } });
    c.S.envParams = { ballsFrom: T(18) + 1.0 };
    c.prop('kball', { type: 'soccerBall', at: [-12.65, 0.55, 3], hidden: true });
    c.at(11, 0, null, 'fx', 'confetti', { center: [0, 4, -4], count: 220, start: T(11), duration: 4 });
    say(c, 11, 0, 1.4); c.at(11, 0, 'ref', 'express', 'joy'); c.at(11, 0.1, 'ref', 'overlay', 'cheer');
    c.shot(11, { type: 'static', subject: [0, 10, -12], framing: 'wide', az: 0.1, el: -0.3, dist: 44 });
    c.shot(12, { type: 'truck', subject: [-24, 1, 14], framing: 'wide', az: 0.9, el: 0.05, dist: 38, truck: -0.06 });
    c.shot(13, { type: 'static', subject: [30, -1, 22], framing: 'wide', az: 1.35, el: 0.1, dist: 36 });
    c.at(14, 0, 'ref', 'overlay', 'shrug'); c.at(14, 0, 'ref', 'express', 'smug'); say(c, 14, 0, 1.2);
    c.shot(14, { type: 'static', subject: 'ref', framing: 'full', az: 0.3, el: -0.1 });
    c.shot(15, { type: 'static', subject: 'ball', framing: 'close', az: 0.35, el: -0.05 });
    c.at(16, 0, 'br2', 'play', 'jump'); c.at(16, 0.2, 'br1', 'play', 'jump'); c.at(16, 0.1, 'jp1', 'play', 'jump');
    c.shot(16, { type: 'static', subject: [-2, 2, 0], framing: 'wide', az: 0.12, el: -0.05, dist: 26 });
    c.at(17, 0, 'ref', 'express', 'confused'); c.at(17, 0.1, 'ref', 'overlay', 'panicArms'); say(c, 17, 0, 1.2);
    c.at(17, 0.2, 'ref', 'moveTo', [[-6, 7]], { style: 'walk' });
    c.shot(17, { type: 'static', subject: 'ref', framing: 'full', az: -0.35, el: -0.14 });
    // 18–19: the kick that falls (recipe ballFallsOffEdge)
    c.at(18, -0.05, null, 'propShow', 'kball', false);
    c.at(18, -0.5, 'br1', 'setPosition', 10, 12, 0); c.at(18, -0.5, 'br1', 'moveTo', [[10, 17]], { style: 'run' });
    c.at(18, -0.5, null, 'propSet', 'ball', [10, 18.35]); c.at(18, 0.45, 'br1', 'play', 'kick');
    c.at(18, 1.2, 'br1', 'express', 'fear'); c.at(18, 1.2, 'br1', 'lookAt', [11, 40, 110]);
    // over the walls, the stands and the roof, out of the stadium, and down for ever
    c.at(18, 0.55, null, 'propPath', 'ball', [[0, 10, 0.8, 18.35], [0.7, 10.5, 20, 52], [1.5, 11, 52, 100], [2.3, 11, 72, 160], [3.2, 12, 56, 230], [4.6, 12, -200, 310], [7, 12, -900, 420]]);
    c.shot(18, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-4, 2.5, 3], target: [10, 4, 20] }, to: { pos: [-2, 7, 12], target: [11, 38, 100] } });
    c.shot(20, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-30, 44, 176], target: [0, -22, 330] }, to: { pos: [14, 40, 180], target: [10, -30, 330] } });
    c.shot(21, { type: 'static', subject: 'cow', framing: 'full', az: 0.5, el: 0.12, dist: 9 });
    c.shot(22, { type: 'static', subject: 'cowBall', framing: 'close', az: 0.35, el: 0.05, dist: 5 });
    c.at(23, 0, 'br1', 'express', 'happy'); c.at(23, 0.1, 'jp2', 'express', 'happy');
    for (const [p, h] of [['br1', 'handR'], ['jp2', 'handL']]) { c.prop('spare' + p, { type: 'soccerBall', at: [0, 0, 0], opts: { r: 0.45 } }); c.t0(p, 'hold', 'spare' + p, h, [0, -0.2, 0.25]); }
    // guest stars with spare balls, backs to the camera so their names read
    [['spain', 19, -9], ['spain', 8, -4.5], ['portugal', 7, 0], ['france', 9, 4.5], ['norway', 9, 9]].forEach(([t, n, x], i) => {
      c.enter(23, -0.1, 'gs' + i, { spec: playerSpec(t, n), at: [x, -7.5], heading: P, float: 1.0 + (i % 2) * 0.4 });
      c.prop('gsb' + i, { type: 'soccerBall', at: [0, 0, 0], opts: { r: 0.45 }, hidden: true }); c.t0('gs' + i, 'hold', 'gsb' + i, 'handR', [0, -0.2, 0.25]); c.at(23, -0.1, null, 'propShow', 'gsb' + i, true);
    });
    c.shot(23, { type: 'static', subject: [-2, 2, 2], framing: 'wide', az: -0.25, el: -0.2, dist: 26 });
    c.at(24, 0, 'ref', 'express', 'determined'); c.at(24, 0.1, 'ref', 'overlay', 'point', { hold: 0.7 });
    c.shot(24, { type: 'static', subject: [0, 2, 0], framing: 'wide', az: 0.0, el: -0.28, dist: 30 });
  }),

  // ═══ 25–34 · BRAZIL · beach, samba, capoeira, sleeping keeper ═══
  segment('D_brazil', 'isBrazil', 25, 34, (c) => {
    ref(c, [-1, 3], 0.2, 3.0);
    for (const [i, x] of [[0, -8], [1, -5.4], [2, -2.8]]) { c.cast('dr' + i, { spec: fanSpec('brazil', i), at: [x, 15.5], heading: 0.15 * (i - 1), float: 0.6, idle: 'idleBouncy' }); c.t0('dr' + i, 'express', 'joy'); }
    pl(c, 'b9', 'brazil', 7, [8, 2], P / 2, 1.2, { idle: 'idleBouncy' }); pl(c, 'b10', 'brazil', 10, [-5, -3], P / 2, 1.6, { idle: 'idleBouncy' });
    pl(c, 'kid', 'brazil', 7, [12.4, 30.5], P, 0.8); pl(c, 'it9', 'italy', 9, [8, 6], 0, 1.2);
    gk(c, 'bk', 'brazil', [-37.5, 9], P / 2, 2.8, { idle: 'sit' }); c.t0('bk', 'express', 'sleepy'); c.t0('bk', 'lookAt', [-20, 3, 14]);
    gk(c, 'itk', 'italy', [27.6, 0], -P / 2, 1.0);
    ball(c, 'ball', [8, 11.4]);
    c.shot(25, { type: 'static', subject: [0, 3, -4], framing: 'extremeWide', az: 0.42, el: 0.06, dist: 52 });
    c.shot(26, { type: 'truck', subject: [-2, 1, 24], framing: 'wide', az: -0.05, el: 0.05, dist: 38, truck: 0.06 });
    c.at(27, 0, 'dr0', 'overlay', 'clap'); c.at(27, 0.4, 'dr1', 'overlay', 'clap'); c.at(27, 0.2, 'dr2', 'overlay', 'clap');
    c.shot(27, { type: 'static', subject: [-5, 1, 15.5], framing: 'wide', az: 0.2, el: -0.1, dist: 20 });
    for (const k of ['dr0', 'dr1', 'dr2']) { c.at(28, 0, k, 'express', 'confused'); c.at(28, 0.2, k, 'overlay', 'shrug'); }
    c.shot(28, { type: 'static', subject: [-5, 1, 15.5], framing: 'wide', az: 0.45, el: -0.15, dist: 16 });
    c.at(29, 0, 'ref', 'express', 'confused'); say(c, 29, 0, 1.0); c.at(29, 0.3, 'it9', 'express', 'angry');
    c.at(29, 0.2, 'b9', 'express', 'joy'); c.at(29, 0.3, 'b10', 'express', 'joy');
    c.shot(29, { type: 'static', subject: [2, 2, 1], framing: 'wide', az: 0.2, el: -0.18, dist: 24 });
    kick(c, 30, -0.6, 'it9', [8, 6], 'ball', [13, 0, 31.5], { dir: [0, 1], run: 4, duration: 1.0, height: 3.2 });
    c.at(31, 0.2, 'kid', 'express', 'determined'); c.at(31, 0.3, 'kid', 'play', 'jump');
    c.shot(31, { type: 'static', subject: [12, 2, 28], framing: 'wide', az: 0.5, el: 0.04, dist: 26 });
    c.at(32, 0.0, 'kid', 'play', 'kick'); c.at(32, 0.25, null, 'propThrow', 'ball', [7, 0.5, 8], { duration: 0.9, height: 4.2, bounces: 1 });
    c.shot(32, { type: 'dutchPush', subject: 'kid', framing: 'full', az: 0.3, el: 0.0, push: 0, roll: P, dist: 12 });
    c.shot(33, { type: 'static', subject: 'bk', framing: 'full', az: 0.7, el: 0.05, dist: 11 });
    c.at(34, 0, 'b9', 'play', 'cheer'); c.at(34, 0.15, 'b10', 'play', 'cheer'); c.at(34, 0.1, null, 'fx', 'confetti', { center: [8, 3, 6], start: T(34), duration: 4, colors: [0xffd51a, 0x0a8f3c, 0x1b4fb3, 0xffffff] });
    c.shot(34, { type: 'static', subject: [8, 2, 6], framing: 'wide', az: 0.15, el: -0.3, dist: 30 });
  }),

  // ═══ 35–44 · JAPAN · sakura, bowing, the robot ball, cleaning the clouds ═══
  segment('E_japan', 'isJapan', 35, 44, (c) => {
    ref(c, [-1, 5], 0.2, 3.0);
    pl(c, 'j11', 'japan', 11, [-4, 2], P / 2, 1.2); pl(c, 'j7', 'japan', 7, [-9, -3], P / 2, 1.4); pl(c, 'j10', 'japan', 10, [-2, -5], P / 2, 1.0);
    pl(c, 'i9', 'italy', 9, [4, 2], -P / 2, 1.2); pl(c, 'i10', 'italy', 10, [8, -3], -P / 2, 1.0);
    gk(c, 'jk', 'japan', [27.6, 0], -P / 2, 1.0);
    c.prop('ball', { type: 'robotBall', at: [-4, 20], bob: [0.3, 0.3, 0] });
    for (let i = 0; i < 3; i++) c.prop('broom' + i, { type: 'leafBlower', at: [0, 0, 0], hidden: true });
    c.shot(35, { type: 'static', subject: [0, 4, -2], framing: 'extremeWide', az: -0.3, el: 0.05, dist: 52 });
    c.shot(37, { type: 'static', subject: [0, 2, 0], framing: 'wide', az: 0.2, el: 0.0, dist: 26 });
    for (const [p, dt] of [['j11', 0.1], ['i9', 0.15]]) { c.at(37, dt, p, 'overlay', 'nod', { hold: 0.7 }); c.at(37, dt, p, 'express', 'happy'); }
    c.at(37, 0.9, 'j11', 'play', 'kick');
    c.at(38, 0, 'i9', 'express', 'sad'); c.at(38, 0, 'j11', 'express', 'happy');
    c.shot(39, { type: 'static', subject: 'ball', framing: 'close', az: 0.4, el: -0.05, dist: 6 });
    kick(c, 40, -0.4, 'j11', [-4, 12], 'ball', [10, 3, 41], { dir: [0, 1], run: 5, duration: 0.9, height: 3.2 });
    c.at(40, 1.75, null, 'propPath', 'ball', [[0, 10, 3, 41], [0.9, 8, 6, 29], [1.9, 3, 0.8, 12]]);
    c.shot(40, { type: 'static', subject: [8, 3, 28], framing: 'wide', az: -0.9, el: 0.05, dist: 34 });
    c.at(41, 0, 'j11', 'overlay', 'nod', { hold: 0.8 }); c.at(41, 0, 'j11', 'express', 'sad');
    c.shot(41, { type: 'static', subject: 'j11', framing: 'full', az: 0.4, el: -0.05, dist: 12 });
    for (const [p, dt] of [['j11', 0], ['j7', 0.15], ['j10', 0.3], ['i9', 0.1], ['i10', 0.25]]) { c.at(42, dt, p, 'overlay', 'nod', { hold: 0.5 }); c.at(42, dt, p, 'express', 'sad'); c.at(42, 0.45 + dt, p, 'overlay', 'nod', { hold: 0.3 }); }
    c.shot(42, { type: 'static', subject: [-1, 2, -1], framing: 'wide', az: 0.15, el: -0.1, dist: 24 });
    c.at(43, 0, 'j7', 'express', 'determined'); c.at(43, 0.2, 'j10', 'express', 'determined');
    c.at(43, 0, 'j7', 'hold', 'broom0', 'handR'); c.at(43, 0, null, 'propShow', 'broom0'); c.at(43, 0, 'j10', 'hold', 'broom1', 'handR'); c.at(43, 0, null, 'propShow', 'broom1');
    c.shot(43, { type: 'static', subject: [-5, 2, -3], framing: 'wide', az: 0.3, el: 0.0, dist: 22 });
    c.at(44, 0, 'j7', 'moveTo', [[0, 22]], { style: 'walk' }); c.at(44, 0.2, 'j10', 'moveTo', [[4, 21]], { style: 'walk' });
    c.shot(44, { type: 'static', subject: [2, -4, 24], framing: 'wide', az: 0.4, el: 0.28, dist: 34 });
  }),

  // ═══ 45–54 · ITALY · Colosseum stands, the dramatic fall, pasta ═══
  segment('F_italy', 'isItaly', 45, 54, (c) => {
    ref(c, [3, 4], -0.2, 3.0);
    pl(c, 'z9', 'italy', 9, [-3, 1], P / 2, 1.2); pl(c, 'z10', 'italy', 10, [-9, -4], P / 2, 1.0);
    pl(c, 'e9', 'england', 9, [2, -1], -P / 2, 1.2); pl(c, 'e10', 'england', 5, [8, 4], -P / 2, 1.0);
    gk(c, 'zk', 'italy', [-27.6, 0], P / 2, 1.0);
    c.cast('coach', { spec: { ...fanSpec('italy', 2), id: 'coach' }, at: [-6, 17], heading: 0.2, float: 0.8 });
    ball(c, 'ball', [0.5, 1.6]);
    c.shot(45, { type: 'static', subject: [0, 6, -8], framing: 'extremeWide', az: 0.0, el: -0.1, dist: 56 });
    c.shot(46, { type: 'static', subject: [0, 10, -28], framing: 'wide', az: 0.15, el: -0.3, dist: 48 });
    c.at(47, 0, 'z9', 'express', 'determined'); c.at(47, 0.1, 'e9', 'express', 'determined');
    c.shot(47, { type: 'static', subject: [-0.5, 2, 0], framing: 'wide', az: 0.35, el: -0.05, dist: 20 });
    c.at(49, -0.5, 'e9', 'play', 'kick');
    c.at(49, 0, 'z9', 'play', 'fallSit'); c.at(49, 0.0, 'z9', 'express', 'shock'); c.at(49, 0.1, 'z9', 'overlay', 'panicArms');
    c.shot(49, { type: 'static', subject: 'z9', framing: 'full', az: 0.5, el: 0.0, dist: 12 });
    c.at(50, 0, 'z9', 'moveTo', [[-3, 20]], { style: 'walk' }); c.at(50, 0.0, 'z9', 'express', 'fear');
    c.shot(50, { type: 'static', subject: [-3, -3, 21], framing: 'wide', az: 0.45, el: 0.2, dist: 26 });
    c.at(51, 0, 'z9', 'moveTo', [[-3, 3]], { style: 'walk' }); c.at(51, 0.1, 'z9', 'express', 'smug'); c.at(51, 0.5, 'z9', 'overlay', 'wave');
    c.shot(51, { type: 'static', subject: [-3, 2, 12], framing: 'wide', az: 0.5, el: 0.0, dist: 24 });
    c.at(52, 0, 'coach', 'overlay', 'wave'); c.at(52, 0.3, 'coach', 'play', 'cheer'); c.at(52, 0, 'coach', 'express', 'angry');
    c.shot(52, { type: 'static', subject: 'coach', framing: 'full', az: 0.3, el: -0.15, dist: 12 });
    c.at(53, 0, 'ref', 'express', 'confused'); c.at(53, 0.1, 'ref', 'overlay', 'shrug');
    c.prop('pastaA', { type: 'pasta', at: [-3, 0.2, 22], opts: {} });
    c.shot(54, { type: 'static', subject: 'pastaA', framing: 'close', az: 0.3, el: 0.08, dist: 6 });
  }),

  // ═══ 55–64 · ENGLAND · private rain cloud, umbrellas, tea, "it's coming home" ═══
  segment('G_england', 'isEngland', 55, 64, (c) => {
    ref(c, [3, 4], -0.2, 3.0);
    pl(c, 'n9', 'england', 9, [-4, 2], P / 2, 1.1); pl(c, 'n10', 'england', 5, [-8, -4], P / 2, 1.0); pl(c, 'a9', 'argentina', 9, [3, 0], -P / 2, 1.2);
    gk(c, 'nk', 'england', [-27.6, 0], P / 2, 1.0);
    for (let i = 0; i < 4; i++) { c.cast('fan' + i, { spec: fanSpec('england', i), at: [-12 + i * 6, 25], heading: 0, float: 0 }); c.prop('umb' + i, { type: 'umbrella', at: [0, 0, 0], opts: { color: [0xd8202e, 0x14234d, 0xffffff, 0xd8202e][i], s: 1.6 } }); c.t0('fan' + i, 'hold', 'umb' + i, 'handR', [0, -0.3, 0.1]); c.t0('fan' + i, 'express', 'sad'); c.t0('fan' + i, 'lookAt', [(i - 1.5) * 4, 14, 0]); }
    c.prop('privCloud', { type: 'rainCloud', at: [-4, 17, 2], opts: { size: 6, fall: 17, seed: 8 } });
    c.prop('ball', { type: 'soccerBall', at: [-1.5, 1.6] });
    c.prop('fball', { type: 'soccerBall', at: [-4, 30, 24], hidden: true });
    c.at(55, 0, null, 'propPath', 'privCloud', [[0, -4, 17, 2], [4, 4, 16, 1], [8, -4, 17, 2], [12, 4, 16, 1]]);
    c.shot(55, { type: 'static', subject: [-2, 9, -2], framing: 'extremeWide', az: 0.2, el: 0.02, dist: 54 });
    c.at(56, 0, 'n9', 'express', 'sad'); c.at(56, 0.1, 'a9', 'express', 'sad'); say(c, 56, 0, 0.8); c.at(56, 0, 'ref', 'express', 'sad');
    c.shot(56, { type: 'static', subject: [-2, 3, 0], framing: 'wide', az: 0.3, el: -0.2, dist: 24 });
    c.shot(57, { type: 'static', subject: 'privCloud', framing: 'wide', az: 0.4, el: -0.4, dist: 28 });
    c.at(58, 0, 'fan0', 'express', 'determined'); c.at(58, 0.2, 'fan2', 'express', 'determined');
    c.shot(58, { type: 'static', subject: [-3, 2, 25], framing: 'wide', az: 0.15, el: -0.12, dist: 22 });
    c.at(59, 0, null, 'propShow', 'fball'); c.at(59, 0, null, 'propPath', 'fball', [[0, -4, 30, 24], [0.9, -4, 6, 25], [1.2, -3, 4.5, 25.2]]);
    c.at(59, 0.8, 'fan1', 'play', 'jump'); c.at(59, 0.8, 'fan1', 'express', 'joy');
    c.shot(59, { type: 'static', subject: [-4, 3, 25], framing: 'wide', az: 0.2, el: -0.1, dist: 20 });
    c.shot(60, { type: 'static', subject: [-2, 1, 2], framing: 'wide', az: 0.3, el: 0.0, dist: 22 });
    for (const p of ['n9', 'n10', 'a9', 'ref']) c.at(61, 0, p, 'express', 'neutral');
    c.shot(61, { type: 'static', subject: [-2, 2, 1], framing: 'wide', az: -0.2, el: -0.15, dist: 26 });
    c.at(62, 0, 'ref', 'express', 'joy'); c.at(62, 0.1, 'ref', 'overlay', 'cheer'); say(c, 62, 0, 0.9);
    c.shot(62, { type: 'static', subject: 'ref', framing: 'full', az: 0.3, el: -0.2, dist: 11 });
    c.at(63, 0, 'ref', 'express', 'smug'); say(c, 63, 0, 1.1);
    c.shot(63, { type: 'static', subject: [-2, 4, 2], framing: 'wide', az: 0.5, el: -0.25, dist: 34 });
    c.at(64, 0, 'n9', 'express', 'sad'); c.at(64, 0.1, 'n10', 'overlay', 'shrug');
    c.shot(64, { type: 'static', subject: 'n9', framing: 'full', az: 0.35, el: -0.05, dist: 12 });
  }),

  // ═══ 65–72 · ARGENTINA · asado, grandpa with tongs, arguments ═══
  segment('H_argentina', 'isArgentina', 65, 72, (c) => {
    ref(c, [4, 6], -0.3, 3.0);
    pl(c, 'g10', 'argentina', 10, [-3, 2], P / 2, 1.1); pl(c, 'g9', 'argentina', 9, [-8, -3], P / 2, 1.0); pl(c, 'n9', 'netherlands', 9, [4, 0], -P / 2, 1.2);
    c.cast('gpa', { spec: { ...fanSpec('argentina', 1), id: 'gpa', colors: { hair: 0xf1f1f4, shirt: 0xf3efe6, sleeve: 0xf3efe6, pants: 0x34384a } }, at: [0, 22.5], heading: 0, float: 0 });
    c.prop('tongs', { type: 'scissors', at: [0, 0, 0] }); c.t0('gpa', 'hold', 'tongs', 'handR', [0, -0.15, 0.1], [P, 0, 0]);
    c.prop('ball', { type: 'soccerBall', at: [-4, 9.4] });
    c.shot(65, { type: 'static', subject: [0, 4, -2], framing: 'extremeWide', az: -0.3, el: 0.04, dist: 54 });
    c.shot(66, { type: 'static', subject: [-18, 2, 25], framing: 'wide', az: -0.2, el: 0.0, dist: 24 });
    c.at(67, 0, 'gpa', 'express', 'happy'); c.at(67, 0.2, 'gpa', 'lookAt', [0, 1.6, 2]);
    c.shot(67, { type: 'static', subject: 'gpa', framing: 'full', az: 0.3, el: -0.05, dist: 11 });
    kick(c, 68, -0.5, 'g10', [-4, 4], 'ball', [-0.3, 2, 22.6], { dir: [0, 1], run: 4, duration: 1.1, height: 4.2 });
    c.at(69, 0.1, 'gpa', 'play', 'jump'); c.at(69, 0.1, 'gpa', 'express', 'joy'); c.at(69, 0.4, 'gpa', 'overlay', 'cheer');
    c.shot(69, { type: 'static', subject: [-1, 3, 23], framing: 'wide', az: 0.25, el: -0.05, dist: 18 });
    c.at(70, 0, 'g10', 'express', 'angry'); c.at(70, 0, 'n9', 'express', 'angry'); c.at(70, 0.2, 'g10', 'overlay', 'point', { hold: 0.9 }); c.at(70, 0.5, 'n9', 'overlay', 'panicArms'); c.at(70, 0.5, 'g9', 'overlay', 'shrug');
    c.shot(70, { type: 'static', subject: [-2, 2, 0], framing: 'wide', az: 0.3, el: -0.12, dist: 20 });
    c.at(71, 0, 'ref', 'express', 'sad'); c.at(71, 0.05, 'ref', 'overlay', 'shrug');
    c.shot(71, { type: 'static', subject: 'ref', framing: 'full', az: 0.3, el: -0.1, dist: 11 });
    c.at(72, 0, 'g9', 'express', 'smug'); c.at(72, 0.1, 'g10', 'express', 'smug');
    c.shot(72, { type: 'static', subject: 'g10', framing: 'full', az: -1.45, el: -0.04, dist: 10 });   // MESSI 10 from behind
  }),

  // ═══ 73–79 · NETHERLANDS · windmills, bikes, the tall ones ═══
  segment('I_netherlands', 'isNetherlands', 73, 79, (c) => {
    ref(c, [3, 5], -0.2, 3.0);
    pl(c, 'o9', 'netherlands', 9, [-4, 2], P / 2, 1.3); pl(c, 'o10', 'netherlands', 10, [-9, -3], P / 2, 1.0); pl(c, 'o7', 'netherlands', 7, [-6, 6], P / 2, 1.0); pl(c, 'e9', 'england', 9, [4, 0], -P / 2, 1.2);
    for (let i = 0; i < 3; i++) c.prop('bike' + i, { type: 'bicycle', at: [-16 + i * 4, 3 + i * 0.4, 14 - i], ry: 0.5, bob: [0.5, 0.2, i] });
    c.prop('ball', { type: 'soccerBall', at: [10, 17.4] });
    c.shot(73, { type: 'static', subject: [0, 8, -10], framing: 'extremeWide', az: 0.25, el: -0.05, dist: 58 });
    c.shot(74, { type: 'static', subject: [30, 12, -42], framing: 'wide', az: 0.35, el: -0.28, dist: 60 });
    c.at(75, 0, 'o9', 'express', 'happy'); c.at(75, 0.05, 'o10', 'express', 'happy'); c.at(75, 0, 'o9', 'moveTo', [[-4, 14]], { style: 'walk' });
    c.shot(75, { type: 'static', subject: [-8, 3, 12], framing: 'wide', az: 0.3, el: -0.05, dist: 26 });
    c.shot(76, { type: 'static', subject: 'bike1', framing: 'full', az: 0.5, el: 0.0, dist: 12 });
    kick(c, 77, -0.6, 'o9', [10, 12], 'ball', [24, 4, 42], { dir: [0, 1], run: 5, duration: 1.0, height: 3.4 });
    c.at(78, 0.0, null, 'fx', 'leaves', { center: [20, 8, 30], area: [50, 18, 30], count: 220, seed: 9 });
    c.at(78, 0.1, null, 'propPath', 'ball', [[0, 24, 4, 42], [0.7, 18, 7, 30], [1.6, 6, 3, 14], [2.2, 2, 0.55, 8]]);
    c.shot(78, { type: 'static', subject: [26, 6, 30], framing: 'wide', az: 0.95, el: 0.04, dist: 34 });
    c.at(79, 0, 'o9', 'express', 'smug'); c.at(79, 0.1, 'o10', 'express', 'smug'); c.at(79, 0, 'e9', 'express', 'shock');
    c.shot(79, { type: 'static', between: ['o9', 'e9'], framing: 'full', az: 0.2, el: -0.2, dist: 14 });
  }),

  // ═══ 80–88 · EGYPT · pyramids, the mummy goalkeeper ═══
  segment('J_egypt', 'isEgypt', 80, 88, (c) => {
    ref(c, [-5, 5], 0.3, 3.0);
    pl(c, 'h9', 'egypt', 9, [-3, 2], P / 2, 1.2); pl(c, 'h10', 'egypt', 11, [-9, -3], P / 2, 1.0); pl(c, 'i9', 'italy', 9, [3, 1], -P / 2, 1.2);
    const MUMMY = { id: 'mummy', name: 'Mummy GK', hair: 'cap', accessories: [], colors: { skin: 0xe8dcc0, hair: 0xe8dcc0, shirt: 0xe8dcc0, sleeve: 0xe8dcc0, cuff: 0xd6c8a4, inner: 0xd6c8a4, pants: 0xe8dcc0, pantsLower: 0xd6c8a4, shoes: 0xd6c8a4, gloves: 0xe8dcc0 }, preset: 'milo' };
    c.cast('mummy', { spec: { ...keeperSpec('egypt'), ...MUMMY, colors: MUMMY.colors, kit: { trim: 0xc2b48c, number: null } }, at: [27.8, 0], heading: -P / 2, float: 1.0 });
    c.t0('mummy', 'express', 'neutral'); c.t0('mummy', 'lookAt', [10, 2, 0]);
    c.prop('ball', { type: 'soccerBall', at: [8, 1.6] });
    c.shot(80, { type: 'static', subject: [0, 5, -6], framing: 'extremeWide', az: -0.25, el: 0.06, dist: 56 });
    c.shot(81, { type: 'static', subject: [-4, 10, -66], framing: 'wide', az: 0.0, el: -0.3, dist: 70 });
    c.shot(82, { type: 'static', subject: 'mummy', framing: 'full', az: -0.5, el: 0.0, dist: 12 });
    c.shot(84, { type: 'static', subject: [26, 2, 0], framing: 'wide', az: -0.4, el: -0.05, dist: 22 });
    kick(c, 84, 0.1, 'i9', [-3, 1], 'ball', [28.3, 1.6, 0.4], { heading: P / 2, run: 5, duration: 0.7, height: 1.8 });
    c.at(84, 1.8, null, 'propThrow', 'ball', [20, 0.5, -3], { duration: 0.7, height: 1.4, bounces: 1 });
    c.at(84, 1.5, 'mummy', 'play', 'jump');
    c.shot(86, { type: 'static', subject: 'mummy', framing: 'close', az: -0.15, el: 0.0, dist: 7 });
    c.at(88, 0, 'ref', 'express', 'smug'); say(c, 87, 0, 1.2); c.at(87, 0, 'ref', 'overlay', 'shrug');
    c.shot(87, { type: 'static', subject: 'ref', framing: 'full', az: 0.3, el: -0.12, dist: 11 });
    c.shot(88, { type: 'static', subject: 'mummy', framing: 'full', az: -0.7, el: -0.1, dist: 11 });
  }),

  // ═══ 89–108 · THE FINAL · Brazil v Japan, golden ball, the kick that goes out ═══
  segment('K_final', 'isFinal', 89, 108, (c) => {
    c.S.lighting = 'goldenHour';
    ref(c, [0, 3], 0.0, 3.2);
    pl(c, 'bs', 'brazil', 7, [12, 0.5], P / 2, 1.0); pl(c, 'bt', 'brazil', 10, [4, -5], P / 2, 1.1); pl(c, 'js', 'japan', 11, [22, -3], -P / 2, 1.1);
    gk(c, 'bk', 'brazil', [-27.6, 0], P / 2, 1.0); gk(c, 'jk', 'japan', [27.6, 0], -P / 2, 1.0);
    c.t0('bk', 'express', 'sleepy'); c.t0('bk', 'lookAt', [-14, 0.5, 6]);
    c.prop('ball', { type: 'goldenBall', at: [19.5, 0.1] });
        c.at(89, 0, null, 'fx', 'confetti', { center: [0, 3, 12], count: 200, start: T(89), duration: 4 });
    c.shot(89, { type: 'static', subject: [0, 8, -14], framing: 'wide', az: 0.12, el: -0.3, dist: 50 });
    c.at(90, 0.05, 'bs', 'overlay', 'cheer'); c.at(90, 0.3, 'js', 'overlay', 'cheer'); say(c, 90, 0, 1.0);
    c.shot(90, { type: 'static', between: ['bs', 'js'], framing: 'wide', az: 0.15, el: -0.15, dist: 34 });
    c.shot(91, { type: 'static', subject: [0, 12, -2], framing: 'extremeWide', az: 0.0, el: -0.2, dist: 64 });
    c.shot(93, { type: 'static', subject: [0, 3, -23], framing: 'full', az: 0.3, el: -0.18, dist: 13 });
    c.at(94, 0, 'bs', 'express', 'determined'); c.at(94, 0, 'js', 'express', 'determined');
    c.shot(94, { type: 'static', subject: [17, 2, 0], framing: 'wide', az: 0.5, el: 0.0, dist: 30 });
    // 95–100: the penalty, in slow, serious beats
    c.at(95, 0, 'bs', 'setPosition', 13.5, 0, P / 2); c.at(95, 0, 'jk', 'setPosition', 28.6, 0, -P / 2);
    c.shot(95, { type: 'static', subject: [21, 2, 0], framing: 'wide', az: 1.15, el: 0.0, dist: 32 });
    c.at(96, 0, 'bs', 'express', 'fear'); c.at(96, 0.2, 'bs', 'lookAt', [27, 1.5, 0]);
    c.shot(96, { type: 'static', subject: 'bs', framing: 'full', az: -1.3, el: -0.02, dist: 10 });   // from behind: VINICIUS 7 faces the goal
    c.shot(97, { type: 'static', subject: 'ball', framing: 'close', az: 0.5, el: -0.05, dist: 5 });
    c.at(98, 0.05, 'bk', 'express', 'shock'); c.at(98, 0.05, 'bk', 'play', 'jump');
    c.shot(98, { type: 'static', subject: 'bk', framing: 'full', az: 0.35, el: -0.1, dist: 11 });
    c.at(99, 0, 'bk', 'express', 'determined'); c.at(99, 0, 'bk', 'lookAt', 'camera');
    c.shot(99, { type: 'static', subject: 'bk', framing: 'medium', az: 0.2, el: 0.02, dist: 8 });
    c.at(100, 0, 'bs', 'express', 'determined'); c.at(100, 0, 'bs', 'moveTo', [[19, 0]], { style: 'run' }); c.at(100, 0.55, 'bs', 'play', 'kick');
    c.at(100, 0.85, null, 'propThrow', 'ball', [34, 5, 7], { duration: 0.8, height: 5, bounces: 0 });
    c.shot(100, { type: 'static', subject: [20, 2, 0], framing: 'wide', az: 0.9, el: 0.0, dist: 26 });
    c.shot(101, { type: 'static', subject: [30, 4, 2], framing: 'wide', az: 0.55, el: 0.0, dist: 30 });
    c.at(102, 0, 'jk', 'lookAt', [34, 5, 7]);
    c.shot(102, { type: 'static', subject: 'jk', framing: 'full', az: -0.4, el: 0.05, dist: 11 });
    c.at(102, 0.4, null, 'propPath', 'ball', [[0, 34, 5, 7], [0.5, 38, 16, 24], [1.0, 40, 30, 62], [1.6, 42, 40, 120], [2.2, 42, 36, 170], [3.0, 43, 0, 235], [4.5, 43, -300, 320]]);
    c.S.envParams = { ballsFrom: T(104) };
    c.shot(103, { type: 'static', subject: [34, 4, 14], framing: 'wide', az: 1.0, el: 0.02, dist: 36 });
    c.shot(104, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [30, 3, 24], target: [41, 30, 60] }, to: { pos: [34, 10, 60], target: [42, 50, 150] } });
    c.shot(105, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [40, 48, 178], target: [43, -20, 300] }, to: { pos: [42, 46, 182], target: [43, -110, 300] } });
    for (const p of ['bs', 'bt', 'js', 'ref']) c.at(106, 0.05, p, 'express', 'shock');
    c.at(106, 0.1, 'bs', 'play', 'reactShock'); c.at(106, 0.2, 'ref', 'overlay', 'panicArms');
    c.shot(106, { type: 'static', subject: [12, 2, 0], framing: 'wide', az: 0.2, el: -0.2, dist: 36 });
    c.at(107, 0, null, 'lighting', 'overcast');
    c.shot(107, { type: 'static', subject: [18, 2, 0], framing: 'extremeWide', az: 0.0, el: 0.02, dist: 60 });
    c.at(108, 0.0, null, 'lighting', 'goldenHour');
    c.at(108, 0.0, null, 'propPath', 'ball', [[0, 43, -120, 260], [0.6, 42, 10, 190], [1.3, 38, 34, 90], [2.0, 31, 0.6, 6]]);
    c.shot(108, { type: 'static', subject: [40, 0, 36], framing: 'wide', az: 0.7, el: 0.28, dist: 42 });
  }),
];

// ─────────────── camera direction pass ───────────────
const LOW_ANGLES = [0.30, 0.38, 0.34, 0.43, 0.27, 0.40]; // rad ≈ 17°–25°
const OPEN = { extremeClose: 'cowboy', close: 'cowboy', medium: 'full', cowboy: 'full' };
const dir = { n: 0, wide: 0, low: 0 };
function direct(S) {
  const ext = true; // every Sky League set is an exterior
  return S.shots.map((s0) => {
    const s = { ...s0 }, k = dir.n++;
    if (s.keep) { delete s.keep; delete s.hook; return s; }
    if (s.hook) { delete s.hook; return s; }                                    // the opening rush is the one big move
    if (s.subject && typeof s.subject === 'string' && /^(ball|cowBall|pastaA)$/.test(s.subject)) { /* props: close framing is fine */ }
    else if (ext && OPEN[s.framing] && !s.between) s.framing = OPEN[s.framing];
    if (s.roll) return { ...s, push: 0 };                                     // the capoeira flip keeps its roll
    if (s.type === 'follow') return s;
    if (k % 3 === 0 && s.type !== 'truck') { s.type = 'push'; s.push = 0.06; delete s.orbit; }
    else if (k % 3 === 1 && s.type === 'static') Object.assign(s, { type: 'truck', truck: k % 2 ? 0.06 : -0.06, push: 0 });
    return s;
  });
}

export function buildScenes() {
  const out = [];
  Object.assign(dir, { n: 0, wide: 0, low: 0 });
  SEGMENTS.forEach((S, i) => {
    const snap = (t) => Math.round(t * 30) / 30;
    const start = i === 0 ? 0 : snap(T(S.first)), end = i === SEGMENTS.length - 1 ? snap(DURATION + 0.6) : snap(T(SEGMENTS[i + 1].first));
    const loc = (t) => +Math.max(0, t - start).toFixed(3);
    const shots = direct(S).map(({ line, t, ...s }) => ({ ...s, t: loc(t) })).sort((a, b) => a.t - b.t);
    if (shots[0].t > 0) shots[0].t = 0;
    const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : loc(t), ...a]);
    const words = W.filter((w) => w.t >= start - 1e-6 && w.t < end - 1e-6);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?]$/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      envParams: S.envParams && Object.fromEntries(Object.entries(S.envParams).map(([k, v]) => [k, loc(v)])), captionStyle: 'pop1', lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })),
      id: 'sky_' + S.id, title: 'Sky League · ' + S.id, description: `lines ${S.first}-${S.last}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props: S.props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}
