/**
 * Where everything of the hook city is (pure maths, shared by the environment and the episode's cameras).
 * The hook city (fieldCityLayout, below) is a terraced grid of football-field podiums round a colossal stadium.
 */
export const HOOK_CENTER = [0, 0, -150];
/** camera stations of the hook that must stay free of clouds (the city's clouds are placed around them) */
export const HOOK_CLEAR = [[0, 60, 330], [0, 80, 200], [0, 40, 60], [0, 14, -30], [-120, 90, 60]];


// ───────────────────────── v3 · the city made only of football fields ─────────────────────────
/** One podium per pitch: footprint FIELD.pod, pitch FIELD.pitch on its roof; streets of artificial turf in between. */
export const FIELD = { pitch: [36, 24], pod: [44, 32], step: [60, 46], R: 255, megaR: 92 };
function hash(a, b) { let h = (a * 374761393 + b * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
/** terraced grid of fields (x, z, roof height h), heights relaxed so neighbours differ by ≤ 16 studs; mega = the colossal stadium */
export function fieldCityLayout() {
  const [sx, sz] = FIELD.step, cells = [], idx = new Map(), mega = { x: HOOK_CENTER[0], z: HOOK_CENTER[2], r: FIELD.megaR };
  const nx = Math.ceil(FIELD.R / sx) + 1, nz = Math.ceil(FIELD.R / sz) + 1;
  for (let iz = -nz; iz <= nz; iz++) for (let ix = -nx; ix <= nx; ix++) {
    const wob = (v) => v, x = ix * sx + 5 * Math.sin(iz * 0.9 + ix * 0.3) + (iz % 2 ? sx * 0.12 : 0), z = iz * sz + 5 * Math.sin(ix * 0.8 - iz * 0.4);
    const r = Math.hypot(x, z); if (r > FIELD.R || r < FIELD.megaR + 44) continue;
    const k = 1 - r / FIELD.R, raw = Math.round((k * 3.2 + hash(ix, iz) * 1.6) * 1) * 8;
    idx.set(ix + ',' + iz, cells.length); cells.push({ ix, iz, x: x + HOOK_CENTER[0], z: z + HOOK_CENTER[2], h: 6 + Math.min(40, raw), r });
  }
  for (let pass = 0; pass < 4; pass++) for (const c of cells) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const n = cells[idx.get(c.ix + dx + ',' + (c.iz + dz))]; if (n && c.h - n.h > 16) c.h = n.h + 16; }
  cells.forEach((c, i) => { c.i = i; c.country = ['brazil', 'japan', 'italy', 'england', 'argentina', 'netherlands', 'egypt', 'spain', 'france', 'portugal'][Math.floor(hash(c.ix + 9, c.iz + 4) * 10)]; });
  return { cells, idx, mega, hash };
}


// ───────────────────────── v4 · the floating island: 32 plots, one per country ─────────────────────────
/** 6 × 6 grid minus its four corners = 32 plots; the island (ellipse) is centred on the origin, front (the open edge) at +z */
export const ISLAND = { step: [64, 56], a: 238, b: 214, cols: 6, rows: 6 };
export const ISLAND_COUNTRIES = ['brazil', 'argentina', 'spain', 'france', 'england', 'germany', 'portugal', 'netherlands', 'italy', 'belgium', 'croatia', 'usa', 'mexico', 'canada', 'colombia', 'uruguay', 'japan', 'southkorea', 'morocco', 'senegal', 'egypt', 'nigeria', 'ghana', 'cameroon', 'ivorycoast', 'sweden', 'norway', 'denmark', 'switzerland', 'poland', 'chile', 'peru'];
/** shirt, secondary colours of the fans of countries that have no kit in kits.js */
export const COUNTRY_COLORS = { germany: [0xffffff, 0x111111], belgium: [0xd8202e, 0xfdda24], croatia: [0xf5f5f5, 0xd8202e], usa: [0x1f3a8a, 0xffffff], mexico: [0x0a7a48, 0xd8202e], canada: [0xd8202e, 0xffffff], colombia: [0xfcd116, 0x0a3a9a], uruguay: [0x6cb4e8, 0xffffff], southkorea: [0xd8202e, 0x111111], morocco: [0xc1272d, 0x006233], senegal: [0x00853f, 0xfdef42], nigeria: [0x008751, 0xffffff], ghana: [0xfcd116, 0xce1126], cameroon: [0x007a5e, 0xce1126], ivorycoast: [0xf77f00, 0x009e60], sweden: [0xfecc00, 0x006aa7], denmark: [0xc8102e, 0xffffff], switzerland: [0xd52b1e, 0xffffff], poland: [0xffffff, 0xdc143c], chile: [0xd52b1e, 0x0039a6], peru: [0xffffff, 0xd91023] };
export function islandLayout() {
  const [sx, sz] = ISLAND.step, plots = []; let k = 0;
  for (let j = ISLAND.rows - 1; j >= 0; j--) for (let i = 0; i < ISLAND.cols; i++) {
    if ((i === 0 || i === ISLAND.cols - 1) && (j === 0 || j === ISLAND.rows - 1)) continue;
    plots.push({ i, j, x: (i - (ISLAND.cols - 1) / 2) * sx, z: (j - (ISLAND.rows - 1) / 2) * sz, country: ISLAND_COUNTRIES[k++] });
  }
  return plots;
}
