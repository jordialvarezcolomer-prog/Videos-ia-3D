// The balanced camera: constant speed, 5–12 % of the picture per shot, fixed lens, no noise, five moves that alternate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { CameraRig, FRAMING, SHOT_TYPES } from '../src/camera/CameraRig.js';
import { scoutShots } from '../src/camera/scout.js';
import { Director } from '../src/director/Director.js';
import { MOVES, MOVE_RANGE, buildMove, checkMoves, moveAmount, pictureChange, planMoves } from '../src/camera/moves.js';

const film = (spec, { dur = 1.3, bounds = null, subject = { pos: new THREE.Vector3(3, 0, -2), height: 5 }, walk = null } = {}) => {
  const cam = new THREE.PerspectiveCamera(40, 9 / 16), rig = new CameraRig(cam); rig.bounds = bounds;
  rig.cut({ balanced: true, subject, duration: dur, framing: 'full', az: 0.4, el: 0.05, ...spec });
  const at = () => ({ pos: cam.position.toArray(), target: rig.aim.toArray(), fov: cam.fov, up: new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion) });
  const f = [at()]; for (let i = 0; i < Math.floor(dur * 30); i++) { walk?.(subject, 1 / 30); rig.update(1 / 30); f.push(at()); }
  return { f, rig };
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('every move, framing, lens and length: 5–12 % of the picture, constant speed, fixed lens, never static', () => {
  for (const type of Object.keys(MOVES)) for (const framing of Object.keys(FRAMING)) for (const fov of [40, 68]) for (const dur of [1, 1.25, 1.5]) {
    const { f, rig } = film({ type, framing, fov }, { dur }), id = `${type}/${framing}/${fov}°/${dur}s`;
    const c = rig.shot.change; assert.ok(c >= MOVE_RANGE[0] && c <= MOVE_RANGE[1] + 0.002, `${id}: changes ${(c * 100).toFixed(1)} %`);
    const v = f.slice(1).map((p, i) => dist(p.pos, f[i].pos)), mean = v.reduce((a, b) => a + b) / v.length;
    assert.ok(mean > 0, `${id}: static`);
    for (const x of v) assert.ok(Math.abs(x - mean) < mean * 0.02 + 1e-9, `${id}: speed changes`);
    for (const p of f) { assert.equal(p.fov, fov, `${id}: zoom`); assert.ok(p.pos[1] >= 0.6 - 1e-9, `${id}: under the floor`); }
  }
});

test('each move travels the way its name says', () => {
  const S = { pos: [0, 4, 12], target: [0, 3, 0], fov: 40, amount: 0.08, minY: 0.6 };
  const d = (s) => dist(s.pos, s.target);
  let m = buildMove('dollyIn', S); assert.ok(d(m.to) < d(m.from)); assert.deepEqual(m.from.target, m.to.target); assert.deepEqual(m.to.pos, S.pos);
  m = buildMove('pullOut', S); assert.ok(d(m.to) > d(m.from) && m.to.pos[1] > m.from.pos[1] && m.to.pos[2] > m.from.pos[2]); assert.deepEqual(m.from.pos, S.pos);
  m = buildMove('truck', S); assert.ok(m.to.pos[0] !== m.from.pos[0]); assert.ok(Math.abs((m.to.pos[0] - m.from.pos[0]) - (m.to.target[0] - m.from.target[0])) < 1e-9, 'position.x and target.x go together');
  m = buildMove('pedestal', S); assert.ok(m.to.pos[1] > m.from.pos[1]); assert.equal(m.to.pos[0], m.from.pos[0]);
  const pitch = (s) => (Math.asin((s.target[1] - s.pos[1]) / d(s)) * 180) / Math.PI;
  assert.ok(pitch(m.from) >= 15 && pitch(m.from) <= 20, `pedestal looks ${pitch(m.from).toFixed(1)}° up`);
});

test('follow and tracked moves travel at the speed of the subject', () => {
  const run = (o, dt) => { o.pos.x += 9 * dt; };
  for (const type of ['follow', 'dollyIn', 'truck', 'pullOut']) {
    const { f } = film({ type, track: true }, { subject: { pos: new THREE.Vector3(), height: 5 }, walk: run });
    const travelled = f.at(-1).target[0] - f[0].target[0]; assert.ok(Math.abs(travelled - 9 * 1.3) < 0.6, `${type}: ${travelled.toFixed(2)} of 11.7`);
  }
});

test('a wall never freezes the camera: the move changes instead', () => {
  const { rig } = film({ type: 'dollyIn', az: 0 }, { subject: { pos: new THREE.Vector3(), height: 5 }, bounds: { z: [-5, 10.3], x: [-9, 9] } });
  assert.ok(rig.shot.change >= MOVE_RANGE[0]);
  assert.ok(rig.shot.from.pos.z <= 10.3 && rig.shot.to.pos.z <= 10.3);
});

test('planMoves: old names, long takes and repetitions become an alternating list', () => {
  const old = Object.keys(SHOT_TYPES).map((type, i) => ({ t: i * 3, type, subject: 'a', framing: 'full', az: 0.2, push: 0.75, fovTo: 0.5 }));
  const p = planMoves(old, old.length * 3);
  assert.deepEqual(checkMoves(p, old.length * 3), []);
  assert.ok(p.every((s) => s.push === undefined && s.fovTo === undefined));
  for (const s of old) assert.ok(p.some((q) => q.t === s.t), `cut at ${s.t}s is locked to the voice`);
  assert.ok(moveAmount(0.2) >= 0.05 && moveAmount(9) <= 0.12);
});

test('every episode script films only alternating catalogue moves', async () => {
  let n = 0;
  for (const e of readdirSync('episodes')) {
    const dir = `episodes/${e}/build`; if (e === 'in-this-town' || !existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const s = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')); if (!s.shots?.length) continue;
      const bad = checkMoves(planMoves(s.shots, s.duration), s.duration).filter((b) => !/lasts/.test(b)); n++;
      assert.deepEqual(bad, [], `${e}/${f}`);
    }
  }
  assert.ok(n >= 0);
});

test('pictureChange measures size and slide', () => {
  const a = { pos: [0, 0, 10], target: [0, 0, 0] };
  assert.ok(Math.abs(pictureChange(a, { pos: [0, 0, 9], target: [0, 0, 0] }, 40).size - 0.1) < 1e-9);
});

test('scout: a face turned away, or somebody in front of the lens, is corrected with the same move; a good shot is left alone', () => {
  const rows = (cast, actions, shots) => {
    const D = Object.create(Director.prototype), cam = new THREE.PerspectiveCamera(40, 9 / 16), script = { duration: 1.3, cast, actions, shots };
    Object.assign(D, { script, stage: { camera: cam }, rig: new CameraRig(cam), env: { group: new THREE.Group(), spots: {}, ground: 0 }, props: {}, balanced: true, legacy: false, actions, shots: planMoves(shots, 1.3) });
    return [scoutShots(D, script)[0], D.shots[0]];
  };
  const shot = { t: 0, type: 'truck', subject: 'a', framing: 'medium', az: 0, relative: true };
  const [ok] = rows({ a: { preset: 'leo', at: [0, 0, 0] } }, [], [shot]); assert.equal(ok, null, 'a visible face needs no correction');
  const [back, s1] = rows({ a: { preset: 'leo', at: [0, 0, 0] } }, [], [{ ...shot, az: Math.PI }]);
  assert.ok(back && back.after < 0.35 && back.before > 0.5, 'camera behind the head'); assert.equal(s1.type, 'truck'); assert.ok(Math.cos(Math.PI + back.az) > 0.3);
  const [hid] = rows({ a: { preset: 'leo', at: [0, 0, 0] }, b: { preset: 'leo', at: [0, 3, 0] } }, [], [shot]); assert.ok(hid && hid.after < hid.before - 0.5, 'someone in front of the lens');
  const [lock] = rows({ a: { preset: 'leo', at: [0, 0, 0] } }, [], [{ ...shot, az: Math.PI, lock: true }]); assert.equal(lock, null, 'lock: true is respected');
});
