/**
 * EPISODE · "Hive reference" – first 10 s of the reference video v2 (the civilisation inside the giant tree), rebuilt shot by shot.
 * No narration: voice.flac is silence; the captions replicate the reference timing (pop1, one word at a time).
 *  Shots (from the reference, measured on the frames):
 *   S1 0.00–2.60  balcony, a kid seen from behind (left foreground) looking up at the hanging lantern (day)
 *   S2 2.60–4.40  from below, looking up at the skylight, lantern small, two cyan ribbons, bridge across the opening (day)
 *   S3 4.40–6.10  night: slow approach to the stained-glass lantern from below
 *   S4 6.10–8.40  night: looking up at the skylight web, the camera rolls (spiral terraces all round)
 *   S5 8.40–10.5  day: wooden street with big houses, a gnome walking away
 */
import { variant } from '../../src/library/characters.js';

export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = null;
export const DURATION = 10.4;
const WORDS = [['in', 0], ['this', 0.25], ['town', 0.5], ['we', 1.0], ['live', 1.25], ['inside', 1.5], ['tree', 1.75], ["that's", 2.0], ['over', 2.25], ['10,000', 2.5], ['years', 3.5], ['old', 3.75],
  ['our', 4.5], ['entire', 4.75], ['civilization', 5.25], ['built', 6.0], ['inside', 6.5], ['its', 6.75], ['gigantic', 7.0], ['trunk', 7.5], ['have', 8.5], ['hundreds', 8.75], ['of', 9.25], ['wooden', 9.5], ['houses', 9.75]];
const EMPH = new Set(['10,000', 'civilization', 'gigantic', 'hundreds', 'wooden']);
const W = WORDS.map(([w, t], i) => ({ w, t, end: Math.min(WORDS[i + 1]?.[1] ?? DURATION, t + 1.1) }));
const P = Math.PI;
const cam = (from, to, target, tTarget, extra = {}) => ({ type: 'static', framing: 'wide', ease: 'camera', ...extra, from: { pos: from, target }, to: { pos: to, target: tTarget || target } });

const KID = variant('noah', { id: 'kid', name: 'Kid', hair: 'cap', accessories: [], colors: { hair: 0x6a3a18, shirt: 0x22b24a, sleeve: 0x22b24a, cuff: 0x22b24a, inner: 0xf6f0d8, pants: 0x8a5a2a, shoes: 0x4a2d16, belt: undefined, buckle: undefined } });
const GNOME = variant('pip', { id: 'gnome', name: 'Gnome', hair: 'short', accessories: [{ type: 'gnomeHat', color: 0x7a4fd6 }], colors: { hair: 0x3a2412, shirt: 0x7ad03a, sleeve: 0xf27b3d, cuff: 0xf27b3d, inner: undefined, pants: 0x7a4a2a, shoes: 0x3a2412, belt: undefined, buckle: undefined } });
const FOLK = (i) => variant('milo', { id: 'folk' + i, hair: ['short', 'bun', 'messy'][i % 3], accessories: i % 2 ? [{ type: 'gnomeHat', color: [0xd94a8c, 0x3fa7ff, 0xf2a13a][i % 3] }] : [], colors: { shirt: [0x2d63c8, 0xc8312f, 0x3fae5a, 0xf27b3d][i % 4], sleeve: [0xf2c14e, 0x2d63c8, 0xffffff, 0x7b4fd6][i % 4], pants: 0x7a4a2a, shoes: 0x3a2412 } });

const BEE = variant('milo', { id: 'bee', name: 'Bee', hair: 'bun', accessories: [], colors: { hair: 0xf2d870, shirt: 0xf4e08a, sleeve: 0xf4e08a, cuff: 0xf4e08a, inner: undefined, pants: 0x241a12, shoes: 0x241a12, belt: undefined, buckle: undefined }, kit: { stripes: { a: '#f4e08a', b: '#1c1410', n: 5 } } });
const LADY = variant('milo', { id: 'lady', name: 'Lady', hair: 'messy', accessories: [], colors: { hair: 0x3a2412, shirt: 0xa84ad6, sleeve: 0xb868e0, cuff: 0xd9a0f0, inner: undefined, pants: 0x9a40c8, shoes: 0x5a2a7a, belt: undefined, buckle: undefined } });
const SEGS = [
  { id: 'A_day', start: 0, end: 2.6, lighting: 'hiveDay', envParams: { night: false, hero: true },
    cast: { kid: { spec: KID, at: [-40.2, -6.6], heading: P / 2 + 0.15, lift: 98.7, idle: 'idle' } },
    props: { balcony: { type: 'hiveBalcony', at: [-38, 98.5, -9], ry: 0, opts: { r: 12 } } },
    actions: [[0, 'kid', 'lookAt', [0, 104, 0]]],
    // pull-back: starts 3 studs behind the kid and retreats 7 studs while rising a little (the lantern barely changes)
    shots: [{ t: 0.0, ...cam([-43.4, 104.6, -5.4], [-50.6, 106.2, -5.4], [-4, 105, -2], [-4, 106, -2], { fov: 84 }) }] },
  { id: 'A2_up', start: 2.6, end: 4.4, lighting: 'hiveDay', envParams: { night: false }, cast: {}, props: {}, actions: [],
    shots: [{ t: 2.6, ...cam([-34, 8, -30], [-34, 26, -30], [4, 105, 4], [2, 160, 2], { fov: 78 }) }] },
  { id: 'B_night', start: 4.4, end: 8.4, lighting: 'hiveNight', envParams: { night: true }, cast: {}, props: {}, actions: [],
    shots: [
      { t: 4.4, ...cam([-18, 105, 30], [-13, 108, 25], [0, 111, 0], [0, 112, 0], { fov: 70 }) },
      { t: 6.2, ...cam([-37, 162, 26], [-34, 158, 24], [4, 96, -2], [4, 92, -2], { roll: -0.12, fov: 72 }) },
    ] },
  { id: 'C_street', start: 8.4, end: 10.4, lighting: 'hiveDay', envParams: { night: false },
    cast: {
      bee: { spec: BEE, at: [-9, -38], heading: P / 2, idle: 'idle' }, lady: { spec: LADY, at: [-5.5, -38.5], heading: -P / 2 + 0.3, idle: 'idle' },
      gnome: { spec: GNOME, at: [-16, -41], heading: P / 2, idle: 'idle' }, f1: { spec: FOLK(1), at: [-26, -43], heading: -P / 2, idle: 'idle' }, f2: { spec: FOLK(2), at: [-1, -41], heading: P, idle: 'idle' },
    },
    props: {
      h1: { type: 'hiveHouse', at: [-24, 0, -48], ry: 0, opts: { kind: 3, size: 2.6, color: 0xf0c040 } },
      h2: { type: 'hiveHouse', at: [-15, 0, -48], ry: 0, opts: { kind: 2, size: 2.7, color: 0x2fb8b0 } },
      h3: { type: 'hiveHouse', at: [-6, 0, -48], ry: 0, opts: { kind: 1, size: 2.8, color: 0xd9304a } },
      h4: { type: 'hiveHouse', at: [4, 0, -48], ry: 0, opts: { kind: 0, size: 2.9, color: 0x4aa8e8 } },
    },
    actions: [[0, 'gnome', 'moveTo', [[-10, -41]], { style: 'walk' }], [0, 'bee', 'express', 'happy']],
    shots: [{ t: 8.4, ...cam([-16, 4.2, -22], [-19, 4.2, -21], [-8, 7, -44], [-3, 7.5, -45], { fov: 64 }) }] },
];

export function buildScenes() {
  return SEGS.map((S) => {
    const duration = +(S.end - S.start).toFixed(3), loc = (t) => +Math.max(0, t - S.start).toFixed(3);
    const words = W.filter((w) => w.t >= S.start - 1e-6 && w.t < S.end - 1e-6);
    return {
      captionStyle: 'pop1', keepScenery: true, id: 'hv_' + S.id, title: 'Hive · ' + S.id, description: 'reference v2, first 10 s', environment: 'hiveTree', lighting: S.lighting, envParams: S.envParams,
      lines: Array.from({ length: Math.ceil(duration / 0.7) }, (_, i) => ({ line: i + 1, t: +(i * 0.7 - 0.45 + 0.45).toFixed(2) })),
      duration, start: S.start, cast: S.cast, props: S.props, ropes: [], fx: [],
      actions: S.actions.map(([t, ...a]) => [loc(t), ...a]), shots: S.shots.map(({ t, ...s }) => ({ ...s, t: loc(t) })),
      captions: words.map((w) => ({ t: loc(w.t), w: w.w, end: loc(Math.min(w.end, S.end)), emph: EMPH.has(w.w), line: 1 })),
    };
  });
}
