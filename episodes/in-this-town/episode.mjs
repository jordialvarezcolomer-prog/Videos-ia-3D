/**
 * EPISODE · "In this town, gravity is optional" (74 lines, user's voice, 75.9 s)
 * ---------------------------------------------------------------------------
 * One camera shot per voice line, cut exactly on the line's first word (align.json = forced
 * alignment of the user's audio). Lines shorter than 0.6 s share the next line's shot
 * (measured minimum shot length). The video is split in SEGMENTS, one per set; each segment is
 * an ordinary library scene with local time (tools/episode.mjs renders them and joins them with
 * the voice). Every asset comes from the library (src/library, src/scene).
 */
import { readFileSync } from 'node:fs';
import { roleSpec } from '../../src/brain/themes.js';
import { variant } from '../../src/library/characters.js';
import { FRAMING, SHOT_TYPES, lensFov, lensScale } from '../../src/camera/CameraRig.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
// fixed background track chosen by the user (looped from 0 s, cut dead on the last frame, no fade-out)
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;              // first word of line n
const END = (n) => W.filter((w) => w.line === n).at(-1).end;  // last word of line n

// emphasised caption words (bigger pop) – the nouns/verbs that carry each joke
const EMPH = new Set(['gravity', 'optional', 'floats', 'everyone', 'cows', 'rocks', 'kites', 'seatbelts', 'mattress', 'downtown', 'dogs', 'balloons', 'string', 'bricks', 'marble', 'cars', 'blowers', 'tornado', 'uncles', 'soup', 'bubbles', 'nets', 'nightmare', 'fireflies', 'lightbulbs', 'chairs', 'sneezed', 'ceiling', 'probably', 'anvil', 'anvils', 'lamborghini', 'stairs', 'grandma', 'ground', 'zero', 'pigeon', 'business', 'juice', 'rule', 'never', 'night', 'why', 'sky', 'waiting', 'terrifying', 'clouds', 'dark', 'gigantic']);
const key = (w) => w.toLowerCase().replace(/[^a-z']/g, '');

// ─────────────── cast specs (library presets + theme roles + variants) ───────────────
const DAD = roleSpec('home', 'dad');
const KEVIN = variant('milo', { id: 'kevin', name: 'Kevin', colors: { shirt: 0x3fae5a, sleeve: 0x3fae5a, inner: 0xf3efe6 } });
const GRANDPA = roleSpec('farm', 'grandpa');
const UNCLE = (i) => variant(DAD, { id: 'uncle' + i, name: 'Uncle', colors: { shirt: [0xe94b3c, 0xf3c623, 0x7b4fd6, 0x34bfae, 0xf27b3d, 0x2d63c8][i % 6], sleeve: [0xe94b3c, 0xf3c623, 0x7b4fd6, 0x34bfae, 0xf27b3d, 0x2d63c8][i % 6], pants: [0x34384a, 0x6b4a2a, 0x2b2523][i % 3] } });
const ME = { preset: 'leo' };

/**
 * Segment builder: `shot(n, spec)` cuts at line n; `at(n, dt, who, verb, ...)` acts relative to line n.
 * Times are global (audio) and converted to the segment's local clock on build.
 */
function segment(id, environment, first, last, fill) {
  const S = { id, environment, first, last, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const ctx = {
    S,
    cast: (k, spec) => { S.cast[k] = spec; },
    prop: (k, spec) => { S.props[k] = spec; },
    rope: (r) => S.ropes.push(r),
    at: (n, dt, who, verb, ...args) => S.actions.push([T(n) + dt, who, verb, ...args]),
    t0: (who, verb, ...args) => S.actions.push([-1, who, verb, ...args]), // from the first frame
    shot: (n, spec) => S.shots.push({ line: n, t: T(n), ...spec }),
    // a character that walks into the story later: hidden until line n (+dt), so it never crowds earlier shots
    enter: (n, dt, k, spec) => { S.cast[k] = { ...spec, hidden: true }; S.actions.push([T(n) + dt, k, 'show']); },
  };
  fill(ctx);
  return S;
}

// ─────────────── the town (shared dressing) ───────────────
// dad's anvil boots: anvil s=1.3 is 1.5 studs tall; the boot sits on it, so the whole body is lifted
const ANVIL_LIFT = 1.42;
const anvilBoots = (c, who) => {
  c.prop(who + 'AnL', { type: 'anvil', opts: { s: 1.3 } }); c.prop(who + 'AnR', { type: 'anvil', opts: { s: 1.3 } });
  c.t0(who, 'hold', who + 'AnL', 'footL', [0, -ANVIL_LIFT, -0.1]); c.t0(who, 'hold', who + 'AnR', 'footR', [0, -ANVIL_LIFT, -0.1]);
};

const TOWNSFOLK = (c, { floatAll = true } = {}) => {
  const folk = [['noah', [-4, -2], 3.2], ['pip', [4.5, -6], 5.2], ['milo', [-2.5, -12], 6.5], ['elder', [6, -16], 4], ['teacher', [-6, -20], 7.5], ['buzz', [2, -26], 3.5]];
  for (const [p, at, h] of folk) { c.cast(p, { preset: p, at, heading: 0, float: floatAll ? h : 0 }); c.t0(p, 'express', 'happy', 0.5); }
};

export const SEGMENTS = [
  // ═══ 1–9 · HOOK + "houses tied to rocks" · town, day ═══
  segment('A_town', 'floatTown', 1, 9, (c) => {
    c.cast('me', { ...ME, at: [0, 7], heading: 0 });
    TOWNSFOLK(c);
    c.cast('gran', { preset: 'granny', at: [-7, -6], heading: 0.4, float: 9 });
    c.prop('cowNear', { type: 'cow', at: [-3, 13, -6], ry: 0.9, bob: [0.45, 0.22] });
    c.t0('me', 'lookAt', 'camera'); c.t0('me', 'express', 'neutral');
    c.shot(1, { type: 'push', subject: [0, 30, -45], framing: 'extremeWide', az: 0.12, el: -0.3, push: 0.12, dist: 62 }); // hook: looking UP the street at a floating city
    c.at(2, 0.05, 'me', 'float', 2.4, 0.35); c.at(2, 0.1, 'me', 'micro', 'browFlash');
    c.shot(2, { type: 'push', subject: 'me', framing: 'wide', az: 0.35, el: -0.1, push: 0.1 });
    c.at(3, 0, 'me', 'express', 'smug', 0.7); c.at(3, 0.05, 'me', 'overlay', 'armsCross', { hold: 2.5 });
    c.shot(3, { type: 'push', subject: 'me', framing: 'cowboy', az: 0.3, el: 0.02, push: 0.15 });
    c.at(4, 0, 'me', 'stopOverlay', 'armsCross'); c.at(4, 0, 'me', 'express', 'determined', 0.6);
    c.shot(4, { type: 'push', subject: 'me', framing: 'medium', az: 0.15, el: 0.02, push: 0.15 });
    c.at(5, 0, 'me', 'express', 'joy'); c.at(5, 0.05, 'me', 'overlay', 'cheer');
    for (const p of ['noah', 'pip', 'milo', 'elder', 'teacher', 'buzz', 'gran']) c.at(5, 0.1, p, 'lookAt', 'camera');
    c.at(5, 0.2, 'noah', 'overlay', 'wave'); c.at(5, 0.35, 'pip', 'overlay', 'wave'); c.at(5, 0.5, 'gran', 'overlay', 'wave');
    c.shot(5, { type: 'pull', subject: [0, 6, -10], framing: 'extremeWide', az: -0.2, el: 0.12, push: -0.18, dist: 44 });
    c.shot(6, { type: 'push', subject: 'cowNear', framing: 'full', az: 0.3, el: -0.35, push: 0.2, dist: 10 });
    c.shot(7, { type: 'push', subject: [-20, 2, -3], framing: 'wide', az: 1.0, el: 0.12, push: 0.15, dist: 26 });
    c.shot(8, { type: 'push', subject: [-25, 13, -26], framing: 'wide', az: 0.6, el: -0.35, push: 0.15, dist: 34 });
    c.shot(9, { type: 'push', subject: [-25, 6, -26], framing: 'wide', az: 0.85, el: -0.05, push: 0.12, dist: 36 });
  }),

  // ═══ 10–12 · seatbelt beds · bedroom (living-room set) ═══
  segment('B_bedroom', 'livingRoom', 10, 12, (c) => {
    c.prop('bed', { type: 'bed', at: [-10, 3], opts: { beltY: 2.5 } }); // strapped across the sleeper
    c.prop('bulb1', { type: 'lightBulb', at: [-6, 7, -1] }); c.prop('bulb2', { type: 'lightBulb', at: [-13.5, 8, 0], opts: { seed: 3 } });
    c.cast('me', { ...ME, at: [-10, 5.6], heading: 0 });
    c.t0('me', 'ride', 'bed', [0, 1.45, 2.6]); c.t0('me', 'lie', 1, true); c.t0('me', 'express', 'sleepy');
    c.shot(10, { type: 'push', subject: [-10, -0.5, 3.6], framing: 'full', az: 0.5, el: 0.75, push: 0.12 });
    c.shot(11, { type: 'push', subject: [-10, -1, 3.2], framing: 'medium', az: 0.05, el: 1.25, push: 0.15 });
    c.at(12, 0.0, 'me', 'unride'); c.at(12, 0.05, 'me', 'float', 6, 0.35); c.at(12, 0.4, 'me', 'micro', 'gulp');
    c.shot(12, { type: 'push', subject: [-10, 0, 3], framing: 'wide', az: 0.6, el: 0.12, push: 0.12 });
  }),

  // ═══ 13–25 · downtown, dogs, bricks, leaf blowers · town, day ═══
  segment('C_town', 'floatTown', 13, 25, (c) => {
    c.prop('bedF', { type: 'bed', at: [0, 9, -6], bob: [0.35, 0.25] });
    c.cast('me', { ...ME, at: [0, -3.4], heading: 0 });
    c.t0('me', 'ride', 'bedF', [0, 1.45, 2.6]); c.t0('me', 'lie', 1, true); c.t0('me', 'express', 'sleepy');
    c.at(13, 0.55, 'me', 'micro', 'doubleTake'); c.at(13, 0.6, 'me', 'express', 'shock');
    c.shot(13, { type: 'push', subject: [0, 9, -6], framing: 'full', az: 0.5, el: 0.3, push: 0.12, dist: 17 });
    // dog walk: the dog floats on a leash like a balloon
    c.at(14, -0.02, 'me', 'unride'); c.at(14, -0.02, 'me', 'lie', 0, true); c.at(14, -0.02, 'me', 'float', 0, 0); c.at(14, -0.02, 'me', 'setPosition', -5.5, -9, 0.15);
    c.prop('dogp', { type: 'dog', hidden: true, bob: [0.25, 0.4] });
    c.at(14, -0.02, 'me', 'hold', 'dogp', 'back', [1.6, 3.6, -1.2], [0, 0.3, 0]); c.at(14, -0.02, null, 'propShow', 'dogp');
    c.rope({ a: { who: 'me', slot: 'handR' }, b: { prop: 'dogp', off: [0, 1.15, 0.6] }, sag: 0.03, color: 0xe94b3c, radius: 0.035 });
    c.at(14, 0, 'me', 'lookAt', 'camera'); c.at(14, 0, 'me', 'express', 'smug', 0.6);
    c.shot(14, { type: 'push', subject: 'me', framing: 'full', az: 0.35, el: -0.12, push: 0.12 });
    c.at(15, 0, 'me', 'moveTo', [[-5.5, 8]], { style: 'walk' }); c.at(15, 0, 'me', 'express', 'happy'); c.at(15, 0, 'me', 'lookAt', 'dogp');
    c.shot(15, { type: 'follow', subject: 'me', framing: 'wide', az: 0.75, el: -0.05 });
    c.shot(17, { type: 'follow', subject: 'me', framing: 'full', az: -0.3, el: -0.3 });
    c.at(18, 0, 'me', 'express', 'joy', 0.8); c.at(18, 0.1, 'me', 'lookAt', 'camera');
    c.shot(18, { type: 'follow', subject: 'me', framing: 'full', az: 0.4, el: -0.1 });
    // bricks & marble
    c.enter(19, -0.05, 'noah', { preset: 'noah', at: [5.5, -14], heading: -0.4, float: 0.7 });
    c.prop('brL', { type: 'brick', hidden: true }); c.prop('brR', { type: 'brick', hidden: true });
    c.t0('noah', 'hold', 'brL', 'footL', [0, -0.5, -0.1]); c.t0('noah', 'hold', 'brR', 'footR', [0, -0.5, -0.1]);
    c.shot(19, { type: 'push', subject: 'noah', framing: 'full', az: -0.5, el: 0.22, push: 0.12 });
    c.at(20, 0, null, 'propShow', 'brL'); c.at(20, 0, null, 'propShow', 'brR'); c.at(20, 0.08, 'noah', 'float', 0.5, 0.08); c.at(20, 0.1, 'noah', 'express', 'determined');
    c.shot(20, { type: 'push', subject: 'noah', framing: 'full', az: 0.45, el: 0.04, push: 0.12 });
    c.enter(21, -0.05, 'pip', { preset: 'pip', at: [-3, -20], heading: 0.6, lift: 0.5 });
    c.prop('mbL', { type: 'brick', opts: { marble: true } }); c.prop('mbR', { type: 'brick', opts: { marble: true } });
    c.t0('pip', 'hold', 'mbL', 'footL', [0, -0.5, -0.1]); c.t0('pip', 'hold', 'mbR', 'footR', [0, -0.5, -0.1]);
    c.at(21, 0, 'pip', 'express', 'smug'); c.at(21, 0, 'pip', 'moveTo', [[1.5, -17]], { style: 'walk', speed: 2 }); c.at(21, 0.1, 'pip', 'lookAt', 'camera');
    c.shot(21, { type: 'push', subject: 'pip', framing: 'full', az: 0.55, el: 0.02, push: 0.12 });
    c.at(22, -0.05, 'noah', 'hide'); c.at(22, -0.05, 'pip', 'hide');
    c.prop('carF', { type: 'car', at: [4, 5, -30], ry: 0.5, rz: 3.0, bob: [0.4, 0.2] });
    c.shot(22, { type: 'push', subject: [4, 4, -30], framing: 'wide', az: -0.3, el: -0.08, push: 0.2, dist: 36 });
    // leaf blowers
    c.enter(23, -0.05, 'milo', { preset: 'milo', at: [-2, -22], heading: Math.PI, float: 3 });
    c.prop('lbM', { type: 'leafBlower' }); c.t0('milo', 'hold', 'lbM', 'back', [0, 0, -0.1]);
    c.at(23, -0.05, 'milo', 'moveTo', [[-2, -70]], { style: 'run' }); c.at(23, 0, 'milo', 'express', 'joy');
    c.shot(23, { type: 'follow', subject: 'milo', framing: 'wide', az: Math.PI + 0.9, el: 0.15 });
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2, r = 5 + (i % 2) * 2;
      c.enter(24, -0.25, 'u' + i, { spec: UNCLE(i), at: [Math.cos(a0) * r, -40 + Math.sin(a0) * r], heading: a0, float: 2 + i * 1.3 });
      c.prop('lb' + i, { type: 'leafBlower', opts: { color: [0xf27b3d, 0xf3c623, 0x3fae5a][i % 3] } }); c.t0('u' + i, 'hold', 'lb' + i, 'back', [0, 0, -0.1]);
      const ring = Array.from({ length: 14 }, (_, k) => { const a = a0 + ((k + 1) / 14) * Math.PI * 4; return [+(Math.cos(a) * r).toFixed(2), +(-40 + Math.sin(a) * r).toFixed(2)]; });
      c.at(24, -0.2, 'u' + i, 'moveTo', ring, { style: 'run', speed: 11 }); c.at(24, 0, 'u' + i, 'express', i % 2 ? 'shock' : 'joy');
      c.at(25, 0, 'u' + i, 'float', 4 + i * 1.6, 0.5);
    }
    c.at(24, -0.25, 'milo', 'hide'); c.at(24, -0.25, 'me', 'hide');
    c.shot(24, { type: 'push', subject: [0, 0, -40], framing: 'wide', az: 0.15, el: 0.32, push: 0.15, dist: 34 });
    c.shot(25, { type: 'orbit', subject: [0, 3, -40], framing: 'wide', az: -0.3, el: -0.18, orbit: 0.5, push: 0.05, dist: 30 });
  }),

  // ═══ 26–31 · food · living room table ═══
  segment('D_kitchen', 'livingRoom', 26, 31, (c) => {
    // the room's own table is at [0,-2] (r 2.4, top 2.5): the family stands behind it, facing the camera
    for (let i = 0; i < 5; i++) c.prop('soup' + i, { type: 'soupBubble', at: [-1.8 + i * 0.9, 3.1 + (i % 2) * 0.7, -2.2 + (i % 3) * 0.4], scale: 0.5, opts: { seed: i + 2 }, bob: [0.18, 0.35, i] });
    c.prop('bowl', { type: 'cerealBowl', at: [-1.2, 2.55, -1.2] });
    c.cast('me', { ...ME, at: [-2.8, -4.8], heading: 0.3 });
    c.cast('dad', { spec: DAD, at: [2.8, -4.8], heading: -0.3 });
    c.cast('gran', { preset: 'granny', at: [0, -6.6], heading: 0, float: 1.8 });
    for (const [w, k] of [['me', 'netMe'], ['dad', 'netDad'], ['gran', 'netGran']]) { c.prop(k, { type: 'butterflyNet', hidden: true, opts: { length: 2.2 } }); c.t0(w, 'hold', k, 'handR', [0, -0.1, 0], [Math.PI, 0, 0]); }
    c.t0('me', 'lookAt', 'camera'); c.t0('me', 'express', 'confused');
    c.shot(26, { type: 'push', subject: 'me', framing: 'medium', az: 0.3, el: 0.06, push: 0.15 });
    c.at(27, 0, null, 'propPath', 'soup0', [[0, -1.2, 2.8, -1.2], [1.2, -0.8, 4.4, -1.6]]);
    c.at(27, 0, 'me', 'lookAt', 'soup0');
    c.shot(27, { type: 'push', subject: [-1, 1.2, -1.4], framing: 'medium', az: 0.25, el: 0.1, push: 0.18, dist: 8 });
    c.shot(28, { type: 'push', subject: [0, -0.8, -2], framing: 'medium', az: -0.3, el: 0.05, push: 0.2, dist: 7 });
    for (const w of ['me', 'dad', 'gran']) c.at(29, 0, w, 'express', 'happy');
    c.at(29, 0, 'dad', 'lookAt', 'soup3'); c.at(29, 0, 'gran', 'lookAt', 'soup1'); c.at(29, 0, 'me', 'lookAt', 'soup0');
    c.shot(29, { type: 'push', subject: [0, 0, -4], framing: 'wide', az: 0.1, el: 0.16, push: 0.12, dist: 20 });
    // nets come up during "so we eat" so they are already raised on "butterfly nets" (line 30 lasts 0.5 s)
    for (const [w, k, d] of [['dad', 'netDad', 0.25], ['me', 'netMe', 0.35], ['gran', 'netGran', 0.45]]) { c.at(29, d, null, 'propShow', k); c.at(29, d, w, 'overlay', 'pointUp', { hold: 2.2 }); }
    c.at(30, 0, 'dad', 'express', 'determined');
    c.shot(30, { type: 'push', subject: 'dad', framing: 'wide', az: -0.35, el: 0.05, push: 0.15 });
    c.at(31, -0.02, null, 'propShow', 'netMe', false); c.at(31, -0.02, 'me', 'stopOverlay', 'pointUp');
    c.at(31, 0, 'me', 'lookAt', 'bowl'); c.at(31, 0.05, 'me', 'overlay', 'facepalm'); c.at(31, 0, 'me', 'express', 'sad');
    c.shot(31, { type: 'push', subject: 'me', framing: 'medium', az: 0.15, el: 0.12, push: 0.15 });
  }),

  // ═══ 32–34 · night lights · town, night ═══
  segment('E_night', 'floatTown', 32, 34, (c) => {
    c.S.lighting = 'nightGlow';
    // jars hang under the lamp heads of floatTown (env.lamps): x ±6.2, y 7.8 (lamp on the 0.4 sidewalk), z 10/−10/−30/−50
    for (const [i, [x, z]] of [[-6.2, 10], [6.2, 10], [-6.2, -10], [6.2, -10], [-6.2, -30], [6.2, -30], [-6.2, -50], [6.2, -50]].entries()) c.prop('jar' + i, { type: 'fireflyJar', at: [x, 7.8, z], opts: { seed: i + 3 } });
    c.cast('me', { ...ME, at: [-3, -4], heading: 0.2 }); c.prop('myJar', { type: 'fireflyJar', hidden: true, opts: { h: 0.8 } });
    c.t0('me', 'hold', 'myJar', 'handR', [0, -0.1, 0.05], [Math.PI, 0, 0]); c.t0('me', 'express', 'happy'); c.t0('me', 'lookAt', 'camera');
    c.shot(32, { type: 'push', subject: [-2, 0, -8], framing: 'wide', az: 0.3, el: 0.1, push: 0.15, dist: 18 });
    c.at(33, -0.35, null, 'propShow', 'myJar'); c.at(33, -0.35, 'me', 'overlay', 'pointUp', { hold: 1.9 }); c.at(33, 0.1, 'me', 'lookAt', [-2.4, 7, -2]);
    c.shot(33, { type: 'push', subject: 'me', framing: 'full', az: 0.3, el: -0.15, push: 0.15 });
    for (let i = 0; i < 3; i++) { c.prop('bulbU' + i, { type: 'lightBulb', at: [6.2 - i * 0.3, 7.0, -10 - i * 0.4], opts: { seed: i } }); c.at(34, i * 0.15, null, 'propPath', 'bulbU' + i, [[0, 6.2 - i * 0.3, 7.0, -10 - i * 0.4], [1.3, 5.8 - i * 0.8, 13 + i, -10.5 - i]]); }
    c.at(34, 0, 'me', 'stopOverlay', 'pointUp'); c.at(34, 0, 'me', 'lookAt', [5.5, 11, -8]); c.at(34, 0.1, 'me', 'express', 'confused');
    c.shot(34, { type: 'push', subject: [5.5, 4, -8], framing: 'full', az: -0.45, el: -0.25, push: 0.15 });
  }),

  // ═══ 35–42 · school · classroom (kids face the board at −Z: the camera looks from the board side) ═══
  segment('F_school', 'classroom', 35, 42, (c) => {
    const B = Math.PI; // facing the board
    c.cast('teacher', { preset: 'teacher', at: [-5, -9], heading: 0 });
    c.cast('me', { ...ME, at: [0, -1.5], heading: B, idle: 'sit' });
    c.cast('kevin', { spec: KEVIN, at: [-10, -1.5], heading: B, idle: 'sit' });
    c.cast('pip', { preset: 'pip', at: [10, -1.5], heading: B, idle: 'sit' });
    c.prop('ham', { type: 'hammer' }); c.t0('teacher', 'hold', 'ham', 'handR', [0, -0.1, 0], [Math.PI, 0, 0]);
    c.t0('teacher', 'express', 'determined'); c.t0('teacher', 'lookAt', 'camera'); c.t0('me', 'express', 'neutral');
    c.shot(35, { type: 'push', subject: 'teacher', framing: 'cowboy', az: 0.25, el: 0.02, push: 0.15 });
    // hammering the empty chairs of the middle row
    c.at(36, -0.02, 'teacher', 'setPosition', -1.9, 6, Math.PI / 2); c.at(36, 0, 'teacher', 'play', 'dig'); c.at(36, 0, 'teacher', 'lookAt', null);
    c.shot(36, { type: 'push', subject: [-0.8, 0, 6], framing: 'full', az: 1.0, el: 0.15, push: 0.12 });
    c.at(37, -0.02, 'teacher', 'setPosition', -11.9, 6, Math.PI / 2); c.at(37, 0, 'teacher', 'play', 'dig');
    c.shot(37, { type: 'push', subject: [-10.8, 0, 6], framing: 'full', az: 2.0, el: 0.2, push: 0.12 });
    c.at(38, -0.02, 'teacher', 'play', 'idle'); c.at(38, -0.02, 'teacher', 'setPosition', 5, -10, 0);
    c.at(38, 0, 'kevin', 'express', 'surprise'); c.at(38, 0.6, 'kevin', 'micro', 'wince'); c.at(38, 0.75, 'kevin', 'express', 'shock');
    c.shot(38, { type: 'push', subject: 'kevin', framing: 'medium', az: B + 0.3, el: 0.08, push: 0.18 });
    c.at(39, 0, 'kevin', 'float', 26, 0.13);
    c.shot(39, { type: 'static', subject: [-10, 0, -1.5], framing: 'full', az: B + 0.35, el: -0.12, handheld: 0.02 });
    for (const w of ['me', 'pip']) { c.at(40, 0, w, 'lookAt', [-10, 40, -1.5]); c.at(40, 0.05, w, 'express', 'shock'); }
    c.shot(40, { type: 'push', subject: 'me', framing: 'medium', az: B + 0.2, el: 0.12, push: 0.15 });
    c.at(41, -0.02, 'kevin', 'float', 10, 0); c.at(41, 0, 'kevin', 'express', 'happy'); c.at(41, 0.1, 'kevin', 'lookAt', 'camera'); c.at(41, 0.3, 'kevin', 'overlay', 'wave');
    c.shot(41, { type: 'push', subject: 'kevin', framing: 'full', az: B + 0.3, el: -0.3, push: 0.12 });
    for (const w of ['me', 'pip']) { c.at(42, 0, w, 'overlay', 'wave'); c.at(42, 0, w, 'express', 'happy'); c.at(42, 0, w, 'lookAt', [-10, 14, -1.5]); }
    c.shot(42, { type: 'push', subject: 'me', framing: 'cowboy', az: B + 0.4, el: 0.1, push: 0.12 });
  }),

  // ═══ 43–47 · dad's anvil boots · home ═══
  segment('G_dad', 'livingRoom', 43, 47, (c) => {
    c.cast('dad', { spec: DAD, at: [0, 3], heading: 0, lift: ANVIL_LIFT });
    anvilBoots(c, 'dad');
    c.t0('dad', 'express', 'smug'); c.t0('dad', 'lookAt', 'camera');
    c.at(43, 0.05, 'dad', 'overlay', 'armsCross', { hold: 1.2 });
    c.shot(43, { type: 'push', subject: 'dad', framing: 'cowboy', az: 0.3, el: 0.03, push: 0.12 });
    c.shot(44, { type: 'push', subject: 'dad', framing: 'full', az: -0.3, el: 0.06, push: 0.15 });
    c.at(45, 0, 'dad', 'stopOverlay', 'armsCross');
    c.shot(45, { type: 'push', subject: 'dad', framing: 'medium', az: 0.6, el: 0.12, push: 0.15, offset: [0, -3.6, 0] });
    c.at(46, 0, 'dad', 'moveTo', [[1.2, 4.6]], { style: 'walk', speed: 1.4 });
    c.shot(46, { type: 'push', subject: 'dad', framing: 'full', az: -0.45, el: -0.08, push: 0.12 });
    c.at(47, 0, 'dad', 'micro', 'smirkTwitch'); c.at(47, 0, 'dad', 'lookAt', 'camera');
    c.shot(47, { type: 'push', subject: 'dad', framing: 'medium', az: 0.2, el: 0.02, push: 0.15 });
  }),

  // ═══ 48 · "the Lamborghini of shoes" · showroom (studio) ═══
  segment('H_showroom', 'studio', 48, 48, (c) => {
    c.S.lighting = 'warmInterior';
    c.prop('ped', { type: 'pedestal', at: [0, 0], opts: { r: 2.2 } });
    c.prop('a1', { type: 'anvil', at: [-0.8, 1.25, 0], ry: 0.3, spin: 0.8, opts: { s: 1.2, color: 0xd9b24a } });
    c.prop('a2', { type: 'anvil', at: [0.9, 1.25, 0.2], ry: -0.4, spin: 0.8, opts: { s: 1.2, color: 0xd9b24a } });
    c.S.fx.push(['fireflies', { center: [0, 3, 0], radius: 4, count: 40 }]);
    c.shot(48, { type: 'orbit', subject: [0, -1.2, 0], framing: 'full', az: 0.3, el: 0.12, orbit: 0.6, push: 0.15 });
  }),

  // ═══ 49–53 · stairs + grandma at home ═══
  segment('I_home', 'livingRoom', 49, 53, (c) => {
    c.cast('dad', { spec: DAD, at: [6, 3], heading: Math.PI, lift: ANVIL_LIFT });
    anvilBoots(c, 'dad');
    c.prop('st', { type: 'stairs', at: [6, -0.5] });
    c.t0('dad', 'express', 'sad');
    c.at(49, 0.2, 'dad', 'play', 'headShake');
    c.shot(49, { type: 'push', subject: [6, 0, 0], framing: 'full', az: 1.2, el: 0.08, push: 0.1, dist: 15 });
    c.at(50, 0, null, 'propPath', 'st', [[0, 6, 0, -0.5], [0.25, 6.15, 0, -1.2], [0.5, 5.9, 0, -2.4], [1.0, 6, 0, -4.2]]);
    c.at(50, 0, 'dad', 'express', 'confused');
    c.enter(50, -0.02, 'me', { ...ME, at: [1.5, 5], heading: 0.4 });
    c.at(50, 0, 'me', 'express', 'joy'); c.at(50, 0, 'me', 'lookAt', 'camera'); c.at(50, 0.1, 'me', 'overlay', 'point');
    c.shot(50, { type: 'push', subject: [4.5, 0, 2], framing: 'wide', az: 0.75, el: 0.06, push: 0.12, dist: 19 });
    c.at(51, 0, 'me', 'stopOverlay', 'point'); c.at(51, 0, 'me', 'express', 'smug', 0.7);
    c.shot(51, { type: 'push', subject: 'me', framing: 'medium', az: 0.2, el: 0.02, push: 0.15 });
    c.enter(52, -0.02, 'gran', { preset: 'granny', at: [-4, -3], heading: 0.3, float: 4.5, idle: 'sit' });
    c.at(52, 0, 'gran', 'express', 'happy'); c.at(52, -0.02, 'me', 'hide');
    c.shot(52, { type: 'push', subject: 'gran', framing: 'full', az: 0.4, el: -0.15, push: 0.12 });
    c.at(53, 0, 'gran', 'express', 'joy'); c.at(53, 0, 'gran', 'lookAt', 'camera');
    c.shot(53, { type: 'push', subject: 'gran', framing: 'medium', az: 0.15, el: 0, push: 0.18 });
  }),

  // ═══ 54–58 · business-class pigeon · town, day ═══
  segment('J_pigeon', 'floatTown', 54, 58, (c) => {
    const keys = [];
    for (let k = 0; k <= 12; k++) { const a = -0.6 + k * 0.42, R = 11; keys.push([+(k * 0.5).toFixed(2), +(Math.cos(a) * R).toFixed(2), +(8 + Math.sin(k * 0.8) * 0.6).toFixed(2), +(-14 + Math.sin(a) * R).toFixed(2)]); }
    c.prop('pig', { type: 'pigeon', at: keys[0].slice(1), face: 'path' });
    c.cast('gran', { preset: 'granny', at: [0, 0], heading: 0, idle: 'sit' });
    c.t0('gran', 'ride', 'pig', [0, 4.15, -0.1]); c.t0('gran', 'express', 'smug');
    c.at(54, -0.01, null, 'propPath', 'pig', keys);
    c.cast('me', { ...ME, at: [-1, 2], heading: 0, hidden: true });
    c.shot(54, { type: 'push', subject: [10, 6, -17], framing: 'wide', az: -0.35, el: -0.1, push: 0.1, dist: 24 });
    c.at(55, 0, 'gran', 'express', 'joy'); c.at(55, 0, 'gran', 'lookAt', 'camera');
    c.shot(55, { type: 'follow', subject: 'gran', framing: 'wide', az: 0.6, el: 0.05 });
    c.at(56, 0, 'gran', 'express', 'smug');
    c.shot(56, { type: 'follow', subject: 'gran', framing: 'wide', az: -1.6, el: 0.25 });
    c.at(57, 0, 'gran', 'play', 'nod'); c.at(57, 0, 'gran', 'express', 'happy');
    c.shot(57, { type: 'follow', subject: 'gran', framing: 'wide', az: -2.6, el: 0.15 });
    c.at(58, -0.02, 'me', 'show'); c.at(58, 0, 'me', 'lookAt', 'camera'); c.at(58, 0, 'me', 'express', 'disgust', 0.7); c.at(58, 0.05, 'me', 'overlay', 'armsCross', { hold: 1 });
    c.shot(58, { type: 'push', subject: 'me', framing: 'cowboy', az: 0.3, el: -0.05, push: 0.12 });
  }),

  // ═══ 59–69 · the rule · town, dusk → night ═══
  segment('K_rule', 'floatTown', 59, 69, (c) => {
    c.S.lighting = 'goldenHour';
    c.cast('me', { ...ME, at: [-11.5, 1.4], heading: 0.6 });
    c.t0('me', 'express', 'determined'); c.t0('me', 'lookAt', 'camera');
    c.shot(59, { type: 'push', subject: 'me', framing: 'medium', az: 0.6, el: 0.02, push: 0.12 });
    TOWNSFOLK(c, { floatAll: false });
    for (const p of ['noah', 'pip', 'milo', 'elder', 'teacher', 'buzz']) { c.at(60, 0, p, 'lookAt', 'camera'); c.at(60, 0, p, 'express', 'neutral'); }
    c.at(60, -0.02, 'noah', 'setPosition', -3, 6, 0.2); c.at(60, -0.02, 'pip', 'setPosition', 2.5, 5, -0.2); c.at(60, -0.02, 'milo', 'setPosition', -0.5, 2.5, 0);
    c.at(60, -0.02, 'elder', 'setPosition', 5.5, 7, -0.3); c.at(60, -0.02, 'teacher', 'setPosition', -5.5, 1, 0.3); c.at(60, -0.02, 'buzz', 'setPosition', 1, -0.5, 0);
    c.shot(60, { type: 'push', subject: [0, 0, 3], framing: 'wide', az: 0.05, el: 0.06, push: 0.12, dist: 21 });
    // scissors next to the rope that ties the house to its rock
    c.prop('sc', { type: 'scissors', hidden: true }); c.t0('me', 'hold', 'sc', 'handR', [0, -0.15, 0.1], [Math.PI, 0, 0]);
    c.at(61, -0.02, 'me', 'setPosition', -11.5, 1.4, -2.4); // turns to the rope at the cut c.at(61, -0.02, null, 'propShow', 'sc');
    c.at(61, 0, 'me', 'lookAt', [-13.5, 1.2, -0.8]); c.at(61, 0.05, 'me', 'overlay', 'point', { hold: 1.2 }); c.at(61, 0, 'me', 'express', 'fear');
    c.shot(61, { type: 'push', subject: 'me', framing: 'full', az: 0.5, el: 0.06, push: 0.18 });
    c.at(62, 0, null, 'lighting', 'nightGlow'); c.at(62, 0, 'me', 'stopOverlay', 'point'); c.at(62, 0, null, 'propShow', 'sc', false);
    c.shot(62, { type: 'push', subject: [-15, 2, -14], framing: 'wide', az: 1.0, el: 0.05, push: 0.12, dist: 36 });
    c.at(63, 0, 'elder', 'lookAt', 'camera'); c.at(63, 0, 'elder', 'express', 'angry'); c.at(63, 0.05, 'elder', 'play', 'headShake');
    c.shot(63, { type: 'push', subject: 'elder', framing: 'medium', az: -0.25, el: 0.02, push: 0.15 });
    for (const p of ['noah', 'pip', 'milo', 'teacher']) { c.at(64, 0, p, 'overlay', 'shrug'); c.at(64, 0, p, 'express', 'confused'); }
    c.shot(64, { type: 'push', subject: [-1, 0, 4], framing: 'wide', az: 0.15, el: 0.08, push: 0.12, dist: 17 });
    c.enter(65, -0.02, 'gran', { preset: 'granny', at: [-8, 4], heading: 0.5, float: 3.5 });
    c.at(65, 0, 'gran', 'overlay', 'shrug'); c.at(65, 0, 'gran', 'express', 'confused'); c.at(65, 0, 'gran', 'lookAt', 'camera');
    c.shot(65, { type: 'push', subject: 'gran', framing: 'full', az: 0.3, el: -0.1, push: 0.12 });
    // the bench at the plaza (seat 1.0 high, turned 0.5 rad): three old people staring at the sky
    const bx = Math.cos(0.5), bz = -Math.sin(0.5);
    [['o1', { preset: 'elder' }], ['o2', { spec: GRANDPA }], ['o3', { preset: 'granny' }]].forEach(([k, spec], i) => {
      const s = (i - 1) * 1.6;
      c.cast(k, { ...spec, at: [-9 + s * bx + 0.25 * Math.sin(0.5), -58 + s * bz + 0.25 * Math.cos(0.5)], heading: 0.5, idle: 'sit' });
      c.t0(k, 'lookAt', [-9 + s * bx + 8, 40, -40]); c.t0(k, 'express', 'neutral');
    });
    c.shot(66, { type: 'push', subject: [-9, 0, -57.5], framing: 'wide', az: 0.5, el: 0.1, push: 0.12, dist: 16 });
    c.shot(67, { type: 'push', subject: 'o2', framing: 'medium', az: 0.6, el: -0.05, push: 0.15 });
    c.shot(68, { type: 'push', subject: [-9, 2, -58], framing: 'wide', az: 0.5 + Math.PI, el: 0.02, push: 0.1, dist: 14 });
    c.at(69, 0, 'o1', 'express', 'fear', 0.6);
    c.shot(69, { type: 'dutchPush', subject: 'o1', framing: 'medium', az: 0.55, el: 0.0, push: 0.15 });
  }),

  // ═══ 70–74 · cliffhanger · town, storm (everyone faces −Z, where the thing comes from) ═══
  segment('L_cliff', 'floatTown', 70, 74, (c) => {
    c.S.lighting = 'nightGlow';
    const F = Math.PI;
    c.cast('me', { ...ME, at: [0, 4], heading: F });
    c.cast('pip', { preset: 'pip', at: [3, 5.5], heading: F + 0.3 });
    c.cast('noah', { preset: 'noah', at: [-3, 6], heading: F - 0.3 });
    for (const p of ['me', 'pip', 'noah']) { c.t0(p, 'lookAt', [0, 45, -60]); c.t0(p, 'express', 'fear', 0.8); }
    c.prop('giant', { type: 'giantShadow', at: [0, 70, -150], hidden: true });
    c.shot(70, { type: 'dutchPush', subject: 'me', framing: 'medium', az: F + 0.3, el: -0.1, push: 0.15 });
    c.at(71, 0, null, 'propShow', 'giant'); c.at(71, 0, null, 'propPath', 'giant', [[0, 0, 70, -150], [3.5, 0, 62, -10]]);
    c.shot(71, { type: 'push', subject: [0, 0, 9], framing: 'wide', az: 0.12, el: -0.22, push: 0.1, dist: 14 });
    c.at(72, 0, null, 'lighting', 'storm');
    c.shot(72, { type: 'push', subject: [0, 0, -14], framing: 'extremeWide', az: 0.25, el: 0.25, push: 0.1 });
    for (const p of ['me', 'pip', 'noah']) { c.at(73, 0, p, 'express', 'shock'); c.at(73, 0, p, 'micro', 'doubleTake'); }
    c.at(73, 0.05, 'pip', 'play', 'reactShock'); c.at(73, 0.1, 'noah', 'overlay', 'panicArms');
    c.shot(73, { type: 'push', between: ['noah', 'pip'], framing: 'full', az: F + 0.1, el: -0.2, push: 0.12 });
    c.at(74, 0, 'me', 'express', 'shock'); c.at(74, 0, 'me', 'lookAt', 'camera');
    c.shot(74, { type: 'crashZoom', subject: 'me', framing: 'medium', az: F + 0.15, el: -0.08 });
  }),
];


// ─────────────── camera direction pass (applied to every authored shot) ───────────────
// 1. Calm camera: only 1 shot in 3 moves, and then with a dolly of ≤ 7 %. The other two are locked off
//    or slide sideways very slowly, so each scene breathes and reads.
// 2. Grandeur: in the exteriors the wide shots alternate between "whole town" general views and
//    low-angle (contrapicado) shots, 17°–25° up from near the ground, so towers and floating things loom.
// 3. Nothing cut by the frame: the epic lens (68°) also pulls the camera back (lensScale, see Director).
const LOW_ANGLES = [0.30, 0.38, 0.34, 0.43, 0.27, 0.40]; // rad ≈ 17°–25°
const OPEN = { extremeClose: 'cowboy', close: 'cowboy', medium: 'full', cowboy: 'full' }; // exteriors: never crop a body at the frame edge
const dir = { n: 0, wide: 0, low: 0 };
function direct(S) {
  const ext = S.environment === 'floatTown';
  return S.shots.map((s0) => {
    const s = { ...s0 }, k = dir.n++;
    if (ext && OPEN[s.framing] && !s.between) s.framing = OPEN[s.framing];
    // wide shots of the exteriors alternate: general view (as authored) / low-angle
    if (ext && s.framing === 'wide' && s.type !== 'follow' && !s.between && dir.wide++ % 2 === 1) {
      const el = -LOW_ANGLES[dir.low++ % LOW_ANGLES.length]; s.el = el;
      if (Array.isArray(s.subject)) { // point subject: raise the aim so the camera sits ~1.4 studs above the road looking up
        const d = (s.dist ?? (FRAMING.wide.cover / 2) / Math.tan((lensFov('epic', 'wide') * Math.PI) / 360)) * lensScale('epic');
        const aimY = s.subject[1] + 5 * FRAMING.wide.aim + (s.aimOffset || 0);
        s.aimOffset = (s.aimOffset || 0) + Math.max(0, 1.4 + d * Math.sin(-el) - aimY);
      }
    }
    if (s.type === 'follow') return s; // tracking a mover is not a zoom
    if (s.type === 'crashZoom') return { ...s, type: 'dutchPush', push: 0.07, roll: s.roll ?? 0.08 }; // cliffhanger: no crash zoom either
    if (k % 3 === 0) { // the one moving shot in three: subtle dolly / arc
      const base = s.push ?? SHOT_TYPES[s.type]?.push ?? 0.06;
      s.push = Math.sign(base || 1) * Math.min(Math.abs(base) || 0.06, 0.07);
      if (s.orbit) s.orbit = Math.min(s.orbit, 0.12);
    } else if (s.type === 'dutchPush') { s.push = 0; }
    else if (k % 3 === 1) { Object.assign(s, { type: 'truck', truck: k % 2 ? 0.06 : -0.06, push: 0 }); delete s.orbit; } // slow lateral pan
    else { Object.assign(s, { type: 'static', push: 0 }); delete s.orbit; }                                              // locked off
    return s;
  });
}

/** Build library scene JSONs (local clocks) for every segment, with captions from the real word times. */
export function buildScenes() {
  const out = [];
  Object.assign(dir, { n: 0, wide: 0, low: 0 });
  SEGMENTS.forEach((S, i) => {
    const snap = (t) => Math.round(t * 30) / 30; // segment cuts on the 30 fps frame grid so the joined video never drifts from the voice
    const start = i === 0 ? 0 : snap(T(S.first)), end = i === SEGMENTS.length - 1 ? snap(DURATION + 0.6) : snap(T(SEGMENTS[i + 1].first));
    const loc = (t) => +Math.max(0, t - start).toFixed(3);
    // shots: one per line, lines < 0.6 s merge into the next line's shot (already authored that way when skipped)
    const shots = direct(S).map(({ line, t, ...s }) => ({ ...s, t: loc(t) })).sort((a, b) => a.t - b.t);
    if (shots[0].t > 0) shots[0].t = 0;
    const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : loc(t), ...a]).map((a) => {
      if (a[2] === 'call' && typeof a[3] === 'string' && a[3].startsWith('faceAlongPath:')) return null; // handled by the pigeon's own heading below
      return a;
    }).filter(Boolean);
    const words = W.filter((w) => w.t >= start - 1e-6 && w.t < end - 1e-6);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[,]$/, ''), end: loc(words[k + 1]?.t ?? Math.min(end, w.end + 0.25)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })),
      id: 'itt_' + S.id, title: 'In this town · ' + S.id, description: `lines ${S.first}-${S.last}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props: S.props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}

/** Music cues (tools/audio/score.py): light pizzicato comedy, quiet for sleep and night, dark turn at the rule, hit on "gigantic". */
export const MUSIC = {
  duration: DURATION,
  sections: [
    { t: 0, mood: 'playful' }, { t: T(10), mood: 'night' }, { t: T(13), mood: 'playful2' },
    { t: T(32), mood: 'night' }, { t: T(35), mood: 'playful' }, { t: T(43), mood: 'playful2' }, { t: T(51), mood: 'playful' },
    { t: T(59), mood: 'tension' }, { t: T(70), mood: 'cliff' }, { t: T(74) + 0.05, mood: 'hit' },
  ],
};
