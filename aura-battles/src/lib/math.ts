export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const outCubic = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const inCubic = (t: number) => clamp(t) ** 3;
export const outBack = (t: number, s = 1.7) => { t = clamp(t) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
/** 0→1 between frames a and b */
export const ramp = (f: number, a: number, b: number, e: (t: number) => number = smooth) => e(clamp((f - a) / Math.max(1e-6, b - a)));
/** pulse: 1 at `a`, decays exponentially with half-life h */
export const hit = (f: number, a: number, h: number) => (f < a ? 0 : Math.pow(0.5, (f - a) / h));
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** smooth, deterministic camera noise */
export const wobble = (t: number, s: number) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.7 + s * 2.1) * 0.3 + Math.sin(t * 5.1 + s * 3.7) * 0.2;
/** piecewise keys [[frame, value, ease?]] */
export const keys = (f: number, ks: [number, number, ((t: number) => number)?][]) => {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (f < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], (ks[i][2] ?? smooth)((f - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
};
