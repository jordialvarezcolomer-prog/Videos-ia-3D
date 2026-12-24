/**
 * Where the sleeping giant is, in world studs (shared by the rig and the sets).
 * Gorm lies on his back at the world origin: head toward −z, boots toward +z, scale 6 (≈ 215 studs long, belly ≈ 82 high).
 */
export const S = 6;
export const LIE = { y: 6.6, z: 18.2 };                       // body offset (local units) when lying
const ell = (x, z, cy, cz, rx, ry, rz) => { const u = 1 - (x / rx) ** 2 - ((z - cz) / rz) ** 2; return u <= 0 ? -Infinity : cy + ry * Math.sqrt(u); };
/** height of the top of his chest + belly at world (x, z), or −Infinity beside him */
export const bodyTop = (x, z) => Math.max(ell(x, z, 41.1, 16.2, 44.9, 41.0, 38.9), ell(x, z, 39.0, -15.0, 47.0, 35.6, 38.3));
export const HEAD = { x: 0, y: 45.6, z: -72, r: 35 };
export const NOSE = [0, 90, -70];
export const MOUTH = [0, 74, -52];
