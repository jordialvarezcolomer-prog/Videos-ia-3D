/**
 * KEYFRAME TRACKS (one animatable channel, e.g. "armR.rz")
 * ---------------------------------------------------------------------------
 * Interpolation of the segment that STARTS at a key is chosen by `key.i`:
 *
 *   'auto'   (default) Monotone cubic Hermite (Fritsch–Butland tangents).
 *            C1 continuous: velocity flows THROUGH intermediate keys, but the
 *            curve never overshoots between two keys (no "wobble" artefacts).
 *   'smooth' Catmull-Rom tangents: C1, may overshoot slightly (organic arcs).
 *   'ease'   Remaps the segment with an easing (key.e, default smoothstep).
 *            Velocity is zero at both ends → use only for true holds/impacts.
 *   'linear' Constant velocity. Velocity jumps at every key → mechanical only.
 *   'step'   Hold value until the next key (face decal swaps, blinks in 2D).
 *
 * Per-key flags:
 *   hold:true  forces zero tangent at that key (a contact / extreme pose).
 *   tan:<n>    explicit tangent in units per second.
 *
 * The classic cause of robotic animation is giving EVERY key an ease-in-out:
 * the body comes to a full stop at each pose (zero velocity at every key),
 * which reads as "pose-to-pose with no overlap". 'auto' fixes that while still
 * preventing the overshoot that plain Catmull-Rom introduces.
 *
 * Keys: [{t, v, i?, e?, hold?, tan?}] or compact arrays [t, v, i?, e?].
 */
import { getEase } from './easing.js';

const normKey = (k) => (Array.isArray(k) ? { t: k[0], v: k[1], i: k[2], e: k[3] } : { ...k });

export class Track {
  constructor(keys, { loop = false, duration = null } = {}) {
    this.keys = keys.map(normKey).sort((a, b) => a.t - b.t);
    if (!this.keys.length) throw new Error('Track needs at least one key');
    this.loop = loop;
    this.duration = duration ?? this.keys[this.keys.length - 1].t;
    for (const k of this.keys) {
      k.i = k.i || 'auto';
      if (k.i === 'ease') k.ef = getEase(k.e || 'smoothstep');
    }
    this._computeTangents();
  }

  /** neighbour key with loop wrapping (returns {t, v} shifted in time) */
  _nb(idx) {
    const n = this.keys.length;
    if (!this.loop) return this.keys[Math.max(0, Math.min(n - 1, idx))];
    const wraps = Math.floor(idx / n);
    const k = this.keys[((idx % n) + n) % n];
    return { t: k.t + wraps * this.duration, v: k.v };
  }

  _computeTangents() {
    const K = this.keys, n = K.length;
    this.tan = new Array(n).fill(0);
    if (n === 1) return;
    for (let j = 0; j < n; j++) {
      const k = K[j];
      if (k.tan !== undefined) { this.tan[j] = k.tan; continue; }
      if (k.hold) continue;
      const hasPrev = this.loop || j > 0, hasNext = this.loop || j < n - 1;
      if (!hasPrev || !hasNext) continue; // clip boundary: rest (Animator handles continuity)
      const p = this._nb(j - 1), q = this._nb(j + 1);
      const h0 = k.t - p.t, h1 = q.t - k.t;
      if (h0 <= 0 || h1 <= 0) continue;
      const d0 = (k.v - p.v) / h0, d1 = (q.v - k.v) / h1;
      const mode = k.i === 'smooth' ? 'smooth' : 'auto';
      if (mode === 'smooth') {
        this.tan[j] = (q.v - p.v) / (h0 + h1); // non-uniform Catmull-Rom
      } else {
        if (d0 * d1 <= 0) { this.tan[j] = 0; continue; } // local extreme → flat (no overshoot)
        const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; // Fritsch–Butland weighted harmonic mean
        this.tan[j] = (w1 + w2) / (w1 / d0 + w2 / d1);
      }
    }
    // C1 at the borders of 'ease' segments: the keys around an eased segment take the
    // easing's own end-velocities, so the neighbouring Hermite segments arrive/leave
    // with the same speed (otherwise e.g. a strike that starts at 5× average speed
    // after a segment that ends at rest is a velocity pop – measured 25 rad/s/frame).
    const slope = (f, u) => { const h = 1e-4; return u < 0.5 ? (f(u + h) - f(u)) / h : (f(u) - f(u - h)) / h; };
    for (let j = 0; j < n; j++) {
      const k = K[j];
      if (k.i !== 'ease') continue;
      const nb = this.loop ? this._nb(j + 1) : K[j + 1];
      if (!nb) continue;
      const h = nb.t - k.t, dv = nb.v - k.v;
      if (h <= 0) continue;
      if (k.tan === undefined && !k.hold) this.tan[j] = (slope(k.ef, 0) * dv) / h;
      const jn = this.loop ? (j + 1) % n : j + 1;
      if (K[jn] && K[jn].tan === undefined && !K[jn].hold && K[jn].i !== 'ease') this.tan[jn] = (slope(k.ef, 1) * dv) / h;
    }
  }

  _segment(t) {
    const K = this.keys, n = K.length;
    if (this.loop) {
      const T = this.duration;
      t = ((t % T) + T) % T;
      let j = n - 1;
      for (let i = 0; i < n; i++) if (K[i].t <= t) j = i;
      if (t < K[0].t) { // before first key: belongs to wrap segment from last key
        return { j: n - 1, a: { t: K[n - 1].t - T, v: K[n - 1].v }, b: K[0], ma: this.tan[n - 1], mb: this.tan[0], t };
      }
      const nj = (j + 1) % n;
      const b = nj === 0 ? { t: K[0].t + T, v: K[0].v } : K[nj];
      return { j, a: K[j], b, ma: this.tan[j], mb: this.tan[nj], t };
    }
    if (t <= K[0].t) return { clamp: K[0].v };
    if (t >= K[n - 1].t) return { clamp: K[n - 1].v };
    let j = 0;
    while (j < n - 2 && K[j + 1].t <= t) j++;
    return { j, a: K[j], b: K[j + 1], ma: this.tan[j], mb: this.tan[j + 1], t };
  }

  /** value at time t */
  eval(t) {
    const s = this._segment(t);
    if (s.clamp !== undefined) return s.clamp;
    const key = this.keys[s.j], h = s.b.t - s.a.t, u = (s.t - s.a.t) / h;
    switch (key.i) {
      case 'step': return s.a.v;
      case 'linear': return s.a.v + (s.b.v - s.a.v) * u;
      case 'ease': return s.a.v + (s.b.v - s.a.v) * key.ef(u);
      default: {
        const u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * s.a.v + (u3 - 2 * u2 + u) * h * s.ma + (-2 * u3 + 3 * u2) * s.b.v + (u3 - u2) * h * s.mb;
      }
    }
  }

  /** first derivative (units / second) – analytic for Hermite, numeric otherwise */
  deriv(t) {
    const s = this._segment(t);
    if (s.clamp !== undefined) return 0;
    const key = this.keys[s.j], h = s.b.t - s.a.t, u = (s.t - s.a.t) / h;
    if (key.i === 'step') return 0;
    if (key.i === 'linear') return (s.b.v - s.a.v) / h;
    if (key.i === 'ease') { const e = 1e-4; return ((s.b.v - s.a.v) * (key.ef(Math.min(1, u + e)) - key.ef(Math.max(0, u - e)))) / (2 * e * h); }
    const u2 = u * u;
    return ((6 * u2 - 6 * u) * s.a.v + (3 * u2 - 4 * u + 1) * h * s.ma + (-6 * u2 + 6 * u) * s.b.v + (3 * u2 - 2 * u) * h * s.mb) / h;
  }
}

/** Convenience: build a looping track from evenly spaced values over `duration`. */
export const loopTrack = (values, duration, mode = 'auto') =>
  new Track(values.map((v, i) => ({ t: (i * duration) / values.length, v, i: mode })), { loop: true, duration });
