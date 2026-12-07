/**
 * DIRECTOR – runs a declarative scene script.
 * ---------------------------------------------------------------------------
 * Script format (see scenes/*.js):
 * {
 *   id, title, description, duration, environment, lighting?,
 *   cast:    { key: { preset | spec, spot | at:[x,z], heading } },
 *   actions: [ [t, who, verb, ...args] ]     verbs = Animator API:
 *            moveTo play overlay stopOverlay express talk lookAt faceTo setPosition micro blink
 *            who=null for scene verbs: fx, call
 *   shots:   [ { t, duration, type, subject, framing, az, el, ... } ]  (CameraRig)
 *   captions:[ {t, w, emph?} ]   (Captions.fromText helps)
 *   fx:      [ ['leaves', opts], ['fireflies', opts] ]
 *   props:   { key: { type: <props.js factory>, at:[x,z] | [x,y,z], ry, opts } }  animatable set pieces
 *            scene verbs: propThrow (ballistic arc + bounce + roll), propPath (C1 keys), propSet
 * }
 * Simulation runs at a FIXED 120 Hz internal step regardless of display or
 * render frame rate → identical motion in preview and in the exported video
 * (variable-dt smoothing is one of the jitter sources this fixes).
 */
import * as THREE from 'three';
import { Stage } from '../scene/Stage.js';
import { buildEnvironment } from '../scene/environments.js';
import { WIND } from '../scene/props.js';
import * as PROPS from '../scene/props.js';
import { Track } from '../core/curves.js';
import { Character } from '../rig/Character.js';
import { Animator } from '../anim/Animator.js';
import { CameraRig } from '../camera/CameraRig.js';
import { Captions } from '../fx/Captions.js';
import { Particles } from '../fx/Particles.js';
import { CHARACTERS } from '../library/characters.js';
import { CLIPS } from '../library/motions.js';

export const SIM_HZ = 120;

export class Director {
  constructor({ canvas, overlay, width = 576, height = 1024, pixelRatio = 1 }) {
    this.canvas = canvas; this.overlay = overlay;
    this.stage = new Stage(canvas, { width, height, pixelRatio });
    overlay.width = width * pixelRatio; overlay.height = height * pixelRatio;
    this.captions = new Captions(overlay);
    this.rig = new CameraRig(this.stage.camera, width / height);
    this.legacy = false;
    this.recorders = [];
  }

  load(script, { legacy = this.legacy } = {}) {
    this.legacy = legacy;
    this.script = script;
    const S = this.stage.scene;
    if (this.world) S.remove(this.world);
    if (this.particles) S.remove(this.particles.scene);
    this.world = new THREE.Group();
    S.add(this.world);
    this.env = buildEnvironment(script.environment);
    this.world.add(this.env.group);
    this.stage.setLighting(script.lighting || this.env.lighting);
    this.cast = {};
    this.anim = {};
    let seed = 1;
    for (const [key, c] of Object.entries(script.cast || {})) {
      const spec = c.spec || CHARACTERS[c.preset || key];
      if (!spec) throw new Error(`Unknown character preset "${c.preset || key}"`);
      const ch = new Character(spec);
      this.world.add(ch.root);
      const a = new Animator(ch, { clips: { ...CLIPS } }, { seed: seed++, legacy });
      a.groundY = this.env.ground || 0;
      const [x, z, h] = c.at || this.env.spots[c.spot] || [0, 0, 0];
      a.setPosition(x, z, c.heading ?? h ?? 0);
      a.update(1e-4); // settle the rest pose before the first camera cut
      if (c.idle) { a.idleClip = c.idle; a.play(c.idle, { blend: 0 }); }
      if (c.expression) a.face.set(c.expression);
      this.cast[key] = ch; this.anim[key] = a;
    }
    this.props = {}; this._propMotion = {};
    for (const [key, d] of Object.entries(script.props || {})) {
      if (typeof PROPS[d.type] !== 'function') throw new Error(`Unknown prop "${d.type}"`);
      const o = PROPS[d.type](d.opts || {});
      const at = d.at || [0, 0];
      o.position.set(at[0], at.length === 3 ? at[1] : (this.env.ground || 0), at.length === 3 ? at[2] : at[1]);
      o.rotation.y = d.ry || 0;
      this.world.add(o); this.props[key] = o;
    }
    this.particles = new Particles(S);
    for (const [kind, opts] of script.fx || []) this.particles[kind](this._resolveOpts(opts || {}));
    this.actions = (script.actions || []).slice().sort((a, b) => a[0] - b[0]);
    this.shots = (script.shots || []).slice().sort((a, b) => a.t - b.t);
    this.captions.set(script.captions || []);
    this.time = 0; this._ai = 0; this._si = -1;
    this._acc = 0;
    this._applyDue();
    this._cutIfDue();
    for (const r of this.recorders) r.reset?.();
    return this;
  }

  _resolveOpts(o) {
    const out = { ...o };
    if (typeof o.anchor === 'string') { const ch = this.cast[o.anchor]; out.anchor = () => ch.headWorld().add(new THREE.Vector3(0, 0.6, 0)); }
    if (typeof o.at === 'string') { const ch = this.cast[o.at]; out.at = () => ch.root.position.clone(); }
    return out;
  }

  _target(x) {
    if (x === null || x === undefined) return null;
    if (x === 'camera') return this.stage.camera.position;
    if (typeof x === 'string') return this.cast[x];
    if (Array.isArray(x)) return new THREE.Vector3(...x);
    return x;
  }

  _spot(p) { return typeof p === 'string' ? this.env.spots[p] : p; }

  _applyDue() {
    while (this._ai < this.actions.length && this.actions[this._ai][0] <= this.time + 1e-9) {
      const [, who, verb, ...args] = this.actions[this._ai++];
      if (who === null) { this._sceneVerb(verb, args); continue; }
      const a = this.anim[who];
      if (!a) throw new Error(`Unknown cast member "${who}"`);
      switch (verb) {
        case 'moveTo': {
          const pts = Array.isArray(args[0][0]) || typeof args[0][0] === 'string' ? args[0].map((p) => this._spot(p)) : [this._spot(args[0])];
          a.moveTo(pts.map((p) => [p[0], p[1]]), args[1] || {}); break;
        }
        case 'lookAt': a.lookAt(this._target(args[0])); break;
        case 'faceTo': {
          const t = args[0];
          if (typeof t === 'number') a.faceTo(t);
          else { const tg = this._target(t); const p = tg.root ? tg.root.position : tg; a.faceTo({ x: p.x, z: p.z }); }
          break;
        }
        case 'micro': a.face.microExpression(args[0]); break;
        case 'blink': a.face.blink(); break;
        default:
          if (typeof a[verb] !== 'function') throw new Error(`Unknown verb "${verb}"`);
          a[verb](...args);
      }
    }
  }

  _sceneVerb(verb, args) {
    if (verb === 'fx') this.particles[args[0]]({ ...this._resolveOpts(args[1] || {}), start: this.time });
    else if (verb === 'call') args[0](this);
    else if (verb === 'propSet') { const o = this.props[args[0]]; const p = this._spot(args[1]); o.position.set(p[0], p.length === 3 ? p[1] : o.position.y, p.length === 3 ? p[2] : p[1]); delete this._propMotion[args[0]]; }
    else if (verb === 'propThrow') this._propMotion[args[0]] = this._ballistic(this.props[args[0]], this._spot(args[1]), args[2] || {});
    else if (verb === 'propPath') { // keys: [[dt, x, y, z], ...] relative times, C1 monotone tracks
      const o = this.props[args[0]], keys = args[1], t0 = this.time;
      const tr = [0, 1, 2].map((i) => new Track(keys.map((k) => ({ t: k[0], v: k[i + 1] }))));
      const T = keys[keys.length - 1][0];
      this._propMotion[args[0]] = (t) => { const u = Math.min(T, t - t0); return tr.map((k) => k.eval(u)); };
      o.position.set(keys[0][1], keys[0][2], keys[0][3]);
    } else throw new Error(`Unknown scene verb "${verb}"`);
  }

  /**
   * Ballistic prop motion (a kicked/thrown ball), analytic in time so seeking is exact:
   * parabola p(u) = lerp(p0,p1,u) + 4·h·u(1−u) over `duration`, then `bounces` smaller arcs
   * (restitution e: height ×e², length ×e) and an exponential roll-out (half-life 0.35 s).
   * Spin = distance / radius about the axis ⟂ to travel (rolls without slipping).
   */
  _ballistic(o, target, { duration = 0.9, height = 3, bounces = 1, e = 0.45, roll = 2.5 } = {}) {
    const t0 = this.time, g0 = this.env.ground || 0;
    const p0 = o.position.clone(), p1 = new THREE.Vector3(target[0], g0, target.length === 3 ? target[2] : target[1]);
    const dir = p1.clone().sub(p0).setY(0); const D = dir.length(); dir.normalize();
    const segs = [{ len: D, h: height, T: duration }];
    for (let i = 0; i < bounces; i++) { const pr = segs[segs.length - 1]; segs.push({ len: pr.len * e, h: pr.h * e * e, T: pr.T * e }); }
    const vEnd = segs[segs.length - 1].len / segs[segs.length - 1].T, HL = 0.35, k = Math.LN2 / HL;
    const r = o.userData.radius || 0.5, axis = new THREE.Vector3(dir.z, 0, -dir.x), spin = o.userData.spin;
    const q0 = spin ? spin.quaternion.clone() : null;
    return (t) => {
      let u = t - t0, s = 0, y = g0;
      for (const sg of segs) {
        if (u <= sg.T) { const a = u / sg.T; s += sg.len * a; y = g0 + 4 * sg.h * a * (1 - a); u = -1; break; }
        s += sg.len; u -= sg.T;
      }
      if (u > 0) s += Math.min(roll, (vEnd / k) * (1 - Math.exp(-k * u)));
      if (spin) spin.quaternion.copy(q0).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, s / r));
      return [p0.x + dir.x * s, y, p0.z + dir.z * s];
    };
  }

  _cutIfDue() {
    let changed = false;
    while (this._si + 1 < this.shots.length && this.shots[this._si + 1].t <= this.time + 1e-9) { this._si++; changed = true; }
    if (changed) {
      const s = this.shots[this._si];
      const subject = typeof s.subject === 'string' ? (this.cast[s.subject] || (this.props[s.subject] && { pos: this.props[s.subject].position.clone(), height: 1.2 })) : s.subject;
      const pair = s.between ? s.between.map((k) => this.cast[k]) : null;
      let subj = subject;
      let fit = {};
      if (pair) { // two-shot: centroid, and distance chosen so BOTH fit the 9:16 width
        const a = pair[0].root.position, b = pair[1].root.position;
        const p = a.clone().add(b).multiplyScalar(0.5);
        subj = { pos: p, height: 5.4 };
        const az = s.az || 0, side = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
        const span = Math.abs(b.clone().sub(a).dot(side)) + 3.6; // projected separation + body widths
        const vfov = THREE.MathUtils.degToRad(s.fov || 40);
        const needH = span / this.stage.camera.aspect;
        if (s.dist === undefined) fit.dist = Math.max(needH, 6) / 2 / Math.tan(vfov / 2);
      }
      this.rig.minY = (this.env.ground || 0) + 0.6;
      this.rig.cut({ ...s, ...fit, subject: subj, duration: s.duration ?? ((this.shots[this._si + 1]?.t ?? this.script.duration) - s.t) });
    }
  }

  /** Advance simulation by dt seconds (sub-stepped at SIM_HZ). */
  step(dt) {
    this._acc += dt;
    const h = 1 / SIM_HZ;
    while (this._acc >= h - 1e-9) {
      this._acc -= h;
      this.time += h;
      this._applyDue();
      this._cutIfDue();
      for (const k in this.anim) this.anim[k].update(h);
      this.rig.update(h);
      for (const k in this._propMotion) { const p = this._propMotion[k](this.time); this.props[k].position.set(p[0], p[1], p[2]); }
      for (const r of this.recorders) r.sample?.(this, h);
    }
    WIND.time.value = this.time;
    this.particles.update(this.time);
    // keep shadows sharp around the action
    const c = new THREE.Vector3(); let n = 0;
    for (const k in this.cast) { c.add(this.cast[k].root.position); n++; }
    if (n) this.stage.focusShadows(c.multiplyScalar(1 / n));
    else this.stage.focusShadows(this.rig.aim || new THREE.Vector3());
  }

  /** Deterministic seek (re-simulates from 0 when going backwards). */
  seek(t) {
    if (t < this.time - 1e-6) this.load(this.script, { legacy: this.legacy });
    if (t > this.time) this.step(t - this.time);
  }

  render() {
    this.stage.render();
    this.captions.draw(this.time);
  }
}
