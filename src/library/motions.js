/**
 * MOTION LIBRARY
 * ---------------------------------------------------------------------------
 * Authored as POSES AT TIMES (pose-to-pose with breakdowns), converted into
 * per-channel tracks. Each key can say how the segment that starts there is
 * interpolated:  { t, pose, i:'auto'|'smooth'|'ease'|'linear', e:<ease>, hold }
 *   - default 'auto' = monotone cubic Hermite → velocity flows through keys.
 *   - hold:true marks an EXTREME/contact (zero velocity there).
 *   - 'ease' segments use a named preset from core/easing.js PRESETS.
 *
 * Every clip documents: category, use, duration and its timing logic.
 * Walk / run / sneak are procedural (anim/Gait.js) – not in this file.
 *
 * Geometry helper: crouch(d) keeps the feet planted under the hips:
 *   legs are 2×1 stud segments; thigh angle θ = acos(1 - d/2), knee = 2θ.
 */
import { REST_POSE } from '../rig/Character.js';

const P = (o) => o;
export function crouch(d) {
  const th = Math.acos(Math.max(-1, 1 - d / 2));
  return { 'hips.py': -d, 'hipL.rx': -th, 'hipR.rx': -th, 'kneeL.rx': 2 * th, 'kneeR.rx': 2 * th };
}
const both = (part, ch, v) => ({ [`${part}L.${ch}`]: v, [`${part}R.${ch}`]: v });
const ARMS_REST = { ...both('shoulder', 'rz', 0.07), ...both('elbow', 'rx', 0.12) };
const STAND = { ...ARMS_REST };

/**
 * Build a clip def from keyed poses. Channels not mentioned in a key inherit the
 * previous key's value (or the first value that appears), so poses can be partial.
 */
export function posed(name, { duration, loop = false, keys, ...rest }) {
  const chans = new Set();
  for (const k of keys) for (const c of Object.keys(k.pose)) chans.add(c);
  const tracks = {};
  for (const c of chans) {
    let firstVal;
    for (const k of keys) if (c in k.pose) { firstVal = k.pose[c]; break; }
    let prev = keys[0].pose[c] ?? (c in REST_POSE ? REST_POSE[c] : firstVal ?? 0);
    tracks[c] = keys.map((k) => {
      const v = c in k.pose ? k.pose[c] : prev;
      prev = v;
      return { t: k.t, v, i: k.i, e: k.e, hold: k.hold };
    });
  }
  return { name, duration, loop, tracks, ...rest };
}

export const CLIPS = {
  // ════════════════════════════ IDLES ════════════════════════════
  idle: posed('idle', {
    category: 'idle', loop: true, duration: 4,
    description: 'Neutral standing loop. Breathing/sway are procedural (Animator), so this only holds a relaxed silhouette: arms slightly away from the body, soft elbows.',
    keys: [
      { t: 0, pose: { ...STAND, 'elbowL.rx': 0.12, 'hips.py': -0.02 } },
      { t: 2, pose: { ...STAND, 'elbowL.rx': 0.18, 'elbowR.rx': 0.1, 'hips.py': -0.035 } },
    ],
  }),

  idleBouncy: posed('idleBouncy', {
    category: 'idle', loop: true, duration: 0.9,
    description: 'Excited idle: rhythmic knee bounce, arms swing slightly. Use for happy/hyped characters.',
    keys: [
      { t: 0, pose: { ...STAND, ...crouch(0.02), 'spine.sy': 1.01, 'shoulderL.rz': 0.12, 'shoulderR.rz': 0.12 } },
      { t: 0.45, pose: { ...STAND, ...crouch(0.18), 'spine.sy': 0.985, 'shoulderL.rz': 0.06, 'shoulderR.rz': 0.06, 'head.rx': 0.04 } },
    ],
  }),

  idleNervous: posed('idleNervous', {
    category: 'idle', loop: true, duration: 3.2,
    description: 'Anxious idle: hunched, hands together, weight shifts side to side.',
    keys: [
      { t: 0, pose: { 'spine.rx': 0.12, 'head.rx': 0.1, 'shoulderL.rx': -0.45, 'shoulderR.rx': -0.45, 'shoulderL.rz': -0.18, 'shoulderR.rz': -0.18, 'elbowL.rx': 1.1, 'elbowR.rx': 1.1, 'hips.rz': 0.05, 'hips.py': -0.04 } },
      { t: 1.6, pose: { 'spine.rx': 0.14, 'head.rx': 0.12, 'shoulderL.rx': -0.5, 'shoulderR.rx': -0.42, 'shoulderL.rz': -0.2, 'shoulderR.rz': -0.16, 'elbowL.rx': 1.2, 'elbowR.rx': 1.05, 'hips.rz': -0.05, 'hips.py': -0.05 } },
    ],
  }),

  hang: posed('hang', {
    category: 'idle', loop: true, duration: 1.8,
    description: 'Hanging from a bar (reference v1 "grabbed onto its branch"). Arms overhead, legs swing as a damped pendulum, the lower legs lag (overlap).',
    overlap: { legs: 0.12, head: 0.05 },
    keys: [
      { t: 0, pose: { 'shoulderL.rz': 2.85, 'shoulderR.rz': 2.85, 'shoulderL.rx': -0.15, 'shoulderR.rx': -0.15, 'elbowL.rx': 0.25, 'elbowR.rx': 0.25, 'hipL.rx': -0.22, 'hipR.rx': 0.08, 'kneeL.rx': 0.3, 'kneeR.rx': 0.45, 'spine.rx': -0.06, 'head.rx': -0.1, 'spine.sy': 1.04 } },
      { t: 0.9, pose: { 'shoulderL.rz': 2.8, 'shoulderR.rz': 2.8, 'shoulderL.rx': -0.05, 'shoulderR.rx': -0.05, 'elbowL.rx': 0.3, 'elbowR.rx': 0.3, 'hipL.rx': 0.12, 'hipR.rx': -0.18, 'kneeL.rx': 0.5, 'kneeR.rx': 0.25, 'spine.rx': 0.05, 'head.rx': 0.02, 'spine.sy': 1.04 } },
    ],
  }),

  sit: posed('sit', {
    category: 'idle', loop: true, duration: 4,
    description: 'Seated on a chair/sofa of seat height ≈ 2 studs (place root at the seat front edge).',
    keys: [
      { t: 0, pose: { 'hips.py': -1.0, 'hipL.rx': -1.5, 'hipR.rx': -1.5, 'kneeL.rx': 1.5, 'kneeR.rx': 1.5, 'shoulderL.rx': -0.5, 'shoulderR.rx': -0.5, 'elbowL.rx': 0.9, 'elbowR.rx': 0.9, 'spine.rx': -0.04 } },
      { t: 2, pose: { 'hips.py': -1.0, 'hipL.rx': -1.5, 'hipR.rx': -1.5, 'kneeL.rx': 1.5, 'kneeR.rx': 1.5, 'shoulderL.rx': -0.52, 'shoulderR.rx': -0.48, 'elbowL.rx': 0.95, 'elbowR.rx': 0.88, 'spine.rx': -0.02 } },
    ],
  }),

  castFwd: posed('castFwd', {
    category: 'idle', loop: true, duration: 3,
    description: 'Duelling stance: wide braced legs, right arm held straight forward at shoulder height (never lowers), left arm out for balance.',
    keys: [
      { t: 0, pose: { ...STAND, 'shoulderR.rx': -1.62, 'shoulderR.rz': 0.14, 'elbowR.rx': 0.06, 'shoulderL.rx': 0.25, 'shoulderL.rz': 0.55, 'elbowL.rx': 0.5, 'spine.ry': -0.1, 'spine.rx': -0.04, 'head.rx': -0.04, 'hipL.rx': -0.14, 'hipR.rx': 0.12, 'kneeL.rx': 0.2, 'kneeR.rx': 0.12 } },
      { t: 1.5, pose: { ...STAND, 'shoulderR.rx': -1.56, 'shoulderR.rz': 0.12, 'elbowR.rx': 0.1, 'shoulderL.rx': 0.2, 'shoulderL.rz': 0.6, 'elbowL.rx': 0.45, 'spine.ry': -0.12, 'spine.rx': -0.06, 'head.rx': -0.02, 'hipL.rx': -0.16, 'hipR.rx': 0.14, 'kneeL.rx': 0.24, 'kneeR.rx': 0.14 } },
    ],
  }),
  castUp: posed('castUp', {
    category: 'idle', loop: true, duration: 3,
    description: 'Wand raised to the sky and held there (never lowers), chest open, head tilted back.',
    keys: [
      { t: 0, pose: { ...STAND, 'shoulderR.rx': -2.55, 'shoulderR.rz': 0.22, 'elbowR.rx': 0.04, 'shoulderL.rz': 0.35, 'head.rx': -0.3, 'spine.rx': -0.1 } },
      { t: 1.5, pose: { ...STAND, 'shoulderR.rx': -2.5, 'shoulderR.rz': 0.24, 'elbowR.rx': 0.08, 'shoulderL.rz': 0.4, 'head.rx': -0.34, 'spine.rx': -0.12 } },
    ],
  }),

  broomSit: posed('broomSit', {
    category: 'idle', loop: true, duration: 3,
    description: 'Riding a flying broom: seated astride, legs hanging forward and bent, torso leaning into the wind, both hands gripping the shaft ahead.',
    keys: [
      { t: 0, pose: { 'hips.py': -0.55, 'hipL.rx': -0.75, 'hipR.rx': -0.55, 'kneeL.rx': 1.05, 'kneeR.rx': 0.8, 'shoulderL.rx': -1.2, 'shoulderR.rx': -1.2, 'shoulderL.rz': 0.12, 'shoulderR.rz': -0.12, 'elbowL.rx': 0.35, 'elbowR.rx': 0.35, 'spine.rx': -0.28, 'head.rx': 0.2 } },
      { t: 1.5, pose: { 'hips.py': -0.55, 'hipL.rx': -0.8, 'hipR.rx': -0.5, 'kneeL.rx': 1.1, 'kneeR.rx': 0.75, 'shoulderL.rx': -1.25, 'shoulderR.rx': -1.15, 'shoulderL.rz': 0.12, 'shoulderR.rz': -0.12, 'elbowL.rx': 0.4, 'elbowR.rx': 0.3, 'spine.rx': -0.32, 'head.rx': 0.24 } },
    ],
  }),

  // ═══════════════════════ LOCOMOTION ONE-SHOTS ═══════════════════════
  jump: posed('jump', {
    category: 'locomotion', duration: 1.25, blendIn: 0.8,
    description: 'Vertical jump. Anticipation crouch 0.2 s (arms swing back) → launch 0.12 s (stretch, arms swing through) → ballistic rise quadOut / fall quadIn (true parabola) → land squash (2 frames) → settle with one soft bounce.',
    overlap: { arms: 0.035, head: 0.05 },
    face: [{ t: 0.05, micro: 'browFlash' }],
    keys: [
      { t: 0, pose: { ...STAND } },
      { t: 0.2, hold: true, pose: { ...crouch(0.55), 'spine.rx': 0.35, 'head.rx': -0.1, 'shoulderL.rx': 0.6, 'shoulderR.rx': 0.6, 'shoulderL.rz': 0.15, 'shoulderR.rz': 0.15, 'elbowL.rx': 0.3, 'elbowR.rx': 0.3, 'spine.sy': 0.93, 'root.py': 0 } },
      { t: 0.32, i: 'ease', e: 'gravityRise', pose: { ...crouch(0), 'spine.rx': -0.08, 'head.rx': -0.12, 'shoulderL.rx': -2.1, 'shoulderR.rx': -2.1, 'shoulderL.rz': 0.4, 'shoulderR.rz': 0.4, 'elbowL.rx': 0.2, 'elbowR.rx': 0.2, 'spine.sy': 1.1, 'root.py': 0.5, 'kneeL.rx': 0.05, 'kneeR.rx': 0.05 } },
      { t: 0.56, i: 'ease', e: 'gravityFall', hold: true, pose: { 'hipL.rx': -0.45, 'hipR.rx': -0.2, 'kneeL.rx': 0.9, 'kneeR.rx': 0.6, 'hips.py': 0, 'spine.rx': 0.05, 'head.rx': 0, 'shoulderL.rx': -1.8, 'shoulderR.rx': -1.8, 'shoulderL.rz': 0.7, 'shoulderR.rz': 0.7, 'elbowL.rx': 0.4, 'elbowR.rx': 0.4, 'spine.sy': 1.0, 'root.py': 2.3 } },
      { t: 0.84, pose: { ...crouch(0.05), 'spine.rx': 0.05, 'shoulderL.rx': -0.9, 'shoulderR.rx': -0.9, 'shoulderL.rz': 0.9, 'shoulderR.rz': 0.9, 'spine.sy': 1.05, 'root.py': 0, 'kneeL.rx': 0.2, 'kneeR.rx': 0.2 } },
      { t: 0.92, hold: true, pose: { ...crouch(0.6), 'spine.rx': 0.4, 'head.rx': 0.08, 'shoulderL.rx': -0.4, 'shoulderR.rx': -0.4, 'shoulderL.rz': 0.6, 'shoulderR.rz': 0.6, 'elbowL.rx': 0.6, 'elbowR.rx': 0.6, 'spine.sy': 0.9, 'root.py': 0 } },
      { t: 1.25, i: 'ease', e: 'settle', pose: { ...STAND, ...crouch(0), 'spine.rx': 0, 'head.rx': 0, 'shoulderL.rx': 0, 'shoulderR.rx': 0, 'spine.sy': 1, 'root.py': 0 } },
    ],
  }),

  jumpForward: null, // filled below (jump + forward travel)

  // ════════════════════════════ ACTIONS (sport / work) ════════════════════════════
  kick: posed('kick', {
    category: 'action', duration: 1.05, blendIn: 0.5,
    description: 'Right-foot kick (football). Wind-up 0.18 s: plant left foot, right thigh back, knee folded, torso coils (spine.ry) and opens the left arm for balance → strike in 0.12 s with limbStrike (fast-out, soft-in) → follow-through past the ball, torso uncoils, arms counter-swing → step down and settle. Ball contact at t≈0.30 s: schedule the ball 0.3 s after play().',
    overlap: { arms: 0.04, head: 0.03 },
    face: [{ t: 0.02, micro: 'browFlash' }],
    keys: [
      { t: 0, pose: { ...STAND } },
      { t: 0.18, hold: true, pose: { 'hips.py': -0.14, 'hipL.rx': -0.25, 'kneeL.rx': 0.45, 'hipR.rx': 0.75, 'kneeR.rx': 1.45, 'spine.rx': 0.12, 'spine.ry': 0.32, 'head.rx': 0.12, 'shoulderL.rx': -0.35, 'shoulderL.rz': 0.75, 'shoulderR.rx': 0.45, 'shoulderR.rz': 0.25, 'elbowL.rx': 0.3, 'elbowR.rx': 0.5 } },
      { t: 0.3, i: 'ease', e: 'limbStrike', pose: { 'hips.py': -0.06, 'hipL.rx': -0.1, 'kneeL.rx': 0.25, 'hipR.rx': -1.15, 'kneeR.rx': 0.12, 'spine.rx': -0.12, 'spine.ry': -0.25, 'head.rx': 0.2, 'shoulderL.rx': 0.45, 'shoulderL.rz': 0.65, 'shoulderR.rx': -0.55, 'shoulderR.rz': 0.35, 'elbowL.rx': 0.25, 'elbowR.rx': 0.35 } },
      { t: 0.44, hold: true, pose: { 'hipR.rx': -1.5, 'kneeR.rx': 0.35, 'spine.rx': -0.18, 'spine.ry': -0.38, 'shoulderL.rx': 0.6, 'shoulderR.rx': -0.75, 'head.rx': 0.05 } },
      { t: 0.72, pose: { 'hips.py': -0.1, 'hipL.rx': -0.15, 'kneeL.rx': 0.3, 'hipR.rx': -0.35, 'kneeR.rx': 0.45, 'spine.rx': 0.06, 'spine.ry': -0.1, 'shoulderL.rx': 0.1, 'shoulderL.rz': 0.3, 'shoulderR.rx': -0.15, 'shoulderR.rz': 0.15, 'head.rx': 0 } },
      { t: 1.05, i: 'ease', e: 'settle', pose: { ...STAND, ...crouch(0), 'hipL.rx': 0, 'hipR.rx': 0, 'kneeL.rx': 0, 'kneeR.rx': 0, 'spine.rx': 0, 'spine.ry': 0, 'head.rx': 0, 'shoulderL.rx': 0, 'shoulderR.rx': 0 } },
    ],
  }),

  plant: posed('plant', {
    category: 'action', duration: 1.7, blendIn: 0.6,
    description: 'Crouch and plant / pat the soil (agriculture). Weight goes down with a weightShift ease (heavy body), right hand reaches the ground, two pats (second one smaller: decay), then the body rises leading with the hips, head last (overlap).',
    overlap: { head: 0.08, arms: 0.05 },
    keys: [
      { t: 0, pose: { ...STAND } },
      { t: 0.42, i: 'ease', e: 'weightShift', hold: true, pose: { ...crouch(1.05), 'spine.rx': 0.62, 'head.rx': 0.25, 'shoulderR.rx': -1.25, 'shoulderR.rz': 0.1, 'elbowR.rx': 0.3, 'shoulderL.rx': -0.3, 'shoulderL.rz': 0.35, 'elbowL.rx': 0.9 } },
      { t: 0.58, pose: { 'shoulderR.rx': -1.05, 'elbowR.rx': 0.65 } },
      { t: 0.72, hold: true, pose: { 'shoulderR.rx': -1.3, 'elbowR.rx': 0.25 } },
      { t: 0.86, pose: { 'shoulderR.rx': -1.15, 'elbowR.rx': 0.5 } },
      { t: 0.98, hold: true, pose: { 'shoulderR.rx': -1.28, 'elbowR.rx': 0.3 } },
      { t: 1.7, i: 'ease', e: 'weightShift', pose: { ...STAND, ...crouch(0), 'spine.rx': 0, 'head.rx': 0, 'shoulderR.rx': 0, 'shoulderL.rx': 0 } },
    ],
  }),

  dig: posed('dig', {
    category: 'action', loop: true, duration: 1.1,
    description: 'Digging / hoeing loop (agriculture, construction). Both hands together on an implied handle: lift high (anticipation, slow-in) → strike down fast (limbStrike) with knees giving → pull back. Hands meet in front so a held tool prop can be added later.',
    overlap: { head: 0.04 },
    keys: [
      { t: 0, pose: { ...crouch(0.2), 'spine.rx': 0.2, 'shoulderL.rx': -1.0, 'shoulderR.rx': -1.0, 'shoulderL.rz': -0.15, 'shoulderR.rz': -0.15, 'elbowL.rx': 0.9, 'elbowR.rx': 0.9, 'head.rx': 0.1 } },
      { t: 0.45, hold: true, pose: { ...crouch(0.05), 'spine.rx': -0.08, 'shoulderL.rx': -2.3, 'shoulderR.rx': -2.3, 'elbowL.rx': 0.7, 'elbowR.rx': 0.7, 'head.rx': -0.05 } },
      { t: 0.62, i: 'ease', e: 'limbStrike', hold: true, pose: { ...crouch(0.35), 'spine.rx': 0.45, 'shoulderL.rx': -0.7, 'shoulderR.rx': -0.7, 'elbowL.rx': 0.25, 'elbowR.rx': 0.25, 'head.rx': 0.2 } },
      { t: 1.1, pose: { ...crouch(0.2), 'spine.rx': 0.2, 'shoulderL.rx': -1.0, 'shoulderR.rx': -1.0, 'elbowL.rx': 0.9, 'elbowR.rx': 0.9, 'head.rx': 0.1 } },
    ],
  }),


  turnAround: posed('turnAround', {
    category: 'locomotion', duration: 0.62,
    description: '180° turn in place. Reference does this in 8 frames as a rigid whip; here: 2-frame counter-turn anticipation, head leads by 60 ms, hips follow, feet step (knee lifts), arms drag behind (overlap).',
    overlap: { head: -0.06, arms: 0.06 },
    keys: [
      { t: 0, pose: { ...STAND, 'move.ry': 0, 'head.ry': 0 } },
      { t: 0.08, pose: { 'move.ry': -0.12, 'spine.ry': 0.05, 'head.ry': -0.1, ...crouch(0.08) } },
      { t: 0.3, pose: { 'move.ry': Math.PI * 0.6, 'spine.ry': -0.25, 'head.ry': 0.35, 'kneeL.rx': 0.7, 'hipL.rx': -0.35, 'hips.py': 0.02, 'shoulderL.rz': 0.3, 'shoulderR.rz': 0.3 } },
      { t: 0.46, pose: { 'move.ry': Math.PI * 1.03, 'spine.ry': 0.06, 'head.ry': 0.04, 'kneeL.rx': 0.1, 'hipL.rx': -0.06, 'kneeR.rx': 0.45, 'hipR.rx': -0.2 } },
      { t: 0.62, i: 'ease', e: 'settle', pose: { ...STAND, 'move.ry': Math.PI, 'spine.ry': 0, 'head.ry': 0, ...crouch(0) } },
    ],
  }),

  // ═══════════════════════════ GESTURES (overlays) ═══════════════════════════
  wave: posed('wave', {
    category: 'gesture', duration: 1.9, mask: ['arms', 'head'],
    description: 'Hello wave, right arm. Raise with overshoot (0.28 s), 3 forearm swings at ≈ 3.2 Hz with decreasing amplitude, lower with drag.',
    overlap: { head: 0.08 },
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'shoulderR.ry': 0, 'head.rz': 0 } },
      { t: 0.28, pose: { 'shoulderR.rz': 2.55, 'shoulderR.rx': -0.25, 'elbowR.rx': 0.9, 'shoulderR.ry': -0.35, 'head.rz': -0.08 } },
      { t: 0.44, pose: { 'shoulderR.rz': 2.4, 'shoulderR.ry': 0.45 } },
      { t: 0.6, pose: { 'shoulderR.rz': 2.45, 'shoulderR.ry': -0.4 } },
      { t: 0.76, pose: { 'shoulderR.rz': 2.4, 'shoulderR.ry': 0.38 } },
      { t: 0.92, pose: { 'shoulderR.rz': 2.45, 'shoulderR.ry': -0.3 } },
      { t: 1.08, pose: { 'shoulderR.rz': 2.4, 'shoulderR.ry': 0.2 } },
      { t: 1.3, pose: { 'shoulderR.rz': 2.3, 'shoulderR.ry': 0, 'elbowR.rx': 0.8 } },
      { t: 1.9, i: 'ease', e: 'weightShift', pose: { ...ARMS_REST, 'shoulderR.rx': 0, 'shoulderR.ry': 0, 'head.rz': 0 } },
    ],
  }),

  point: posed('point', {
    category: 'gesture', duration: 1.6, mask: ['arms', 'head', 'core'],
    description: 'Point forward-up with the right arm. Small wind-up (arm pulls back 80 ms) → strike in 0.14 s (limbStrike) → overshoot 6° → hold with micro-drift → lower.',
    overlap: { head: -0.04, core: 0.02 },
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'spine.ry': 0, 'spine.rx': 0 } },
      { t: 0.1, pose: { 'shoulderR.rx': 0.25, 'elbowR.rx': 0.6, 'spine.ry': 0.06 } },
      { t: 0.24, i: 'ease', e: 'limbStrike', pose: { 'shoulderR.rx': -1.72, 'shoulderR.rz': 0.18, 'elbowR.rx': 0.02, 'spine.ry': -0.14, 'spine.rx': -0.03, 'head.rx': -0.05 } },
      { t: 0.36, pose: { 'shoulderR.rx': -1.6, 'shoulderR.rz': 0.14, 'elbowR.rx': 0.06, 'spine.ry': -0.11 } },
      { t: 1.15, pose: { 'shoulderR.rx': -1.55, 'shoulderR.rz': 0.13, 'elbowR.rx': 0.1, 'spine.ry': -0.1 } },
      { t: 1.6, i: 'ease', e: 'weightShift', pose: { ...ARMS_REST, 'shoulderR.rx': 0, 'spine.ry': 0, 'spine.rx': 0, 'head.rx': 0 } },
    ],
  }),

  pointUp: posed('pointUp', {
    category: 'gesture', duration: 1.6, mask: ['arms', 'head', 'core'],
    description: 'Point at something above (giant, sky). Head tilts up first (looks), then the arm follows.',
    overlap: { head: -0.08 },
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'head.rx': 0, 'spine.rx': 0 } },
      { t: 0.08, pose: { 'shoulderR.rx': 0.2, 'elbowR.rx': 0.6 } },
      { t: 0.24, i: 'ease', e: 'limbStrike', pose: { 'shoulderR.rx': -2.55, 'shoulderR.rz': 0.25, 'elbowR.rx': 0.04, 'head.rx': -0.35, 'spine.rx': -0.1 } },
      { t: 0.36, pose: { 'shoulderR.rx': -2.45, 'elbowR.rx': 0.08 } },
      { t: 1.15, pose: { 'shoulderR.rx': -2.4, 'elbowR.rx': 0.1, 'head.rx': -0.32 } },
      { t: 1.6, i: 'ease', e: 'weightShift', pose: { ...ARMS_REST, 'shoulderR.rx': 0, 'head.rx': 0, 'spine.rx': 0 } },
    ],
  }),

  cheer: posed('cheer', {
    category: 'gesture', duration: 1.4, mask: ['arms', 'head', 'core'],
    description: 'Both arms up in celebration: down-swing anticipation, explosive raise with overshoot, two pumps, release.',
    overlap: { head: 0.05 },
    face: [{ t: 0.1, expr: 'joy' }],
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'spine.rx': 0, 'spine.sy': 1 } },
      { t: 0.12, pose: { 'shoulderL.rz': -0.05, 'shoulderR.rz': -0.05, 'elbowL.rx': 1.2, 'elbowR.rx': 1.2, 'spine.rx': 0.12, 'spine.sy': 0.96 } },
      { t: 0.3, i: 'ease', e: 'overshoot', pose: { 'shoulderL.rz': 2.75, 'shoulderR.rz': 2.75, 'elbowL.rx': 0.15, 'elbowR.rx': 0.15, 'spine.rx': -0.12, 'spine.sy': 1.06 } },
      { t: 0.5, pose: { 'shoulderL.rz': 2.45, 'shoulderR.rz': 2.45, 'elbowL.rx': 0.6, 'elbowR.rx': 0.6, 'spine.sy': 1.0 } },
      { t: 0.68, pose: { 'shoulderL.rz': 2.8, 'shoulderR.rz': 2.8, 'elbowL.rx': 0.12, 'elbowR.rx': 0.12, 'spine.sy': 1.05 } },
      { t: 0.86, pose: { 'shoulderL.rz': 2.5, 'shoulderR.rz': 2.5, 'elbowL.rx': 0.5, 'elbowR.rx': 0.5 } },
      { t: 1.4, i: 'ease', e: 'weightShift', pose: { ...ARMS_REST, 'spine.rx': 0, 'spine.sy': 1 } },
    ],
  }),

  shrug: posed('shrug', {
    category: 'gesture', duration: 1.2, mask: ['arms', 'head', 'core'],
    description: '"I don\'t know": forearms out, palms up, head tilt; holds 0.4 s, releases slower than it started.',
    overlap: { head: 0.06 },
    face: [{ t: 0.05, expr: 'confused', intensity: 0.8 }],
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'head.rz': 0, 'spine.sy': 1 } },
      { t: 0.22, i: 'ease', e: 'overshoot', pose: { 'shoulderL.rz': 0.5, 'shoulderR.rz': 0.5, 'shoulderL.rx': -0.35, 'shoulderR.rx': -0.35, 'elbowL.rx': 1.35, 'elbowR.rx': 1.35, 'shoulderL.ry': 0.5, 'shoulderR.ry': 0.5, 'head.rz': 0.18, 'spine.sy': 1.035 } },
      { t: 0.65, pose: { 'shoulderL.rz': 0.46, 'shoulderR.rz': 0.46, 'head.rz': 0.16, 'spine.sy': 1.03 } },
      { t: 1.2, i: 'ease', e: 'weightShift', pose: { ...ARMS_REST, 'shoulderL.rx': 0, 'shoulderR.rx': 0, 'shoulderL.ry': 0, 'shoulderR.ry': 0, 'head.rz': 0, 'spine.sy': 1 } },
    ],
  }),

  headScratch: posed('headScratch', {
    category: 'gesture', duration: 1.8, mask: ['arms', 'head'],
    description: 'Confused head scratch, right hand, 3 small scratches.',
    face: [{ t: 0.05, expr: 'confused' }],
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'head.rz': 0 } },
      { t: 0.35, pose: { 'shoulderR.rx': -1.2, 'shoulderR.rz': 1.5, 'elbowR.rx': 2.3, 'head.rz': -0.14 } },
      { t: 0.5, pose: { 'shoulderR.rz': 1.62, 'elbowR.rx': 2.2 } },
      { t: 0.65, pose: { 'shoulderR.rz': 1.5, 'elbowR.rx': 2.35 } },
      { t: 0.8, pose: { 'shoulderR.rz': 1.62, 'elbowR.rx': 2.2 } },
      { t: 0.95, pose: { 'shoulderR.rz': 1.5, 'elbowR.rx': 2.35 } },
      { t: 1.8, i: 'ease', e: 'weightShift', pose: { ...ARMS_REST, 'shoulderR.rx': 0, 'head.rz': 0 } },
    ],
  }),

  facepalm: posed('facepalm', {
    category: 'gesture', duration: 1.7, mask: ['arms', 'head', 'core'],
    description: 'Hand to face, head drops into the hand (head arrives AFTER the hand – contact), long sigh hold.',
    overlap: { head: 0.1 },
    face: [{ t: 0.1, expr: 'sad', intensity: 0.6 }],
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'head.rx': 0, 'spine.rx': 0 } },
      { t: 0.3, i: 'ease', e: 'limbStrike', pose: { 'shoulderR.rx': -1.75, 'shoulderR.rz': -0.3, 'elbowR.rx': 2.0, 'head.rx': 0.1 } },
      { t: 0.45, pose: { 'head.rx': 0.38, 'spine.rx': 0.12 } },
      { t: 1.2, pose: { 'head.rx': 0.42, 'spine.rx': 0.14, 'shoulderR.rx': -1.7 } },
      { t: 1.7, i: 'ease', e: 'weightShift', pose: { ...ARMS_REST, 'shoulderR.rx': 0, 'head.rx': 0, 'spine.rx': 0 } },
    ],
  }),

  armsCross: posed('armsCross', {
    category: 'gesture', loop: false, duration: 0.5, mask: ['arms'],
    description: 'Cross arms (use with hold: seconds). Annoyed / waiting.',
    keys: [
      { t: 0, pose: { ...ARMS_REST } },
      { t: 0.5, i: 'ease', e: 'weightShift', pose: { 'shoulderL.rx': -0.95, 'shoulderR.rx': -1.05, 'shoulderL.rz': -0.42, 'shoulderR.rz': -0.42, 'elbowL.rx': 1.7, 'elbowR.rx': 1.6 } },
    ],
  }),

  broomFly: posed('broomFly', {
    category: 'action', loop: true, duration: 1.6,
    description: 'Flying a broom: seated astride, leaning into the wind, both hands on the handle, legs hanging, a gentle sway and head scanning ahead (use with the broom prop and `ride`).',
    keys: [
      { t: 0, pose: { 'hips.py': -0.05, 'hipL.rx': -1.2, 'hipR.rx': -1.3, 'kneeL.rx': 1.1, 'kneeR.rx': 1.25, 'hipL.rz': -0.08, 'hipR.rz': 0.08, 'spine.rx': 0.5, 'head.rx': -0.42, 'shoulderL.rx': -1.2, 'shoulderR.rx': -1.2, 'shoulderL.rz': 0.14, 'shoulderR.rz': -0.14, 'elbowL.rx': 0.75, 'elbowR.rx': 0.75, 'spine.rz': 0.04 } },
      { t: 0.8, pose: { 'hips.py': -0.08, 'spine.rx': 0.56, 'head.rx': -0.36, 'spine.rz': -0.05, 'head.ry': 0.08, 'hipL.rx': -1.25, 'hipR.rx': -1.22 } },
      { t: 1.6, pose: { 'hips.py': -0.05, 'spine.rx': 0.5, 'head.rx': -0.42, 'spine.rz': 0.04, 'head.ry': 0, 'hipL.rx': -1.2, 'hipR.rx': -1.3 } },
    ],
  }),

  castForward: posed('castForward', {
    category: 'action', loop: false, duration: 0.45,
    description: 'Wand duel: lunge with the front knee bent, wand arm thrust straight forward at shoulder height, off hand pulled back (hold the pose while the beam runs).',
    keys: [
      { t: 0, pose: { ...ARMS_REST } },
      { t: 0.14, i: 'ease', e: 'limbStrike', pose: { 'shoulderR.rx': -1.58, 'shoulderR.rz': -0.06, 'elbowR.rx': 0.12, 'shoulderL.rx': 0.35, 'shoulderL.rz': 0.5, 'elbowL.rx': 0.6, 'spine.rx': 0.16, 'head.rx': -0.08, 'hipL.rx': -0.55, 'kneeL.rx': 0.85, 'hipR.rx': 0.28, 'kneeR.rx': 0.28, 'hips.py': -0.28 } },
      { t: 0.45, pose: { 'shoulderR.rx': -1.62, 'spine.rx': 0.2 } },
    ],
  }),

  castStrain: posed('castStrain', {
    category: 'action', loop: true, duration: 0.3,
    description: 'Holding a spell against a stronger one: the lunge pose with the whole body trembling from the effort, head down.',
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'shoulderR.rx': -1.6, 'shoulderR.rz': -0.06, 'elbowR.rx': 0.2, 'shoulderL.rx': 0.35, 'shoulderL.rz': 0.55, 'elbowL.rx': 0.7, 'spine.rx': 0.26, 'head.rx': 0.12, 'hipL.rx': -0.62, 'kneeL.rx': 0.95, 'hipR.rx': 0.34, 'kneeR.rx': 0.34, 'hips.py': -0.36, 'head.rz': 0.04, 'spine.rz': 0.03 } },
      { t: 0.1, pose: { 'head.rz': -0.05, 'spine.rz': -0.03, 'shoulderR.rx': -1.55, 'hips.py': -0.4 } },
      { t: 0.2, pose: { 'head.rz': 0.05, 'spine.rz': 0.03, 'shoulderR.rx': -1.63, 'hips.py': -0.34 } },
      { t: 0.3, pose: { 'head.rz': 0.04, 'spine.rz': 0.03, 'shoulderR.rx': -1.6, 'hips.py': -0.36 } },
    ],
  }),

  sixSeven: posed('sixSeven', {
    category: 'gesture', loop: true, duration: 0.7, mask: ['arms'],
    description: 'The 6-7 meme: both forearms out in front, palms up, bouncing alternately up and down like scales (one hand rises while the other drops).',
    keys: [
      { t: 0, pose: { 'shoulderR.rx': -1.55, 'shoulderR.rz': -0.12, 'elbowR.rx': 1.45, 'shoulderL.rx': -0.55, 'shoulderL.rz': 0.12, 'elbowL.rx': 1.35 } },
      { t: 0.35, pose: { 'shoulderR.rx': -0.55, 'shoulderR.rz': -0.12, 'elbowR.rx': 1.35, 'shoulderL.rx': -1.55, 'shoulderL.rz': 0.12, 'elbowL.rx': 1.45 } },
      { t: 0.7, pose: { 'shoulderR.rx': -1.55, 'shoulderR.rz': -0.12, 'elbowR.rx': 1.45, 'shoulderL.rx': -0.55, 'shoulderL.rz': 0.12, 'elbowL.rx': 1.35 } },
    ],
  }),

  coldHug: posed('coldHug', {
    category: 'reaction', loop: true, duration: 0.32,
    description: 'Cold Palmer: arms crossed tight over the chest, knees bent, shoulders hunched and the whole body shivering fast (a 0.32 s tremor loop).',
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'shoulderL.rx': -0.95, 'shoulderR.rx': -1.05, 'shoulderL.rz': -0.5, 'shoulderR.rz': -0.5, 'elbowL.rx': 1.8, 'elbowR.rx': 1.7, 'head.rx': 0.12, 'head.rz': 0.07, 'spine.rz': 0.05, 'spine.rx': 0.1, ...crouch(0.22) } },
      { t: 0.08, pose: { 'head.rz': -0.07, 'spine.rz': -0.05, 'hips.py': -0.18, 'shoulderL.rx': -0.98, 'shoulderR.rx': -1.02 } },
      { t: 0.16, pose: { 'head.rz': 0.07, 'spine.rz': 0.05, 'hips.py': -0.26, 'shoulderL.rx': -0.92, 'shoulderR.rx': -1.08 } },
      { t: 0.24, pose: { 'head.rz': -0.07, 'spine.rz': -0.05, 'hips.py': -0.18, 'shoulderL.rx': -0.98, 'shoulderR.rx': -1.02 } },
      { t: 0.32, pose: { 'head.rz': 0.07, 'spine.rz': 0.05, 'hips.py': -0.22, 'shoulderL.rx': -0.95, 'shoulderR.rx': -1.05 } },
    ],
  }),

  skibidiBop: posed('skibidiBop', {
    category: 'gesture', loop: true, duration: 0.8,
    description: 'Skibidi: a singing head swinging side to side and nodding on the beat (the body is hidden in the toilet).',
    keys: [
      { t: 0, pose: { 'head.rz': 0.34, 'head.ry': 0.35, 'head.rx': 0.08, 'spine.rz': 0.1, 'spine.ry': 0.1 } },
      { t: 0.2, pose: { 'head.rz': 0.0, 'head.ry': 0.0, 'head.rx': -0.18, 'spine.rz': 0.0, 'spine.ry': 0.0 } },
      { t: 0.4, pose: { 'head.rz': -0.34, 'head.ry': -0.35, 'head.rx': 0.08, 'spine.rz': -0.1, 'spine.ry': -0.1 } },
      { t: 0.6, pose: { 'head.rz': 0.0, 'head.ry': 0.0, 'head.rx': -0.18, 'spine.rz': 0.0, 'spine.ry': 0.0 } },
      { t: 0.8, pose: { 'head.rz': 0.34, 'head.ry': 0.35, 'head.rx': 0.08, 'spine.rz': 0.1, 'spine.ry': 0.1 } },
    ],
  }),

  talkGesture: posed('talkGesture', {
    category: 'gesture', loop: true, duration: 2.4, mask: ['arms'],
    description: 'Conversational beat gestures: alternating open-hand beats on stressed syllables, never symmetric (avoids twinning).',
    overlap: { arms: 0 },
    keys: [
      { t: 0, pose: { ...ARMS_REST, 'shoulderR.rx': -0.3, 'elbowR.rx': 0.9, 'shoulderR.ry': 0.2 } },
      { t: 0.4, pose: { 'shoulderR.rx': -0.55, 'elbowR.rx': 1.2, 'shoulderR.rz': 0.25 } },
      { t: 0.75, pose: { 'shoulderR.rx': -0.35, 'elbowR.rx': 0.85, 'shoulderL.rx': -0.2, 'elbowL.rx': 0.5 } },
      { t: 1.2, pose: { 'shoulderL.rx': -0.6, 'elbowL.rx': 1.25, 'shoulderL.rz': 0.3, 'shoulderR.rx': -0.2, 'elbowR.rx': 0.6 } },
      { t: 1.6, pose: { 'shoulderL.rx': -0.4, 'elbowL.rx': 0.9 } },
      { t: 2.0, pose: { 'shoulderR.rx': -0.5, 'elbowR.rx': 1.15, 'shoulderL.rx': -0.15, 'elbowL.rx': 0.35, 'shoulderL.rz': 0.1 } },
    ],
  }),

  clap: posed('clap', {
    category: 'gesture', loop: true, duration: 0.42, mask: ['arms'],
    description: 'Clapping loop ≈ 2.4 Hz. Contact (hold) frame then quick release.',
    keys: [
      { t: 0, hold: true, pose: { 'shoulderL.rx': -1.1, 'shoulderR.rx': -1.1, 'shoulderL.rz': -0.32, 'shoulderR.rz': -0.32, 'elbowL.rx': 0.75, 'elbowR.rx': 0.75 } },
      { t: 0.2, pose: { 'shoulderL.rx': -1.0, 'shoulderR.rx': -1.0, 'shoulderL.rz': 0.15, 'shoulderR.rz': 0.15, 'elbowL.rx': 1.0, 'elbowR.rx': 1.0 } },
    ],
  }),

  panicArms: posed('panicArms', {
    category: 'gesture', loop: true, duration: 0.5, mask: ['arms'],
    description: 'Flailing arms overhead while running away (reference v1 "we warn everyone"). Asymmetric phase between arms.',
    keys: [
      { t: 0, pose: { 'shoulderL.rz': 2.5, 'shoulderR.rz': 2.0, 'shoulderL.rx': -0.4, 'shoulderR.rx': -0.1, 'elbowL.rx': 0.6, 'elbowR.rx': 0.9 } },
      { t: 0.25, pose: { 'shoulderL.rz': 2.0, 'shoulderR.rz': 2.6, 'shoulderL.rx': -0.1, 'shoulderR.rx': -0.45, 'elbowL.rx': 0.95, 'elbowR.rx': 0.5 } },
    ],
  }),

  // ═══════════════════════════ REACTIONS (full body) ═══════════════════════════
  reactShock: posed('reactShock', {
    category: 'reaction', duration: 1.5, blendIn: 0.6,
    description: 'Startle: 1-frame pre-flinch, body jolts back and up (0.12 s), arms fly up defensively, hold rigid, then settle and stay alert.',
    overlap: { arms: 0.03, head: -0.02 },
    face: [{ t: 0, expr: 'shock' }, { t: 0, micro: 'doubleTake' }],
    keys: [
      { t: 0, pose: { ...STAND } },
      { t: 0.05, pose: { ...crouch(0.08), 'spine.rx': 0.05 } },
      { t: 0.17, i: 'ease', e: 'limbStrike', pose: { ...crouch(0), 'move.z': -0.45, 'hips.py': 0.12, 'spine.rx': -0.3, 'head.rx': -0.2, 'shoulderL.rz': 1.55, 'shoulderR.rz': 1.55, 'shoulderL.rx': -0.2, 'shoulderR.rx': -0.2, 'elbowL.rx': 0.9, 'elbowR.rx': 0.9, 'spine.sy': 1.08, 'hipL.rx': 0.15, 'kneeR.rx': 0.2 } },
      { t: 0.32, pose: { ...crouch(0.12), 'move.z': -0.6, 'spine.rx': -0.18, 'head.rx': -0.12, 'shoulderL.rz': 0.85, 'shoulderR.rz': 0.85, 'spine.sy': 1.02 } },
      { t: 0.9, pose: { ...crouch(0.14), 'move.z': -0.6, 'spine.rx': -0.14, 'shoulderL.rz': 0.8, 'shoulderR.rz': 0.8, 'shoulderL.rx': -0.4, 'shoulderR.rx': -0.4 } },
      { t: 1.5, i: 'ease', e: 'weightShift', pose: { ...STAND, ...crouch(0.02), 'move.z': -0.6, 'spine.rx': -0.03, 'head.rx': 0, 'shoulderL.rx': 0, 'shoulderR.rx': 0, 'spine.sy': 1 } },
    ],
  }),

  reactLaugh: posed('reactLaugh', {
    category: 'reaction', duration: 2.0,
    description: 'Big laugh: lean back, shoulders/torso pump on each "ha" (≈ 4.5 Hz, decaying), then wipe-down.',
    face: [{ t: 0, expr: 'joy' }],
    keys: [
      { t: 0, pose: { ...STAND, 'spine.rx': 0 } },
      { t: 0.2, pose: { 'spine.rx': -0.22, 'head.rx': -0.15, 'spine.sy': 1.04, 'elbowL.rx': 0.8, 'elbowR.rx': 0.8, 'shoulderL.rx': -0.4, 'shoulderR.rx': -0.4 } },
      { t: 0.31, pose: { 'spine.rx': -0.14, 'spine.sy': 1.0 } },
      { t: 0.42, pose: { 'spine.rx': -0.24, 'spine.sy': 1.04 } },
      { t: 0.53, pose: { 'spine.rx': -0.15, 'spine.sy': 1.0 } },
      { t: 0.64, pose: { 'spine.rx': -0.23, 'spine.sy': 1.035 } },
      { t: 0.78, pose: { 'spine.rx': -0.16, 'spine.sy': 1.0 } },
      { t: 0.95, pose: { 'spine.rx': 0.18, 'head.rx': 0.12, 'shoulderL.rx': -0.7, 'shoulderR.rx': -0.7, 'elbowL.rx': 1.3, 'elbowR.rx': 1.3, ...crouch(0.12) } },
      { t: 1.15, pose: { 'spine.rx': 0.12, 'spine.sy': 0.98 } },
      { t: 1.35, pose: { 'spine.rx': 0.2, 'spine.sy': 1.01 } },
      { t: 2.0, i: 'ease', e: 'weightShift', pose: { ...STAND, 'spine.rx': 0, 'head.rx': 0, 'shoulderL.rx': 0, 'shoulderR.rx': 0, 'spine.sy': 1, ...crouch(0) } },
    ],
  }),

  reactSad: posed('reactSad', {
    category: 'reaction', duration: 1.6, next: 'idleSad',
    description: 'Deflate: a short sigh-in (chest rises), then everything sinks – head, shoulders, spine. Chains into idleSad.',
    face: [{ t: 0.15, expr: 'sad' }],
    keys: [
      { t: 0, pose: { ...STAND, 'spine.sy': 1 } },
      { t: 0.3, pose: { 'spine.sy': 1.035, 'spine.rx': -0.04, 'head.rx': -0.05 } },
      { t: 1.0, i: 'ease', e: 'weightShift', pose: { 'spine.sy': 0.96, 'spine.rx': 0.18, 'head.rx': 0.32, 'shoulderL.rz': 0.02, 'shoulderR.rz': 0.02, 'elbowL.rx': 0.05, 'elbowR.rx': 0.05, ...crouch(0.05) } },
      { t: 1.6, pose: { 'spine.sy': 0.965, 'spine.rx': 0.16, 'head.rx': 0.3, ...crouch(0.05) } },
    ],
  }),

  idleSad: posed('idleSad', {
    category: 'idle', loop: true, duration: 4,
    description: 'Slumped idle (pairs with the sad expression).',
    keys: [
      { t: 0, pose: { 'spine.sy': 0.965, 'spine.rx': 0.16, 'head.rx': 0.3, 'shoulderL.rz': 0.02, 'shoulderR.rz': 0.02, 'elbowL.rx': 0.05, 'elbowR.rx': 0.05, ...crouch(0.05) } },
      { t: 2, pose: { 'spine.sy': 0.96, 'spine.rx': 0.18, 'head.rx': 0.34, 'shoulderL.rz': 0.03, 'shoulderR.rz': 0.02, ...crouch(0.06) } },
    ],
  }),

  lookAround: posed('lookAround', {
    category: 'reaction', duration: 2.6, mask: ['head', 'core'],
    description: 'Searching: head snaps left (eyes lead via face), hold, then a slower sweep right, back to centre. Spine follows 25 % with lag.',
    overlap: { core: 0.12 },
    keys: [
      { t: 0, pose: { 'head.ry': 0, 'spine.ry': 0 } },
      { t: 0.25, i: 'ease', e: 'limbStrike', pose: { 'head.ry': 0.9, 'spine.ry': 0.22 } },
      { t: 0.9, pose: { 'head.ry': 0.85, 'spine.ry': 0.2 } },
      { t: 1.5, i: 'ease', e: 'weightShift', pose: { 'head.ry': -0.95, 'spine.ry': -0.24 } },
      { t: 2.0, pose: { 'head.ry': -0.88, 'spine.ry': -0.22 } },
      { t: 2.6, i: 'ease', e: 'weightShift', pose: { 'head.ry': 0, 'spine.ry': 0 } },
    ],
  }),

  nod: posed('nod', {
    category: 'gesture', duration: 0.9, mask: ['head'],
    description: 'Yes nod: 2 dips, the second smaller (decay).',
    keys: [
      { t: 0, pose: { 'head.rx': 0 } },
      { t: 0.16, pose: { 'head.rx': 0.3 } }, { t: 0.34, pose: { 'head.rx': -0.06 } },
      { t: 0.5, pose: { 'head.rx': 0.2 } }, { t: 0.9, i: 'ease', e: 'settle', pose: { 'head.rx': 0 } },
    ],
  }),

  headShake: posed('headShake', {
    category: 'gesture', duration: 1.0, mask: ['head'],
    description: 'No shake: 3 swings decaying 100/70/40 %.',
    keys: [
      { t: 0, pose: { 'head.ry': 0 } },
      { t: 0.15, pose: { 'head.ry': 0.45 } }, { t: 0.35, pose: { 'head.ry': -0.38 } },
      { t: 0.55, pose: { 'head.ry': 0.26 } }, { t: 0.72, pose: { 'head.ry': -0.12 } },
      { t: 1.0, i: 'ease', e: 'settle', pose: { 'head.ry': 0 } },
    ],
  }),

  fallSit: posed('fallSit', {
    category: 'reaction', duration: 1.4, next: 'sitGround',
    description: 'Knocked back onto the bottom: stagger step, hips drop with gravity (quadIn), impact squash + bounce.',
    face: [{ t: 0, expr: 'shock' }],
    keys: [
      { t: 0, pose: { ...STAND } },
      { t: 0.15, pose: { 'move.z': -0.5, 'spine.rx': -0.25, 'hipR.rx': 0.35, 'kneeR.rx': 0.3, 'shoulderL.rz': 0.8, 'shoulderR.rz': 0.8 } },
      { t: 0.5, i: 'ease', e: 'gravityFall', pose: { 'move.z': -1.0, 'hips.py': -1.7, 'hipL.rx': -1.5, 'hipR.rx': -1.4, 'kneeL.rx': 0.6, 'kneeR.rx': 0.5, 'spine.rx': -0.3, 'shoulderL.rz': 1.2, 'shoulderR.rz': 1.2, 'spine.sy': 0.9 } },
      { t: 0.62, pose: { 'hips.py': -1.62, 'spine.sy': 1.03, 'spine.rx': -0.1 } },
      { t: 1.4, i: 'ease', e: 'settle', pose: { 'move.z': -1.0, 'hips.py': -1.7, 'hipL.rx': -1.45, 'hipR.rx': -1.35, 'kneeL.rx': 0.7, 'kneeR.rx': 0.65, 'spine.rx': -0.18, 'shoulderL.rz': 0.5, 'shoulderR.rz': 0.5, 'spine.sy': 1 } },
    ],
  }),

  sitGround: posed('sitGround', {
    category: 'idle', loop: true, duration: 3,
    description: 'Sitting on the ground after a fall.',
    keys: [
      { t: 0, pose: { 'move.z': -1.0, 'hips.py': -1.7, 'hipL.rx': -1.45, 'hipR.rx': -1.35, 'kneeL.rx': 0.7, 'kneeR.rx': 0.65, 'spine.rx': -0.18, 'shoulderL.rz': 0.5, 'shoulderR.rz': 0.5 } },
      { t: 1.5, pose: { 'move.z': -1.0, 'hips.py': -1.7, 'hipL.rx': -1.45, 'hipR.rx': -1.35, 'kneeL.rx': 0.72, 'kneeR.rx': 0.66, 'spine.rx': -0.15, 'shoulderL.rz': 0.48, 'shoulderR.rz': 0.52 } },
    ],
  }),
};

// jumpForward = jump + forward travel that matches the airborne arc
CLIPS.jumpForward = (() => {
  const j = JSON.parse(JSON.stringify(CLIPS.jump));
  j.name = 'jumpForward';
  j.description = 'Jump travelling 3.5 studs forward; horizontal travel is linear only while airborne (ballistic), eased on take-off and landing.';
  j.tracks['move.z'] = [{ t: 0, v: 0 }, { t: 0.2, v: 0, hold: true }, { t: 0.32, v: 0.4 }, { t: 0.84, v: 3.3 }, { t: 0.92, v: 3.5, hold: true }, { t: 1.25, v: 3.5 }];
  return j;
})();

/** Groups for the catalogue UI / docs. */
export const MOTION_CATEGORIES = ['idle', 'locomotion', 'gesture', 'reaction', 'action'];
export const PROCEDURAL_MOTIONS = {
  walk: 'Procedural gait (anim/Gait.js) – animator.moveTo(points, {style:"walk"}). 4.8 studs/s, cycle 0.92 s.',
  run: 'Procedural gait – style "run". 14 studs/s, cycle ≈ 0.64 s (reference measured 0.68 s).',
  sneak: 'Procedural gait – style "sneak". Crouched, slow, minimal arm swing.',
  stop: 'Automatic: constant-deceleration arrival v=√(2ad) + inertial over-lean that settles (SecondOrder ζ=0.42).',
  turn: 'Automatic: heading spring (half-life 0.09–0.13 s) + bank into the curve ∝ yaw-rate × speed; speed drops in sharp turns.',
  turnHead: 'animator.lookAt(target): eyes lead instantly, head 0.14 s, spine 0.3 s (successive breaking), auto-blink on fast turns.',
};
