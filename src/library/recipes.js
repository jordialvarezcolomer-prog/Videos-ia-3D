/**
 * RECIPES – proven COMBINATIONS of library assets (clips + expressions + gaze + props + camera).
 * ---------------------------------------------------------------------------
 * A clip alone is a word; a recipe is a sentence that is known to read well on screen.
 * Each recipe is a small, self-contained script fragment with RELATIVE times (t = 0 at the
 * start of the beat) and abstract cast slots: 'a' (subject / speaker) and 'b' (partner).
 * Positions are relative to a's start mark (x right, z towards the camera side).
 *
 * The visual atlas (tools/atlas.mjs → atlas/recipes.jpg) renders every recipe frame by frame,
 * so the AI can SEE what each combination produces before using it in a beat sheet.
 *
 * Fields: desc, when (which beats it serves), duration, cast (slots used), actions
 * [t, slot|null, verb, ...args], shots (relative t; the camera coverage that reads it), props?, notes.
 */
export const RECIPES = {
  greetWave: {
    desc: 'Happy greeting to camera: browFlash → smile → wave overlay while talking.',
    when: 'hola / hello / presenting oneself; first beat of a video.',
    duration: 2.4, cast: ['a'],
    actions: [[0, 'a', 'lookAt', 'camera'], [0, 'a', 'micro', 'browFlash'], [0.1, 'a', 'express', 'happy'], [0.2, 'a', 'overlay', 'wave'], [0.3, 'a', 'talk', 1.8]],
    shots: [{ t: 0, type: 'push', subject: 'a', framing: 'full', az: 0.3, el: 0.03, push: 0.15 }],
    notes: 'framing full/wide only: the raised hand leaves a cowboy or medium frame. wave is an OVERLAY (arms+head) so the idle body keeps breathing; never play() it.',
  },
  walkAndWave: {
    desc: 'Walks in and waves without stopping (overlay on top of the procedural gait).',
    when: 'arriving somewhere, meeting someone on the way.',
    duration: 3.2, cast: ['a'],
    actions: [[0, 'a', 'moveTo', [[0, 9]], { style: 'walk' }], [0, 'a', 'express', 'happy'], [0.8, 'a', 'overlay', 'wave'], [0.8, 'a', 'lookAt', 'camera']],
    shots: [{ t: 0, type: 'follow', subject: 'a', framing: 'full', az: 0.7, el: 0.06 }],
    notes: 'moveTo first, overlay after ≥0.5 s so the gait is established.',
  },
  shockReaction: {
    desc: 'Something surprising: doubleTake micro → shock face → reactShock body, camera crash-zooms.',
    when: '¡! sentences, discoveries, scares.',
    duration: 1.8, cast: ['a'],
    actions: [[0, 'a', 'micro', 'doubleTake'], [0.08, 'a', 'express', 'shock'], [0.1, 'a', 'play', 'reactShock'], [0.1, 'a', 'lookAt', 'camera']],
    shots: [{ t: 0, type: 'crashZoom', subject: 'a', framing: 'medium', az: 0.25, el: -0.1, duration: 0.7 }, { t: 0.7, type: 'dutchPush', subject: 'a', framing: 'medium', az: 0.35, el: -0.12, push: 0.12 }],
    notes: 'crashZoom lasts 0.7 s then cut to a dutchPush on the same face (reaction grammar).',
  },
  pointAndLook: {
    desc: 'a points at something off-screen; b turns head first, then body (successive breaking).',
    when: 'mira / look / allí — directing attention.',
    duration: 2.6, cast: ['a', 'b'],
    actions: [[0, 'a', 'lookAt', [6, 6, -14]], [0.15, 'a', 'overlay', 'point'], [0.1, 'a', 'express', 'surprise'], [0.2, 'a', 'talk', 1.2], [0.5, 'b', 'lookAt', [6, 6, -14]], [0.9, 'b', 'faceTo', [6, 0, -14]], [0.9, 'b', 'express', 'confused']],
    shots: [{ t: 0, type: 'push', between: ['a', 'b'], framing: 'full', az: 0.35, el: 0.05, push: 0.12 }],
    notes: 'the look target is a world point; keep it in front of the camera half-space so faces stay readable.',
  },
  dialogueBeat: {
    desc: 'a speaks with talkGesture; b listens, nods and keeps eye contact.',
    when: 'any spoken sentence between two characters.',
    duration: 3.0, cast: ['a', 'b'],
    actions: [[0, 'a', 'lookAt', 'b'], [0, 'b', 'lookAt', 'a'], [0, 'a', 'express', 'happy'], [0.1, 'a', 'overlay', 'talkGesture'], [0.1, 'a', 'talk', 2.4], [1.4, 'b', 'play', 'nod'], [1.4, 'b', 'express', 'happy', 0.6], [2.6, 'a', 'stopOverlay', 'talkGesture']],
    shots: [{ t: 0, type: 'push', subject: 'a', framing: 'cowboy', az: 0.5, el: 0.03, push: 0.15 }, { t: 1.4, type: 'push', subject: 'b', framing: 'cowboy', az: -0.5, el: 0.03, push: 0.12 }],
    notes: 'camera azimuth toward the LISTENER side (azToward) so the speaker is 3/4, never in profile.',
  },
  laughTogether: {
    desc: 'Shared joke: reactLaugh on a, b joins 0.3 s later (overlap reads as genuine).',
    when: 'jaja / funny / broma.',
    duration: 2.4, cast: ['a', 'b'],
    actions: [[0, 'a', 'express', 'joy'], [0, 'a', 'play', 'reactLaugh'], [0.3, 'b', 'express', 'joy'], [0.3, 'b', 'play', 'reactLaugh']],
    shots: [{ t: 0, type: 'push', between: ['a', 'b'], framing: 'cowboy', az: 0.2, el: 0.02, push: 0.15 }],
  },
  celebrate: {
    desc: 'Victory: jump straight into a cheer overlay with joy face.',
    when: 'ganar / gol / lo conseguí / yes!',
    duration: 2.4, cast: ['a'],
    actions: [[0, 'a', 'express', 'joy'], [0, 'a', 'play', 'jump'], [0.9, 'a', 'overlay', 'cheer'], [0.9, 'a', 'lookAt', 'camera']],
    shots: [{ t: 0, type: 'push', subject: 'a', framing: 'full', az: 0.3, el: -0.12, push: 0.08, offset: [0, 1.4, 0], dist: 15 }],
    notes: 'low hero angle (el < 0) for triumph.',
  },
  sadBeat: {
    desc: 'Disappointment: reactSad then idleSad loop, gaze down.',
    when: 'perder / triste / sad / no puede ser.',
    duration: 3.0, cast: ['a'],
    actions: [[0, 'a', 'express', 'sad'], [0, 'a', 'play', 'reactSad', { next: 'idleSad' }], [0.2, 'a', 'lookAt', [0, 2.6, 6]]],
    shots: [{ t: 0, type: 'push', subject: 'a', framing: 'cowboy', az: 0.25, el: 0.1, push: 0.15 }],
    notes: 'slightly high angle makes the character small; gaze only a little down so the face stays readable.',
  },
  runUpKick: {
    desc: 'Run-up → kick → ball flies (propThrow 0.3 s after the kick starts = foot contact).',
    when: 'chutar / kick / tirar a puerta.',
    duration: 3.0, cast: ['a'], props: { ball: { type: 'soccerBall', at: [1.35, 0] } },
    actions: [[0, 'a', 'setPosition', -6, 0, Math.PI / 2], [0, 'a', 'express', 'determined'], [0, 'a', 'moveTo', [[0, 0]], { style: 'run' }], [0.95, 'a', 'play', 'kick'], [1.25, null, 'propThrow', 'ball', [16, -6], { duration: 0.8, height: 2.2, bounces: 1, roll: 0.6 }], [2.0, 'a', 'express', 'joy']],
    shots: [{ t: 0, type: 'follow', subject: 'a', framing: 'wide', az: 0.9, el: 0.05 }, { t: 1.6, type: 'push', subject: 'a', framing: 'full', az: 0.6, el: -0.08, push: 0.15 }],
    notes: 'ball sits 1.35 studs in front of the kicking foot at the end of the run (swing arc). Never play kick without the propThrow at +0.30 s.',
  },
  plantSeed: {
    desc: 'Walk to a mark, kneel and plant, stand up pleased.',
    when: 'plantar / sembrar / plant / sow.',
    duration: 3.2, cast: ['a'],
    actions: [[0, 'a', 'moveTo', [[0, 3]], { style: 'walk' }], [0.9, 'a', 'play', 'plant'], [0.9, 'a', 'lookAt', [0, 0, 5]], [2.6, 'a', 'express', 'happy'], [2.6, 'a', 'lookAt', 'camera']],
    shots: [{ t: 0, type: 'push', subject: [0, 0, 3], framing: 'full', az: 1.0, el: 0.03, push: 0.1 }],
    notes: 'plant reads best in 3/4 profile at eye level (az ≈ 1).',
  },
  thinkShrug: {
    desc: 'Doubt: headScratch with confused face, ends in a shrug.',
    when: 'no sé / hmm / ¿qué? / I don’t know.',
    duration: 3.0, cast: ['a'],
    actions: [[0, 'a', 'express', 'confused'], [0, 'a', 'overlay', 'headScratch'], [0.2, 'a', 'lookAt', [2, 6, 3]], [1.8, 'a', 'overlay', 'shrug'], [1.8, 'a', 'lookAt', 'camera'], [1.9, 'a', 'talk', 0.8]],
    shots: [{ t: 0, type: 'push', subject: 'a', framing: 'cowboy', az: 0.3, el: 0.03, push: 0.15 }],
  },
  fleePanic: {
    desc: 'Fear: panicArms overlay while running away from the threat.',
    when: '¡corre! / huir / run away / monster.',
    duration: 2.4, cast: ['a'],
    actions: [[0, 'a', 'express', 'fear'], [0, 'a', 'moveTo', [[-9, 2]], { style: 'run' }], [0.1, 'a', 'overlay', 'panicArms']],
    shots: [{ t: 0, type: 'push', subject: [-4.5, 0, 1], framing: 'wide', az: 0.1, el: 0.12, push: 0.1, dist: 30 }],
    notes: 'a fixed wide shot that lets the character cross the frame; never put a follow camera in front of a runner.',
  },

  // ───────────── Sky League (football between the clouds): the one rule is "never kick the ball out" ─────────────
  ballFallsOffEdge: {
    desc: 'The ball leaves the pitch: kick, the ball sails past the edge and falls into the clouds; the kicker freezes with a gulp.',
    when: 'ball out / se va fuera / no se puede echar el balón fuera / lost ball.',
    duration: 3.6, cast: ['a'], props: { ball: { type: 'soccerBall', at: [1.35, 0] } },
    actions: [[0, 'a', 'setPosition', -6, 0, Math.PI / 2], [0, 'a', 'express', 'determined'], [0, 'a', 'moveTo', [[0, 0]], { style: 'run' }], [0.95, 'a', 'play', 'kick'],
      [1.25, null, 'propThrow', 'ball', [24, 0, -2], { duration: 0.75, height: 3.2, bounces: 0 }], [2.0, null, 'propPath', 'ball', [[0, 24, 0.55, -2], [0.5, 27, -2, -2.5], [2.0, 31, -90, -4]]], [1.9, 'a', 'express', 'fear'], [1.9, 'a', 'lookAt', [30, -10, -3]], [2.0, 'a', 'micro', 'gulp']],
    shots: [{ t: 0, type: 'static', subject: [4, 2, 0], framing: 'wide', az: 0.55, el: 0.05, dist: 34 }, { t: 1.7, type: 'static', subject: [26, -4, -3], framing: 'wide', az: 0.5, el: 0.1, dist: 30 }],
    notes: 'kick + propThrow to the last blade of grass, then propPath takes it over the edge (no ground to bounce on). Cut to the edge shot as it leaves: the fall IS the joke.',
  },
  ballComesBack: {
    desc: 'A ball rises from below the pitch edge and lands back on the grass (someone caught it / kicked it back).',
    when: 'devuelve el balón / kicks it back / the ball returns / volvió.',
    duration: 2.6, cast: ['a'], props: { ball: { type: 'soccerBall', at: [8, -30, -2] } },
    actions: [[0, 'a', 'express', 'surprise'], [0, 'a', 'lookAt', [8, -4, -2]], [0.1, null, 'propPath', 'ball', [[0, 8, -30, -2], [0.9, 8, 6, -1.5], [1.7, 6, 0.55, 0]]], [1.6, 'a', 'express', 'joy'], [1.6, 'a', 'lookAt', 'camera']],
    shots: [{ t: 0, type: 'static', subject: [7, 1, -1], framing: 'wide', az: 0.3, el: 0.04, dist: 28 }],
    notes: 'pairs with ballFallsOffEdge: same x, the ball comes back up the way it fell.',
  },
  keeperSleeps: {
    desc: 'Goalkeeper asleep: sits (or hangs in the hammock), sleepy face, slow breathing; wakes with a double take.',
    when: 'portero duerme / keeper sleeps / hammock / never wakes.',
    duration: 3.2, cast: ['a'],
    actions: [[0, 'a', 'express', 'sleepy', 1], [0, 'a', 'lookAt', [0, 0, 20]], [2.3, 'a', 'micro', 'doubleTake'], [2.4, 'a', 'express', 'shock']],
    shots: [{ t: 0, type: 'static', subject: 'a', framing: 'full', az: 0.45, el: 0.0 }],
    notes: 'cast a with idle:"sit" in a hammock/net spot; the awake beat is a recipe of its own for the final.',
  },
  penaltyDuel: {
    desc: 'Penalty: striker (a) and keeper (b) face each other; striker runs, keeper dives; slow-motion feel through a locked wide.',
    when: 'penalti / penalty / last second / last-minute shot.',
    duration: 3.8, cast: ['a', 'b'], props: { ball: { type: 'goldenBall', at: [19.2, 0] } },
    actions: [[0, 'a', 'setPosition', 14, 0, Math.PI / 2], [0, 'b', 'setPosition', 28.2, 0, -Math.PI / 2], [0, 'a', 'express', 'determined'], [0, 'b', 'express', 'fear'], [0, 'a', 'lookAt', [27, 1.5, 0]], [0, 'b', 'lookAt', [19, 1, 0]],
      [0.4, 'a', 'moveTo', [[18, 0]], { style: 'run' }], [1.3, 'a', 'play', 'kick'], [1.6, null, 'propThrow', 'ball', [33, 0, -1], { duration: 0.7, height: 3, bounces: 0 }], [1.5, 'b', 'play', 'jump']],
    shots: [{ t: 0, type: 'static', subject: [21, 2, 0], framing: 'wide', az: 1.1, el: 0.0, dist: 30 }, { t: 1.4, type: 'static', subject: [27, 2, 0], framing: 'wide', az: 0.7, el: 0.05, dist: 26 }],
    notes: 'aim the throw OUTSIDE the goal (z beyond the post, x past the goal line) for the Sky League final: the kick that goes out.',
  },
  teamCelebrate: {
    desc: 'Team goal celebration: cheer + joy, arms up, everybody turns to camera.',
    when: 'gol / goal / scores / celebrate.',
    duration: 2.6, cast: ['a', 'b'],
    actions: [[0, 'a', 'express', 'joy'], [0, 'b', 'express', 'joy'], [0, 'a', 'play', 'cheer'], [0.15, 'b', 'play', 'cheer'], [0.4, 'a', 'lookAt', 'camera'], [0.4, 'b', 'lookAt', 'camera']],
    shots: [{ t: 0, type: 'static', between: ['a', 'b'], framing: 'full', az: 0.2, el: -0.18 }],
    notes: 'low angle (el < 0) so the raised arms and the stands behind them fill the frame.',
  },

  // ───────────── the hook approved on 2026-12-30: four points of view, one per chunk of the first sentence ─────────────
  hookFourViews: {
    desc: 'Four-view hook: eye level in the place → the big thing fills the lens → straight down from the top → calm faces while it grows behind them, and they notice.',
    when: 'first 4–5 s of any video: an impossible thing arrives / hook / gancho / giant / falls from the sky.',
    duration: 4.4, cast: ['a', 'b'], props: { threat: { type: 'soccerBall', at: [0, 26, -40], scale: 5 } },
    actions: [[0, 'a', 'express', 'happy'], [0, 'b', 'express', 'happy'], [0, 'a', 'lookAt', 'b'], [0, 'b', 'lookAt', 'a'],
      [0, null, 'propPath', 'threat', [[0, 0, 26, -40], [1.0, 0, 9, -26]]],
      [1.1, null, 'propPath', 'threat', [[0, 2, 17, -34], [0.6, 1.8, 11, -8], [1.0, 1.7, 5.6, 9]]],
      [2.2, null, 'propPath', 'threat', [[0, 1.7, 30, -3], [0.75, 1.7, 9.5, -3]]],
      [3.0, null, 'propPath', 'threat', [[0, 1.7, 14, -46], [1.3, 1.7, 5.2, -9]]],
      [2.6, 'a', 'lookAt', 'camera'], [2.6, 'b', 'lookAt', 'camera'], [3.65, 'b', 'express', 'shock'], [3.75, 'a', 'express', 'shock']],
    shots: [{ t: 0, type: 'static', subject: [1.7, 1.2, 0], framing: 'wide', az: 0.0, el: 0.05, dist: 15, fov: 68 }, { t: 1.1, type: 'static', subject: [1.7, 2.4, 0], framing: 'wide', az: 0, el: -0.12, dist: 13, fov: 74 },
      { t: 2.2, type: 'push', subject: [1.7, 0, 0], framing: 'wide', az: 0.3, el: 1.25, dist: 44, push: 0.35 }, { t: 3.0, type: 'static', between: ['a', 'b'], framing: 'medium', az: 0, el: 0.02 }],
    notes: 'swap the threat for the thing of the story. Each cut falls in a pause or between two words; the thing is seen whole and small before it is huge; faces change 0.5 s after the last cut, in the pause before the verb, and the action itself is cut on the verb. Never the same action twice from the same place.',
  },
};
