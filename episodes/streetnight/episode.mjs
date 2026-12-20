/** 10 s test clip · MEME STREET AT NIGHT (neon). No voice, music only. All eight houses alive, camera: aerial reveal → street-level glide → HUS jumping → crane up. */
import { makeClip, HUS, kid67, PALMER, petrykSpec, mewer, npc, mourner, pl, A, L, hd, cam, P } from './lib.mjs';

export const MUSIC_FILE = new URL('../memestreet/music.mp3', import.meta.url).pathname;
const clip = makeClip({
  id: 'streetnight', env: 'memeStreetNight', duration: 10, music: MUSIC_FILE, segs: [[0, 5], [5, 10]],
  setup(c, off) {
    c.S.lighting = undefined;
    // narrator strolling down the middle of the street
    c.cast('hus', { spec: HUS, at: [0, 30], heading: P, idle: 'idle' }); c.t0('hus', 'express', 'happy');
    if (off === 0) c.at(0.4, 'hus', 'moveTo', [[0, -40]], { style: 'walk' });
    else c.cast('hus', { spec: HUS, at: [0, -9], heading: P, idle: 'idle' });
    const bounces = [1.0, 1.35, 1.7, 3.9, 4.25, 4.6, 5.3, 5.65, 6.0, 7.6, 7.95, 8.3];
    const [hx, hz] = A(2, 0, 0); c.prop('husHouse', { type: 'husHouse', at: [hx, 0, hz], ry: pl[2].ry, opts: { bounces: c.shifted(bounces), heights: bounces.map((_, i) => 1.8 + (i % 3) * 1.4), dur: 0.22 } });
    const [tx, tz] = A(3, 0, -0.5); c.prop('tung', { type: 'tungBat', at: [tx, 12.2, tz], ry: pl[3].ry, opts: { s: 1.5, knocks: c.shifted(Array.from({ length: 16 }, (_, i) => 0.4 + i * 0.6)) } });
    [[-10, 22], [-3, 26], [5, 23], [11, 26]].forEach(([lx, lz], i) => { const [x, z] = A(1, lx, lz); c.cast('kid' + i, { spec: kid67(i), at: [x, z], heading: hd(1), idle: 'idleBouncy' }); for (let t = 0.2 + i * 0.05; t < 10; t += 1.3) c.at(t, 'kid' + i, 'play', 'sixSeven'); });
    const [px, pz] = A(4, 1.5, 20); c.cast('palmer', { spec: PALMER, at: [px, pz], heading: hd(4, P / 2), idle: 'idle' }); c.at(0.2, 'palmer', 'play', 'coldHug');
    [[-6, 15], [0, 17], [6, 15]].forEach(([lx, lz], i) => { const [x, z] = A(5, lx, lz); c.cast('mew' + i, { spec: mewer(i), at: [x, z], heading: hd(5), idle: 'idle' }); c.at(0.4 + i * 0.2, 'mew' + i, 'overlay', 'armsCross'); });
    [[-9, 13], [-3, 13], [3, 13], [9, 13], [-6, 19], [0, 19], [6, 19]].forEach(([lx, lz], i) => { const [x, z] = A(6, lx, lz); c.cast('npc' + i, { spec: npc(i), at: [x, z], heading: hd(6), idle: 'idle' }); for (let t = 0.3; t < 10; t += 1.2) c.at(t, 'npc' + i, 'overlay', 'wave'); });
    for (let i = 0; i < 7; i++) { const [x, z] = A(7, (i % 2 ? 1.5 : -1.5), 8.5 + i * 1.6); c.cast('m' + i, { spec: mourner(i), at: [x, z], heading: hd(7, P), idle: 'idleSad' }); for (let t = 0.8 + i * 0.05; t < 10; t += 2.2) c.at(t, 'm' + i, 'overlay', 'nod'); }
    const [kx, kz] = A(0, 3, 16); c.cast('pk', { spec: petrykSpec('kid', 0), at: [kx, kz], heading: hd(0, 0.2), idle: 'idleBouncy' }); c.at(0.2, 'pk', 'express', 'joy'); c.at(0.3, 'pk', 'talk', 10, 1.6);
    // shots (global seconds)
    c.shot(0.0, cam([0, 66, 134], [0, 34, 70], [0, 4, -110], [0, 5, -122]));
    c.shot(2.6, cam([-4, 5.4, 30], [3, 5.8, -34], [0, 8, -110], [0, 8, -160]));
    c.shot(5.0, cam(L(2, 6, 7, 50), L(2, 3, 8, 42), L(2, 0, 12, 0)));
    c.shot(6.7, cam(L(7, -3, 6, 44), L(7, 4, 7, 38), L(7, 0, 12, 0)));
    c.shot(7.6, cam([0, 10, -92], [0, 36, -40], [0, 8, -150], [0, 6, -150]));
    c.shot(8.7, cam([0, 38, -30], [0, 80, 40], [0, 4, -130], [0, 8, -130]));
    c.S.actions.push(...(off <= 7.7 && 7.7 < off + 5 ? [[+(7.7 - off).toFixed(3), null, 'fx', 'confetti', { center: [A(2, 0, 22)[0], 6, A(2, 0, 22)[1]], count: 260, duration: 3.2, spread: 18, height: 22 }]] : []));
  },
});
export const SEGMENTS = clip.SEGMENTS, buildScenes = clip.buildScenes, DURATION = clip.DURATION;
