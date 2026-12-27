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
 *            scene verbs: propThrow (ballistic arc + bounce + roll), propPath (C1 keys), propSet, propShow, lighting
 *            cast verbs for props: hold (attach to handR/handL/footR/footL/head/back), drop
 *   ropes:   [ { a: anchor, b: anchor, sag?, color?, radius? } ]  anchor = [x,y,z] | {who, slot} | {prop, off}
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
import { CameraRig, lensFov, lensScale } from '../camera/CameraRig.js';
import { planMoves } from '../camera/moves.js';
import { scoutShots } from '../camera/scout.js';
import { QUALITY } from '../core/quality.js';
import { readableYaw } from '../scene/props_solid.js';
import { Captions } from '../fx/Captions.js';
import { Particles } from '../fx/Particles.js';
import { CHARACTERS } from '../library/characters.js';
import { CLIPS } from '../library/motions.js';

export const SIM_HZ = 120;
/** where held/worn props sit, in the local frame of a rig joint (studs) */
export const HOLD_SLOTS = {
  handR: ['elbowR', [0, -0.88, 0.1]], handL: ['elbowL', [0, -0.88, 0.1]],
  footR: ['kneeR', [0, -0.82, 0.08]], footL: ['kneeL', [0, -0.82, 0.08]],
  head: ['head', [0, 1.3, 0]], back: ['spine', [0, 1.1, -0.75]],
};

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
    // sharp picture + balanced camera for everything, except scenes that ask for the older look; "In this town" (itt_*) stays as delivered
    QUALITY.classic = script.quality === 'classic' || (script.quality === undefined && /^itt_/.test(script.id || ''));
    const S = this.stage.scene;
    if (this.world) { S.remove(this.world); this._free(this.world); }
    if (this.particles) { S.remove(this.particles.scene); if (this.particles.scene !== S) this._free(this.particles.scene); }
    this.world = new THREE.Group();
    S.add(this.world);
    this.stage._occ = null; // new set → re-collect occluders
    this.env = buildEnvironment(script.environment);
    this.world.add(this.env.group);
    if (this.env.configure) this.env.configure(script.envParams || {});
    this.stage.camera.far = this.env.far || 800; this.stage.camera.near = this.env.far ? 1 : 0.1; this.stage.camera.updateProjectionMatrix();   // huge sets (the sky island) need a long view
    this.stage.setLighting(script.lighting || this.env.lighting);
    this.stage.setShadow?.(this.env.shadow || {});
    this.stage.setPost?.(this.env.post || null);
    if (QUALITY.classic) { const sc = this.stage.sun.shadow.camera, e = this.env.shadowExtent || 40; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.far = e * 5 + 120; sc.updateProjectionMatrix(); const ms = e > 100 ? 4096 : 2048, sh = this.stage.sun.shadow; if (sh.mapSize.x !== ms) { sh.mapSize.set(ms, ms); sh.map?.dispose(); sh.map = null; } }
    this._buildCast(script); this._buildProps(script);
    this.ropes = (script.ropes || []).map((r) => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: r.color ?? 0xd9c9a3, roughness: 0.85 }));
      m.castShadow = true; m.frustumCulled = false; this.world.add(m);
      return { ...r, mesh: m };
    });
    this.particles = new Particles(S);
    for (const [kind, opts] of script.fx || []) this.particles[kind](this._resolveOpts(opts || {}));
    this.actions = (script.actions || []).slice().sort((a, b) => a[0] - b[0]);
    this.shots = (script.shots || []).slice().sort((a, b) => a.t - b.t);
    this.balanced = !QUALITY.classic && !script.inspect;   // inspect: fixed camera for reference sheets (atlas), never for a video
    if (this.balanced) this.shots = planMoves(this.shots, script.duration ?? Infinity);   // five moves, 1–1.5 s each, never the same twice in a row
    this.rig.minY = (this.env.ground || 0) + 0.6; this.rig.bounds = this.env.cameraBounds || null;
    if (this.balanced) scoutShots(this, script);   // faces visible, nobody in front of the lens, heads inside the picture
    this.stage._shadowKey = this.stage._losKey = null;
    this.stage.sharpen(this.world); this.stage.sharpen(this.particles.scene);
    this.captions.setStyle(script.captionStyle);
    this.captions.set(script.captions || []);
    this.time = 0; this._ai = 0; this._si = -1;
    this._acc = 0;
    this._applyDue();
    this._cutIfDue();
    // words lying on the ground read upright from the opening camera (never upside down or mirrored); an explicit `ry` is only corrected if reversed
    this.world.updateMatrixWorld(true);
    this.world.traverse((o) => {
      if (!o.userData.readable || QUALITY.classic) return;
      const yaw = readableYaw(o.getWorldPosition(new THREE.Vector3()), this.stage.camera.position), up = new THREE.Euler().setFromQuaternion(o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y, off = Math.atan2(Math.sin(yaw - up), Math.cos(yaw - up));
      const own = Object.values(script.props || {})[Object.values(this.props).indexOf(o)];
      if (own && own.ry === undefined) o.rotation.y += off; else if (Math.abs(off) > Math.PI / 2) o.rotation.y += Math.PI;
    });
    // pose everything that animates itself before the very first frame (a set piece placed by its own tick must not flash at the origin)
    this.env.update?.(0);
    for (const k in this.props) this.props[k].userData.tick?.(0);
    this.particles.update(0);
    if (this.ropes.length) this._updateRopes();
    for (const r of this.recorders) r.reset?.();
    return this;
  }

  /** gives back the graphics memory of a scene that is no longer shown (shared textures are simply uploaded again when reused) */
  _free(root) {
    root.traverse((o) => {
      o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose();
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture) v.dispose(); m.dispose(); }
    });
  }

  _buildCast(script) {
    const legacy = this.legacy;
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
      a._lift = c.lift || 0;                                 // standing on something (anvil boots, a box…)
      if (this.env.heightAt) a.groundY = this.env.heightAt(x, z); // kerbs / sidewalks: feet on the real surface
      a.groundY += a._lift;
      if (c.float) { a._float.h.set(c.float); a._float.goal = c.float; } // already floating at the first frame
      if (c.scale) ch.root.scale.setScalar(c.scale);          // giant singers, tiny people
      if (c.hidden) ch.root.visible = false;                 // enters later with [t, who, 'show']
      this.cast[key] = ch; this.anim[key] = a;
    }
  }

  _buildProps(script) {
    this.props = {}; this._propMotion = {}; this._ride = {};
    for (const [key, d] of Object.entries(script.props || {})) {
      if (typeof PROPS[d.type] !== 'function') throw new Error(`Unknown prop "${d.type}"`);
      const o = PROPS[d.type](d.opts || {});
      const at = d.at || [0, 0];
      o.position.set(at[0], at.length === 3 ? at[1] : (this.env.ground || 0), at.length === 3 ? at[2] : at[1]);
      o.rotation.set(d.rx || 0, d.ry || 0, d.rz || 0);
      if (d.hidden) o.visible = false;
      if (d.face === 'path') o.userData.facePath = true;  // turns to face where a propPath/propThrow takes it
      if (d.scale) o.scale.setScalar(d.scale);
      if (d.spin) { const inner = o.userData.tick, r0 = o.rotation.y; o.userData.tick = (t) => { inner?.(t); o.rotation.y = r0 + t * d.spin; }; }
      if (d.bob) { // [amplitude, frequency Hz, phase] – gentle levitation for any prop
        // relative offset (keeps working while a propPath/propThrow moves the prop)
        const [amp, f = 0.3, ph = 0] = d.bob, inner = o.userData.tick; o.userData._bob = 0;
        o.userData.tick = (t) => { inner?.(t); const b = Math.sin(t * f * 2 * Math.PI + ph) * amp; o.position.y += b - o.userData._bob; o.userData._bob = b; };
      }
      this.world.add(o); this.props[key] = o;
    }
  }

  /** Attach a prop to a body slot: handR/handL (palm), footR/footL (sole), head (top), back. */
  _hold(who, key, slot = 'handR', off = [0, 0, 0], rot = [0, 0, 0]) {
    const ch = this.cast[who], o = this.props[key];
    if (!o) throw new Error(`Unknown prop "${key}"`);
    const S = HOLD_SLOTS[slot]; if (!S) throw new Error(`Unknown hold slot "${slot}"`);
    ch.joints[S[0]].add(o);
    o.position.set(S[1][0] + off[0], S[1][1] + off[1], S[1][2] + off[2]); o.rotation.set(...rot);
    delete this._propMotion[key];
  }

  _drop(key) {
    const o = this.props[key]; o.updateWorldMatrix(true, false);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    o.matrixWorld.decompose(p, q, sc); this.world.add(o); o.position.copy(p); o.quaternion.copy(q);
  }

  /** World point of a rope end: [x,y,z] | {who, slot, off} | {prop, off}. */
  _anchor(e) {
    if (Array.isArray(e)) return new THREE.Vector3(...e);
    const off = new THREE.Vector3(...(e.off || [0, 0, 0]));
    if (e.who) { const S = HOLD_SLOTS[e.slot || 'handR']; const j = this.cast[e.who].joints[S[0]]; j.updateWorldMatrix(true, false); return j.localToWorld(new THREE.Vector3(...S[1]).add(off)); }
    const o = this.props[e.prop]; o.updateWorldMatrix(true, false); return o.localToWorld(off);
  }

  /** Ropes/leashes/strings: a sagging tube between two anchors, rebuilt each frame (catenary-like parabola). */
  _updateRopes() {
    for (const r of this.ropes) {
      const a = this._anchor(r.a), b = this._anchor(r.b), n = 14, pts = [];
      const len = a.distanceTo(b), sag = (r.sag ?? 0.08) * len;
      for (let i = 0; i <= n; i++) { const u = i / n; pts.push(a.clone().lerp(b, u).add(new THREE.Vector3(0, -4 * sag * u * (1 - u), 0))); }
      r.mesh.geometry.dispose();
      r.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r.radius ?? 0.045, 6, false);
    }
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
        case 'hold': this._hold(who, ...args); break;      // [t, who, 'hold', propKey, slot='handR', offset?, rotation?]
        case 'drop': this._drop(args[0]); break;            // back to world space, keeping its world transform
        case 'ride': this._ride[who] = { key: args[0], off: args[1] || [0, 0, 0] }; break; // root follows a prop (bed, pigeon…)
        case 'unride': { // hand the current height over to the float spring so nothing pops
          const R = this.cast[who].root; delete this._ride[who];
          a._float.h.set(R.position.y - a.groundY); a._float.goal = args[0] ?? (R.position.y - a.groundY); break;
        }
        case 'blink': a.face.blink(); break;
        case 'show': this.cast[who].root.visible = args[0] !== false; break; // [t, who, 'show', false] hides
        case 'hide': this.cast[who].root.visible = false; break;
        default:
          if (typeof a[verb] !== 'function') throw new Error(`Unknown verb "${verb}"`);
          a[verb](...args);
      }
    }
  }

  _sceneVerb(verb, args) {
    if (verb === 'fx') { this.particles[args[0]]({ ...this._resolveOpts(args[1] || {}), start: this.time }); this.stage.sharpen(this.particles.scene); }
    else if (verb === 'call') args[0](this);
    else if (verb === 'lighting') this.stage.setLighting(args[0]);
    else if (verb === 'propShow') this.props[args[0]].visible = args[1] !== false;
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

  /** full camera spec of shot i, with the cast (or the scout's stand-ins) where it is now */
  _shotSpec(i, cast = this.cast) {
    if (!this.shots[i]) return null;
    const s = { ...this.shots[i] };
    if (s.fov === undefined) s.fov = lensFov(this.env.lens, s.framing); // exteriors: epic wide lens
    const subject = typeof s.subject === 'string' ? (cast[s.subject] || (this.props?.[s.subject] && { pos: this.props[s.subject].position.clone(), height: 1.2 })) : s.subject;
    const pair = s.between ? s.between.map((k) => cast[k]) : null;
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
    const V = (st) => st && { pos: new THREE.Vector3(...st.pos), target: new THREE.Vector3(...st.target), fov: st.fov ?? s.fov, roll: st.roll || 0 };   // explicit camera moves: from/to = {pos:[x,y,z], target:[x,y,z]}
    if (s.from && Array.isArray(s.from.pos)) { s.from = V(s.from); s.to = V(s.to); }
    this.rig.minY = (this.env.ground || 0) + 0.6;
    this.rig.bounds = this.env.cameraBounds || null;
    s.distScale = s.distScale ?? lensScale(this.env.lens); // epic exteriors: camera pulled back, nothing cut by the edges
    if (this.balanced) { s.balanced = true; delete s.duration; }
    return { ...s, ...fit, subject: subj, duration: s.duration ?? ((this.shots[i + 1]?.t ?? this.script.duration) - s.t) };
  }

  _cutIfDue() {
    let changed = false;
    while (this._si + 1 < this.shots.length && this.shots[this._si + 1].t <= this.time + 1e-9) { this._si++; changed = true; }
    if (changed) this.rig.cut(this._shotSpec(this._si));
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
      if (this.env.heightAt) { // step up onto the sidewalk / down onto the road (fast ease, no pop)
        const kk = 1 - Math.pow(0.5, h / 0.04);
        for (const k in this.anim) { const a = this.anim[k]; if (this._ride[k]) continue; a.groundY += (this.env.heightAt(a.loco.x, a.loco.z) + a._lift - a.groundY) * kk; }
      }
      for (const k in this.anim) this.anim[k].update(h);
      for (const k in this._propMotion) {
        const o = this.props[k], p = this._propMotion[k](this.time), dx = p[0] - o.position.x, dz = p[2] - o.position.z;
        if (o.userData.facePath && dx * dx + dz * dz > 1e-8) o.rotation.y = Math.atan2(dx, dz);
        o.position.set(p[0], p[1] + (o.userData._bob || 0), p[2]);
      }
      // props animate and riders follow them BEFORE the camera looks, so a follow shot tracks the rider
      WIND.time.value = this.time;
      this.env.update?.(this.time);
      for (const k in this.props) this.props[k].userData.tick?.(this.time);
      for (const who in this._ride) {
        const R = this._ride[who], o = this.props[R.key], root = this.cast[who].root;
        o.updateWorldMatrix(true, false);
        const p = o.localToWorld(new THREE.Vector3(...R.off)); root.position.copy(p);
        root.rotation.y = o.rotation.y; this.anim[who].loco.x = p.x; this.anim[who].loco.z = p.z;
        root.updateMatrixWorld(true);
      }
      this.rig.update(h);
      for (const r of this.recorders) r.sample?.(this, h);
    }
    if (this.ropes.length) this._updateRopes();
    this.particles.update(this.time);
    // keep shadows sharp around the action
    // (visible cast near what the camera looks at, so a crowded wide set keeps crisp shadows where we look)
    const c = new THREE.Vector3(); let n = 0; const aim = this.rig.aim;
    for (const k in this.cast) {
      const p = this.cast[k].root.position;
      if (!this.cast[k].root.visible || (aim && p.distanceTo(aim) > 22)) continue;
      c.add(p); n++;
    }
    if (!QUALITY.classic) return;   // the sharp profile fits the shadow box in render()
    if (n) this.stage.focusShadows(c.multiplyScalar(1 / n));
    else this.stage.focusShadows(this.rig.aim || new THREE.Vector3());
  }

  /** Deterministic seek (re-simulates from 0 when going backwards). */
  seek(t) {
    if (t < this.time - 1e-6) this.load(this.script, { legacy: this.legacy });
    if (t > this.time) this.step(t - this.time);
  }

  render() {
    if (!QUALITY.classic) this.stage.fitShadow(this.rig.aim || new THREE.Vector3(), this._si);
    else if (this.env.shadow?.auto) {   // huge sets: shadow frustum follows the framing
      const aim = this.rig.aim || new THREE.Vector3();
      this.stage.autoShadow(this.stage.camera.position.distanceTo(aim));
      this.stage.focusShadows(aim);
    }
    if (!this.script.keepScenery) this.stage.clearLineOfSight(this.rig.aim, QUALITY.classic ? null : this._si);   // keepScenery: trees/lamps never vanish (Petryk + Trial)
    this.stage.render();
    this.captions.draw(this.time);
  }
}
