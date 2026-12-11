/**
 * SKY LEAGUE ENVIRONMENTS – "In this town we play a football league between the clouds."
 * ---------------------------------------------------------------------------
 * skyLeague     the hook: ONE gigantic floating city (towers, avenues, bridges, waterfalls) with the 32 pitches inside it,
 *               each dressed as its country; the camera rushes in through the clouds (skycity.js)
 * skyBrazil … skyEgypt   one national district per set: the pitch sits on the rim of that same city, skyline behind,
 *                        floating city chunks around, a sea of clouds under the open edge (same pitch geometry, spots and
 *                        scale as `soccerField`, so every soccer clip, recipe and framing works unchanged)
 * skyFinal      the final: Brazil v Japan, gold hour, trophy, full stands
 *
 * The pitch has NO walls, fences or edges (the whole joke). Pitch: x ∈ [−30, 30], z ∈ [−20, 20], goals at x = ±30,
 * stands behind z = −26, the open edge at z = 36 ("out" = beyond it: the ball falls).
 * Theme + decor of each country: skyleague_countries.js.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { rng } from '../core/spring.js';
import { COUNTRIES, pitch, place, SPOTS } from './skyleague_countries.js';
import { HOOK_CENTER, HOOK_CLEAR, FIELD } from './skyleague_layout.js';
const ISLAND_R = FIELD.R;
import { floatBall } from './skycity.js';
import { fieldCity, fieldBackdrop } from './fieldcity.js';
import { skyIsland } from './skyisland.js';

/** sea of clouds under and around a pitch, a few lost balls drifting in it, birds */
function sky(g, seed, tick) {
  const R = rng(seed);
  for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, d = 60 + R() * 200; place(g, P.cloud({ size: 9 + R() * 12, seed: seed + i, kind: R() < 0.4 ? 'stratus' : 'cumulus' }), Math.cos(a) * d, -52 - R() * 36, Math.sin(a) * d - 40, R() * 6); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + R() * 0.4, d = 190 + R() * 90; place(g, P.cloud({ size: 16 + R() * 12, seed: seed + 99 + i }), Math.cos(a) * d, -10 + R() * 40, Math.sin(a) * d, R() * 6); }
  // lost balls: never resting, they hover and turn out there
  for (let i = 0; i < 12; i++) { const b = floatBall(1.1 + R() * 1.4, seed + i, { amp: 0.8 + R() * 0.8 }); const a = R() * 6.28, d = 70 + R() * 120; place(g, b, Math.cos(a) * d, -26 + R() * 70, Math.abs(Math.sin(a)) * d * 0.9 + 30, R() * 6); tick.push(b); }
  g.add(P.birdFlock({ count: 11, radius: 46, speed: 0.07, seed })); g.children.at(-1).position.set(0, 26, -30);
}

/** every themed pitch shares this wrapper: sky, city skyline, update(t) */
function country(key) {
  const { seed, theme, decor, lighting = 'goldenCity' } = COUNTRIES[key];
  const g = new THREE.Group(), tick = [];
  const keep = (o) => o;
  sky(g, seed, tick);
  const deep = theme.deep || 80;
  pitch(g, { seed, ...theme });
  fieldBackdrop(g, { seed, country: key === 'final' ? 'brazil' : key, front: -(deep / 2 + 6), tick });
  decor({ g, keep, R: rng(seed + 7), place: (o, ...a) => place(g, o, ...a) });
  g.traverse((o) => { if (o.userData.tick && !tick.includes(o)) tick.push(o); });
  const update = (t) => { for (const o of tick) o.userData.tick(t); };
  return { group: g, lighting, lens: 'epic', ground: 0, update, spots: SPOTS, cameraBounds: { x: [-70, 70], z: [-45, 70] } };
}

/** v12 · every country set is a PLOT of the island stadium: the same round arena, walls, stands, flags, masts and clouds
 *  all round; only the pitch and its decor change. The group is shifted so the plot's centre is the origin (pitch coordinates). */
function islandCountry(key, { lighting, plotCountry, bounds = { x: [-46, 46], z: [-46, 46] } } = {}) {
  const C = COUNTRIES[key], tick = [], g = new THREE.Group(), cfg = { ballsFrom: Infinity, cityFrom: Infinity, cityTo: Infinity };
  const build = () => {
    const q = new THREE.Group();
    pitch(q, { seed: C.seed, ...C.theme, plot: true });
    // decor was authored for an open pitch: pull whatever sits outside the plot back inside (far backdrops shrink)
    const put = (o, x = 0, y = 0, z = 0, ry = 0, s = 1) => { if (z < -42) { s *= 0.6; z = -44.5; } return place(q, o, Math.max(-46, Math.min(46, x)), y, Math.min(46, z), ry, s); };
    C.decor({ g: q, keep: (o) => o, R: rng(C.seed + 7), place: put });
    return q;
  };
  const isl = skyIsland({ tick, cfg, plot: { country: plotCountry || key, build, flagCountry: key === 'final' ? 'brazil' : null } });
  const p = isl.userData.plot; isl.position.set(-p.x, 0, -p.z); g.add(isl);
  g.traverse((o) => { if (o.userData.tick && !tick.includes(o)) tick.push(o); });
  const dust = P.pollen({ count: 500, size: [220, 80, 220], seed: C.seed, color: 0xffffff }); dust.position.set(0, 25, 0); g.add(dust); tick.push(dust);
  const update = (t) => { for (const o of tick) o.userData.tick(t); };
  return { group: g, lighting: lighting || C.lighting || 'celestial', lens: 'epic', far: 9000, ground: 0, update, spots: SPOTS, cameraBounds: bounds, plotAt: [p.x, p.z] };
}

export const SKY_ENVIRONMENTS = {
  // v12 island plots (the episode uses these)
  isBrazil: () => islandCountry('brazil', { lighting: 'celestial' }),
  isJapan: () => islandCountry('japan', { lighting: 'celestial' }),
  isItaly: () => islandCountry('italy', { lighting: 'celestial' }),
  isEngland: () => islandCountry('england'),
  isArgentina: () => islandCountry('argentina', { lighting: 'celestial' }),
  isNetherlands: () => islandCountry('netherlands', { lighting: 'celestial' }),
  isEgypt: () => islandCountry('egypt'),
  isFinal: () => islandCountry('final', { plotCountry: 'spain', bounds: { x: [-150, 150], z: [-46, 400] } }),
  isLeague: () => islandCountry('final', { plotCountry: 'spain', lighting: 'celestial', bounds: { x: [-150, 150], z: [-46, 400] } }),

  skyBrazil: () => country('brazil'),
  skyJapan: () => country('japan'),
  skyItaly: () => country('italy'),
  skyEngland: () => country('england'),
  skyArgentina: () => country('argentina'),
  skyNetherlands: () => country('netherlands'),
  skyEgypt: () => country('egypt'),
  skyFinal: () => country('final'),

  // ───────────────────────── v4 hook: one floating island, 32 country plots, heavenly clouds ─────────────────────────
  skyIsland() {
    const g = new THREE.Group(), tick = [];
    const cfg = { ballsFrom: Infinity, cityFrom: Infinity, cityTo: Infinity }; g.add(skyIsland({ tick, cfg }));
    g.traverse((o) => { if (o.userData.tick && !tick.includes(o)) tick.push(o); });
    for (const [c, n, s] of [[0xffffff, 900, 7], [0xfff3c4, 500, 3]]) { const dust = P.pollen({ count: n, size: [760, 260, 640], seed: s, color: c }); dust.position.set(0, 80, 60); g.add(dust); tick.push(dust); }
    const update = (t) => { for (const o of tick) o.userData.tick(t); };
    return { group: g, lighting: 'celestial', lens: 'epic', far: 9000, ground: 0, configure: (p) => { for (const k of ['ballsFrom', 'cityFrom', 'cityTo']) if (p[k] !== undefined) cfg[k] = p[k]; }, update, spots: { center: [0, 0], referee: [50, 250] } };
  },

  // ───────────────────────── the hook (v3): the whole league inside one floating city ─────────────────────────
  skyLeague() {
    const g = new THREE.Group(), R = rng(70), tick = [], [cx, , cz] = HOOK_CENTER;
    g.add(fieldCity({ seed: 12, tick, centre: HOOK_CENTER }));
    // cloud sea round the base and drifting through the sky (none on a camera station)
    for (let i = 0; i < 70; i++) {
      const a = R() * Math.PI * 2, d = ISLAND_R * 0.8 + R() * 460, size = 14 + R() * 22, kind = R() < 0.45 ? 'stratus' : 'cumulus', x = cx + Math.cos(a) * d, y = -150 + R() * 140, z = cz + Math.sin(a) * d;
      if (HOOK_CLEAR.some(([hx, hy, hz]) => Math.hypot(x - hx, y - hy, z - hz) < 46 + size * 1.7)) continue;
      place(g, P.cloud({ size, seed: 400 + i, kind }), x, y, z, R() * 6);
    }
    for (let i = 0; i < 14; i++) { const a = R() * 6.28, d = 280 + R() * 300; place(g, P.cloud({ size: 16 + R() * 14, seed: 700 + i, kind: 'stratus' }), cx + Math.cos(a) * d, 20 + R() * 120, cz + Math.sin(a) * d, R() * 6); }
    for (let i = 0; i < 4; i++) { const f = P.birdFlock({ count: 12, radius: 40 + i * 9, speed: 0.06 + i * 0.01, seed: i + 1 }); place(g, f, cx + (R() - 0.5) * 300, 70 + R() * 90, cz + (R() - 0.5) * 300); }
    // balls floating in the sky above the city: none rests, all bob, drift and turn
    for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = 40 + R() * 300, x = cx + Math.cos(a) * d, y = 80 + R() * 150, z = cz + Math.sin(a) * d; const b = floatBall(1.6 + R() * 1.8, i, { amp: 1.2 + R() * 2, speed: 0.3 + R() * 0.4 }); place(g, b, x, y, z, R() * 6); tick.push(b); }
    g.traverse((o) => { if (o.userData.tick && !tick.includes(o)) tick.push(o); });
    for (const [c, n, s] of [[0xffd98a, 1500, 3], [0xffffff, 500, 7]]) { const dust = P.pollen({ count: n, size: [560, 220, 560], seed: s, color: c }); dust.position.set(0, 70, -120); g.add(dust); tick.push(dust); }
    const update = (t) => { for (const o of tick) o.userData.tick(t); };
    return { group: g, lighting: 'goldenCity', lens: 'epic', ground: -200, update, spots: { center: [0, 0], tower: [cx, cz] } };
  },
};
