/**
 * Procedural, tileable PBR surface maps (normal + roughness), generated once on a canvas and shared.
 *
 * Why: the references use a toy-like PBR look – smooth plastic characters whose surfaces still catch
 * light with micro-variation, fabric that reads as cloth in close-ups, and sets with readable
 * material (planks, turf, asphalt, soil). Flat colour alone looks "CG-default"; a strong texture
 * would break the toy style. Every surface here is therefore height-field based and SUBTLE:
 * it modulates light (normal / roughness), never the base colour, so palettes stay exactly
 * as defined in the library.
 *
 * Usage: toonMat(color, rough, { surface: 'fabric' })   or   applySurface(material, 'wood', repeat)
 * Kinds: plastic, fabric, knit, wood, stone, grass, turf, soil, asphalt, bark, metal,
 *        brick, stucco, concrete, paint (worn road markings), foliage (leaf clusters)
 *
 * Kinds with `albedo: [lo, hi]` also get a grayscale DETAIL map (material.map, multiplied by the
 * material colour): wood grain, single bricks, asphalt grains, worn paint. The range stays close to
 * 1, so the library palette is kept and only the material reads (high-budget Blender look).
 */
import * as THREE from 'three';
import { hiCanvas, QUALITY } from '../core/quality.js';

/** texels per tile: 1024 in the sharp profile, the original 256 in the classic one */
let SIZE = 1024;
const cache = new Map();

/** tileable value noise: lattice of period `p` wraps exactly across the canvas */
function tileNoise(seed, p) {
  const r = new Float32Array(p * p);
  let s = seed >>> 0;
  for (let i = 0; i < r.length; i++) { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); r[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const q = (x) => x * x * x * (x * (x * 6 - 15) + 10); // quintic → C2, no grid creases
  return (u, v) => {
    const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y), fx = q(x - xi), fy = q(y - yi);
    const g = (i, j) => r[((j % p + p) % p) * p + ((i % p + p) % p)];
    const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
const fbm = (seed, base, oct = 4) => { const n = []; for (let o = 0; o < oct; o++) n.push(tileNoise(seed + o * 101, base << o)); return (u, v) => { let s = 0, a = 0.5, w = 0; for (const f of n) { s += f(u, v) * a; w += a; a *= 0.5; } return s / w; }; };

/** height functions h(u,v) ∈ [0,1] and roughness offsets per kind */
const KINDS = {
  plastic: { h: (() => { const n = fbm(11, 8, 3); return (u, v) => n(u, v); })(), strength: 0.6, rough: [0.0, 0.08], normalScale: 0.12 },
  fabric: { h: (() => { const n = fbm(21, 16, 2); return (u, v) => { const a = Math.sin(u * Math.PI * 2 * 64), b = Math.sin(v * Math.PI * 2 * 64); const w = 0.5 + 0.25 * (a * a - b * b); return w * 0.6 + n(u, v) * 0.4; }; })(), strength: 1.2, rough: [0.08, 0.14], normalScale: 0.16 }, // isotropic plain weave
  knit: { h: (() => { const n = fbm(23, 8, 2); return (u, v) => { const x = u * 24, y = v * 32; const k = Math.abs(((x + Math.abs(((y % 1) + 1) % 1 - 0.5)) % 1) - 0.5) * 2; return k * 0.8 + n(u, v) * 0.2; }; })(), strength: 2.2, rough: [0.15, 0.1], normalScale: 0.5 },
  wood: { h: (() => { const n = fbm(31, 4, 4), m = fbm(37, 32, 2); return (u, v) => { const plank = Math.floor(u * 4); const seam = Math.min(1, Math.abs((u * 4) % 1 - 0.5) * 2 > 0.96 ? 0 : 1); const g = 0.5 + 0.5 * Math.sin((v * 6 + n(u * 0.25 + plank * 0.21, v) * 3) * Math.PI * 2); return seam * (0.55 + 0.3 * g + 0.15 * m(u, v)); }; })(), strength: 2.5, rough: [0.0, 0.18], normalScale: 0.45 },
  stone: { h: fbm(41, 4, 5), strength: 3.0, rough: [0.05, 0.2], normalScale: 0.6 },
  grass: { h: (() => { const n = fbm(51, 16, 3), m = fbm(53, 64, 1); return (u, v) => n(u, v) * 0.6 + m(u, v) * 0.4; })(), strength: 2.0, rough: [0.1, 0.12], normalScale: 0.5 },
  turf: { h: (() => { const m = fbm(61, 64, 2); return (u, v) => m(u, v); })(), strength: 1.4, rough: [0.1, 0.1], normalScale: 0.26 },
  soil: { h: (() => { const n = fbm(71, 8, 5); return (u, v) => n(u, v); })(), strength: 3.5, rough: [0.15, 0.1], normalScale: 0.7 },
  asphalt: { h: (() => { const m = fbm(81, 64, 2); return (u, v) => m(u, v); })(), strength: 3.0, rough: [0.1, 0.15], normalScale: 0.4 },
  // deep vertical fissures (ridged sine, wobbling with noise) crossed by sparse cracks
  bark: { h: (() => { const n = fbm(91, 4, 4), m = fbm(93, 24, 2); return (u, v) => { const rdg = 1 - Math.abs(Math.sin((u * 7 + n(u, v) * 1.6) * Math.PI)); return Math.pow(rdg, 1.6) * 0.75 + m(u, v) * 0.25; }; })(), strength: 4.2, rough: [0.1, 0.12], normalScale: 0.9 },
  metal: { h: (() => { const m = fbm(97, 128, 1); return (u, v) => m(u, v * 0.05); })(), strength: 0.8, rough: [-0.1, 0.1], normalScale: 0.15 },
  // running-bond brick, 8 courses per tile: mortar joints are low (and rougher), every brick has its own tone
  brick: { h: (() => { const n = fbm(111, 32, 2); return (u, v) => { const row = Math.floor(v * 8), x = u * 4 + (row % 2) * 0.5, fx = x - Math.floor(x), fy = v * 8 - row; const m = fx < 0.04 || fx > 0.96 || fy < 0.08 || fy > 0.92 ? 0 : 1; return m * (0.75 + 0.25 * n(u, v)); }; })(), strength: 2.2, rough: [0.05, 0.2], normalScale: 0.35,
    albedo: [0.8, 1.0], tone: (() => { const n = fbm(113, 64, 2); return (u, v) => { const row = Math.floor(v * 8), x = u * 4 + (row % 2) * 0.5, id = Math.floor(x) * 7 + row * 13; const m = (x % 1 < 0.04 || x % 1 > 0.96 || (v * 8) % 1 < 0.08 || (v * 8) % 1 > 0.92); return m ? 1 : 0.55 + 0.3 * (((id * 2654435761) >>> 0) % 997) / 997 + 0.15 * n(u, v); }; })() },
  stucco: { h: (() => { const n = fbm(121, 32, 4); return (u, v) => n(u, v); })(), strength: 2.0, rough: [0.08, 0.12], normalScale: 0.17, albedo: [0.9, 1.0] },
  // poured slabs with expansion joints every tile + fine aggregate
  concrete: { h: (() => { const n = fbm(131, 16, 3), m = fbm(133, 128, 1); return (u, v) => { const j = u < 0.015 || u > 0.985 || v < 0.015 || v > 0.985 ? 0 : 1; return j * (0.6 + 0.25 * n(u, v) + 0.15 * m(u, v)); }; })(), strength: 2.0, rough: [0.05, 0.15], normalScale: 0.3, albedo: [0.82, 1.0] },
  paint: { h: (() => { const n = fbm(141, 8, 4); return (u, v) => n(u, v); })(), strength: 1.0, rough: [0.0, 0.2], normalScale: 0.2, albedo: [0.45, 1.0], tone: (() => { const n = fbm(143, 8, 5), m = fbm(147, 64, 2); return (u, v) => Math.min(1, Math.max(0, (n(u, v) - 0.32) * 3.2)) * (0.7 + 0.3 * m(u, v)); })() },
};
// detail (albedo) tone per kind: defaults to the height field (wood grain, asphalt grain, stucco)
KINDS.wood.albedo = [0.78, 1.0];
KINDS.asphalt.albedo = [0.7, 1.0]; KINDS.asphalt.tone = (() => { const g = fbm(83, 128, 1), p = fbm(87, 4, 3); return (u, v) => 0.55 * g(u, v) + 0.45 * p(u, v); })();
KINDS.bark.albedo = [0.68, 1.0];
// leaf mass: tileable cellular puffs (each "leaf cluster" its own tint and a dark gap between them) + fine veins
KINDS.foliage = (() => {
  const P = 11, pts = []; let sd = 7;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) pts.push([0.15 + rnd() * 0.7, 0.15 + rnd() * 0.7, rnd()]); // feature offset inside its cell + tint
  const cell = (u, v) => { // [distance to the nearest feature (0 = centre), tint of that cell]; indices wrap, so it tiles
    const x = u * P, y = v * P, xi = Math.floor(x), yi = Math.floor(y); let best = 9, tint = 0.5;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = xi + di, b = yi + dj, q = pts[((b % P + P) % P) * P + ((a % P + P) % P)], dd = Math.hypot(a + q[0] - x, b + q[1] - y);
      if (dd < best) { best = dd; tint = q[2]; }
    }
    return [best, tint];
  };
  const fine = fbm(171, 64, 2);
  return {
    h: (u, v) => { const [d] = cell(u, v); const puff = Math.max(0, 1 - d * 1.55), vein = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 44 + u * 9); return puff * 0.8 + vein * 0.08 * puff + fine(u, v) * 0.12; },
    strength: 3.0, rough: [0.05, 0.12], normalScale: 0.7, albedo: [0.55, 1.0],
    tone: (u, v) => { const [d, t] = cell(u, v); const puff = Math.max(0, 1 - d * 1.35); return Math.min(1, 0.25 + puff * 0.55 + t * 0.22 + fine(u, v) * 0.12); },
  };
})();
KINDS.stone.albedo = [0.85, 1.0];

// weathered ashlar masonry: 7 courses per tile, blocks of random width, deep mortar joints, chipped faces, per-block tone and
// vertical rain streaks (darker toward the joints and under ledges)
KINDS.ashlar = (() => {
  const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const n = fbm(201, 16, 3), chip = fbm(203, 64, 2), streak = fbm(205, 8, 3);
  const cellOf = (u, v) => { const row = Math.floor(v * 7), fy = v * 7 - row, wCount = 3 + Math.floor(hash(row, 1) * 2), off = hash(row, 2), x = (u * wCount + off) , id = Math.floor(x), fx = x - id; return { row, fy, fx, id: id * 17 + row * 31, wCount }; };
  return {
    h: (u, v) => { const c = cellOf(u, v); const m = c.fx < 0.035 || c.fx > 0.965 || c.fy < 0.06 || c.fy > 0.94; const edge = Math.min(c.fx, 1 - c.fx, c.fy * 0.7, (1 - c.fy) * 0.7); const rounded = Math.min(1, edge * 9); return m ? 0.02 : (0.45 + 0.25 * rounded + 0.18 * chip(u, v) + 0.12 * n(u, v)); },
    strength: 5.0, rough: [0.05, 0.25], normalScale: 1.0, albedo: [0.55, 1.0],
    tone: (u, v) => { const c = cellOf(u, v); const m = c.fx < 0.035 || c.fx > 0.965 || c.fy < 0.06 || c.fy > 0.94; const blk = 0.62 + 0.3 * hash(c.id, 5); const st = streak(u * 3, v * 0.4); return m ? 0.22 : Math.min(1, blk * (0.78 + 0.3 * st) * (0.88 + 0.12 * chip(u, v)) - c.fy * 0.06); },
  };
})();
// sedimentary rock face: horizontal strata of different hardness, vertical cracks, loose grain
KINDS.cliff = (() => {
  const n = fbm(211, 6, 4), g = fbm(213, 48, 2), w = fbm(215, 3, 3);
  return {
    h: (u, v) => { const band = 0.5 + 0.5 * Math.sin((v * 14 + w(u, v) * 3.2) * Math.PI), crack = Math.pow(1 - Math.abs(Math.sin((u * 5 + n(u, v) * 2.4) * Math.PI)), 6); return Math.min(1, band * 0.45 + n(u, v) * 0.35 + g(u, v) * 0.2 - crack * 0.35 + 0.2); },
    strength: 5.5, rough: [0.1, 0.25], normalScale: 1.1, albedo: [0.6, 1.0],
    tone: (u, v) => { const band = 0.5 + 0.5 * Math.sin((v * 14 + w(u, v) * 3.2) * Math.PI); return Math.min(1, 0.55 + 0.25 * band + 0.2 * n(u, v) + 0.1 * g(u, v) - 0.15 * Math.pow(1 - Math.abs(Math.sin((u * 5 + n(u, v) * 2.4) * Math.PI)), 6)); },
  };
})();
export const SURFACES = Object.keys(KINDS);

/** Build (once) and return { normalMap, roughnessMap, normalScale, rough } for a kind. Null outside a browser. */
export function surface(kind) {
  if (!KINDS[kind] || typeof document === 'undefined') return null;
  SIZE = QUALITY.classic ? 256 : QUALITY.minTexture;
  const key = kind + SIZE;
  if (cache.has(key)) return cache.get(key);
  const K = KINDS[kind], slope = K.strength * (SIZE / 256);   // the Sobel step is one texel: same relief at any resolution
  const H = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) H[y * SIZE + x] = K.h(x / SIZE, y / SIZE);
  const mk = () => { const c = hiCanvas(SIZE); return c; };
  const nc = mk(), rc = mk();
  const nd = nc.getContext('2d').createImageData(SIZE, SIZE), rd = rc.getContext('2d').createImageData(SIZE, SIZE);
  const at = (x, y) => H[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    // Sobel on the wrapped height field → tangent-space normal (tiles seamlessly)
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * slope, ny = -dy * slope, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * SIZE + x) * 4;
    nd.data[i] = (nx * 0.5 + 0.5) * 255; nd.data[i + 1] = (ny * 0.5 + 0.5) * 255; nd.data[i + 2] = (nz * 0.5 + 0.5) * 255; nd.data[i + 3] = 255;
    // roughness map multiplies material.roughness: 1 ± variation following the height (cavities rougher)
    const rv = Math.max(0, Math.min(1, 0.8 + K.rough[0] + (0.5 - at(x, y)) * K.rough[1] * 2));
    rd.data[i] = rd.data[i + 1] = rd.data[i + 2] = rv * 255; rd.data[i + 3] = 255;
  }
  nc.getContext('2d').putImageData(nd, 0, 0); rc.getContext('2d').putImageData(rd, 0, 0);
  const tex = (c, cs = THREE.NoColorSpace) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = cs; return t; };
  const out = { normalMap: tex(nc), roughnessMap: tex(rc), normalScale: K.normalScale };
  if (K.albedo) { // grayscale detail map (sRGB so the multiplier is perceptual), multiplied by the material colour
    const ac = mk(), ad = ac.getContext('2d').createImageData(SIZE, SIZE), [lo, hi] = K.albedo, tone = K.tone || ((u, v) => at(Math.round(u * SIZE), Math.round(v * SIZE)));
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const a = (lo + (hi - lo) * Math.max(0, Math.min(1, tone(x / SIZE, y / SIZE)))) * 255, i = (y * SIZE + x) * 4; ad.data[i] = ad.data[i + 1] = ad.data[i + 2] = a; ad.data[i + 3] = 255; }
    ac.getContext('2d').putImageData(ad, 0, 0);
    out.map = tex(ac, THREE.SRGBColorSpace);
  }
  cache.set(key, out);
  return out;
}

/** Attach a surface to an existing MeshStandardMaterial. repeat = tiles per UV unit. */
export function applySurface(mat, kind, repeat = 1, scale = 1) {
  const s = surface(kind);
  if (!s || !mat) return mat;
  const clone = (t) => { if (repeat === 1) return t; const c = t.clone(); c.repeat.set(repeat, repeat); c.needsUpdate = true; return c; };
  mat.normalMap = clone(s.normalMap);
  if (s.map && !mat.map) mat.map = clone(s.map);
  mat.roughnessMap = clone(s.roughnessMap);
  mat.normalScale = new THREE.Vector2(s.normalScale * scale, s.normalScale * scale);
  mat.roughness = Math.min(1, mat.roughness / 0.8); // the map is centred on 0.8 → keep the authored mean
  mat.needsUpdate = true;
  return mat;
}
