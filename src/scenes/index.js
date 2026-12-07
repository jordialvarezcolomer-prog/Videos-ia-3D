/**
 * TEST SCENES (Phase 6)
 * ---------------------------------------------------------------------------
 *  motionLab       every motion of the library, one after another (studio + grid)
 *  expressionLab   every expression, micro-expressions, talking, blinks (close-up)
 *  meadowAlarm     v1-style: two friends walk in, startle, point at the sky, run (interaction + camera grammar)
 *  cityHello       v3-style: kid turns to camera and waves; sad friend; shrug
 *  treeVillageChat v2-style: elder talks, kid laughs and cheers, fireflies
 *  classroomBoard  v3-style: teacher turns to the board, writes "LAVA", points; seated students react
 *  grannyLove      v3-style: granny on the sofa, love expression, hearts
 *
 * Camera grammar follows the measured reference: cuts every 1.3–2.6 s, smoothstep
 * push-ins trimmed so each cut lands in motion, low "hero" angles for reactions.
 */
import { Captions } from '../fx/Captions.js';

const cap = (text, t, wps) => Captions.fromText(text, t, wps);

export const SCENES = {
  motionLab: {
    id: 'motionLab', title: 'Motion Lab', environment: 'studio', duration: 30,
    description: 'All library motions in sequence on a grid floor (foot sliding, arcs, transitions).',
    cast: { noah: { preset: 'noah', at: [0, 0, 0] } },
    actions: [
      [0.3, 'noah', 'overlay', 'wave'],
      [0.4, 'noah', 'express', 'happy'],
      [2.4, 'noah', 'moveTo', [[0, 9]], { style: 'walk' }],
      [5.0, 'noah', 'moveTo', [[-6, 9], [-6, -2], [0, -2]], { style: 'walk' }],
      [9.6, 'noah', 'faceTo', 0],
      [10.4, 'noah', 'play', 'jump'],
      [11.8, 'noah', 'play', 'jumpForward'],
      [13.3, 'noah', 'overlay', 'point'],
      [14.9, 'noah', 'overlay', 'cheer'],
      [16.4, 'noah', 'moveTo', [[10, 6], [-10, 6], [0, 0]], { style: 'run' }],
      [21.2, 'noah', 'faceTo', 0],
      [21.6, 'noah', 'play', 'reactShock'],
      [23.2, 'noah', 'overlay', 'shrug'],
      [24.6, 'noah', 'play', 'lookAround'],
      [24.6, 'noah', 'express', 'confused'],
      [27.3, 'noah', 'play', 'turnAround'],
      [28.2, 'noah', 'play', 'turnAround'],
      [29.0, 'noah', 'express', 'neutral'],
    ],
    shots: [
      { t: 0, type: 'static', subject: [0, 0, 0], framing: 'full', az: 0.35, el: 0.12, duration: 2.4, handheld: 0 },
      { t: 2.4, type: 'follow', subject: 'noah', framing: 'wide', az: 1.1, el: 0.15, duration: 8 },
      { t: 10.2, type: 'static', subject: [0, 0, 1.5], framing: 'wide', az: 1.4, el: 0.08, fov: 40, handheld: 0 },
      { t: 13.2, type: 'push', subject: 'noah', framing: 'full', az: 0.5, el: 0.05, duration: 3.2 },
      { t: 16.4, type: 'static', subject: [0, 0, 2], framing: 'extremeWide', az: 0, el: 0.45, fov: 40, handheld: 0, dist: 34 },
      { t: 21.4, type: 'push', subject: 'noah', framing: 'full', az: 0.3, el: 0.05, duration: 5.8 },
      { t: 27.2, type: 'static', subject: 'noah', framing: 'full', az: 0.6, el: 0.1, handheld: 0 },
    ],
    captions: [
      { t: 0.3, w: 'wave', end: 2.2 }, { t: 2.4, w: 'walk + stop', end: 4.9 }, { t: 5.0, w: 'path + turns', end: 10.2 },
      { t: 10.4, w: 'jump', end: 11.7 }, { t: 11.8, w: 'jump forward', end: 13.2 }, { t: 13.3, w: 'point', end: 14.8 },
      { t: 14.9, w: 'cheer', end: 16.3 }, { t: 16.4, w: 'run + banking', end: 21.5 }, { t: 21.6, w: 'shock', end: 23.1 },
      { t: 23.2, w: 'shrug', end: 24.5 }, { t: 24.6, w: 'look around', end: 27.2 }, { t: 27.3, w: 'turn 180°', end: 30 },
    ],
  },

  expressionLab: {
    id: 'expressionLab', title: 'Expression Lab', environment: 'studio', duration: 24,
    description: 'Close-up: each expression blends feature by feature (brows lead, mouth follows), with blinks, saccades, talking and micro-expressions.',
    cast: { leo: { preset: 'leo', at: [0, 0, 0] } },
    actions: [
      ...['happy', 'joy', 'sad', 'surprise', 'angry', 'fear', 'confused', 'disgust', 'smug', 'determined', 'sleepy', 'love', 'shock', 'neutral']
        .map((e, i) => [0.6 + i * 1.55, 'leo', 'express', e]),
      [22.4, 'leo', 'talk', 1.4],
      [22.6, 'leo', 'micro', 'browFlash'],
      [1.0, 'leo', 'lookAt', 'camera'],
    ],
    shots: [{ t: 0, type: 'push', subject: 'leo', framing: 'close', az: 0.12, el: 0.02, duration: 24, push: 0.12, trim: [0, 0], handheld: 0.008 }],
    captions: ['happy', 'joy', 'sad', 'surprise', 'angry', 'fear', 'confused', 'disgust', 'smug', 'determined', 'sleepy', 'love', 'shock', 'neutral + talk'].map((w, i) => ({ t: 0.6 + i * 1.55, w, end: 0.6 + (i + 1) * 1.55 - 0.05 })),
  },

  meadowAlarm: {
    id: 'meadowAlarm', title: 'Meadow Alarm (v1 style)', environment: 'meadow', duration: 10.5,
    description: 'Two friends walk in, freeze, look up at something huge, point, and run away – interaction, look-at, overlap, camera grammar.',
    cast: { noah: { preset: 'noah', at: [-2.2, -11, 0] }, pip: { preset: 'pip', at: [2.2, -11.6, 0] } },
    fx: [['leaves', { center: [0, 7, 0], area: [40, 14, 30], count: 120 }]],
    actions: [
      [0, 'noah', 'moveTo', [[-2.2, 0]], { style: 'walk' }],
      [0.18, 'pip', 'moveTo', [[2.2, -0.4]], { style: 'walk' }],
      [0.3, 'noah', 'lookAt', 'pip'], [0.3, 'noah', 'talk', 1.6], [0.3, 'noah', 'express', 'happy'],
      [0.5, 'pip', 'lookAt', 'noah'], [0.5, 'pip', 'express', 'happy', 0.8],
      [2.9, 'noah', 'lookAt', [6, 30, 44]], [2.95, 'noah', 'express', 'surprise'], [2.95, 'noah', 'play', 'reactShock'],
      [3.12, 'pip', 'lookAt', [6, 30, 44]], [3.15, 'pip', 'express', 'shock'],
      [3.6, 'pip', 'faceTo', [6, 0, 44]],
      [4.1, 'pip', 'overlay', 'pointUp'],
      [4.4, 'noah', 'express', 'fear'],
      [5.4, 'noah', 'lookAt', null], [5.4, 'pip', 'lookAt', null],
      [5.4, 'noah', 'moveTo', [[-9, -12]], { style: 'run' }], [5.4, 'noah', 'overlay', 'panicArms', { hold: 2.2 }],
      [5.6, 'pip', 'moveTo', [[-4, -14]], { style: 'run' }], [5.6, 'pip', 'express', 'fear'],
      [8.3, 'noah', 'faceTo', [-4, 0, -7]], [8.45, 'pip', 'faceTo', [-9, 0, -8]], [8.4, 'noah', 'lookAt', 'pip'], [8.6, 'noah', 'express', 'sad', 0.6], [8.6, 'noah', 'talk', 1.2],
      [8.7, 'pip', 'lookAt', 'noah'], [8.9, 'pip', 'overlay', 'shrug'],
    ],
    shots: [
      { t: 0, type: 'push', subject: [0, 0, -3], framing: 'wide', az: 0.1, el: 0.1, push: 0.3, dist: 24 },
      { t: 2.75, type: 'push', subject: 'noah', framing: 'full', az: 0.3, el: -0.12, push: 0.2 },
      { t: 4.0, type: 'dutchPush', subject: 'pip', framing: 'medium', az: 0.35, el: -0.2, push: 0.12 },
      { t: 5.3, type: 'pull', subject: [-4, 0, -7], framing: 'wide', az: 0.6, el: 0.12, push: -0.2, fov: 45 },
      { t: 8.2, type: 'push', between: ['noah', 'pip'], framing: 'full', az: 0.2, el: 0.06, push: 0.15 },
    ],
    captions: cap('So we were just *walking when the *ground started *shaking... *something *HUGE was *moving! We *ran but *nobody *believed us', 0.2, 2.9),
  },

  cityHello: {
    id: 'cityHello', title: 'City Hello (v3 style)', environment: 'city', duration: 9.5,
    description: 'Kid turns from back to front (anticipated 180°), waves while talking; cut to a sad friend; shrug.',
    cast: { leo: { preset: 'leo', at: [11, 4, Math.PI] }, milo: { preset: 'milo', at: [-10, 2, 0.4] } },
    actions: [
      [0.5, 'leo', 'play', 'turnAround'],
      [1.05, 'leo', 'express', 'happy'], [1.1, 'leo', 'overlay', 'wave'], [1.1, 'leo', 'talk', 2.0],
      [1.2, 'leo', 'lookAt', 'camera'],
      [3.6, 'milo', 'play', 'reactSad'], [3.9, 'milo', 'talk', 1.3, 0.6],
      [5.9, 'leo', 'express', 'confused'], [5.9, 'leo', 'overlay', 'shrug'], [5.9, 'leo', 'talk', 1.2],
      [7.4, 'leo', 'moveTo', [[11, -8]], { style: 'walk' }], [7.4, 'leo', 'lookAt', null], [7.4, 'leo', 'express', 'determined'],
    ],
    shots: [
      { t: 0, type: 'push', subject: 'leo', framing: 'cowboy', az: 0.05, el: 0.02, push: 0.18 },
      { t: 1.0, type: 'push', subject: 'leo', framing: 'cowboy', az: 0.25, el: -0.04, push: 0.14 },
      { t: 3.5, type: 'push', subject: 'milo', framing: 'cowboy', az: -0.15, el: 0.05, push: 0.22 },
      { t: 5.8, type: 'push', subject: 'leo', framing: 'full', az: 0.15, el: 0.0, push: 0.12 },
      { t: 7.3, type: 'pull', subject: 'leo', framing: 'full', az: -0.6, el: 0.1, push: -0.3 },
    ],
    captions: cap('Hey *everyone! I *mean *everyone... except *Milo. He is *sad again. *Why? I *don\'t know. Let\'s *go!', 1.05, 2.6),
  },

  treeVillageChat: {
    id: 'treeVillageChat', title: 'Tree Village Chat (v2 style)', environment: 'treeVillage', duration: 9,
    description: 'Elder explains with beat gestures, kid nods, bursts out laughing and cheers; shot/reverse-shot with over-the-shoulder framing.',
    cast: { elder: { preset: 'elder', at: [-2.6, 3, 0.75] }, buzz: { preset: 'buzz', at: [2.6, 3.4, -0.85], idle: 'idleBouncy' } },
    fx: [['fireflies', { center: [0, 6, 0], radius: 16, count: 140 }]],
    actions: [
      [0, 'elder', 'lookAt', 'buzz'], [0, 'buzz', 'lookAt', 'elder'], [0, 'buzz', 'express', 'happy', 0.6],
      [0.4, 'elder', 'express', 'determined', 0.6], [0.4, 'elder', 'talk', 2.6], [0.4, 'elder', 'overlay', 'talkGesture', { hold: 2.6 }],
      [1.9, 'buzz', 'overlay', 'nod'],
      [3.3, 'buzz', 'play', 'reactLaugh'], [3.4, 'buzz', 'talk', 1.6, 1.3],
      [3.6, 'elder', 'express', 'smug'],
      [5.6, 'buzz', 'overlay', 'cheer'],
      [5.8, 'elder', 'overlay', 'clap', { hold: 1.4 }], [5.8, 'elder', 'express', 'joy', 0.8],
      [7.4, 'buzz', 'play', 'jump'],
    ],
    shots: [
      { t: 0, type: 'crane', subject: [0, 0, 3], framing: 'wide', az: 0.1, el: 0.25, rise: -0.15, push: 0.2 },
      { t: 1.6, type: 'push', subject: 'elder', framing: 'cowboy', az: 0.75, el: 0.04, push: 0.12 },
      { t: 3.2, type: 'push', subject: 'buzz', framing: 'medium', az: -0.6, el: -0.06, push: 0.2 },
      { t: 5.5, type: 'orbit', between: ['elder', 'buzz'], framing: 'full', az: 0, el: 0.05, orbit: 0.3, subject: [0, 0, 3] },
      { t: 7.3, type: 'push', subject: 'buzz', framing: 'full', az: -0.3, el: -0.08, push: 0.1 },
    ],
    captions: cap('Inside our *gigantic tree we have *everything... even a *dragonfly *Lamborghini! *Bro! *Insects!', 0.3, 2.6),
  },

  classroomBoard: {
    id: 'classroomBoard', title: 'Classroom Board (v3 style)', environment: 'classroom', duration: 9,
    description: 'Teacher turns to the board, "writes" LAVA letter by letter, turns back and points; seated students look and react.',
    cast: {
      teacher: { preset: 'teacher', at: [-2, -11.5, 0] },
      leo: { preset: 'leo', at: [0, -1.2, Math.PI], idle: 'sit' },
      milo: { preset: 'milo', at: [-10, -1.2, Math.PI], idle: 'sit' },
    },
    actions: [
      [0, 'leo', 'lookAt', 'teacher'], [0.2, 'milo', 'lookAt', 'teacher'], [0, 'milo', 'express', 'sleepy'],
      [0.5, 'teacher', 'faceTo', Math.PI], [0.5, 'teacher', 'lookAt', [0, 8, -17]],
      [1.1, 'teacher', 'overlay', 'headScratch', { hold: 0.2 }],
      ...'LAVA'.split('').map((_, i) => [1.4 + i * 0.55, null, 'call', (d) => writeBoard(d, 'LAVA'.slice(0, i + 1))]),
      [1.4, 'teacher', 'overlay', 'talkGesture', { hold: 2.1, mask: ['arms'] }],
      [3.8, 'teacher', 'faceTo', 0], [3.9, 'teacher', 'lookAt', 'leo'],
      [4.3, 'teacher', 'overlay', 'point'], [4.3, 'teacher', 'express', 'smug'], [4.3, 'teacher', 'talk', 1.4],
      [4.9, 'leo', 'express', 'surprise'], [5.0, 'leo', 'micro', 'doubleTake'],
      [5.6, 'milo', 'express', 'shock'], [5.6, 'milo', 'lookAt', [0, 8, -17]],
      [6.6, 'leo', 'express', 'joy'], [6.7, 'leo', 'overlay', 'cheer'],
    ],
    shots: [
      { t: 0, type: 'push', subject: [0, 0, -6], framing: 'wide', az: 0, el: 0.18, push: 0.2, dist: 26 },
      { t: 1.3, type: 'push', subject: 'teacher', framing: 'full', az: 0.6, el: 0.02, push: 0.18 },
      { t: 3.7, type: 'push', subject: 'teacher', framing: 'medium', az: 0.25, el: -0.05, push: 0.15 },
      { t: 4.9, type: 'crashZoom', subject: 'leo', framing: 'cowboy', az: Math.PI, el: 0.12, push: 0.45, fovTo: 0.8, duration: 0.6, roll: 0.06 },
      { t: 5.5, type: 'push', subject: 'milo', framing: 'medium', az: Math.PI + 0.2, el: 0.1, push: 0.15 },
      { t: 6.5, type: 'push', subject: 'leo', framing: 'full', az: Math.PI - 0.25, el: 0.15, push: 0.12 },
    ],
    captions: cap('So the *teacher wrote *LAVA on the *board... and *pointed at *ME! The floor is *lava!', 0.3, 2.4),
  },

  grannyLove: {
    id: 'grannyLove', title: 'Granny Love (v3 style)', environment: 'livingRoom', duration: 6.5,
    description: 'Seated granny reacts with love: closed happy eyes, blush, hearts rising; talks to camera.',
    cast: { granny: { preset: 'granny', at: [0.6, -8.7, 0], idle: 'sit' } },
    actions: [
      [0, 'granny', 'lookAt', 'camera'], [0.2, 'granny', 'express', 'happy'],
      [1.6, 'granny', 'express', 'love'], [1.6, null, 'fx', 'hearts', { anchor: 'granny', count: 7, duration: 3 }],
      [3.6, 'granny', 'express', 'happy'], [3.6, 'granny', 'talk', 2.2], [3.7, 'granny', 'overlay', 'nod'],
    ],
    shots: [
      { t: 0, type: 'push', subject: 'granny', framing: 'full', az: 0.3, el: 0.12, push: 0.25 },
      { t: 1.5, type: 'push', subject: 'granny', framing: 'medium', az: 0.15, el: 0.05, push: 0.2 },
      { t: 3.5, type: 'push', subject: 'granny', framing: 'medium', az: -0.15, el: 0.05, push: 0.15 },
    ],
    captions: cap('Grandma *loved it *so *much... she *ordered a baby *Mammoth *online', 0.3, 2.4),
  },
};

/** progressive chalkboard writing (used by classroomBoard) */
function writeBoard(d, text) {
  const b = d.env.board; if (!b) return;
  const c = b.userData.canvas, x = c.getContext('2d');
  x.fillStyle = '#2f7a55'; x.fillRect(0, 0, 700, 384);
  x.fillStyle = '#f4f8f0'; x.font = 'bold 230px sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText(text, 40, 200);
  b.userData.texture.needsUpdate = true;
}
