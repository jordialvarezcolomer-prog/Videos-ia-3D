import { clamp, lerp } from "../lib/math";
/**
 * Pose = where the pelvis, hands and feet ARE; the rig solves knees and elbows, so feet stay planted and never sink.
 * L is screen-right when the character faces the camera (+x). Units: standard rig (≈3.7 tall).
 */
export type V3 = [number, number, number];
export type Pose = {
  p: V3;            // pelvis offset (y<0 bends the knees)
  r: V3;            // pelvis rotation
  s: V3;            // spine (torso over pelvis)
  h: V3;            // head over torso
  hl: V3; hr: V3;   // hands, in torso space (torso pivot at the waist, shoulders at y .92)
  fl: V3; fr: V3;   // ankles, in root space (y = 0 on the floor)
  tl: V3; tr: V3;   // foot [pitch, yaw, roll]
  el: V3; er: V3;   // elbow pole directions, in torso space
  kl: V3; kr: V3;   // knee pole directions, in root space
};
export const REST: Pose = {
  p: [0, 0, 0], r: [0, 0, 0], s: [0, 0, 0], h: [0, 0, 0],
  hl: [0.8, -0.12, 0.08], hr: [-0.8, -0.12, 0.08],
  fl: [0.27, 0, 0], fr: [-0.27, 0, 0], tl: [0, 0.12, 0], tr: [0, -0.12, 0],
  el: [0.5, -0.2, -1], er: [-0.5, -0.2, -1], kl: [0.12, 0, 1], kr: [-0.12, 0, 1],
};
export const pose = (o: Partial<Pose> = {}, base: Pose = REST): Pose => ({ ...base, ...o });
const KEYS = Object.keys(REST) as (keyof Pose)[];
export const mix = (a: Pose, b: Pose, t: number): Pose => {
  const o = {} as Pose;
  for (const k of KEYS) o[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t), lerp(a[k][2], b[k][2], t)];
  return o;
};
/** swap left and right */
export const mirror = (p: Pose): Pose => {
  const mx = (v: V3): V3 => [-v[0], v[1], v[2]], mr = (v: V3): V3 => [v[0], -v[1], -v[2]];
  return { p: mx(p.p), r: mr(p.r), s: mr(p.s), h: mr(p.h), hl: mx(p.hr), hr: mx(p.hl), fl: mx(p.fr), fr: mx(p.fl), tl: mr(p.tr), tr: mr(p.tl), el: mx(p.er), er: mx(p.el), kl: mx(p.kr), kr: mx(p.kl) };
};
/** snap into the pose in the first part of the interval with a little overshoot, then hold: the "hit" of a dance */
export const pop = (u: number, reach = 0.62, over = 1.1) => { const t = clamp(u / reach) - 1; return 1 + (over + 1) * t * t * t + over * t * t; };
export type Key = { b: number; p: Pose; reach?: number; over?: number };
export const sample = (ks: Key[], b: number): Pose => {
  if (b <= ks[0].b) return ks[0].p;
  for (let i = 1; i < ks.length; i++) if (b < ks[i].b) {
    // the key's beat is when the pose LANDS: travel happens just before it
    const k = ks[i], a = ks[i - 1], u = (b - a.b) / (k.b - a.b), travel = k.reach ?? 0.7, x = clamp((u - (1 - travel)) / travel);
    const e = x < 1 ? x * x * (3 - 2 * x) : 1;
    return mix(a.p, k.p, lerp(e, Math.pow(x, 0.7), 0.35));
  }
  return ks[ks.length - 1].p;
};
/**
 * Beat-locked body: poses + follow-through (hands and head arrive a hair late and overshoot) + knee bounce.
 * bounce = |sin| on every beat, lowest exactly on the hit.
 */
export const dance = (ks: Key[], b: number, o: { bounce?: number; bob?: number; lag?: number; rate?: number } = {}): Pose => {
  const { bounce = 0.13, bob = 0.09, lag = 0.09, rate = 1 } = o;
  const now = sample(ks, b), late = sample(ks, b - lag), later = sample(ks, b - lag * 1.8), before = sample(ks, b - lag * 3);
  const follow = (a: V3, l: V3, q: V3, k: number): V3 => [l[0] + (l[0] - q[0]) * k, l[1] + (l[1] - q[1]) * k, l[2] + (l[2] - q[2]) * k];
  const down = 1 - Math.abs(Math.sin(b * rate * Math.PI));
  return {
    ...now,
    p: [now.p[0], now.p[1] - bounce * down * down, now.p[2]],
    hl: follow(now.hl, late.hl, before.hl, 0.1), hr: follow(now.hr, late.hr, before.hr, 0.1),
    s: [now.s[0] + bob * 0.5 * down, now.s[1], now.s[2]],
    h: [later.h[0] + bob * down, later.h[1], later.h[2]],
  };
};
