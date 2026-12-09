/**
 * EPISODE · "Sky League · HOOK v4" (lines 1–10 of the new hook audio, ~13 s)
 * ---------------------------------------------------------------------------
 * One floating island among heavenly clouds, perfectly divided between 32 countries (flag on every plot), fans with faces.
 * One camera shot per voice line (cut on the line's first word). The referee (narrator) waits on the front promenade,
 * the ball falls off the island edge on "Outside is just sky".
 */
import { readFileSync } from 'node:fs';
import { fanSpec, REFEREE } from '../../src/library/kits.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const EMPH = new Set(['town', 'league', 'clouds', 'thirty-two', 'thirty', 'two', 'country', 'rule', 'never', 'ever', 'sky', 'referee']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const P = Math.PI;
const RZ = 238;                                   // the referee's spot on the front promenade

function build() {
  const S = { id: 'A_hook', environment: 'skyIsland', first: 1, last: 10, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const at = (n, dt, who, verb, ...a) => S.actions.push([T(n) + dt, who, verb, ...a]);
  const shot = (n, spec) => S.shots.push({ line: n, t: T(n), ...spec });
  S.cast.ref = { spec: REFEREE, at: [0, RZ], heading: 0, float: 3.4 };
  S.actions.push([-1, 'ref', 'express', 'smug']);
  // fans with faces standing on the wall in front of the Argentine pitch (stadium row 1, column 2: x -115, z 69; wall z 92, 6 high)
  const fan = (k, team, i, x, z) => { S.cast[k] = { spec: fanSpec(team, i), at: [x, z], heading: P, float: 6.3 }; S.actions.push([-1, k, 'express', 'happy']); at(5, 0.12 * i, k, 'overlay', 'cheer'); };
  fan('f1', 'argentina', 0, -126, 92); fan('f2', 'argentina', 1, -120, 92.4); fan('f3', 'argentina', 2, -114, 92); fan('f4', 'argentina', 3, -108, 92.4);
  S.props.ball = { type: 'soccerBall', at: [3, RZ + 3], bob: [0.25, 0.25, 0] };
  for (const n of [6, 7, 8, 9, 10]) at(n, 0, 'ref', 'talk', n === 8 ? 0.6 : n === 7 ? 1.3 : 1.6);
  // 1–5: the island, the stadium, the pitches, the flags, the fans
  shot(1, { hook: true, type: 'push', subject: [0, -40, 40], framing: 'extremeWide', az: 0.1, el: 0.5, dist: 1000, push: 0.3, ease: 'weightShift' });
  shot(2, { type: 'truck', subject: [0, 10, 0], framing: 'extremeWide', az: 0.1, el: 0.62, dist: 520, truck: 0.1 });
  shot(3, { type: 'crane', subject: [0, -150, 40], framing: 'extremeWide', az: 0.9, el: -0.12, dist: 640, rise: 0.5, orbit: -0.55, push: 0.12 });   // rises through the clouds, orbiting the rock, to reveal the island
  shot(4, { type: 'static', subject: [0, 0, 0], framing: 'extremeWide', az: 0.0, el: 1.2, dist: 400 });
  shot(5, { type: 'push', subject: [-117, 9, 92], framing: 'wide', az: P - 0.12, el: 0.06, dist: 20, push: 0.06 });
  // 6–10: the referee
  shot(6, { type: 'static', subject: 'ref', framing: 'wide', az: 0.0, el: -0.22, dist: 15 });
  shot(7, { type: 'truck', subject: [0, -90, 400], framing: 'extremeWide', az: 0.5, el: 0.35, dist: 200, truck: 0.14 });   // over the edge: the balls that were kicked out tumble into the clouds
  shot(8, { type: 'static', subject: 'ref', framing: 'cowboy', az: 0.0, el: 0.0, dist: 9 });
  at(8, 0, 'ref', 'express', 'determined');
  shot(9, { type: 'crane', subject: [0, -1800, 330], framing: 'extremeWide', az: 0.0, el: 1.35, dist: 1500, rise: 0.1, push: 0.07 });   // looking straight down: clouds, tumbling balls, the ground far, far below
  shot(10, { type: 'static', subject: 'ref', framing: 'cowboy', az: -0.15, el: -0.12, dist: 8 });
  at(10, 0.0, 'ref', 'express', 'smug');
  return S;
}
export const SEGMENTS = [build()];

export function buildScenes() {
  const S = SEGMENTS[0], snap = (t) => Math.round(t * 30) / 30, start = 0, end = snap(DURATION + 0.6);
  const loc = (t) => +Math.max(0, t - start).toFixed(3);
  const shots = S.shots.map(({ line, t, hook, ...s }) => ({ ...s, t: loc(t) })).sort((a, b) => a.t - b.t); shots[0].t = 0;
  const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : loc(t), ...a]);
  const words = W.filter((w) => w.t < end - 1e-6);
  const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?]$/, ''), end: loc(words[k + 1]?.t ?? Math.min(end, w.end + 0.25)), emph: EMPH.has(key(w.w)), line: w.line }));
  return [{ captionStyle: 'pop1', lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })), id: 'sky_A_hook', title: 'Sky League · Hook v4', description: 'lines 1-10', environment: S.environment, lighting: S.lighting, duration: +(end - start).toFixed(3), start, cast: S.cast, props: S.props, ropes: S.ropes, actions, shots, captions, fx: S.fx }];
}
