/**
 * THE STYLE – machine-readable rules the brain must obey.
 * ---------------------------------------------------------------------------
 * Every number here comes from the frame-by-frame measurement of the three
 * reference videos (tools/analysis/*, docs/ANALYSIS.md) or from the motion
 * library's documented decisions (docs/MOTION.md). The compiler reads these
 * values; it never invents its own. brain/STYLE.md is the human version.
 */
export const STYLE = {
  format: { width: 1080, height: 1920, pixelRatio: 2, fps: 30, aspect: '9:16' },   // drawn at 2160×3840, delivered at 1080×1920

  pacing: {
    // user's rule (2026-12-27): every shot lasts 1.0–1.5 s (the references averaged 1.8 s, 0.6–2.9 s)
    shotMean: 1.25, shotMin: 1.0, shotMax: 1.5,
    // narration speed used by Captions.fromText (≈ measured caption cadence)
    wordsPerSecond: 2.7,
    beatTail: 0.45,          // breath after the last word before the next beat
    minBeat: 1.5, maxBeat: 6.5,
    sceneTail: 0.7,          // hold after the last beat
    startAt: 0.25,           // first caption: the references start talking immediately (hook)
  },

  camera: {
    // the five balanced moves (camera/moves.js): one per shot, constant speed, fixed lens, never the same twice in a row
    moves: ['dollyIn', 'pullOut', 'truck', 'pedestal', 'follow'],
    change: [0.05, 0.12],              // share of the picture that changes from the first to the last frame of a shot
    ease: 'linear', handheld: 0, roll: 0, zoom: false,
    pedestalPitch: [15, 20],           // degrees looking up
    faceAz: 0.55,                      // |relative azimuth| ≤ this → the face is always readable
    el: { neutral: 0.03, low: -0.14, high: 0.16 },
  },

  framing: {
    establish: 'wide', dialogue: 'medium', listen: 'cowboy', reaction: 'medium',
    action: 'full', emotional: 'medium', punch: 'close', travel: 'full',
  },

  captions: {
    // 'pop1' (reference of the maze video): ONE lower-case word, Baloo 2 ExtraBold, lime-yellow fill, black outline + hard shadow,
    // soft pop (0.86 → slight overshoot → 1 in 0.24 s) at 70 % of the height
    style: 'pop1', fill: '#F4EE1C', stroke: '#0a0804', y: 0.7, pop: 'backOut(1.25)', popDuration: 0.24,
    emphasisMinLength: 7,
  },

  characters: {
    proportions: 'R6 blocks: torso 2×2×1, limbs 1×2×1 (elbows/knees), head ≈1.25',
    outfit: 'max 3 saturated colours + skin; contrasting sleeves or inner panel; shoes darker than pants',
    skin: [0xf2c59b, 0xf6d2b0, 0xf0c296, 0xe0a878, 0xb07a4a, 0x8a5a36],
    face: 'black oval eyes with glint, thick short brows in hair colour, dark-maroon mouth, pink blush for warmth',
  },

  palette: {
    // saturated toy primaries sampled from the references
    primaries: [0xe94b3c, 0x2d63c8, 0xf3c623, 0x3fae5a, 0xd457b8, 0xf27b3d, 0x7b4fd6, 0x34bfae],
    neutrals: [0xffffff, 0xf3efe6, 0x2b2523, 0x34384a],
    rule: 'one dominant hue per character; no haze in the first 180 units (pure colours), characters always the most saturated thing in frame',
  },

  lighting: {
    happy: 'sunny', calm: 'goldenHour', indoor: 'softIndoor', cozy: 'warmInterior', night: 'nightGlow',
  },

  textures: 'subtle PBR surfaces (scene/textures.js): plastic on skin/hair/props, fabric on clothes, real material on sets (turf, soil, wood, asphalt). Never patterned base colours on characters.',

  motion: 'library clips only (library/motions.js) + procedural gait; per-action easing; anticipation → action → overshoot/settle; overlap per body group; never linear keys.',
};
