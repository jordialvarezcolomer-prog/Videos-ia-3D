/**
 * Where everything of the hook city is (pure maths, shared by the environment and the episode's cameras).
 * The city is one island (radius ISLAND.R) centred on HOOK_CENTER; the 32 pitches are districts inside it, in three
 * rings round the central tower. Ring 1 is the seven featured countries, Brazil facing the camera.
 */
export const HOOK_CENTER = [0, 0, -150];
export const ISLAND = { R: 245, roads: [112, 168], ringR: [84, 140, 196], ringN: [7, 11, 14], pitchScale: 0.55 };
export const COUNTRY_ORDER = ['brazil', 'japan', 'italy', 'england', 'argentina', 'netherlands', 'egypt'];
/** more countries than we have districts for: the other rings repeat the seven looks in a different order (and a golden-hour final district) */
const RING_COUNTRIES = [
  COUNTRY_ORDER,
  ['japan', 'brazil', 'netherlands', 'italy', 'egypt', 'england', 'argentina', 'brazil', 'japan', 'italy', 'netherlands'],
  ['england', 'egypt', 'argentina', 'brazil', 'japan', 'netherlands', 'italy', 'egypt', 'england', 'argentina', 'brazil', 'japan', 'italy', 'netherlands'],
];
export function hookLayout() {
  const out = []; let i = 0;
  ISLAND.ringR.forEach((rad, ring) => {
    const n = ISLAND.ringN[ring], off = ring === 0 ? 0 : ring === 1 ? 0.28 : 0.1;
    for (let k = 0; k < n; k++) {
      const a = Math.PI / 2 + (k + off) * (Math.PI * 2 / n), ox = Math.cos(a), oz = Math.sin(a);
      out.push({ i: i++, ring, x: HOOK_CENTER[0] + ox * rad, y: 0.1, z: HOOK_CENTER[2] + oz * rad, ry: Math.atan2(ox, oz), s: ISLAND.pitchScale, country: RING_COUNTRIES[ring][k], hero: ring === 0, ph: k * 1.7, sp: 0.05 });
    }
  });
  return out;
}

/** camera stations of the hook that must stay free of clouds (the city's clouds are placed around them) */
export const HOOK_CLEAR = [[0, 60, 330], [0, 80, 200], [0, 40, 60], [0, 14, -30], [-120, 90, 60]];
