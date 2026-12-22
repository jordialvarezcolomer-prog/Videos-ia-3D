/**
 * EPISODE · "Lumengarde — la noche que se apagaron las estrellas" (89 s, sin voz ni subtítulos, solo música) · v2
 * ---------------------------------------------------------------------------
 * Historia 100 % original: en la academia Lumengarde se forman los guardianes de los faros-estrella (magos y hechiceras con
 * varita y escoba). v2: gancho de 10 s (castillo → carrera de aros en escoba → choque de conjuros) y después la historia:
 * carrera, escaleras errantes, bosque de niebla, gran salón con el techo de estrellas, duelo épico contra Umbra y amanecer.
 * Casas: ALBA (sol, ámbar), MAREA (ola, turquesa), COMETA (cometa, violeta), ABETO (abeto, verde).
 */
import { MIRA, MIRA_RACER, TOBI, VEYRA, UMBRA, KESH, BRYN, OLA, studentSpec, riderSpec } from '../../src/library/lumen_cast.js';
import { trackPoint, RINGS } from '../../src/scene/lumen_stadium.js';
import { portraitSpots } from '../../src/scene/lumen_stairs.js';
import { FOREST } from '../../src/scene/lumen_places.js';

export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = 83.6;
export const AUDIO = new URL('./voice.wav', import.meta.url).pathname;
const P = Math.PI, snap = (t) => Math.round(t * 30) / 30;
const STARTS = { H1_castle: 0, H2_sport: 1, H3_duel: 2, H4_hall: 3, B_stadium: 4, C_stairs: 14.4, D_forest: 25.4, E_hall: 35.4, F_duel: 43.4, G_dawn: 75.6, END: 83.6 };
/** the first versions of C/D/E/F were authored on a different clock: their authored start times are kept so their cue times stay valid */
const AUTH = { C_stairs: 25, D_forest: 38, E_hall: 48, F_duel: 57, G_dawn: 84 };

/** the duel's tail is stretched to the narration: she lies there while the shadow wins, then rises, then the light answers.
 *  piecewise-linear map authored time → played time */
const warp = (K) => (t) => { if (t <= K[0][0]) return t; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, b] = K[i - 1], [c, d] = K[i]; return b + (t - a) / (c - a) * (d - b); } return t - K[K.length - 1][0] + K[K.length - 1][1]; };
const WARP = { F_duel: warp([[57, 57], [73.8, 73.8], [75, 78.3], [76.1, 79.7], [77.2, 84.2], [81, 86.9], [83, 88.0], [90, 89.2]]) };

function segment(id, environment, lighting, fill) {
  const ids = Object.keys(STARTS), i = ids.indexOf(id), t0 = STARTS[id], t1 = STARTS[ids[i + 1]];
  const S = { id, environment, lighting, t0, t1, cast: {}, props: {}, actions: [], shots: [], envParams: {} };
  const W = WARP[id], L = (t) => +((W ? W(t) : t) - (AUTH[id] ?? t0)).toFixed(3);
  const c = {
    S, t0, t1, L,
    cast: (k, spec, at, heading = 0, o = {}) => { S.cast[k] = { spec, at, heading, idle: 'idle', ...o }; },
    prop: (k, type, at, opts = {}, o = {}) => { S.props[k] = { type, at, opts, ...o }; },
    at: (t, who, verb, ...a) => S.actions.push([L(t), who, verb, ...a]),
    t0a: (who, verb, ...a) => S.actions.push([0, who, verb, ...a]),
    shot: (t, spec) => S.shots.push({ t: L(t), ...spec }),
    env: (o) => Object.assign(S.envParams, o),
  };
  fill(c); return S;
}
const cam = (from, to, tf, tt, o = {}) => ({ type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target: tf }, to: { pos: to, target: tt || tf }, ...o });
const camL = (from, to, tf, tt, o = {}) => cam(from, to, tf, tt, { ease: 'linear', ...o });
const talk = (c, t, k, d) => c.at(t, k, 'talk', d);
const WAND_REST = [1.2, 0, 0], WAND_FWD = [P, 0, 0];
const easeOut = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);

// ───────────── the race: deterministic paths for the brooms ─────────────
const RACE = { t0: 4, a0: -0.25 };
const SPD = 1.23;   // the race is shorter and faster: it is a quick match
const OMEGA = { mira: (u) => SPD * (u < 5.5 / SPD ? 0.46 : 0.58), kesh: (u) => SPD * (u < 5.5 / SPD ? 0.51 : 0.48), bryn: () => SPD * 0.49, ola: () => SPD * 0.48 };
const LANE = { mira: 0.985, kesh: 1.025, bryn: 0.95, ola: 1.0 };
const A_FIN = 2 * P - 0.35;
const SS = {};
for (const k of Object.keys(OMEGA)) { let a = RACE.a0, fin = null; const arr = []; for (let i = 0; i <= 600; i++) { const u = i * 0.05, w = OMEGA[k](u); if (a >= A_FIN && fin === null) fin = u; const dec = fin === null ? 1 : Math.exp(-(u - fin) * 0.9); a += w * dec * 0.05; arr.push(a); } SS[k] = { arr, fin }; }
// extra riders scattered around the oval (they keep circling): angle = a0 + off + w·u
const HOUSE_LIST = ['alba', 'marea', 'cometa', 'abeto'];
const EX = {}; [[-0.10, 0.55, 0.90], [-0.18, 0.52, 1.06], [-0.28, -0.60, 1.12], [0.12, 0.53, 1.08], [0.26, 0.57, 0.92], [-0.40, -0.58, 0.84], [0.40, 0.51, 0.88], [-0.06, 0.58, 1.09], [0.34, -0.62, 1.14], [-0.5, 0.53, 0.94]].forEach(([off, w, lane], i) => { EX['x' + i] = { off, w: w * SPD, lane, house: HOUSE_LIST[(i + 1) % 4], i }; });
const ang = (k, u) => { const i = Math.max(0, Math.min(599, Math.floor(u / 0.05))), f = u / 0.05 - i; return SS[k].arr[i] * (1 - f) + SS[k].arr[i + 1] * f; };
const weave = (k, u) => { const h = (k.charCodeAt(0) + (k.charCodeAt(1) || 0) * 3) % 7; return { lane: 0.035 * Math.sin(u * 1.35 + h), up: 3.2 * Math.sin(u * 1.1 + h * 1.7) + 1.5 * Math.sin(u * 2.3 + h) }; };
const pos = (k, u) => { const w = weave(k, u); if (EX[k]) { const e = EX[k], p = trackPoint(RACE.a0 + e.off + e.w * u + 0.2 * Math.sin(0.8 * u + e.i), e.lane + w.lane * 1.6); return [p[0], p[1] + 0.2 + w.up * 1.3, p[2]]; } const a = ang(k, u), p = trackPoint(a, LANE[k] + w.lane); return [p[0], p[1] + (k === 'mira' ? 0.4 : 0) + w.up * 0.9, p[2]]; };
const tan = (k, u) => { const a = pos(k, u), b = pos(k, u + 0.08), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); };
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
const side = (T) => [-T[2], 0, T[0]];
// the knock: at UF a rider is blasted off her broom and falls to the turf (the broom flies on without her)
const UF = 8.3, FALL_K = 'x8', G_FALL = 46;
const fallPos = (u) => { const p0 = pos(FALL_K, UF), T = tan(FALL_K, UF), N = side(T), t = Math.max(0, u - UF), run = 9 * (1 - Math.exp(-1.6 * t)) / 1.6 * 1.6, kick = -8 * t, y = Math.max(0.15, p0[1] - 0.4 + 8 * t - 0.5 * G_FALL * t * t); return [p0[0] + T[0] * run + N[0] * kick, y, p0[2] + T[2] * run + N[2] * kick]; };
const T_LAND = (() => { for (let t = 0.3; t < 4; t += 0.02) if (fallPos(UF + t)[1] <= 0.16) return t; return 1.2; })();
const T_FIN = RACE.t0 + SS.mira.fin;
const passTime = (k, a) => { for (let u = 0; u < 30; u += 0.02) if (ang(k, u) >= a) return RACE.t0 + u; return RACE.t0 + 30; };
const inEllipse = (v) => (v[0] / 132) ** 2 + (v[2] / 82) ** 2;
const orbPos = (u, a0 = 1.2) => { const a = a0 + 0.95 * u, p = trackPoint(a, 0.9); return [p[0], p[1] + 5 + Math.sin(u * 2.6) * 2.2, p[2]]; };
// FAR cameras (the whole pack in perspective): all positions are tied to the same race clock as the brooms
const mkRace = (uOff = 0, tBase = RACE.t0) => {
  const Uo = (t) => t - tBase + uOff;
  const inward = (p, d, h) => { const T = [0, 0, 1], c1 = [p[0] * (1 - d / 100), 0, p[2] * (1 - d / 100)]; return [c1[0], p[1] + h, c1[2]]; };
  const farSide = (k, t0, t1, { d = 58, h = 26, fov = 58 } = {}) => { const um = Uo((t0 + t1) / 2), p = pos(k, um), T = tan(k, um), N = side(T), c1 = add(p, N, d), c2 = add(p, N, -d), cc = inEllipse(c1) < inEllipse(c2) ? c1 : c2, a = pos(k, Uo(t0)), b = pos(k, Uo(t1)); return cam([cc[0], p[1] + h, cc[2]], [cc[0] + (b[0] - a[0]) * 0.02, p[1] + h + 1, cc[2] + (b[2] - a[2]) * 0.02], [a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], { fov, ease: 'linear' }); };
  const farBack = (k, t0, t1, { d = 30, h = 12, s = 4, look = 20, fov = 60 } = {}) => { const mk = (t) => { const u = Uo(t), p = pos(k, u), T = tan(k, u), N = side(T), c0 = add(add(p, T, -d), N, s); return [[c0[0], p[1] + h, c0[2]], add(p, T, look)]; }; const a = mk(t0), b = mk(t1); return camL(a[0], b[0], [a[1][0], a[1][1] + 1, a[1][2]], [b[1][0], b[1][1] + 1, b[1][2]], { fov }); };
  const ringFar = (i, { dist = 38, s = 12, lift = -1, fov = 58 } = {}) => { const r = RINGS[i], p = r.pos, T = r.dir, N = side(T), ca = add(add(p, T, dist), N, s), cb = add(add(p, T, dist), N, -s), c0 = inEllipse(ca) < inEllipse(cb) ? ca : cb; return cam([c0[0], p[1] + lift + 6, c0[2]], [c0[0] - T[0] * 2, p[1] + lift + 7, c0[2] - T[2] * 2], [p[0], p[1], p[2]], [p[0], p[1], p[2]], { fov }); };
  /** a high camera on the opposite stand that pans with a rider */
  const hiWide = (k, t0, t1, { h = 46, back = 70, fov = 60 } = {}) => { const um = Uo((t0 + t1) / 2), p = pos(k, um), c = [p[0] * 0.3, h, p[2] * 0.3], a = pos(k, Uo(t0)), b = pos(k, Uo(t1)); return cam(c, c, [a[0], a[1], a[2]], [b[0], b[1], b[2]], { fov, ease: 'linear' }); };
  /** a camera that follows the ball from inside the oval */
  const ballCam = (t0, t1, { h = 30, k = 0.35, fov = 58 } = {}) => { const a = ballAt(t0), b = ballAt(t1), m = ballAt((t0 + t1) / 2), c = [m[0] * k, h, m[2] * k]; return cam(c, c, a, b, { fov, ease: 'linear' }); };
  /** low camera on the turf that pans with a rider */
  const lowPan = (k, t0, t1, { f = 0.55, h = 4, fov = 62 } = {}) => { const a = pos(k, Uo(t0)), b = pos(k, Uo(t1)), m = pos(k, Uo((t0 + t1) / 2)), c = [m[0] * f, h, m[2] * f]; return cam(c, c, a, b, { fov, ease: 'linear' }); };
  /** from the stands, high above the crowd, looking down at the pack */
  const standView = (k, t0, t1, { f = 1.16, up = 15, fov = 58 } = {}) => { const a = pos(k, Uo(t0)), b = pos(k, Uo(t1)), m = pos(k, Uo((t0 + t1) / 2)), c = [m[0] * f, m[1] + up, m[2] * f]; return cam(c, c, a, b, { fov, ease: 'linear' }); };
  return { farSide, farBack, ringFar, hiWide, ballCam, lowPan, standView, Uo };
};
let ballTimeline = [], ballAt = () => [0, 10, 0];
const BROOMS = { mira: ['alba', 0xffd56a, MIRA_RACER], kesh: ['marea', 0x6fe8f0, KESH], bryn: ['cometa', 0xc9a8ff, BRYN], ola: ['abeto', 0x9be8a0, OLA] };
const BCOL = { alba: 0xffd56a, marea: 0x6fe8f0, cometa: 0xc9a8ff, abeto: 0x9be8a0 };
/** the pack of riders on brooms (4 named + 10 extras) and the glowing orb that circles the track; `uOff` shifts the race clock */
function addRiders(c, uOff = 0, tRace = RACE.t0, { extras = 10 } = {}) {
  const all = [...Object.keys(BROOMS).map((k) => [k, ...BROOMS[k]]), ...Object.keys(EX).slice(0, extras).map((k) => [k, EX[k].house, BCOL[EX[k].house], riderSpec(EX[k].house, EX[k].i)])];
  all.forEach(([k, house, col, spec], i) => {
    const u0 = tRace > c.t0 ? 0 : (c.t0 - tRace) + uOff, p0 = pos(k, u0), T0 = tan(k, u0);
    c.prop('g_' + k, 'lumenBroom', [p0[0], p0[1], p0[2]], { size: 1.25, color: col, accent: 0xffffff, seed: i + 1 }, { face: 'path', ry: Math.atan2(T0[0], T0[2]) });
    c.cast(k, spec, [p0[0], p0[2]], Math.atan2(T0[0], T0[2]), { idle: 'broomSit' });
    c.t0a(k, 'ride', 'g_' + k, [0, -0.3, -0.7]); c.t0a(k, 'play', 'broomSit', { blend: 0 });
    const keys = [[0, ...pos(k, u0)]]; for (let t = c.t0 + 0.2; t <= c.t1 + 0.01; t += 0.2) keys.push([+(t - c.t0).toFixed(3), ...(t < tRace ? pos(k, u0) : pos(k, (t - tRace) + uOff))]);
    c.at(c.t0, null, 'propPath', 'g_' + k, keys);
  });
  c.t0a('mira', 'express', 'determined'); c.t0a('kesh', 'express', 'smug'); c.t0a('bryn', 'express', 'determined'); c.t0a('ola', 'express', 'neutral');
  // the game ball: a little match. Riders pass it (arcs), then somebody SHOOTS it through a ring, a team-mate catches it on the far side
  const ids = all.map((r) => r[0]), u0g = tRace > c.t0 ? 0 : (c.t0 - tRace) + uOff, riderAt = (k, t) => (t < tRace ? pos(k, u0g) : pos(k, (t - tRace) + uOff));
  const rAt = (k, t) => { const p = riderAt(k, t), T = tan(k, Math.max(0, (t < tRace ? u0g : (t - tRace) + uOff))); return [p[0] + T[0] * 2.4, p[1] + 1.9, p[2] + T[2] * 2.4]; };
  ballTimeline = []; { const order = ['mira', 'x0', 'kesh', 'x3', 'bryn', 'x1', 'ola', 'x7', 'x4', 'mira', 'x6', 'kesh', 'x9', 'bryn', 'mira', 'x3', 'ola', 'x1'].filter((k) => ids.includes(k)); let t = c.t0, hold = order[0], n = 0;
    const near = (pt) => RINGS.map((r, i) => [Math.hypot(r.pos[0] - pt[0], r.pos[1] - pt[1], r.pos[2] - pt[2]), i]).sort((x, y) => x[0] - y[0])[0];
    while (t < c.t1 + 0.5 && n < 60) { n++; const next = order[n % order.length]; const hp = rAt(hold, t); ballTimeline.push({ t0: t, t1: t + 0.3, kind: 'hold', k: hold }); t += 0.3;
      if (n % 3 === 0) { // shot at the nearest ring and a catch behind it
        const [d, ri] = near(rAt(hold, t)), R = RINGS[ri], dur = Math.min(1.5, Math.max(0.7, d / 34)), exit = add(R.pos, R.dir, 7), cdur = 0.7;
        ballTimeline.push({ t0: t, t1: t + dur, kind: 'ring', from: hold, ring: ri, via: R.pos, exit }); t += dur;
        ballTimeline.push({ t0: t, t1: t + cdur, kind: 'catch', exit, to: next }); t += cdur; hold = next;
      } else { const dist = Math.hypot(...rAt(hold, t).map((v, i) => v - rAt(next, t + 0.8)[i])), dur = Math.min(1.3, Math.max(0.55, dist / 36)); ballTimeline.push({ t0: t, t1: t + dur, kind: 'pass', from: hold, to: next }); t += dur; hold = next; } } }
  ballAt = (t) => { const e = ballTimeline.find((x) => t >= x.t0 && t < x.t1) || ballTimeline[ballTimeline.length - 1], u = Math.min(1, Math.max(0, (t - e.t0) / (e.t1 - e.t0 || 1)));
    if (e.kind === 'hold') return rAt(e.k, t);
    if (e.kind === 'pass') { const a = rAt(e.from, e.t0), b = rAt(e.to, e.t1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 4.5, a[2] + (b[2] - a[2]) * u]; }
    if (e.kind === 'ring') { const a = rAt(e.from, e.t0); if (u < 0.78) { const w = u / 0.78; return [a[0] + (e.via[0] - a[0]) * w, a[1] + (e.via[1] - a[1]) * w + Math.sin(w * Math.PI) * 2.5, a[2] + (e.via[2] - a[2]) * w]; } const w = (u - 0.78) / 0.22; return [e.via[0] + (e.exit[0] - e.via[0]) * w, e.via[1] + (e.exit[1] - e.via[1]) * w, e.via[2] + (e.exit[2] - e.via[2]) * w]; }
    const b = rAt(e.to, e.t1); return [e.exit[0] + (b[0] - e.exit[0]) * u, e.exit[1] + (b[1] - e.exit[1]) * u + Math.sin(u * Math.PI) * 3, e.exit[2] + (b[2] - e.exit[2]) * u]; };
  const bk = []; for (let t = c.t0; t <= c.t1 + 0.01; t += 0.1) bk.push([+(t - c.t0).toFixed(3), ...ballAt(t)]);
  c.prop('ball', 'playBall', [bk[0][1], bk[0][2], bk[0][3]], { radius: 1.2 }); c.at(c.t0, null, 'propPath', 'ball', bk);
}

// ───────────── the duel stage: shared by the hook glimpse and the real duel ─────────────
const MT = [-5.6, 4.75, 0.9], UT = [5.7, 5.3, 0.9];       // wand tips of Mira (−X) and Umbra (+X)
function duelCast(c, { mass = true, massStart = -1, reach = 1.2 } = {}) {
  c.cast('mira', MIRA, [-10, 0], P / 2, { idle: 'idle' }); c.cast('umb', UMBRA, [10, 0], -P / 2, { idle: 'idle' });
  c.cast('tobi', TOBI, [-17, 7], P / 2, { idle: 'idle' }); c.cast('veyra', VEYRA, [-30, -9], P / 2, { idle: 'idle' });
  [['alba', 0, -33, -15], ['marea', 1, -27, -17.5], ['cometa', 2, -36, -9], ['abeto', 3, -34, -3], ['alba', 4, -26, -5], ['marea', 5, -30, -19.5]].forEach(([h, i, x, z], k) => { c.cast('s' + k, studentSpec(h, i + 1), [x, z], P / 2 - 0.3, { idle: 'idle' }); c.t0a('s' + k, 'express', 'fear'); });
  for (const [who, key, color, ch0, ch1] of [['mira', 'wM', 0xffe0a0, 1e9, 1e9 + 1], ['umb', 'wU', 0xa07bff, 1e9, 1e9 + 1], ['tobi', 'wT', 0x9fe8ff, 1e9, 1e9 + 1], ['veyra', 'wV', 0xcfd8ff, 1e9, 1e9 + 1]]) { c.prop(key, 'lumenWand', [0, 0, 0], { color, chargeAt: ch0, chargeEnd: ch1, glow: 1 }); c.t0a(who, 'hold', key, 'handR', [0, 0.05, 0.15], WAND_REST); }
  c.t0a('mira', 'express', 'determined'); c.t0a('tobi', 'express', 'fear'); c.t0a('veyra', 'express', 'determined'); c.t0a('umb', 'express', 'smug');
  // everybody is a wizard with a wand: the students and Orvan hold theirs towards the dome and keep the shield up
  [0xffd56a, 0x9fe8ff, 0xc9a8ff, 0x9be8a0, 0xffd56a, 0x9fe8ff].forEach((col, k) => { c.prop('wS' + k, 'lumenWand', [0, 0, 0], { color: col, glow: 0.8 }); c.t0a('s' + k, 'hold', 'wS' + k, 'handR', [0, 0.45, 0], WAND_FWD); c.t0a('s' + k, 'play', 'castFwd', { blend: 0 }); });
  c.t0a('veyra', 'hold', 'wV', 'handR', [0, 0.45, 0], WAND_FWD); c.t0a('veyra', 'play', 'castFwd', { blend: 0 });
  if (mass) c.prop('umbraMass', 'umbra', [22, 1, -4], { size: 13, start: c.L(massStart), grow: 2.6, tendrils: 18, endAt: 1e9, reach });
}
const aimBoth = (c, t) => { c.at(t, 'umb', 'hold', 'wU', 'handR', [0, 0.45, 0], WAND_FWD); c.at(t, 'mira', 'hold', 'wM', 'handR', [0, 0.45, 0], WAND_FWD); };
const pointLoop = () => {};

// ═════════════════════════════════ SEGMENTS ═════════════════════════════════
export const SEGMENTS = [
  // ═══ HOOK 1 · 0–1 s · el baluarte de Lumengarde, plano lejano en perspectiva ═══
  segment('H1_castle', 'lumenCitadel', 'cragDay', (c) => {
    c.shot(0, cam([-430, 175, 540], [-420, 177, 530], [0, 205, 0], [2, 206, 0], { ease: 'linear', fov: 38 }));
  }),

  // ═══ HOOK 2 · 1–2 s · el juego de las escobas: muchos jinetes, la pelota y los aros ═══
  segment('H2_sport', 'lumenStadium', 'stadiumDusk', (c) => {
    c.env({ cheerAt: 0, cheerEnd: 99 });
    addRiders(c, 1.2, c.t0, { extras: 10 });
    const m0 = pos('mira', 1.2), m1 = pos('mira', 2.2), c1 = [m0[0] * 0.1 - 20, 62, m0[2] * 0.1 + 100];
    c.shot(c.t0, cam(c1, [c1[0] + 2, c1[1] + 0.5, c1[2]], [m0[0], 14, m0[2]], [m1[0], 14, m1[2]], { fov: 62, ease: 'linear' }));
  }),

  // ═══ HOOK 3 · 2–3 s · el enfrentamiento: los dos poderes chocan, en perspectiva ═══
  segment('H3_duel', 'lumenTerrace', 'duelNight', (c) => {
    c.env({ snuffAt: 0, snuffEnd: 0.5 });
    duelCast(c, { massStart: -2, reach: 0.85 });
    const t = c.t0, mid = [-1.2, 5.0, 0.9];
    aimBoth(c, t - 0.05); c.t0a('mira', 'play', 'castFwd', { blend: 0 }); c.t0a('umb', 'play', 'castFwd', { blend: 0 });
    c.t0a('mira', 'express', 'angry'); c.t0a('umb', 'express', 'angry');
    c.prop('bM', 'lightBeam', [0, 0, 0], { from: MT, to: mid, radius: 0.55, color: 0xffcf6a, core: 0xfff4d0, start: 0, end: 99 });
    c.prop('bU', 'lightBeam', [0, 0, 0], { from: UT, to: mid, radius: 0.7, color: 0x9a6bff, core: 0xe6d8ff, start: 0, end: 99 });
    c.prop('sM', 'sigil', [MT[0] + 1.6, 4.8, 0.9], { radius: 3.6, color: 0xffd56a, start: 0, end: 99, facing: [1, 0, 0] }); c.prop('sU', 'sigil', [UT[0] - 1.6, 5.3, 0.9], { radius: 4.2, color: 0xa070ff, start: 0, end: 99, facing: [-1, 0, 0] });
    c.prop('ring', 'shockRing', [mid[0], 0, mid[2]], { at: 0.1, radius: 20, count: 3, gap: 0.3, color: 0xffe9b0 });
    c.prop('arcs', 'boltArc', [0, 0, 0], { from: mid, to: [-3, 0.3, 5], start: 0, end: 99, color: 0xffe0a0, jag: 1.0 }); c.prop('arcs2', 'boltArc', [0, 0, 0], { from: mid, to: [3.5, 0.3, -3], start: 0, end: 99, color: 0xb08cff, jag: 1.0 });
    c.shot(t, cam([-5, 8.5, 64], [-3, 8.2, 61], [-1, 5, 0.9], [-1, 5, 0.9], { fov: 50 }));
  }),

  // ═══ HOOK 4 · 3–4 s · el gran salón con todos en las mesas ═══
  segment('H4_hall', 'lumenHall', 'candleHall', (c) => {
    c.cast('veyra', VEYRA, [0, -151], 0, { lift: 3.2, idle: 'idle' }); c.prop('wV', 'lumenWand', [0, 0, 0], { color: 0xcfd8ff, glow: 0.8 }); c.t0a('veyra', 'hold', 'wV', 'handR', [0, 0.05, 0.15], WAND_REST);
    c.shot(c.t0, cam([0, 17, 42], [0, 19, 36], [0, 22, -100], [0, 24, -100], { ease: 'linear', fov: 66 }));
  }),

  // ═══ 11.5–24.5 · LA CARRERA DE LOS AROS: todo desde lejos, cámaras combinadas ═══
  segment('B_stadium', 'lumenStadium', 'stadiumDusk', (c) => {
    const R = mkRace(0), T = c.t0;
    c.env({ cheerAt: c.L(T_FIN - 1.2), cheerEnd: 99 });
    addRiders(c, 0, RACE.t0, { extras: 10 });
    const pr = RINGS.map((r, i) => [passTime('mira', r.a), i]).filter(([t]) => t > T + 0.8 && t < T_FIN + 0.5);
    // the knock: a rival blasts x8 off her broom; she tumbles down to the turf while her broom flies on
    const tK = RACE.t0 + UF, tL = tK + T_LAND, p0 = pos(FALL_K, UF), cul = ['kesh', 'x3', 'x0', 'x6'].map((k) => [Math.hypot(...pos(k, UF).map((v, i) => v - p0[i])), k]).sort((x, y) => x[0] - y[0])[0][1], pc = pos(cul, UF);
    c.prop('fallp', 'playBall', [p0[0], p0[1] - 0.4, p0[2]], { radius: 0.05 });
    c.at(tK, null, 'propPath', 'fallp', Array.from({ length: Math.ceil((T_LAND + 0.4) / 0.05) + 1 }, (_, i) => [+(i * 0.05).toFixed(3), ...fallPos(UF + i * 0.05)]));
    c.at(tK, FALL_K, 'ride', 'fallp', [0, 0, 0]); c.at(tK, FALL_K, 'play', 'panicArms', { blend: 0.08 }); c.at(tK, FALL_K, 'express', 'shock');
    c.at(tL - 0.1, FALL_K, 'play', 'fallSit', { blend: 0.06 }); c.at(tK, cul, 'express', 'angry'); c.at(tK + 0.5, cul, 'express', 'smug');
    c.prop('knockBolt', 'boltArc', [0, 0, 0], { from: [pc[0], pc[1] + 2.2, pc[2]], to: [p0[0], p0[1] + 1.4, p0[2]], start: c.L(tK - 0.12), end: c.L(tK + 0.12), color: 0xd9b8ff, jag: 1.2, width: 0.3 });
    c.prop('knockSparks', 'debris', [0, 0, 0], { center: [p0[0], p0[1] + 1, p0[2]], count: 40, spread: 9, up: 6, start: c.L(tK), size: 0.35, color: 0xd9b8ff, glow: 1, life: 1.1, ground: 0 });
    const names = ['mira', 'kesh', 'bryn', 'ola', 'x0', 'x3', 'x6', 'x1', 'x9', 'x7'];
    // cut every ~1.2 s, alternating many far camera types; ring cameras are timed to Mira passing a ring; the knock gets its own three shots
    let t = T, n = 0, knock = false;
    while (t < c.t1 - 0.5) {
      const nr = pr.find(([pt]) => pt - 0.7 >= t - 0.1), rs = nr ? nr[0] - 0.7 : Infinity;
      let spec, d = 1.2;
      if (!knock && t >= tK - 0.65) {
        knock = true;
        const N = side(tan(FALL_K, UF)), cc = add(p0, N, 34), cc2 = add(p0, N, -34), cam1 = inEllipse(cc) < inEllipse(cc2) ? cc : cc2, A1 = fallPos(UF + 0.1), A2 = fallPos(UF + 1.0), Lp = fallPos(UF + T_LAND), li = [Lp[0] * 0.78, 6, Lp[2] * 0.78];
        c.shot(tK - 0.65, R.farSide(FALL_K, tK - 0.65, tK + 0.15, { d: 40, h: 14, fov: 54 }));
        c.shot(tK + 0.15, cam([cam1[0], p0[1] + 12, cam1[2]], [cam1[0], p0[1] + 12, cam1[2]], A1, A2, { fov: 52, ease: 'linear' }));
        c.shot(tK + 0.95, cam(li, li, [Lp[0], Lp[1] + 1.8, Lp[2]], [Lp[0], Lp[1] + 1.8, Lp[2]], { fov: 46, ease: 'linear' }));
        t = Math.max(tL + 0.55, tK + 1.8); n++; continue;
      }
      if (nr && rs - t < 0.45) { t = rs; d = 1.3; spec = R.ringFar(nr[1], { dist: 50 + (n % 3) * 4, s: 14 * (n % 2 ? -1 : 1), lift: -1 }); }
      else {
        if (nr && rs - t < 1.8) d = rs - t; d = Math.min(d, c.t1 - t); if (d < 0.4) d = Math.min(1.2, c.t1 - t);
        const k = names[(n * 3 + 1) % names.length], sg = n % 2 ? 1 : -1;
        const kinds = t > T_FIN + 0.2
          ? [() => R.hiWide('mira', t, t + d, { h: 30, back: 26, fov: 58 }), () => R.standView('mira', t, t + d, { fov: 54 }), () => R.farSide('mira', t, t + d, { d: 36, h: 14, fov: 54 }), () => R.ballCam(t, t + d, { h: 26, fov: 56 })]
          : [() => R.farSide(k, t, t + d, { d: 44 + (n % 3) * 6, h: 20 + (n % 2) * 8, fov: 56 }), () => R.ballCam(t, t + d, { h: 26, k: 0.3, fov: 58 }), () => R.farBack(k, t, t + d, { d: 30, h: 12, s: 5 * sg, look: 20, fov: 60 }), () => R.lowPan(k, t, t + d, { f: 0.5 + (n % 3) * 0.1, h: 3 + (n % 2) * 3 }), () => R.hiWide(k, t, t + d, { h: 30, back: 26, fov: 58 }), () => R.standView(k, t, t + d, { fov: 56 }), () => R.ballCam(t, t + d, { h: 16, k: 0.55, fov: 54 }), () => R.farBack(k, t, t + d, { d: 16, h: 5, s: 3 * sg, look: 14, fov: 64 }), () => R.farSide(k, t, t + d, { d: 30, h: 9, fov: 60 })];
        spec = kinds[n % kinds.length]();
      }
      c.shot(t, spec); t += d; n++;
    }
    c.at(RACE.t0 + 3, 'kesh', 'express', 'smug'); c.at(T_FIN - 2.5, 'kesh', 'express', 'angry'); c.at(T_FIN - 2.5, 'mira', 'express', 'joy');
    c.at(T_FIN - 0.1, null, 'fx', 'confetti', { center: [96, 8, -20], count: 320, spread: 30, height: 38, duration: 5 });
    c.at(T_FIN + 0.4, 'mira', 'overlay', 'cheer'); c.at(T_FIN + 0.2, 'mira', 'express', 'joy'); c.at(T_FIN + 0.5, 'kesh', 'express', 'sad'); c.at(T_FIN + 1.0, 'bryn', 'express', 'sad');
  }),

  // ═══ 25–38 · LAS ESCALERAS ERRANTES ═══
  segment('C_stairs', 'lumenStairs', 'candleHall', (c) => {
    c.env({ swingAt: c.L(33.0), swingDur: 2.2, backAt: 999 });
    c.cast('mira', MIRA, [-2.2, 31.5], P, { idle: 'idle' }); c.cast('tobi', TOBI, [2.2, 34], P, { idle: 'idle' });
    c.prop('wM', 'lumenWand', [0, 0, 0], { color: 0xffe0a0, glow: 0.35 }); c.prop('wT', 'lumenWand', [0, 0, 0], { color: 0x9fe8ff, glow: 0.35 });
    c.t0a('mira', 'hold', 'wM', 'handR', [0, 0.05, 0.15], WAND_REST); c.t0a('tobi', 'hold', 'wT', 'handR', [0, 0.05, 0.15], WAND_REST);
    c.t0a('mira', 'express', 'happy'); c.t0a('tobi', 'express', 'happy');
    c.at(25, 'mira', 'moveTo', [[-2, 22], [-2, 8], [-1.6, -3.2]], { style: 'walk' });
    c.at(25.2, 'tobi', 'moveTo', [[2.2, 22], [1.8, 8], [1.8, -3.2]], { style: 'walk' });
    c.at(27.4, 'mira', 'express', 'surprise'); c.at(27.4, 'mira', 'lookAt', [-48, 26, -54]); c.at(27.8, 'tobi', 'express', 'surprise'); c.at(27.8, 'tobi', 'lookAt', [48, 30, -54]);
    c.at(28.8, 'mira', 'lookAt', null); c.at(28.8, 'tobi', 'lookAt', null); c.at(28.8, 'mira', 'express', 'happy'); c.at(28.8, 'tobi', 'express', 'fear');
    const sp = portraitSpots(), pa = sp[5], pb = sp[9];
    c.shot(25, cam([0, 4, 52], [1, 12, 49], [0, 24, -20], [0, 32, -22], { ease: 'cameraGentle', fov: 70 }));
    c.shot(27.2, cam([pa[0] + 3, pa[1] - 1, pa[2] + 18], [pa[0] + 1, pa[1] - 0.5, pa[2] + 12], [pa[0], pa[1] - 0.5, pa[2]], [pa[0], pa[1] - 0.5, pa[2]], { fov: 45 }));
    c.shot(28.0, cam([pb[0] - 4, pb[1] - 1, pb[2] + 17], [pb[0] - 2, pb[1], pb[2] + 12], [pb[0], pb[1] - 0.4, pb[2]], [pb[0], pb[1] - 0.4, pb[2]], { fov: 45 }));
    // climbing: the characters walk the slope of the flight (continuous), cameras in the void beside the rails
    const climb = (t) => { const z = 20 - 4.75 * (t - 27.5); return [-1.8, Math.max(0, (20 - z) / 0.8 * 0.53), z]; };
    const cl = (t, dx = 0, dy = 0, dz = 0) => { const p = climb(t); return [p[0] + dx, p[1] + dy, p[2] + dz]; };
    c.shot(28.2, camL(cl(28.2, 2.5, 7.5, 15), cl(30.0, 2.5, 7.5, 15), cl(28.2, 0, 3.0, -2), cl(30.0, 0, 3.0, -2), { fov: 52 }));
    c.shot(30.0, camL(cl(30.0, 14, 9, 7), cl(31.6, 14, 9, 7), cl(30.0, -0.6, 2.8, -1), cl(31.6, -0.6, 2.8, -1), { fov: 48 }));
    c.shot(31.6, cam([-13, 20, 8], [-12, 22, 4], [-1, 18.5, -6], [-1, 19, -8], { fov: 60 }));
    c.at(33.2, 'mira', 'express', 'determined'); c.at(33.2, 'mira', 'faceTo', { x: 20, z: -10 }); c.at(33.4, 'tobi', 'faceTo', { x: 20, z: -10 });
    c.shot(33.2, cam([14, 7, 30], [10, 11, 26], [14, 22, -10], [18, 24, -10], { fov: 70 }));
    c.at(34.0, 'mira', 'express', 'surprise'); c.at(34.0, 'mira', 'overlay', 'reactShock'); c.at(34.1, 'tobi', 'express', 'surprise');
    c.shot(34.6, { type: 'push', subject: 'mira', framing: 'medium', az: 0.1, el: 0.36, dist: 9.5, push: 0.08 });
    c.at(35.3, 'tobi', 'overlay', 'point'); c.at(35.3, 'tobi', 'faceTo', { x: -30, z: -10 }); c.at(35.3, 'tobi', 'express', 'determined');
    c.shot(35.3, { type: 'push', subject: 'tobi', framing: 'medium', az: 0.15, el: 0.36, dist: 9.5, push: 0.08 });
    c.at(35.9, 'mira', 'express', 'determined'); c.at(35.9, 'mira', 'moveTo', [[-6, -10], [-24, -10]], { style: 'walk' });
    c.at(36.1, 'tobi', 'moveTo', [[-5, -9], [-22, -9.4]], { style: 'walk' });
    c.shot(36.3, cam([-4, 22, 12], [-18, 25, 8], [-14, 22, -10], [-24, 26, -10], { fov: 66 }));
    c.shot(37.4, cam([-2, 70, 40], [10, 84, 52], [0, 38, -22], [0, 44, -26], { ease: 'cameraGentle', fov: 70 }));
  }),

  // ═══ 38–48 · EL BOSQUE DE NIEBLA ═══
  segment('D_forest', 'lumenForest', 'mistForest', (c) => {
    const px = (z) => FOREST.pathX(z);
    c.cast('mira', MIRA, [px(30) - 1.5, 30], P, { idle: 'idle' }); c.cast('tobi', TOBI, [px(34) + 1.6, 34], P, { idle: 'idle' });
    c.prop('wM', 'lumenWand', [0, 0, 0], { color: 0xffe0a0, glow: 0.4, chargeAt: 0, chargeEnd: 2 }); c.prop('wT', 'lumenWand', [0, 0, 0], { color: 0x9fe8ff, glow: 0.35, chargeAt: 0, chargeEnd: 2 });
    c.t0a('mira', 'hold', 'wM', 'handR', [0, 0.05, 0.15], WAND_REST); c.t0a('tobi', 'hold', 'wT', 'handR', [0, 0.05, 0.15], WAND_REST);
    c.prop('wU', 'lumenWand', [0, 0, 0], { color: 0xa07bff, glow: 0.6 }); c.t0a('umb', 'hold', 'wU', 'handR', [0, 0.05, 0.15], WAND_REST);
    c.prop('shard', 'starFragment', [FOREST.clearing[0], 1.8, FOREST.clearing[1]], { size: 1.3, intensity: 220, dimAt: c.L(45.4), dimEnd: c.L(46.9) });
    c.prop('umbra', 'umbra', [0, 4, -118], { size: 11, start: c.L(44.4), grow: 3.0, tendrils: 12, endAt: 999 });
    c.cast('umb', UMBRA, [0, -112], 0, { idle: 'idle', hidden: true }); c.t0a('umb', 'express', 'angry');
    c.t0a('mira', 'express', 'determined'); c.t0a('tobi', 'express', 'fear');
    const run = (who, z0, z1, dx, t) => c.at(t, who, 'moveTo', [[px(z0 - 20) + dx, z0 - 20], [px(z1) + dx, z1]], { style: 'run' });
    run('mira', 30, -52, -1.5, 38); run('tobi', 34, -50, 1.6, 38.1);
    c.shot(38, camL([px(30) + 10, 3.4, 40], [px(8) + 9, 3.6, 12], [px(26) - 0.5, 4.2, 28], [px(2) - 0.5, 4.2, 2], { fov: 62 }));
    c.shot(40, camL([px(-6) + 1, 4.6, -4], [px(-30) + 1, 4.6, -28], [px(2), 4.6, 4], [px(-24), 4.6, -20], { fov: 60 }));
    c.shot(42, cam([px(-30) + 6, 4.2, -40], [px(-42) + 5, 4.8, -49], [FOREST.clearing[0], 2.5, FOREST.clearing[1]], [FOREST.clearing[0], 2.2, FOREST.clearing[1]], { fov: 64 }));
    c.at(42.8, 'mira', 'express', 'surprise'); c.at(42.8, 'tobi', 'express', 'surprise'); c.at(43.8, 'mira', 'express', 'happy');
    c.shot(43.5, { type: 'push', subject: 'mira', framing: 'medium', az: 0.45, el: 0.05, dist: 9, push: 0.1 });
    c.at(44.4, 'umb', 'show'); c.at(44.4, 'umb', 'moveTo', [[0, -92]], { style: 'walk' });
    c.at(44.6, 'tobi', 'faceTo', { x: 0, z: -110 }); c.at(44.6, 'tobi', 'hold', 'wT', 'handR', [0, 0.45, 0], WAND_FWD); c.at(44.6, 'tobi', 'play', 'castFwd', { blend: 0.2 }); c.at(44.7, 'tobi', 'express', 'fear');
    c.shot(44.4, cam([px(-52) - 3, 3.4, -52], [px(-52) - 1.5, 4.2, -56], [0, 5.5, -110], [0, 6.2, -108], { fov: 56 }));
    c.at(45.4, 'mira', 'express', 'fear'); c.at(45.4, 'mira', 'faceTo', { x: 0, z: -110 }); c.at(45.4, 'mira', 'hold', 'wM', 'handR', [0, 0.45, 0], WAND_FWD); c.at(45.4, 'mira', 'play', 'castFwd', { blend: 0.2 });
    c.shot(45.9, { type: 'push', subject: 'umb', framing: 'cowboy', az: 0.3, el: -0.12, dist: 13, push: 0.12 });
    c.at(46.2, 'umb', 'hold', 'wU', 'handR', [0, 0.45, 0], WAND_FWD); c.at(46.2, 'umb', 'play', 'castFwd', { blend: 0.2 });
    c.shot(46.9, { type: 'crashZoom', subject: 'mira', framing: 'close', az: 0.35, el: 0.04, dist: 7.5 });
    c.at(46.9, 'mira', 'express', 'shock');
  }),

  // ═══ 48–57 · EL GRAN SALÓN ═══
  segment('E_hall', 'lumenHall', 'candleHall', (c) => {
    c.env({ snuffAt: c.L(51.4), snuffEnd: c.L(54.6), cheerAt: c.L(52.0), cheerEnd: 999 });
    c.cast('veyra', VEYRA, [0, -151], 0, { lift: 3.2, idle: 'idle' }); c.t0a('veyra', 'express', 'neutral');
    c.prop('wV', 'lumenWand', [0, 0, 0], { color: 0xcfd8ff, chargeAt: c.L(52.6), chargeEnd: c.L(55) }); c.t0a('veyra', 'hold', 'wV', 'handR', [0, 0.05, 0.15], WAND_REST);
    c.cast('mira', MIRA, [-1.5, 43], P, { idle: 'idle', hidden: true }); c.cast('tobi', TOBI, [2.5, 45], P, { idle: 'idle', hidden: true });
    c.t0a('mira', 'express', 'fear'); c.t0a('tobi', 'express', 'fear');
    c.shot(48, cam([0, 17, 42], [0, 19, 28], [0, 22, -100], [0, 24, -100], { ease: 'cameraGentle', fov: 66 }));
    c.at(49.0, 'veyra', 'express', 'happy'); talk(c, 49.2, 'veyra', 1.8); c.at(49.3, 'veyra', 'overlay', 'talkGesture');
    c.shot(49.0, cam([-6, 8, -126], [-3, 9.2, -132], [0, 9.6, -151], [0, 10, -151], { fov: 50 }));
    c.shot(50.5, cam([0, 10, -40], [0, 13, -50], [0, 22, -100], [0, 60, -112], { fov: 62, ease: 'cameraGentle' }));
    c.at(51.4, 'veyra', 'express', 'surprise'); c.at(51.4, 'veyra', 'lookAt', [0, 60, -110]);
    c.shot(52.0, cam([-20, 12, -60], [-18, 14, -70], [0, 6, -90], [8, 9, -110], { fov: 62 }));
    c.at(52.3, 'veyra', 'express', 'determined'); c.at(52.9, 'veyra', 'overlay', 'pointUp'); c.at(52.6, 'veyra', 'lookAt', null);
    c.at(53.0, 'mira', 'show'); c.at(53.0, 'tobi', 'show');
    c.at(53.0, 'mira', 'moveTo', [[-1.5, -30]], { style: 'run' }); c.at(53.1, 'tobi', 'moveTo', [[2.5, -28]], { style: 'run' });
    c.shot(52.9, cam([0, 10, 8], [0, 10, 2], [0, 4, 42], [0, 4.5, 24], { fov: 62 }));
    c.shot(54.2, { type: 'push', subject: 'veyra', framing: 'medium', az: 0.25, el: -0.1, dist: 11, push: 0.08 });
    c.at(54.4, 'veyra', 'faceTo', { x: 0, z: 40 }); c.at(54.6, 'veyra', 'express', 'determined');
    c.shot(55.4, cam([-6, 8, -60], [0, 12, -64], [0, 52, -118], [0, 64, -124], { fov: 66, ease: 'cameraGentle' }));
  }),

  // ═══ 57–84 · EL DUELO ÉPICO EN LA TERRAZA DEL FARO VIEJO ═══
  segment('F_duel', 'lumenTerrace', 'duelNight', (c) => {
    const L = c.L;
    c.env({ snuffAt: L(57.3), snuffEnd: L(60.6), relightAt: L(81.0), relightEnd: L(83.0), runeAt: L(73.8) });
    duelCast(c, { massStart: 57.9 });
    c.at(57.8, 'umb', 'show'); c.S.cast.umb.hidden = true;
    c.prop('dome', 'lumenShield', [-37, 0, -15], { radius: 13.5, color: 0x9fe8ff, start: L(61.2), end: L(83.4), grow: 0.9, fall: 1.0, strength: 0.9, ripples: [{ t: L(62.3), at: [14, 8, 4] }, { t: L(62.9), at: [12, 6, 8] }, { t: L(63.4), at: [14, 9, 2] }, { t: L(67.4), at: [10, 7, 6] }, { t: L(70.9), at: [13, 8, 3] }] });
    // ground runes under Umbra when he arrives; golden ones under Mira later
    c.prop('gU', 'sigil', [10, 0.15, 0], { radius: 9, color: 0xa070ff, start: L(57.6), end: L(65.0), facing: [0, 1, 0], spin: 0.5 });
    c.prop('gM', 'sigil', [-10, 0.15, 0], { radius: 8, color: 0xffd56a, start: L(74.4), end: L(83.6), facing: [0, 1, 0], spin: 0.7 });
    c.prop('spikes', 'groundSpikes', [0, 0, 0], { from: [8, 0.5], to: [-8.5, 0.5], start: L(59.4), dur: 0.8, hold: 1.0, count: 14, height: 5.5 });
    c.prop('spikeHit', 'shockRing', [-8.5, 0, 0.5], { at: L(60.3), radius: 16, count: 2, gap: 0.25, color: 0xffd56a });
    c.prop('arrive', 'shockRing', [10, 0, 0], { at: L(58.0), radius: 26, count: 2, gap: 0.3, color: 0xb08cff });
    // Umbra's lightning against the dome
    [[62.2, [-26.5, 5, -8]], [62.7, [-28, 9, -12]], [63.1, [-25.5, 7, -4]], [63.5, [-27, 4, -10]]].forEach(([t, to], i) => c.prop('bolt' + i, 'boltArc', [0, 0, 0], { from: UT, to, color: 0xb48cff, start: L(t), end: L(t + 0.55), jag: 1.4, forks: 3 }));
    c.prop('domeHit', 'shockRing', [-30, 0, -10], { at: L(62.3), radius: 16, count: 3, gap: 0.4, color: 0x9fe8ff, dust: false });
    // Mira's spell opens: a golden sigil in front of her and an orb that swells at the wand
    c.prop('sM', 'sigil', [MT[0] + 1.6, 4.8, 0.9], { radius: 3.8, color: 0xffd56a, start: L(63.8), end: L(72.9), facing: [1, 0, 0] });
    c.prop('sU', 'sigil', [UT[0] - 1.6, 5.3, 0.9], { radius: 4.4, color: 0xa070ff, start: L(64.6), end: L(72.9), facing: [-1, 0, 0] });
    c.prop('orb', 'energyOrb', [MT[0] + 0.6, 4.8, 0.9], { radius: 0.7, color: 0xffd56a, trail: 6 }, { hidden: true });
    c.at(63.9, null, 'propShow', 'orb', true); c.at(65.1, null, 'propShow', 'orb', false);
    // the clash, in three surges
    const clash = (x) => [x, 5.0, 0.9];
    [[65.0, 67.9, 0.5, 0.55, 0.7], [67.6, 70.4, -2.4, 0.6, 0.8], [70.1, 72.9, -4.6, 0.62, 0.95]].forEach(([a, b, x, rm, ru], i) => {
      c.prop('bM' + i, 'lightBeam', [0, 0, 0], { from: MT, to: clash(x), radius: rm, color: 0xffcf6a, core: 0xfff4d0, start: L(a), end: L(b), rise: 0.2, fall: 0.22 });
      c.prop('bU' + i, 'lightBeam', [0, 0, 0], { from: UT, to: clash(x), radius: ru, color: 0x9a6bff, core: 0xe6d8ff, start: L(a), end: L(b), rise: 0.2, fall: 0.22 });
      c.prop('cr' + i, 'shockRing', [x, 0, 0.9], { at: L(a + 0.1), radius: 11 + i * 3, count: 3, gap: 0.8, color: i < 2 ? 0xfff0c0 : 0xffd0a0, dust: i > 0 });
      [0, 1, 2].forEach((k) => c.prop('ar' + i + k, 'boltArc', [0, 0, 0], { from: clash(x), to: [[x - 4.5, 0.3, 5], [x + 4, 0.3, -4], [x + 1, 7.5, -1]][k], color: k === 1 ? 0xb08cff : 0xffe0a0, start: L(a + 0.15 + k * 0.1), end: L(b), jag: 0.9 }));
    });
    c.prop('bT', 'lightBeam', [0, 0, 0], { from: [-15.3, 5.4, 7.3], to: clash(-4.6), radius: 0.28, color: 0x9fe8ff, core: 0xe8ffff, start: L(71.0), end: L(72.9), strength: 0.7, flare: false });
    c.prop('sT', 'sigil', [-14.2, 5.6, 7.3], { radius: 2.2, color: 0x9fe8ff, start: L(70.8), end: L(72.9), facing: [1, 0, -0.3] });
    // the blast that throws Mira back
    c.prop('blast', 'shockRing', [-10, 0, 0.5], { at: L(72.9), radius: 34, count: 3, gap: 0.14, color: 0xffd9a0 });
    c.prop('rubble', 'debris', [0, 0, 0], { center: [-8, 1.5, 0.5], count: 50, spread: 11, up: 12, start: L(72.9), size: 0.7, seed: 3 });
    // the light answers: a column of gold rises from her wand and the whale of light swims in
    c.prop('sky', 'lightBeam', [0, 0, 0], { from: [-9.6, 4.2, 1.0], to: [-12, 150, -6], radius: 0.8, color: 0xffd56a, core: 0xfff6d8, start: L(76.2), end: L(81.4), rise: 0.5, fall: 1.0, flare: true, strength: 0.8 });
    c.prop('whale', 'lightSpirit', [0, 0, 0], { length: 26, start: L(77.2), end: L(90), rise: 0.9, fall: 1.2, path: [[L(76.8), -50, 56, 40], [L(77.8), -32, 30, 20], [L(78.8), -16, 20, 12], [L(79.6), -4, 24, 9], [L(80.2), 5, 13, 4], [L(80.8), 10.5, 4.2, 0.6], [L(81.6), 26, 16, -16], [L(83.8), 62, 46, -52], [L(90), 90, 70, -80]] });
    c.prop('hit', 'shockRing', [10, 0, 0], { at: L(80.8), radius: 36, count: 4, gap: 0.12, color: 0xfff0c8 });
    c.prop('rubble2', 'debris', [0, 0, 0], { center: [10, 2, 0], count: 44, spread: 16, up: 15, start: L(80.8), size: 0.45, seed: 9, color: 0x2a2438 });
    Object.assign(c.S.props.umbraMass.opts, { endAt: L(80.9), endDur: 1.3 });
    // ── stage business ──
    c.at(57.4, 'mira', 'faceTo', { x: 10, z: 0 }); c.at(58.1, 'umb', 'express', 'angry'); c.at(58.1, 'umb', 'overlay', 'pointUp');
    c.at(58.1, 'tobi', 'express', 'shock'); c.at(60.4, 'mira', 'express', 'determined'); c.at(61.0, 'veyra', 'overlay', 'pointUp'); c.at(61.0, 'veyra', 'faceTo', { x: 0, z: 0 });
    c.at(62.0, 'umb', 'hold', 'wU', 'handR', [0, 0.45, 0], WAND_FWD); c.at(62.0, 'umb', 'play', 'castFwd', { blend: 0.25 }); c.at(62.0, 'umb', 'express', 'smug');
    c.at(63.7, 'mira', 'hold', 'wM', 'handR', [0, 0.45, 0], WAND_FWD); c.at(63.7, 'mira', 'play', 'castFwd', { blend: 0.25 }); c.at(63.7, 'mira', 'express', 'angry');
    c.at(71.0, 'tobi', 'play', 'castFwd', { blend: 0.25 });
    c.at(71.0, 'tobi', 'hold', 'wT', 'handR', [0, 0.45, 0], WAND_FWD); c.at(71.0, 'tobi', 'express', 'determined');
    c.at(67.9, 'mira', 'express', 'fear'); c.at(69.0, 'umb', 'express', 'joy'); c.at(70.4, 'mira', 'express', 'sad'); c.at(70.4, 'umb', 'express', 'angry');
    // thrown: float up, slide back, lie flat
    c.at(72.9, 'mira', 'play', 'fallSit', { blend: 0.04 }); c.at(72.9, 'mira', 'express', 'shock'); c.at(72.9, 'mira', 'float', 2.6, 0.07); c.at(72.9, 'umb', 'express', 'joy');
    for (let k = 1; k <= 18; k++) c.at(72.9 + k * 0.045, 'mira', 'setPosition', -10 - 11 * easeOut(k / 18), 0.5, P / 2);
    c.at(73.35, 'mira', 'float', 0, 0.12); c.at(73.1, 'tobi', 'express', 'shock'); c.at(73.4, 'umb', 'express', 'smug');
    c.at(73.0, 'mira', 'hold', 'wM', 'handR', [0, 0.45, 0], WAND_FWD);
    // she rises: determination, the wand lifted to the sky
    c.at(75.0, 'mira', 'express', 'determined'); c.at(75.8, 'mira', 'play', 'idle', { blend: 0.3 }); c.at(76.1, 'mira', 'play', 'castUp', { blend: 0.35 }); c.at(76.0, 'mira', 'express', 'angry');
    c.at(78.0, 'mira', 'express', 'joy'); c.at(78.0, 'tobi', 'express', 'surprise'); c.at(78.4, 'umb', 'express', 'fear'); c.at(78.4, 'umb', 'overlay', 'panicArms');
    c.at(80.8, 'umb', 'overlay', 'reactShock'); c.at(80.8, 'umb', 'express', 'shock'); c.at(81.6, 'umb', 'hide');
    for (let k = 0; k < 6; k++) { c.at(81.4 + k * 0.06, 's' + k, 'express', 'joy'); c.at(81.6 + k * 0.08, 's' + k, 'overlay', 'cheer'); }
    c.at(81.6, 'tobi', 'overlay', 'cheer'); c.at(81.7, 'veyra', 'express', 'happy'); c.at(81.6, 'mira', 'express', 'joy'); 
    // ── cameras: faces, impacts, the fall ──
    c.shot(57.0, cam([0, 20, 70], [3, 17, 56], [-6, 9, -8], [-4, 9, -6], { fov: 66, ease: 'cameraGentle' }));
    c.shot(58.5, cam([24, 2.4, 22], [20, 3.4, 18], [10, 6.5, 0], [10, 7.2, 0], { fov: 56 }));
    c.shot(59.7, { type: 'push', subject: 'mira', framing: 'close', az: 0.9, el: 0.0, dist: 7, push: 0.1 });
    c.shot(60.8, { type: 'push', subject: 'umb', framing: 'close', az: -1.0, el: -0.1, dist: 7, push: 0.1 });
    c.shot(62.0, cam([-20, 6, 20], [-23, 7, 17], [-29, 6, -8], [-27, 7, -8], { fov: 60 }));
    c.shot(63.4, { type: 'push', subject: 'umb', framing: 'medium', az: -1.0, el: -0.12, dist: 10, push: 0.1 });
    c.shot(64.4, { type: 'push', subject: 'mira', framing: 'medium', az: 0.9, el: -0.1, dist: 9, push: 0.08 });
    c.shot(65.0, cam([0, 6, 36], [0, 6.4, 28], [0, 5.2, 0], [0, 5.2, 0], { fov: 62 }));
    c.shot(66.0, { type: 'dutchPush', subject: 'mira', framing: 'close', az: 0.9, el: 0.02, dist: 6.5, push: 0.12 });
    c.shot(67.0, { type: 'push', subject: 'umb', framing: 'close', az: -1.0, el: -0.04, dist: 6.5, push: 0.1 });
    c.shot(67.8, cam([8, 30, 24], [-2, 27, 20], [-2, 3, 0], [-4, 3, 0], { fov: 66 }));
    c.shot(68.8, cam([0, 5.8, 9], [-1.5, 5.4, 6], [-2.4, 5, 0.9], [-2.4, 5, 0.9], { fov: 54 }));
    c.shot(69.5, { type: 'push', subject: 'mira', framing: 'close', az: 0.7, el: 0.05, dist: 6, push: 0.1 });
    c.shot(70.4, cam([-9, 3, 16], [-11, 3.4, 12], [-4.6, 5, 0.9], [-4.6, 5, 0.9], { fov: 58 }));
    c.shot(71.4, { type: 'push', subject: 'tobi', framing: 'medium', az: 0.7, el: 0.0, dist: 8.5, push: 0.08 });
    c.shot(72.2, { type: 'crashZoom', subject: 'umb', framing: 'close', az: -1.0, el: -0.05, dist: 8 });
    c.shot(72.9, { type: 'push', subject: 'mira', framing: 'close', az: 0.7, el: 0.0, dist: 6, push: 0.25 });
    c.shot(73.4, cam([-21, 3.2, 16], [-24, 4, 12], [-16, 1.6, 0.5], [-20, 1.0, 0.5], { fov: 62 }));
    c.shot(74.2, cam([-19, 1.6, 5], [-18.4, 2.2, 3.4], [-20, 1.2, 0.5], [-20, 1.2, 0.5], { fov: 46 }));
    c.shot(75.0, { type: 'push', subject: 'mira', framing: 'close', az: 0.55, el: 0.05, dist: 6, push: 0.12 });
    c.shot(76.1, { type: 'push', subject: 'mira', framing: 'medium', az: 0.5, el: -0.3, dist: 7.5, push: 0.1 });
    c.shot(76.9, cam([-12, 1.6, 12], [-12, 2.2, 10], [-10, 5, 0.5], [-10, 8, 0.5], { fov: 60 }));
    c.shot(77.0, cam([-14, 2.5, 26], [-12, 3, 24], [-20, 24, 14], [-8, 20, 8], { fov: 66 }));
    c.shot(78.4, cam([-30, 7, 22], [-8, 9, 24], [-6, 11, 0], [6, 8, 0], { fov: 64 }));
    c.shot(79.6, { type: 'push', subject: 'umb', framing: 'close', az: -1.0, el: 0.1, dist: 6.5, push: 0.1 });
    c.shot(80.3, cam([18, 3.2, 18], [14, 4, 14], [10, 5.5, 0], [10, 5.5, 0], { fov: 58 }));
    c.shot(81.2, cam([-12, 3, 26], [-10, 18, 34], [-8, 6, 0], [-2, 34, -20], { fov: 66, ease: 'cameraGentle' }));
    c.shot(82.6, { type: 'push', subject: 'mira', framing: 'close', az: 0.9, el: -0.02, dist: 6.5, push: 0.08 });
    c.shot(84.4, { type: 'push', subject: 'veyra', framing: 'medium', az: 0.9, el: -0.05, dist: 9, push: 0.08 });
    c.shot(85.8, cam([-16, 3, 36], [-12, 12, 46], [-14, 8, 0], [0, 82, -20], { fov: 64, ease: 'cameraGentle' }));
  }),

  // ═══ 81–89 · AMANECER: el baluarte, las estrellas de vuelta ═══
  segment('G_dawn', 'lumenCitadel', 'relitDawn', (c) => {
    c.prop('whale2', 'lightSpirit', [0, 0, 0], { length: 80, start: 0, end: 99, rise: 0.4, color: 0xffe2a8, rimColor: 0xfff6dc, deep: 0xff9a5a, path: [[0, -420, 250, 150], [3, -120, 262, -20], [8, 260, 290, -240]] });
    c.shot(81, cam([-300, 160, 420], [-262, 178, 392], [0, 205, 0], [4, 214, 0], { ease: 'cameraGentle', fov: 42 }));
  }),
];

// retention: no shot lasts more than ~1.7 s. Longer ones are cut into 1–1.5 s pieces, every piece from a different angle around the same subject
const rotY = (p, t, th) => { const dx = p[0] - t[0], dz = p[2] - t[2], c = Math.cos(th), s = Math.sin(th); return [t[0] + dx * c + dz * s, p[1], t[2] - dx * s + dz * c]; };
const ALT = [0, 0.5, -0.45, 0.9, -0.8, 0.3, -0.25];
function splitLong(shots, dur, max = 1.75, step = 1.3) {
  const out = [], L3 = (a, b, u) => a.map((v, j) => v + (b[j] - v) * u);
  shots.forEach((s, i) => {
    const end = shots[i + 1]?.t ?? dur, d = end - s.t;
    if (d <= max || s.type === 'crashZoom') { out.push(s); return; }
    const n = Math.max(2, Math.round(d / step));
    for (let k = 0; k < n; k++) {
      const t = +(s.t + d * k / n).toFixed(3), u0 = k / n, u1 = (k + 1) / n;
      if (s.from && Array.isArray(s.from.pos)) {
        const fp = L3(s.from.pos, s.to.pos, u0), tp = L3(s.from.pos, s.to.pos, u1), ft = L3(s.from.target, s.to.target, u0), tt = L3(s.from.target, s.to.target, u1), th = ALT[k % ALT.length];
        out.push({ ...s, t, ease: 'linear', fov: (s.fov ?? 68) * (k % 2 ? 0.9 : 1.0), from: { pos: rotY(fp, ft, th), target: ft }, to: { pos: rotY(tp, tt, th + 0.1), target: tt } });
      } else out.push({ ...s, t, az: (s.az ?? 0) + [0, 0.35, -0.3, 0.6][k % 4], dist: s.dist ? s.dist * (k % 2 ? 0.85 : 1) : s.dist, push: (s.push ?? 0.1) * 0.7 });
    }
  });
  return out;
}

// ─────────────── build: segments → scenes (local clocks) ───────────────
export function buildScenes() {
  return SEGMENTS.map((S) => {
    const duration = +(snap(S.t1) - snap(S.t0)).toFixed(3);
    let shots = S.shots.slice().sort((a, b) => a.t - b.t); if (shots[0].t !== 0) shots[0].t = 0;
    if (!/^(H\d|B_)/.test(S.id)) shots = splitLong(shots, duration);
    return {
      captionStyle: 'pop1', keepScenery: true, lines: shots.map((s, i) => ({ line: i + 1, t: s.t })), envParams: S.envParams,
      id: 'lu_' + S.id, title: 'Lumengarde · ' + S.id, description: S.id, environment: S.environment, lighting: S.lighting,
      duration, start: snap(S.t0), cast: S.cast, props: S.props, ropes: [], actions: S.actions.sort((a, b) => a[0] - b[0]), shots, captions: [], fx: [],
    };
  });
}
