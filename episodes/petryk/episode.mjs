/**
 * EPISODE · "Petryk" (28 lines, the user's narration, ~66 s)
 * ---------------------------------------------------------------------------
 * In this town everyone's name is Petryk. Except Bruno. School tests, the whole town turning round, the missing cabbages,
 * the jail, two thousand people pointing at each other, and a rabbit as big as a truck.
 * voice.flac = the narration with the meme "Petryk" sound laid over every narrator "Petryk" (built from align.json).
 * One camera shot per voice line (or two for the long ones). One SEGMENT per set; every asset is from the library:
 * src/scene/petryk.js (sets), props_petryk.js (props), library/petryk_cast.js (cast).
 */
import { readFileSync } from 'node:fs';
import { petrykSpec, BRUNO } from '../../src/library/petryk_cast.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;   // start of the k-th word of line n
const EMPH = new Set(['petryk', 'town', 'everyone', 'except', 'me', 'f', 'bruno', 'whole', 'turns', 'around', 'four', 'hundred', 'running', 'nobody', 'trouble', 'noticed', 'different', 'fault', 'cabbage', 'gone', 'arrest', 'police', 'jail', 'stole', 'two', 'thousand', 'nobody', 'find', 'leaf', 'high', 'hopping', 'truck', 'cell', 'sunday', 'believe', 'rabbit', 'grade']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const abs = (t) => ({ __abs: t });                      // a time in the episode clock inside a prop's opts → converted to the segment's clock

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
    enter: (n, dt, k, spec) => { S.cast[k] = { ...spec, hidden: true }; S.actions.push([T(n) + dt, k, 'show']); },
  };
  fill(c); return S;
}
const P = Math.PI, L = -P / 2, R = P / 2;      // L: facing −x (toward the street from the right sidewalk)
const who = (c, k, role, i, at, heading, extra = {}) => c.cast(k, { spec: petrykSpec(role, i), at, heading, ...extra });
const talk = (c, n, k, d, dt = 0) => c.at(n, dt, k, 'talk', d);

// ─── the walkers: background people strolling along the sidewalks (they all wear PETRYK) ───
function walkers(c, n = 8, z0 = -10, z1 = -70, seed = 0) {
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, x = side * (9 + (i % 3) * 2.2), a = z0 - ((i * 13 + seed * 7) % (z0 - z1)), b = z0 - ((i * 13 + seed * 7 + 36) % (z0 - z1));
    const role = ['mom', 'dad', 'kid', 'grandma', 'kid', 'mailman', 'kid', 'dad'][i % 8];
    c.cast('w' + i, { spec: petrykSpec(role, 10 + i), at: [x, a], heading: b < a ? P : 0, idle: 'idle' });
    c.at(1, 0, 'w' + i, 'moveTo', [[x, b]], { style: 'walk' });
  }
}

// ═══════════════════════════════ SEGMENTS ═══════════════════════════════
export const SEGMENTS = [
  // ═══ 1–4 · "In this town, everyone's name is Petryk" · the family on the sidewalk, the rabbit ═══
  segment('A_street', 'petrykTown', 1, 4, (c) => {
    c.cast('bruno', { spec: BRUNO, at: [0, -21.8], heading: 0, idle: 'idle' });
    who(c, 'mom', 'mom', 0, [10.5, -24.5], L); who(c, 'dad', 'dad', 1, [10.5, -35.5], L); who(c, 'grandma', 'grandma', 2, [10.5, -19], L); who(c, 'mailman', 'mailman', 3, [10.5, -41], L);
    c.prop('rabbit', { type: 'rabbit', at: [10.5, -27.3], ry: L, opts: { size: 1.7 } });
    // the hook: 30 well-rendered townspeople, all together; the camera starts far away and walks up to them. Hus stands in front.
    c.prop('group30', { type: 'crowd', at: [0, 0, -30], opts: { count: 30, area: [-7.5, -7, 7.5, 5], facing: 0, mode: 'idle', wave: 0.45, spacing: 3.3, seed: 5, clear: [[0, 7.5, 3]] } });
    c.t0('bruno', 'express', 'neutral');
    c.shot(1, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [0, 12, 40], target: [0, 4, -30] }, to: { pos: [0, 6.2, -4], target: [0, 4.4, -30] } });
    c.shot(1, { type: 'push', subject: 'bruno', framing: 'cowboy', az: 0.12, el: -0.04, dist: 8.5, push: 0.08 }, TW(1, 7) - T(1));
    c.at(1, TW(1, 7) - T(1), 'bruno', 'express', 'sad'); c.at(1, TW(1, 7) - T(1) + 0.1, 'bruno', 'overlay', 'shrug'); talk(c, 1, 'bruno', 0.6, TW(1, 7) - T(1));
    for (const [k, e] of [['mom', 'joy'], ['dad', 'happy'], ['grandma', 'happy'], ['mailman', 'joy']]) c.t0(k, 'express', e);
    c.at(2, -0.05, 'bruno', 'setPosition', 10.5, -30, L); c.at(2, -0.05, null, 'propShow', 'group30', false);
    c.at(2, 0.1, 'mom', 'overlay', 'wave'); c.shot(2, { type: 'static', subject: 'mom', framing: 'cowboy', az: L + 0.3, el: -0.1, dist: 9 });
    c.at(2, 1.2, 'dad', 'overlay', 'wave'); c.shot(2, { type: 'static', subject: 'dad', framing: 'cowboy', az: L - 0.3, el: -0.1, dist: 9 }, TW(2, 8) - T(2) - 0.12);
    c.at(3, 0.1, 'grandma', 'overlay', 'wave'); c.shot(3, { type: 'static', subject: 'grandma', framing: 'cowboy', az: L + 0.3, el: -0.12, dist: 9 });
    c.at(3, 1.4, 'mailman', 'overlay', 'wave'); c.shot(3, { type: 'static', subject: 'mailman', framing: 'cowboy', az: L - 0.3, el: -0.1, dist: 9 }, TW(3, 4) - T(3) - 0.12);
    c.at(4, 0, 'bruno', 'express', 'confused'); c.at(4, 0, 'bruno', 'lookAt', [10.5, 2, -27.3]);
    c.shot(4, { type: 'push', subject: 'rabbit', framing: 'close', az: L + 0.45, el: -0.02, dist: 7.5, push: 0.1 });
  }),

  // ═══ 5–7 · SCHOOL · a normal classroom: every test has the same name; Hus gets the only F ═══
  segment('B_school', 'classroom', 5, 7, (c) => {
    c.prop('backWall', { type: 'classWall', at: [0, 0, 16.6] });
    c.cast('bruno', { spec: BRUNO, at: [0, -1.5], heading: P, idle: 'sit' });
    const seats = [[-10, -1.5], [10, -1.5], [-10, 6], [0, 6], [10, 6], [-10, 13.5], [0, 13.5], [10, 13.5]];
    seats.forEach(([x, z], i) => who(c, 'k' + i, 'kid', i, [x, z], P, { idle: 'sit' }));
    who(c, 'teacher', 'teacher', 1, [-6, -10], 0);
    c.t0('bruno', 'express', 'neutral'); c.t0('teacher', 'express', 'smug'); for (let i = 0; i < seats.length; i++) c.t0('k' + i, 'express', 'happy');
    // a test lies on every desk (the desks stand 2.5 studs in front of each seat)
    for (const [x, z] of [[-10, -1.5], [10, -1.5], ...seats.slice(2)]) c.prop(`t${x}_${z}`, { type: 'testPaper', at: [x, 2.27, z - 2.5], opts: { name: 'PETRYK', grade: 'A+', flat: true }, scale: 0.55 });
    c.prop('tF', { type: 'testPaper', at: [0, 2.27, -4.0], opts: { name: 'HUS', grade: 'F', gradeColor: '#dc2626', flat: true }, scale: 0.55 });
    c.at(5, 0.2, 'teacher', 'moveTo', [[-6, -6]], { style: 'walk' }); c.at(5, 0.2, 'teacher', 'overlay', 'talkGesture');
    c.shot(5, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-17, 8.5, -12.5], target: [3, 3.4, 6] }, to: { pos: [-15, 8, -11], target: [3, 3.4, 6] } });
    c.shotw(5, 5, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-10, 11.5, 5.2], target: [-10, 2.3, 3.4] }, to: { pos: [-10, 9.6, 4.4], target: [-10, 2.3, 3.4] } }, -0.1);
    c.shot(6, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-11, 7.2, 8.6], target: [-10, 2.3, 3.2] }, to: { pos: [9, 7.2, 8.6], target: [10, 2.3, 3.2] } });
    c.at(6, TW(6, 5) - T(6) - 0.1, 'bruno', 'express', 'sad'); c.at(6, TW(6, 5) - T(6) - 0.1, 'bruno', 'lookAt', 'camera');
    c.shotw(6, 5, { type: 'static', subject: 'bruno', framing: 'cowboy', az: P + 0.22, el: 0.04, dist: 8 }, -0.1);
    c.shot(7, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [1.6, 9.8, -0.4], target: [0, 2.3, -4.0] }, to: { pos: [0.6, 8.4, -1.6], target: [0, 2.3, -4.0] } });
    c.at(7, TW(7, 7) - T(7) - 0.1, 'bruno', 'express', 'sad'); c.at(7, TW(7, 7) - T(7), 'bruno', 'play', 'idleSad'); talk(c, 7, 'bruno', 1.2, TW(7, 7) - T(7));
    c.shotw(7, 7, { type: 'push', subject: 'bruno', framing: 'medium', az: P - 0.25, el: -0.05, dist: 8.5, push: 0.1 }, -0.1);
  }),

  // ═══ 8–12 · THE TOWN TURNS AROUND · 400 kids come running · nobody gets in trouble · they notice Bruno ═══
  segment('C_town', 'petrykTown', 8, 12, (c) => {
    who(c, 'mom', 'mom', 0, [21.5, -30], L); c.t0('mom', 'express', 'happy');
    c.cast('bruno', { spec: BRUNO, at: [0, -24], heading: 0, hidden: true });
    who(c, 'cop', 'police', 0, [-3, -22], 0);
    // line 8: someone yells; the crowd on the street swings round
    c.prop('crowd8', { type: 'crowd', at: [0, 0, 0], opts: { count: 40, area: [-13, -66, 13, -8], face: [0, 40], turnAt: abs(TW(8, 5) + 0.05), seed: 3, clear: [[-3, -22, 4.6], [1.9, -12, 5.5], [-3, -16, 4]], wave: 0.3 } });
    c.at(8, 0, 'mom', 'express', 'joy'); c.at(8, 0.2, 'mom', 'overlay', 'cheer'); talk(c, 8, 'mom', 1.4, TW(8, 4) - T(8) - 0.1);
    c.shot(8, { type: 'static', subject: 'mom', framing: 'cowboy', az: L + 0.3, el: -0.08, dist: 8.5 });
    c.shotw(8, 5, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [-1, 7.5, 12], target: [0, 4, -40] }, to: { pos: [-1, 7.0, 6], target: [0, 4, -42] } }, -0.35);
    // line 9: dinner call, then 400 kids come running down the street
    c.at(9, 0, 'mom', 'express', 'happy'); c.at(9, 0.1, 'mom', 'overlay', 'wave'); talk(c, 9, 'mom', 1.3);
    c.shot(9, { type: 'static', subject: 'mom', framing: 'cowboy', az: L + 0.45, el: 0.0, dist: 8.5 });
    c.prop('kids400', { type: 'crowd', at: [0, 0, -55], opts: { count: 56, area: [-13, -40, 13, 0], from: 0, mode: 'run', speed: 1, seed: 11, spacing: 3.4 }, hidden: true });
    c.at(9, TW(9, 8) - T(9) - 0.1, null, 'propShow', 'kids400', true); c.at(9, TW(9, 8) - T(9) - 0.1, null, 'propPath', 'kids400', [[0, 0, 0, -55], [3.6, 0, 0, -2]]);
    c.shotw(9, 8, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [0, 3.6, 14], target: [0, 4, -60] }, to: { pos: [0, 3.2, 12], target: [0, 4.2, -60] } }, -0.1);
    // line 10: nobody gets in trouble: the cop shrugs while the mob runs past
    c.at(10, 0, 'cop', 'express', 'smug'); c.at(10, 0.1, 'cop', 'overlay', 'shrug');
    c.shot(10, { type: 'push', subject: 'cop', framing: 'full', az: 0.4, el: -0.08, dist: 10, push: 0.1 });
    // line 11: they all notice Bruno
    c.at(11, -0.05, 'bruno', 'show'); c.at(11, 0, 'bruno', 'express', 'fear');
    c.prop('crowd11', { type: 'crowd', at: [0, 0, 0], opts: { count: 50, area: [-13, -18, 13, 12], face: [0, -26], turnAt: abs(T(11) + 0.1), seed: 5, clear: [[0, 18, 3.5], [-2.6, -15.6, 3.4], [2.5, -13, 3.2], [1.2, -17.5, 3.1]] }, hidden: true });
    c.at(11, -0.05, 'cop', 'hide'); c.at(11, -0.05, null, 'propShow', 'crowd11', true); c.at(11, -0.05, null, 'propShow', 'crowd8', false); c.at(11, -0.05, null, 'propShow', 'kids400', false);
    c.shot(11, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [0, 7.2, 22], target: [0, 4, -26] }, to: { pos: [0, 6.6, 16], target: [0, 4, -26] } });
    c.shotw(11, 4, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [2.5, 3.5, -13], target: [0, 3.4, -26] }, to: { pos: [1.2, 3.5, -17.5], target: [0, 3.4, -26] } }, -0.1);
    // line 12: all his fault
    c.at(12, 0, 'bruno', 'express', 'fear'); c.at(12, 0.1, 'bruno', 'overlay', 'headScratch'); talk(c, 12, 'bruno', 1.0);
    c.shot(12, { type: 'push', subject: 'bruno', framing: 'cowboy', az: -0.3, el: -0.04, dist: 8.5, push: 0.1 });
  }),

  // ═══ 13–16 · THE CABBAGES VANISH · the town at Bruno's door · the mayor · the arrest ═══
  segment('D_cabbage', 'petrykTown', 13, 16, (c) => {
    // the garden (cabbages vanish one by one during line 13) and the grandma who tends it
    c.prop('garden', { type: 'cabbageField', at: [-30, 0.05, 52], opts: { rows: 6, cols: 8, vanishAt: abs(TW(13, 3) + 0.2), vanishSpan: 1.5 } });
    c.prop('gardenSign', { type: 'nameSign', at: [-30, 0, 39.5], ry: 0, opts: { text: 'CABBAGES', w: 6, h: 1.5 } });
    who(c, 'grandma', 'grandma', 2, [-30, 64], P); c.t0('grandma', 'express', 'happy');
    c.at(13, TW(13, 8) - T(13) - 0.1, 'grandma', 'express', 'shock'); c.at(13, TW(13, 8) - T(13) - 0.05, 'grandma', 'play', 'reactShock');
    c.shot(13, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [-22, 9, 86], target: [-30, 1, 48] }, to: { pos: [-27, 7, 78], target: [-30, 1.5, 48] } });
    c.shotw(13, 3, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-41, 2.1, 36.5], target: [-30, 2.3, 50] }, to: { pos: [-39, 2.1, 38.5], target: [-30, 2.3, 50] } }, -0.1);
    c.shotw(13, 8, { type: 'push', subject: 'grandma', framing: 'cowboy', az: P - 0.15, el: -0.05, dist: 8.5, push: 0.1 }, -0.15);
    // line 14: the whole town in front of Bruno's house (the camera over his shoulder, from the lawn)
    c.cast('bruno', { spec: BRUNO, at: [19.3, -30], heading: L, hidden: true });
    c.at(14, -0.05, 'bruno', 'show'); c.at(14, 0, 'bruno', 'express', 'fear');
    c.prop('town300', { type: 'crowd', at: [0, 0, 0], opts: { count: 70, area: [-12, -56, 10, -6], face: [24, -30], mode: 'cheer', seed: 9, clear: [[5.5, -30, 2.4], [11, -30, 4.2], [-1, -30, 2.6]] }, hidden: true });
    c.at(14, -0.05, null, 'propShow', 'town300', true);
    c.shot(14, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [22.6, 6.9, -30], target: [0, 2.8, -30] }, to: { pos: [21.4, 6.6, -30], target: [0, 3.0, -30] } });
    // line 15: the mayor points, shouts "arrest him"
    who(c, 'mayor', 'mayor', 0, [5.5, -30], R, { hidden: true }); c.at(15, -0.05, 'mayor', 'show'); c.at(15, 0, 'mayor', 'express', 'smug');
    c.at(15, TW(15, 3) - T(15) - 0.1, 'mayor', 'overlay', 'point', { hold: 2.4 }); talk(c, 15, 'mayor', 3.0, 0.05);
    c.at(15, TW(15, 6) - T(15), 'mayor', 'express', 'angry');
    c.shot(15, { type: 'static', subject: 'mayor', framing: 'cowboy', az: R - 0.35, el: -0.22, dist: 8.5 });
    c.shotw(15, 6, { type: 'push', subject: 'mayor', framing: 'medium', az: R - 0.5, el: -0.12, dist: 7.5, push: 0.12 }, -0.1);
    who(c, 'cop1', 'police', 1, [7, -25], R, { hidden: true }); who(c, 'cop2', 'police', 2, [7, -35], R, { hidden: true });
    c.at(15, TW(15, 10) - T(15), 'bruno', 'express', 'fear'); c.at(15, TW(15, 10) - T(15), 'bruno', 'lookAt', 'camera');
    c.shotw(15, 10, { type: 'static', subject: 'bruno', framing: 'cowboy', az: L + 0.3, el: -0.05, dist: 8 }, -0.05);
    // line 16: the police take Bruno to the car; the arrest form says PETRYK
    c.at(16, -0.05, 'bruno', 'setPosition', 14, -30, L); c.at(16, -0.05, 'cop1', 'show'); c.at(16, -0.05, 'cop2', 'show'); c.at(16, -0.05, null, 'propShow', 'town300', false);
    c.at(16, -0.05, 'cop1', 'setPosition', 14, -27, L); c.at(16, -0.05, 'cop2', 'setPosition', 14, -33, L);
    c.prop('pcar', { type: 'policeCar', at: [-1.8, -30], ry: R }); c.prop('form', { type: 'testPaper', at: [-0.5, 1.4, -44], opts: { name: 'PETRYK', grade: '', title: 'ARREST FORM', gradeColor: '#ffffff' }, hidden: true, scale: 1.1 });
    c.at(16, 0, 'bruno', 'express', 'sad'); for (const k of ['bruno', 'cop1', 'cop2']) c.at(16, 0.1, k, 'moveTo', [[3.4, k === 'bruno' ? -30 : k === 'cop1' ? -27 : -33]], { style: 'walk' });
    c.shot(16, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-11, 3.8, -19], target: [4, 3.4, -30] }, to: { pos: [-8, 3.8, -21], target: [5, 3.4, -30] } });
    c.at(16, TW(16, 5) - T(16) - 0.05, null, 'propShow', 'form', true);
    c.shotw(16, 5, { type: 'push', subject: [-0.5, 3.6, -44], framing: 'medium', az: 0.0, el: 0.0, dist: 7.5, push: 0.1 }, -0.05);
  }),

  // ═══ 17–19 · JAIL · "no cabbage soup" ═══
  segment('E_jail', 'petrykJail', 17, 19, (c) => {
    c.cast('bruno', { spec: BRUNO, at: [2.2, -2.8], heading: 0, idle: 'sitGround' }); c.t0('bruno', 'express', 'sad');
    who(c, 'guard', 'guard', 1, [34, 17], P);
    c.prop('tray', { type: 'soupBowl', opts: { empty: true } });
    c.shot(17, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [-6, 5.4, 22], target: [-1, 3.6, -3] }, to: { pos: [-3, 5, 17], target: [-1, 3.6, -3] } });
    c.at(18, 0, 'guard', 'moveTo', [[1.5, 8.3]], { style: 'walk' }); c.t0('guard', 'hold', 'tray', 'handR', [0, -0.5, 0.4]);
    c.shot(18, { type: 'static', subject: [10, 3.4, 12], framing: 'wide', az: 0.9, el: 0.0, dist: 22 });
    c.at(18, TW(18, 5) - T(18) - 0.2, 'guard', 'express', 'determined'); talk(c, 18, 'guard', 1.5, TW(18, 5) - T(18) - 0.1);
    c.at(18, TW(18, 5) - T(18) - 0.3, 'guard', 'faceTo', P);
    c.shotw(18, 5, { type: 'push', subject: 'guard', framing: 'cowboy', az: 0.95, el: 0.0, dist: 8, push: 0.1 }, -0.1);
    c.at(18, TW(18, 10) - T(18) - 0.1, 'guard', 'express', 'smug'); talk(c, 18, 'guard', 1.2, TW(18, 10) - T(18));
    c.shotw(18, 10, { type: 'push', subject: 'guard', framing: 'close', az: 0.85, el: 0.0, dist: 6, push: 0.1 }, -0.05);
    c.at(19, 0, 'bruno', 'express', 'determined'); c.at(19, 0.1, 'bruno', 'lookAt', 'camera');
    c.shot(19, { type: 'push', subject: 'bruno', framing: 'cowboy', az: 0.18, el: -0.05, dist: 8.2, push: 0.1 });
  }),

  // ═══ 20–22 · TWO THOUSAND PEOPLE POINT AT EACH OTHER · the police: nobody goes home · Bruno is let out ═══
  segment('F_search', 'petrykTown', 20, 22, (c) => {
    c.prop('mob', { type: 'crowd', at: [0, 0, -128], opts: { count: 150, ring: [9, 30], face: [0, 0], mode: 'cheer', seed: 21, spacing: 3.0 } });
    who(c, 'mom', 'mom', 0, [-2.4, -93], R); who(c, 'dad', 'dad', 1, [2.4, -93], L);
    for (const k of ['mom', 'dad']) { c.t0(k, 'express', 'angry'); c.at(20, TW(20, 3) - T(20), k, 'overlay', 'point', { hold: 1.6 }); }
    c.at(20, TW(20, 3) - T(20), 'mom', 'express', 'angry'); talk(c, 20, 'mom', 1.2, TW(20, 3) - T(20)); talk(c, 20, 'dad', 1.2, TW(20, 3) - T(20) + 0.3);
    who(c, 'chief', 'police', 3, [-3.2, -95.5], 0); who(c, 'cop2', 'police', 4, [3.2, -95.5], 0);
    c.cast('bruno', { spec: BRUNO, at: [0, -167], heading: 0, hidden: true });
    c.shot(20, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [0, 36, -72], target: [0, 0, -128] }, to: { pos: [0, 28, -80], target: [0, 0, -128] } });
    c.shotw(20, 3, { type: 'static', subject: [0, 3.4, -93], framing: 'wide', az: 0.15, el: -0.05, dist: 12 }, -0.1);
    c.at(21, -0.05, 'mom', 'hide'); c.at(21, -0.05, 'dad', 'hide'); c.at(21, 0, 'chief', 'express', 'angry'); c.at(21, 0.1, 'chief', 'overlay', 'point', { hold: 2.0 }); talk(c, 21, 'chief', 1.8);
    c.shot(21, { type: 'push', subject: 'chief', framing: 'cowboy', az: 0.2, el: -0.2, dist: 8.5, push: 0.1 });
    c.shotw(21, 7, { type: 'static', subject: [0, 4, -96], framing: 'wide', az: -0.5, el: 0.12, dist: 20 }, -0.05);
    c.at(22, -0.05, 'bruno', 'show'); c.at(22, 0, 'bruno', 'express', 'happy'); c.at(22, 0, 'bruno', 'moveTo', [[0, -157]], { style: 'walk' });
    c.shot(22, { type: 'static', subject: [0, 3.2, -165], framing: 'wide', az: 0.9, el: -0.05, dist: 9 });
  }),

  // ═══ 23–26 · THE LAST LEAF · "Petryk!" · the whole town turns · ONE comes hopping · as big as a truck ═══
  segment('G_rabbit', 'petrykTown', 23, 26, (c) => {
    c.prop('garden', { type: 'cabbageField', at: [-30, 0.05, 52], opts: { rows: 6, cols: 8, empty: true } });
    c.prop('leaf', { type: 'cabbageLeaf', at: [-30, 0.62, 52.5], opts: { w: 1.5, h: 2.1 } });
    c.cast('bruno', { spec: BRUNO, at: [-30, 56.5], heading: P, idle: 'idle' }); c.t0('bruno', 'express', 'sad');
    c.prop('town', { type: 'crowd', at: [0, 0, 0], opts: { count: 70, area: [-46, 78, -14, 112], face: [-30, 60], from: 0, turnAt: abs(T(25) + 0.1), seed: 33, wave: 0.5, clear: [[-30, 80, 3.4], [-30, 88, 3.4], [-30, 96, 3.4], [-30, 104, 3.4], [-30, 112, 3.4], [-20, 83, 9]] } });
    c.prop('hare', { type: 'rabbit', at: [-30, 0, 104], ry: P, opts: { size: 2.6 }, face: 'path' });
    c.prop('giant', { type: 'rabbit', at: [-30, 0, 74], ry: P, opts: { size: 4.6 }, hidden: true });
    c.prop('truck', { type: 'car', at: [-20, 0, 83], ry: 0, scale: 1.45, opts: { color: 0xf2c230 }, hidden: true });
    c.shot(23, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [-22, 7, 70], target: [-30, 1.5, 52] }, to: { pos: [-26, 5, 64], target: [-30, 1.5, 52] } });
    c.at(23, TW(23, 3) - T(23) - 0.1, 'bruno', 'express', 'surprise'); c.at(23, TW(23, 3) - T(23), 'bruno', 'lookAt', [-30, 1.6, 52.5]);
    c.shotw(23, 4, { type: 'push', subject: 'leaf', framing: 'close', az: P - 0.45, el: 0.0, dist: 5.2, push: 0.1 }, -0.1);
    // line 24: he picks it up and holds it high
    c.at(24, -0.2, 'bruno', 'setPosition', -30, 60, 0);     c.at(24, -0.15, 'bruno', 'hold', 'leaf', 'handR', [0, -0.15, 0.05], [Math.PI, 0, 0]); c.at(24, 0.0, 'bruno', 'express', 'determined'); c.at(24, 0.15, 'bruno', 'overlay', 'pointUp', { hold: 1.6 }); talk(c, 24, 'bruno', 1.6);
    c.shot(24, { type: 'static', subject: 'bruno', framing: 'full', az: 0.25, el: -0.3, dist: 10 });
    c.shotw(24, 8, { type: 'push', subject: 'bruno', framing: 'cowboy', az: -0.2, el: -0.12, dist: 7.5, push: 0.12 }, -0.1);
    // line 25–26: the town turns; one hare hops out of the crowd's lane; it is as big as a truck
    c.shot(25, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-30, 5.4, 52], target: [-30, 4.2, 100] }, to: { pos: [-30, 5.2, 50], target: [-30, 4.4, 100] } });
    c.shotw(25, 5, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-30, 2.8, 61], target: [-30, 3.2, 112] }, to: { pos: [-30, 2.6, 59], target: [-30, 3.2, 112] } }, -0.05);
    c.at(25, TW(25, 5) - T(25) - 0.06, 'bruno', 'hide'); c.at(25, TW(25, 5) - T(25) - 0.05, null, 'propPath', 'hare', [[0, -30, 0, 104], [0.3, -30, 2.8, 96], [0.6, -30, 0, 88], [0.9, -30, 2.8, 80], [1.2, -30, 0, 72], [1.5, -30, 2.8, 66], [1.8, -30, 0, 62]]);
    c.at(26, -0.05, null, 'propShow', 'hare', false); c.at(26, -0.05, null, 'propShow', 'giant', true); c.at(26, -0.05, null, 'propShow', 'truck', true);
    c.at(26, -0.05, 'bruno', 'show'); c.at(26, 0, 'bruno', 'setPosition', -25, 68, 0); c.at(26, 0, 'bruno', 'express', 'shock'); c.at(26, 0.1, 'bruno', 'lookAt', [-30, 14, 74]);
    c.shot(26, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-5, 4.5, 58], target: [-27, 6.5, 80] }, to: { pos: [-8, 5.5, 59], target: [-27, 6.5, 80] } });
  }),

  // ═══ 27–28 · THE RABBIT IN THE OLD CELL · Sunday visits ═══
  segment('H_jail', 'petrykJail', 27, 28, (c) => {
    c.prop('bunny', { type: 'rabbit', at: [0, 0, -2], ry: 0, opts: { size: 2.1 } });
    who(c, 'cop1', 'police', 1, [-5.4, 10.5], P); who(c, 'cop2', 'police', 2, [5.4, 10.5], P);
    c.cast('bruno', { spec: BRUNO, at: [0, 11.5], heading: P, hidden: true });
    for (const k of ['cop1', 'cop2']) { c.t0(k, 'express', 'smug'); c.at(27, 0.2, k, 'overlay', 'armsCross'); }
    c.shot(27, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [3, 5.4, 25], target: [0, 4.2, 0] }, to: { pos: [1.5, 5, 20], target: [0, 4.2, 0] } });
    c.shotw(27, 6, { type: 'static', subject: [-3, 4.5, -4.5], framing: 'wide', az: 0.55, el: 0.0, dist: 13 }, -0.1);
    c.at(28, -0.05, 'bruno', 'show'); c.at(28, 0, 'bruno', 'express', 'happy'); c.at(28, 0, 'bruno', 'moveTo', [[0, 9.6]], { style: 'walk' });
    c.at(28, -0.05, 'cop1', 'hide'); c.at(28, -0.05, 'cop2', 'hide');
    c.shot(28, { type: 'static', framing: 'wide', ease: 'camera', from: { pos: [-8, 4.6, 20], target: [0, 3.6, 3] }, to: { pos: [-5, 4.4, 17], target: [0, 3.6, 3] } });
    c.shotw(28, 5, { type: 'push', subject: 'bunny', framing: 'medium', az: 0.15, el: 0.0, dist: 7.2, push: 0.08 }, -0.1);
    c.at(28, TW(28, 10) - T(28) - 0.1, 'bruno', 'express', 'joy');
    c.shotw(28, 10, { type: 'push', framing: 'wide', ease: 'camera', from: { pos: [0, 5, 14], target: [0, 4, 2] }, to: { pos: [0, 6, 26], target: [0, 4.2, 2] } }, -0.05);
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
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]$/, '').replace(/^Bruno$/i, 'Hus').replace(/^"/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      captionStyle: 'pop1', keepScenery: true, lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })), envParams: S.envParams,
      id: 'pk_' + S.id, title: 'Petryk · ' + S.id, description: `lines ${S.first}-${S.last}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}
