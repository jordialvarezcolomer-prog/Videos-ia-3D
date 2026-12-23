/**
 * EPISODE · "Sport Street" — every house is a sport. 60 s, no voice, music only (visual test render).
 * Plots (src/scene/memestreet.js): 0 football (L) · 1 basketball (R) · 2 boxing (L) · 3 surf (R) · 4 F1 luxe (L) · 5 skate (R) · 6 tennis (L) · 7 rugby (R).
 * Timeline (s): intro 0-4 · football 4-10 · basketball 10-16 · boxing 16-22 · surf 22-28 · F1 28-36 · skate 36-42 · tennis 42-48 · rugby 48-54 · finale 54-60.
 */
import { makeClip, pl, A, L, hd, cam, P } from './lib.mjs';
import { footballer, baller, boxer, surfer, mechanic, skater, tennisPro, rugbyPlayer, fan } from '../../src/library/sport_cast.js';

export const MUSIC_FILE = new URL('../memestreet/music.mp3', import.meta.url).pathname;
const H = [13, 12, 12, 11, 15, 12, 11, 12];            // roof heights (props_sportstreet)
const abs = (c, t) => +(t - c.off).toFixed(3);
const SEGS = [[0, 4], [4, 10], [10, 16], [16, 22], [22, 28], [28, 36], [36, 42], [42, 48], [48, 54], [54, 60]];
const ext = (c, who, spec, at, heading, o = {}) => c.cast(who, { spec, at, heading, idle: 'idle', ...o });
const fans = (c, k, n, from, to, lz, cheerAt, seed = 0) => { for (let i = 0; i < n; i++) { const lx = from + (to - from) * (i / Math.max(1, n - 1)); const [x, z] = A(k, lx, lz + (i % 2) * 1.6); c.cast('fan' + k + '_' + i, { spec: fan(i + seed), at: [x, z], heading: hd(k, ((i % 3) - 1) * 0.2), idle: 'idleBouncy' }); for (let t = cheerAt; t < cheerAt + 5; t += 1.1) c.at(t + i * 0.05, 'fan' + k + '_' + i, 'overlay', 'cheer'); } };
const confetti = (c, t, k, lx, y, lz, count = 160) => { const [x, z] = A(k, lx, lz); if (t >= c.off && t < c.off + 99) c.S.actions.push([Math.max(0, abs(c, t)), null, 'fx', 'confetti', { center: [x, y, z], count, duration: 3, spread: 12, height: 16 }]); };

const clip = makeClip({
  id: 'sportstreet', env: 'sportStreet', duration: 60, music: MUSIC_FILE, segs: SEGS,
  setup(c, off) {
    const inSeg = (t0, t1) => off >= t0 - 1e-6 && off < t1 - 1e-6;
    // ───────── intro: aerial reveal, banners, fans ─────────
    if (inSeg(0, 4)) {
      c.shot(0, cam([0, 70, 150], [0, 34, 80], [0, 4, -110], [0, 5, -130]));
      c.shot(2.2, cam([-5, 7, 60], [3, 8, 20], [0, 9, -90], [0, 9, -130]));
    }
    // ───────── 1 · FOOTBALL: goal and celebration (4–10) ─────────
    if (inSeg(4, 10)) {
      const [gx, gz] = A(0, 0, 9.4); c.prop('goal', { type: 'soccerGoal', at: [gx, 0, gz], ry: pl[0].ry - P / 2, opts: { w: 12, h: 4.6, d: 3.2 } });
      const [bx, bz] = A(0, 0, 17); c.prop('ball', { type: 'soccerBall', at: [bx, 0, bz], opts: { r: 0.55 } });
      const [px, pz] = A(0, 5, 21); ext(c, 'striker', footballer(0), [px, pz], hd(0, P), {}); c.t0('striker', 'express', 'determined');
      ext(c, 'keeper', footballer(1), A(0, 0, 11.4), hd(0, 0), {}); c.t0('keeper', 'express', 'fear');
      fans(c, 0, 8, -11, 11, 22, 4.5, 3);
      c.at(5.3, 'striker', 'faceTo', { x: A(0, 0, 9)[0], z: A(0, 0, 9)[1] }); c.at(5.35, 'striker', 'moveTo', [A(0, 0.45, 17.6)], { style: 'run' });
      c.at(6.1, 'striker', 'play', 'kick'); c.at(6.4, null, 'propThrow', 'ball', A(0, 1.6, 9.0), { duration: 0.42, height: 1.4, bounces: 0, roll: 0.3 });
      c.at(6.6, 'keeper', 'play', 'fallSit'); c.at(6.6, 'keeper', 'express', 'shock');
      c.at(6.9, 'striker', 'faceTo', { x: A(0, 0, 60)[0], z: A(0, 0, 60)[1] }); c.at(6.95, 'striker', 'express', 'joy'); c.at(7.0, 'striker', 'play', 'cheer');
      confetti(c, 6.9, 0, -10, 16, 4.6, 200); confetti(c, 6.95, 0, 10, 16, 4.6, 200);
      c.shot(4.0, cam(L(0, 0, 8, 56), L(0, 0, 8.5, 46), L(0, 0, 7, 8)));
      c.shot(5.3, cam(L(0, 14, 5, 40), L(0, 9, 5.2, 34), L(0, 0, 3.6, 11)));
      c.shot(6.2, cam(L(0, 8, 3.2, 20), L(0, 6, 3.4, 16), L(0, 0, 2.6, 9.4)));
      c.shot(6.95, { type: 'push', subject: 'striker', framing: 'cowboy', az: 0.2, el: -0.03, dist: 8.5, push: 0.1 });
      c.shot(8.1, cam(L(0, 0, 4.5, 46), L(0, 0, 24, 40), L(0, 0, 14, 4), L(0, 0, 16, 4)));
    }
    // ───────── 2 · BASKETBALL: dunk from the roof (10–16) ─────────
    if (inSeg(10, 16)) {
      const roof = H[1] + 1.4; c.prop('hball', { type: 'hoopBall', at: [A(1, -5, 4)[0], roof + 3.2, A(1, -5, 4)[1]], opts: {} });
      c.cast('dunker', { spec: baller(0), at: A(1, -6, 4), heading: hd(1, 0.35), idle: 'idleBouncy', lift: roof }); c.t0('dunker', 'express', 'determined');
      fans(c, 1, 8, -11, 11, 22, 10.5, 0);
      const rim = A(1, 0, 9.2), ry = H[1] + 6.2;
      c.at(11.6, 'dunker', 'faceTo', { x: rim[0], z: rim[1] }); c.at(11.7, 'dunker', 'moveTo', [A(1, 0, 6.4)], { style: 'run' });
      c.at(12.5, 'dunker', 'play', 'jump');
      c.at(12.6, null, 'propPath', 'hball', [[0, A(1, 0, 6.4)[0], roof + 5.5, A(1, 0, 6.4)[1]], [0.3, rim[0], ry + 0.9, rim[1] - 0.2], [0.45, rim[0], ry - 0.2, rim[1]], [0.9, rim[0], roof + 0.6, rim[1] + 0.2]]);
      c.prop('hoopSwish', { type: 'hoopBall', at: [0, -50, 0], opts: {}, hidden: true });
      confetti(c, 13.1, 1, 0, 19, 9, 140);
      c.at(13.2, 'dunker', 'express', 'joy'); c.at(13.3, 'dunker', 'play', 'cheer');
      c.shot(10.0, cam(L(1, 0, 8, 58), L(1, 0, 9, 48), L(1, 0, 8, 6)));
      c.shot(11.5, cam(L(1, -12, 18, 40), L(1, -8, 18, 36), L(1, 0, 16, 6)));
      c.shot(12.4, cam(L(1, 6, 16, 30), L(1, 4, 18, 24), L(1, 0, 18.4, 9.2)));
      c.shot(13.1, { type: 'push', subject: 'dunker', framing: 'cowboy', az: 0.25, el: 0.15, dist: 9, push: 0.1 });
      c.shot(14.4, cam(L(1, 0, 6, 50), L(1, 0, 20, 44), L(1, 0, 10, 4), L(1, 0, 15, 4)));
    }
    // ───────── 3 · BOXING: giant gloves + sparring (16–22) ─────────
    if (inSeg(16, 22)) {
      const [rx, rz] = A(2, 0, 16); c.prop('ring', { type: 'boxingRing', at: [rx, 0.05, rz], ry: pl[2].ry, opts: { s: 11 } });
      const ringY = 1.0, A0 = A(2, -2.4, 16), B0 = A(2, 2.4, 16);
      c.cast('boxA', { spec: boxer(0), at: A0, heading: pl[2].ry + P / 2 * 0 + Math.PI / 2, idle: 'idleBouncy', lift: ringY }); c.cast('boxB', { spec: boxer(1), at: B0, heading: pl[2].ry - Math.PI / 2, idle: 'idleBouncy', lift: ringY });
      c.t0('boxA', 'express', 'angry'); c.t0('boxB', 'express', 'angry');
      fans(c, 2, 6, -11, 11, 23.5, 16.5, 1);
      for (let i = 0; i < 8; i++) { const t = 16.7 + i * 0.62; c.at(t, i % 2 ? 'boxB' : 'boxA', 'play', 'castForward'); c.at(t + 0.2, i % 2 ? 'boxA' : 'boxB', 'play', 'reactShock'); }
      c.prop('gloves', { type: 'boxingHouse', at: [A(2, 0, 0)[0], 0, A(2, 0, 0)[1]], ry: pl[2].ry, opts: { punches: Array.from({ length: 8 }, (_, i) => abs(c, 16.8 + i * 0.62)) }, hidden: true });
      c.shot(16.0, cam(L(2, 0, 9, 56), L(2, 0, 9.5, 46), L(2, 0, 7, 6)));
      c.shot(17.0, cam(L(2, 10, 5, 34), L(2, 5, 5.4, 28), L(2, 0, 4.6, 16)));
      c.shot(18.4, { type: 'push', subject: 'boxA', framing: 'cowboy', az: 0.4, el: -0.02, dist: 9, push: 0.1 });
      c.shot(19.7, { type: 'push', subject: 'boxB', framing: 'cowboy', az: -0.4, el: -0.02, dist: 9, push: 0.1 });
      c.shot(20.9, cam(L(2, -8, 12, 40), L(2, 4, 14, 36), L(2, 0, 6.5, 9)));
    }
    // ───────── 4 · SURF: a wave runs down the street (22–28) ─────────
    if (inSeg(22, 28)) {
      const z0 = pl[3].z + 70, V = 24, zw = (dt) => z0 - V * dt;      // wave front travels at V studs/s from 22.2 s
      c.prop('wave', { type: 'surfWave', at: [0, 0, z0], ry: 0, opts: { w: 15, h: 7 } });
      c.prop('board', { type: 'surfboard', at: [0, 2.6, z0 - 3.9], ry: 0, face: 'path', opts: {} });
      c.cast('surfer', { spec: surfer(), at: [0, z0 - 3.9], heading: P, idle: 'idle' }); c.t0('surfer', 'express', 'joy'); c.at(22.0, 'surfer', 'ride', 'board', [0, 0.55, 0]);
      c.at(22.2, null, 'propPath', 'wave', [[0, 0, 0, z0], [5.4, 0, 0, z0 - V * 5.4]]);
      const bk = []; for (let i = 0; i <= 9; i++) { const dt = i * 0.6; bk.push([dt, 3.4 * Math.sin(dt * 1.3), 2.6 + 0.3 * Math.sin(dt * 3), zw(dt) - 3.9]); }
      c.at(22.2, null, 'propPath', 'board', bk);
      for (const t of [24.0, 26.0]) c.at(t, 'surfer', 'play', 'jump');
      fans(c, 3, 6, -11, 11, 23, 22.5, 2);
      const w = (t) => zw(t - 22.2);
      c.shot(22.0, cam([0, 3.2, w(22.2) - 30], [0, 3.6, w(23.4) - 56], [0, 3.8, w(22.2) - 8], [0, 4.2, w(23.4) - 16]));          // wave rolling at the lens, surfer in front
      c.shot(23.4, cam([17, 4.6, w(23.4) - 6], [17, 4.8, w(24.8) - 6], [0, 3.6, w(23.4) - 2], [0, 3.6, w(24.8) - 2]));          // side profile, tracking
      c.shot(24.8, cam([8, 8.0, w(24.8) + 26], [6, 8.6, w(26.2) + 26], [0, 3.4, w(24.8) - 6], [0, 3.6, w(26.2) - 6]));          // from behind, over the crest
      c.shot(26.2, cam([-6, 22, w(26.2) + 30], [8, 34, w(27.6) + 20], [0, 2, w(26.2) - 30], [0, 2, w(27.6) - 30]));              // crane over the street
    }
    // ───────── 5 · F1 LUXE: pit stop, WOW (28–36) ─────────
    if (inSeg(28, 36)) {
      const z4 = pl[4].z;
      c.prop('f1', { type: 'f1Car', at: [-4.5, 0.1, z4 + 90], ry: P, face: 'path', opts: { pitAt: abs(c, 31.0), s: 1.2 } });
      c.at(28.2, null, 'propPath', 'f1', [[0, -4.5, 0.1, z4 + 90], [2.6, -4.5, 0.1, z4 + 14], [2.95, -4.5, 0.1, z4 + 2]]);
      c.at(31.0 + 1.9, null, 'propPath', 'f1', [[0, -4.5, 0.1, z4 + 2], [0.5, -4.5, 0.1, z4 - 2], [1.6, -4.5, 0.1, z4 - 60], [3.0, -4.5, 0.1, z4 - 220]]);
      const crew = [[-3.2, z4 + 5], [-5.8, z4 + 5], [-3.2, z4 - 1.5], [-5.8, z4 - 1.5], [-4.5, z4 + 9.6], [-4.5, z4 - 6]];
      crew.forEach(([x, z], i) => { const sx = x > -4.5 ? 1 : -1; c.cast('mech' + i, { spec: mechanic(i), at: [x + sx * (i < 4 ? 14 : 0), z + (i < 4 ? 0 : 10 * (i === 4 ? 1 : -1))], heading: i < 4 ? (sx > 0 ? -P / 2 : P / 2) : (i === 4 ? P : 0), idle: 'idleBouncy' }); c.t0('mech' + i, 'express', 'determined'); if (i < 4) c.at(30.2 + i * 0.05, 'mech' + i, 'moveTo', [[x, z]], { style: 'run' }); for (let k = 0; k < 4; k++) if (i < 4) c.at(31.35 + k * 0.1, 'mech' + i, 'play', 'castForward'); });
      c.cast('driver', { spec: mechanic(5), at: [-4.5, z4 + 9.8], heading: P, idle: 'idle', hidden: true });
      fans(c, 4, 9, -12, 12, 23, 28.5, 4);
      confetti(c, 32.9, 4, 9.6, 14, 8, 260);
      c.shot(28.0, cam(L(4, 0, 10, 60), L(4, 0, 11, 52), L(4, 2, 9, 0)));
      c.shot(29.1, cam([8, 4, z4 + 50], [6, 3.2, z4 + 22], [-4.5, 1.6, z4 + 20], [-4.5, 1.8, z4 + 4]));
      c.shot(30.6, cam([6, 3.6, z4 + 19], [4, 3.2, z4 + 13], [-4.5, 1.8, z4 + 2], [-4.5, 1.8, z4 + 2]));
      c.shot(31.5, cam([3.5, 3.2, z4 + 12], [2.5, 3.0, z4 + 9], [-4.5, 1.8, z4 + 2], [-4.5, 1.8, z4 + 2]));
      c.shot(32.4, cam([-1, 4.5, z4 + 24], [-1, 5.5, z4 + 4], [-4.5, 2, z4 - 4], [-4.5, 2, z4 - 30]));
      c.shot(33.6, cam([6, 4, z4 - 10], [4, 4.4, z4 - 60], [-4.5, 2, z4 - 80], [-4.5, 2, z4 - 190]));
      c.shot(34.6, cam(L(4, 0, 30, 70), L(4, 0, 16, 44), L(4, 4, 9, 0)));
    }
    // ───────── 6 · SKATE: roof ramp trick (36–42) ─────────
    if (inSeg(36, 42)) {
      const rf = H[5] + 1.4, wl = 11.8, R = 5.2;
      const P3 = (lx, y) => { const [x, z] = A(5, lx, 3); return [x, y, z]; };
      c.prop('skb', { type: 'skateboard', at: P3(-wl, rf + R + 0.6), ry: 0, opts: { yaw: pl[5].ry + Math.PI / 2, spins: [[abs(c, 40.55), 0.65]] } });
      c.cast('skater', { spec: skater(), at: [P3(-wl, 0)[0], P3(-wl, 0)[2]], heading: pl[5].ry + Math.PI / 2, idle: 'idleBouncy', lift: 0, scale: 1.5 }); c.t0('skater', 'express', 'determined'); c.at(36.2, 'skater', 'ride', 'skb', [0, 0.9, 0]);
      const keys = []; const path = [[0, -wl + 0.4, R + 0.6], [0.5, -wl + 1.5, 2.4], [1.0, -wl + 4.4, 0.7], [1.7, -2, 0.1], [2.3, 4, 0.1], [2.8, wl - 4.4, 0.9], [3.2, wl - 1.4, 2.8], [3.6, wl - 0.4, R + 1.6], [4.0, wl - 0.2, R + 3.6], [4.4, wl - 1.0, R + 1.0], [4.9, wl - 2.6, 1.8]];
      path.forEach(([dt, lx, dy]) => { const q = P3(lx, rf + dy); keys.push([dt, q[0], q[1], q[2]]); });
      c.at(36.8, null, 'propPath', 'skb', keys);
      confetti(c, 40.6, 5, 0, 18, 3, 120);
      fans(c, 5, 8, -11, 11, 23, 36.5, 3);
      const Y = (dy) => rf + dy + 1.6;                          // rider height on the roof
      c.shot(36.0, cam(L(5, 0, 9, 56), L(5, 0, 10, 46), L(5, 0, 15, 4)));
      c.shot(37.0, cam(L(5, -6, 18, 22), L(5, 2, 18, 20), L(5, -11, Y(4), 3), L(5, -4, Y(0.8), 3)));       // rolls in from the left ramp
      c.shot(38.2, cam(L(5, -2, 17, 20), L(5, 9, 17, 20), L(5, -4, Y(0.8), 3), L(5, 7.4, Y(1.6), 3)));        // across the deck
      c.shot(39.5, cam(L(5, 4, 19.5, 20), L(5, 8, 21.5, 20), L(5, 7.4, Y(1.6), 3), L(5, 11.4, Y(5), 3)));    // up the right ramp
      c.shot(40.4, cam(L(5, 4, 23, 17), L(5, 6, 23.5, 13), L(5, 11.6, Y(8.8), 3)));                          // the 360 in the air
      c.shot(41.4, cam(L(5, 0, 22, 40), L(5, 0, 32, 58), L(5, 0, 14, 3)));
    }
    // ───────── 7 · TENNIS: match on the roof (42–48) ─────────
    if (inSeg(42, 48)) {
      const rf = H[6] + 1.4, off7 = 8.2;
      const pa = A(6, -off7, 0), pb = A(6, off7, 0);
      c.prop('racketA', { type: 'racket', at: [0, -50, 0], opts: {} }); c.prop('racketB', { type: 'racket', at: [0, -50, 0], opts: {} });
      c.cast('tn0', { spec: tennisPro(0), at: pa, heading: hd(6, -P / 2), idle: 'idleBouncy', lift: rf, scale: 1.5 }); c.cast('tn1', { spec: tennisPro(1), at: pb, heading: hd(6, P / 2), idle: 'idleBouncy', lift: rf, scale: 1.5 });
      c.at(42, 'tn0', 'hold', 'racketA', 'handR', [0, 0, 0], [Math.PI, 0, 0]); c.at(42, 'tn1', 'hold', 'racketB', 'handR', [0, 0, 0], [Math.PI, 0, 0]);
      c.prop('tball', { type: 'tennisBall', at: [pa[0], rf + 3, pa[1]], opts: { r: 0.5 } });
      const hitY = rf + 3.4, ky = rf + 0.6, keys = [[0, ...[pa[0], hitY, pa[1]]]]; let tt = 0;
      for (let r = 0; r < 6; r++) { const from = r % 2 ? 'b' : 'a', fx = from === 'a' ? -off7 : off7, tx = from === 'a' ? off7 : -off7; const q = (lx, y) => { const [x, z] = A(6, lx, 0); return [x, y, z]; }; tt += 0.42; keys.push([tt, ...q(fx * 0.0 + (fx + tx) / 2 * 0.0 + (tx > 0 ? 3 : -3), ky)]); tt += 0.42; keys.push([tt, ...q(tx, hitY)]); }
      c.at(43.0, null, 'propPath', 'tball', keys);
      for (let r = 0; r < 6; r++) { const t = 43.0 + r * 0.84 - 0.1; c.at(t + 0.0, r % 2 ? 'tn1' : 'tn0', 'play', 'castForward'); }
      confetti(c, 47.0, 6, 0, 13, 4, 120);
      fans(c, 6, 8, -11, 11, 23, 42.5, 1);
      c.shot(42.0, cam(L(6, 0, 10, 56), L(6, 0, 11, 46), L(6, 0, 11, 4)));
      c.shot(43.0, cam(L(6, 0, 18, 20), L(6, 3, 19, 17), L(6, 0, 14.4, 0)));
      c.shot(44.4, cam(L(6, -14, 17.5, 9), L(6, -12, 17, 5), L(6, 5, 14.8, 0)));
      c.shot(45.7, cam(L(6, 14, 17.5, 9), L(6, 12, 17, 5), L(6, -5, 14.8, 0)));
      c.shot(46.8, cam(L(6, 0, 30, 36), L(6, 0, 40, 60), L(6, 0, 11, 4)));
    }
    // ───────── 8 · RUGBY: the pile (48–54) ─────────
    if (inSeg(48, 54)) {
      c.prop('rball', { type: 'rugbyBall', at: [A(7, 0, 22)[0], 1.8, A(7, 0, 22)[1]], opts: {} });
      c.cast('runner', { spec: rugbyPlayer(0, 0), at: A(7, 0, 23), heading: pl[7].ry + P, idle: 'idle' }); c.t0('runner', 'express', 'determined'); c.at(48, 'runner', 'hold', 'rball', 'handR', [0, 0, 0], [0, 0, 0]);
      c.at(48.6, 'runner', 'moveTo', [A(7, 0, 14.5)], { style: 'run' });
      const tk = [[-9, 17], [9, 17.5], [-9, 12.5], [9, 12.5], [-4, 20], [4, 20.5], [0, 8.8]];
      tk.forEach(([lx, lz], i) => { const [x, z] = A(7, lx * 1.6, lz + 3); c.cast('tk' + i, { spec: rugbyPlayer(i + 1, 1), at: [x, z], heading: hd(7, lx > 0 ? P / 2 : -P / 2), idle: 'idleBouncy' }); c.t0('tk' + i, 'express', 'angry'); c.at(49.0 + i * 0.05, 'tk' + i, 'moveTo', [A(7, (i % 3 - 1) * 0.9, 14.6 + (i % 2) * 0.9)], { style: 'run' }); c.at(50.0 + i * 0.04, 'tk' + i, 'play', 'jump'); c.at(50.4 + i * 0.05, 'tk' + i, 'lie', 1); });
      c.at(50.35, 'runner', 'lie', 1);
      c.at(52.4, 'runner', 'express', 'sad');
      confetti(c, 50.4, 7, 0, 3, 14.6, 80);
      fans(c, 7, 8, -11, 11, 23.8, 48.5, 2);
      c.shot(48.0, cam(L(7, 0, 8, 56), L(7, 0, 9, 46), L(7, 0, 7, 8)));
      c.shot(49.0, cam(L(7, 14, 9, 36), L(7, 9, 9.4, 31), L(7, 0, 3.0, 15)));
      c.shot(50.0, cam(L(7, -9, 9, 31), L(7, -5, 9.2, 27), L(7, 0, 2.4, 14.6)));
      c.shot(50.9, cam(L(7, 6, 9, 24), L(7, 3, 12, 20), L(7, 0, 1.6, 14.6)));
      c.shot(52.2, cam(L(7, 0, 6, 40), L(7, 0, 22, 52), L(7, 0, 5, 12)));
    }
    // ───────── finale: pull back over the whole street, confetti everywhere (54–60) ─────────
    if (inSeg(54, 60)) {
      c.shot(54.0, cam([0, 10, 40], [0, 24, -10], [0, 8, -110], [0, 8, -150]));
      c.shot(56.4, cam([0, 24, -20], [0, 74, 70], [0, 4, -120], [0, 6, -130]));
      for (const [k, t] of [[0, 54.4], [1, 54.7], [2, 55.0], [3, 55.3], [4, 55.6], [5, 55.9], [6, 56.2], [7, 56.5]]) confetti(c, t, k, 0, 14, 12, 120);
    }
  },
});
export const SEGMENTS = clip.SEGMENTS, buildScenes = clip.buildScenes, DURATION = clip.DURATION;
