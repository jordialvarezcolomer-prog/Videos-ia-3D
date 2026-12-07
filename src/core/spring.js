/**
 * SPRINGS & DYNAMICS
 * ---------------------------------------------------------------------------
 * Frame-rate independent smoothing. NEVER use `x += (target - x) * 0.1` per
 * frame: its response depends on the frame rate and it has a velocity
 * discontinuity every time the target changes (one of the main causes of
 * "robotic" motion).
 *
 * 1. springDamper   – exact critically damped spring (closed form, no overshoot).
 *                     Parameterised by half-life: time to cover half the distance.
 * 2. SecondOrder    – second-order system y + k1·y' + k2·y'' = x + k3·x'
 *                     parameterised by f (natural frequency, Hz), zeta (damping)
 *                     and r (initial response: r<0 anticipates, r>1 overshoots).
 *                     Used for follow-through, overlap and secondary motion.
 * 3. inertialize    – decays a pose offset AND its velocity to zero with a
 *                     critically damped spring. This is the transition system
 *                     (see anim/Animator.js): C1 continuous by construction.
 */

const LN2 = Math.log(2);
export const halflifeToDamping = (h) => (4 * LN2) / (h + 1e-5);

/**
 * Exact critically damped spring step.  Returns [x, v].
 * After `halflife` seconds the remaining distance to the goal is halved.
 */
export function springDamper(x, v, goal, halflife, dt) {
  const y = halflifeToDamping(halflife) / 2;
  const j0 = x - goal;
  const j1 = v + j0 * y;
  const e = Math.exp(-y * dt);
  return [e * (j0 + j1 * dt) + goal, e * (v - j1 * y * dt)];
}

/** Same as springDamper towards 0 – used for offset decay (inertialization). */
export function decayOffset(x0, v0, halflife, t) {
  const y = halflifeToDamping(halflife) / 2;
  const j1 = v0 + x0 * y;
  const e = Math.exp(-y * t);
  return [e * (x0 + j1 * t), e * (v0 - j1 * y * t)];
}

/** Scalar spring state convenience wrapper. */
export class Spring {
  constructor(value = 0, halflife = 0.1) {
    this.x = value; this.v = 0; this.goal = value; this.halflife = halflife;
  }
  set(value) { this.x = this.goal = value; this.v = 0; return this; }
  update(dt, goal = this.goal) {
    this.goal = goal;
    [this.x, this.v] = springDamper(this.x, this.v, goal, this.halflife, dt);
    return this.x;
  }
}

/** Angle spring that always takes the short way round. */
export class AngleSpring extends Spring {
  update(dt, goal = this.goal) {
    let d = goal - this.x;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return super.update(dt, this.x + d);
  }
}

/**
 * Second-order dynamics (semi-implicit Euler with stability clamp).
 * f    natural frequency in Hz (speed of response)
 * zeta damping: 0 = rings forever, <1 overshoot, 1 critical, >1 sluggish
 * r    initial response: 0 = gradual, 1 = immediate, >1 overshoots, <0 anticipates
 * Works on numbers or on fixed-length arrays.
 */
export class SecondOrder {
  constructor(f, zeta, r, x0 = 0) {
    this.setParams(f, zeta, r);
    this.reset(x0);
  }
  setParams(f, zeta, r) {
    this.k1 = zeta / (Math.PI * f);
    this.k2 = 1 / ((2 * Math.PI * f) ** 2);
    this.k3 = (r * zeta) / (2 * Math.PI * f);
    this.f = f; this.zeta = zeta; this.r = r;
  }
  reset(x0) {
    this.xp = Array.isArray(x0) ? x0.slice() : x0;
    this.y = Array.isArray(x0) ? x0.slice() : x0;
    this.yd = Array.isArray(x0) ? x0.map(() => 0) : 0;
  }
  update(dt, x, xd) {
    if (dt <= 0) return this.y;
    const k2s = Math.max(this.k2, (dt * dt) / 2 + (dt * this.k1) / 2, dt * this.k1); // stability clamp
    if (Array.isArray(x)) {
      for (let i = 0; i < x.length; i++) {
        const vel = xd ? xd[i] : (x[i] - this.xp[i]) / dt;
        this.y[i] += dt * this.yd[i];
        this.yd[i] += (dt * (x[i] + this.k3 * vel - this.y[i] - this.k1 * this.yd[i])) / k2s;
        this.xp[i] = x[i];
      }
      return this.y;
    }
    const vel = xd !== undefined ? xd : (x - this.xp) / dt;
    this.xp = x;
    this.y += dt * this.yd;
    this.yd += (dt * (x + this.k3 * vel - this.y - this.k1 * this.yd)) / k2s;
    return this.y;
  }
}

/** Presets for SecondOrder, named by the physical feel they produce. */
export const DYNAMICS = {
  stiff:      { f: 4.0, zeta: 1.0, r: 0.0, desc: 'Tight follow, no overshoot (head stabilisation).' },
  natural:    { f: 2.2, zeta: 0.6, r: 0.0, desc: 'Default overlap for limbs.' },
  floppy:     { f: 1.6, zeta: 0.35, r: 0.0, desc: 'Hair tufts, antennae, straps.' },
  heavy:      { f: 1.1, zeta: 0.7, r: 0.0, desc: 'Backpacks, giant creatures.' },
  snappy:     { f: 3.5, zeta: 0.45, r: 1.4, desc: 'Cartoon brows / pops with overshoot.' },
  anticipate: { f: 2.0, zeta: 0.8, r: -0.6, desc: 'Moves backwards first – automatic anticipation.' },
};

/** Deterministic value noise (for handheld cameras, idle sway, saccade timing). */
export function makeNoise(seed = 1) {
  const hash = (n) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const n1 = (x) => {
    const i = Math.floor(x), f = x - i;
    const u = f * f * f * (f * (f * 6 - 15) + 10); // quintic – C2 continuous noise
    return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
  };
  /** fractal noise, 0-mean, roughly in [-1,1] */
  return (x, octaves = 2) => {
    let a = 0.5, f = 1, s = 0, n = 0;
    for (let o = 0; o < octaves; o++) { s += a * n1(x * f + o * 17.3); n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  };
}

/** Seeded PRNG (mulberry32) – scenes must be reproducible frame by frame. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
