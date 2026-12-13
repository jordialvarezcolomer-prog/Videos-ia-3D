/**
 * EPISODE · "Legends" (16 lines, ~79 s): In this town nobody is ever forgotten.
 * A marble town above the clouds, everybody with a halo. A tribute to Kobe Bryant (+ Gianna), Diogo Jota, Diego Maradona, Avicii,
 * Michael Jackson and Stephen Hawking, each remembered in the look they are known for. Only public facts, no invented quotes.
 * voice.flac = the user's narration;  music.mp3 = sad piano + strings composed for the episode (numpy synthesis).
 * Sets: legendsHeaven (src/scene/heaven.js, lighting 'heaven'); cast: library/legends_cast.js; props: scene/props_heaven.js.
 */
import { readFileSync } from 'node:fs';
import { KOBE, GIANNA, JOTA, MARADONA, AVICII, MJ, HAWKING, angelSpec } from '../../src/library/legends_cast.js';
import { LEGENDS } from '../../src/scene/heaven.js';

const ALIGN = JSON.parse(readFileSync(new URL('./align.json', import.meta.url)));
export const AUDIO = new URL('./voice.flac', import.meta.url).pathname;
export const MUSIC_FILE = new URL('./music.mp3', import.meta.url).pathname;
export const DURATION = ALIGN.duration;
const W = ALIGN.words;
const T = (n) => W.find((w) => w.line === n).t;
const TW = (n, k) => W.filter((w) => w.line === n)[k].t;
const EMPH = new Set(['town', 'nobody', 'forgotten', 'halo', 'legend', 'twenty-four', 'four', 'kobe', 'bryant', 'rings', 'mamba', 'mentality', 'gianna', 'jota', 'maradona', 'god', 'century', 'champion', 'avicii', 'levels', 'danced', 'jackson', 'pop', 'glove', 'moonwalk', 'thriller', 'hawking', 'stars', 'time', 'die', 'never', 'legends', 'soon']);
const key = (w) => w.toLowerCase().replace(/[^a-z'-]/g, '');
const P = Math.PI;

function segment(id, environment, first, last, fill) {
  const S = { id, environment, first, last, cast: {}, props: {}, ropes: [], actions: [], shots: [], fx: [] };
  const c = {
    S,
    cast: (k, spec) => { S.cast[k] = spec; },
    prop: (k, spec) => { S.props[k] = spec; },
    at: (n, dt, who, verb, ...args) => S.actions.push([T(n) + dt, who, verb, ...args]),
    atw: (n, k, dt, who, verb, ...args) => S.actions.push([TW(n, k) + dt, who, verb, ...args]),
    t0: (who, verb, ...args) => S.actions.push([-1, who, verb, ...args]),
    shot: (n, spec, dt = 0) => S.shots.push({ line: n, t: T(n) + dt, ...spec }),
    shotw: (n, k, spec, dt = 0) => S.shots.push({ line: n, t: TW(n, k) + dt, ...spec }),
  };
  fill(c); return S;
}
const cam = (from, to, target, tTarget) => ({ type: 'static', framing: 'wide', ease: 'camera', from: { pos: from, target }, to: { pos: to, target: tTarget || target } });
const talk = (c, n, k, d, dt = 0) => c.at(n, dt, k, 'talk', d);
const L = (k) => LEGENDS[k].at;
/** camera relative to a legend's stage: (dx,h,dist) → (dx2,h2,dist2), looking at (tx, ty) above the stage centre */
const fr = (k, [dx, h, d], [dx2, h2, d2], ty = 4.6, ty2 = ty, tx = 0) => { const [sx, sz] = L(k); return cam([sx + dx, h, sz + d], [sx + dx2, h2, sz + d2], [sx + tx, ty, sz], [sx + tx, ty2, sz]); };
/** a legend standing on his stage (top y = 0.5), facing the camera (+Z) */
const stand = (c, id, spec, k, dx = 0, dz = 0, o = {}) => c.cast(id, { spec, at: [L(k)[0] + dx, L(k)[1] + dz], heading: 0, lift: 0.5, idle: 'idle', ...o });
/** a ring of townsfolk (angels) round a stage */
const folk = (c, id, k, mode, o = {}) => c.prop(id, { type: 'angelCrowd', at: [0, 0, 0], ...o.p, opts: { count: 16, ring: [10.5, 19], face: L(k), seed: 21, mode, spacing: 3.6, clear: [[0, 0, 0]], ...o.opts } });

// the town always: a few angels along the avenue, left and right
function avenue(c, k = 'kobe', mode = 'idle') {
  c.prop('folkL', { type: 'angelCrowd', at: [0, 0, 0], opts: { count: 14, area: [-30, -50, -23, 40], face: [0, -5], seed: 3, mode, spacing: 4 } });
  c.prop('folkR', { type: 'angelCrowd', at: [0, 0, 0], opts: { count: 14, area: [23, -50, 30, 40], face: [0, -5], seed: 4, mode, spacing: 4 } });
}

// ═══════════════════════════════ SEGMENTS ═══════════════════════════════
export const SEGMENTS = [
  // ═══ 1–2 · THE HOOK: we rise through the clouds into the town; every angel has a halo ═══
  segment('A_town', 'legendsHeaven', 1, 2, (c) => {
    // the legends are already there on their stages; the camera flies down the whole avenue so every name plaque goes past
    c.prop('folkL', { type: 'angelCrowd', at: [0, 0, 0], opts: { count: 40, area: [-30, -190, -23, 44], face: [0, -60], seed: 3, spacing: 4.2 } });
    c.prop('folkR', { type: 'angelCrowd', at: [0, 0, 0], opts: { count: 40, area: [23, -190, 30, 44], face: [0, -60], seed: 4, spacing: 4.2 } });
    stand(c, 'kobe', KOBE, 'kobe'); stand(c, 'gianna', GIANNA, 'kobe', 3.4, 0.6);
    stand(c, 'jota', JOTA, 'jota'); stand(c, 'dm', MARADONA, 'maradona');
    stand(c, 'av', AVICII, 'avicii'); stand(c, 'mj', MJ, 'mj');
    const [hx, hz] = L('hawking');
    c.prop('chair', { type: 'wheelchair', at: [hx, 0.5, hz], ry: 0 });
    c.cast('sh', { spec: HAWKING, at: [hx, hz - 0.2], heading: 0, lift: 1.3, idle: 'sit' });
    for (const k of ['kobe', 'gianna', 'jota', 'dm', 'av', 'mj', 'sh']) c.t0(k, 'express', 'happy');
    c.prop('ballK', { type: 'basketball', at: [-5.2, 0.5, -1.2], opts: { r: 0.85 } });
    // one continuous, fairly quick flight (linear = constant speed) from the gate to the portal, high enough to clear the heads
    c.cast('ang', { spec: angelSpec(1), at: [4.4, 31], heading: 0, idle: 'idle' }); c.t0('ang', 'express', 'happy');
    c.cast('ang2', { spec: angelSpec(6), at: [-3.6, 31.6], heading: 0.35, idle: 'idle' }); c.t0('ang2', 'express', 'joy');
    // line 1: one FAST pass down the whole avenue (constant speed), every plaque flashes by …
    c.shot(1, { type: 'static', framing: 'wide', ease: 'linear', from: { pos: [0, 10.5, 70], target: [0, 3.5, 36] }, to: { pos: [0, 9.5, -140], target: [0, 4.5, -172] } });
    // … then line 2 changes plane: high wide over the town, a low look at the clouds, and the halo up close
    c.shot(2, cam([-25, 15, 52], [-21, 17, 42], [0, 6, -20]));
    c.shotw(2, 4, cam([14, 3.6, 38], [9, 4.4, 38], [-2, 9, -6]), -0.1);
    c.shotw(2, 9, cam([10.0, 6.6, 36.4], [8.4, 6.7, 35.2], [4.4, 5.7, 31]), -0.15);
    c.atw(2, 9, 0, 'ang', 'lookAt', [10, 6.2, 60]);
  }),

  // ═══ 3–4 · KOBE BRYANT (+ Gianna) ═══
  segment('B_kobe', 'legendsHeaven', 3, 4, (c) => {
    avenue(c);
    stand(c, 'kobe', KOBE, 'kobe'); c.t0('kobe', 'express', 'determined');
    stand(c, 'gianna', GIANNA, 'kobe', 3.4, 0.6, { hidden: true });
    c.prop('ball', { type: 'basketball', at: [-5.2, 0.5, -1.2], opts: { r: 0.85 } });
    c.prop('rings', { type: 'championRings', at: [0, 15, 0], opts: { r: 3.4 }, hidden: true });
    c.prop('mamba', { type: 'nameSign', at: [-11, 0.5, 5], ry: 0.5, opts: { text: 'MAMBA MENTALITY', w: 7.5, h: 2.0, color: '#2a1245', ink: '#fdb927', post: true }, hidden: true });
    folk(c, 'fans', 'kobe', 'idle', { opts: { count: 12, ring: [12, 20], seed: 33 } });
    c.shot(3, fr('kobe', [-13, 5.6, 33], [-9, 6.2, 27], 5.2));
    c.at(3, 0.3, 'kobe', 'express', 'determined');
    c.atw(3, 7, -0.25, 'kobe', 'faceTo', { x: L('kobe')[0], z: -80 });
    c.shotw(3, 6, fr('kobe', [3.2, 6.2, 12.5], [1.8, 6.0, 10.5], 4.4), -0.1);
    c.atw(3, 10, -0.1, 'kobe', 'faceTo', { x: L('kobe')[0], z: 60 }); c.atw(3, 10, 0, 'kobe', 'express', 'happy'); c.atw(3, 10, 0.2, 'kobe', 'overlay', 'pointUp');
    c.shotw(3, 10, fr('kobe', [-2.2, 5.0, 11], [-1.2, 5.3, 9.2], 4.8), -0.1);
    c.shot(4, fr('kobe', [-15, 3.2, 13], [-12, 4.0, 11], 5.0), -0.0);
    c.atw(4, 4, -0.1, null, 'propShow', 'rings');
    c.shotw(4, 4, cam([0, 4.2, 15], [0, 6.0, 17], [0, 12.5, 0], [0, 14, 0]), -0.1);
    c.atw(4, 8, -0.1, null, 'propShow', 'mamba');
    c.shotw(4, 8, fr('kobe', [-8.5, 5.2, 12.5], [-6.5, 5.4, 11], 4.8, 5.0, -2), -0.1);
    c.atw(4, 8, 0.1, 'kobe', 'overlay', 'talkGesture'); c.atw(4, 10, 0, 'kobe', 'express', 'determined');
    c.atw(4, 17, -0.2, 'gianna', 'show'); c.atw(4, 17, 0, 'gianna', 'express', 'happy'); c.atw(4, 17, 0.4, 'gianna', 'overlay', 'wave');
    c.atw(4, 17, 0, 'kobe', 'express', 'happy'); c.atw(4, 17, 0, 'kobe', 'lookAt', [L('kobe')[0] + 3.4, 4, L('kobe')[1] + 0.6]);
    c.shotw(4, 17, fr('kobe', [-0.6, 6.0, 20], [0.6, 5.6, 16.5], 4.6, 4.6, 1.5), -0.1);
  }),

  // ═══ 5–6 · DIOGO JOTA ═══
  segment('C_jota', 'legendsHeaven', 5, 6, (c) => {
    avenue(c);
    stand(c, 'jota', JOTA, 'jota'); c.t0('jota', 'express', 'happy');
    c.prop('ball', { type: 'soccerBall', at: [L('jota')[0] + 3.2, 1.05, L('jota')[1] + 1.4], opts: { r: 0.55 } });
    c.prop('cup', { type: 'trophy', at: [L('jota')[0] - 4.8, 0.5, L('jota')[1] + 0.5], opts: { s: 1.3 }, hidden: true });
    folk(c, 'happy', 'jota', 'cheer', { opts: { count: 14, ring: [11, 19], seed: 51 } });
    folk(c, 'sad', 'jota', 'sad', { opts: { count: 14, ring: [11, 19], seed: 52 }, p: { hidden: true } });
    c.shot(5, cam([-0.5, 5.8, -14], [-4.5, 5.8, -19], [-7, 5.4, -34]));
    c.at(5, 0.4, 'jota', 'overlay', 'wave');
    c.atw(5, 3, -0.3, 'jota', 'faceTo', { x: L('jota')[0], z: -90 });
    c.shotw(5, 3, fr('jota', [4.5, 6.4, 12], [2.0, 6.2, 10.5], 4.4), -0.1);
    c.atw(5, 6, -0.1, 'jota', 'faceTo', { x: L('jota')[0], z: 60 }); c.atw(5, 6, 0, null, 'propShow', 'cup'); c.atw(5, 6, 0, 'jota', 'express', 'joy'); c.atw(5, 6, 0.1, 'jota', 'overlay', 'cheer');
    c.shotw(5, 6, fr('jota', [-8.5, 3.4, 13], [-6.5, 3.8, 11.2], 5.2), -0.1);
    // 6 · he left us too soon: the town goes quiet
    c.at(6, 0, 'jota', 'express', 'sad'); c.at(6, 0.1, null, 'propShow', 'happy', false); c.at(6, 0.1, null, 'propShow', 'sad', true);
    c.at(6, 0.4, 'jota', 'lookAt', [L('jota')[0] + 4, 60, L('jota')[1] - 40]);
    c.shot(6, fr('jota', [1.0, 2.6, 17], [0.4, 3.0, 14], 8.2, 9.0));
    c.shotw(6, 6, cam([-19, 11, -12], [-22, 15, -6], [-7, 6, -34]), -0.1);
  }),

  // ═══ 7–8 · DIEGO MARADONA ═══
  segment('D_maradona', 'legendsHeaven', 7, 8, (c) => {
    avenue(c);
    stand(c, 'dm', MARADONA, 'maradona'); c.t0('dm', 'express', 'determined');
    c.prop('ball', { type: 'soccerBall', at: [L('maradona')[0] + 1.6, 1.05, L('maradona')[1] + 2.4], opts: { r: 0.55 } });
    c.prop('cup', { type: 'trophy', at: [L('maradona')[0] + 5.2, 0.5, L('maradona')[1] + 0.4], opts: { s: 1.5 } });
    for (const [i, s] of [[0, -1], [1, 1]]) c.prop('flag' + i, { type: 'flag', at: [L('maradona')[0] + s * 11, 0.5, L('maradona')[1] - 2], ry: 0, opts: { country: 'argentina', size: 8, pole: 14 } });
    folk(c, 'fans', 'maradona', 'cheer', { opts: { count: 16, ring: [11, 19], seed: 61 }, p: { hidden: true } });
    c.shot(7, cam([-4, 6.0, -52], [-1, 6.2, -56.5], [7, 5.4, -68]));
    c.at(7, 0.2, 'dm', 'express', 'determined');
    c.atw(7, 3, -0.1, 'dm', 'express', 'smug'); c.atw(7, 3, 0.15, 'dm', 'overlay', 'pointUp');
    c.shotw(7, 3, fr('maradona', [-3.6, 6.8, 8.6], [-2.2, 6.9, 7.4], 6.0), -0.12);
    c.atw(7, 7, -0.1, 'dm', 'express', 'joy'); c.atw(7, 7, 0.05, 'dm', 'overlay', 'cheer');
    c.atw(7, 7, 0.55, null, 'propThrow', 'ball', [L('maradona')[0] + 4, 1.0, L('maradona')[1] - 30], { height: 22, dur: 2.2 });
    c.atw(7, 7, 0.2, null, 'propShow', 'fans', true);
    c.shotw(7, 7, cam([L('maradona')[0] - 16, 3.6, L('maradona')[1] + 9], [L('maradona')[0] - 12, 5.5, L('maradona')[1] + 11], [L('maradona')[0] + 3, 6.5, L('maradona')[1] - 6]), -0.12);
    // 8 · world champion in 1986
    c.at(8, 0, 'dm', 'express', 'joy'); c.at(8, 0.1, 'dm', 'overlay', 'cheer'); c.at(8, 0, 'dm', 'faceTo', { x: L('maradona')[0] + 20, z: L('maradona')[1] + 30 });
    c.shot(8, cam([L('maradona')[0] + 8.5, 3.0, L('maradona')[1] + 12.5], [L('maradona')[0] + 6.5, 3.8, L('maradona')[1] + 10.5], [L('maradona')[0] + 2.6, 6.0, L('maradona')[1] - 0.2], [L('maradona')[0] + 2.4, 6.0, L('maradona')[1] - 0.2]));
    c.atw(8, 6, -0.1, 'dm', 'faceTo', { x: L('maradona')[0], z: 80 }); c.atw(8, 6, 0, 'dm', 'express', 'happy');
    c.shotw(8, 6, fr('maradona', [-1.6, 5.8, 13], [0.6, 5.6, 10.6], 5.0), -0.1);
    c.shotw(8, 11, cam([L('maradona')[0], 12, L('maradona')[1] + 30], [L('maradona')[0] + 2, 18, L('maradona')[1] + 38], [L('maradona')[0], 4, L('maradona')[1] - 8]), -0.1);
  }),

  // ═══ 9–10 · AVICII and MICHAEL JACKSON ═══
  segment('E_stage', 'legendsHeaven', 9, 10, (c) => {
    avenue(c);
    const [ax, az] = L('avicii'), [mx, mz] = L('mj');
    stand(c, 'av', AVICII, 'avicii', 0, -1.1); c.t0('av', 'express', 'happy');
    c.prop('deck', { type: 'djDeck', at: [ax, 0.5, az + 1.3], ry: 0, opts: { w: 5.4 } });
    c.prop('beamA', { type: 'godRay', at: [ax - 7, 0.5, az - 3], opts: { h: 60, r: 3, color: 0x66e0ff, opacity: 0.28 }, hidden: true });
    c.prop('beamB', { type: 'godRay', at: [ax + 7, 0.5, az - 3], opts: { h: 60, r: 3, color: 0xff6ad8, opacity: 0.26 }, hidden: true });
    c.prop('beamC', { type: 'godRay', at: [ax, 0.5, az - 8], opts: { h: 70, r: 3.4, color: 0xffe36a, opacity: 0.24 }, hidden: true });
    folk(c, 'dance', 'avicii', 'cheer', { opts: { count: 22, ring: [9, 20], seed: 71, clear: [[0, 0, 0]], wave: 1 }, p: { hidden: true } });
    stand(c, 'mj', MJ, 'mj', 0, 0, { heading: 0 }); c.t0('mj', 'express', 'determined');
    c.shot(9, fr('avicii', [-9, 5.6, 18], [-6, 5.8, 15], 5.0));
    c.at(9, 0.3, 'av', 'overlay', 'wave');
    c.atw(9, 3, -0.1, null, 'propShow', 'beamA'); c.atw(9, 3, -0.1, null, 'propShow', 'beamB'); c.atw(9, 3, 0, null, 'propShow', 'beamC');
    for (let k = 0; k < 6; k++) c.atw(9, 3, k * 0.9, 'av', 'overlay', 'cheer');
    c.atw(9, 3, 0, 'av', 'express', 'joy');
    c.shotw(9, 3, fr('avicii', [8.5, 4.6, 14], [6.0, 5.2, 12], 5.4), -0.12);
    c.shotw(9, 10, cam([ax, 18, az + 30], [ax + 2, 24, az + 38], [ax, 4, az - 6]), -0.1);
    c.atw(9, 9, -0.2, null, 'propShow', 'dance', true);
    // 10 · Michael Jackson
    c.shot(10, cam([mx - 2, 6.4, mz + 16], [mx - 0.5, 6.0, mz + 13.5], [mx, 5.2, mz]));
    c.at(10, 0.2, 'mj', 'express', 'smug');
    c.atw(10, 3, 0, 'mj', 'overlay', 'pointUp');
    c.shotw(10, 3, fr('mj', [3.6, 6.4, 9], [2.4, 6.6, 7.6], 5.4), -0.12);
    c.atw(10, 6, -0.05, 'mj', 'overlay', 'cheer');
    c.shotw(10, 6, cam([mx - 3.6, 6.8, mz + 5.6], [mx - 2.8, 6.8, mz + 5.0], [mx - 0.7, 5.4, mz]), -0.12);
    c.atw(10, 8, -0.1, 'mj', 'moveTo', [[mx, mz + 5.5], [mx, mz - 5.5]], { style: 'walk', speed: 2.4, face: 0 });
    c.shotw(10, 8, fr('mj', [-10, 3.6, 17], [-7, 4.4, 15], 4.8), -0.1);
    c.atw(10, 12, -0.1, 'mj', 'overlay', 'panicArms'); c.atw(10, 12, 0, 'mj', 'express', 'smug');
    c.shotw(10, 12, fr('mj', [4, 5.0, 14.5], [1.5, 5.4, 12.5], 4.2, 4.8), -0.1);
  }),

  // ═══ 11–12 · STEPHEN HAWKING ═══
  segment('F_hawking', 'legendsHeaven', 11, 12, (c) => {
    const [hx, hz] = L('hawking');
    c.prop('chair', { type: 'wheelchair', at: [hx, 0.5, hz], ry: 0 });
    c.cast('sh', { spec: HAWKING, at: [hx, hz - 0.2], heading: 0, lift: 1.3, idle: 'sit' }); c.t0('sh', 'express', 'neutral');
    folk(c, 'fans', 'hawking', 'sad', { opts: { count: 14, ring: [11, 19], seed: 81, lookDown: -0.3 } });
    c.shot(11, cam([0, 9, -100], [0, 8.0, -138], [0, 8, -200]));
    c.shotw(11, 7, fr('hawking', [4.2, 5.8, 13], [2.4, 5.7, 11], 4.9), -0.12);
    c.atw(11, 7, 0.1, 'sh', 'express', 'happy');
    c.shot(12, fr('hawking', [-1.0, 3.8, 11], [0.6, 4.2, 10], 7.4, 8.8));
    c.at(12, 0.2, 'sh', 'lookAt', [hx, 30, hz - 60]);
    c.atw(12, 8, -0.1, 'sh', 'express', 'happy');
    c.shotw(12, 8, cam([hx, 6, hz + 13], [hx, 15, hz + 7], [hx, 8, hz - 20], [hx, 26, hz - 36]), -0.1);
  }),

  // ═══ 13–16 · ALL TOGETHER ═══
  segment('G_end', 'legendsHeaven', 13, 16, (c) => {
    avenue(c);
    stand(c, 'kobe', KOBE, 'kobe'); stand(c, 'gianna', GIANNA, 'kobe', 3.4, 0.6);
    stand(c, 'jota', JOTA, 'jota'); stand(c, 'dm', MARADONA, 'maradona');
    stand(c, 'av', AVICII, 'avicii', 0, 0); stand(c, 'mj', MJ, 'mj');
    const [hx, hz] = L('hawking');
    c.prop('chair', { type: 'wheelchair', at: [hx, 0.5, hz], ry: 0 });
    c.cast('sh', { spec: HAWKING, at: [hx, hz - 0.2], heading: 0, lift: 1.3, idle: 'sit' });
    for (const k of ['kobe', 'gianna', 'jota', 'dm', 'av', 'mj', 'sh']) c.t0(k, 'express', 'happy');
    c.prop('ball', { type: 'basketball', at: [-3.2, 0.5, 1.6], opts: { r: 0.85 } });
    c.shot(13, cam([0, 46, 54], [0, 36, 24], [0, 0, -90], [0, 0, -110]));
    c.shotw(13, 2, fr('maradona', [-6, 4.4, 16], [-4, 5.0, 14], 5.2), -0.1);
    c.shotw(13, 4, fr('avicii', [6.5, 4.8, 15], [4.5, 5.4, 13], 5.2), -0.1);
    c.shot(14, cam([0, 8, 40], [0, 7, 14], [0, 8, -60]));
    c.shotw(14, 4, cam([0, 3.0, -150], [0, 3.6, -125], [0, 7, -190]), -0.1);
    c.shot(15, cam([-4.5, 5.2, 16], [-2.5, 5.4, 12], [0, 6, 0]));
    c.shotw(15, 4, cam([7, 4.2, -86], [6, 4.8, -84], [-1, 6, -102]), -0.1);
    c.at(15, 0.2, 'kobe', 'overlay', 'pointUp'); c.atw(15, 3, 0, 'dm', 'overlay', 'pointUp'); c.atw(15, 4, 0.2, 'jota', 'overlay', 'pointUp');
    // 16 · "legends never die": every legend looks up, the camera rises over the town
    for (const k of ['kobe', 'gianna', 'jota', 'dm', 'av', 'mj', 'sh']) { c.at(16, 0.3, k, 'express', 'happy'); c.atw(16, 4, 0, k, 'lookAt', [0, 70, -120]); }
    c.at(16, 0.5, 'kobe', 'overlay', 'pointUp'); c.atw(16, 4, 0.3, 'av', 'overlay', 'cheer'); c.atw(16, 4, 0.3, 'jota', 'overlay', 'cheer');
    c.shot(16, cam([-20, 4.5, 24], [-12, 6.0, 20], [0, 6.0, -4]));
    c.shotw(16, 4, cam([0, 20, 48], [0, 70, 104], [0, 4, -70], [0, 14, -86]), -0.1);
  }),
];

// ─────────────── build: segments → scenes (local clocks) ───────────────
export function buildScenes() {
  const out = [];
  SEGMENTS.forEach((S, i) => {
    const snap = (t) => Math.round(t * 30) / 30;
    const start = i === 0 ? 0 : snap(T(S.first)), end = i === SEGMENTS.length - 1 ? snap(DURATION + 0.8) : snap(T(SEGMENTS[i + 1].first));
    const loc = (t) => +Math.max(0, t - start).toFixed(3);
    const shots = S.shots.map(({ line, t, ...s }) => ({ ...s, t: loc(t) })).sort((a, b) => a.t - b.t);
    if (shots[0].t > 0) shots[0].t = 0;
    const actions = S.actions.map(([t, ...a]) => [t < 0 ? 0 : loc(t), ...a]);
    const words = W.filter((w) => w.t >= start - 1e-6 && w.t < end - 1e-6);
    const captions = words.map((w, k) => ({ t: loc(w.t), w: w.w.replace(/[.,!?"]$/, '').replace(/^"/, ''), end: loc(Math.min(w.end + 0.12, words[k + 1]?.t ?? Infinity, end)), emph: EMPH.has(key(w.w)), line: w.line }));
    out.push({
      captionStyle: 'pop1', keepScenery: true, lines: S.shots.map((s) => ({ line: s.line, t: loc(s.t) })),
      id: 'lg_' + S.id, title: 'Legends · ' + S.id, description: `lines ${S.first}-${S.last}`, environment: S.environment, lighting: S.lighting,
      duration: +(end - start).toFixed(3), start: +start.toFixed(3), cast: S.cast, props: S.props, ropes: S.ropes, actions, shots, captions, fx: S.fx,
    });
  });
  return out;
}
