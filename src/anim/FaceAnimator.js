/**
 * FACE ANIMATOR – expressions, transitions, blinks, saccades, talking, micro-expressions.
 * ---------------------------------------------------------------------------
 * - Every face parameter is driven by its own SecondOrder system with
 *   per-feature dynamics (library/expressions.js FEATURE_DYNAMICS):
 *   brows lead & overshoot, eyes are quick, the mouth follows ~2 frames later.
 * - Blinks: asymmetric curve (close 55 ms quadIn, 30 ms closed, open 110 ms quadOut),
 *   random interval 2–5 s, plus automatic blinks on expression changes and
 *   on fast head turns (as real people do).
 * - Saccades: small instantaneous gaze shifts every 0.5–2.5 s.
 * - Talking: syllable-rate (≈5 Hz) jaw flap with natural amplitude variation,
 *   layered on the current expression (smile is kept while talking).
 * - Body accent: the expression also returns an additive body pose so face
 *   and posture change together (head drop for sadness, head back for joy…).
 */
import { FACE_PARAMS } from '../rig/Face.js';
import { EXPRESSIONS, MICRO, FEATURE_DYNAMICS, featureOf } from '../library/expressions.js';
import { SecondOrder, rng, makeNoise } from '../core/spring.js';
import { quadIn, quadOut } from '../core/easing.js';

export class FaceAnimator {
  constructor(face, seed = 7, { legacy = false } = {}) {
    this.legacy = legacy;
    this.face = face;
    this.rand = rng(seed);
    this.noise = makeNoise(seed * 3 + 1);
    this.time = 0;
    this.target = { ...FACE_PARAMS };
    this.pending = []; // {at, param, value}
    this.dyn = {};
    for (const p of Object.keys(FACE_PARAMS)) {
      const d = FEATURE_DYNAMICS[featureOf(p)];
      this.dyn[p] = new SecondOrder(d.f, d.zeta, d.r, FACE_PARAMS[p]);
    }
    this.bodyTarget = {};
    this.bodyDyn = new Map();
    this.body = {};
    this.expression = 'neutral';
    this.intensity = 1;
    this.nextBlink = 1 + this.rand() * 2;
    this.blinkStart = -1;
    this.nextSaccade = 0.8;
    this.saccade = { x: 0, y: 0 };
    this.lookOverride = null;
    this.talking = [];   // [{start, end, energy}]
    this.micro = [];     // [{start, dur, face}]
    this.autoBlink = true;
  }

  /** Change expression. intensity 0..1(+). transition is handled by the per-feature springs. */
  set(name, intensity = 1) {
    const ex = EXPRESSIONS[name];
    if (!ex) throw new Error(`Unknown expression "${name}"`);
    const changed = name !== this.expression;
    this.expression = name; this.intensity = intensity;
    for (const p of Object.keys(FACE_PARAMS)) {
      const base = FACE_PARAMS[p];
      const v = base + ((ex.face[p] ?? base) - base) * intensity;
      const lead = this.legacy ? 0 : FEATURE_DYNAMICS[featureOf(p)].lead;
      this.pending.push({ at: this.time + lead, param: p, value: v });
    }
    this.bodyTarget = {};
    for (const [k, v] of Object.entries(ex.body)) this.bodyTarget[k] = k.endsWith('.sy') ? 1 + (v - 1) * intensity : v * intensity;
    if (changed && this.rand() < 0.7) this.blink(0.05);
  }

  blink(delay = 0) {
    if (this.blinkStart >= 0 && this.time - this.blinkStart < 0.2) return;
    this.blinkStart = this.time + delay;
  }

  microExpression(name, delay = 0) {
    const m = MICRO[name];
    if (!m) throw new Error(`Unknown micro-expression "${name}"`);
    this.micro.push({ start: this.time + delay, dur: m.dur, face: m.face });
  }

  /** Speak for `duration` seconds starting now (+delay). energy scales jaw amplitude. */
  talk(duration, energy = 1, delay = 0) {
    this.talking.push({ start: this.time + delay, end: this.time + delay + duration, energy });
  }

  /** Eyes look at a direction (-1..1). null = free (saccades only). */
  lookAt(x, y) { this.lookOverride = x === null ? null : { x, y }; }

  _blinkAmount() {
    if (this.blinkStart < 0) return 0;
    const t = this.time - this.blinkStart;
    if (t < 0) return 0;
    const c = 0.055, h = 0.03, o = 0.11;
    if (t < c) return quadIn(t / c);
    if (t < c + h) return 1;
    if (t < c + h + o) return 1 - quadOut((t - c - h) / o);
    this.blinkStart = -1;
    return 0;
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    // release pending target changes (feature leads)
    this.pending = this.pending.filter((p) => { if (p.at <= t) { this.target[p.param] = p.value; return false; } return true; });

    // automatic blinks
    if (this.autoBlink && t >= this.nextBlink) {
      this.blink();
      this.nextBlink = t + 2 + this.rand() * 3 + (this.rand() < 0.15 ? -1.6 : 0); // occasional double-blink
    }
    // saccades
    if (t >= this.nextSaccade) {
      this.saccade = { x: (this.rand() - 0.5) * 0.35, y: (this.rand() - 0.5) * 0.2 };
      this.nextSaccade = t + 0.5 + this.rand() * 2;
    }

    const goal = { ...this.target };
    const look = this.lookOverride || { x: 0, y: 0 };
    goal.lookX = (this.target.lookX || 0) + look.x + this.saccade.x;
    goal.lookY = (this.target.lookY || 0) + look.y + this.saccade.y;

    // micro-expressions: sine-bump envelope blended on top
    this.micro = this.micro.filter((m) => t < m.start + m.dur);
    for (const m of this.micro) {
      const u = (t - m.start) / m.dur;
      if (u < 0) continue;
      const env = Math.sin(Math.PI * u) ** 2;
      for (const [k, v] of Object.entries(m.face)) goal[k] = goal[k] + (v - goal[k]) * env;
    }

    // talking: syllables ≈ 4.5–6 Hz with amplitude variation; keeps current smile
    this.talking = this.talking.filter((s) => t < s.end + 0.3);
    let jaw = 0;
    for (const s of this.talking) {
      if (t < s.start) continue;
      const fade = Math.min(1, (t - s.start) / 0.08, Math.max(0, (s.end - t) / 0.12));
      const syl = Math.abs(Math.sin(t * Math.PI * 5.2 + this.noise(t * 1.7) * 1.8));
      const accent = 0.55 + 0.45 * (0.5 + 0.5 * this.noise(t * 2.3 + 9));
      jaw = Math.max(jaw, fade * s.energy * syl * accent);
    }
    if (jaw > 0) {
      goal.mouthOpen = Math.max(goal.mouthOpen, jaw * 0.55);
      goal.mouthWidth = goal.mouthWidth * (1 - 0.12 * jaw);
      goal.teeth = Math.max(goal.teeth, 0.35);
      // talking brows: small emphasis raises on accents
      goal.browRaiseL += 0.12 * jaw * Math.max(0, this.noise(t * 1.1 + 4));
      goal.browRaiseR += 0.12 * jaw * Math.max(0, this.noise(t * 1.1 + 4));
    }

    const out = {};
    // legacy = decal swap: the face jumps to the target in one frame
    for (const p of Object.keys(FACE_PARAMS)) out[p] = this.legacy ? goal[p] : this.dyn[p].update(dt, goal[p]);
    const b = this._blinkAmount();
    out.eyeOpenL *= 1 - b; out.eyeOpenR *= 1 - b;
    this.face.set(out);
    this.values = out;

    // body accent (smoothed)
    this.body = {};
    const keys = new Set([...Object.keys(this.bodyTarget), ...this.bodyDyn.keys()]);
    for (const k of keys) {
      const rest = k.endsWith('.sy') ? 1 : 0;
      if (!this.bodyDyn.has(k)) this.bodyDyn.set(k, new SecondOrder(1.8, 0.75, 0, rest));
      this.body[k] = this.legacy ? rest : this.bodyDyn.get(k).update(dt, this.bodyTarget[k] ?? rest);
    }
    // talking head bobs (small nods on syllable accents)
    this.body['head.rx'] = (this.body['head.rx'] || 0) + jaw * 0.03;
    return this.body;
  }
}
