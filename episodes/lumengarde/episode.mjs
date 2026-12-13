/**
 * EPISODE · "Lumengarde — la noche que se apagaron las estrellas" (89 s, sin voz ni subtítulos, solo música)
 * ---------------------------------------------------------------------------
 * Historia 100 % original: en la academia Lumengarde se forman los guardianes de los faros-estrella. Mira (casa Alba)
 * gana la Carrera de los Aros, las escaleras errantes cambian de sitio ante ella y Tobi (casa Marea), en el bosque de
 * niebla cae un fragmento de estrella que Umbra, la sombra que apaga las estrellas, ahoga; en el gran salón el techo
 * estrellado se apaga; en la terraza del Faro Viejo Mira se enfrenta a Umbra y la luz (una ballena de luz) lo disuelve.
 * Casas: ALBA (sol, ámbar), MAREA (ola, turquesa), COMETA (cometa, violeta), ABETO (abeto, verde).
 * Sets: lumenCastle, lumenStadium, lumenStairs, lumenForest, lumenHall, lumenTerrace (src/scene/lumen*.js).
 */
import { MIRA, MIRA_RACER, TOBI, VEYRA, UMBRA, KESH, BRYN, OLA, studentSpec } from '../../src/library/lumen_cast.js';
import { trackPoint, RINGS } from '../../src/scene/lumen_stadium.js';
import { portraitSpots } from '../../src/scene/lumen_stairs.js';
import { FOREST } from '../../src/scene/lumen_places.js';

export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = 89;
const P = Math.PI, snap = (t) => Math.round(t * 30) / 30;
const STARTS = { A_castle: 0, B_stadium: 4.5, C_stairs: 23.5, D_forest: 39.5, E_hall: 50.5, F_duel: 61.5, G_dawn: 83.5, END: 89 };

function segment(id, environment, lighting, fill) {
  const ids = Object.keys(STARTS), i = ids.indexOf(id), t0 = STARTS[id], t1 = STARTS[ids[i + 1]];
  const S = { id, environment, lighting, t0, t1, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [], envParams: {} };
  const L = (t) => +(t - t0).toFixed(3);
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
const ROD_UP = [0, 0, 0], ROD_FWD = [P, 0, 0];

// ───────────── the race: deterministic paths for the four gliders ─────────────
const RACE = { t0: 8.8, a0: -0.25 };
const OMEGA = {
  mira: (u) => (u < 6 ? 0.50 : 0.62), kesh: (u) => (u < 6 ? 0.55 : 0.51), bryn: (u) => 0.53, ola: (u) => 0.52,
};
const LANE = { mira: 0.985, kesh: 1.025, bryn: 0.95, ola: 1.0 };
const A_FIN = 2 * P - 0.35;
const S = {};   // S[name] = [angle per 0.05 s of race time]
for (const k of Object.keys(OMEGA)) { let a = RACE.a0, fin = null; const arr = []; for (let i = 0; i <= 500; i++) { const u = i * 0.05, w = OMEGA[k](u); if (a >= A_FIN && fin === null) fin = u; const dec = fin === null ? 1 : Math.exp(-(u - fin) * 0.9); a += w * dec * 0.05; arr.push(a); } S[k] = { arr, fin }; }
const ang = (k, u) => { const i = Math.max(0, Math.min(499, Math.floor(u / 0.05))), f = u / 0.05 - i; return S[k].arr[i] * (1 - f) + S[k].arr[i + 1] * f; };
const pos = (k, u) => { const a = ang(k, u), p = trackPoint(a, LANE[k]); return [p[0], p[1] + (k === 'mira' ? 0.4 : 0), p[2]]; };
const tan = (k, u) => { const a = pos(k, u), b = pos(k, u + 0.08), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); };
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
const side = (T) => [-T[2], 0, T[0]];                   // left-hand normal on the XZ plane
const T_FIN = RACE.t0 + S.mira.fin;                      // global time Mira crosses the line
const passTime = (k, a) => { for (let u = 0; u < 25; u += 0.02) if (ang(k, u) >= a) return RACE.t0 + u; return RACE.t0 + 25; };
const U = (t) => t - RACE.t0;
// chase cameras that travel with a racer
const chaseBack = (k, t0, t1, { d = 11, h = 3.6, s = 0, look = 9, fov } = {}) => { const mk = (t) => { const u = U(t), p = pos(k, u), T = tan(k, u), N = side(T); return [add(add(p, T, -d), N, s)[0], p[1] + h, add(add(p, T, -d), N, s)[2], add(p, T, look)]; }; const a = mk(t0), b = mk(t1); return camL([a[0], a[1], a[2]], [b[0], b[1], b[2]], [a[3][0], a[3][1] + 1.6, a[3][2]], [b[3][0], b[3][1] + 1.6, b[3][2]], fov ? { fov } : {}); };
const chaseFront = (k, t0, t1, { d = 10, h = 2.6, s = 0, fov } = {}) => { const mk = (t) => { const u = U(t), p = pos(k, u), T = tan(k, u), N = side(T), c0 = add(add(p, T, d), N, s); return [[c0[0], p[1] + h, c0[2]], [p[0], p[1] + 2.8, p[2]]]; }; const a = mk(t0), b = mk(t1); return camL(a[0], b[0], a[1], b[1], fov ? { fov } : {}); };
const ringShot = (i, tp, { dist = 26, s = 8, lift = 0, fov } = {}) => { const r = RINGS[i], p = r.pos, T = r.dir, N = side(T), q = (v) => (v[0] / 132) ** 2 + (v[2] / 82) ** 2, ca = add(add(p, T, dist), N, s), cb = add(add(p, T, dist), N, -s), c0 = q(ca) < q(cb) ? ca : cb; return cam([c0[0], p[1] + lift, c0[2]], [c0[0] - T[0] * 3, p[1] + lift + 0.8, c0[2] - T[2] * 3], [p[0], p[1], p[2]], [p[0], p[1], p[2]], fov ? { fov } : {}); };

// ═════════════════════════════════ SEGMENTS ═════════════════════════════════
export const SEGMENTS = [
  // ═══ 0–4.5 · EL CASTILLO: plano épico, centrado, lejano, completo, niebla y auroras ═══
  segment('A_castle', 'lumenCastle', 'auroraNight', (c) => {
    c.shot(0, cam([0, 64, 505], [0, 60, 420], [0, 62, 0], [0, 64, 0], { ease: 'cameraGentle' }));
  }),

  // ═══ 4.5–23.5 · LA CARRERA DE LOS AROS ═══
  segment('B_stadium', 'lumenStadium', 'stadiumDusk', (c) => {
    const names = ['mira', 'kesh', 'bryn', 'ola'], houses = { mira: 'alba', kesh: 'marea', bryn: 'cometa', ola: 'abeto' };
    const specs = { mira: MIRA_RACER, kesh: KESH, bryn: BRYN, ola: OLA };
    names.forEach((k, i) => {
      const p0 = pos(k, 0), T = tan(k, 0);
      c.prop('g_' + k, 'glider', [p0[0], p0[1], p0[2]], { house: houses[k], size: 1.25, seed: i + 1 }, { face: 'path', ry: Math.atan2(T[0], T[2]) });
      c.cast(k, specs[k], [p0[0], p0[2]], Math.atan2(T[0], T[2]), { idle: 'idle' });
      c.t0a(k, 'ride', 'g_' + k, [0, 0.6, 0]);
      const keys = [[0, ...pos(k, 0)]]; for (let t = c.t0 + 0.4; t <= c.t1 + 0.01; t += 0.4) keys.push([+(t - c.t0).toFixed(3), ...(t < RACE.t0 ? pos(k, 0) : pos(k, U(t)))]);
      // hold still until the start, then follow the race line
      const kk = keys.map(([dt, x, y, z]) => [dt, x, y, z]); c.at(c.t0, null, 'propPath', 'g_' + k, kk);
    });
    c.t0a('mira', 'express', 'determined'); c.t0a('kesh', 'express', 'smug'); c.t0a('bryn', 'express', 'neutral'); c.t0a('ola', 'express', 'determined');
    c.env({ cheerAt: c.L(T_FIN - 1.0), cheerEnd: 99 });
    // establishing: the bowl full of fans, the rings, the four gliders waiting
    c.shot(4.5, cam([-60, 30, 74], [-24, 26, 76], [40, 15, -22], [99, 15, -8], { ease: 'cameraGentle', fov: 66 }));
    // the grid: Mira (amber), eyes on the first ring; Kesh smug
    c.at(6.3, 'mira', 'express', 'determined');
    c.shot(6.3, { type: 'push', subject: 'mira', framing: 'medium', az: 0.7, el: -0.04, dist: 10.5, push: 0.1 });
    c.at(7.4, 'kesh', 'express', 'smug'); c.at(7.4, 'kesh', 'lookAt', 'mira');
    c.shot(7.4, { type: 'push', subject: 'kesh', framing: 'medium', az: 0.5, el: -0.02, dist: 11, push: 0.1 });
    c.at(RACE.t0 - 0.1, 'kesh', 'lookAt', null);
    c.shot(8.2, cam(add(pos('mira', 0), [0, 0, 1], 24), add(pos('mira', 0), [0, 0, 1], 21), add(pos('mira', 0), [0, 2, 0], 0), add(pos('mira', 0), [0, 3, 0], 0), { fov: 60 }));
    // the race
    const p1 = passTime('mira', RINGS[1].a), p3 = passTime('mira', RINGS[3].a), p5 = passTime('mira', RINGS[5].a), p7 = passTime('mira', RINGS[7].a);
    const inward = (k, u, d, h) => { const p = pos(k, u), T = tan(k, u), N = side(T), c1 = add(p, N, d), c2 = add(p, N, -d), q = (v) => (v[0] / 132) ** 2 + (v[2] / 82) ** 2; const cc = q(c1) < q(c2) ? c1 : c2; return [cc[0], p[1] + h, cc[2]]; };
    const sideShot = (k, t0, t1, { d = 26, h = 4, fov = 56 } = {}) => { const m = inward(k, U((t0 + t1) / 2), d, h), a = pos(k, U(t0)), b = pos(k, U(t1)); return cam(m, m, [a[0], a[1] + 2, a[2]], [b[0], b[1] + 2, b[2]], { fov, ease: 'linear' }); };
    c.shot(RACE.t0, chaseBack('mira', RACE.t0, RACE.t0 + 2.0, { d: 12, h: 3.4, s: 2, look: 14 }));
    c.shot(p1 - 0.9, ringShot(1, p1, { dist: 22, s: 8, lift: -3.2, fov: 62 }));
    c.shot(p1 + 0.9, chaseFront('kesh', p1 + 0.9, p1 + 2.4, { d: 9, h: 2.2, s: 1.5, fov: 58 }));
    c.at(p1 + 0.9, 'kesh', 'express', 'smug'); c.at(p1 + 0.9, 'mira', 'express', 'determined');
    c.shot(p1 + 2.4, sideShot('mira', p1 + 2.4, p3 + 0.6, { d: 28, h: 6, fov: 58 }));
    c.shot(p3 + 0.6, chaseBack('mira', p3 + 0.6, p5 - 0.55, { d: 10, h: 3, s: -2.5, look: 12, fov: 62 }));
    c.at(p5 - 1.8, 'kesh', 'express', 'angry'); c.at(p5 - 1.8, 'mira', 'express', 'joy');
    c.shot(p5 - 0.55, ringShot(5, p5, { dist: 22, s: 8, lift: -2, fov: 62 }));
    c.shot(p5 + 0.9, chaseFront('mira', p5 + 0.9, p7 - 0.7, { d: 8.5, h: 2.4, s: 1.2, fov: 56 }));
    c.shot(p7 - 0.7, ringShot(7, p7, { dist: 24, s: 8, lift: -2.5, fov: 62 }));
    // finish: crowd erupts, confetti, Mira's arms up
    c.at(T_FIN - 0.1, null, 'fx', 'confetti', { center: [96, 8, -20], count: 300, spread: 28, height: 36, duration: 5 });
    c.at(T_FIN + 0.4, 'mira', 'overlay', 'cheer'); c.at(T_FIN + 0.2, 'mira', 'express', 'joy'); c.at(T_FIN + 0.5, 'kesh', 'express', 'sad'); c.at(T_FIN + 1.0, 'bryn', 'express', 'sad');
    c.shot(T_FIN + 0.9, sideShot('mira', T_FIN + 0.9, T_FIN + 2.2, { d: 13, h: 2.2, fov: 54 }));
    const fp = pos('mira', U(T_FIN)); const rr = Math.hypot(fp[0] / 132, fp[2] / 82);
    c.shot(c.t1 - 1.3, cam([fp[0] * 0.78, 7, fp[2] * 0.78], [fp[0] * 0.8, 8, fp[2] * 0.8], [fp[0] * 1.32, 30, fp[2] * 1.32], [fp[0] * 1.3, 40, fp[2] * 1.3], { fov: 68 }));
  }),

  // ═══ 23.5–39.5 · LAS ESCALERAS ERRANTES ═══
  segment('C_stairs', 'lumenStairs', 'candleHall', (c) => {
    c.env({ swingAt: c.L(33.2), swingDur: 2.4, backAt: 999 });
    c.cast('mira', MIRA, [-2.2, 40], P, { idle: 'idle' }); c.cast('tobi', TOBI, [2.2, 42], P, { idle: 'idle' });
    c.t0a('mira', 'express', 'happy'); c.t0a('tobi', 'express', 'happy');
    c.at(23.5, 'mira', 'moveTo', [[-2, 22], [-2, 8], [-1.6, -3.2]], { style: 'walk' });
    c.at(23.7, 'tobi', 'moveTo', [[2.2, 22], [1.8, 8], [1.8, -3.2]], { style: 'walk' });
    c.at(26.3, 'mira', 'express', 'surprise'); c.at(26.3, 'mira', 'lookAt', [-48, 26, -54]); c.at(26.8, 'tobi', 'express', 'surprise'); c.at(26.8, 'tobi', 'lookAt', [48, 30, -54]);
    c.at(28.0, 'mira', 'lookAt', null); c.at(28.0, 'tobi', 'lookAt', null); c.at(28.0, 'mira', 'express', 'happy'); c.at(28.0, 'tobi', 'express', 'fear');
    const sp = portraitSpots(), pa = sp[5], pb = sp[9];
    // 23.5 wide from the floor, looking up the atrium
    c.shot(23.5, cam([0, 4, 52], [1, 12, 49], [0, 24, -20], [0, 32, -22], { ease: 'cameraGentle', fov: 70 }));
    // portraits that wink
    c.shot(26.1, cam([pa[0] + 3, pa[1] - 1, pa[2] + 18], [pa[0] + 1, pa[1] - 0.5, pa[2] + 12], [pa[0], pa[1] - 0.5, pa[2]], [pa[0], pa[1] - 0.5, pa[2]], { fov: 45 }));
    c.shot(27.0, cam([pb[0] - 4, pb[1] - 1, pb[2] + 17], [pb[0] - 2, pb[1], pb[2] + 12], [pb[0], pb[1] - 0.4, pb[2]], [pb[0], pb[1] - 0.4, pb[2]], { fov: 45 }));
    // climbing the flight: cameras OUTSIDE the rails, in the void beside the stairs
    const climb = (t) => { const z = 20 - 4.8 * (t - 27.7); return [-1.8, Math.max(0, (20 - z) / 0.8 * 0.53), z]; };
    const cl = (t, dx = 0, dy = 0, dz = 0) => { const p = climb(t); return [p[0] + dx, p[1] + dy, p[2] + dz]; };
    c.shot(27.9, camL(cl(27.9, -13, 3.5, 12), cl(29.7, -13, 3.5, 12), cl(27.9, 0, 3, -3), cl(29.7, 0, 3, -3), { fov: 58 }));
    c.shot(29.7, camL(cl(29.7, -10.5, 4, -9), cl(31.3, -10.5, 4, -9), cl(29.7, 0, 3.4, 1), cl(31.3, 0, 3.4, 1), { fov: 52 }));
    c.shot(31.3, cam([-13, 20, 8], [-12, 22, 4], [-1, 18.5, -6], [-1, 19, -8], { fov: 60 }));
    // the landing: stairs C swing away, they decide
    c.at(32.6, 'mira', 'express', 'determined'); c.at(32.6, 'mira', 'faceTo', { x: 20, z: -10 });
    c.at(32.9, 'tobi', 'faceTo', { x: 20, z: -10 });
    c.shot(32.7, cam([14, 7, 30], [10, 11, 26], [14, 22, -10], [18, 24, -10], { fov: 70 }));
    c.at(33.6, 'mira', 'express', 'surprise'); c.at(33.6, 'mira', 'overlay', 'reactShock'); c.at(33.7, 'tobi', 'express', 'surprise');
    c.shot(34.2, { type: 'push', subject: 'mira', framing: 'medium', az: 0.1, el: 0.36, dist: 9.5, push: 0.08 });
    c.at(35.0, 'tobi', 'overlay', 'point'); c.at(35.0, 'tobi', 'faceTo', { x: -30, z: -10 }); c.at(35.0, 'tobi', 'express', 'determined');
    c.shot(35.0, { type: 'push', subject: 'tobi', framing: 'medium', az: 0.15, el: 0.36, dist: 9.5, push: 0.08 });
    c.at(35.7, 'mira', 'express', 'determined'); c.at(35.7, 'mira', 'moveTo', [[-6, -10], [-24, -10]], { style: 'walk' });
    c.at(35.9, 'tobi', 'moveTo', [[-5, -9], [-22, -9.4]], { style: 'walk' });
    c.shot(36.2, cam([-4, 22, 12], [-18, 25, 8], [-14, 22, -10], [-24, 26, -10], { fov: 66 }));
    c.shot(37.8, cam([-2, 70, 40], [10, 84, 52], [0, 38, -22], [0, 44, -26], { ease: 'cameraGentle', fov: 70 }));
  }),

  // ═══ 39.5–50.5 · EL BOSQUE DE NIEBLA ═══
  segment('D_forest', 'lumenForest', 'mistForest', (c) => {
    const px = (z) => FOREST.pathX(z);
    c.cast('mira', MIRA, [px(30) - 1.5, 30], P, { idle: 'idle' }); c.cast('tobi', TOBI, [px(34) + 1.6, 34], P, { idle: 'idle' });
    c.prop('rodM', 'lanternRod', [0, 0, 0], { color: 0xffe0a0, glow: 1, chargeAt: 0, chargeEnd: 2 }); c.prop('rodT', 'lanternRod', [0, 0, 0], { color: 0x9fe8ff, glow: 0.9, chargeAt: 0, chargeEnd: 2 });
    c.t0a('mira', 'hold', 'rodM', 'handR', [0, 0.2, 0], ROD_UP); c.t0a('tobi', 'hold', 'rodT', 'handR', [0, 0.2, 0], ROD_UP);
    c.prop('shard', 'starFragment', [FOREST.clearing[0], 1.8, FOREST.clearing[1]], { size: 1.3, intensity: 220, dimAt: c.L(47.4), dimEnd: c.L(48.9) });
    c.prop('umbra', 'umbra', [0, 4, -118], { size: 11, start: c.L(46.4), grow: 3.0, tendrils: 12, endAt: 999 }, { });
    c.cast('umb', UMBRA, [0, -112], 0, { idle: 'idle', hidden: true }); c.t0a('umb', 'express', 'angry');
    c.t0a('mira', 'express', 'determined'); c.t0a('tobi', 'express', 'fear');
    const run = (who, z0, z1, dx, t) => c.at(t, who, 'moveTo', [[px(z0 - 20) + dx, z0 - 20], [px(z1) + dx, z1]], { style: 'run' });
    run('mira', 30, -52, -1.5, 39.5); run('tobi', 34, -50, 1.6, 39.6);
    c.shot(39.5, camL([px(30) + 10, 3.4, 40], [px(8) + 9, 3.6, 12], [px(26) - 0.5, 4.2, 28], [px(2) - 0.5, 4.2, 2], { fov: 62 }));
    c.shot(41.5, chaseFrontForest());
    function chaseFrontForest() { return camL([px(-6) + 1, 4.6, -4], [px(-30) + 1, 4.6, -28], [px(2), 4.6, 4], [px(-24), 4.6, -20], { fov: 60 }); }
    c.shot(43.5, cam([px(-30) + 6, 4.2, -40], [px(-42) + 5, 4.8, -49], [FOREST.clearing[0], 2.5, FOREST.clearing[1]], [FOREST.clearing[0], 2.2, FOREST.clearing[1]], { fov: 64 }));
    c.at(44.3, 'mira', 'express', 'surprise'); c.at(44.3, 'tobi', 'express', 'surprise'); c.at(45.5, 'mira', 'express', 'happy');
    c.shot(45.1, { type: 'push', subject: 'mira', framing: 'medium', az: 0.45, el: 0.05, dist: 9, push: 0.1 });
    c.at(46.4, 'umb', 'show'); c.at(46.4, 'umb', 'moveTo', [[0, -92]], { style: 'walk' });
    c.at(46.6, 'tobi', 'overlay', 'point'); c.at(46.6, 'tobi', 'faceTo', { x: 0, z: -110 }); c.at(46.7, 'tobi', 'express', 'fear');
    c.shot(46.4, cam([px(-52) - 3, 3.4, -52], [px(-52) - 1.5, 4.2, -56], [0, 5.5, -110], [0, 6.2, -108], { fov: 56 }));
    c.at(47.4, 'mira', 'express', 'fear'); c.at(47.4, 'mira', 'faceTo', { x: 0, z: -110 });
    c.shot(47.9, { type: 'push', subject: 'umb', framing: 'cowboy', az: 0.3, el: -0.12, dist: 13, push: 0.12 });
    c.at(48.2, 'umb', 'overlay', 'pointUp');
    c.shot(49.0, { type: 'crashZoom', subject: 'mira', framing: 'close', az: 0.35, el: 0.04, dist: 7.5 });
    c.at(49.0, 'mira', 'express', 'shock');
  }),

  // ═══ 50.5–61.5 · EL GRAN SALÓN ═══
  segment('E_hall', 'lumenHall', 'candleHall', (c) => {
    c.env({ snuffAt: c.L(54.9), snuffEnd: c.L(58.2), cheerAt: c.L(55.6), cheerEnd: 999 });
    c.cast('veyra', VEYRA, [0, -151], 0, { lift: 3.2, idle: 'idle' }); c.t0a('veyra', 'express', 'neutral');
    c.prop('rodV', 'lanternRod', [0, 0, 0], { color: 0xcfd8ff, glow: 1, chargeAt: c.L(56.0), chargeEnd: c.L(58.5) }); c.t0a('veyra', 'hold', 'rodV', 'handR', [0, 0.2, 0], ROD_UP);
    c.cast('mira', MIRA, [-1.5, 43], P, { idle: 'idle', hidden: true }); c.cast('tobi', TOBI, [2.5, 45], P, { idle: 'idle', hidden: true });
    c.t0a('mira', 'express', 'fear'); c.t0a('tobi', 'express', 'fear');
    c.shot(50.5, cam([0, 17, 42], [0, 19, 28], [0, 22, -100], [0, 24, -100], { ease: 'cameraGentle', fov: 66 }));
    c.at(52.1, 'veyra', 'express', 'happy'); talk(c, 52.3, 'veyra', 2.0); c.at(52.4, 'veyra', 'overlay', 'talkGesture');
    c.shot(52.2, cam([-6, 8, -126], [-3, 9.2, -132], [0, 9.6, -151], [0, 10, -151], { fov: 50 }));
    c.shot(54.2, cam([-4, 6, -40], [2, 11, -50], [0, 22, -100], [0, 60, -112], { fov: 62, ease: 'cameraGentle' }));
    c.at(55.0, 'veyra', 'express', 'surprise'); c.at(55.0, 'veyra', 'lookAt', [0, 60, -110]);
    c.shot(55.6, cam([-34, 9, -60], [-30, 12, -70], [0, 6, -90], [8, 9, -110], { fov: 62 }));
    c.at(55.8, 'veyra', 'express', 'determined'); c.at(56.4, 'veyra', 'overlay', 'pointUp'); c.at(56.0, 'veyra', 'lookAt', null);
    c.at(56.9, 'mira', 'show'); c.at(56.9, 'tobi', 'show');
    c.at(56.9, 'mira', 'moveTo', [[-1.5, -30]], { style: 'run' }); c.at(57.0, 'tobi', 'moveTo', [[2.5, -28]], { style: 'run' });
    c.shot(56.6, cam([5, 7, 6], [4, 7, 2], [0, 4, 42], [0, 4.5, 24], { fov: 62 }));
    c.shot(58.0, { type: 'push', subject: 'veyra', framing: 'medium', az: 0.25, el: -0.1, dist: 11, push: 0.08 });
    c.at(58.2, 'veyra', 'faceTo', { x: 0, z: 40 }); c.at(58.4, 'veyra', 'express', 'determined');
    c.shot(59.4, cam([-8, 4.5, -128], [-3, 8, -136], [0, 16, -151], [0, 28, -151], { fov: 64 }));
    c.shot(60.3, cam([-6, 8, -60], [0, 12, -64], [0, 52, -118], [0, 64, -124], { fov: 66, ease: 'cameraGentle' }));
  }),

  // ═══ 61.5–83.5 · EL DUELO EN LA TERRAZA DEL FARO VIEJO ═══
  segment('F_duel', 'lumenTerrace', 'duelNight', (c) => {
    c.env({ snuffAt: c.L(62.2), snuffEnd: c.L(65.4), relightAt: c.L(81.4), relightEnd: c.L(83.2), runeAt: c.L(76.2) });
    // the duellists: Mira (−10) and Umbra (+10), side-on to a camera on +Z; the students with Veyra shelter at the back-left, under the dome
    c.cast('mira', MIRA, [-10, 0], P / 2, { idle: 'idle' }); c.cast('umb', UMBRA, [10, 0], -P / 2, { idle: 'idle', hidden: true });
    c.cast('tobi', TOBI, [-17, 7], P / 2, { idle: 'idle' }); c.cast('veyra', VEYRA, [-30, -9], P / 2, { idle: 'idle' });
    [['alba', 0, -33, -15], ['marea', 1, -27, -17.5], ['cometa', 2, -36, -9], ['abeto', 3, -34, -3], ['alba', 4, -26, -5], ['marea', 5, -30, -19.5]].forEach(([h, i, x, z], k) => { c.cast('s' + k, studentSpec(h, i + 1), [x, z], P / 2 - 0.3, { idle: 'idle' }); c.t0a('s' + k, 'express', 'fear'); });
    c.prop('rodM', 'lanternRod', [0, 0, 0], { color: 0xffe0a0, glow: 1, chargeAt: c.L(76.0), chargeEnd: c.L(78.0) });
    c.prop('rodU', 'lanternRod', [0, 0, 0], { color: 0xa07bff, glow: 1, chargeAt: c.L(62.8), chargeEnd: c.L(66.0) });
    c.prop('rodT', 'lanternRod', [0, 0, 0], { color: 0x9fe8ff, glow: 0.8 }); c.prop('rodV', 'lanternRod', [0, 0, 0], { color: 0xcfd8ff, glow: 1 });
    c.t0a('mira', 'hold', 'rodM', 'handR', [0, 0.2, 0], ROD_UP); c.t0a('umb', 'hold', 'rodU', 'handR', [0, 0.2, 0], ROD_UP);
    c.t0a('tobi', 'hold', 'rodT', 'handR', [0, 0.2, 0], ROD_UP); c.t0a('veyra', 'hold', 'rodV', 'handR', [0, 0.2, 0], ROD_UP);
    c.t0a('mira', 'express', 'determined'); c.t0a('tobi', 'express', 'fear'); c.t0a('veyra', 'express', 'determined'); c.t0a('umb', 'express', 'smug');
    c.prop('umbraMass', 'umbra', [22, 1, -4], { size: 13, start: c.L(62.8), grow: 3.0, tendrils: 16, endAt: c.L(81.0), endDur: 1.4, reach: 1.15 });
    c.prop('dome', 'lumenShield', [-37, 0, -15], { radius: 13.5, color: 0x9fe8ff, start: c.L(66.6), end: c.L(82.2), grow: 0.9, fall: 1.0, ripples: [{ t: c.L(68.2), at: [14, 8, 4] }, { t: c.L(70.0), at: [12, 6, 8] }, { t: c.L(72.6), at: [14, 9, 2] }, { t: c.L(75.4), at: [10, 7, 6] }], strength: 0.9 });
    // light beams (three stages: the clash is pushed back towards Mira, then breaks through)
    const mt = [-6.6, 4.7, 0.9], ut = [6.9, 5.4, 0.9];
    const clash = (x) => [x, 5.0, 0.9];
    c.prop('bM1', 'lightBeam', [0, 0, 0], { from: mt, to: clash(0.5), radius: 0.5, color: 0xffcf6a, core: 0xfff4d0, start: c.L(67.4), end: c.L(70.1), rise: 0.2, fall: 0.25 });
    c.prop('bU1', 'lightBeam', [0, 0, 0], { from: ut, to: clash(0.5), radius: 0.6, color: 0x9a6bff, core: 0xe6d8ff, start: c.L(67.4), end: c.L(70.1), rise: 0.2, fall: 0.25 });
    c.prop('bM2', 'lightBeam', [0, 0, 0], { from: mt, to: clash(-2.6), radius: 0.5, color: 0xffcf6a, core: 0xfff4d0, start: c.L(69.9), end: c.L(72.7), rise: 0.2, fall: 0.25 });
    c.prop('bU2', 'lightBeam', [0, 0, 0], { from: ut, to: clash(-2.6), radius: 0.68, color: 0x9a6bff, core: 0xe6d8ff, start: c.L(69.9), end: c.L(72.7), rise: 0.2, fall: 0.25 });
    c.prop('bM3', 'lightBeam', [0, 0, 0], { from: mt, to: clash(-5.2), radius: 0.5, color: 0xffcf6a, core: 0xfff4d0, start: c.L(72.5), end: c.L(75.4), rise: 0.2, fall: 0.2 });
    c.prop('bU3', 'lightBeam', [0, 0, 0], { from: ut, to: clash(-5.2), radius: 0.78, color: 0x9a6bff, core: 0xe6d8ff, start: c.L(72.5), end: c.L(75.4), rise: 0.2, fall: 0.2 });
    c.prop('bT', 'lightBeam', [0, 0, 0], { from: [-16.5, 5.3, 7.3], to: [-6, 8, 2], radius: 0.25, color: 0x9fe8ff, core: 0xe8ffff, start: c.L(72.0), end: c.L(75.0), strength: 0.6, flare: false });
    c.prop('whale', 'lightSpirit', [0, 0, 0], { length: 24, start: c.L(77.6), end: c.L(83.3), rise: 0.9, fall: 1.2, path: [[c.L(77.0), -46, 30, 34], [c.L(78.0), -26, 22, 18], [c.L(79.0), -14, 17, 10], [c.L(79.8), -4, 21, 8], [c.L(80.4), 6, 12, 3], [c.L(81.0), 11, 4.5, 0.6], [c.L(81.8), 24, 16, -14], [c.L(83.6), 60, 44, -50]] });
    c.prop('rubble', 'debris', [0, 0, 0], { center: [-7, 1.5, 0.5], count: 36, spread: 9, up: 9, start: c.L(75.4), size: 0.6, seed: 3 });
    c.prop('rubble2', 'debris', [0, 0, 0], { center: [10, 2, 0], count: 40, spread: 14, up: 14, start: c.L(81.0), size: 0.45, seed: 9, color: 0x2a2438 });
    // stage business
    c.at(62.7, 'umb', 'show'); c.at(62.8, 'umb', 'express', 'angry'); c.at(63.0, 'umb', 'overlay', 'pointUp');
    c.at(62.7, 'mira', 'faceTo', { x: 10, z: 0 }); c.at(62.8, 'mira', 'express', 'fear'); c.at(64.5, 'mira', 'express', 'determined');
    c.at(63.0, 'tobi', 'express', 'shock'); c.at(63.2, 'veyra', 'overlay', 'pointUp'); c.at(63.2, 'veyra', 'faceTo', { x: 0, z: 0 });
    c.at(66.3, 'veyra', 'overlay', 'point');
    c.at(66.8, 'umb', 'hold', 'rodU', 'handR', [0, 0.5, 0], ROD_FWD); c.at(66.8, 'umb', 'overlay', 'point'); c.at(66.8, 'umb', 'express', 'smug');
    c.at(67.0, 'mira', 'hold', 'rodM', 'handR', [0, 0.5, 0], ROD_FWD); c.at(67.0, 'mira', 'overlay', 'point'); c.at(67.0, 'mira', 'express', 'angry');
    for (let t = 68.1; t < 75.2; t += 1.05) { c.at(t, 'mira', 'overlay', 'point'); c.at(t + 0.1, 'umb', 'overlay', 'point'); if (t > 72.2) c.at(t, 'tobi', 'overlay', 'point'); }
    c.at(70.0, 'mira', 'express', 'fear'); c.at(72.6, 'mira', 'express', 'sad'); c.at(72.6, 'umb', 'express', 'joy');
    c.at(72.0, 'tobi', 'hold', 'rodT', 'handR', [0, 0.5, 0], ROD_FWD); c.at(72.0, 'tobi', 'overlay', 'point'); c.at(72.0, 'tobi', 'express', 'determined');
    c.at(75.3, 'mira', 'stopOverlay', 'point'); c.at(75.3, 'mira', 'play', 'fallSit', { blend: 0.1 }); c.at(75.3, 'mira', 'express', 'shock');
    c.at(75.4, 'umb', 'stopOverlay', 'point'); c.at(75.4, 'umb', 'express', 'smug'); c.at(75.5, 'tobi', 'stopOverlay', 'point'); c.at(75.5, 'tobi', 'express', 'shock');
    c.at(76.6, 'mira', 'hold', 'rodM', 'handR', [0, 0.2, 0], ROD_UP); c.at(76.6, 'mira', 'overlay', 'pointUp'); c.at(76.6, 'mira', 'express', 'determined');
    c.at(78.0, 'mira', 'express', 'joy'); c.at(78.0, 'tobi', 'express', 'surprise'); c.at(78.4, 'umb', 'express', 'fear'); c.at(78.4, 'umb', 'overlay', 'panicArms');
    c.at(81.0, 'umb', 'overlay', 'reactShock'); c.at(81.0, 'umb', 'express', 'shock'); c.at(81.9, 'umb', 'hide');
    for (let k = 0; k < 6; k++) { c.at(81.8 + k * 0.06, 's' + k, 'express', 'joy'); c.at(82.0 + k * 0.08, 's' + k, 'overlay', 'cheer'); }
    c.at(82.0, 'tobi', 'overlay', 'cheer'); c.at(82.1, 'veyra', 'express', 'happy'); c.at(82.0, 'mira', 'express', 'joy');
    // cameras
    c.shot(61.5, cam([0, 20, 70], [3, 17, 56], [-6, 9, -8], [-4, 9, -6], { fov: 66, ease: 'cameraGentle' }));
    c.shot(63.0, cam([24, 2.6, 21], [21, 3.8, 18], [10, 6.5, 0], [10, 7.0, 0], { fov: 58 }));
    c.shot(64.5, { type: 'push', subject: 'mira', framing: 'medium', az: 0.4, el: 0.0, dist: 10.5, push: 0.1 });
    c.shot(66.0, { type: 'push', subject: 'umb', framing: 'cowboy', az: -0.4, el: -0.1, dist: 12.5, push: 0.1 });
    c.shot(67.4, cam([-1, 6, 36], [0, 6.4, 30], [0, 5.2, 0], [-1, 5.2, 0], { fov: 62 }));
    c.shot(69.4, { type: 'push', subject: 'mira', framing: 'medium', az: 0.45, el: 0.02, dist: 9.5, push: 0.08 });
    c.shot(70.8, { type: 'push', subject: 'umb', framing: 'medium', az: -0.45, el: -0.04, dist: 10, push: 0.08 });
    c.shot(72.2, cam([6, 30, 30], [-4, 27, 26], [-6, 3, 0], [-8, 3, 0], { fov: 66 }));
    c.shot(73.8, { type: 'dutchPush', subject: 'mira', framing: 'close', az: 0.4, el: 0.03, dist: 7, push: 0.1 });
    c.shot(75.1, cam([-25, 2.5, 15], [-22, 3.2, 12], [-6, 3, 0], [-8, 2.8, 0], { fov: 66 }));
    c.shot(76.3, { type: 'push', subject: 'mira', framing: 'medium', az: 0.35, el: -0.12, dist: 9, push: 0.08 });
    c.shot(78.0, cam([-14, 2.5, 26], [-12, 3, 24], [-20, 20, 14], [-8, 18, 8], { fov: 66 }));
    c.shot(79.4, cam([-30, 7, 22], [-8, 9, 24], [-6, 11, 0], [6, 8, 0], { fov: 64 }));
    c.shot(80.7, cam([18, 3.2, 18], [14, 4, 14], [10, 5.5, 0], [10, 5.5, 0], { fov: 58 }));
    c.shot(82.0, cam([-12, 3, 26], [-10, 18, 34], [-8, 6, 0], [-2, 34, -20], { fov: 66, ease: 'cameraGentle' }));
  }),

  // ═══ 83.5–89 · AMANECER: el castillo, las estrellas de vuelta ═══
  segment('G_dawn', 'lumenCastle', 'relitDawn', (c) => {
    c.prop('whale2', 'lightSpirit', [0, 0, 0], { length: 30, start: 0, end: 99, rise: 0.4, color: 0xffe2a8, rimColor: 0xfff6dc, deep: 0xff9a5a, path: [[0, -130, 70, 280], [2.6, -30, 92, 170], [5.6, 120, 84, 70]] });
    c.shot(83.5, cam([0, 96, 300], [0, 80, 440], [0, 60, 0], [0, 66, 0], { ease: 'cameraGentle', fov: 64 }));
  }),
];

// ─────────────── build: segments → scenes (local clocks) ───────────────
export function buildScenes() {
  return SEGMENTS.map((S) => {
    const duration = +(snap(S.t1) - snap(S.t0)).toFixed(3);
    const shots = S.shots.slice().sort((a, b) => a.t - b.t); if (shots[0].t !== 0) shots[0].t = 0;
    const props = Object.fromEntries(Object.entries(S.props).map(([k, p]) => [k, { ...p, at: p.at.length === 2 || p.at.length === 3 ? p.at : [0, 0] }]));
    return {
      captionStyle: 'pop1', keepScenery: true, lines: shots.map((s, i) => ({ line: i + 1, t: s.t })), envParams: S.envParams,
      id: 'lu_' + S.id, title: 'Lumengarde · ' + S.id, description: S.id, environment: S.environment, lighting: S.lighting,
      duration, start: snap(S.t0), cast: S.cast, props, ropes: [], actions: S.actions.sort((a, b) => a[0] - b[0]), shots, captions: [], fx: [],
    };
  });
}
