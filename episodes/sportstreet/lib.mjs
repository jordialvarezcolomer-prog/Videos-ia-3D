// shared helpers for the 10 s Meme Street clips (no voice, music only). Times in `setup` are GLOBAL clip seconds; `off` shifts them to the segment clock.
import { HUS, kid67, PALMER, petrykSpec } from '../../src/library/meme_cast.js';
import { mewer, npc, mourner } from '../../src/library/memestreet_cast.js';
import { PLOTS as pl } from '../../src/scene/memestreet.js';
export { HUS, kid67, PALMER, petrykSpec, mewer, npc, mourner, pl };
export const P = Math.PI;
export const A = (k, lx, lz) => pl[k].at(lx, lz);
export const L = (k, lx, ly, lz) => { const [x, z] = pl[k].at(lx, lz); return [x, ly, z]; };
export const hd = (k, extra = 0) => pl[k].ry + extra;
export const cam = (from, to, target, tTarget, extra = {}) => ({ type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target }, to: { pos: to, target: tTarget || target }, ...extra });

/** clip = { id, env, duration, music, segs: [[t0,t1],...], setup(c, off) } → module pieces for tools/episode.mjs */
export function makeClip({ id, env, duration, music, segs, setup }) {
  const SEGMENTS = segs.map(([t0, t1], i) => {
    const off = t0, S = { id: `${id}_${i}`, first: i, last: i, environment: env, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [], t0, t1 };
    const loc = (t) => +(t - off).toFixed(3);
    const c = {
      S, off, loc,
      cast: (k, spec) => { S.cast[k] = spec; },
      prop: (k, spec) => { S.props[k] = spec; },
      at: (t, who, verb, ...args) => { if (t - off > -0.001) S.actions.push([Math.max(0, loc(t)), who, verb, ...args]); },
      t0: (who, verb, ...args) => S.actions.push([0, who, verb, ...args]),
      shot: (t, spec) => { if (t >= t0 - 1e-6 && t < t1 - 1e-6) S.shots.push({ t: loc(t), ...spec }); },
      shifted: (arr) => arr.map((t) => +(t - off).toFixed(3)),
    };
    setup(c, off);
    S.shots.sort((a, b) => a.t - b.t); if (S.shots[0].t > 0) S.shots[0].t = 0;
    return S;
  });
  const buildScenes = () => SEGMENTS.map((S) => ({
    captionStyle: 'pop1', lines: [], id: 'sc_' + S.id, title: id + ' ' + S.id, description: '', environment: S.environment, lighting: S.lighting,
    duration: +(S.t1 - S.t0).toFixed(3), start: S.t0, cast: S.cast, props: S.props, ropes: S.ropes, actions: S.actions, shots: S.shots, captions: [], fx: S.fx,
  }));
  return { SEGMENTS, buildScenes, DURATION: duration, MUSIC_FILE: music };
}
