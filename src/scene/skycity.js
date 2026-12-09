/**
 * SKY CITY – the floating metropolis that holds the whole Sky League.
 * ---------------------------------------------------------------------------
 * One huge island of towers, avenues and bridges; the 32 pitches are districts INSIDE it, every one dressed as its
 * country (same decor as the single-pitch sets, so Brazil looks like Brazil near and far). The same tower
 * generator builds the skyline behind every pitch of the episode, so the cut from the hook to a pitch (and from
 * pitch to pitch) is always "somewhere else in the same city".
 *
 *   cityIsland   rock underside, plaza, ring roads, park rim, waterfalls
 *   scatterTowers / tower / deck   the skyline kit (shared window materials, no per-tower textures)
 *   cityPitch    one district: pitch + country decor, scaled to sit between the towers
 *   cityBackdrop skyline plate + floating city chunks that surround a single pitch
 *   floatBall    a ball that hovers, bobs and turns (balls never rest in the sky)
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { applySurface } from './textures.js';
import { COUNTRIES, pitch, place, hexs } from './skyleague_countries.js';
import { ISLAND, hookLayout, COUNTRY_ORDER } from './skyleague_layout.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);

// ─────────────────────────────── skyline kit ───────────────────────────────
const matCache = new Map();
/** window-grid material shared by every tower of one palette entry */
export function towerMat([base, glass, lit = '#ffe9b0']) {
  const key = base + glass + lit; if (matCache.has(key)) return matCache.get(key);
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), R = rng(base.length * 31 + glass.charCodeAt(2));
  x.fillStyle = base; x.fillRect(0, 0, 64, 128);
  for (let r = 0; r < 11; r++) for (let k = 0; k < 4; k++) {
    const on = R() < 0.18; x.fillStyle = on ? lit : glass; x.fillRect(5 + k * 15, 6 + r * 11.2, 11, 7.4);
    x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(5 + k * 15, 6 + r * 11.2, 11, 1.6);       // sky glint on the pane
  }
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 123, 64, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.25, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 });
  matCache.set(key, m); return m;
}
const rooftop = (c) => toonMat(c, 0.6, { surface: 'none' });
const PALETTES = {
  default: [['#eef2f7', '#86b2dc'], ['#f4efe4', '#7aa4c6'], ['#dfe7ef', '#a4c6e6'], ['#f2e5cf', '#86aec6'], ['#e6e9f2', '#6f98c8']],
  brazil: [['#ffe3a6', '#5fb39c'], ['#fff0c8', '#6fb0d8'], ['#f7d69a', '#4fa08a']],
  japan: [['#f6e8ec', '#93aacf'], ['#ffffff', '#a6b8d8'], ['#e9dce2', '#8aa2c8']],
  italy: [['#e9c9a0', '#9fb4c8'], ['#f0d6b0', '#8ea8c0'], ['#dcb88c', '#a4b8c8']],
  england: [['#c8a58c', '#8aa0b8'], ['#b9987c', '#93a8be'], ['#d6c6b4', '#9db0c4']],
  argentina: [['#e8f0f8', '#8cc2ee'], ['#ffffff', '#74b4e8'], ['#dce8f4', '#9acaf0']],
  netherlands: [['#d98a5a', '#9fbad0'], ['#c4764c', '#a8c0d6'], ['#e6a070', '#9ab6cc']],
  egypt: [['#ecd29a', '#c8b684'], ['#e2c488', '#bba878'], ['#f0dca8', '#d0c090']],
  final: [['#f6e2b0', '#8fb6d8'], ['#fff0c8', '#7aa4c8']],
};

/** one tower: stepped body, then an antenna, a roof garden or a lit crown */
export function tower({ w = 14, h = 60, d = 14, pal = PALETTES.default[0], seed = 1, shadow = false } = {}) {
  const R = rng(seed), g = new THREE.Group(), mat = towerMat(pal);
  const box = (bw, bh, bd, y) => {
    const geo = new THREE.BoxGeometry(bw, bh, bd), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(Math.max(bw, bd) / 9)), uv.getY(i) * Math.max(1, Math.round(bh / 11)));
    const o = new THREE.Mesh(geo, mat); o.position.y = y + bh / 2; o.castShadow = shadow; o.receiveShadow = true; g.add(o); return o;
  };
  const h1 = h * (0.62 + R() * 0.14); box(w, h1, d, 0);
  const h2 = h - h1; if (h2 > 4) box(w * 0.74, h2, d * 0.74, h1);
  const roof = R();
  if (roof < 0.34) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, h * 0.16 + 3, 6), M(0xd8dce4, 0.4, { surface: 'metal' })); a.position.y = h + (h * 0.16 + 3) / 2; g.add(a); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); tip.position.y = h + h * 0.16 + 3; g.add(tip); }
  else if (roof < 0.62) { const gar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 1.1, d * 0.62), rooftop(0x4fae4a)); gar.position.y = h + 0.55; g.add(gar); }
  else { const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 1.6, d * 0.8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: [0xffb02e, 0x4fd8ff, 0xff5a8a][Math.floor(R() * 3)], emissiveIntensity: 1.1 })); crown.position.y = h + 0.8; g.add(crown); }
  return g;
}

/** a grid of towers; `cells` = [x, z] centres, `height(x, z, R)` returns h (or 0 to skip) */
export function scatterTowers(g, { seed = 1, cells, height, palette = PALETTES.default, base = 0, shadow = false, size = [11, 20] }) {
  const R = rng(seed), out = [];
  cells.forEach(([x, z], i) => {
    const h = height(x, z, R); if (h <= 0) return;
    const w = size[0] + R() * (size[1] - size[0]), d = size[0] + R() * (size[1] - size[0]);
    const t = tower({ w, h, d, pal: palette[Math.floor(R() * palette.length)], seed: seed + i, shadow }); t.position.set(x + (R() - 0.5) * 3, base, z + (R() - 0.5) * 3); t.rotation.y = Math.floor(R() * 4) * Math.PI / 2 + (R() - 0.5) * 0.06; g.add(t); out.push({ x, z, h, w, d, o: t });
  });
  return out;
}

/** an elevated deck between two points with rails and a pod that glides along it */
export function deck(a, b, { w = 5, color = 0xf4f6fa, pod = 0xff7a2f, speed = 0.05, seed = 1 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B), g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, len), M(color, 0.55, { surface: 'concrete', repeat: 1 })); body.castShadow = false; body.receiveShadow = true; g.add(body);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, len), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x6fd8ff, emissiveIntensity: 1.2 })); r.position.set(s * (w / 2 - 0.15), 0.62, 0); g.add(r); }
  const podM = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 3.2, 4, 10), M(pod, 0.4, { surface: 'plastic' })); podM.rotation.x = Math.PI / 2; podM.castShadow = false; const holder = new THREE.Group(); holder.add(podM); holder.position.y = 1.5; g.add(holder);
  g.position.copy(A).lerp(B, 0.5); g.lookAt(B); const ph = (seed * 0.37) % 1;
  g.userData.tick = (t) => { holder.position.z = (((t * speed + ph) % 1) - 0.5) * (len - 6); };
  return g;
}

/** a ball that floats: bobs, drifts a little and turns slowly (a ball never rests in the sky) */
export function floatBall(r = 1.2, seed = 1, { amp = 0.9, speed = 0.5, gold = false } = {}) {
  const b = gold ? P.goldenBall({ r }) : P.soccerBall({ r }), R = rng(seed * 13 + 5), ph = R() * 6.28, sp = speed * (0.7 + R() * 0.6), axis = [R() - 0.5, R(), R() - 0.5];
  const g = new THREE.Group(); g.add(b); b.position.y = 0;
  g.userData.tick = (t) => { g.position.y = (g.userData.y0 ?? (g.userData.y0 = g.position.y)) + Math.sin(t * sp + ph) * amp; g.position.x += Math.cos(t * sp * 0.7 + ph) * 0.002 * amp; b.rotation.set(t * 0.25 * axis[0], t * 0.35 * (axis[1] + 0.3), t * 0.2 * axis[2]); };
  return g;
}

// ─────────────────────────────── island, ring roads, waterfalls ───────────────────────────────
function noisyCone(r, depth, seed, mat, segs = 44) {
  const R = rng(seed), geo = new THREE.ConeGeometry(r, depth, segs, 9, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = 1 - (y + depth / 2) / depth, a = Math.atan2(p.getZ(i), p.getX(i)), k = 0.86 + 0.14 * Math.sin(a * 7 + y * 0.05 + seed) + 0.07 * Math.sin(a * 17 - y * 0.11) + (R() - 0.5) * 0.06 * (0.3 + t); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y + (R() - 0.5) * 2.2); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI; m.castShadow = false; m.receiveShadow = true; return m;
}
const rock = (c = 0x9a8a78) => { const m = M(c, 1, { flatShading: true, surface: 'stone', repeat: 5 }); m.side = THREE.DoubleSide; return m; };

export function cityIsland({ seed = 12, R = ISLAND.R } = {}) {
  const g = new THREE.Group(), r = rng(seed);
  const under = noisyCone(R * 0.99, 210, seed, rock()); under.position.y = -105; g.add(under);
  const under2 = noisyCone(R * 0.55, 150, seed + 4, rock(0x8a7a6a)); under2.position.set(R * 0.1, -190, -R * 0.05); g.add(under2);
  const crys = new THREE.MeshStandardMaterial({ color: 0x6fe3ff, emissive: 0x2fb8e8, emissiveIntensity: 1.2, roughness: 0.2, flatShading: true });
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, rr = 0.35 + r() * 0.55, c = new THREE.Mesh(new THREE.OctahedronGeometry(2 + r() * 2.6), crys); c.scale.y = 2.6; c.position.set(Math.cos(a) * R * rr * (1 - rr * 0.35), -14 - rr * 130 - r() * 30, Math.sin(a) * R * rr * (1 - rr * 0.35)); c.rotation.set(r(), r(), r()); g.add(c); }
  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 72), applySurface(new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.95 }), 'concrete', 38)); top.rotation.x = -Math.PI / 2; top.position.y = 0; top.receiveShadow = true; g.add(top);
  const rim = new THREE.Mesh(new THREE.RingGeometry(R - 16, R + 1.2, 72), M(0x5cba44, 0.9, { surface: 'grass', repeat: 30 })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.08; rim.receiveShadow = true; g.add(rim);
  for (const rr of ISLAND.roads) {
    const road = new THREE.Mesh(new THREE.RingGeometry(rr - 7, rr + 7, 96), M(0x4d5560, 0.9, { surface: 'asphalt', repeat: 40 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.1; road.receiveShadow = true; g.add(road);
    const ln = new THREE.Mesh(new THREE.RingGeometry(rr - 0.25, rr + 0.25, 96), new THREE.MeshBasicMaterial({ color: 0xf6e7a0 })); ln.rotation.x = -Math.PI / 2; ln.position.y = 0.14; g.add(ln);
  }
  // waterfalls that pour off the rim into the clouds
  const wf = new THREE.MeshStandardMaterial({ color: 0xcdeeff, emissive: 0x9fd8ff, emissiveIntensity: 0.55, transparent: true, opacity: 0.72, roughness: 0.3 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + 0.3, len = 90 + r() * 80; const f = new THREE.Mesh(new THREE.CylinderGeometry(2 + r() * 2, 1.2, len, 10, 1, true), wf); f.position.set(Math.cos(a) * (R - 6), -len / 2, Math.sin(a) * (R - 6)); g.add(f); }
  g.userData.groundCover = false; return g;
}

/** parks between the towers: green disc + a few low-poly trees (shared materials) */
export function parks(g, { seed = 1, towers = [], keepOut = [], cx = 0, cz = 0, n = 70 } = {}) {
  const R = rng(seed), grass = M(0x5cba44, 0.9, { surface: 'grass', repeat: 4 }), trunk = M(0x7a5232, 0.9, { surface: 'bark' });
  const leaf = [M(0x3f9e4a, 0.85, { flatShading: true }), M(0x57b550, 0.85, { flatShading: true }), M(0x2f8a52, 0.85, { flatShading: true })];
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 3.4, 6), crownGeo = new THREE.IcosahedronGeometry(2.3, 1);
  let placed = 0;
  for (let tries = 0; tries < 900 && placed < n; tries++) {
    const a = R() * 6.28, rad = 55 + R() * (ISLAND.R - 85), x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, r = 7 + R() * 5;
    if (ISLAND.roads.some((rr) => Math.abs(rad - rr) < 7 + r)) continue;
    if (keepOut.some(([px, pz]) => Math.hypot(x - px, z - pz) < 34 + r)) continue;
    if (towers.some((t) => Math.hypot(x - t.x, z - t.z) < Math.max(t.w, t.d) * 0.75 + r)) continue;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 18), grass); disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.07, z); disc.receiveShadow = true; g.add(disc);
    for (let k = 0; k < 5; k++) { const ta = R() * 6.28, tr = R() * (r - 2.5), s = 0.8 + R() * 0.7, t = new THREE.Group(); const tk = new THREE.Mesh(trunkGeo, trunk), cr = new THREE.Mesh(crownGeo, leaf[Math.floor(R() * 3)]); tk.position.y = 1.7; cr.position.y = 4.6; cr.scale.y = 1.15; tk.castShadow = cr.castShadow = false; t.add(tk, cr); t.position.set(x + Math.cos(ta) * tr, 0, z + Math.sin(ta) * tr); t.scale.setScalar(s); g.add(t); }
    placed++;
  }
}

// ─────────────────────────────── one district: a pitch dressed as its country ───────────────────────────────
export function cityPitch({ country = 'brazil', seed = 1, detail = 1 } = {}) {
  const C = COUNTRIES[country], g = new THREE.Group(), inner = new THREE.Group(), tick = [];
  const keep = (o) => o;
  inner.userData.isDistrict = true;
  pitch(inner, { seed: C.seed + seed, ...C.theme, slab: false, deep: 52, wide: 66, lights: detail > 0.5 });
  const R = rng(C.seed + 7 + seed);
  const stub = (o, ...a) => place(inner, o, ...a);
  if (detail > 0.5) C.decor({ g: inner, keep, R, place: (o, ...a) => stub(o, ...a) });
  else lightDecor(country, inner, R);
  // plaza under the pitch so it reads as a block of the city, not a green sheet on the ground
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(100, 0.5, 80), M(0xcfcabd, 0.9, { surface: 'concrete', repeat: 6 })); plaza.position.set(0, -0.28, -12); plaza.receiveShadow = true; g.add(plaza);
  g.add(inner); return g;
}
/** a handful of the district's signature props for the pitches that are not the hero ones */
function lightDecor(country, g, R) {
  const at = (o, x, z, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; g.add(o); };
  const n = (k, f) => { for (let i = 0; i < k; i++) f(i); };
  switch (country) {
    case 'brazil': n(5, (i) => at(P.palm({ height: 11, seed: i }), -30 + i * 15, i % 2 ? 24 : -36)); break;
    case 'japan': n(5, (i) => at(P.sakura({ height: 11, crown: 5, seed: i }), -32 + i * 16, i % 2 ? 26 : -36)); at(P.torii({ w: 13, h: 9 }), 36, 0, Math.PI / 2); break;
    case 'italy': at(P.colosseum({ radius: 44, arc: Math.PI * 0.8, tiers: 3, h: 6.5 }), 0, 12); break;
    case 'england': { const c = P.rainCloud({ size: 8, fall: 15, seed: 4 }); at(c, 0, 0); c.position.y = 16; n(4, (i) => at(P.umbrella({ color: [0xd8202e, 0x14234d][i % 2], s: 1.4 }), -20 + i * 13, 26)); break; }
    case 'argentina': n(3, (i) => at(P.parrilla({ w: 5.4 }), -18 + i * 18, 26, Math.PI)); break;
    case 'netherlands': at(P.windmill({ h: 20, seed: 1 }), -30, -38); at(P.windmill({ h: 16, seed: 2 }), 32, -42); n(3, (i) => at(P.tulips({ length: 14, rows: 3, seed: i + 1 }), -22 + i * 22, 30)); break;
    case 'egypt': at(P.pyramid({ w: 34, h: 24 }), -4, -58); at(P.pyramid({ w: 22, h: 16 }), 30, -52); n(3, (i) => at(P.palm({ height: 10, seed: i + 11 }), -28 + i * 24, 27)); break;
    default: break;
  }
}

// ─────────────────────────────── skyline behind a single pitch ───────────────────────────────
/**
 * City plate behind the pitch with a rising skyline, avenues in the air, and floating city chunks around it.
 * Coordinates are the pitch set's (pitch at the origin, near edge z = 36, stands behind z = −26). `front` is where the plate starts.
 */
export function cityBackdrop(g, { seed = 1, country = 'default', front = -46, tick = [], far = true } = {}) {
  const R = rng(seed + 400), pal = PALETTES[country] || PALETTES.default, mix = [...pal, ...PALETTES.default.slice(0, 2)];
  const depth = 230, cz = front - depth / 2;
  const plate = P.skySlab({ w: 470, d: depth, depth: 70, rock: 0xa0917c, edge: 0xcfcabd, seed: seed + 5 }); plate.position.set(0, 0, cz); g.add(plate);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(470, depth), applySurface(new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.95 }), 'concrete', 40)); street.rotation.x = -Math.PI / 2; street.position.set(0, 0.02, cz); street.receiveShadow = true; g.add(street);
  // an avenue running along the foot of the towers
  const av = new THREE.Mesh(new THREE.PlaneGeometry(470, 14), M(0x4d5560, 0.9, { surface: 'asphalt', repeat: 40 })); av.rotation.x = -Math.PI / 2; av.position.set(0, 0.05, front - 14); g.add(av);
  const cells = [];
  for (let z = front - 36; z > front - depth + 10; z -= 26) for (let x = -215; x <= 215; x += 26) cells.push([x + (R() - 0.5) * 6, z + (R() - 0.5) * 6]);
  const towers = scatterTowers(g, { seed: seed + 9, cells, palette: mix, height: (x, z, r) => { const depthK = (front - z) / depth, edgeK = 1 - Math.abs(x) / 260; return (r() < 0.1 ? 0 : 16 + r() * (24 + 120 * depthK * Math.max(0.35, edgeK)) + depthK * 34); } });
  // elevated decks between the taller towers
  const tall = towers.filter((t) => t.h > 55).sort((a, b) => a.x - b.x); let n = 0;
  for (let i = 0; i + 1 < tall.length && n < 9; i++) { const a = tall[i], b = tall[i + 1]; if (Math.hypot(a.x - b.x, a.z - b.z) > 70) continue; const y = Math.min(a.h, b.h) * 0.7; const d = deck([a.x, y, a.z], [b.x, y, b.z], { seed: i + seed, pod: [0xff7a2f, 0x2fb8ff, 0xff4f7a][i % 3], speed: 0.03 + R() * 0.04 }); g.add(d); tick.push(d); n++; }
  if (far) {
    // city chunks hanging in the air around the pitch (the rest of the league)
    const spots = [[-120, -6, 10, 80, 60], [128, 4, -8, 90, 64], [-170, -26, 90, 100, 70], [180, -14, 100, 90, 60], [-60, -38, 170, 120, 80], [70, -24, 190, 110, 76], [0, -48, 260, 150, 90], [-230, -10, -30, 70, 60], [240, -8, 20, 80, 60]];
    spots.forEach(([x, y, z, w, d], i) => {
      const ch = new THREE.Group(), slab = P.skySlab({ w, d, depth: 38, rock: 0x9a8a78, edge: 0xcfcabd, seed: seed + i * 3 }); ch.add(slab);
      const cs = []; for (let a = -w / 2 + 12; a < w / 2 - 8; a += 22) for (let b = -d / 2 + 12; b < d / 2 - 8; b += 22) cs.push([a, b]);
      scatterTowers(ch, { seed: seed * 7 + i, cells: cs, palette: mix, height: (_x, _z, r) => (r() < 0.3 ? 0 : 14 + r() * 50), size: [9, 15] });
      ch.position.set(x, y, z); ch.userData.y0 = y; ch.userData.tick = (t) => { ch.position.y = y + Math.sin(t * 0.08 + i) * 1.4; }; tick.push(ch); g.add(ch);
    });
  }
  return towers;
}

export { PALETTES, hookLayout, COUNTRY_ORDER };
