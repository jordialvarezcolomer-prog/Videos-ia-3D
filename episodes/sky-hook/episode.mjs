/**
 * EPISODE · "Sky League · HOOK v4" (lines 1–10 of the new hook audio, ~13 s)
 * ---------------------------------------------------------------------------
 * One floating island among heavenly clouds, perfectly divided between 32 countries (flag on every plot), fans with faces.
 * One camera shot per voice line (cut on the line's first word). The referee (narrator) waits on the front promenade,
 * the ball falls off the island edge on "Outside is just sky".
 */
import { readFileSync } from 'node:fs';
import { fanSpec, playerSpec, REFEREE } from '../../src/library/kits.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const EMPH = new Set(['town', 'league', 'clouds', 'thirty-two', 'thirty', 'two', 'country', 'rule', 'never', 'ever', 'sky', 'referee']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const P = Math.PI;
const RX = 50, RZ = 250;                          // the referee: centre of the front-row Spanish pitch (the whole island is the stadium)

function build() {
  const S = { id: 'A_hook', environment: 'skyIsland', first: 1, last: 10, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const at = (n, dt, who, verb, ...a) => S.actions.push([T(n) + dt, who, verb, ...a]);
  const shot = (n, spec) => S.shots.push({ line: n, t: T(n), ...spec });
  S.cast.ref = { spec: REFEREE, at: [RX, RZ], heading: 0, float: 3.4 };
  S.actions.push([-1, 'ref', 'express', 'smug']);
  // fans with faces standing on the wall in front of the Argentine pitch (front row, 2nd pitch: x -50, z 250; its front wall z 300, 6 high)
  const fan = (k, team, i, x, z) => { S.cast[k] = { spec: fanSpec(team, i), at: [x, z], heading: P, float: 6.3 }; S.actions.push([-1, k, 'express', 'happy']); at(5, 0.12 * i, k, 'overlay', 'cheer'); };
  fan('f1', 'argentina', 0, -62, 300); fan('f2', 'argentina', 1, -56, 300.4); fan('f3', 'argentina', 2, -50, 300); fan('f4', 'argentina', 3, -44, 300.4);
  S.props.ball = { type: 'soccerBall', at: [RX + 3, RZ + 3], bob: [0.25, 0.25, 0] };
  for (const n of [6, 7, 8, 9, 10]) at(n, 0, 'ref', 'talk', n === 8 ? 0.6 : n === 7 ? 1.3 : 1.6);
  // 1–5: the island, the stadium, the pitches, the flags, the fans
  // L1 = the hero frame: bright and close over the pitches (blade-level grass, mowing patterns, country paint, crowds, flags), then a fast pull-back that reveals the island
  shot(1, { hook: true, type: 'static', framing: 'extremeWide', ease: 'camera', trim: [0, 0], handheld: 0.004, from: { pos: [30, 120, 330], target: [30, 0, 170] }, to: { pos: [0, 330, 720], target: [0, -60, 40] } });
  // L2 = fly-over: the camera glides down the front row of pitches, between the stands, above the grass (every pitch has its own mowing pattern, painted end zones and crowd)
  shot(2, { type: 'static', framing: 'extremeWide', ease: 'linear', trim: [0, 0], handheld: 0.004, from: { pos: [-190, 20, 250], target: [-70, 1, 250] }, to: { pos: [110, 20, 250], target: [230, 1, 250] } });
  shot(3, { type: 'crane', subject: [0, -150, 40], framing: 'extremeWide', az: 0.9, el: -0.12, dist: 520, rise: 0.5, orbit: -0.55, push: 0.12 });   // rises through the clouds, orbiting the rock, to reveal the island
  shot(4, { type: 'push', subject: [0, 10, 20], framing: 'extremeWide', az: 0.0, el: 0.85, dist: 380, push: 0.08 });   // high 3/4 view: the 32 pitches AND their flags
  shot(5, { type: 'push', subject: [-53, 9, 300], framing: 'wide', az: P - 0.12, el: 0.06, dist: 20, push: 0.06 });
  // 6–10: the referee
  shot(6, { type: 'static', subject: 'ref', framing: 'wide', az: 0.0, el: -0.22, dist: 15 });
  // 7: a footballer runs up and kicks the ball OUT of the island; from then on balls fall for ever (envParams.ballsFrom)
  S.cast.kicker = { spec: playerSpec('brazil', 7), at: [RX, 340], heading: 0, float: 1.0 };
  S.props.ball2 = { type: 'soccerBall', at: [RX, 347.6] };
  at(7, 0.0, 'kicker', 'setPosition', RX, 340, 0); at(7, 0.0, null, 'propSet', 'ball2', [RX, 347.6]);
  at(7, 0.05, 'kicker', 'moveTo', [[RX, 345.6]], { style: 'run' }); at(7, 0.5, 'kicker', 'play', 'kick');
  at(7, 0.8, null, 'propPath', 'ball2', [[0, RX, 0.8, 347.6], [0.5, RX, 16, 368], [1.0, RX, 44, 396], [1.7, RX, 56, 436], [2.6, RX, 42, 490], [4.2, RX, -260, 600]]);
  S.envParams = { ballsFrom: T(7) + 1.5, cityFrom: T(9) - 0.05, cityTo: T(10) };
  shot(7, { type: 'truck', subject: 'kicker', framing: 'full', az: P - 0.5, el: 0.1, dist: 15, truck: 0.08 });
  shot(8, { type: 'static', subject: 'ref', framing: 'cowboy', az: 0.0, el: 0.0, dist: 9 });
  at(8, 0, 'ref', 'express', 'determined');
  shot(9, { type: 'push', subject: [0, -1130, 2000], framing: 'extremeWide', az: P, el: 0.75, dist: 1500, push: 0.06 });   // from the edge, high above the clouds, looking down and out: clouds, falling balls, the ground far, far below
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
  const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?]$/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
  return [{ envParams: S.envParams, captionStyle: 'pop1', lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })), id: 'sky_A_hook', title: 'Sky League · Hook v4', description: 'lines 1-10', environment: S.environment, lighting: S.lighting, duration: +(end - start).toFixed(3), start, cast: S.cast, props: S.props, ropes: S.ropes, actions, shots, captions, fx: S.fx }];
}
