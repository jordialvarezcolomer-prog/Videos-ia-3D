/** Where the 32 pitches of the hook city float (pure maths, shared by the environment and the episode's camera). */
import { rng } from '../core/spring.js';
export const HOOK_CENTER = [0, 0, -150];
export function hookLayout() {
  const R = rng(7), out = [];
  for (let i = 0; i < 32; i++) {
    const u = i / 32, ang = u * Math.PI * 5.2 + 0.6, rad = 62 + (i % 4) * 22 + R() * 12, y = -26 + u * 190 + R() * 10, sc = 1.7 + R() * 0.9;
    out.push({ i, x: Math.cos(ang) * rad, y, z: HOOK_CENTER[2] + Math.sin(ang) * rad * 0.9, ry: ang + Math.PI / 2 + (R() - 0.5) * 0.6, s: sc, ph: R() * 6, sp: 0.05 + R() * 0.06 });
  }
  return out;
}

/** camera stations of the hook that must stay free of clouds (the city's clouds are placed around them) */
export const HOOK_CLEAR = [[-140, 130, 55], [28, 95, 135], [26, 93, 108], [20, 92, 60], [10, 90, 20]];
