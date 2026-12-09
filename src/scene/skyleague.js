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
import { hookLayout, HOOK_CENTER, HOOK_CLEAR, ISLAND } from './skyleague_layout.js';
import { cityIsland, cityPitch, parks, cityBackdrop, scatterTowers, deck, floatBall, tower, PALETTES } from './skycity.js';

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
  const { seed, theme, decor, lighting = 'brightDay' } = COUNTRIES[key];
  const g = new THREE.Group(), tick = [];
  const keep = (o) => o;
  sky(g, seed, tick);
  const deep = theme.deep || 80;
  pitch(g, { seed, ...theme });
  cityBackdrop(g, { seed, country: key === 'final' ? 'final' : key, front: -(deep / 2 + 6), tick });
  decor({ g, keep, R: rng(seed + 7), place: (o, ...a) => place(g, o, ...a) });
  g.traverse((o) => { if (o.userData.tick && !tick.includes(o)) tick.push(o); });
  const update = (t) => { for (const o of tick) o.userData.tick(t); };
  return { group: g, lighting, lens: 'epic', ground: 0, update, spots: SPOTS, cameraBounds: { x: [-70, 70], z: [-45, 70] } };
}

export const SKY_ENVIRONMENTS = {
  skyBrazil: () => country('brazil'),
  skyJapan: () => country('japan'),
  skyItaly: () => country('italy'),
  skyEngland: () => country('england'),
  skyArgentina: () => country('argentina'),
  skyNetherlands: () => country('netherlands'),
  skyEgypt: () => country('egypt'),
  skyFinal: () => country('final'),

  // ───────────────────────── the hook: the whole league inside one floating city ─────────────────────────
  skyLeague() {
    const g = new THREE.Group(), R = rng(70), tick = [], [cx, , cz] = HOOK_CENTER, LAY = hookLayout();
    const island = cityIsland({ seed: 12 }); island.position.set(cx, 0, cz); g.add(island);
    // the 32 districts
    const keepOut = LAY.map((L) => [L.x, L.z]);
    for (const L of LAY) { const d = cityPitch({ country: L.country, seed: L.i, detail: L.hero ? 1 : 0.4 }); d.position.set(L.x, L.y, L.z); d.rotation.y = L.ry; d.scale.setScalar(L.s); g.add(d); }
    // towers everywhere else (low near pitches, tall toward the core)
    const cells = [];
    for (let x = -ISLAND.R; x <= ISLAND.R; x += 24) for (let z = -ISLAND.R; z <= ISLAND.R; z += 24) { const r = Math.hypot(x, z); if (r < ISLAND.R - 22) cells.push([cx + x + (R() - 0.5) * 6, cz + z + (R() - 0.5) * 6]); }
    const nearRoad = (r) => ISLAND.roads.some((rr) => Math.abs(r - rr) < 11);
    const towers = scatterTowers(g, {
      seed: 71, cells, palette: [...PALETTES.default, ...PALETTES.brazil.slice(0, 1), ...PALETTES.japan.slice(0, 1), ...PALETTES.italy.slice(0, 1), ...PALETTES.argentina.slice(0, 1)],
      height: (x, z, r) => {
        const rad = Math.hypot(x - cx, z - cz); if (rad < 40 || nearRoad(rad)) return 0;
        const dPitch = Math.min(...keepOut.map(([px, pz]) => Math.hypot(x - px, z - pz)));
        if (dPitch < 36) return 0;
        const core = Math.max(0, 1 - rad / 150), nearK = Math.min(1, (dPitch - 40) / 60);
        return 14 + r() * 26 + core * (r() * 70) * nearK + nearK * r() * 24;
      }, size: [10, 19],
    });
    // parks fill the plazas: a green disc with a few trees
    parks(g, { seed: 5, towers, keepOut, cx, cz });
    // elevated avenues between the tall towers + gliding pods
    const tall = towers.filter((t) => t.h > 50); let n = 0;
    for (let i = 0; i < tall.length && n < 22; i++) for (let j = i + 1; j < tall.length && n < 22; j++) { const a = tall[i], b = tall[j], dd = Math.hypot(a.x - b.x, a.z - b.z); if (dd < 30 || dd > 66 || R() < 0.55) continue; const y = Math.min(a.h, b.h) * 0.72; const d = deck([a.x, y, a.z], [b.x, y, b.z], { seed: n + 3, pod: [0xff7a2f, 0x2fb8ff, 0xff4f7a][n % 3], speed: 0.025 + R() * 0.04 }); g.add(d); tick.push(d); n++; break; }
    // the central tower with the Sky League crown (a golden ball floats over it)
    const core = new THREE.Group();
    core.add(P.skyscraper({ w: 22, h: 170, d: 22, color: 0xdff1ff, seed: 3 }));
    for (const [x, z, h] of [[-26, 0, 80], [26, 4, 72], [0, -28, 90], [6, 28, 66]]) { const t = tower({ w: 16, h, d: 16, pal: ['#f4efe4', '#7aa4c6'], seed: 5 + h }); t.position.set(x, 0, z); core.add(t); }
    const trophy = P.trophy({ s: 3.6 }); trophy.position.y = 190; core.add(trophy);
    const gold = floatBall(6, 99, { amp: 2.5, speed: 0.4, gold: true }); gold.position.set(0, 222, 0); core.add(gold); tick.push(gold);
    core.position.set(cx, 0, cz); g.add(core);
    // floating city chunks, cloud sea round the base, clouds drifting through the sky
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28 + 0.2; if (Math.abs(Math.sin(a) - 1) < 0.5 && Math.cos(a) * Math.cos(a) < 0.5) continue; const d = ISLAND.R + 90 + R() * 80, w = 60 + R() * 40, dd = 50 + R() * 30; const ch = new THREE.Group(); ch.add(P.skySlab({ w, d: dd, depth: 34, rock: 0x9a8a78, edge: 0xcfcabd, seed: 30 + i })); const cs = []; for (let u = -w / 2 + 12; u < w / 2 - 8; u += 22) for (let v = -dd / 2 + 12; v < dd / 2 - 8; v += 22) cs.push([u, v]); scatterTowers(ch, { seed: 90 + i, cells: cs, height: (_x, _z, r) => (r() < 0.35 ? 0 : 14 + r() * 36), size: [9, 14] }); const y0 = -10 + R() * 60; ch.position.set(cx + Math.cos(a) * d, y0, cz + Math.sin(a) * d); ch.userData.tick = (t) => { ch.position.y = y0 + Math.sin(t * 0.08 + i * 2) * 1.6; }; tick.push(ch); g.add(ch); }
    for (let i = 0; i < 84; i++) {
      const a = R() * Math.PI * 2, d = ISLAND.R * 0.8 + R() * 420, size = 14 + R() * 22, kind = R() < 0.45 ? 'stratus' : 'cumulus', x = cx + Math.cos(a) * d, y = -150 + R() * 260, z = cz + Math.sin(a) * d;
      if (y > -30 && y < 90 && d < ISLAND.R + 40) continue;                                  // keep the city itself clear
      if (HOOK_CLEAR.some(([hx, hy, hz]) => Math.hypot(x - hx, y - hy, z - hz) < 46 + size * 1.7)) continue;   // never put a cloud on a camera station
      place(g, P.cloud({ size, seed: 400 + i, kind }), x, y, z, R() * 6);
    }
    for (let i = 0; i < 5; i++) place(g, P.cloud({ size: 14 + R() * 8, seed: 800 + i }), (i % 2 ? 1 : -1) * (80 + R() * 70), 30 + R() * 100, 160 - i * 40, R() * 6);   // brush past the camera's lane
    for (let i = 0; i < 5; i++) { const f = P.birdFlock({ count: 12, radius: 40 + i * 9, speed: 0.06 + i * 0.01, seed: i + 1 }); place(g, f, cx + (R() - 0.5) * 360, 40 + R() * 120, cz + (R() - 0.5) * 360); }
    // balls floating all over the sky (none rests: they bob, drift and turn)
    for (let i = 0; i < 52; i++) { const a = R() * 6.28, d = 60 + R() * 330, x = cx + Math.cos(a) * d, y = 25 + R() * 190, z = cz + Math.sin(a) * d; if (Math.abs(x) < 50 && z > cz + 60 && y < 140) continue; const b = floatBall(1.5 + R() * 1.8, i, { amp: 1.2 + R() * 2, speed: 0.3 + R() * 0.4 }); place(g, b, x, y, z, R() * 6); tick.push(b); }
    g.traverse((o) => { if (o.userData.tick && !tick.includes(o)) tick.push(o); });
    g.add(P.pollen({ count: 1600, size: [520, 240, 520], seed: 3, color: 0xfff4d0 })); g.children.at(-1).position.set(0, 80, -80);
    const update = (t) => { for (const o of tick) o.userData.tick(t); };
    return { group: g, lighting: 'cityDay', lens: 'epic', ground: -200, update, spots: { center: [0, 0], tower: [cx, cz] } };
  },
};
