import { dance, mix, pose, pop, REST, type Key, type Pose, type V3 } from "./engine";
import { clamp, lerp, smooth, outBack } from "../lib/math";
/**
 * Original routines in the grammar measured on the reference: a pose lands on every beat, knees pump, one foot is always
 * planted, hands travel close to chest and face. t = beats since the dance began.
 */
const k = (b: number, o: Partial<Pose>, reach?: number): Key => ({ b, p: pose(o), reach });

// ───────── stray dog: smooth paws around chin and belly, crossing steps, a proud finish ─────────
const DOG: Key[] = [
  k(0, { p: [0, -0.1, 0] }),
  k(1, { p: [0.1, -0.14, 0], r: [0, 0.25, 0.05], s: [0.02, -0.1, -0.1], h: [0, 0.1, 0.16], fr: [-0.1, 0.2, 0.3], tr: [-0.4, 0, 0], hl: [1.25, 0.75, 0.35], hr: [-0.1, 0.3, 0.55], el: [0.3, -1, -0.2], er: [-1, -0.2, 0.1] }),
  k(2, { p: [0, -0.18, 0], r: [0, -0.1, 0], h: [0.05, 0, -0.14], fr: [-0.22, 0, 0.16], hl: [0.12, 1.12, 0.62], hr: [-0.06, 0.34, 0.56], el: [1, -0.4, 0.1], er: [-1, -0.2, 0.1] }),
  k(3, { p: [-0.1, -0.14, 0], r: [0, -0.25, -0.05], s: [0.02, 0.1, 0.1], h: [0, -0.1, -0.16], fl: [0.1, 0.2, 0.3], tl: [-0.4, 0, 0], hr: [-1.25, 0.75, 0.35], hl: [0.1, 0.3, 0.55], er: [-0.3, -1, -0.2], el: [1, -0.2, 0.1] }),
  k(4, { p: [0, -0.26, 0], h: [0.18, 0, 0], fl: [0.32, 0, 0.05], fr: [-0.32, 0, 0.05], hl: [0.13, 0.14, 0.55], hr: [-0.13, 0.14, 0.55], el: [1, 0, -0.2], er: [-1, 0, -0.2] }),
  k(5, { p: [0.12, -0.05, 0], r: [0, 0.35, 0.02], s: [-0.05, 0.1, -0.16], h: [-0.08, 0.25, 0.2], fr: [-0.2, 0.42, -0.12], tr: [0.5, 0, 0], hl: [0.72, 1.62, 0.42], hr: [-0.72, 0.25, 0.42], el: [1, 0.2, 0], er: [-1, -0.3, -0.4] }, 0.8),
  k(6, { p: [0, -0.24, 0], r: [0, 0, 0], s: [0.1, 0, 0], h: [0.1, 0, -0.1], fl: [0.36, 0, 0], hl: [0.95, 0.42, 0.5], hr: [-0.95, 0.42, 0.5], el: [1, -0.2, -0.3], er: [-1, -0.2, -0.3] }),
  k(7, { p: [-0.12, -0.05, 0], r: [0, -0.35, -0.02], s: [-0.05, -0.1, 0.16], h: [-0.08, -0.25, -0.2], fl: [0.2, 0.42, -0.12], tl: [0.5, 0, 0], hr: [-0.72, 1.62, 0.42], hl: [0.72, 0.25, 0.42], er: [-1, 0.2, 0], el: [1, -0.3, -0.4] }, 0.8),
  // the shades land on 8: both paws open
  k(8, { p: [0, -0.3, 0], s: [-0.12, 0, 0], h: [-0.12, 0, 0], fl: [0.46, 0, 0.02], fr: [-0.46, 0, 0.02], hl: [1.36, 1.2, 0.3], hr: [-1.36, 1.2, 0.3], el: [0.2, -1, -0.2], er: [-0.2, -1, -0.2] }, 0.5),
  k(9, { p: [0.14, -0.2, 0], r: [0, 0.2, 0.08], s: [0, 0.05, -0.14], h: [0.04, 0.1, 0.2], fr: [-0.4, 0, 0.1], hl: [0.2, 0.92, 0.6], hr: [-0.2, 0.7, 0.62], el: [1, 0.1, 0], er: [-1, 0.1, 0] }),
  k(10, { p: [-0.14, -0.2, 0], r: [0, -0.2, -0.08], s: [0, -0.05, 0.14], h: [0.04, -0.1, -0.2], fl: [0.4, 0, 0.1], hl: [0.2, 0.7, 0.62], hr: [-0.2, 0.92, 0.6], el: [1, 0.1, 0], er: [-1, 0.1, 0] }),
  k(11, { p: [0, -0.34, 0], s: [0.16, 0, 0], h: [0.15, 0, 0], fl: [0.4, 0, 0], fr: [-0.4, 0, 0], hl: [0.13, 0.2, 0.55], hr: [-0.13, 0.2, 0.55], el: [1, 0, -0.2], er: [-1, 0, -0.2] }),
  // freeze: chin on paw, hip out
  k(11.7, { p: [0.16, -0.04, 0], r: [0, 0.3, 0.1], s: [-0.06, -0.05, -0.16], h: [-0.06, -0.15, 0.14], fr: [-0.42, 0, 0.12], tr: [0, -0.4, 0], hl: [0.2, 1.16, 0.62], hr: [-0.14, 0.52, 0.58], el: [1, -0.5, 0.1], er: [-1, -0.2, 0.1] }, 0.9),
];
export const dogDance = (b: number) => dance(DOG, b, { bounce: 0.13, lag: 0.1 });

// ───────── hook: the silly hip shake. Back to the crowd, hands on knees, two shakes per beat, a big side pop to finish ─────────
export const TWERK_YAW = 2.3;
export const twerkDance = (b: number): Pose => {
  const n = Math.floor(b), last = clamp((b - 3) / 0.25), w = Math.sin(b * 4 * Math.PI) * (1 - last * 0.4), side = Math.sin(b * Math.PI) * 0.16 * (1 - last) + 0.3 * outBack(last, 2) * (b >= 3 ? 1 : 0);
  const low = b < 3 ? 0.06 * (n % 2) : 0;   // drops a little lower every other beat
  return pose({
    p: [side, -0.5 - low + 0.1 * w, -0.24 - 0.14 * w], r: [0.5 + 0.5 * w, 0, -side * 0.9 + 0.1 * Math.cos(b * 4 * Math.PI)], s: [0.22 - 0.42 * w, -0.5, side * 0.6], h: [-0.4, -1.35, 0.12 * Math.sin(b * Math.PI)],
    fl: [0.62, 0, 0], fr: [-0.62, 0, 0], tl: [0, 0.45, 0], tr: [0, -0.45, 0], kl: [0.8, 0, 1], kr: [-0.8, 0, 1],
    hl: [0.78, 0.02, 0.62], hr: [-0.78, 0.02, 0.62], el: [1, 0.3, -0.2], er: [-1, 0.3, -0.2],
  });
};

// ───────── bodybuilder: the robot. Snap, lock, tremble; the joints move one at a time ─────────
const bot = (o: Partial<Pose>): Partial<Pose> => ({ p: [0, -0.12, 0], fl: [0.46, 0, 0], fr: [-0.46, 0, 0], el: [1, 0, 0], er: [-1, 0, 0], ...o });
const upDown = (s: number): Partial<Pose> => ({ hl: s > 0 ? [1.12, 1.55, 0.2] : [1.12, 0.3, 0.25], hr: s > 0 ? [-1.12, 0.3, 0.25] : [-1.12, 1.55, 0.2] });
const ROBOT: Pose[] = [
  pose(bot({ ...upDown(1), h: [0, 0, 0] })),
  pose(bot({ ...upDown(-1), s: [0, 0.3, 0], h: [0, -0.3, 0.22], p: [0.12, -0.2, 0] })),
  pose(bot({ ...upDown(1), s: [0, -0.3, 0], h: [0, 0.3, -0.22], p: [-0.12, -0.2, 0] })),
  pose(bot({ hl: [0.72, 0.72, 0.95], hr: [-0.72, 0.72, 0.95], s: [0.2, 0, 0], h: [-0.1, 0, 0], p: [0, -0.3, 0] })),
  pose(bot({ hl: [0.72, 1.3, 0.8], hr: [-0.72, 0.25, 0.85], s: [0.05, 0.55, 0], h: [0, -0.5, 0], r: [0, 0.2, 0], fr: [-0.4, 0.5, 0.25], p: [0.16, -0.06, 0] })),
  pose(bot({ hl: [0.72, 0.25, 0.85], hr: [-0.72, 1.3, 0.8], s: [0.05, -0.55, 0], h: [0, 0.5, 0], r: [0, -0.2, 0], fl: [0.4, 0.5, 0.25], p: [-0.16, -0.06, 0] })),
  pose(bot({ hl: [1.55, 0.92, 0.1], hr: [-1.55, 0.92, 0.1], el: [0.2, -1, 0], er: [-0.2, -1, 0], h: [0, 0, 0.25], p: [0, -0.34, 0] })),
  pose(bot({ hl: [1.02, 1.62, 0.12], hr: [-1.02, 1.62, 0.12], el: [1, -0.15, 0.05], er: [-1, -0.15, 0.05], s: [-0.1, 0, 0], p: [0, -0.16, 0], fl: [0.52, 0, 0], fr: [-0.52, 0, 0] })),
];
export const robotDance = (b: number): Pose => {
  const n = Math.min(7, Math.floor(b)), u = b - n, a = ROBOT[Math.max(0, n - 1)], z = ROBOT[n], at = (d: number) => clamp((u - d) / 0.2), snap = (d: number) => { const x = at(d); return x >= 1 ? 1 : x * x * (3 - 2 * x); };
  // legs and hips lock first, then the arms, the head clicks last
  const P0 = mix(a, z, snap(0)), arms = mix(a, z, snap(0.12)), head = mix(a, z, snap(0.3)), q = (d: number) => (u > d + 0.2 ? Math.exp(-(u - d - 0.2) * 9) * Math.sin(u * 60) : 0), tick = u > 0.62 && n < 7 ? 0.14 * (n % 2 ? 1 : -1) * clamp((u - 0.62) / 0.12) * (1 - clamp((u - 0.9) / 0.1)) : 0;
  const j = q(0.12) * 0.045, v = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
  return { ...P0, p: v(P0.p, -0.06 * Math.exp(-u * 8)), hl: v(arms.hl, j), hr: v(arms.hr, -j), el: arms.el, er: arms.er, s: [P0.s[0], P0.s[1] + tick, P0.s[2]], h: [head.h[0] + q(0.3) * 0.05, head.h[1] - tick * 1.6, head.h[2]] };
};

// ───────── the anti-dance: a plank with a knee problem ─────────
export const cringeDance = (b: number): Pose => {
  const n = Math.floor(b), u = b - n, tick = u < 0.18 ? u / 0.18 : u < 0.5 ? 1 : 1 - clamp((u - 0.5) / 0.14), s = n % 2 ? 1 : -1;   // robotic: snap, hold, snap back
  const L = s > 0 ? tick : 0, R = s < 0 ? tick : 0;
  return pose({ p: [0, -0.03 - 0.05 * tick, 0], h: [0, s * 0.12 * tick, 0], hl: [0.74, -0.12, 0.02], hr: [-0.74, -0.12, 0.02], el: [0, 0, -1], er: [0, 0, -1], fl: [0.24, 0, 0], fr: [-0.24, 0, 0], tl: [0.42 * L, 0, 0], tr: [0.42 * R, 0, 0], kl: [-0.35 * L, 0, 1], kr: [0.35 * R, 0, 1] });
};

// ───────── champ: running man → cross-step, torso forward, 90° arm pumps ─────────
export const champDance = (b: number): Pose => {
  const run = (): Pose => {
    const n = Math.floor(b), u = b - n, up = u < 0.5 ? smooth(u / 0.5) : 1, dn = u < 0.5 ? 0 : smooth((u - 0.5) / 0.5), lead = n % 2;
    // first half: `lead` knee drives up while the other slides back under him; second half: it stamps in front
    const lift = (1 - dn) * Math.sin(up * Math.PI * 0.5), z = (x: number) => x;
    const A: V3 = [0.24, 0.74 * lift, z(lerp(-0.42, 0.22, up) + 0.18 * dn)], B: V3 = [0.24, 0.02, lerp(0.4, -0.42, up)];
    const sw = Math.cos(b * Math.PI) * 1, f = lead ? [A, B] : [B, A];
    const arm = (s: number, d: number): V3 => [s * 0.7, 0.62 + 0.46 * d, 0.06 + 0.74 * d];
    return pose({ p: [0, -0.16 + 0.1 * lift, 0], r: [0.1, 0, 0], s: [0.2, sw * 0.22, 0], h: [-0.22, -sw * 0.12, 0], fl: [f[0][0], f[0][1], f[0][2]], fr: [-f[1][0], f[1][1], f[1][2]], tl: [lead ? 0.5 * lift : 0.35 * up, 0, 0], tr: [lead ? 0.35 * up : 0.5 * lift, 0, 0], hl: arm(1, -sw * 0.9 + 0.1), hr: arm(-1, sw * 0.9 + 0.1), el: [0.35, -0.5, -1], er: [-0.35, -0.5, -1] });
  };
  const c = (b: number, s: number): Pose => pose({ p: [s * 0.22, -0.2, 0], r: [0.08, -s * 0.45, 0], s: [0.16, -s * 0.2, -s * 0.16], h: [-0.14, s * 0.45, s * 0.12], fl: s > 0 ? [0.5, 0, -0.1] : [-0.42, 0.0, 0.3], fr: s > 0 ? [0.42, 0, 0.3] : [-0.5, 0, -0.1], tl: [s > 0 ? 0 : 0.3, 0.2, 0], tr: [s > 0 ? 0.3 : 0, -0.2, 0], hl: s > 0 ? [1.2, 1.25, 0.5] : [0.1, 0.72, 0.62], hr: s > 0 ? [-0.1, 0.72, 0.62] : [-1.2, 1.25, 0.5], el: [1, -0.4, -0.2], er: [-1, -0.4, -0.2] });
  const X: Key[] = [];
  for (let i = 6; i <= 11; i++) { const s = i % 2 ? -1 : 1; X.push({ b: i, p: c(i, s) }); X.push({ b: i + 0.5, p: pose({ p: [0, 0.02, 0], r: [0.08, 0, 0], s: [0.1, 0, 0], h: [-0.1, 0, 0], fl: [0.5, 0.14, 0], fr: [-0.5, 0.14, 0], hl: [0.75, 0.62, 0.55], hr: [-0.75, 0.62, 0.55] }) }); }
  X.push({ b: 11.9, p: pose({ p: [0, -0.12, 0], s: [-0.1, 0, 0.06], h: [-0.12, 0.1, 0.1], fl: [0.55, 0, 0.05], fr: [-0.5, 0, 0], hl: [0.98, 1.92, 0.12], hr: [-0.5, 0.5, 0.5], el: [1, 0.3, 0], er: [-1, -0.2, -0.5] }), reach: 0.9 });
  if (b < 5.75) return run();
  if (b < 6) return mix(run(), X[0].p, smooth((b - 5.75) / 0.25));
  return dance(X, b, { bounce: 0.08, lag: 0.05, rate: 2 });
};

// ───────── grandma: crouch groove → wide shuffle → arms-crossed spin and a cold freeze ─────────
const wide = (o: Partial<Pose>): Partial<Pose> => ({ p: [0, -0.4, 0], fl: [0.52, 0, 0.05], fr: [-0.52, 0, 0.05], tl: [0, 0.45, 0], tr: [0, -0.45, 0], kl: [0.7, 0, 1], kr: [-0.7, 0, 1], ...o });
const G1: Key[] = [
  k(0, wide({ s: [0.16, 0, 0], h: [0.1, 0, 0], hl: [0.7, 0.5, 0.5], hr: [-0.7, 0.5, 0.5] })),
  k(1, wide({ p: [0.12, -0.42, 0], s: [0, 0.1, -0.12], h: [-0.18, 0.2, 0.2], hl: [1.05, 1.88, 0.25], hr: [-0.5, 0.35, 0.5], el: [1, 0, 0.2], er: [-1, 0, -0.4] })),
  k(2, wide({ p: [0.12, -0.52, 0], s: [0.24, 0.1, -0.1], h: [0.1, 0.1, 0.1], hl: [1.0, 0.0, 0.6], hr: [-0.5, 0.35, 0.5], el: [1, 0, -0.3], er: [-1, 0, -0.4] })),
  k(3, wide({ p: [-0.12, -0.42, 0], s: [0, -0.1, 0.12], h: [-0.18, -0.2, -0.2], hr: [-1.05, 1.88, 0.25], hl: [0.5, 0.35, 0.5], er: [-1, 0, 0.2], el: [1, 0, -0.4] })),
  k(4, wide({ p: [-0.12, -0.52, 0], s: [0.24, -0.1, 0.1], h: [0.1, -0.1, -0.1], hr: [-1.0, 0.0, 0.6], hl: [0.5, 0.35, 0.5], er: [-1, 0, -0.3], el: [1, 0, -0.4] })),
  k(5, wide({ s: [0.05, 0.25, 0], h: [0, -0.45, 0.12], hl: [0.36, 1.3, 0.6], hr: [-0.36, 0.95, 0.62], el: [1, 0, 0], er: [-1, 0, 0] })),
  k(6, wide({ s: [0.05, -0.25, 0], h: [0, 0.45, -0.12], hl: [0.36, 0.95, 0.62], hr: [-0.36, 1.3, 0.6], el: [1, 0, 0], er: [-1, 0, 0] })),
  k(7, wide({ p: [0, -0.6, 0], s: [0.3, 0, 0], h: [0.22, 0, 0], hl: [0.2, 0.42, 0.62], hr: [-0.2, 0.42, 0.62], el: [1, 0, 0], er: [-1, 0, 0] })),
  k(8, wide({ p: [0, -0.2, 0], s: [-0.14, 0, 0], h: [-0.16, 0, 0], hl: [1.4, 1.4, 0.1], hr: [-1.4, 1.4, 0.1], el: [0.3, -1, 0], er: [-0.3, -1, 0] }), 0.5),
];
const shuffle = (b: number): Pose => {
  // two quick steps per beat travelling sideways; arms at wide angles, shoulders rolling
  const t = b - 8, dir = t < 1.5 ? 1 : t < 4.5 ? -1 : 1, x = t < 1.5 ? lerp(0, 0.7, t / 1.5) : t < 4.5 ? lerp(0.7, -0.7, (t - 1.5) / 3) : lerp(-0.7, 0, (t - 4.5) / 1.5);
  const q = t * 2, n = Math.floor(q), u = smooth(q - n), open = n % 2 ? 1 - u : u, up = Math.sin((q - n) * Math.PI), roll = Math.sin(t * Math.PI);
  const tw = (n % 2 ? 1 - 2 * u : 2 * u - 1) * 0.55;
  return pose({
    p: [x, -0.24 + 0.09 * up, 0], r: [0, dir * 0.22, 0], s: [0.1, -dir * 0.15 + roll * 0.18, roll * 0.24], h: [-0.02, -dir * 0.1, -roll * 0.24],
    fl: [x + 0.2 + 0.32 * open, 0.13 * up * (dir > 0 ? 1 : 0.4), 0.02], fr: [x - 0.2 - 0.32 * open, 0.13 * up * (dir < 0 ? 1 : 0.4), 0.02], tl: [0, tw, 0], tr: [0, -tw, 0], kl: [0.4 + tw * 0.4, 0, 1], kr: [-0.4 - tw * 0.4, 0, 1],
    hl: [1.5, 1.0 + roll * 0.55, 0.15], hr: [-1.5, 1.0 - roll * 0.55, 0.15], el: [0.1, -1, -0.3], er: [-0.1, -1, -0.3],
  });
};
const CROSS: Partial<Pose> = { hl: [-0.28, 0.72, 0.52], hr: [0.28, 0.6, 0.58], el: [1, -0.6, 0.2], er: [-1, -0.6, 0.2] };
const FREEZE = pose({ ...CROSS, p: [0.08, -0.04, 0], r: [0, 0, 0.05], s: [-0.06, -0.42, 0.02], h: [0.02, -1.15, 0], fl: [0.34, 0, 0], fr: [-0.34, 0, 0.12], tr: [0, -0.4, 0] });
export const SPIN_AT = 14, FREEZE_AT = 17;
export const grannyDance = (b: number): { pose: Pose; yaw: number } => {
  if (b < 8) return { pose: dance(G1, b, { bounce: 0.12, bob: 0.13, lag: 0.09 }), yaw: 0 };
  if (b < 13.6) { const w = clamp((b - 8) / 0.4); return { pose: mix(G1[G1.length - 1].p, shuffle(b), w), yaw: 0 }; }
  const tight = pose({ ...CROSS, p: [0, -0.12, 0], fl: [0.13, 0, 0], fr: [-0.13, 0, 0], tl: [0.3, 0, 0], tr: [0.3, 0, 0], h: [0.05, 0, 0] });
  // three and a bit turns: wind up, whip, lock
  const u = clamp((b - SPIN_AT) / (FREEZE_AT - SPIN_AT)), yaw = b < SPIN_AT ? -0.5 * smooth((b - 13.6) / 0.4) : lerp(-0.5, Math.PI * 6 + 2.25, u < 0.12 ? u * u * 4 : 1 - (1 - (u * 0.88 + 0.12 * u)) ** 1.9);
  const p = b < SPIN_AT ? mix(shuffle(b), tight, smooth((b - 13.6) / 0.4)) : mix(tight, FREEZE, pop((b - FREEZE_AT + 0.35) / 0.6, 1, 0.9) * (b > FREEZE_AT - 0.35 ? 1 : 0));
  return { pose: p, yaw: b >= FREEZE_AT ? Math.PI * 6 + 2.25 : yaw };
};

// ───────── everything that is not a dance ─────────
export const walk = (ph: number, o: { swagger?: number; stride?: number } = {}): Pose => {
  const { swagger = 0.1, stride = 0.42 } = o, a = Math.sin(ph), c = Math.cos(ph), L = (s: number): V3 => [0.2 * s, Math.max(0, s > 0 ? c : -c) * 0.24, (s > 0 ? a : -a) * stride];
  return pose({ p: [0, -0.07 + 0.05 * Math.abs(c), 0], r: [0, a * 0.14, 0], s: [0.02, -a * 0.28, c * swagger], h: [0, a * 0.14, -c * swagger * 0.8], fl: L(1), fr: L(-1), tl: [Math.max(0, -a) * 0.5, 0, 0], tr: [Math.max(0, a) * 0.5, 0, 0], hl: [0.84, 0.1, 0.1 - a * 0.55], hr: [-0.84, 0.1, 0.1 + a * 0.55] });
};
export const idle = (t: number): Pose => pose({ p: [0, -0.05 - 0.03 * Math.sin(t * 0.2), 0], s: [0.02 * Math.sin(t * 0.2 + 1), 0, 0], h: [0.03 * Math.sin(t * 0.2 - 0.6), 0.06 * Math.sin(t * 0.07), 0] });
export const P = {
  flexUp: pose({ p: [0, -0.16, 0], s: [-0.1, 0, 0], h: [0.02, 0, 0], fl: [0.46, 0, 0], fr: [-0.46, 0, 0], hl: [1.02, 1.62, 0.12], hr: [-1.02, 1.62, 0.12], el: [1, -0.15, 0.05], er: [-1, -0.15, 0.05] }),
  flexSide: pose({ p: [0.06, -0.22, 0], r: [0, -0.6, 0], s: [0.06, 0, 0], h: [0, 0.55, 0.06], fl: [0.4, 0, 0.12], fr: [-0.4, 0, -0.1], hl: [0.05, 0.52, 0.72], hr: [-0.1, 0.36, 0.72], el: [1, -0.2, 0], er: [-1, -0.2, -0.3] }),
  flexCrab: pose({ p: [0, -0.32, 0.05], s: [0.36, 0, 0], h: [-0.26, 0, 0], fl: [0.52, 0, 0], fr: [-0.52, 0, 0], hl: [0.3, 0.38, 0.72], hr: [-0.3, 0.38, 0.72], el: [1, 0.25, 0], er: [-1, 0.25, 0] }),
  fours: pose({ p: [0, -0.34, -0.55], r: [1.28, 0, 0], s: [0.12, 0, 0], h: [-1.28, 0, 0], fl: [0.24, 0, -0.6], fr: [-0.24, 0, -0.6], hl: [0.32, 0.98, 1.0], hr: [-0.32, 0.98, 1.0], el: [0.1, -1, 0], er: [-0.1, -1, 0], kl: [0, 0, 1], kr: [0, 0, 1] }),
  kneel: pose({ p: [0, -0.72, -0.1], r: [0.12, 0, 0], s: [0.4, 0, 0], h: [0.45, 0, 0], fl: [0.32, 0, -0.62], fr: [-0.32, 0, -0.62], tl: [1.1, 0, 0], tr: [1.1, 0, 0], hl: [0.5, 0.05, 0.78], hr: [-0.5, 0.05, 0.78] }),
  arms: pose({ ...CROSS, p: [0, -0.02, 0], s: [-0.08, 0, 0], h: [-0.06, 0, 0], fl: [0.36, 0, 0], fr: [-0.36, 0, 0] }),
  shock: pose({ p: [0, -0.12, -0.05], s: [-0.18, 0, 0], h: [-0.05, 0, 0], fl: [0.36, 0, 0], fr: [-0.36, 0, 0.05], hl: [0.72, 1.5, 0.35], hr: [-0.72, 1.5, 0.35], el: [1, -0.3, 0], er: [-1, -0.3, 0] }),
  point: pose({ p: [0, -0.06, 0], s: [-0.1, 0.25, 0], h: [0, -0.1, 0.1], fl: [0.36, 0, 0], fr: [-0.36, 0, 0], hl: [0.95, 0.9, 1.0], hr: [-0.35, 0.4, 0.55], el: [1, -0.6, 0], er: [-1, -0.2, -0.3] }),
  belly: pose({ p: [0, -0.1, 0], s: [0.3, 0, 0], h: [-0.25, 0, 0], fl: [0.3, 0, 0], fr: [-0.3, 0, 0], hl: [0.2, 0.36, 0.62], hr: [-0.2, 0.36, 0.62], el: [1, 0, 0], er: [-1, 0, 0] }),
  airX: pose({ p: [0, 0, 0], s: [-0.2, 0, 0], h: [-0.2, 0, 0], fl: [0.75, 0.32, 0.1], fr: [-0.75, 0.32, -0.1], hl: [1.45, 1.6, 0.1], hr: [-1.45, 1.6, 0.1] }),
  crouch: pose({ p: [0, -0.62, -0.08], s: [0.55, 0, 0], h: [-0.4, 0, 0], fl: [0.32, 0, 0], fr: [-0.32, 0, 0], hl: [0.85, 0.35, -0.6], hr: [-0.85, 0.35, -0.6] }),
  tuck: pose({ p: [0, -0.1, 0], s: [0.55, 0, 0], h: [0.4, 0, 0], fl: [0.25, 0.8, 0.45], fr: [-0.25, 0.8, 0.45], hl: [0.4, 0.2, 0.75], hr: [-0.4, 0.2, 0.75] }),
  back: pose({ p: [-0.05, -0.22, -0.05], r: [0.25, 0.75, 0], s: [0.85, 0, 0.1], h: [-0.7, -0.5, 0.15], fl: [0.36, 0, 0.12], fr: [-0.36, 0, -0.1], hl: [0.45, 0.12, -0.42], hr: [-0.2, 0.3, 0.75], el: [1, 0.2, -0.6], er: [-1, 0, 0] }),
  walker: pose({ p: [0, -0.1, 0], s: [0.24, 0, 0], h: [-0.14, 0, 0], hl: [0.66, 0.36, 0.66], hr: [-0.66, 0.36, 0.66], el: [0.6, -0.4, -1], er: [-0.6, -0.4, -1] }),
  throwUp: pose({ p: [0, -0.02, 0], s: [-0.2, 0, 0], h: [-0.16, 0, 0], fl: [0.42, 0, 0], fr: [-0.42, 0, 0], hl: [1.15, 1.75, 0.3], hr: [-1.15, 1.75, 0.3], el: [1, -0.2, 0], er: [-1, -0.2, 0] }),
  windUp: pose({ p: [0, -0.24, 0], s: [0.32, 0, 0], h: [0.05, 0, 0], fl: [0.36, 0, 0], fr: [-0.36, 0, 0], hl: [0.5, 0.35, 0.62], hr: [-0.5, 0.35, 0.62] }),
  bow: pose({ p: [0, -0.08, -0.18], r: [0.35, 0, 0], s: [0.75, 0, 0], h: [0.35, 0, 0], hl: [0.72, 0.1, 0.25], hr: [-0.2, 0.55, 0.55], er: [-1, 0, 0] }),
  sit: pose({ p: [0, -0.52, 0], s: [-0.1, 0, 0], h: [0.05, 0, 0.08], fl: [0.28, 0.02, 0.72], fr: [-0.14, 0.34, 0.8], tl: [-0.1, 0.1, 0], tr: [-0.4, 0, 0], hl: [0.95, 0.42, 0.42], hr: [-0.95, 0.42, 0.42], el: [1, 0, -0.4], er: [-1, 0, -0.4] }),
};
/** settle from a to b between beats/frames with a springy arrival */
export const go = (a: Pose, b: Pose, u: number, over = 1.1) => mix(a, b, u <= 0 ? 0 : u >= 1 ? 1 : outBack(u, over));
export { REST };
