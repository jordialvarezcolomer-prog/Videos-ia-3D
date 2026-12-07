// Numeric tests for the motion system: run with `npm test` (node --test).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/core/easing.js';
import { Track } from '../src/core/curves.js';
import { springDamper, decayOffset, SecondOrder } from '../src/core/spring.js';
import { Character, CHANNELS } from '../src/rig/Character.js';
import { Animator } from '../src/anim/Animator.js';
import { CLIPS } from '../src/library/motions.js';
import { CHARACTERS } from '../src/library/characters.js';
import { EXPRESSIONS } from '../src/library/expressions.js';
import { gaitPose } from '../src/anim/Gait.js';

const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('every easing preset maps 0→0 and 1→1', () => {
  for (const [name, [f]] of Object.entries(E.PRESETS)) {
    assert.ok(near(f(0), 0, 1e-6), `${name}(0)`);
    assert.ok(near(f(1), 1, 1e-6), `${name}(1)`);
  }
});

test('cubicBezier(.42,0,.58,1) matches CSS ease-in-out reference values', () => {
  const f = E.cubicBezier(0.42, 0, 0.58, 1);
  assert.ok(near(f(0.5), 0.5, 1e-4));
  assert.ok(near(f(0.25), 0.129, 2e-3)); // reference from browser implementation
  for (let t = 0; t < 1; t += 0.01) assert.ok(f(t + 0.01) >= f(t) - 1e-9, 'monotone');
});

test("'auto' tracks are C1: velocity is continuous through intermediate keys", () => {
  const tr = new Track([[0, 0], [0.3, 1], [0.5, 1.6], [0.9, 0.4], [1.2, 0]]);
  for (const k of [0.3, 0.5, 0.9]) {
    const vl = tr.deriv(k - 1e-5), vr = tr.deriv(k + 1e-5);
    assert.ok(near(vl, vr, 1e-3), `C1 at ${k}: ${vl} vs ${vr}`);
  }
});

test("'auto' tracks never overshoot between keys (monotone Hermite)", () => {
  const tr = new Track([[0, 0], [0.2, 1], [0.4, 1], [0.6, 0.2]]);
  for (let t = 0; t <= 0.6; t += 0.001) { const v = tr.eval(t); assert.ok(v <= 1 + 1e-9 && v >= -1e-9, `t=${t} v=${v}`); }
});

test('looping tracks are continuous across the wrap point', () => {
  const tr = new Track([[0, 0], [0.5, 1]], { loop: true, duration: 1 });
  assert.ok(near(tr.eval(0.9999), tr.eval(0), 1e-3));
  assert.ok(near(tr.deriv(0.9999), tr.deriv(0.0001), 1e-2));
});

test('linear tracks DO have velocity jumps (documents the legacy problem)', () => {
  const tr = new Track([[0, 0, 'linear'], [0.3, 1, 'linear'], [0.6, 0, 'linear']]);
  assert.ok(Math.abs(tr.deriv(0.2999) - tr.deriv(0.3001)) > 5);
});

test('spring damper is frame-rate independent', () => {
  const run = (dt) => { let x = 0, v = 0; for (let t = 0; t < 1 - 1e-9; t += dt) [x, v] = springDamper(x, v, 1, 0.1, dt); return x; };
  assert.ok(near(run(1 / 30), run(1 / 240), 1e-6));
});

test('inertialization offset decay starts with the given position AND velocity', () => {
  const [x0, v0] = decayOffset(0.5, -2, 0.1, 0);
  assert.ok(near(x0, 0.5) && near(v0, -2));
  const h = 1e-5; const [xa] = decayOffset(0.5, -2, 0.1, h);
  assert.ok(near((xa - 0.5) / h, -2, 1e-2));
  assert.ok(Math.abs(decayOffset(0.5, -2, 0.1, 1)[0]) < 1e-3);
});

test('SecondOrder with r<0 anticipates (moves the wrong way first)', () => {
  const s = new SecondOrder(2, 0.8, -0.6, 0);
  let min = 0;
  for (let i = 0; i < 30; i++) min = Math.min(min, s.update(1 / 120, 1));
  assert.ok(min < -0.01);
});

test('all clips sample finite values for all channels', () => {
  const ch = new Character(CHARACTERS.noah);
  const a = new Animator(ch, { clips: { ...CLIPS } });
  for (const name of Object.keys(CLIPS)) {
    const c = a.clip(name);
    for (let t = 0; t <= c.duration; t += 0.05) for (const [k, v] of Object.entries(c.sample(t))) assert.ok(Number.isFinite(v), `${name}.${k}@${t}`);
  }
});

test('expressions only use known face parameters', async () => {
  const { FACE_PARAMS } = await import('../src/rig/Face.js');
  for (const [n, e] of Object.entries(EXPRESSIONS)) for (const k of Object.keys(e.face)) assert.ok(k in FACE_PARAMS, `${n}.${k}`);
});

test('gait: walk/run blend never produces NaN and stays phase-locked', () => {
  for (let r = 0; r <= 1; r += 0.25) for (let p = 0; p < 1; p += 0.05) {
    const g = gaitPose(p, r, 1, 0);
    for (const v of Object.values(g)) assert.ok(Number.isFinite(v));
    assert.ok(near(g['hipL.rx'] + g['hipR.rx'], 2 * (-r * 0.12), 1e-9), 'legs are always in anti-phase');
  }
});

function simulate(legacy, script, T = 6, dt = 1 / 120) {
  const ch = new Character(CHARACTERS.noah);
  const a = new Animator(ch, { clips: { ...CLIPS } }, { legacy });
  const frames = [];
  let si = 0;
  for (let t = 0; t < T; t += dt) {
    while (si < script.length && script[si][0] <= t) { const [, fn] = script[si++]; fn(a); }
    frames.push({ ...a.update(dt) });
  }
  return frames;
}
/** jerk distribution over all body channels: pops are spikes of jerk (d³x/dt³) */
export function jerkStats(frames, dt = 1 / 120) {
  const js = [];
  for (let i = 3; i < frames.length; i++) for (const k of CHANNELS) {
    if (k === 'root.px' || k === 'root.pz' || k === 'root.ry') continue;
    const v = (j) => (frames[j][k] - frames[j - 1][k]) / dt, acc = (j) => (v(j) - v(j - 1)) / dt;
    js.push(Math.abs(acc(i) - acc(i - 1)) / dt);
  }
  js.sort((a, b) => a - b);
  return { max: js[js.length - 1], p999: js[Math.floor(0.999 * (js.length - 1))] };
}

test('PRO transitions have far smaller jerk spikes than LEGACY', () => {
  const script = [[0.5, (a) => a.play('jump')], [1.2, (a) => a.play('reactShock')], [2.2, (a) => a.overlay('wave')], [3.0, (a) => a.play('turnAround')], [3.3, (a) => a.play('reactLaugh')]];
  const pro = jerkStats(simulate(false, script)), leg = jerkStats(simulate(true, script));
  assert.ok(pro.max * 3 < leg.max, `max jerk pro ${pro.max.toFixed(0)} vs legacy ${leg.max.toFixed(0)}`);
  assert.ok(pro.p999 * 2 < leg.p999, `p99.9 jerk pro ${pro.p999.toFixed(0)} vs legacy ${leg.p999.toFixed(0)}`);
});

test('locomotion arrives without overshoot or U-turn', () => {
  const ch = new Character(CHARACTERS.noah);
  const a = new Animator(ch, { clips: { ...CLIPS } });
  a.moveTo([[0, 10]], { style: 'run' });
  let maxZ = -1, minHeadingCos = 1;
  for (let t = 0; t < 4; t += 1 / 120) { a.update(1 / 120); maxZ = Math.max(maxZ, a.loco.z); minHeadingCos = Math.min(minHeadingCos, Math.cos(a.loco.heading.x)); }
  assert.ok(maxZ < 10.05, `overshoot ${maxZ}`);
  assert.ok(minHeadingCos > 0.99, 'heading stayed forward');
});
