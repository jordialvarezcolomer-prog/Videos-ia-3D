/**
 * LUMEN CITADEL – the Lumengarde academy seen as a weathered mountain fortress (original design): a clutter of towers of very
 * different sizes growing out of rock spires on a high crag, viaducts between them, moss-stained stone, steep slate roofs, two
 * star-lighthouse towers, lit windows, pines on the slopes, a deep valley with a lake, far ranges and towering clouds.
 * Terrain height is exposed as citadelHeight(x, z) so every tower stands on real rock.
 */
import * as THREE from 'three';
import { M, Builder, slateMat, rng, noise2, fbm, glowSprite, smooth } from './lumen_common.js';
import { Windows, cone, cyl, box, stoneMat, lake } from './lumen_castle.js';
import { sweepBeam, fogLayer } from './props_lumenfx.js';
import { cumulus } from './skyrock.js';

const N0 = noise2(11), N1 = noise2(23);
/** terrain/rock material: vertex colours + a world-space (no UV stretching on cliffs) procedural detail: colour grain, strata, cracks and a real bump from the same field */
function rockMaterial({ bump = 1.0, scale = 1.0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vWP;
      float hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float rock(vec3 p){ p *= ${scale.toFixed(2)}; float n = vn(p * 0.5) * 0.55 + vn(p * 1.5) * 0.3 + vn(p * 4.3) * 0.12 + vn(p * 11.0) * 0.03;
        float strata = 0.5 + 0.5 * sin(p.y * 1.9 + vn(p * 0.25) * 7.0); float cr = pow(1.0 - abs(2.0 * vn(p * 0.9 + 7.0) - 1.0), 12.0); return n * 0.8 + strata * 0.2 - cr * 0.22; }
      vec3 perturbH(vec3 sp, vec3 sn, vec2 d, float fd){ vec3 sx = normalize(dFdx(sp)), sy = normalize(dFdy(sp)); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1) * fd; vec3 g = sign(det) * (d.x * r1 + d.y * r2); return normalize(abs(det) * sn - g); }
      ` + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float rk = rock(vWP); diffuseColor.rgb *= 0.45 + 1.15 * rk;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float h0 = rock(vWP); normal = perturbH(-vViewPosition, normal, vec2(dFdx(h0), dFdy(h0)) * ' + (bump * 20).toFixed(1) + ', faceDirection); }');
  };
  m.customProgramCacheKey = () => 'rockmat' + bump + scale;
  return m;
}

/** crag height field: a steep massif, summit plateau near the origin, ridged noise for spires */
export function citadelHeight(x, z) {
  const r = Math.hypot(x * 0.9, z * 1.15), massif = 170 * Math.exp(-Math.pow(r / 230, 2.1));
  const ridge = 1 - Math.abs(fbm(N0, x * 0.012 + 3, z * 0.012 + 3, 4) * 2 - 1);
  const crag = Math.pow(ridge, 2.2) * 80 * Math.min(1, massif / 60);
  const plateau = Math.exp(-Math.pow(r / 86, 4)) * 22;
  return massif + crag * 0.8 + plateau + (fbm(N1, x * 0.05, z * 0.05, 3) - 0.5) * 8 - 40;
}

export function lumenCitadel({ seed = 9, litWindows = 0.55, beam = true, beamStrength = 0.4 } = {}) {
  const R = rng(seed), g = new THREE.Group(), B = new Builder(), W = new Windows(); W.R = rng(seed + 4);
  // ── terrain: a coarse outer skirt + a dense inner mesh (1.3-stud grid) with real rock detail, strata, cracks, moss and grass ──
  const rockTint = (c, x, y, z, up) => {
    const n = fbm(N1, x * 0.08, z * 0.08, 3), band = Math.sin(y * 0.62 + fbm(N0, x * 0.03, z * 0.03, 3) * 6.0), crack = Math.pow(1 - Math.abs(2 * fbm(N0, x * 0.42 + 5, z * 0.42 + 5, 3) - 1), 9), grain = fbm(N1, x * 1.7, z * 1.7, 2), patch = fbm(N0, x * 0.11 + 20, z * 0.11, 3);
    if (up < 0.8) { c.setRGB(0.3 + n * 0.1, 0.25 + n * 0.08, 0.2 + n * 0.06); c.multiplyScalar(0.86 + band * 0.12); c.multiplyScalar(1 - crack * 0.42); if (y < 110 && patch > 0.55) c.lerp(new THREE.Color(0x4f7a38), Math.min(0.55, (patch - 0.55) * 2.2)); if (up > 0.6) c.lerp(new THREE.Color(0x58823a), 0.25 * (0.8 - up) * 5 * (grain > 0.45 ? 1 : 0.4)); }
    else if (y > 175) { c.setRGB(0.34 + n * 0.08, 0.32 + n * 0.08, 0.28 + n * 0.06); c.multiplyScalar(0.9 + band * 0.08); c.multiplyScalar(1 - crack * 0.3); }
    else { c.setRGB(0.14 + n * 0.07, 0.28 + n * 0.12, 0.09 + n * 0.04); if (patch > 0.6) c.lerp(new THREE.Color(0x5a4a30), Math.min(0.7, (patch - 0.6) * 3)); c.multiplyScalar(0.9 + grain * 0.28); }
    c.multiplyScalar(0.9 + (grain - 0.5) * 0.35);
  };
  const detailH = (x, z) => ((fbm(N1, x * 0.33, z * 0.33, 3) - 0.5) * 2.4 + (fbm(N0, x * 0.95, z * 0.95, 2) - 0.5) * 0.9);
  const buildTerrain = (S, seg, inner) => {
    const geo = new THREE.PlaneGeometry(S, S, seg, seg); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = citadelHeight(x, z); if (inner) { const e = Math.min(1, Math.max(0, (S / 2 - Math.max(Math.abs(x), Math.abs(z))) / 18)); y += detailH(x, z) * e * e; } else y -= 3.5; p.setY(i, y); }
    geo.computeVertexNormals(); const nn = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) { rockTint(c, p.getX(i), p.getY(i), p.getZ(i), nn.getY(i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const t = new THREE.Mesh(geo, rockMaterial({ bump: inner ? 1.0 : 0.8, scale: inner ? 0.55 : 0.35 })); t.receiveShadow = true; t.castShadow = !inner; return t;
  };
  g.add(buildTerrain(900, 200, false)); g.add(buildTerrain(380, 290, true));
  const stone = stoneMat(0xb2a690), stoneD = stoneMat(0x8c8272), stoneM = stoneMat(0x9aa088), stoneW = stoneMat(0xc8bca2);
  const roofs = [slateMat(0x2e4a58), slateMat(0x3b3f5c), slateMat(0x4a3b52), slateMat(0x2f5240)], gold = M(0xd9a93a, 0.3, { metalness: 0.8 });
  const Hh = citadelHeight;
  const tower = (x, z, r, h, o = {}) => { const y0 = Hh(x, z) - 4, mat = o.moss ? stoneM : stone;
    cyl(B, stoneD, x, y0 - 8, z, r + 3, r + 0.6, 12, 18); cyl(B, mat, x, y0 + 4, z, r + 0.5, r, h * 0.55, 20); cyl(B, mat, x, y0 + 4 + h * 0.55, z, r, r * 0.86, h * 0.45, 20);
    const top = y0 + 4 + h; cyl(B, stoneD, x, top - 3, z, r * 0.86, r + 1.8, 3.5, 20); cyl(B, stone, x, top + 0.4, z, r + 1.8, r + 1.8, 2.5, 20);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; B.add(new THREE.BoxGeometry(1.2, 1.8, 2.2), stoneD, { x: x + Math.cos(a) * (r + 1.0), y: top - 4.4, z: z + Math.sin(a) * (r + 1.0), ry: -a }); }
    if (r > 6 && !o.flat) { const a = x * 0.37, tx = x + Math.cos(a) * (r + 1.6), tz = z + Math.sin(a) * (r + 1.6), th = h * 0.7; cyl(B, stone, tx, y0 + 4, tz, 2.4, 2.2, th, 12); cone(B, roofs[(o.roof ?? 0) + 1 & 3], tx, y0 + 4 + th, tz, 3.4, 9, 12); }
    if (o.flat) { for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; B.add(new THREE.BoxGeometry(1.6, 2.2, 2.4), stoneD, { x: x + Math.cos(a) * (r + 1.6), y: top + 3, z: z + Math.sin(a) * (r + 1.6), ry: -a }); } }
    else { cone(B, roofs[o.roof ?? Math.floor(R() * 4)], x, top + 2.4, z, r + 2.8, o.roofH ?? 12 + r * 2.2, 20); B.add(new THREE.SphereGeometry(0.7, 8, 6), gold, { x, y: top + 2.4 + (o.roofH ?? 12 + r * 2.2) + 0.5, z }); }
    const rows = Math.floor(h / 9); for (let k = 0; k < rows; k++) for (let q = 0; q < 3; q++) { const a = k * 1.7 + q * 2.1 + x; W.add(x + Math.sin(a) * (r + 0.02), y0 + 10 + k * 8.5, z + Math.cos(a) * (r + 0.02), a, 1.1, 3.0, litWindows); }
    return top; };
  const hall = (x, z, w, d, h, ry, roof) => { const y0 = Hh(x, z) - 3; box(B, stoneD, x, y0 - 10, z, w + 4, 12, d + 4, ry); box(B, stone, x, y0, z, w, h, d, ry);
    const rh = h * 0.8, sh = new THREE.Shape(); sh.moveTo(-w / 2 - 1.2, 0); sh.lineTo(0, rh); sh.lineTo(w / 2 + 1.2, 0); sh.closePath(); const pr = new THREE.ExtrudeGeometry(sh, { depth: d + 2.4, bevelEnabled: false }); pr.translate(0, 0, -(d + 2.4) / 2); const uv = pr.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 7, uv.getY(i) / 7); B.add(pr, roof, { x, y: y0 + h, z, ry });
    const c = Math.cos(ry), s = Math.sin(ry); for (let k = 0; k <= Math.floor(w / 9); k++) { const lx = -w / 2 + 3 + k * 9; B.add(new THREE.BoxGeometry(2.4, h * 0.9, 3.4), stoneD, { x: x + c * lx + s * (d / 2 + 1.4), y: y0 + h * 0.45, z: z - s * lx + c * (d / 2 + 1.4), ry }); B.add(new THREE.ConeGeometry(2.0, 4, 4), stoneD, { x: x + c * lx + s * (d / 2 + 1.4), y: y0 + h * 0.9 + 2, z: z - s * lx + c * (d / 2 + 1.4), ry: ry + 0.785 }); }
    for (let k = 0; k < 2; k++) { const lx = -w / 4 + k * w / 2, dy = y0 + h + rh * 0.3; B.add(new THREE.BoxGeometry(4.4, 5, 3), stone, { x: x + c * lx + s * (d / 2 - 2.2), y: dy + 1.5, z: z - s * lx + c * (d / 2 - 2.2), ry }); B.add(new THREE.ConeGeometry(3.6, 4.4, 4), roofs[k + 1], { x: x + c * lx + s * (d / 2 - 2.2), y: dy + 5.2, z: z - s * lx + c * (d / 2 - 2.2), ry: ry + 0.785 }); W.add(x + c * lx + s * (d / 2 - 0.6), dy + 1.6, z - s * lx + c * (d / 2 - 0.6), ry, 1.6, 3, 1); }
    for (let k = 0; k < Math.floor(w / 6); k++) for (let q = 0; q < Math.floor(h / 9); q++) { const lx = -w / 2 + 4 + k * 6; W.add(x + c * lx + s * (d / 2 + 0.05), y0 + 6 + q * 8, z - s * lx + c * (d / 2 + 0.05), ry, 1.4, 3.6, litWindows); } };
  const viaduct = (a, b, y) => { const [x0, z0] = a, [x1, z1] = b, L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0); B.add(new THREE.BoxGeometry(5, 2, L), stoneW, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, ry: ang, uv: [1, L / 8] }); B.add(new THREE.BoxGeometry(6, 1, L), stoneD, { x: (x0 + x1) / 2, y: y + 1.4, z: (z0 + z1) / 2, ry: ang }); const n = Math.max(2, Math.floor(L / 14)); for (let i = 1; i < n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, gy = Hh(x, z); if (y - gy > 3) B.add(new THREE.CylinderGeometry(1.8, 2.6, y - gy + 4, 8), stoneD, { x, y: (y + gy) / 2 - 1, z }); } };
  // ── layout: a deliberate clutter, tallest towers off-centre ──
  const T = [ [0, 0, 11, 62, { roof: 1 }], [-34, -18, 8, 78, { roof: 0 }], [30, -26, 9, 70, { roof: 2 }], [58, 6, 6.5, 52, { roof: 3, moss: true }], [-62, 10, 7, 58, { roof: 1, moss: true }],
    [-22, 34, 6, 44, { roof: 3 }], [20, 38, 7.5, 50, { roof: 0 }], [-8, -52, 8.5, 88, { roof: 2 }], [-70, -30, 5.5, 40, { flat: true }], [74, -34, 6, 46, { flat: true, moss: true }], [88, 28, 5, 36, { roof: 1 }], [-90, 38, 5, 38, { roof: 2, moss: true }] ];
  const tops = T.map(([x, z, r, h, o]) => ({ x, z, top: tower(x, z, r, h, o) }));
  hall(-10, 12, 46, 20, 30, 0.15, roofs[0]); hall(34, 14, 28, 16, 26, -0.4, roofs[3]); hall(-52, -4, 24, 14, 24, 0.5, roofs[1]); hall(8, -26, 34, 14, 34, 0.0, roofs[2]);
  for (let i = 0; i < 18; i++) { const a = R() * 6.283, rr = 30 + R() * 70, x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.9; tower(x, z, 3 + R() * 3, 18 + R() * 26, { roof: Math.floor(R() * 4), moss: R() < 0.5 }); }
  viaduct([-34, -18], [0, 0], Hh(0, 0) + 44); viaduct([0, 0], [30, -26], Hh(0, 0) + 40); viaduct([30, -26], [58, 6], Hh(58, 6) + 34); viaduct([-34, -18], [-62, 10], Hh(-62, 10) + 36); viaduct([-8, -52], [-34, -18], Hh(-34, -18) + 52);
  // the two star-lighthouses: slim, tall, banded, with a glowing lens
  const lamps = [];
  for (const [x, z] of [[-96, -12], [64, -62]]) { const y0 = Hh(x, z) - 4, r = 5.4, Ht = 96; cyl(B, stoneD, x, y0 - 6, z, r + 3, r + 0.5, 10, 20); cyl(B, stoneW, x, y0 + 4, z, r + 0.4, r - 1.2, Ht, 24);
    for (let k = 0; k < 5; k++) cyl(B, M(k % 2 ? 0x8a3a30 : 0xe8dcc0, 0.9, { surface: 'stone' }), x, y0 + 14 + k * 17, z, r - k * 0.3, r - k * 0.3 - 0.4, 7, 24);
    cyl(B, stoneD, x, y0 + 4 + Ht, z, r - 1.2, r + 2.6, 2.6, 24); cyl(B, stoneD, x, y0 + 6.6 + Ht, z, r + 2.6, r + 2.6, 1, 24);
    const L = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 7, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xcffff0, emissive: 0x9ff0ff, emissiveIntensity: 1.6, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); L.position.set(x, y0 + 11 + Ht, z); g.add(L);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 1), new THREE.MeshBasicMaterial({ color: 0xe8ffff, toneMapped: false })); core.position.copy(L.position); core.scale.y = 1.4; g.add(core);
    cone(B, M(0x2e3a58, 0.5, { metalness: 0.5 }), x, y0 + 15 + Ht, z, 5.6, 10, 18); const gl = glowSprite(0xbfffff, 46, 0.7); gl.position.copy(L.position); g.add(gl); lamps.push([x, y0 + 11 + Ht, z]); }
  // ── pines on the slopes ──
  { const pm = M(0x254a30, 0.9, { surface: 'foliage' }), pm2 = M(0x2d5a36, 0.9, { surface: 'foliage' }), wood = M(0x5a3a1e, 0.8, { surface: 'bark' }), trunk = new THREE.CylinderGeometry(0.4, 0.7, 4, 6);
    let n = 0; for (let i = 0; i < 2600 && n < 520; i++) { const x = (R() - 0.5) * 760, z = (R() - 0.5) * 760, y = Hh(x, z); if (y < -30 || y > 130 || Math.hypot(x, z) < 108) continue; const e = 2; const nx = Hh(x + e, z) - Hh(x - e, z), nz = Hh(x, z + e) - Hh(x, z - e); if (Math.hypot(nx, nz) / (2 * e) > 0.9) continue; const s = 1.5 + R() * 2.2; B.add(trunk, wood, { x, y: y + 2 * s, z, s }); [[5.5, 8, 3], [4.2, 7, 7.5], [2.8, 6, 12]].forEach(([r, h, yy], k) => B.add(new THREE.ConeGeometry(r, h, 7, 1), k % 2 ? pm : pm2, { x, y: y + yy * s + h / 2 * s, z, s, uv: [1, 1] })); n++; } }
  { const rk = M(0x6f675b, 0.95, { surface: 'cliff', repeat: 1 }); for (let i = 0; i < 480; i++) { const a = R() * 6.283, rr = 60 + R() * 150, x = Math.cos(a) * rr * 1.1, z = Math.sin(a) * rr * 0.9, y = Hh(x, z), sc = 2 + R() * 6; B.add(new THREE.DodecahedronGeometry(1, 0), rk, { x, y: y + sc * 0.3, z, s: [sc * (0.8 + R() * 0.8), sc * (0.6 + R() * 0.7), sc * (0.8 + R() * 0.8)], rx: R() * 3, ry: R() * 3, rz: R() * 3, uv: [1.2, 1.2] }); } }
  { // undergrowth between the trees: grass tufts, shrubs, flat stones and fallen branches
    const tuft = M(0x5d8f3a, 0.95, { surface: 'foliage', repeat: 1 }), tuft2 = M(0x7aa648, 0.95, { surface: 'foliage', repeat: 1 }), shrub = M(0x2f5f34, 0.95, { surface: 'foliage', repeat: 1 }), shrub2 = M(0x4a7a3a, 0.95, { surface: 'foliage', repeat: 1 }), flat = M(0x78705f, 0.95, { surface: 'cliff', repeat: 1 }), branch = M(0x4a3420, 0.9, { surface: 'bark', repeat: 1 });
    const spot = () => { for (let k = 0; k < 12; k++) { const x = (R() - 0.5) * 360, z = (R() - 0.5) * 360, y = Hh(x, z); if (Math.hypot(x, z) < 100 || y < -30 || y > 150) continue; const nx = Hh(x + 1.5, z) - Hh(x - 1.5, z), nz = Hh(x, z + 1.5) - Hh(x, z - 1.5); const sl = Math.hypot(nx, nz) / 3; return { x, z, y: y + detailH(x, z) * 0.5, sl }; } return null; };
    for (let i = 0; i < 1500; i++) { const q = spot(); if (!q || q.sl > 0.8) continue; const s2 = 0.9 + R() * 1.3; for (let k = 0; k < 5; k++) { const a = k * 1.26 + R(); B.add(new THREE.ConeGeometry(0.32, 2.4, 4), k % 2 ? tuft : tuft2, { x: q.x + Math.cos(a) * 0.5 * s2, y: q.y + 1.0 * s2, z: q.z + Math.sin(a) * 0.5 * s2, rx: Math.sin(a) * 0.4, rz: -Math.cos(a) * 0.4, s: s2, uv: [1, 1] }); } }
    for (let i = 0; i < 360; i++) { const q = spot(); if (!q || q.sl > 0.9) continue; const s2 = 1.2 + R() * 2.0; B.add(new THREE.IcosahedronGeometry(1, 1), R() < 0.5 ? shrub : shrub2, { x: q.x, y: q.y + s2 * 0.55, z: q.z, s: [s2 * 1.2, s2 * 0.8, s2 * 1.1], ry: R() * 6, uv: [2, 2] }); }
    for (let i = 0; i < 700; i++) { const q = spot(); if (!q) continue; const s2 = 0.5 + R() * 1.6; B.add(new THREE.DodecahedronGeometry(1, 0), flat, { x: q.x, y: q.y + s2 * 0.25, z: q.z, s: [s2 * 1.4, s2 * 0.6, s2 * 1.1], rx: (R() - 0.5) * 0.5, ry: R() * 6, rz: (R() - 0.5) * 0.5, uv: [1, 1] }); }
    for (let i = 0; i < 120; i++) { const q = spot(); if (!q || q.sl > 0.6) continue; B.add(new THREE.CylinderGeometry(0.22, 0.3, 5 + R() * 4, 6), branch, { x: q.x, y: q.y + 0.4, z: q.z, rz: Math.PI / 2 + (R() - 0.5) * 0.2, ry: R() * 6, uv: [0.5, 1] }); }
  }
  B.build(g); W.build(g);
  // ── valley lake, mist, clouds ──
  const lk = lake({ color: 0x1a4a58, opacity: 0.88, y: -60 }); g.add(lk);
  const mist = new THREE.Group(); [[-50, 0.22, 0xcfe0e8], [-8, 0.12, 0xd8e6ee], [60, 0.08, 0xe6eef2]].forEach(([y, o, c], i) => { const f = fogLayer({ w: 1200, d: 1200, color: c, opacity: o, speed: 0.004 + i * 0.002, seed: i + 5, tile: 4 }); f.position.y = y; mist.add(f); }); g.add(mist);
  const clouds = new THREE.Group(); for (let i = 0; i < 16; i++) { const c = cumulus({ size: 70 + R() * 90, seed: i + 2 }); const a = R() * 6.283, d = 380 + R() * 460, cp = [Math.cos(a) * d, 120 + R() * 250, Math.sin(a) * d - 120]; c.rotation.y = R() * 6; if ([[-430, 175, 540], [360, 235, 470], [-330, 165, 480], [-300, 150, 350]].some((q) => Math.hypot(cp[0] - q[0], cp[1] - q[1], cp[2] - q[2]) < 260)) continue; c.position.set(...cp); clouds.add(c); } g.add(clouds);
  if (beam) lamps.forEach(([x, y, z], i) => { const b = sweepBeam({ length: 380, spread: 9, color: 0xe8fff4, speed: 0.2 * (i ? -1 : 1), phase: i * 2.2, strength: beamStrength, tilt: 0.12, wobble: 0.04 }); b.position.set(x, y, z); g.add(b); });
  g.userData.tops = tops;
  g.userData.tick = (t) => { lk.userData.tick?.(t); mist.children.forEach((m) => m.userData.tick?.(t)); g.children.forEach((c) => { if (c.userData.tick && c !== g && c !== lk) c.userData.tick(t); }); };
  return g;
}
