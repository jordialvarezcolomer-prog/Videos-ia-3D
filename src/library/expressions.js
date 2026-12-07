/**
 * EXPRESSION LIBRARY
 * ---------------------------------------------------------------------------
 * Each expression is a target for the parametric face (rig/Face.js FACE_PARAMS)
 * plus an optional BODY ACCENT (additive pose on head/spine/shoulders) so the
 * face and the body read as one emotion (reference flaw: faces change while
 * the body stays frozen).
 *
 * Observed in the references (decals): neutral smile, big open laugh (v2 rider),
 * shocked "O" with raised brows (v1 runners), sad frown + slumped head (v3 boy),
 * happy closed eyes "^^" (v3 blink), glasses granny smile (v3), angry monster grin.
 * Added for the library: fear, confusion, anger, disgust, smug, determined, sleepy.
 *
 * timing: per-feature lead (s) relative to the cue. Brows lead, the mouth
 * follows ~2 frames later, the body accent arrives last → "successive" read.
 */
export const EXPRESSIONS = {
  neutral: {
    face: {},
    body: {},
    desc: 'Rest face with a faint smile (the default Roblox-style face).',
  },
  happy: {
    face: { smile: 0.75, mouthOpen: 0.15, teeth: 0.3, squint: 0.35, browRaiseL: 0.25, browRaiseR: 0.25, blush: 0.3 },
    body: { 'head.rz': 0.04, 'spine.sy': 1.01 },
    desc: 'Warm smile, cheeks push the lower lid (Duchenne squint).',
  },
  joy: {
    face: { smile: 1, mouthOpen: 0.85, teeth: 1, squint: 0.75, eyeOpenL: 0.55, eyeOpenR: 0.55, browRaiseL: 0.55, browRaiseR: 0.55, blush: 0.55, mouthWidth: 1.15 },
    body: { 'head.rx': -0.18, 'spine.rx': -0.06, 'spine.sy': 1.03 },
    desc: 'Laughing out loud – head tips back (reference: dragonfly rider "bro").',
  },
  sad: {
    face: { smile: -0.7, browAngleL: 0.85, browAngleR: 0.85, browRaiseL: 0.1, browRaiseR: 0.1, eyeOpenL: 0.7, eyeOpenR: 0.7, lookY: -0.45, mouthWidth: 0.8 },
    body: { 'head.rx': 0.28, 'spine.rx': 0.12, 'shoulderL.rz': -0.04, 'shoulderR.rz': -0.04, 'spine.sy': 0.97 },
    desc: 'Frown, worried brows, gaze and head drop, shoulders sink (reference: "except me").',
  },
  surprise: {
    face: { mouthOpen: 0.8, smile: 0, mouthWidth: 0.55, browRaiseL: 1, browRaiseR: 1, eyeOpenL: 1.3, eyeOpenR: 1.3, pupil: 0.75 },
    body: { 'head.rx': -0.12, 'spine.rx': -0.08, 'spine.sy': 1.04 },
    desc: 'O-mouth, brows high, eyes wide, pupils contract; body pulls back (reference: running "O" face).',
  },
  shock: {
    face: { mouthOpen: 1, smile: -0.25, mouthWidth: 0.65, browRaiseL: 1, browRaiseR: 1, browAngleL: 0.4, browAngleR: 0.4, eyeOpenL: 1.35, eyeOpenR: 1.35, pupil: 0.6, teeth: 0.4 },
    body: { 'head.rx': -0.15, 'spine.rx': -0.14, 'spine.sy': 1.05, 'shoulderL.rz': 0.12, 'shoulderR.rz': 0.12 },
    desc: 'Extreme surprise with a hint of fear.',
  },
  angry: {
    face: { browAngleL: -1, browAngleR: -1, browFurrow: 0.9, browRaiseL: -0.4, browRaiseR: -0.4, smile: -0.5, mouthOpen: 0.25, teeth: 1, eyeOpenL: 0.8, eyeOpenR: 0.8, squint: 0.3, mouthWidth: 1.1 },
    body: { 'head.rx': 0.12, 'spine.rx': 0.1, 'spine.sy': 1.02 },
    desc: 'V-brows, gritted teeth, chin down, chest forward.',
  },
  fear: {
    face: { browAngleL: 1, browAngleR: 1, browRaiseL: 0.8, browRaiseR: 0.8, eyeOpenL: 1.3, eyeOpenR: 1.3, pupil: 0.6, mouthOpen: 0.35, smile: -0.6, mouthWidth: 1.2, teeth: 0.8 },
    body: { 'head.rx': 0.06, 'spine.rx': 0.06, 'spine.sy': 0.96, 'shoulderL.rz': -0.05, 'shoulderR.rz': -0.05, 'elbowL.rx': 0.5, 'elbowR.rx': 0.5 },
    desc: 'Inner brows up, eyes wide, mouth stretched sideways, body contracts.',
  },
  confused: {
    face: { browRaiseL: 0.75, browRaiseR: -0.35, browAngleR: -0.4, mouthAsym: 0.7, smile: -0.15, mouthWidth: 0.8, lookX: 0.35, lookY: 0.4, eyeOpenR: 0.85 },
    body: { 'head.rz': 0.16, 'head.ry': 0.1 },
    desc: 'One brow up, lopsided mouth, head tilt, eyes glance up-side.',
  },
  disgust: {
    face: { browAngleL: -0.4, browAngleR: -0.4, browFurrow: 0.6, squint: 0.6, smile: -0.4, mouthAsym: -0.6, mouthWidth: 0.9, eyeOpenL: 0.75, eyeOpenR: 0.75 },
    body: { 'head.rx': -0.06, 'head.ry': -0.2, 'spine.rx': -0.05 },
    desc: 'Nose-wrinkle squint, asymmetric mouth, head turns away.',
  },
  smug: {
    face: { smile: 0.45, mouthAsym: 0.6, eyeOpenL: 0.65, eyeOpenR: 0.75, browRaiseL: 0.35, browRaiseR: 0, squint: 0.2 },
    body: { 'head.rx': -0.08, 'head.rz': -0.08 },
    desc: 'Half-lidded eyes, one-sided smile, chin up.',
  },
  determined: {
    face: { browAngleL: -0.45, browAngleR: -0.45, browFurrow: 0.4, smile: 0.15, mouthWidth: 0.85, squint: 0.25 },
    body: { 'head.rx': 0.06, 'spine.rx': 0.04 },
    desc: 'Focused, slight frown of concentration, closed confident mouth.',
  },
  sleepy: {
    face: { eyeOpenL: 0.3, eyeOpenR: 0.35, browRaiseL: -0.2, browRaiseR: -0.2, mouthOpen: 0.08, smile: 0.05 },
    body: { 'head.rx': 0.2, 'head.rz': 0.08, 'spine.rx': 0.06 },
    desc: 'Heavy lids, everything droops.',
  },
  love: {
    face: { smile: 0.9, squint: 0.9, eyeOpenL: 0.25, eyeOpenR: 0.25, blush: 1, browRaiseL: 0.4, browRaiseR: 0.4, mouthOpen: 0.1 },
    body: { 'head.rz': 0.12, 'spine.sy': 1.02 },
    desc: 'Closed happy eyes "^^", strong blush (reference: grandma with hearts).',
  },
};

/** Micro-expressions: brief overlays (≤ 0.4 s) that sit on top of the current emotion. */
export const MICRO = {
  browFlash:   { dur: 0.35, face: { browRaiseL: 0.7, browRaiseR: 0.7 }, desc: 'Recognition / greeting eyebrow flash.' },
  wince:       { dur: 0.3, face: { squint: 0.8, eyeOpenL: 0.4, eyeOpenR: 0.4, browAngleL: 0.5, browAngleR: 0.5, smile: -0.3 }, desc: 'Pain / cringe.' },
  doubleTake:  { dur: 0.25, face: { eyeOpenL: 1.3, eyeOpenR: 1.3, pupil: 0.7 }, desc: 'Eyes pop open for a split second.' },
  smirkTwitch: { dur: 0.3, face: { mouthAsym: 0.5, smile: 0.3 }, desc: 'One corner of the mouth twitches.' },
  gulp:        { dur: 0.4, face: { mouthOpen: 0.15, smile: -0.2, mouthWidth: 0.7 }, desc: 'Nervous swallow.' },
};

/** Per-feature dynamics used by the FaceAnimator (SecondOrder f/zeta/r). */
export const FEATURE_DYNAMICS = {
  brow:  { f: 4.5, zeta: 0.55, r: 1.2, lead: 0.0 },   // brows lead and pop with slight overshoot
  eye:   { f: 6.0, zeta: 0.8,  r: 0.5, lead: 0.02 },
  look:  { f: 9.0, zeta: 0.9,  r: 0.0, lead: 0.0 },   // saccades are fast
  mouth: { f: 3.6, zeta: 0.7,  r: 0.6, lead: 0.06 },  // mouth arrives ~2 frames after the brows
  other: { f: 3.0, zeta: 0.9,  r: 0.0, lead: 0.08 },
};
export const featureOf = (p) =>
  p.startsWith('brow') ? 'brow' : p.startsWith('eyeOpen') || p === 'squint' || p === 'pupil' ? 'eye'
    : p.startsWith('look') ? 'look' : p.startsWith('mouth') || p === 'smile' || p === 'teeth' ? 'mouth' : 'other';
