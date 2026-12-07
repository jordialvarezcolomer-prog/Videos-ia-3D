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
};
