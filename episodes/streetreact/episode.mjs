/** 10 s test clip · MEME STREET, THE HOUSES REACT. HUS jumps and the shock travels down the street house to house; the log-man knocks back; at the end the whole street jumps. No voice, music only. */
import { makeClip, HUS, kid67, PALMER, petrykSpec, mewer, npc, mourner, pl, A, L, hd, cam, P } from './lib.mjs';

export const MUSIC_FILE = new URL('../memestreet/music.mp3', import.meta.url).pathname;
const ZS = pl.map((p) => p.z);
const BOUNCES = [1.2, 1.55, 1.9, 2.25, 2.8];           // HUS house hops (the last one is the big one)
const HEIGHTS = [1.8, 2.4, 3.2, 4.2, 7.0];
const KNOCKS = [4.3, 4.65, 5.0, 5.35];                  // the log-man answers
const ALLJUMP = 7.7;
const delay = (k) => 0.1 + Math.abs(ZS[k] - ZS[2]) / 120 + (pl[k].left === pl[2].left ? 0.06 : 0);
const AMP = [0.8, 0.8, 0.35, 1.6, 0.7, 0.7, 0.45, 0.45];

const clip = makeClip({
  id: 'streetreact', env: 'memeStreetBare', duration: 10, music: MUSIC_FILE, segs: [[0, 5], [5, 10]],
  setup(c, off) {
    // every house is a prop that can shake and jump; HUS's shakes echo what the others do
    for (let k = 0; k < 8; k++) {
      const shakes = [];
      if (k !== 2) BOUNCES.forEach((b) => shakes.push(b + delay(k)));
      if (k === 2) KNOCKS.forEach((t) => shakes.push(t + 0.05));
      if (k === 1 || k === 5 || k === 0 || k === 4) KNOCKS.forEach((t) => shakes.push(t + 0.25 + Math.abs(ZS[k] - ZS[3]) / 150));
      if (k !== 2) shakes.push(ALLJUMP + 0.05);
      const jumps = [[ALLJUMP, 3.6 - (k % 3) * 0.4], [ALLJUMP + 0.6, 2.2]];
      const [x, z] = A(k, 0, 0);
      const opts = { k, shakes: c.shifted(shakes), amp: AMP[k], jumps: jumps.map(([t, h]) => [+(t - off).toFixed(3), h]) };
      if (k === 2) { opts.bounces = c.shifted([...BOUNCES, ALLJUMP, ALLJUMP + 0.6]); opts.heights = [...HEIGHTS, 3.6, 2.2]; }
      if (k === 3) opts.knocks = c.shifted(KNOCKS);
      c.prop('house' + k, { type: 'streetHouse', at: [x, 0, z], ry: pl[k].ry, opts });
    }
    // narrator on the pavement opposite, jumping back when the house jumps
    c.cast('hus', { spec: HUS, at: A(2, 8, 28), heading: hd(2, 0.2), idle: 'idle' }); c.t0('hus', 'express', 'surprise');
    BOUNCES.forEach((b, i) => c.at(b + 0.02, 'hus', 'play', 'jump'));
    c.at(4.4, 'hus', 'express', 'shock'); c.at(ALLJUMP, 'hus', 'express', 'joy');
    // each yard reacts with its own gesture, delayed like the shake travels
    [[-10, 22], [-3, 26], [5, 23], [11, 26]].forEach(([lx, lz], i) => { const [x, z] = A(1, lx, lz); c.cast('kid' + i, { spec: kid67(i), at: [x, z], heading: hd(1), idle: 'idleBouncy' }); BOUNCES.forEach((b) => c.at(b + delay(1) + 0.1 + i * 0.04, 'kid' + i, 'play', 'reactShock')); });
    const [px, pz] = A(4, 1.5, 20); c.cast('palmer', { spec: PALMER, at: [px, pz], heading: hd(4, P / 2), idle: 'idle' }); BOUNCES.forEach((b) => c.at(b + delay(4) + 0.1, 'palmer', 'play', 'coldHug'));
    [[-6, 15], [0, 17], [6, 15]].forEach(([lx, lz], i) => { const [x, z] = A(5, lx, lz); c.cast('mew' + i, { spec: mewer(i), at: [x, z], heading: hd(5), idle: 'idle' }); BOUNCES.forEach((b) => c.at(b + delay(5) + 0.1 + i * 0.05, 'mew' + i, 'play', 'reactShock')); });
    [[-9, 13], [-3, 13], [3, 13], [9, 13], [-6, 19], [0, 19], [6, 19]].forEach(([lx, lz], i) => { const [x, z] = A(6, lx, lz); c.cast('npc' + i, { spec: npc(i), at: [x, z], heading: hd(6), idle: 'idle' }); for (let t = 0.3; t < 10; t += 1.2) c.at(t, 'npc' + i, 'overlay', 'wave'); });
    for (let i = 0; i < 7; i++) { const [x, z] = A(7, (i % 2 ? 1.5 : -1.5), 8.5 + i * 1.6); c.cast('m' + i, { spec: mourner(i), at: [x, z], heading: hd(7, P), idle: 'idleSad' }); BOUNCES.forEach((b) => c.at(b + delay(7) + 0.1, 'm' + i, 'play', 'reactShock')); }
    const [kx, kz] = A(0, 3, 16); c.cast('pk', { spec: petrykSpec('kid', 0), at: [kx, kz], heading: hd(0, 0.2), idle: 'idleBouncy' }); BOUNCES.forEach((b) => c.at(b + delay(0) + 0.1, 'pk', 'play', 'reactShock')); c.at(0.2, 'pk', 'express', 'joy');
    // shots
    c.shot(0.0, cam(L(2, 6, 7, 52), L(2, 3, 8, 44), L(2, 0, 12, 0)));
    c.shot(1.05, cam([-9, 4.2, -62], [-9, 4.6, -74], [0, 8, -170], [0, 8, -190]));
    c.shot(2.9, cam([0, 62, -64], [0, 50, -76], [0, 0, -88], [0, 0, -96]));
    c.shot(4.1, cam(L(3, 0, 10, 40), L(3, 0, 14, 33), L(3, 0, 12, 0)));
    c.shot(5.9, cam([2, 5.4, -10], [2, 5.8, -150], [-16, 7, -60], [-16, 7, -200]));
    c.shot(7.5, cam([0, 14, -36], [0, 40, 10], [0, 8, -112], [0, 6, -120]));
    c.shot(8.8, cam([0, 42, 14], [0, 86, 62], [0, 4, -112], [0, 8, -120]));
    if (off <= ALLJUMP + 0.1 && ALLJUMP + 0.1 < off + 5) c.S.actions.push([+(ALLJUMP + 0.1 - off).toFixed(3), null, 'fx', 'confetti', { center: [0, 6, -100], count: 320, duration: 3.2, spread: 60, height: 24 }]);
  },
});
export const SEGMENTS = clip.SEGMENTS, buildScenes = clip.buildScenes, DURATION = clip.DURATION;
