/**
 * ANIMATOR – composes the final pose of one character every frame.
 * ---------------------------------------------------------------------------
 * Pose pipeline (in order):
 *   1. base clip            (idle, jump, react… one at a time)
 *   2. locomotion           procedural gait, weight = f(speed)  (anim/Gait.js)
 *   3. overlays             masked upper-body gestures (wave/point while walking)
 *   4. procedural additive  breathing, weight-shift sway, accel lean, turn bank
 *   5. face body-accent     posture of the current emotion
 *   6. look-at              eyes → head → spine (successive breaking of joints)
 *   7. INERTIALIZATION      decays the pose difference at a transition while
 *                           preserving velocity (C1 continuity), per body-part
 *                           half-life (arms settle later than the torso =
 *                           automatic overlapping action).
 *
 * Why inertialization instead of a cross-fade: a linear cross-fade of two
 * poses over N frames creates a velocity kink at the start AND the end of the
 * fade and averages two motions (foot sliding, "mushy" middle). Inertialization
 * switches to the new clip immediately and only hides the offset, decaying it
 * with a critically damped spring whose initial velocity equals the velocity
 * mismatch → no pop in position, no pop in velocity.
 */
import { Clip } from './Clip.js';
import { gaitPose, strideFor } from './Gait.js';
import { FaceAnimator } from './FaceAnimator.js';
import { CHANNELS, REST_POSE, CHANNEL_GROUP } from '../rig/Character.js';
import { Spring, AngleSpring, SecondOrder, decayOffset, makeNoise } from '../core/spring.js';
import { smoothstep } from '../core/easing.js';

const GROUP_HALFLIFE = { root: 0.09, core: 0.085, head: 0.065, arms: 0.115, legs: 0.075 };
const SPEED = { walk: 4.8, run: 14, sneak: 2.6 };
const DECEL = { walk: 9, run: 22, sneak: 6 };
const ARRIVE_K = 3.2; // 1/s – exponential final approach
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const NON_INERT = new Set(['root.px', 'root.pz', 'root.ry']);

export class Animator {
  /**
   * @param {Character} character
   * @param {object} library  { clips: {name: Clip|def} }
   */
  constructor(character, library, { seed = 1, legacy = false } = {}) {
    this.legacy = legacy;
    this.ch = character;
    this.lib = library;
    this.face = new FaceAnimator(character.face, seed * 13 + 5, { legacy });
    this.noise = makeNoise(seed);
    this.time = 0;
    this.base = null;
    this.overlays = [];
    this.inert = {};
    this.last = { ...REST_POSE };
    this.lastVel = Object.fromEntries(CHANNELS.map((c) => [c, 0]));
    this._transition = null;
    // locomotion state
    this.loco = {
      x: 0, z: 0, heading: new AngleSpring(0, 0.12), speed: new Spring(0, 0.16),
      phase: 0, run: new Spring(0, 0.25), amp: new Spring(0, 0.12), sneak: new Spring(0, 0.25),
      path: [], style: 'walk', maxSpeed: SPEED.walk, onArrive: null, facing: null,
      lean: new SecondOrder(1.6, 0.42, 0, 0), bank: new SecondOrder(2, 0.7, 0, 0), prevSpeed: 0,
    };
    this.look = { target: null, yaw: new Spring(0, 0.14), pitch: new Spring(0, 0.14), spineYaw: new Spring(0, 0.3), w: new Spring(0, 0.12), lastHeadYaw: 0 };
    this.moveOffset = { x: 0, z: 0, ry: 0 };
    this.groundY = 0;
    // levitation (gravity-optional worlds): critically damped height spring + slow bob + dangling limbs
    this._float = { h: new Spring(0, 0.45), goal: 0, phase: seed * 1.7 };
    this._lie = new Spring(0, 0.18); this._lieGoal = 0;
    this.idleClip = 'idle';
    this.play(this.idleClip, { blend: 0 });
  }

  clip(name) {
    const c = this.lib.clips[name];
    if (!c) throw new Error(`Unknown clip "${name}"`);
    if (this.legacy) {
      // LEGACY MODEL: every key linear, no overlap → velocity jumps at every key
      this._legacyClips ||= {};
      if (!this._legacyClips[name]) {
        const def = c instanceof Clip ? c._def : c;
        const tracks = {};
        for (const [ch, keys] of Object.entries(def.tracks)) tracks[ch] = keys.map((k) => (Array.isArray(k) ? { t: k[0], v: k[1], i: 'linear' } : { t: k.t, v: k.v, i: 'linear' }));
        this._legacyClips[name] = new Clip({ ...def, tracks, overlap: {} });
      }
      return this._legacyClips[name];
    }
    return c instanceof Clip ? c : (this.lib.clips[name] = new Clip(c));
  }

  // ───────────────────────────────── API ─────────────────────────────────
  /** Play a full-body clip. opts: speed, blend (half-life scale), onEnd, next */
  play(name, opts = {}) {
    const clip = this.clip(name);
    this._commitMove();
    // a full-body one-shot owns the body: locomotion stops (decelerates) unless asked to keep moving
    if (!clip.loop && !opts.keepMoving) { this.loco.path = []; this.loco.facing = null; }
    this.base = { clip, time: opts.startTime || 0, speed: opts.speed || 1, onEnd: opts.onEnd, next: opts.next ?? clip.next, done: false };
    this._requestTransition(opts.blend ?? clip.blendIn ?? 1);
    for (const cue of clip.face) {
      if (cue.expr) this.at(cue.t / (opts.speed || 1), () => this.face.set(cue.expr, cue.intensity ?? 1));
      if (cue.micro) this.at(cue.t / (opts.speed || 1), () => this.face.microExpression(cue.micro));
      if (cue.blink) this.at(cue.t / (opts.speed || 1), () => this.face.blink());
    }
    return this;
  }

  /** Masked upper-body gesture on top of whatever the body is doing. */
  overlay(name, opts = {}) {
    const clip = this.clip(name);
    const mask = opts.mask || clip.mask || ['arms', 'head'];
    this.overlays = this.overlays.filter((o) => o.clip !== clip);
    this.overlays.push({ clip, time: 0, speed: opts.speed || 1, mask, weight: 0, fadeIn: opts.fadeIn ?? 0.18, fadeOut: opts.fadeOut ?? 0.28, hold: opts.hold ?? null, start: this.time, ending: false });
    return this;
  }

  stopOverlay(name) {
    for (const o of this.overlays) if (o.clip.name === name && !o.ending) { o.ending = true; o.endStart = this.time; o.endFrom = o.weight; }
    return this;
  }

  /** Walk/run along waypoints [[x,z],...]. style: walk | run | sneak */
  moveTo(points, { style = 'walk', speed, onArrive, face } = {}) {
    if (!Array.isArray(points[0])) points = [points];
    this._commitMove();
    const L = this.loco;
    L.path = points.map((p) => ({ x: p[0], z: p[1] }));
    L.style = style; L.maxSpeed = speed ?? SPEED[style]; L.onArrive = onArrive; L.facing = face ?? null;
    if (this.base.clip.name !== this.idleClip) this.play(this.idleClip);
    return this;
  }

  /** Turn in place to an angle (radians) or towards a point {x,z}. Head leads, body follows. */
  faceTo(target) {
    const L = this.loco;
    L.facing = typeof target === 'number' ? target : Math.atan2(target.x - L.x, target.z - L.z);
    return this;
  }

  lookAt(target) { this.look.target = target; return this; }
  /** Levitate to `height` studs above the ground (0 = land). Rises/settles on a spring (half-life 0.45 s),
   *  then bobs ±0.16 studs at ≈0.33 Hz with dangling legs and slightly lifted arms (floating reads at a glance). */
  float(height = 2.5, halflife = 0.45) {
    this._float.goal = height; this._float.h.halflife = halflife;
    if (halflife === 0) this._float.h.set(height); // instant (between cuts)
    return this;
  }
  land() { return this.float(0); }
  /** Lie on the back (1) or stand up (0): the whole body pivots about the feet to face the sky, head towards -Z. */
  lie(on = 1, instant = false) { this._lieGoal = on ? 1 : 0; if (instant) this._lie.set(this._lieGoal); return this; }
  express(name, intensity = 1) { this.face.set(name, intensity); return this; }
  talk(duration, energy = 1) { this.face.talk(duration, energy); return this; }

  setPosition(x, z, heading = 0) {
    const L = this.loco;
    L.x = x; L.z = z; L.heading.set(heading); L.speed.set(0); L.path = []; L.facing = null;
    // place the rig immediately so cameras framed before the first update see it
    this.ch.root.position.set(x, this.groundY, z); this.ch.root.rotation.y = heading;
    this.ch.root.updateMatrixWorld(true);
    return this;
  }

  /** schedule a callback in animator time */
  at(delay, fn) { (this._timers ||= []).push({ t: this.time + delay, fn }); return this; }

  get isMoving() { return this.loco.path.length > 0 || this.loco.speed.x > 0.05; }

  // ─────────────────────────────── internals ───────────────────────────────
  _requestTransition(scale) { this._transition = scale; }

  _commitMove() {
    const L = this.loco, m = this.moveOffset;
    if (!m.x && !m.z && !m.ry) return;
    const h = L.heading.x, c = Math.cos(h), s = Math.sin(h);
    L.x += m.x * c + m.z * s; L.z += -m.x * s + m.z * c;
    L.heading.x += m.ry; L.heading.goal += m.ry;
    this.moveOffset = { x: 0, z: 0, ry: 0 };
  }

  _updateLocomotion(dt) {
    const L = this.loco;
    let desired = 0;
    if (L.path.length) {
      const p = L.path[0];
      const dx = p.x - L.x, dz = p.z - L.z, dist = Math.hypot(dx, dz);
      const remaining = dist + L.path.slice(1).reduce((a, q, i) => a + Math.hypot(q.x - L.path[i].x, q.z - L.path[i].z), 0);
      const ahead = dx * Math.sin(L.heading.x) + dz * Math.cos(L.heading.x); // target in front (>0) or passed (<0)
      if (dist < 0.08 && L.path.length > 1) L.path.shift();
      else if (L.path.length === 1 && (remaining < 0.02 || (dist < 0.8 && ahead < 0))) {
        // arrived (or marginally passed): never U-turn to fix a few centimetres
        L.path = [];
        const cb = L.onArrive; L.onArrive = null; cb && cb();
      } else {
        // Heading only steers while the target is meaningfully far: atan2 of a
        // centimetre-long vector is noise and would spin the character on arrival.
        const steer = dist > 0.6 || L.path.length > 1;
        const targetHeading = steer ? Math.atan2(dx, dz) : L.heading.goal;
        L.heading.halflife = L.style === 'run' ? 0.09 : 0.13;
        if (steer) L.heading.goal = L.heading.x + wrap(targetHeading - L.heading.x);
        const err = steer ? Math.abs(wrap(targetHeading - L.heading.x)) : 0;
        // arrival profile: v = sqrt(2·a·d) → constant deceleration, never an instant stop
        // braking profile: constant deceleration (√(2ad)) far away, exponential (k·d) at the end
        // → speed AND acceleration reach zero together (no "instant stop" step at the mark)
        desired = Math.min(L.maxSpeed, Math.sqrt(2 * DECEL[L.style] * remaining), ARRIVE_K * remaining) * Math.max(0.3, Math.cos(Math.min(err, 1.4)));
      }
    }
    if (!L.path.length && L.facing !== null) L.heading.goal = L.heading.x + wrap(L.facing - L.heading.x);
    const prevHeading = L.heading.x;
    L.heading.update(dt, L.heading.goal);
    L.speed.halflife = 0.2;
    if (this.legacy) { L.speed.halflife = L.heading.halflife = L.run.halflife = L.amp.halflife = L.sneak.halflife = 1e-4; }
    // accelerate with a soft spring; brake with a tight one so the speed tracks the braking
    // profile (a 0.09 s lag overshot the mark by 0.7 studs and caused a U-turn – measured).
    if (!this.legacy) L.speed.halflife = desired < L.speed.x ? 0.05 : 0.2; // soft start, tight braking
    const v = Math.max(0, L.speed.update(dt, desired));
    L.x += Math.sin(L.heading.x) * v * dt;
    L.z += Math.cos(L.heading.x) * v * dt;

    const runT = Math.min(1, Math.max(0, (v - SPEED.walk) / (SPEED.run - SPEED.walk)));
    L.run.update(dt, runT);
    L.sneak.update(dt, L.style === 'sneak' ? 1 : 0);
    L.amp.update(dt, Math.min(1, v / (SPEED.walk * 0.45)));
    L.phase = (L.phase + (v / strideFor(L.run.x, L.sneak.x)) * dt) % 1;
    const accel = (v - L.prevSpeed) / Math.max(dt, 1e-4);
    L.prevSpeed = v;
    // forward lean into acceleration, inertial over-lean when braking, settles with a soft wobble
    L.lean.update(dt, this.legacy ? 0 : Math.max(-0.1, Math.min(0.3, Math.max(accel, 0) * 0.012 + Math.max(-accel, 0) * 0.018)));
    const yawRate = wrap(L.heading.x - prevHeading) / Math.max(dt, 1e-4);
    L.bank.update(dt, this.legacy ? 0 : Math.max(-0.22, Math.min(0.22, -yawRate * v * 0.012)));
    // turning in place: hips step around (small leg shuffle) when yaw changes without speed
    L.turnAmount = Math.min(1, Math.abs(yawRate) * 0.6) * (1 - Math.min(1, v));
  }

  _composeRaw(dt) {
    const pose = { ...REST_POSE };
    // 1. base clip
    const b = this.base;
    b.time += dt * b.speed;
    if (!b.clip.loop && b.time >= b.clip.duration && !b.done) {
      b.done = true;
      const cb = b.onEnd; b.onEnd = null;
      const next = b.next ?? this.idleClip;
      if (cb) cb();
      if (this.base === b) this.play(next);
    }
    const cur = this.base;
    const clipPose = cur.clip.sample(cur.time);
    for (const k in clipPose) if (!k.startsWith('move.')) pose[k] = clipPose[k];
    this.moveOffset = { x: clipPose['move.x'] || 0, z: clipPose['move.z'] || 0, ry: clipPose['move.ry'] || 0 };

    // 2. locomotion (gait replaces body channels by weight)
    const L = this.loco;
    const w = smoothstep(Math.min(1, L.amp.x));
    if (w > 0.001 || L.turnAmount > 0.01) {
      const g = gaitPose(L.phase, L.run.x, Math.max(L.amp.x, L.turnAmount * 0.35), L.sneak.x);
      const ww = Math.max(w, L.turnAmount * 0.5);
      for (const k in g) pose[k] = pose[k] + (g[k] - pose[k]) * ww;
    }

    // 3. overlays (masked)
    this.overlays = this.overlays.filter((o) => {
      o.time += dt * o.speed;
      const ended = !o.clip.loop && o.hold === null && o.time >= o.clip.duration;
      if ((ended || (o.hold !== null && this.time - o.start > o.hold)) && !o.ending) { o.ending = true; o.endStart = this.time; o.endFrom = o.weight; }
      if (o.ending) {
        const u = (this.time - o.endStart) / o.fadeOut;
        o.weight = o.endFrom * (1 - smoothstep(Math.min(1, u)));
        if (u >= 1) return false;
      } else o.weight = smoothstep(Math.min(1, (this.time - o.start) / o.fadeIn));
      const s = o.clip.sample(o.loop ? o.time : Math.min(o.time, o.clip.duration));
      for (const k in s) {
        if (k.startsWith('move.') || !o.mask.includes(CHANNEL_GROUP(k))) continue;
        pose[k] = pose[k] + (s[k] - pose[k]) * o.weight;
      }
      return true;
    });

    // 4. procedural additive: breathing + weight sway (reduced while moving)
    const t = this.time, idleW = this.legacy ? 0 : 1 - 0.75 * w;
    const br = Math.sin((t / 3.4) * Math.PI * 2);
    pose['spine.sy'] *= 1 + 0.012 * br * idleW;
    pose['spine.rx'] += -0.012 * br * idleW + L.lean.y;
    pose['shoulderL.rz'] += 0.018 * Math.sin((t / 3.4) * Math.PI * 2 - 0.4) * idleW;
    pose['shoulderR.rz'] += 0.018 * Math.sin((t / 3.4) * Math.PI * 2 - 0.4) * idleW;
    pose['head.rx'] += 0.008 * br * idleW - L.lean.y * 0.5;
    pose['hips.rz'] += 0.022 * this.noise(t * 0.22) * idleW;
    pose['hips.ry'] += 0.03 * this.noise(t * 0.17 + 3) * idleW;
    pose['spine.rz'] += -0.015 * this.noise(t * 0.22) * idleW + L.bank.y;
    pose['head.ry'] += 0.05 * this.noise(t * 0.27 + 11) * idleW;
    pose['head.rz'] += 0.02 * this.noise(t * 0.31 + 5) * idleW;

    // 5. face body accent
    const fb = this.face.body || {};
    for (const k in fb) pose[k] = k.endsWith('.sy') ? pose[k] * fb[k] : pose[k] + fb[k];

    // 6. look-at: eyes lead, head follows (0.14 s), spine contributes late (0.3 s)
    let yaw = 0, pitch = 0;
    if (this.look.target) {
      const hp = this.ch.headWorld();
      const tg = this.look.target.isVector3 ? this.look.target : this.look.target.headWorld?.() ?? this.look.target;
      const dx = tg.x - hp.x, dy = tg.y - hp.y, dz = tg.z - hp.z;
      yaw = wrap(Math.atan2(dx, dz) - (L.heading.x + this.moveOffset.ry));
      pitch = -Math.atan2(dy, Math.hypot(dx, dz));
      yaw = Math.max(-1.75, Math.min(1.75, yaw));
      pitch = Math.max(-0.6, Math.min(0.5, pitch));
    }
    if (this.legacy) this.look.yaw.halflife = this.look.pitch.halflife = this.look.spineYaw.halflife = 1e-4;
    const spineShare = this.legacy ? 0 : Math.sign(yaw) * Math.max(0, Math.abs(yaw) - 0.7) * 0.6;
    const sy = this.look.spineYaw.update(dt, spineShare);
    const hy = this.look.yaw.update(dt, yaw - spineShare);
    const hpch = this.look.pitch.update(dt, pitch);
    pose['spine.ry'] += sy;
    pose['head.ry'] += hy;
    pose['head.rx'] += hpch * 0.8;
    pose['spine.rx'] += hpch * 0.15;
    // Clips and expression accents also pitch the head (shock tilts it back, pointUp looks up).
    // Added on top of the gaze they would over-rotate (measured 72° for a 37° target), so the
    // total head+spine pitch is soft-clamped around the gaze: within ±0.3 rad (nods, laughs) it
    // passes untouched, beyond that it saturates smoothly (tanh, C∞) – no pop.
    const lw = this.look.w.update(dt, this.look.target && !this.legacy ? 1 : 0);
    if (lw > 1e-3) {
      const err = pose['head.rx'] + pose['spine.rx'] - pitch * lw, lim = 0.3;
      const excess = err - lim * Math.tanh(err / lim);
      pose['head.rx'] -= excess * lw;
    }
    const headErr = (yaw - spineShare) - hy;
    this.face.lookAt(this.look.target ? Math.max(-1, Math.min(1, headErr * 1.6)) : 0, this.look.target ? Math.max(-1, Math.min(1, -(pitch - hpch) * 1.5)) : 0);
    if (Math.abs(this.look.yaw.v) > 3.5 && this.time - (this._lastTurnBlink || -9) > 0.6) { this.face.blink(); this._lastTurnBlink = this.time; }

    // root
    const h = L.heading.x, c = Math.cos(h), s = Math.sin(h), m = this.moveOffset;
    pose['root.px'] = L.x + m.x * c + m.z * s;
    pose['root.pz'] = L.z - m.x * s + m.z * c;
    pose['root.ry'] = h + m.ry;
    pose['root.py'] += this.groundY;
    const F = this._float, fh = F.h.update(dt, F.goal), fw = Math.min(1, Math.abs(fh) / 0.8);
    if (fw > 1e-4) {
      const ph = this.time * 2.1 + F.phase, still = 1 - Math.min(1, L.speed.x / 3); // limbs dangle less while "air-walking"
      pose['root.py'] += fh + Math.sin(ph) * 0.16 * fw;
      pose['spine.rz'] += Math.sin(ph * 0.5) * 0.03 * fw;
      pose['shoulderL.rz'] += 0.28 * fw; pose['shoulderR.rz'] += 0.28 * fw;
      pose['hipL.rx'] += (-0.12 + Math.sin(ph * 0.8) * 0.06) * fw * still; pose['kneeL.rx'] += 0.4 * fw * still;
      pose['hipR.rx'] += (0.08 + Math.sin(ph * 0.8 + 1.4) * 0.06) * fw * still; pose['kneeR.rx'] += 0.25 * fw * still;
    }
    return pose;
  }

  update(dt) {
    if (dt <= 0) return;
    this.time += dt;
    if (this._timers) {
      const due = this._timers.filter((x) => x.t <= this.time);
      this._timers = this._timers.filter((x) => x.t > this.time);
      for (const d of due) d.fn();
    }
    this._updateLocomotion(dt);
    this.face.update(dt);
    const raw = this._composeRaw(dt);

    // 7. inertialization  (legacy: frozen-pose linear cross-fade of 0.2 s)
    if (this.legacy && this._transition !== null) {
      this._transition = null;
      this._xfade = { from: { ...this.last }, t0: this.time, dur: 0.2 };
    }
    if (this._transition !== null) {
      const scale = this._transition;
      this._transition = null;
      if (scale > 0) {
        // Velocity of the NEW source: analytic clip velocity for channels the new
        // clip drives; channels driven by continuous layers keep their measured velocity.
        const nb = this.base, clipVel = nb.clip.velocity(nb.time);
        const oldCh = this._prevClipChannels || new Set();
        for (const k of CHANNELS) {
          if (NON_INERT.has(k)) continue;
          let vNew = 0;
          if (k in clipVel) vNew = clipVel[k] * nb.speed;
          else if (!oldCh.has(k)) vNew = this._rawVel?.[k] ?? 0;
          // extrapolate last output to "now" so the transition frame is not a hold frame
          const x0 = this.last[k] + this.lastVel[k] * dt - raw[k];
          const v0 = this.lastVel[k] - vNew;
          if (Math.abs(x0) < 1e-5 && Math.abs(v0) < 1e-4) { delete this.inert[k]; continue; }
          this.inert[k] = { x0, v0, t0: this.time, hl: GROUP_HALFLIFE[CHANNEL_GROUP(k)] * scale };
        }
      } else this.inert = {};
    }
    const out = { ...raw };
    if (this._xfade) {
      const u = (this.time - this._xfade.t0) / this._xfade.dur;
      if (u >= 1) this._xfade = null;
      else for (const k of CHANNELS) if (!NON_INERT.has(k)) out[k] = this._xfade.from[k] + (raw[k] - this._xfade.from[k]) * u;
    }
    for (const k in this.inert) {
      const o = this._offsetNow(k);
      out[k] += o.x;
      if (this.time - this.inert[k].t0 > this.inert[k].hl * 8) delete this.inert[k];
    }
    // bookkeeping for velocities (source & output)
    if (this._prevRaw) {
      this._rawVel = {};
      for (const k of CHANNELS) this._rawVel[k] = (raw[k] - this._prevRaw[k]) / dt;
    }
    this._prevRaw = raw;
    this._prevClipChannels = new Set(this.base.clip.channels);
    for (const k of CHANNELS) { this.lastVel[k] = (out[k] - this.last[k]) / dt; }
    this.last = out;
    this.ch.applyPose(out);
    this.ch.root.rotation.x = -Math.PI / 2 * this._lie.update(dt, this._lieGoal);
    this.ch.updateSecondary(dt);
    return out;
  }

  _offsetNow(k) {
    const o = this.inert[k];
    const [x, v] = decayOffset(o.x0, o.v0, o.hl, this.time - o.t0);
    return { x, v };
  }
}
