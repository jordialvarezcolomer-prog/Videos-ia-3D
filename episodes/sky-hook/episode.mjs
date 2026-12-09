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
const RZ = 182;                                   // the referee's spot on the front promenade

function build() {
  const S = { id: 'A_hook', environment: 'skyIsland', first: 1, last: 10, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const at = (n, dt, who, verb, ...a) => S.actions.push([T(n) + dt, who, verb, ...a]);
  const shot = (n, spec) => S.shots.push({ line: n, t: T(n), ...spec });
  S.cast.ref = { spec: REFEREE, at: [0, RZ], heading: 0, float: 3.4 };
  S.actions.push([-1, 'ref', 'express', 'smug']);
  // fans with faces, on the promenade in front of the Argentine and Brazilian plots
  const fan = (k, team, i, x, z) => { S.cast[k] = { spec: fanSpec(team, i), at: [x, z], heading: 0, float: 1.2 }; S.actions.push([-1, k, 'express', 'happy']); at(5, 0.1 * i, k, 'overlay', 'cheer'); };
  fan('f1', 'argentina', 0, -52, 176); fan('f2', 'argentina', 1, -46, 179); fan('f3', 'argentina', 2, -40, 176); fan('f4', 'brazil', 3, -121, 177); fan('f5', 'brazil', 0, -115, 180);
  S.props.ball = { type: 'soccerBall', at: [3, RZ + 3], bob: [0.25, 0.25, 0] };
  for (const n of [6, 7, 8, 10]) at(n, 0, 'ref', 'talk', n === 8 ? 0.6 : n === 7 ? 1.3 : 1.8);
  at(9, 0, 'ref', 'talk', 1.3);
  // 1–5: the island, the fields, the flags, the fans
  shot(1, { hook: true, type: 'push', subject: [0, 6, 20], framing: 'extremeWide', az: 0.15, el: 0.5, dist: 430, push: 0.35, ease: 'weightShift' });
  shot(2, { type: 'truck', subject: [0, 14, 110], framing: 'extremeWide', az: 0.0, el: 0.2, dist: 250, truck: 0.12 });
  shot(3, { type: 'static', subject: [0, -60, 20], framing: 'extremeWide', az: 0.35, el: -0.12, dist: 330 });
  shot(4, { type: 'static', subject: [0, 0, 0], framing: 'extremeWide', az: 0.0, el: 1.15, dist: 340 });
  shot(5, { type: 'push', subject: [-48, 7, 178], framing: 'wide', az: 0.1, el: 0.06, dist: 26, push: 0.06 });
  // 6–10: the referee
  shot(6, { type: 'static', subject: 'ref', framing: 'wide', az: 0.0, el: -0.25, dist: 16 });
  shot(7, { type: 'static', subject: [1.5, 2.5, RZ + 1.5], framing: 'wide', az: 0.5, el: 0.06, dist: 13 });
  shot(8, { type: 'static', subject: 'ref', framing: 'cowboy', az: 0.0, el: 0.0, dist: 9 });
  at(8, 0, 'ref', 'express', 'determined');
  at(9, 0.05, 'ref', 'express', 'smug'); at(9, 0.1, 'ref', 'play', 'kick');
  at(9, 0.4, null, 'propThrow', 'ball', [0, RZ + 26], { duration: 0.6, height: 2.2, bounces: 0 });
  at(9, 1.0, null, 'propPath', 'ball', [[0, 0, 3.5, RZ + 26], [0.6, 0, -4, RZ + 36], [1.6, 0, -70, RZ + 46]]);
  shot(9, { type: 'static', subject: [0, -1, RZ + 28], framing: 'wide', az: 1.2, el: 0.06, dist: 30 });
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
  const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[,]$/, ''), end: loc(words[k + 1]?.t ?? Math.min(end, w.end + 0.25)), emph: EMPH.has(key(w.w)), line: w.line }));
  return [{ lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })), id: 'sky_A_hook', title: 'Sky League · Hook v4', description: 'lines 1-10', environment: S.environment, lighting: S.lighting, duration: +(end - start).toFixed(3), start, cast: S.cast, props: S.props, ropes: S.ropes, actions, shots, captions, fx: S.fx }];
}
