/**
 * CAMERA SHOTS
 * ---------------------------------------------------------------------------
 * Since 2026-12-27 every scene is filmed with the five balanced moves of `moves.js` (constant speed, 5–12 % of the picture, fixed lens,
 * no noise, no roll): see `balanced` in cut(). What follows documents the older grammar, kept for scenes in the classic profile.
 *
 * Measured reference grammar (tools/analysis, 75 shots):
 *   - average shot length 1.8 s (0.6 – 2.9 s); cut on (almost) every caption phrase
 *   - ~70 % slow push-ins (+5…+35 % zoom per shot), ~15 % pull-outs, few pans
 *   - progress curve = smoothstep (60/71 shots best fit), but edge velocity ≈ 0.3
 *     of peak: the move is TRIMMED – the camera is already moving at the cut
 *   - occasional crash zoom (+137 % in 0.7 s, v3 phone) and dutch roll (≤ 25°)
 *   - framing: vertical 9:16, subjects centred, eye-level or low "hero" angle
 *
 * A Shot interpolates between two camera states (position, look-at target, fov,
 * roll) with its own ease, optional trim (to reproduce "cut in motion") and an
 * optional handheld layer (C2-continuous noise – never per-frame random jitter).
 *
 * Framing helpers build states relative to a subject so shots stay valid when
 * characters move: { subject, framing, az, el, dist?, offset?, relative? }.
 * az is a WORLD azimuth by default (0 = camera on the +Z side looking to -Z);
 * relative:true measures it from the subject's heading (unsafe mid-turn).
 */
import * as THREE from 'three';
import { getEase } from '../core/easing.js';
import { makeNoise } from '../core/spring.js';
import { MOVES, safeMove, moveAmount, mixPoints } from './moves.js';

/** Height of the frame (studs) each framing must cover, and the aim point height (fraction of character height). */
export const FRAMING = {
  extremeClose: { cover: 1.6, aim: 0.9, desc: 'Eyes/face only – reaction beats.' },
  close:        { cover: 2.6, aim: 0.86, desc: 'Head and shoulders – dialogue, expressions.' },
  medium:       { cover: 4.2, aim: 0.72, desc: 'Waist up – gestures (most common in the references).' },
  cowboy:       { cover: 5.4, aim: 0.62, desc: 'Mid-thigh up.' },
  full:         { cover: 7.5, aim: 0.5, desc: 'Whole body with headroom – actions, jumps.' },
  wide:         { cover: 15, aim: 0.45, desc: 'Characters in their environment.' },
  extremeWide:  { cover: 40, aim: 0.4, desc: 'Establishing shot of the set.' },
};

/**
 * Lenses (vertical FOV in degrees per framing). 'normal' is the classic 40° of the studio sets.
 * 'epic' is the dynamic wide angle of high-budget exteriors: a fixed 68°. The camera gets closer
 * for the same framing, so perspective stretches and buildings, sky and props read as colossal.
 * 
 */
export const LENSES = {
  normal: { extremeClose: 40, close: 40, medium: 40, cowboy: 40, full: 40, wide: 40, extremeWide: 40 },
  epic: { extremeClose: 68, close: 68, medium: 68, cowboy: 68, full: 68, wide: 68, extremeWide: 68 },
};
/** Distance multiplier per lens: the epic exteriors pull the camera back so nothing touches the frame edges. */
export const LENS_SCALE = { normal: 1, epic: 1.25 };
export const lensScale = (lens) => LENS_SCALE[lens] ?? 1;
export const lensFov = (lens, framing = 'medium') => (LENSES[lens] || LENSES.normal)[framing] ?? 40;

export const ANGLES = {
  eye: 0.04, lowHero: -0.32, low: -0.15, high: 0.35, birdsEye: 1.25, wormsEye: -0.6,
};

/** Shot types: the five moves of the catalogue, and the older names (accepted in scripts; the Director translates them, see planMoves). */
export const SHOT_TYPES = {
  dollyIn:   { push: 0.08, ease: 'linear', handheld: 0, desc: MOVES.dollyIn.desc },
  pullOut:   { push: -0.08, ease: 'linear', handheld: 0, desc: MOVES.pullOut.desc },
  pedestal:  { rise: 0.08, ease: 'linear', handheld: 0, desc: MOVES.pedestal.desc },
  push:      { push: 0.22, ease: 'camera', trim: [0.12, 0.1], desc: 'Slow dolly-in (dominant reference move).' },
  pull:      { push: -0.25, ease: 'camera', trim: [0.1, 0.12], desc: 'Dolly-out revealing the set.' },
  static:    { push: 0.0, ease: 'camera', handheld: 0.015, desc: 'Locked-off with a breath of handheld.' },
  orbit:     { orbit: 0.45, push: 0.05, ease: 'cameraGentle', trim: [0.08, 0.08], desc: 'Arc around the subject.' },
  crane:     { rise: 0.35, push: 0.1, ease: 'cameraGentle', desc: 'Camera rises/tilts down (reveal).' },
  truck:     { truck: 0.35, ease: 'camera', trim: [0.1, 0.1], desc: MOVES.truck.desc },
  crashZoom: { push: 0.75, fovTo: 0.6, ease: 'cameraCrash', roll: 0.12, desc: 'Accelerating zoom into a detail, ends on a cut.' },
  whip:      { orbit: 0.9, ease: 'cameraWhip', desc: 'Fast whip-pan between subjects.' },
  dutchPush: { push: 0.2, roll: 0.14, ease: 'camera', trim: [0.1, 0.1], desc: 'Push with a slow dutch roll (tension).' },
  follow:    { follow: true, ease: 'camera', desc: MOVES.follow.desc },
};

const tmp = new THREE.Vector3();

export class CameraRig {
  constructor(camera, aspect = 9 / 16) {
    this.camera = camera;
    this.aspect = aspect;
    this.noise = makeNoise(99);
    this.shot = null;
    this._follow = null;
    this.minY = 0.6;
  }

  /** Camera state framing a subject. subject: Character | {pos:Vector3, height}. */
  frame(subject, { framing = 'medium', az = 0, el = ANGLES.eye, fov = 40, dist, offset = [0, 0, 0], aimOffset = 0, relative = false, distScale = 1 } = {}) {
    const F = FRAMING[framing] || FRAMING.medium;
    let base, height, heading = 0;
    if (subject?.root) {
      base = subject.root.position.clone();
      height = (subject.hipHeight + 2 + subject.headHeight) * (subject.root.scale.y || 1);
      heading = relative ? subject.root.rotation.y : 0; // default: world azimuth (0 = camera on +Z side)
    } else if (subject?.pos) { base = subject.pos.clone(); height = subject.height ?? 5; }
    else { base = new THREE.Vector3(...(subject || [0, 0, 0])); height = 5; }
    const target = base.clone().add(new THREE.Vector3(0, height * F.aim + aimOffset, 0)).add(new THREE.Vector3(...offset));
    const vfov = THREE.MathUtils.degToRad(fov);
    const d = (dist ?? (F.cover / 2) / Math.tan(vfov / 2)) * distScale;
    const a = heading + az;
    const pos = new THREE.Vector3(target.x + Math.sin(a) * Math.cos(el) * d, target.y + Math.sin(el) * d, target.z + Math.cos(a) * Math.cos(el) * d);
    return { pos, target, fov, roll: 0 };
  }

  /**
   * Start a shot.
   * spec = { type, duration, from?, to?, subject?, framing, az, el, fov, ease, trim, push, orbit, rise, truck, roll, handheld, fovTo }
   */
  cut(spec) {
    if (spec.balanced) return this._cutBalanced(spec);
    const T = SHOT_TYPES[spec.type || 'push'] || {};
    const s = { ...T, ...spec };
    const from = s.from || this.frame(s.subject, s);
    let to = s.to;
    if (!to) {
      const dir = tmp.copy(from.pos).sub(from.target);
      const dist = dir.length(); dir.normalize();
      let pos = from.target.clone().addScaledVector(dir, dist * (1 - (s.push || 0)));
      if (s.orbit) pos = from.target.clone().add(pos.sub(from.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.orbit));
      if (s.rise) pos.y += dist * s.rise;
      if (s.truck) { const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(); pos.addScaledVector(side, dist * s.truck); from.target && (s._truckTarget = side.multiplyScalar(dist * s.truck)); }
      const target = from.target.clone();
      if (s._truckTarget) target.add(s._truckTarget);
      to = { pos, target, fov: from.fov * (s.fovTo || 1), roll: s.roll || 0 };
    }
    // never below the floor (low "hero" angles are clamped, the aim is kept)
    for (const st of [from, to]) if (st.pos.y < this.minY) st.pos.y = this.minY;
    this.shot = { ...s, from, to, ease: getEase(s.ease || 'camera'), t: 0, trim: s.trim || [0, 0] };
    if (s.type === 'follow') this._follow = { subject: s.subject, offset: from.pos.clone().sub(from.target), lag: new THREE.Vector3().copy(from.target), vel: new THREE.Vector3() };
    else this._follow = null;
    this.update(0);
  }

  /**
   * One physical move at constant speed between two states computed up front (moves.js). `track` / follow: the pair of states travels
   * with the subject, at its own speed. The floor and the walls limit the ends of the move, never single frames.
   */
  _cutBalanced(s) { this.shot = this.planShot(s, this.shot?.type); this._follow = null; this.update(0); }

  /** the shot as data (also used by the scout to compare angles). s.fix = correction found by the scout */
  planShot(s, avoid) {
    if (s.fix) s = { ...s, az: (s.az || 0) + s.fix.az, el: (s.el ?? ANGLES.eye) + s.fix.el, step: (s.step ?? 1) * s.fix.step };
    const [k, n] = s.part || [0, 1], arr = (v) => v.toArray(), V = (a) => new THREE.Vector3(...a);
    let base;
    if (s.from) { const u = (k + 0.5) / n, to = s.to || s.from; base = { pos: mixPoints(arr(s.from.pos), arr(to.pos), u), target: mixPoints(arr(s.from.target), arr(to.target), u), fov: s.from.fov + ((to.fov ?? s.from.fov) - s.from.fov) * u }; }
    else { const f = this.frame(s.subject, s); base = { pos: arr(f.pos), target: arr(f.target), fov: f.fov }; }
    if (s.step) base.pos = mixPoints(base.target, base.pos, s.step);
    const m = safeMove(s.type, { ...base, aspect: this.aspect, amount: s.amount ?? moveAmount(s.duration), minY: this.minY, side: s.side || 1, bounds: this.bounds, avoid });
    const track = s.track && s.subject && !s.from ? { subject: s.subject, at: this.frame(s.subject, s).target } : null;
    return { ...s, type: m.type, change: m.change, from: { pos: V(m.from.pos), target: V(m.from.target) }, to: { pos: V(m.to.pos), target: V(m.to.target) }, fov: base.fov, track, t: 0 };
  }

  _updateBalanced(s) {
    const u = Math.min(1, s.t / s.duration), cam = this.camera;
    cam.position.lerpVectors(s.from.pos, s.to.pos, u);
    tmp.lerpVectors(s.from.target, s.to.target, u);
    if (s.track) {
      const now = this.frame(s.track.subject, s).target.sub(s.track.at);
      cam.position.add(now); tmp.add(now);
      if (this.bounds?.x) cam.position.x = Math.min(this.bounds.x[1], Math.max(this.bounds.x[0], cam.position.x));
      if (this.bounds?.z) cam.position.z = Math.min(this.bounds.z[1], Math.max(this.bounds.z[0], cam.position.z));
    }
    this.baseNear ??= cam.near; cam.near = s.near ?? this.baseNear;
    cam.fov = s.fov; cam.updateProjectionMatrix();
    cam.up.set(0, 1, 0); cam.lookAt(tmp);
    this.aim = tmp.clone();
  }

  update(dt) {
    const s = this.shot;
    if (!s) return;
    s.t += dt;
    if (s.balanced) return this._updateBalanced(s);
    const u = Math.min(1, s.t / s.duration);
    // trimmed ease: evaluate the curve on [trimIn, 1 - trimOut] and renormalise distance so the
    // move starts/ends with non-zero velocity (cut-in-motion, as measured in the references)
    const a = s.trim[0], b = 1 - s.trim[1];
    const e0 = s.ease(a), e1 = s.ease(b);
    const p = (s.ease(a + (b - a) * u) - e0) / (e1 - e0 || 1);
    const cam = this.camera;
    if (this._follow) {
      const F = this._follow;
      const goal = this.frame(F.subject, s).target;
      // critically damped follow, half-life 0.25 s
      const k = 1 - Math.pow(0.5, dt / 0.25);
      F.lag.lerp(goal, dt > 0 ? k : 1);
      cam.position.copy(F.lag).add(F.offset);
      tmp.copy(F.lag);
    } else {
      cam.position.lerpVectors(s.from.pos, s.to.pos, p);
      tmp.lerpVectors(s.from.target, s.to.target, p);
    }
    // handheld: low-frequency C2 noise on position and aim (amplitude in studs)
    const hh = s.handheld ?? 0.02;
    const t = (this._time = (this._time || 0) + dt);
    if (hh > 0) {
      cam.position.x += this.noise(t * 0.6, 2) * hh * 3;
      cam.position.y += this.noise(t * 0.5 + 10, 2) * hh * 2;
      tmp.x += this.noise(t * 0.7 + 20, 2) * hh * 1.5;
      tmp.y += this.noise(t * 0.6 + 30, 2) * hh * 1.5;
    }
    if (this.bounds?.x) cam.position.x = Math.min(this.bounds.x[1], Math.max(this.bounds.x[0], cam.position.x)); // the camera never leaves the street (no flying into a house wall)
    if (this.bounds?.z) cam.position.z = Math.min(this.bounds.z[1], Math.max(this.bounds.z[0], cam.position.z));
    this.baseNear ??= cam.near; cam.near = s.near ?? this.baseNear;   // a far shot may push the near plane out: no depth fighting on distant ground
    cam.fov = s.from.fov + (s.to.fov - s.from.fov) * p;
    cam.updateProjectionMatrix();
    cam.up.set(0, 1, 0);
    cam.lookAt(tmp);
    const roll = (s.from.roll || 0) + ((s.to.roll || 0) - (s.from.roll || 0)) * p;
    if (roll) cam.rotateZ(roll);
    this.aim = tmp.clone();
  }

  get progress() { return this.shot ? Math.min(1, this.shot.t / this.shot.duration) : 0; }
}
