/**
 * EPISODE · "Trial" (24 lines, the user's narration, ~76 s)
 * ---------------------------------------------------------------------------
 * In this town the jury is made of thirty people, every one of them named Petryk, and tomorrow Hus (the only one with another name)
 * is on trial for stealing the cabbage soup. Judges and lawyers in gowns and suits, a public of Petryks, the same town as the first episode.
 * voice.flac = the narration with the meme "Petryk" sound over every narrator "Petryk" (built from align.json).
 * Sets: petrykCourt (src/scene/court.js), petrykTown (the plaza), petrykJail. Cast: library/court_cast.js + petryk_cast.js.
 */
import { readFileSync } from 'node:fs';
import { petrykSpec, BRUNO } from '../../src/library/petryk_cast.js';
import { judgeSpec, lawyerSpec, jurorSpec, gallerySpec } from '../../src/library/court_cast.js';
import { COURT } from '../../src/scene/court.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;
const EMPH = new Set(['petryk', 'town', 'jury', 'thirty', 'huus', 'trial', 'charge', 'cabbage', 'soup', 'guilty', 'judge', 'lawyer', 'witness', 'everything', 'crime', 'care', 'same', 'word', 'culprit', 'everybody', 'except', 'me', 'jail', 'again', 'only', 'whole', 'hate']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const abs = (t) => (t === Infinity ? undefined : { __abs: t });
const P = Math.PI;

function segment(id, environment, first, last, fill) {
  const S = { id, environment, first, last, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const c = {
    S,
    cast: (k, spec) => { S.cast[k] = spec; },
    prop: (k, spec) => { S.props[k] = spec; },
    at: (n, dt, who, verb, ...args) => S.actions.push([T(n) + dt, who, verb, ...args]),
    atw: (n, k, dt, who, verb, ...args) => S.actions.push([TW(n, k) + dt, who, verb, ...args]),
    t0: (who, verb, ...args) => S.actions.push([-1, who, verb, ...args]),
    shot: (n, spec, dt = 0) => S.shots.push({ line: n, t: T(n) + dt, ...spec }),
    shotw: (n, k, spec, dt = 0) => S.shots.push({ line: n, t: TW(n, k) + dt, ...spec }),
  };
  fill(c); return S;
}
const cam = (from, to, target, tTarget) => ({ type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target }, to: { pos: to, target: tTarget || target } });
const talk = (c, n, k, d, dt = 0) => c.at(n, dt, k, 'talk', d);
const sit = (c, k, spec, at, lift = 0, heading = 0) => c.cast(k, { spec, at, heading, lift, idle: 'sit' });

// ─── the courtroom: everyone who is always there ───
const JUDGE_Z = COURT.judgeZ;
function courtroom(c, { chief = true, standAt = Infinity, sitAt = Infinity, cheerAt = Infinity, cheerEnd = Infinity, gcheerAt = Infinity } = {}) {
  // judges (the chief enters later)
  COURT.judgeX.slice(0, 5).forEach((x, i) => { sit(c, 'j' + i, judgeSpec(i), [x, JUDGE_Z], 3.2, 0); c.t0('j' + i, 'express', ['neutral', 'determined', 'neutral', 'smug', 'neutral'][i]); });
  if (chief) { c.cast('chief', { spec: judgeSpec(5), at: [23.4, -27.6], heading: -P / 2, lift: 3.2, idle: 'idle', hidden: true }); }
  // lawyers: two for the defence (left), two for the prosecution (right), all at their tables facing the bench
  [[-16, 0], [-10, 1], [10, 2], [16, 3]].forEach(([x, i], k) => { sit(c, 'law' + k, lawyerSpec(i + 4), [x, 7.6], 0, P); c.t0('law' + k, 'express', k < 2 ? 'confused' : 'smug'); });
  // Hus in the dock, the people in the room
  c.cast('hus', { spec: BRUNO, at: [0, 4], heading: P, lift: 0.9, idle: 'idle' }); c.t0('hus', 'express', 'sad');
  c.cast('bailiff', { spec: petrykSpec('police', 1), at: [5.8, 9.4], heading: P, idle: 'idle' }); c.t0('bailiff', 'express', 'determined');
  c.prop('jury', { type: 'seatedCrowd', at: [0, 0, 0], opts: { seats: COURT.jury, specs: Array.from({ length: 12 }, (_, i) => jurorSpec(i)), seed: 11, standAt: abs(standAt), sitAt: abs(sitAt), cheerAt: abs(cheerAt), cheerEnd: abs(cheerEnd), fidget: 0.25, lookAt: [0, 4] } });
  c.prop('gallery', { type: 'seatedCrowd', at: [0, 0, 0], opts: { seats: COURT.gallery, specs: Array.from({ length: 12 }, (_, i) => gallerySpec(i)), seed: 5, standAt: abs(Infinity), cheerAt: abs(gcheerAt), cheerEnd: abs(cheerEnd), fidget: 0.4, lookAt: [0, 4] } });
}

// ═══════════════════════════════ SEGMENTS ═══════════════════════════════
export const SEGMENTS = [
  // ═══ 1–3 · THE HOOK: the whole court, the jury of thirty, Hus in the dock ═══
  segment('A_court', 'petrykCourt', 1, 3, (c) => {
    const iP = W.filter((w) => w.line === 1).findIndex((w) => /petryk/i.test(w.w));      // the word "Petryk" at the end of line 1
    courtroom(c, { cheerAt: TW(1, iP) - 0.02, cheerEnd: TW(1, iP) + 1.1 });
    c.t0('hus', 'express', 'sad');
    // the hook: the whole court from the back; then a slow sweep along the bench from right to left (every judge, with his PETRYK tag) …
    c.shot(1, cam([0, 17, 41], [0, 12.5, 29], [0, 3.8, -14]));
    c.shotw(1, 3, cam([14.5, 7.9, -11], [-14.5, 7.9, -11], [13, 6.6, -27.5], [-13, 6.6, -27.5]), -0.05);
    // … and on "Petryk" we jump to the thirty jurors
    c.shotw(1, iP, cam([-15, 10, -8.5], [-11, 8.6, -7], [30, 5, 3.2]), -0.04);
    c.at(2, 0.0, 'hus', 'lookAt', [0, 7, -27]); c.at(2, 0.1, 'hus', 'express', 'sad'); c.at(2, 1.8, 'hus', 'express', 'sad');
    c.shot(2, cam([0, 7.2, -7.5], [0, 7.0, -4.5], [0, 5.3, 4]));
    c.shotw(2, 5, cam([0, 10.5, 14.5], [0, 9.6, 11.2], [0, 6.2, -26]), -0.1);
    c.at(3, 0.0, 'hus', 'lookAt', null); c.at(3, 0.05, 'hus', 'faceTo', { x: 0, z: -40 });
    c.at(3, 0.1, 'hus', 'express', 'sad'); talk(c, 3, 'hus', 1.5, 0.1); c.at(3, 0.2, 'hus', 'overlay', 'shrug');
    c.shot(3, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [2.6, 6.9, -3.3], target: [0, 5.4, 4] }, to: { pos: [1.8, 6.6, -2.6], target: [0, 5.4, 4] } });
  }),

  // ═══ 4–6 · THE CHARGE · back in the town: the empty soup pot at the town hall; everybody points at the only different one ═══
  segment('B_town', 'petrykTown', 4, 6, (c) => {
    c.prop('hall', { type: 'house', at: [0, 0, -152], ry: 0, opts: { w: 34, h: 15, d: 12, color: 0xf2e4c2, roof: 0x8a3f2b, seed: 12, wall: 'stucco' } });
    c.prop('hallSign', { type: 'nameSign', at: [-6, 7.2, -145.4], ry: 0, opts: { text: 'TOWN HALL', w: 13, h: 2.6, color: '#f1d9a0', post: false } });
    c.prop('pot', { type: 'soupPot', at: [-10, 0, -141], ry: P, opts: { r: 2.6 } });
    c.prop('potSign', { type: 'nameSign', at: [-5.2, 0, -139.6], ry: P + 0.35, opts: { text: 'SOUP', w: 3.4, h: 1.3, post: true } });
    c.cast('hus', { spec: BRUNO, at: [-8, -130.5], heading: 0, idle: 'idle' }); c.t0('hus', 'express', 'sad');
    c.cast('cop', { spec: petrykSpec('police', 3), at: [-4.0, -137.6], heading: -P / 2 - 0.5, idle: 'idle' }); c.t0('cop', 'express', 'determined');
    c.cast('mayor', { spec: petrykSpec('mayor', 0), at: [-16.2, -137.8], heading: P / 2 + 0.5, idle: 'idle' }); c.t0('mayor', 'express', 'angry');
    c.prop('crowd', { type: 'crowd', at: [0, 0, 0], opts: { count: 26, area: [-34, -148, 12, -135], face: [-8, -130.5], from: P, turnAt: abs(T(6) + 0.1), mode: 'point', seed: 41, spacing: 3.7, clear: [[-10, -141, 6.5], [-4, -137.6, 3.6], [-16.2, -137.8, 3.6], [-8, -130.5, 4]], facing: null } });
    c.shot(4, cam([-11.5, 6.4, -113], [-9.5, 5.8, -117.5], [-9, 4.4, -141]));
    c.at(4, 1.6, 'mayor', 'overlay', 'point');
    c.shotw(4, 5, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-10, 6.3, -131.5], target: [-10, 4.3, -141] }, to: { pos: [-10.5, 6.0, -133.2], target: [-10, 4.3, -141] } }, -0.1);
    c.at(5, 0, 'hus', 'express', 'disgust'); c.at(5, 0.1, 'hus', 'faceTo', { x: -8, z: -100 });
    c.shot(5, { type: 'push', subject: 'hus', framing: 'cowboy', az: -0.25, el: -0.05, dist: 8.5, push: 0.08 });
    c.at(5, TW(5, 3) - T(5) - 0.2, 'hus', 'overlay', 'shrug'); talk(c, 5, 'hus', 1.0, TW(5, 3) - T(5));
    c.at(5, TW(5, 5) - T(5), 'hus', 'express', 'disgust'); c.at(5, TW(5, 5) - T(5) + 0.1, 'hus', 'overlay', 'headShake');
    c.at(6, 0.1, 'hus', 'express', 'fear');
    c.shot(6, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-8, 3.0, -119], target: [-8, 5.6, -140] }, to: { pos: [-8, 3.4, -123], target: [-8, 5.6, -140] } });
    c.shotw(6, 6, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-21, 4.8, -122.5], target: [-8, 5, -138] }, to: { pos: [-20, 4.8, -125.5], target: [-8, 5, -138] } }, -0.1);
  }),

  // ═══ 7–23 · THE TRIAL ═══
  segment('C_court', 'petrykCourt', 7, 23, (c) => {
    courtroom(c, { standAt: T(14) + 0.1, sitAt: T(21) + 0.3, cheerAt: T(16) - 0.05, cheerEnd: T(16) + 1.5, gcheerAt: T(16) - 0.05 });
    c.cast('witness', { spec: gallerySpec(3), at: [-25, -16.5], heading: 0, lift: 1.6, idle: 'idle', hidden: true });
    c.cast('cop1', { spec: petrykSpec('police', 2), at: [0, 37], heading: P, idle: 'idle', hidden: true });
    c.cast('cop2', { spec: petrykSpec('police', 4), at: [0, 42], heading: P, idle: 'idle', hidden: true });
    // 7 · the judge walks in
    c.at(7, -0.1, 'chief', 'show'); c.at(7, 0.0, 'chief', 'express', 'neutral');
    c.at(7, 0.0, 'chief', 'moveTo', [[18, -27.6]], { style: 'walk' });
    c.shot(7, cam([-2, 10.5, -6], [3, 9.6, -9], [17, 6.2, -27.4]));
    c.at(7, 1.05, 'chief', 'faceTo', { x: 18, z: 0 }); c.at(7, 1.2, 'chief', 'play', 'sit', { blend: 0.2 });
    c.shotw(7, 7, cam([18.5, 8.2, -18.4], [18.2, 7.8, -20.2], [18, 6.5, -27.4]), -0.25);
    c.at(7, TW(7, 6) - T(7), 'chief', 'express', 'smug'); talk(c, 7, 'chief', 1.0, TW(7, 6) - T(7));
    // 8–9 · the lawyers
    c.at(8, 0, 'law0', 'express', 'smug'); c.at(8, 0, 'law1', 'express', 'smug'); talk(c, 8, 'law0', 1.2, 0.2); c.at(8, 0.4, 'law0', 'overlay', 'talkGesture');
    c.shot(8, cam([-9.5, 6.0, -3.5], [-11.5, 5.8, -1.0], [-13, 4.1, 7.6]));
    c.at(9, 0, 'law2', 'express', 'smug'); c.at(9, 0.3, 'law2', 'overlay', 'talkGesture'); talk(c, 9, 'law2', 1.3, 0.2);
    c.shot(9, cam([9.5, 6.0, -3.5], [11.5, 5.8, -1.0], [13, 4.1, 7.6]));
    c.shotw(9, 5, cam([2, 7.5, -6], [0, 7.3, -3], [0, 4.7, 7]), -0.12);
    // 10 · "I ask for a witness. A Petryk stands up and says: I saw everything."
    c.at(10, 0, 'hus', 'express', 'determined'); talk(c, 10, 'hus', 1.5, 0.1); c.at(10, 0.2, 'hus', 'overlay', 'talkGesture');
    c.shot(10, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [2.6, 6.6, -5.5], target: [0, 5.4, 4] }, to: { pos: [1.6, 6.4, -4.5], target: [0, 5.4, 4] } });
    c.atw(10, 5, -0.05, 'witness', 'show'); c.atw(10, 5, 0, 'witness', 'express', 'neutral');
    c.shotw(10, 5, cam([-17, 8.4, -6], [-20.5, 8.0, -8.5], [-25, 6.6, -16.5]), -0.12);
    c.atw(10, 10, 0, 'witness', 'express', 'smug'); talk(c, 10, 'witness', 1.4, TW(10, 10) - T(10));
    // 11 · "I ask what he saw. He says: Huus. Not being named Petryk."
    c.at(11, 0.0, 'hus', 'express', 'confused'); talk(c, 11, 'hus', 1.2, 0.1);
    c.shot(11, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-3.5, 6.6, -5.0], target: [0, 5.4, 4] }, to: { pos: [-2.5, 6.4, -4.2], target: [0, 5.4, 4] } });
    c.atw(11, 5, 0, 'witness', 'overlay', 'point'); talk(c, 11, 'witness', 2.2, TW(11, 5) - T(11));
    c.shotw(11, 5, cam([-20.5, 8.0, -7.5], [-22.2, 7.8, -9.5], [-25, 6.3, -16.5]), -0.12);
    c.atw(11, 7, -0.05, 'hus', 'express', 'shock');
    c.shotw(11, 7, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [4.2, 6.4, -5.6], target: [0, 5.4, 4] }, to: { pos: [3.4, 6.3, -4.8], target: [0, 5.4, 4] } }, -0.05);
    // 12 · "That is not a crime, but nobody seems to care."
    c.at(12, 0, 'hus', 'express', 'angry'); talk(c, 12, 'hus', 1.6, 0.1); c.at(12, 0.1, 'hus', 'overlay', 'shrug');
    c.shot(12, { type: 'push', subject: 'hus', framing: 'cowboy', az: P - 0.35, el: -0.05, dist: 9, push: 0.08 });
    c.atw(12, 6, 0, 'hus', 'express', 'sad');
    c.shotw(12, 6, cam([-2, 9.5, 1], [1.5, 9.8, 1], [0, 3.6, 27]), -0.1);
    // 13 · the judge turns to the jury
    c.at(13, 0, 'chief', 'express', 'determined'); c.at(13, 0.05, 'chief', 'lookAt', [27, 5, 4]); talk(c, 13, 'chief', 2.4, 0.9);
    c.shot(13, cam([11, 8.6, -19], [13.5, 8.2, -20.5], [18, 6.6, -27.4]));
    c.shotw(13, 5, cam([-15, 9.5, -8.5], [-10, 8.6, -7], [30, 5, 3.2]), -0.1);
    // 14 · thirty people stand up at the same time
    c.at(14, 0, 'hus', 'express', 'fear'); c.at(14, 0, 'chief', 'lookAt', null);
    c.shot(14, cam([-15, 8.6, -8.5], [-11, 7.8, -7.5], [30, 5.2, 3.2]));
    c.shotw(14, 4, cam([8, 3.0, -12], [11, 3.6, -11], [30, 7.4, -2]), -0.05);
    // 15 · "and they all say the same word"
    c.at(15, 0, 'hus', 'express', 'sad');
    c.shot(15, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [13.5, 7.2, -5.4], target: [28, 7.0, -5.4] }, to: { pos: [15, 7.2, -5.4], target: [28, 7.0, -5.4] } });
    // 16 · PETRYK
    c.shot(16, cam([10, 3.2, -11.5], [13, 3.8, -10.5], [30, 8.0, -1.5]));
    c.at(16, 0.05, 'hus', 'express', 'shock');
    // 17 · "I don't know what that means, so I ask the judge"
    c.at(17, 0, 'hus', 'express', 'confused'); c.at(17, 0.2, 'hus', 'overlay', 'headScratch');
    c.shot(17, { type: 'push', subject: 'hus', framing: 'cowboy', az: P + 0.3, el: -0.04, dist: 8.5, push: 0.08 });
    c.atw(17, 7, -0.05, 'hus', 'faceTo', { x: 18, z: -27 }); c.atw(17, 7, 0, 'hus', 'express', 'sad');
    c.shotw(17, 7, cam([8, 7.6, -7], [11, 7.3, -9], [18, 6.6, -27.4]), -0.1);
    // 18 · "It means the culprit is named Petryk."
    c.at(18, 0, 'chief', 'express', 'smug'); talk(c, 18, 'chief', 3.0, 0.5); c.at(18, 0.6, 'chief', 'overlay', 'talkGesture');
    c.shot(18, cam([17.5, 7.9, -17.8], [17.9, 7.6, -20.8], [18, 6.5, -27.4]));
    // 19 · Wait. If the culprit is named Petryk, then it was one of them
    c.at(19, 0, 'hus', 'express', 'surprise'); c.at(19, 0, 'hus', 'faceTo', { x: 0, z: -40 });
    c.shot(19, { type: 'push', subject: 'hus', framing: 'close', az: P - 0.25, el: 0.0, dist: 6.5, push: 0.1 });
    c.atw(19, 7, 0, 'hus', 'express', 'determined'); c.atw(19, 10, -0.1, 'hus', 'express', 'shock'); c.atw(19, 10, -0.1, 'hus', 'lookAt', [26, 5, 3]);
    c.shotw(19, 9, cam([-10, 10.5, -10], [-5, 9.8, -8.5], [30, 5.2, 3.2]), -0.1);
    // 20 · "Which means everybody in this room is guilty, except me."
    c.at(20, 0, 'hus', 'express', 'determined'); c.at(20, 0, 'hus', 'lookAt', null); c.at(20, 0.05, 'hus', 'faceTo', { x: 0, z: -40 }); talk(c, 20, 'hus', 2.6, 0.2); c.at(20, 0.3, 'hus', 'overlay', 'talkGesture');
    c.shot(20, { type: 'push', subject: 'hus', framing: 'cowboy', az: P - 0.1, el: -0.08, dist: 8, push: 0.1 });
    c.atw(20, 8, 0, 'hus', 'express', 'smug'); c.atw(20, 8, 0.1, 'hus', 'overlay', 'pointUp');
    c.shotw(20, 8, { type: 'push', subject: 'hus', framing: 'close', az: P + 0.2, el: -0.1, dist: 6.4, push: 0.08 }, -0.1);
    // 21 · the judge thinks about it for a long time
    c.at(21, 0, 'chief', 'express', 'confused'); c.at(21, 0.2, 'chief', 'overlay', 'headScratch'); c.at(21, 0, 'hus', 'express', 'sad');
    c.shot(21, cam([8.5, 11.5, -3], [14.5, 9.4, -15], [18, 6.6, -27.4]));
    c.shotw(21, 5, cam([17.4, 7.8, -17.5], [18, 7.4, -22], [18, 6.5, -27.4]), -0.1);
    // 22 · "Then he says: We can't put the whole town in jail."
    c.at(22, 0, 'chief', 'express', 'smug'); talk(c, 22, 'chief', 2.4, 0.4);
    c.shot(22, cam([18.2, 7.6, -19.8], [17.8, 7.9, -17.9], [18, 6.6, -27.4]));
    c.atw(22, 7, -0.05, 'cop1', 'show'); c.atw(22, 7, -0.05, 'cop2', 'show');
    c.atw(22, 7, 0, 'cop1', 'moveTo', [[0, 14], [0, 11.6], [-2.4, 7.2]], { style: 'walk' }); c.atw(22, 7, 0.4, 'cop2', 'moveTo', [[0, 14], [0, 11.6], [2.4, 7.2]], { style: 'walk' });
    c.shotw(22, 7, cam([-9.5, 13.5, 27], [-7, 11.5, 20.5], [0, 3.6, 0]), -0.1);
    // 23 · "So we'll just put the only one who isn't named Petryk."
    c.at(23, 0, 'chief', 'express', 'determined'); c.at(23, 0.2, 'chief', 'overlay', 'point'); talk(c, 23, 'chief', 2.8, 0.2);
    c.shot(23, cam([12.5, 8.6, -17], [15.5, 8.3, -19.2], [18, 6.6, -27.4]));
    c.at(23, TW(23, 5) - T(23) - 0.05, 'hus', 'express', 'sad'); c.atw(23, 5, 0.1, 'hus', 'overlay', 'reactSad');
    c.atw(23, 5, 0.2, 'cop1', 'faceTo', { x: 0, z: -40 }); c.atw(23, 5, 0.2, 'cop2', 'faceTo', { x: 0, z: -40 });
    c.shotw(23, 5, cam([0, 7.0, -6.5], [0.5, 6.8, -4.5], [0, 5.2, 5]), -0.1);
    c.shotw(23, 9, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [0, 14, 22], target: [0, 4.5, -8] }, to: { pos: [0, 12, 12], target: [0, 4.5, -8] } }, -0.2);
  }),

  // ═══ 24 · THE JAIL, again ═══
  segment('D_jail', 'petrykJail', 24, 24, (c) => {
    c.prop('bunny', { type: 'rabbit', at: [0, 0, -2], ry: 0, opts: { size: 2.1 } });
    c.cast('hus', { spec: BRUNO, at: [21, 9.6], heading: P, hidden: true });
    c.cast('guard', { spec: petrykSpec('guard', 1), at: [14, 13.2], heading: P, idle: 'idle' }); c.t0('guard', 'express', 'smug');
    c.at(24, -0.05, 'hus', 'show'); c.t0('hus', 'express', 'sad');
    c.at(24, 0.0, 'hus', 'moveTo', [[21, 3.2]], { style: 'walk' });
    c.shot(24, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-3, 6.6, 31], target: [10.5, 4.0, 0] }, to: { pos: [3, 6.2, 25], target: [10.5, 4.0, 0] } });
    c.shotw(24, 10, { type: 'push', subject: 'hus', framing: 'cowboy', az: 0.12, el: -0.05, dist: 11.5, push: 0.1 }, -0.1);
    c.at(24, TW(24, 10) - T(24), 'hus', 'express', 'sad'); c.at(24, TW(24, 10) - T(24) + 0.1, 'hus', 'faceTo', { x: 21, z: 40 });
  }),
];

// ─────────────── build: segments → scenes (local clocks) ───────────────
export function buildScenes() {
  const out = [];
  SEGMENTS.forEach((S, i) => {
    const snap = (t) => Math.round(t * 30) / 30;
    const start = i === 0 ? 0 : snap(T(S.first)), end = i === SEGMENTS.length - 1 ? snap(DURATION + 0.6) : snap(T(SEGMENTS[i + 1].first));
    const loc = (t) => +Math.max(0, t - start).toFixed(3);
    const shots = S.shots.map(({ line, t, ...s }) => ({ ...s, t: loc(t) })).sort((a, b) => a.t - b.t);
    if (shots[0].t > 0) shots[0].t = 0;
    const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : loc(t), ...a]);
    const props = Object.fromEntries(Object.entries(S.props).map(([k, p]) => [k, p.opts ? { ...p, opts: Object.fromEntries(Object.entries(p.opts).map(([a, v]) => [a, v && v.__abs !== undefined ? loc(v.__abs) : v])) } : p]));
    const words = W.filter((w) => w.t >= start - 1e-6 && w.t < end - 1e-6);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]$/, '').replace(/^"/, '').replace(/^Huus$/i, 'Hus'), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      captionStyle: 'pop1', keepScenery: true, lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })), envParams: S.envParams,
      id: 'tr_' + S.id, title: 'Trial · ' + S.id, description: `lines ${S.first}-${S.last}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}
