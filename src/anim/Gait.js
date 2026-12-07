/**
 * PROCEDURAL GAIT (walk ↔ run ↔ sneak), phase-synchronised.
 * ---------------------------------------------------------------------------
 * Walk and run are ONE function of (phase φ, run blend r) so blending between
 * them can never desynchronise the legs (the classic foot-shuffle bug of
 * cross-fading two independent cycles).
 *
 * Cadence is derived from ground speed (phase += speed / strideLength · dt), so
 * feet do not slide. Reference measurement: the run cycle of the reference
 * characters is ≈ 0.68 s (tools/analysis/limb_track.py); ours lands at
 * 0.62–0.70 s for run speeds of 13–15 studs/s.
 *
 * Phase convention: φ=0 → left leg passing (legs together, moving forward);
 *                   φ=0.25 → left heel contact in front; φ=0.75 → right contact.
 */
const TAU = Math.PI * 2;
const pos = (x) => (x > 0 ? x : 0);
export const mix = (a, b, t) => a + (b - a) * t;

export const GAIT = {
  walk: { stride: 4.4, legAmp: 0.55, armAmp: 0.42, bob: 0.09, lean: 0.05, elbow: 0.28, knee: 0.75, twist: 0.12 },
  run:  { stride: 9.0, legAmp: 0.9, armAmp: 1.0, bob: 0.2, lean: 0.24, elbow: 1.35, knee: 1.55, twist: 0.2 },
  sneak:{ stride: 3.0, legAmp: 0.45, armAmp: 0.15, bob: 0.05, lean: 0.3, elbow: 1.2, knee: 0.9, twist: 0.05 },
};

export function strideFor(r, sneak = 0) {
  return mix(mix(GAIT.walk.stride, GAIT.run.stride, r), GAIT.sneak.stride, sneak);
}

/**
 * @param φ  phase [0,1)
 * @param r  run blend 0 (walk) … 1 (run)
 * @param amp overall amplitude 0…1 (0 at standstill, so starting/stopping eases in)
 * @param sneak 0…1
 */
export function gaitPose(φ, r, amp = 1, sneak = 0, out = {}) {
  const G = {};
  for (const k of Object.keys(GAIT.walk)) G[k] = mix(mix(GAIT.walk[k], GAIT.run[k], r), GAIT.sneak[k], sneak);
  const a = TAU * φ;
  const s = Math.sin(a), c = Math.cos(a);
  // leg forward angles (+ = forward)
  const fL = G.legAmp * s, fR = -fL;
  // knee: bends most during the forward swing; small bend under load at contact.
  // Run adds a strong tuck during swing. pos(x)^1.5 keeps it C1.
  const swingL = Math.pow(pos(c), 1.5), swingR = Math.pow(pos(-c), 1.5);
  const loadL = Math.pow(pos(Math.sin(a - 0.9)), 2) * 0.12, loadR = Math.pow(pos(-Math.sin(a - 0.9)), 2) * 0.12;
  out['hipL.rx'] = -fL * amp - r * 0.12 * amp;
  out['hipR.rx'] = -fR * amp - r * 0.12 * amp;
  out['kneeL.rx'] = (0.08 + G.knee * swingL + loadL + r * 0.25) * amp;
  out['kneeR.rx'] = (0.08 + G.knee * swingR + loadR + r * 0.25) * amp;
  out['hipL.rz'] = 0.03 * amp; out['hipR.rz'] = 0.03 * amp;
  // arms counter-swing, lagging the legs by ~5 % of the cycle (drag / overlap)
  const ad = a - TAU * 0.05;
  const armF = G.armAmp * Math.sin(ad);
  out['shoulderL.rx'] = (armF - r * 0.15) * amp;  // L arm forward when R leg forward
  out['shoulderR.rx'] = (-armF - r * 0.15) * amp;
  out['shoulderL.rz'] = (0.1 + r * 0.12) * amp + 0.06 * (1 - amp);
  out['shoulderR.rz'] = (0.1 + r * 0.12) * amp + 0.06 * (1 - amp);
  out['elbowL.rx'] = (G.elbow + 0.25 * pos(-Math.sin(ad)) * (1 - r)) * amp + 0.1 * (1 - amp);
  out['elbowR.rx'] = (G.elbow + 0.25 * pos(Math.sin(ad)) * (1 - r)) * amp + 0.1 * (1 - amp);
  // body: walk is highest at passing, run is highest in flight (≈ passing + 1/4 half-cycle)
  const walkBob = G.bob * Math.cos(2 * a);
  const runBob = G.bob * Math.cos(2 * a - Math.PI * 0.9);
  out['hips.py'] = (mix(walkBob, runBob, r) - G.bob * 0.6 - sneak * 0.45) * amp;
  out['hips.ry'] = G.twist * s * amp;
  out['hips.rz'] = 0.045 * Math.sin(2 * a) * amp * (1 - r * 0.5);
  out['spine.ry'] = -G.twist * 1.25 * s * amp;          // shoulders counter-rotate
  out['spine.rx'] = (G.lean + 0.025 * Math.cos(2 * a - 0.6)) * amp;
  out['spine.rz'] = -0.02 * Math.sin(2 * a) * amp;
  out['spine.sy'] = 1 + r * 0.025 * Math.cos(2 * a - Math.PI * 0.9) * amp; // subtle stretch in flight
  // head stabilises: counters spine twist and bob so the gaze stays level
  out['head.ry'] = G.twist * 0.35 * s * amp;
  out['head.rx'] = (-G.lean * 0.6 - 0.02 * Math.cos(2 * a - 0.8)) * amp;
  out['head.rz'] = 0.01 * Math.sin(2 * a) * amp;
  return out;
}
