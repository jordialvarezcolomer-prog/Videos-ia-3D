/**
 * EASING LIBRARY
 * ---------------------------------------------------------------------------
 * Every function maps normalised time t ∈ [0,1] → progress p (p(0)=0, p(1)=1).
 *
 * Measured reference (tools/analysis/easing_fit.py over 71 shots of the three
 * reference videos): camera moves follow `smoothstep` (cubic Hermite, what
 * Blender's default auto-clamped Bézier gives for a 2-key move). Edge speed is
 * ~0.3× peak because the editor cuts while the camera is still moving.
 *
 * Rule of thumb used across the library (see docs/MOTION.md):
 *   - camera moves            → smoothstep / sineInOut   (gentle, symmetric)
 *   - body weight shifts      → cubicBezier(.45,0,.25,1) (slow start, decisive settle)
 *   - fast limb strikes       → expoOut / cubicBezier(.15,.85,.3,1)
 *   - anticipations           → sineInOut (short) – never linear
 *   - UI / captions pop       → backOut(1.7)
 *   - falling under gravity   → quadIn (true parabola), rising → quadOut
 */

export const linear = (t) => t;

export const smoothstep = (t) => t * t * (3 - 2 * t);
export const smootherstep = (t) => t * t * t * (t * (6 * t - 15) + 10);

export const sineIn = (t) => 1 - Math.cos((t * Math.PI) / 2);
export const sineOut = (t) => Math.sin((t * Math.PI) / 2);
export const sineInOut = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

export const quadIn = (t) => t * t;
export const quadOut = (t) => 1 - (1 - t) * (1 - t);
export const quadInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export const cubicIn = (t) => t * t * t;
export const cubicOut = (t) => 1 - Math.pow(1 - t, 3);
export const cubicInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const quartOut = (t) => 1 - Math.pow(1 - t, 4);
export const quintOut = (t) => 1 - Math.pow(1 - t, 5);

export const expoIn = (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10));
export const expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const expoInOut = (t) =>
  t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;

/** Overshoots then settles. s = overshoot amount (1.70158 ≈ 10 %). */
export const backOut = (s = 1.70158) => (t) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
export const backIn = (s = 1.70158) => (t) => (s + 1) * t * t * t - s * t * t;
/** Anticipation built-in: dips below 0 first, then overshoots past 1. */
export const backInOut = (s = 1.70158) => {
  const c = s * 1.525;
  return (t) =>
    t < 0.5
      ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2;
};

/** Damped oscillation that lands on 1 – useful for "settle" after an impact. */
export const elasticOut = (freq = 3, decay = 6) => (t) =>
  t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-decay * t) * Math.cos(2 * Math.PI * freq * t) * (1 - t);

/**
 * Settle: fast approach with a single soft overshoot and an organic return.
 * Analytic under-damped spring response normalised so p(1) = 1 exactly.
 * zeta ∈ (0,1): lower → more overshoot. omega in rad per unit time.
 */
export const settle = (zeta = 0.55, omega = 12) => {
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const raw = (t) => 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
  const end = raw(1);
  return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : raw(t) + (1 - end) * smoothstep(t));
};

/**
 * CSS-style cubic Bézier timing function (P0=(0,0), P3=(1,1)).
 * x(u) is solved with Newton–Raphson, falling back to bisection – identical to
 * the browser/After Effects behaviour so curves authored in a graph editor can
 * be pasted here 1:1.
 */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (u) => ((ax * u + bx) * u + cx) * u;
  const sy = (u) => ((ay * u + by) * u + cy) * u;
  const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
  const solve = (x) => {
    let u = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(u) - x;
      if (Math.abs(e) < 1e-7) return u;
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= e / d;
    }
    let lo = 0, hi = 1; u = x;
    for (let i = 0; i < 40; i++) {
      const v = sx(u);
      if (Math.abs(v - x) < 1e-7) break;
      if (x > v) lo = u; else hi = u;
      u = (lo + hi) / 2;
    }
    return u;
  };
  const f = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : sy(solve(t)));
  f.bezier = [x1, y1, x2, y2];
  return f;
}

/** Numerical derivative helper (used by tests and the graph inspector). */
export const derivative = (f, t, h = 1e-4) => (f(Math.min(1, t + h)) - f(Math.max(0, t - h))) / (Math.min(1, t + h) - Math.max(0, t - h));

/**
 * NAMED PRESETS – one per *kind* of motion. Never use one preset for everything.
 * Each entry: [function, short description]. Exposed in the demo & docs.
 */
export const PRESETS = {
  camera:        [smoothstep, 'Camera push/pull/pan. Matches the measured reference curve (RMS 0.022).'],
  cameraGentle:  [sineInOut, 'Long establishing moves, slightly softer ends than smoothstep.'],
  cameraCrash:   [cubicBezier(0.7, 0, 0.84, 0), 'Crash zoom into a detail: accelerates all the way into the cut.'],
  cameraWhip:    [cubicBezier(0.6, 0, 0.1, 1), 'Whip pan: slow start, violent middle, soft landing.'],
  weightShift:   [cubicBezier(0.45, 0, 0.25, 1), 'Body/hip transfers: heavy start, decisive arrival.'],
  limbStrike:    [cubicBezier(0.25, 0.7, 0.3, 1), 'Point, punch, grab: fast departure (2.8× mean speed), long deceleration.'],
  anticipation:  [sineInOut, 'Wind-up before an action (crouch, arm pull-back).'],
  overshoot:     [backOut(1.4), 'Arrive past the target and come back (arm raise, head snap).'],
  settle:        [settle(0.5, 13), 'Impact recovery: one soft bounce, organic return.'],
  popUI:         [backOut(2.2), 'Caption word pop.'],
  gravityRise:   [quadOut, 'Ballistic rise (velocity decays linearly).'],
  gravityFall:   [quadIn, 'Ballistic fall (velocity grows linearly).'],
  hold:          [smootherstep, 'Moving hold between two very close poses (zero velocity AND zero acceleration at ends).'],
  linear:        [linear, 'Only for mechanical/constant motion (conveyor, rotating prop). Never for characters.'],
};

export const getEase = (e) => {
  if (!e) return smoothstep;
  if (typeof e === 'function') return e;
  if (Array.isArray(e)) return cubicBezier(...e);
  if (PRESETS[e]) return PRESETS[e][0];
  const named = { linear, smoothstep, smootherstep, sineIn, sineOut, sineInOut, quadIn, quadOut, quadInOut, cubicIn, cubicOut, cubicInOut, quartOut, quintOut, expoIn, expoOut, expoInOut };
  if (named[e]) return named[e];
  throw new Error(`Unknown ease "${e}"`);
};
