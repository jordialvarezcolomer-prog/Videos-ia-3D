/**
 * CAMERA SCOUT: before the first frame, walks through the scene with the cast only (no set, no effects) and checks every planned shot:
 * is the face visible, does somebody stand in front of the lens, does the head stay in the picture? A shot that passes is left exactly
 * as written; one that fails gets the smallest change of angle, height or distance that solves it. The move itself never changes.
 * A shot with explicit `from`/`to`, or with `lock: true`, is never touched.
 */
import * as THREE from 'three';

const RATE = 60, EVERY = 6, GOOD = 0.35;
const TURN = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.15, -1.15, 1.6, -1.6, 2.1, -2.1, 2.7, -2.7, Math.PI], RISE = [0, -0.2, 0.15], STEP = [1, 1.22, 1.5];
const cache = new WeakMap();

/** plays the script with stand-ins; every 0.1 s: root, head position and direction of the face */
function walkthrough(dir, script) {
  const D = Object.create(Object.getPrototypeOf(dir)), cam = dir.stage.camera.clone(), noop = () => {};
  Object.assign(D, { script, env: dir.env, legacy: false, world: new THREE.Group(), stage: { camera: cam, setLighting: noop, sharpen: noop }, particles: new Proxy({}, { get: () => noop }), rig: { cut: noop }, _sceneVerb(verb, args) { if (verb !== 'call' && verb !== 'fx' && verb !== 'lighting') dir.constructor.prototype._sceneVerb.call(D, verb, args); } });
  D._buildCast(script); D._buildProps(script); D.actions = dir.actions; D.time = 0; D._ai = 0;
  const f0 = dir._shotSpec(0, D.cast); if (f0) cam.position.copy(dir.rig.planShot(f0, null).from.pos);
  const out = [], T = script.duration, h = 1 / RATE, v = () => new THREE.Vector3(), q = new THREE.Quaternion();
  let si = 0; D._applyDue();
  for (let n = 0; n <= Math.ceil(T * RATE); n++) {
    if (n) {
      D.time = n * h; D._applyDue();
      while (si + 1 < dir.shots.length && dir.shots[si + 1].t <= D.time) { si++; const s = dir._shotSpec(si, D.cast); if (s) cam.position.copy(dir.rig.planShot(s, null).from.pos); }
      for (const k in D.anim) { const a = D.anim[k]; if (D.env.heightAt && !D._ride[k]) a.groundY = D.env.heightAt(a.loco.x, a.loco.z) + a._lift; a.update(h); }
      for (const k in D._propMotion) D.props[k].position.set(...D._propMotion[k](D.time));
      for (const k in D._ride) { const o = D.props[D._ride[k].key]; o.userData.tick?.(D.time); o.updateWorldMatrix(true, false); D.cast[k].root.position.copy(o.localToWorld(new THREE.Vector3(...D._ride[k].off))); D.anim[k].loco.x = D.cast[k].root.position.x; D.anim[k].loco.z = D.cast[k].root.position.z; }
    }
    if (n % EVERY) continue;
    const row = { t: n * h, who: {} };
    for (const k in D.cast) {
      const c = D.cast[k], H = c.joints.head; c.root.updateMatrixWorld(true);
      row.who[k] = { root: { position: c.root.position.clone(), rotation: { y: c.root.rotation.y }, scale: { y: c.root.scale.y } }, hipHeight: c.hipHeight, headHeight: c.headHeight, visible: c.root.visible,
        head: H.localToWorld(v().set(0, c.headHeight * 0.5, 0)), face: v().set(0, 0, 1).applyQuaternion(H.getWorldQuaternion(q)), size: c.headHeight * c.root.scale.y,
        arms: ['elbowR', 'elbowL'].flatMap((j) => [0.5, 0, -0.45, -0.9].map((y) => c.joints[j].localToWorld(v().set(0, y, 0)))) };
    }
    out.push(row);
  }
  return out;
}

const seg = (p, a, b) => { const d = b.clone().sub(a), u = Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / d.lengthSq())); return [p.distanceTo(a.clone().addScaledVector(d, u)), u]; };

/** does the set (stands, walls, furniture that the stage does not hide by itself) stand between the lens and the head? */
function sceneryBlocks(shot, rows, keys, solids, minY) {
  const ray = new THREE.Raycaster();
  for (const [r, u] of [[rows[0], 0], [rows[rows.length - 1], 1]]) for (const k of keys) {
    const p = shot.from.pos.clone().lerp(shot.to.pos, u); if (shot.track) p.add(r.who[k].root.position).sub(rows[0].who[k].root.position); p.y = Math.max(minY, p.y);
    const d = p.clone().sub(r.who[k].head), L = d.length(); ray.set(r.who[k].head, d.normalize()); ray.near = 1.2; ray.far = L + 1; ray.camera = null;
    if (ray.intersectObjects(solids, false).length) return true;
  }
  return false;
}
function solidsOf(dir) {
  const out = [], keep = dir.script?.keepScenery;
  const visit = (o) => { if (!o.visible || (o.userData.occluder && !keep) || o.userData.groundCover) return; if ((o.isMesh || o.isInstancedMesh) && !o.isSkinnedMesh && !(o.material?.transparent) && o.geometry?.attributes.position && !Array.isArray(o.material)) out.push(o); o.children.forEach(visit); };
  dir.env.group.updateMatrixWorld(true); visit(dir.env.group); return out.length < 20000 ? out : [];
}

/** 0 = perfect; the parts are in the unit "a face turned away" = 1 */
function cost(shot, rows, spec, aspect, minY) {
  const who = spec.keys, cam = new THREE.PerspectiveCamera(shot.fov, aspect, 0.1, 500), start = rows[0], T = shot.duration;
  let sum = 0, worst = 0;
  for (const r of rows) {
    let face = 0, block = 0, crop = 0;
    const u = Math.min(1, (r.t - start.t) / T), p = shot.from.pos.clone().lerp(shot.to.pos, u), t = shot.from.target.clone().lerp(shot.to.target, u);
    if (shot.track && who.length === 1) { const d = r.who[who[0]].root.position.clone().sub(start.who[who[0]].root.position); p.add(d); t.add(d); }
    p.y = Math.max(minY, p.y); cam.position.copy(p); cam.lookAt(t); cam.updateMatrixWorld();
    let f = 0;
    for (const k of who) {
      const c = r.who[k], to = p.clone().sub(c.head), n = c.head.clone().project(cam), top = c.head.clone().setY(c.head.y + c.size * 0.62).project(cam);
      const see = c.face.dot(to.normalize()); f += Math.max(0, (shot.track ? 0.35 : who.length > 1 ? 0.5 : 0.66) - see) / 0.9;
      crop += (Math.max(0, Math.abs(n.x) - (who.length > 1 ? 0.75 : 0.5)) + Math.max(0, top.y - 0.93) * 1.4 + Math.max(0, -n.y - 0.6)) * 2 / who.length;
      const tall = top.y - c.head.clone().setY(c.head.y - c.size * 0.5).project(cam).y; if (n.z < 1) crop += Math.max(0, tall - 0.62) * 2.5 / who.length;   // head filling the picture
      for (const o in r.who) {
        const b = r.who[o]; if (o === k || !b.visible) continue;
        for (const y of [0.35, 0.65, 0.95]) { const [d, w] = seg(b.root.position.clone().lerp(b.head, y), p, c.head); const need = (y > 0.9 ? 1.1 : 2.1) * b.root.scale.y; if (d < need && w < 0.93 && p.distanceTo(b.head) < p.distanceTo(c.head) - 0.2) { block += (1.6 * (1 - d / need) + 0.4) / who.length; break; } }
      }
      let arm = 0; for (const o in r.who) if (r.who[o].visible) for (const e of r.who[o].arms) { const [d, w] = seg(e, p, c.head), need = 0.85 * r.who[o].root.scale.y; if (d < need && w < 0.86) arm = Math.max(arm, 1.4 * (1 - d / need) + 0.3); }   // an arm between the lens and the face
      block += arm / who.length;
      for (const o in r.who) { const q = r.who[o]; if (!q.visible) continue; const need = (o === k ? 2 : 3) * q.root.scale.y, near = Math.min(p.distanceTo(q.root.position.clone().lerp(q.head, 0.7)), p.distanceTo(q.head)); if (near < need) block += (need - near) / who.length; }   // nobody pressed against the lens
    }
    face = f / who.length; const c = face * 1.3 + Math.min(3, block) + Math.min(3, crop); sum += c; worst = Math.max(worst, c);
  }
  return 0.7 * sum / rows.length + 0.3 * worst;   // one bad moment counts too
}

const apply = (s, f) => { Object.assign(s, f.change); s.fix = f; };

/** adds `fix: {az, el, step}` to the shots that need one; returns what was changed (for the tests and the reports) */
export function scoutShots(dir, script) {
  if (cache.has(script)) { const c = cache.get(script); c.forEach((f, i) => { if (f && dir.shots[i]) apply(dir.shots[i], f); }); return c; }
  const fixes = dir.shots.map(() => null); cache.set(script, fixes);
  const free = (s) => !(s.from && !(typeof s.from === 'string')) && !s.lock && !s.pos;
  if (!Object.keys(script.cast || {}).length || !dir.shots.some(free) || !(script.duration > 0)) return fixes;
  const rows = walkthrough(dir, script), aspect = dir.rig.aspect, solids = solidsOf(dir); let prev = null;
  dir.shots.forEach((s, i) => {
    const end = dir.shots[i + 1]?.t ?? script.duration, part = rows.filter((r) => r.t >= s.t - 0.051 && r.t <= end - 0.02);
    const keys = (s.between || [s.subject]).filter((k) => typeof k === 'string' && script.cast[k]);
    if (free(s) && Array.isArray(s.subject) && s.framing !== 'extremeWide') {   // a place, not a person: only the set can be in the way
      const spec = dir._shotSpec(i, {}), look = (fix) => { const shot = dir.rig.planShot({ ...spec, fix }, prev?.type), at = { root: { position: shot.from.target }, head: shot.from.target.clone().lerp(shot.to.target, 0.5) }; const crowd = part.some((r) => { const p = shot.from.pos.clone().lerp(shot.to.pos, Math.min(1, Math.max(0, (r.t - s.t) / shot.duration))); return Object.values(r.who).some((b) => b.visible && (p.distanceTo(b.head) < 4 * b.root.scale.y || (([d, w]) => d < 1.6 * b.root.scale.y && w > 0.35 && w < 0.95)(seg(b.root.position.clone().lerp(b.head, 0.8), p, shot.from.target)))); });   // somebody filling the foreground
        return !crowd && !sceneryBlocks({ ...shot, track: null }, [{ who: { _: at } }], ['_'], solids, dir.rig.minY); };
      if (!look(null)) { const ok = [[0, 0.8], [0, 0.65], [0.4, 0.8], [-0.4, 0.8], [0, 0.5], [0.8, 0.8], [-0.8, 0.8], [1.6, 0.8], [-1.6, 0.8]].find(([az, step]) => look({ az, el: 0, step })); if (ok) { fixes[i] = { az: ok[0], el: 0, step: ok[1], change: {}, before: 2, after: 0 }; apply(s, fixes[i]); } }
      prev = null; return;
    }
    const talks = (script.actions || []).filter((a) => a[2] === 'talk' && a[0] < end && a[0] + (a[3] || 1) > s.t).map((a) => a[1]).find((k) => keys.includes(k));
    if (!free(s) || !keys.length || !part.length || (s.between && keys.length < 2) || s.framing === 'extremeWide') { prev = null; return; }
    const minY = dir.rig.minY, search = (keys, change) => {
      const keep = { ...s }; Object.assign(s, change); const spec0 = dir._shotSpec(i, part[0].who);
      const rate = (fix) => { const shot = dir.rig.planShot({ ...spec0, fix, keys }, prev?.type); return { fix, shot, keys, change, c: cost(shot, part, { keys }, aspect, minY) }; };
      const blocked = (r) => sceneryBlocks(r.shot, part, keys, solids, minY);
      let best = rate(null); if (blocked(best)) best.c += 2; best.first = best.c; best.total = best.c;
      if (best.c > GOOD || Object.keys(change).length) {
        const all = [];
        for (const step of STEP) for (const el of RISE) for (const az of TURN) {
          const r = rate({ az, el, step }); r.first = best.first; r.total = Math.max(0, r.c - 0.1) + Math.abs(az) * 0.05 + Math.abs(el) * 0.2 + (step - 1) * 0.25;
          if (prev && prev.keys === keys.join()) { const a = r.shot.from.pos.clone().sub(r.shot.from.target), b = prev.shot.from.pos.clone().sub(prev.shot.from.target); if (a.angleTo(b) < 0.3 && Math.abs(a.length() / b.length() - 1) < 0.2) r.total += 0.25; }   // a cut must look like a cut
          if (r.total < best.total - 1e-6) all.push(r);
        }
        const free = all.sort((a, b) => a.total - b.total).slice(0, 60).find((r) => !blocked(r)); if (free) best = free;
      }
      for (const k of Object.keys(change)) if (k in keep) s[k] = keep[k]; else delete s[k];
      return best;
    };
    let best = search(keys, {}); const first = best.first;
    if (first > GOOD) {
      const at = (r) => r.who[keys[0]].root.position, tries = [];
      if (keys.length === 1 && !s.track && at(part[0]).distanceTo(at(part[part.length - 1])) > 1.2) tries.push([keys, { track: true }]);            // it walks: the camera goes with it
      if (keys.length === 2 && best.c > GOOD) { const one = prev?.keys === (talks || keys[0]) ? keys.find((k) => k !== (talks || keys[0])) : talks || keys[0]; tries.push([[one], { between: undefined, subject: one, framing: 'cowboy', relative: true, az: 0.4 }]); }   // two people face to face: one at a time, shot and reverse shot
      for (const [k, change] of tries) { const r = search(k, change); if (r.total + 0.1 < best.total) best = r; }
      if (best.fix || Object.keys(best.change).length) { fixes[i] = { az: 0, el: 0, step: 1, ...best.fix, change: best.change, before: +first.toFixed(2), after: +best.c.toFixed(2) }; apply(s, fixes[i]); }
    }
    prev = { shot: best.shot, type: best.shot.type, keys: best.keys.join() };
  });
  return fixes;
}
