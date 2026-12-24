/**
 * PROP LIBRARY – procedural, low-poly-but-soft stylised props.
 * ---------------------------------------------------------------------------
 * Every builder returns a THREE.Group, takes an options object and a seeded
 * random function (scenes are reproducible). Sizes are in studs.
 *
 *  nature : tree, pine, bush, flower patch, grass field (instanced + wind),
 *           cloud, rock, floating island, mushroom, glowing mushroom
 *  urban  : building, road, sidewalk, lamp post, fountain, billboard, hydrant, car
 *  interior: desk, chair, chalkboard, clock, sofa, rug, picture frame, table, lantern
 *  fantasy: mushroom house, acorn house, wooden platform, rope bridge
 */
import * as THREE from 'three';
import { applySurface } from './textures.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
export const rbox = (w, h, d, r = 0.1, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));

// shared wind uniform (updated by the Director)
export const WIND = { time: { value: 0 } };
function windify(mat, strength = 0.15) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = WIND.time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      #else
        vec4 wp = vec4(0.0);
      #endif
      float k = max(position.y, 0.0);
      transformed.x += sin(uTime*1.7 + wp.x*0.35 + wp.z*0.2) * ${strength.toFixed(3)} * k * k;
      transformed.z += cos(uTime*1.3 + wp.z*0.3) * ${(strength * 0.5).toFixed(3)} * k * k;`);
  };
  mat.customProgramCacheKey = () => 'wind' + strength;
  return mat;
}

// ─────────────────────────────── NATURE ───────────────────────────────
const LEAF = new Map(); // one leaf material per colour, shared by every tree
export function tree({ height = 9, crown = 3.6, trunkColor = 0x7a4a26, leaf = [0x3f9e32, 0x5cbf3a, 0x7fd64a], seed = 1, curve = 0.6 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  g.userData.occluder = true; // the camera hides it when it blocks the subject (Stage.clearLineOfSight)
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(curve * 0.3, height * 0.35, 0), new THREE.Vector3(-curve * 0.4, height * 0.7, curve * 0.2), new THREE.Vector3(curve * 0.2, height, 0)]);
  // bark: the fissures must run ALONG the trunk (the tube's u axis is its length, so the texture is turned 90°)
  const bark = (rep) => { const m = M(trunkColor, 0.9, { surface: 'bark', repeat: rep }); return m; };
  const turned = (m) => { for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) { m[k].center.set(0.5, 0.5); m[k].rotation = Math.PI / 2; } return m; };
  const trunkMat = new THREE.MeshStandardMaterial({ color: trunkColor, roughness: 0.9 }); applySurface(trunkMat, 'bark', 2); turned(trunkMat);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, height * 0.06, 10, false), trunkMat));
  // root flare: a cone plus four buttress roots
  g.add(mesh(new THREE.ConeGeometry(height * 0.11, height * 0.18, 9), bark(1), 0, height * 0.07, 0));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + r(), root = mesh(new THREE.ConeGeometry(height * 0.035, height * 0.2, 6), bark(1), Math.cos(a) * height * 0.09, height * 0.1, Math.sin(a) * height * 0.09); root.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); g.add(root); }
  const top = path.getPoint(1), fork = path.getPoint(0.62);
  const n = 8 + Math.floor(r() * 4), leafMats = leaf.map((c) => { if (!LEAF.has(c)) LEAF.set(c, applySurface(windify(new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, flatShading: true, vertexColors: true }), 0.006), 'foliage', 2.2)); return LEAF.get(c); });
  const blobs = [];
  for (let i = 0; i < n; i++) {
    const s = crown * (0.45 + r() * 0.4), geo = new THREE.IcosahedronGeometry(s, 1);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), warm = new THREE.Color(0xfff2a0);
    for (let v = 0; v < pos.count; v++) { // light from the sky, ambient occlusion in the underside: dark belly, bright warm crown
      const t = THREE.MathUtils.clamp((pos.getY(v) / s + 1) / 2, 0, 1), k = 0.55 + 0.6 * t, c = new THREE.Color(1, 1, 1).multiplyScalar(k).lerp(warm, Math.max(0, t - 0.7) * 0.35);
      col.set([c.r, c.g, c.b], v * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const c = new THREE.Mesh(geo, leafMats[i % leafMats.length]);
    const a = r() * Math.PI * 2, d = crown * 0.55 * r();
    c.position.set(top.x + Math.cos(a) * d, top.y + (r() - 0.3) * crown * 0.6, top.z + Math.sin(a) * d);
    c.rotation.set(r() * 3, r() * 3, r() * 3);
    g.add(c); blobs.push(c.position);
  }
  // two limbs fork from the trunk into the crown (the crown no longer floats on a bare stick)
  for (let i = 0; i < 2; i++) {
    const to = blobs[i * 3 % blobs.length], A = fork, mid = new THREE.Vector3((A.x + to.x) / 2 + (i ? 0.4 : -0.4), (A.y + to.y) / 2, (A.z + to.z) / 2 + 0.2);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A.clone(), mid, to.clone().multiplyScalar(0.92).add(top.clone().multiplyScalar(0.08))]), 10, height * 0.028, 6, false), bark(1)));
  }
  return shadowed(g);
}

export function pine({ height = 7, color = 0x2f7a3a, seed = 1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.35, height * 0.3, 10), M(0x6a4024, 0.75, { surface: 'bark' }), 0, height * 0.15, 0));
  for (let i = 0; i < 3; i++) {
    const s = 1 - i * 0.25, cone = new THREE.ConeGeometry(height * 0.28 * s, height * 0.45 * s, 11), pos = cone.attributes.position, col = new Float32Array(pos.count * 3);
    for (let v = 0; v < pos.count; v++) { const t = THREE.MathUtils.clamp(pos.getY(v) / (height * 0.45 * s) + 0.5, 0, 1), k = 0.6 + 0.5 * t; col.set([k, k, k], v * 3); }
    cone.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const needles = applySurface(new THREE.MeshStandardMaterial({ color, roughness: 0.82, flatShading: true, vertexColors: true }), 'foliage', 2.5);
    g.add(mesh(cone, needles, 0, height * (0.35 + i * 0.22), 0));
  }
  return shadowed(g);
}

export function bush({ size = 1.6, color = 0x4caf3a, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const s = size * (0.45 + r() * 0.35);
    g.add(mesh(new THREE.IcosahedronGeometry(s, 1), M(i % 2 ? color : new THREE.Color(color).offsetHSL(0.02, 0, 0.06).getHex(), 0.85, { flatShading: true }), (r() - 0.5) * size, s * 0.7, (r() - 0.5) * size));
  }
  return shadowed(g);
}

/** Instanced grass field with vertex-shader wind. */
export function grassField({ width = 80, depth = 80, count = 26000, colors = [0x4fae2f, 0x6cc63a, 0x3e8f28, 0x86d64a], height = 1.1, seed = 3, flowers = 500 } = {}) {
  const r = rng(seed), g = new THREE.Group(); g.userData.groundCover = true;
  const blade = new THREE.ConeGeometry(0.09, height, 3, 1, true);
  blade.translate(0, height / 2, 0);
  const mat = windify(new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), 0.12);
  const inst = new THREE.InstancedMesh(blade, mat, count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    e.set((r() - 0.5) * 0.5, r() * Math.PI, (r() - 0.5) * 0.5);
    q.setFromEuler(e);
    const s = 0.6 + r() * 0.8;
    m4.compose(new THREE.Vector3((r() - 0.5) * width, 0, (r() - 0.5) * depth), q, new THREE.Vector3(1, s, 1));
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, col.set(colors[Math.floor(r() * colors.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.08));
  }
  inst.receiveShadow = true;
  g.add(inst);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.6, depth * 1.6), M(0x4b9a2c, 0.95, { surface: 'grass', repeat: 40 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  g.add(ground);
  if (flowers) {
    const fg = new THREE.SphereGeometry(0.16, 6, 5);
    const fm = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    const fi = new THREE.InstancedMesh(fg, fm, flowers);
    const pal = [0xffffff, 0xff8fb8, 0xffd84a, 0xb98aff, 0xff6a6a];
    for (let i = 0; i < flowers; i++) {
      m4.makeTranslation((r() - 0.5) * width, 0.75 + r() * 0.5, (r() - 0.5) * depth);
      fi.setMatrixAt(i, m4); fi.setColorAt(i, col.set(pal[i % pal.length]));
    }
    g.add(fi);
  }
  return g;
}

/**
 * Volumetric-looking cloud: a dense cluster of puffs with a FLAT, shaded base (vertex colours: bright
 * crowns, blue-grey belly) and an inner glow, like the sculpted Eevee clouds of the references.
 * kind 'cumulus' = tall puffy (low/mid layer), 'stratus' = long, thin, very high layer.
 */
export function cloud({ size = 6, seed = 1, color = 0xffffff, kind = 'cumulus' } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, vertexColors: true, emissive: 0xdfe8f5, emissiveIntensity: 0.38 });
  const belly = new THREE.Color(0xb9c8dc), crown = new THREE.Color(0xffffff);
  const flat = kind === 'stratus', n = flat ? 10 + Math.floor(r() * 5) : 14 + Math.floor(r() * 8);
  const puff = (rad, x, y, z, sy = 1) => {
    const geo = new THREE.IcosahedronGeometry(rad, 3), p = geo.attributes.position, col = [];
    for (let k = 0; k < p.count; k++) {
      let py = p.getY(k) * sy; const wy = y + py;
      if (wy < 0) py -= wy * 0.85;                                   // flatten the base at y = 0
      p.setY(k, py);
      const c = belly.clone().lerp(crown, Math.min(1, Math.max(0, (y + py) / (size * (flat ? 0.5 : 1.1)))));
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    g.add(mesh(geo, mat, x, y, z));
  };
  for (let i = 0; i < n; i++) {
    const u = i / n - 0.5, core = 1 - Math.abs(u) * 1.6;
    const rad = size * (flat ? 0.25 + r() * 0.2 : (0.28 + r() * 0.3) * (0.6 + 0.6 * core));
    puff(rad, u * size * (flat ? 4.2 : 2.4) + (r() - 0.5) * size * 0.4, flat ? r() * size * 0.12 : rad * 0.35 + r() * size * 0.35 * core, (r() - 0.5) * size * (flat ? 1.4 : 0.9), flat ? 0.45 : 1);
  }
  g.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.castShadow = false; } });
  return g;
}

/** Distant flock: little V-shaped birds that flap and glide on a slow circle (deterministic tick). */
export function birdFlock({ count = 9, radius = 30, speed = 0.08, seed = 1, color = 0x2b2f3a } = {}) {
  const r = rng(seed), g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: true });
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.9, 0, -0.25, 0, 0, -0.45], 3));
  const birds = [];
  for (let i = 0; i < count; i++) {
    const b = new THREE.Group(), L = new THREE.Mesh(wing, m), Rw = new THREE.Mesh(wing, m); Rw.scale.x = -1; b.add(L, Rw);
    b.userData = { off: new THREE.Vector3((r() - 0.5) * 8, (r() - 0.5) * 3, (r() - 0.5) * 8), ph: r() * 6, L, Rw }; g.add(b); birds.push(b);
  }
  g.userData.tick = (t) => {
    const a = t * speed * Math.PI * 2;
    for (const b of birds) {
      const u = b.userData, k = a + u.off.x * 0.01;
      b.position.set(Math.cos(k) * radius + u.off.x, u.off.y + Math.sin(t * 0.7 + u.ph) * 0.6, Math.sin(k) * radius + u.off.z);
      b.rotation.y = -k; const f = Math.sin(t * 9 + u.ph) * 0.7; u.L.rotation.z = f; u.Rw.rotation.z = -f;
    }
  };
  g.userData.tick(0);
  return g;
}

/** Floating dust / pollen motes in the sunlight: soft round points drifting on a slow C∞ path. */
export function pollen({ count = 1400, size = [60, 22, 110], seed = 1, color = 0xfff4d0 } = {}) {
  const r = rng(seed), base = new Float32Array(count * 3), pos = new Float32Array(count * 3), ph = new Float32Array(count);
  for (let i = 0; i < count; i++) { base[i * 3] = (r() - 0.5) * size[0]; base[i * 3 + 1] = 0.5 + r() * size[1]; base[i * 3 + 2] = (r() - 0.5) * size[2]; ph[i] = r() * 100; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.09, map: tex, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  pts.userData.tick = (t) => {
    for (let i = 0; i < count; i++) { const p = ph[i]; pos[i * 3] = base[i * 3] + Math.sin(t * 0.21 + p) * 1.6 + Math.sin(t * 0.05 + p * 0.3) * 3; pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.33 + p * 1.7) * 0.9; pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.17 + p * 0.6) * 1.6; }
    geo.attributes.position.needsUpdate = true;
  };
  pts.userData.tick(0);
  return pts;
}

/** Soft rolling hill / mountain for the horizon (aerial haze does the rest). */
export function hill({ radius = 60, height = 30, color = 0x6fa860, seed = 1, snow = false } = {}) {
  const r = rng(seed), geo = new THREE.SphereGeometry(radius, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.9 + r() * 0.15; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) * (height / radius)); }
  geo.computeVertexNormals();
  const g = new THREE.Group(); g.add(mesh(geo, M(color, 0.95, { surface: 'grass', repeat: 8 })));
  if (snow) g.add(mesh(new THREE.ConeGeometry(radius * 0.25, height * 0.3, 16), M(0xf4f8ff, 0.8), 0, height * 0.88, 0));
  return g;
}

/** Glass skyscraper for the far horizon: mirror curtain wall (sky reflections) + crown. */
export function skyscraper({ w = 20, h = 120, d = 20, color = 0xbfe0ff, seed = 1 } = {}) {
  const g = new THREE.Group(), r = rng(seed);
  const tex = windowTexture('#bfe0ff', '#' + new THREE.Color(color).getHexString(), 6, 12); tex.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(h / 16)));
  const pbr = tex.userData.pbr; pbr.repeat.copy(tex.repeat);
  const body = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 1, roughnessMap: pbr, metalnessMap: pbr });
  g.add(mesh(new THREE.BoxGeometry(w, h, d), body, 0, h / 2, 0));
  const step = 0.55 + r() * 0.2; g.add(mesh(new THREE.BoxGeometry(w * step, h * 0.12, d * step), body, 0, h * 1.06, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.6, h * 0.12, 8), METAL(0xd8dce4, 0.3), 0, h * 1.18, 0));
  return g;
}

/** Park bench: wooden slats on cast-iron legs (rests on y = 0). */
export function bench({ w = 5 } = {}) {
  const g = new THREE.Group(), wood = M(0xb07a46, 0.6, { surface: 'wood' }), iron = METAL(0x34384a, 0.4);
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(w, 0.16, 0.36, 0.05), wood, 0, 1.0, -0.4 + i * 0.4));
  for (let i = 0; i < 2; i++) g.add(mesh(rbox(w, 0.3, 0.12, 0.05), wood, 0, 1.45 + i * 0.4, -0.62));
  for (const sx of [-1, 1]) { g.add(mesh(rbox(0.16, 0.92, 1.0, 0.04), iron, sx * (w / 2 - 0.35), 0.46, 0)); g.add(mesh(rbox(0.16, 1.0, 0.14, 0.04), iron, sx * (w / 2 - 0.35), 1.5, -0.62)); }
  return shadowed(g);
}

/** Raised granite kerb along a sidewalk edge (the step between road and pavement). */
export function curb({ length = 100, height = 0.45 } = {}) {
  const g = new THREE.Group(); g.add(mesh(rbox(0.5, height, length, 0.08), M(0xb9bec6, 0.85, { surface: 'concrete', repeat: 1 }), 0, height / 2, 0)); // group: place() keeps the base on y = 0
  return shadowed(g);
}

export function rock({ size = 2, color = 0xa89070, seed = 1 } = {}) {
  const geo = new THREE.DodecahedronGeometry(size, 1);
  const r = rng(seed), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.85 + r() * 0.3), p.getY(i) * (0.7 + r() * 0.3), p.getZ(i) * (0.85 + r() * 0.3));
  geo.computeVertexNormals();
  return shadowed(mesh(geo, M(color, 0.95, { flatShading: true, surface: 'stone' })));
}

/** Little bicycle (faces +Z, 3.4 long, 2.3 tall). */
export function bicycle({ color = 0xe94b3c } = {}) {
  const g = new THREE.Group(), F = METAL(color, 0.35), T = M(0x22252c, 0.7);
  for (const z of [-1.3, 1.3]) { const w = mesh(new THREE.TorusGeometry(0.72, 0.09, 8, 28), T, 0, 0.82, z); w.rotation.y = Math.PI / 2; g.add(w); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 10).rotateZ(Math.PI / 2), F, 0, 0.82, z)); }
  const tube = (a, b, r = 0.07) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), F); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(m); };
  tube([0, 0.82, -1.3], [0, 1.55, -0.45]); tube([0, 1.55, -0.45], [0, 1.6, 0.7]); tube([0, 0.82, -1.3], [0, 0.95, 0.05]); tube([0, 0.95, 0.05], [0, 1.55, -0.45]);
  tube([0, 0.95, 0.05], [0, 0.82, 1.3]); tube([0, 1.6, 0.7], [0, 0.82, 1.3]); tube([0, 1.6, 0.7], [0, 2.05, 0.75]);
  g.add(mesh(rbox(0.9, 0.08, 0.1, 0.03), F, 0, 2.08, 0.75));      // handlebar
  g.add(mesh(rbox(0.34, 0.12, 0.7, 0.05), T, 0, 1.72, -0.55));    // saddle
  return shadowed(g);
}

/** Wooden crate with steel corners (1.8 cube). */
export function crate({ size = 1.8, color = 0xc4975a } = {}) {
  const g = new THREE.Group(), W = M(color, 0.8, { surface: 'wood' }), S = METAL(0x4a5160, 0.45);
  g.add(mesh(rbox(size, size, size, 0.06), W, 0, size / 2, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.14, size * 1.02, 0.14, 0.03), S, sx * size * 0.47, size / 2, sz * size * 0.47));
  for (const y of [0.1, size - 0.1]) g.add(mesh(rbox(size * 1.02, 0.12, size * 1.02, 0.03), S, 0, y, 0));
  return shadowed(g);
}

/** A boulder with a grass cap, a few tufts and dangling roots: a piece of the ground that left. */
export function grassRock({ size = 2.4, seed = 1 } = {}) {
  const g = new THREE.Group(), r = rng(seed), rk = rock({ size, seed: seed + 5 }); rk.position.y = size * 0.78; g.add(rk);
  const cap = mesh(new THREE.CylinderGeometry(size * 0.92, size * 0.78, size * 0.3, 14), M(0x5cbf3a, 0.85, { surface: 'grass' }), 0, size * 1.38, 0); cap.scale.set(1, 1, 0.9); g.add(cap);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * size * 0.7, t = mesh(new THREE.ConeGeometry(0.1, 0.5 + r() * 0.4, 5), M([0x3e8f28, 0x6cc63a, 0x86d64a][i % 3], 0.9), Math.cos(a) * d, size * 1.55 + 0.1, Math.sin(a) * d * 0.9); g.add(t); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + r(), l = size * (0.5 + r() * 0.5), t = mesh(new THREE.CylinderGeometry(0.03, 0.09, l, 6), M(0x5a3a22, 0.9), Math.cos(a) * size * 0.45, size * 0.2 - l / 2, Math.sin(a) * size * 0.4); g.add(t); }
  return shadowed(g);
}

/** Floating island: grassy top, layered rock underside (v1 sky world). */
export function floatingIsland({ radius = 10, depth = 12, seed = 2, trees = 3 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(radius, radius * 0.92, 1.2, 18), M(0x5cb83a, 0.9, { flatShading: true, surface: 'grass', repeat: 6 }), 0, 0, 0);
  g.add(top);
  const under = new THREE.ConeGeometry(radius * 0.95, depth, 14, 4);
  const p = under.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.85 + r() * 0.3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  under.computeVertexNormals();
  const u = mesh(under, M(0xb49a74, 0.95, { flatShading: true, surface: 'stone', repeat: 3 }), 0, -depth / 2 - 0.5, 0);
  u.rotation.x = Math.PI;
  g.add(u);
  for (let i = 0; i < trees; i++) {
    const a = r() * Math.PI * 2, d = r() * radius * 0.6;
    const t = tree({ height: 5 + r() * 4, crown: 2.2 + r(), seed: seed * 10 + i });
    t.position.set(Math.cos(a) * d, 0.5, Math.sin(a) * d);
    g.add(t);
  }
  return shadowed(g);
}

export function mushroom({ height = 3, capColor = 0xe0352f, spots = true, glow = false, seed = 1 } = {}) {
  const g = new THREE.Group();
  const stemMat = M(0xf4ead2, 0.7, glow ? { emissive: 0xf4ead2, emissiveIntensity: 0.15 } : {});
  g.add(mesh(new THREE.CylinderGeometry(height * 0.12, height * 0.16, height, 14), stemMat, 0, height / 2, 0));
  const capMat = M(capColor, 0.5, glow ? { emissive: capColor, emissiveIntensity: 0.9 } : {});
  const cap = mesh(new THREE.SphereGeometry(height * 0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMat, 0, height * 0.95, 0);
  cap.scale.y = 0.65; g.add(cap);
  g.add(mesh(new THREE.CircleGeometry(height * 0.55, 24), M(0xf1e2c4), 0, height * 0.95, 0).rotateX(Math.PI / 2));
  if (spots) {
    const r = rng(seed);
    for (let i = 0; i < 7; i++) {
      const th = r() * Math.PI * 2, ph = 0.3 + r() * 0.9;
      const R = height * 0.55;
      const s = mesh(new THREE.SphereGeometry(height * 0.06, 8, 6), M(0xffffff, 0.5), Math.cos(th) * Math.sin(ph) * R, height * 0.95 + Math.cos(ph) * R * 0.65, Math.sin(th) * Math.sin(ph) * R);
      s.scale.y = 0.4; s.lookAt(0, height * 0.95, 0); g.add(s);
    }
  }
  if (glow) { const l = new THREE.PointLight(capColor, 6, height * 6, 2); l.position.y = height; g.add(l); }
  return shadowed(g);
}

/** Mushroom house (v2 village). */
export function mushroomHouse({ size = 4, capColor = 0xd94a8c, wallColor = 0xf6ecd6, seed = 1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(size * 0.45, size * 0.5, size * 0.8, 18), M(wallColor), 0, size * 0.4, 0));
  const cap = mesh(new THREE.SphereGeometry(size * 0.75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(capColor, 0.55), 0, size * 0.75, 0);
  cap.scale.y = 0.85; g.add(cap);
  g.add(mesh(rbox(size * 0.28, size * 0.42, 0.15, 0.06), M(0x8a5a32, 0.75, { surface: 'wood' }), 0, size * 0.21, size * 0.47));
  const win = mesh(new THREE.CircleGeometry(size * 0.1, 16), M(0xffe9a0, 0.4, { emissive: 0xffc860, emissiveIntensity: 0.6 }), size * 0.25, size * 0.5, size * 0.42);
  win.rotation.y = 0.5; g.add(win);
  return shadowed(g);
}

// ─────────────────────────────── URBAN ───────────────────────────────
function windowTexture(base = '#9fc4f2', frame = '#ffffff', cols = 3, rows = 4, lit = 0) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = frame; x.fillRect(0, 0, 128, 256);
  const w = 128 / cols, h = 256 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const gr = x.createLinearGradient(0, j * h, 0, (j + 1) * h);
    gr.addColorStop(0, base); gr.addColorStop(1, '#5f8fd0');
    x.fillStyle = gr; x.fillRect(i * w + w * 0.15, j * h + h * 0.15, w * 0.7, h * 0.68);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(i * w + w * 0.18, j * h + h * 0.18, w * 0.15, h * 0.6);
  }
  // PBR mask (G = roughness, B = metalness): facade matte, glass panes mirror-like (rough 0.1, metal 0.8)
  const mc = document.createElement('canvas'); mc.width = 128; mc.height = 256;
  const y = mc.getContext('2d'); y.fillStyle = 'rgb(0,190,0)'; y.fillRect(0, 0, 128, 256);
  y.fillStyle = 'rgb(0,26,204)';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) y.fillRect(i * w + w * 0.15, j * h + h * 0.15, w * 0.7, h * 0.68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.CanvasTexture(mc); m.colorSpace = THREE.NoColorSpace; m.wrapS = m.wrapT = THREE.RepeatWrapping;
  t.userData.pbr = m;
  return t;
}
/** Window glass: reflects the sky (needs the stage's environment map), slight inner glow so it never goes black. */
export const GLASS = () => M(0xa9d8ff, 0.1, { metalness: 0.8, surface: 'none', emissive: 0x1d3550, emissiveIntensity: 0.35 });
/** Painted / bare metal for lamps, anvils, buckles. */
export const METAL = (c = 0x2c3240, r = 0.35) => M(c, r, { metalness: 0.85, surface: 'metal' });
export function building({ w = 10, h = 22, d = 10, color = 0xf2d9b0, trim = 0xffffff, seed = 1 } = {}) {
  const g = new THREE.Group();
  const tex = windowTexture('#a9d2ff', '#' + new THREE.Color(color).getHexString(), 3, 4);
  tex.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 8)));
  const pbr = tex.userData.pbr; pbr.repeat.copy(tex.repeat);
  const body = mesh(rbox(w, h, d, 0.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 1, roughnessMap: pbr, metalnessMap: pbr }), 0, h / 2, 0);
  g.add(body);
  g.add(mesh(rbox(w + 0.6, 0.8, d + 0.6, 0.2), M(trim), 0, h, 0));
  g.add(mesh(rbox(w + 0.3, 2.4, d + 0.3, 0.15), M(new THREE.Color(color).offsetHSL(0, 0, -0.12).getHex()), 0, 1.2, 0));
  return shadowed(g);
}

export function road({ length = 200, width = 14 } = {}) {
  const g = new THREE.Group();
  const r = mesh(new THREE.PlaneGeometry(width, length), M(0x4a4e5a, 0.85, { surface: 'asphalt', repeat: 30 })); r.rotation.x = -Math.PI / 2; r.receiveShadow = true; g.add(r);
  const dash = new THREE.PlaneGeometry(0.35, 3);
  // markings: worn paint (the asphalt shows through), 0.02 above the road (no z-fighting)
  for (let z = -length / 2; z < length / 2; z += 7) { const d = mesh(dash, M(0xf6d64a, 0.6, { surface: 'paint' }), 0, 0.02, z); d.rotation.x = -Math.PI / 2; g.add(d); }
  for (const s of [-1, 1]) { const l = mesh(new THREE.PlaneGeometry(0.3, length), M(0xffffff, 0.6, { surface: 'paint', repeat: 1 }), s * (width / 2 - 0.6), 0.02, 0); l.rotation.x = -Math.PI / 2; l.material = l.material.clone(); l.material.map = l.material.map?.clone(); if (l.material.map) { l.material.map.repeat.set(1, length / 6); l.material.map.needsUpdate = true; } g.add(l); }
  return g;
}

export function sidewalk({ length = 200, width = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = '#e6ebf2'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#c9d0dc'; x.lineWidth = 2; x.strokeRect(1, 1, 62, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(width / 3, length / 3);
  const s = mesh(rbox(width, 0.4, length, 0.1), applySurface(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 'concrete', 2), 0, 0.2, 0);
  for (const k of ['normalMap', 'roughnessMap']) if (s.material[k]) { s.material[k].repeat.copy(t.repeat); s.material[k].needsUpdate = true; } // one slab per tile
  s.receiveShadow = true; const g = new THREE.Group(); g.add(s); return g; // group: the slab top stays at 0.4 wherever it is placed
}

export function lampPost({ height = 9 } = {}) {
  const g = new THREE.Group(); g.userData.occluder = true;
  const m = METAL(0x2c3240, 0.35);
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.22, height, 10), m, 0, height / 2, 0));
  g.add(mesh(rbox(0.3, 0.3, 2, 0.08), m, 0, height, 0.9));
  g.add(mesh(rbox(0.6, 0.3, 0.9, 0.08), M(0xfff3c0, 0.4, { emissive: 0xfff0b0, emissiveIntensity: 0.4 }), 0, height - 0.2, 1.7));
  return shadowed(g);
}

export function fountain({ radius = 5 } = {}) {
  const g = new THREE.Group(), stone = M(0xf2f4f8, 0.6);
  g.add(mesh(new THREE.CylinderGeometry(radius, radius * 1.05, 1.2, 32), stone, 0, 0.6, 0));
  g.add(mesh(new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, 0.2, 32), M(0x7fd3ff, 0.1, { emissive: 0x2a8ac0, emissiveIntensity: 0.25 }), 0, 1.05, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.6, 0.9, 3, 16), stone, 0, 2.2, 0));
  g.add(mesh(new THREE.CylinderGeometry(radius * 0.45, radius * 0.3, 0.6, 24), stone, 0, 3.6, 0));
  return shadowed(g);
}

export function hydrant() {
  const g = new THREE.Group(), m = M(0xe0303a, 0.45);
  g.add(mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.6, 16), m, 0, 0.8, 0));
  g.add(mesh(new THREE.SphereGeometry(0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 1.6, 0));
  for (const s of [-1, 1]) { const n = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 10), m, s * 0.55, 1.1, 0); n.rotation.z = Math.PI / 2; g.add(n); }
  return shadowed(g);
}

export function car({ color = 0xf2c230, seed = 1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(4, 1.4, 8, 0.5), M(color, 0.35), 0, 1.3, 0));
  g.add(mesh(rbox(3.4, 1.3, 4.2, 0.45), M(0x9fd0ff, 0.15), 0, 2.5, -0.4));
  for (const x of [-1.8, 1.8]) for (const z of [-2.6, 2.6]) { const w = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 18), M(0x22252c, 0.6), x, 0.75, z); w.rotation.z = Math.PI / 2; g.add(w); }
  return shadowed(g);
}

export function billboard({ w = 6, h = 9, color = '#ff5fb0', text = '$' } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, color); gr.addColorStop(1, '#ffb347');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 384);
  x.fillStyle = '#ffe14a'; x.strokeStyle = '#a77b00'; x.lineWidth = 10; x.font = 'bold 220px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.strokeText(text, 128, 200); x.fillText(text, 128, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(mesh(rbox(w + 0.6, h + 0.6, 0.6, 0.15), M(0x2c3240, 0.5), 0, 0, 0));
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0, 0.31));
  return g;
}

// ─────────────────────────────── INTERIOR ───────────────────────────────
export function desk({ color = 0xf3d9a6, legColor = 0x3a3f4a } = {}) {
  const g = new THREE.Group();
  // desk top at 2.1 studs: matches seated R6 proportions (seat 1.05, elbows ≈ 2.2)
  g.add(mesh(rbox(4.4, 0.3, 2.8, 0.08), M(color, 0.6, { surface: 'wood' }), 0, 2.1, 0));
  for (const x of [-1.9, 1.9]) for (const z of [-1.1, 1.1]) g.add(mesh(rbox(0.18, 2.0, 0.18, 0.05), M(legColor, 0.5, { surface: 'metal' }), x, 1.0, z));
  return shadowed(g);
}

export function chair({ color = 0x8a5adf } = {}) {
  const g = new THREE.Group(), m = M(color, 0.55);
  // seat top at 1.05 studs = hip height of the 'sit' clip (legs 2×1 stud segments)
  g.add(mesh(rbox(2.2, 0.25, 2.2, 0.1), m, 0, 0.92, 0));
  g.add(mesh(rbox(2.2, 2.2, 0.3, 0.1), m, 0, 2.1, -1.0));
  for (const x of [-0.9, 0.9]) for (const z of [-0.9, 0.9]) g.add(mesh(rbox(0.16, 0.85, 0.16, 0.05), M(0x3a3f4a), x, 0.42, z));
  return shadowed(g);
}

export function chalkboard({ w = 16, h = 6, lines = ['2 + 2 = ?', 'PAGE 12'] } = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384;
  const x = c.getContext('2d');
  x.fillStyle = '#2f7a55'; x.fillRect(0, 0, 1024, 384);
  x.fillStyle = 'rgba(255,255,255,0.05)'; const rc = rng(5); for (let i = 0; i < 40; i++) x.fillRect(rc() * 1024, rc() * 384, 120, 6);
  x.fillStyle = '#f4f8f0'; x.font = 'bold 56px sans-serif'; x.textAlign = 'right';
  lines.forEach((l, i) => x.fillText(l, 980, 90 + i * 70));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(mesh(rbox(w + 0.8, h + 0.8, 0.3, 0.1), M(0x8a5a32, 0.6, { surface: 'wood' }), 0, 0, 0));
  const board = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, 0, 0.16);
  g.add(board);
  g.userData.canvas = c; g.userData.texture = t;
  return shadowed(g, false, true);
}

export function wallClock({ r = 1.1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, 0.25, 32).rotateX(Math.PI / 2), M(0x2c3240, 0.5)));
  g.add(mesh(new THREE.CircleGeometry(r * 0.88, 32), M(0xffffff, 0.4), 0, 0, 0.13));
  const hand = (len, a) => { const h = mesh(new THREE.BoxGeometry(0.08, len, 0.02), M(0x111111), 0, 0, 0.15); h.geometry.translate(0, len / 2, 0); h.rotation.z = a; g.add(h); return h; };
  g.userData.hour = hand(r * 0.5, -1); g.userData.min = hand(r * 0.75, 0.4);
  return g;
}

export function sofa({ color = 0x3fd1b3, cushion = 0xd65ab0 } = {}) {
  const g = new THREE.Group(), m = M(color, 0.7, { surface: 'fabric', repeat: 3 });
  // seat top at 1.05 studs (see chair)
  g.add(mesh(rbox(8, 1.0, 3.2, 0.3), m, 0, 0.5, 0)); // rests on y = 0
  g.add(mesh(rbox(8, 3.2, 0.9, 0.3), m, 0, 2.0, -1.3));
  for (const s of [-1, 1]) g.add(mesh(rbox(0.9, 2.0, 3.2, 0.3), m, s * 4, 1.0, 0));
  g.add(mesh(rbox(2, 1.8, 0.5, 0.4), M(cushion, 0.6, { surface: 'knit', repeat: 2 }), -2.6, 2.0, -0.7).rotateZ(0.15));
  return shadowed(g);
}

export function stripedRug({ w = 14, d = 10, a = '#ffffff', b = '#e0507a' } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 32, 0, 32, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const r = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), 0, 0.03, 0);
  r.rotation.x = -Math.PI / 2; r.receiveShadow = true; const g = new THREE.Group(); g.add(r); return g; // 0.03 above the floor (no z-fighting)
}

export function pictureFrame({ w = 3, h = 2.2, color = 0xe0b04a, art = ['#ffd84a', '#5fbfff'] } = {}) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96;
  const x = c.getContext('2d'); x.fillStyle = art[0]; x.fillRect(0, 0, 128, 48); x.fillStyle = art[1]; x.fillRect(0, 48, 128, 48);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(mesh(rbox(w + 0.4, h + 0.4, 0.2, 0.05), M(color, 0.4, { metalness: 0.3 })));
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 0, 0, 0.11));
  return g;
}

export function table({ color = 0x9a6a3a, r = 2.4, h = 2.4 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, 0.25, 32), M(color, 0.5, { surface: 'wood' }), 0, h, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.5, h, 12), M(color, 0.5, { surface: 'wood' }), 0, h / 2, 0));
  return shadowed(g);
}

export function lantern({ size = 3, color = 0xffb84a } = {}) {
  const g = new THREE.Group();
  const cage = mesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a5a2a, wireframe: true }));
  cage.scale.y = 1.4; g.add(cage);
  const core = mesh(new THREE.SphereGeometry(size * 0.85, 16, 12), M(color, 0.3, { emissive: color, emissiveIntensity: 1.2 }));
  core.scale.y = 1.4; g.add(core);
  const l = new THREE.PointLight(color, 40, size * 12, 2); g.add(l);
  return g;
}

// ─────────────────────────────── FANTASY / STRUCTURE ───────────────────────────────
export function woodPlatform({ radius = 10, height = 0.6, railing = true, color = 0xd99a4e } = {}) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#d99a4e'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#c9893f' : '#e0a75a'; x.fillRect(0, i * 16, 256, 15); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(radius / 4, radius / 4);
  g.add(mesh(new THREE.CylinderGeometry(radius, radius, height, 40), applySurface(new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, color }), 'wood', radius / 4), 0, -height / 2, 0));
  if (railing) {
    const n = Math.round(radius * 2.2), m = M(0xb87a3a, 0.7, { surface: 'wood' });
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.add(mesh(rbox(0.25, 2.2, 0.25, 0.05), m, Math.cos(a) * (radius - 0.3), 1.1, Math.sin(a) * (radius - 0.3))); }
    const rail = mesh(new THREE.TorusGeometry(radius - 0.3, 0.15, 6, 64), m, 0, 2.2, 0); rail.rotation.x = Math.PI / 2; g.add(rail);
  }
  return shadowed(g);
}

export function ropeBridge({ length = 20, width = 3 } = {}) {
  const g = new THREE.Group(), plank = M(0xc98c46, 0.75, { surface: 'wood' }), rope = M(0xe6d3a0, 0.9, { surface: 'knit', repeat: 4 });
  const n = Math.round(length / 0.9);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), sag = Math.sin(u * Math.PI) * length * 0.04;
    g.add(mesh(rbox(width, 0.15, 0.7, 0.04), plank, 0, -sag, -length / 2 + u * length));
  }
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector3(s * width / 2, 1.8 - Math.sin(u * Math.PI) * length * 0.04, -length / 2 + u * length)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.08, 6), rope));
  }
  return shadowed(g);
}

// ─────────────────────────────── SPORT (football) ───────────────────────────────
/** Classic ball: icosphere whose faces nearest the 12 icosahedron vertices are black → pentagons. radius ≈ 0.55 studs (toy scale: ~¼ of a head height × 2). */
export function soccerBall({ r = 0.55 } = {}) {
  const geo = new THREE.IcosahedronGeometry(r, 3).toNonIndexed();
  const ico = new THREE.IcosahedronGeometry(1, 0); const ip = ico.attributes.position; const dirs = [];
  for (let i = 0; i < ip.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(ip, i).normalize(); if (!dirs.some((d) => d.distanceTo(v) < 1e-3)) dirs.push(v); }
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Vector3();
  for (let f = 0; f < p.count; f += 3) {
    c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(p, f + k)); c.normalize();
    const black = dirs.some((d) => d.dot(c) > 0.93);
    for (let k = 0; k < 3; k++) col.set(black ? [0.06, 0.06, 0.07] : [0.97, 0.97, 0.95], (f + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ball = mesh(geo, toonMat(0xffffff, 0.45, { vertexColors: true, flatShading: false }));
  const g = new THREE.Group(); ball.position.y = r; g.add(ball); g.userData.spin = ball; g.userData.radius = r;
  return shadowed(g);
}

/** Goal with posts, crossbar and a see-through net (alpha-tested grid texture). Opening faces +X; place with rotation.y. */
export function soccerGoal({ w = 14, h = 5, d = 3.5 } = {}) {
  const g = new THREE.Group(), post = M(0xffffff, 0.35, { surface: 'metal' });
  for (const z of [-w / 2, w / 2]) g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, h, 12), post, 0, h / 2, z));
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, w + 0.44, 12).rotateX(Math.PI / 2), post, 0, h, 0));
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.strokeRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const netMat = (rx, ry) => { const tt = t.clone(); tt.repeat.set(rx, ry); tt.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: tt, alphaMap: tt, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9, color: 0xf4f4f4 }); };
  const back = mesh(new THREE.PlaneGeometry(w, h), netMat(w * 1.5, h * 1.5), -d, h / 2, 0); back.rotation.y = Math.PI / 2; g.add(back);
  const top = mesh(new THREE.PlaneGeometry(d, w), netMat(d * 1.5, w * 1.5), -d / 2, h, 0); top.rotation.x = -Math.PI / 2; g.add(top);
  for (const z of [-w / 2, w / 2]) g.add(mesh(new THREE.PlaneGeometry(d, h), netMat(d * 1.5, h * 1.5), -d / 2, h / 2, z));
  return shadowed(g, true, false);
}

/** Stadium stand: stepped tiers + an instanced crowd of saturated block-people (toy palette). */
export function stands({ length = 70, rows = 6, colors = [0xe94b3c, 0x2d63c8, 0xf3c623, 0xffffff, 0x3fae5a, 0xd457b8, 0xf27b3d], seed = 3 } = {}) {
  const g = new THREE.Group(), r = rng(seed), step = M(0xbfc6d4, 0.8, { surface: 'stone', repeat: 4 });
  for (let i = 0; i < rows; i++) g.add(mesh(rbox(length, 1.2 + i * 1.2, 2.2, 0.08), step, 0, (1.2 + i * 1.2) / 2, -i * 2.2));
  const n = Math.floor(length / 1.6) * rows;
  const body = new THREE.InstancedMesh(rbox(1.0, 1.4, 0.7, 0.15), toonMat(0xffffff, 0.7, { surface: 'fabric' }), n);
  const head = new THREE.InstancedMesh(rbox(0.75, 0.7, 0.7, 0.15), toonMat(0xf2c59b, 0.6), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  let k = 0;
  for (let i = 0; i < rows; i++) for (let x = -length / 2 + 1; x < length / 2 - 1 && k < n; x += 1.6) {
    const y = 1.2 + i * 1.2, z = -i * 2.2, jx = (r() - 0.5) * 0.4, hop = r() * 0.25;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r() - 0.5) * 0.5);
    m4.compose(new THREE.Vector3(x + jx, y + 0.7 + hop, z), q, new THREE.Vector3(1, 1, 1)); body.setMatrixAt(k, m4);
    body.setColorAt(k, col.setHex(colors[Math.floor(r() * colors.length)]));
    m4.compose(new THREE.Vector3(x + jx, y + 1.8 + hop, z), q, new THREE.Vector3(1, 1, 1)); head.setMatrixAt(k, m4);
    head.setColorAt(k, col.setHex([0xf2c59b, 0xe0a878, 0xb07a4a, 0x8a5a36][Math.floor(r() * 4)]));
    k++;
  }
  body.count = head.count = k; g.add(body, head);
  return shadowed(g, false, true);
}

export function floodlight({ height = 22 } = {}) {
  const g = new THREE.Group(), m = M(0x9aa3b2, 0.4, { surface: 'metal' });
  g.add(mesh(new THREE.CylinderGeometry(0.35, 0.55, height, 10), m, 0, height / 2, 0));
  g.add(mesh(rbox(5, 3, 0.6, 0.1), m, 0, height + 1, 0));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(mesh(new THREE.CircleGeometry(0.55, 16), M(0xffffff, 0.2, { emissive: 0xfff6d8, emissiveIntensity: 1.2, surface: 'none' }), -1.6 + i * 1.6, height + 0.4 + j * 1.2, 0.31));
  return shadowed(g, true, false);
}

// ─────────────────────────────── FARM (agriculture) ───────────────────────────────
/** Red barn: walls, white X-braced doors and trim, gabled roof (extruded triangle). Front faces +Z. */
export function barn({ w = 14, h = 9, d = 12, color = 0xc8392f, roof = 0x5a5f6e } = {}) {
  const g = new THREE.Group(), wall = M(color, 0.8, { surface: 'wood', repeat: 2 }), trim = M(0xf7f3ea, 0.6, { surface: 'wood' });
  g.add(mesh(rbox(w, h, d, 0.15), wall, 0, h / 2, 0));
  const tri = new THREE.Shape(); tri.moveTo(-w / 2 - 0.6, 0); tri.lineTo(0, h * 0.55); tri.lineTo(w / 2 + 0.6, 0); tri.lineTo(-w / 2 - 0.6, 0);
  const gable = new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }); gable.translate(0, 0, -d / 2);
  g.add(mesh(gable, wall, 0, h, 0));
  const slope = Math.atan2(h * 0.55, w / 2 + 0.6), len = Math.hypot(w / 2 + 0.6, h * 0.55) + 0.4;
  for (const s of [-1, 1]) { const rf = mesh(rbox(len, 0.35, d + 1.2, 0.08), M(roof, 0.55, { surface: 'metal', repeat: 3 }), s * (w / 4 + 0.15), h + h * 0.275 + 0.2, 0); rf.rotation.z = -s * slope; g.add(rf); }
  const dw = w * 0.42, dh = h * 0.7;
  g.add(mesh(rbox(dw + 0.5, dh + 0.5, 0.2, 0.05), trim, 0, dh / 2, d / 2 + 0.05));
  g.add(mesh(rbox(dw, dh, 0.22, 0.05), M(0xa82f27, 0.8, { surface: 'wood' }), 0, dh / 2, d / 2 + 0.1));
  for (const s of [-1, 1]) { const b = mesh(rbox(Math.hypot(dw / 2, dh) * 0.98, 0.3, 0.1, 0.03), trim, s * dw / 4, dh / 2, d / 2 + 0.22); b.rotation.z = s * Math.atan2(dh, dw / 2); g.add(b); }
  g.add(mesh(rbox(0.3, dh, 0.12, 0.03), trim, 0, dh / 2, d / 2 + 0.22));
  g.add(mesh(rbox(2.4, 2.4, 0.2, 0.05), trim, 0, h + h * 0.22, d / 2 + 0.1));
  g.add(mesh(rbox(2.0, 2.0, 0.22, 0.05), M(0x3a2618, 0.7), 0, h + h * 0.22, d / 2 + 0.12));
  return shadowed(g);
}

export function fence({ length = 20, height = 1.6, color = 0xe9dcc0 } = {}) {
  const g = new THREE.Group(), m = M(color, 0.8, { surface: 'wood' });
  const n = Math.max(2, Math.round(length / 3));
  for (let i = 0; i <= n; i++) g.add(mesh(rbox(0.3, height + 0.3, 0.3, 0.05), m, -length / 2 + (i / n) * length, (height + 0.3) / 2, 0));
  for (const y of [height * 0.45, height * 0.9]) g.add(mesh(rbox(length, 0.22, 0.12, 0.04), m, 0, y, 0.12));
  return shadowed(g);
}

export function hayBale({ r = 1.2, len = 1.8, color = 0xe6c05a } = {}) {
  const g = new THREE.Group();
  const b = mesh(new THREE.CylinderGeometry(r, r, len, 24), M(color, 0.95, { surface: 'fabric', repeat: 3 }), 0, r, 0); b.rotation.z = Math.PI / 2; g.add(b);
  for (const s of [-1, 1]) { const band = mesh(new THREE.TorusGeometry(r + 0.01, 0.04, 6, 32), M(0xb8862e, 0.8), s * len * 0.25, r, 0); band.rotation.y = Math.PI / 2; g.add(band); }
  return shadowed(g);
}

/** Crop field: soil ridges with instanced plants. kind: 'corn' | 'cabbage' | 'sprout'. */
export function crops({ rows = 6, length = 20, spacing = 2.4, kind = 'cabbage', seed = 4 } = {}) {
  const g = new THREE.Group(), r = rng(seed), soil = M(0x7a5232, 0.95, { surface: 'soil', repeat: 4 });
  for (let i = 0; i < rows; i++) g.add(mesh(rbox(length, 0.45, 1.3, 0.2), soil, 0, 0.2, (i - (rows - 1) / 2) * spacing));
  const per = Math.floor(length / 1.4), n = rows * per;
  const geo = kind === 'corn' ? new THREE.ConeGeometry(0.35, 3.2, 6) : kind === 'sprout' ? new THREE.ConeGeometry(0.25, 0.7, 5) : new THREE.IcosahedronGeometry(0.6, 1);
  const plant = new THREE.InstancedMesh(geo, windify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, flatShading: true }), kind === 'corn' ? 0.012 : 0.02), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const greens = kind === 'corn' ? [0x5fae2f, 0x7cc23a, 0x4e9a2a] : [0x6cc63a, 0x8fd65a, 0x57b232];
  let k = 0;
  for (let i = 0; i < rows; i++) for (let j = 0; j < per; j++) {
    const s = 0.8 + r() * 0.4, y = kind === 'corn' ? 1.9 : kind === 'sprout' ? 0.75 : 0.85;
    q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.2, r() * 6, (r() - 0.5) * 0.2));
    m4.compose(new THREE.Vector3(-length / 2 + 0.7 + j * 1.4 + (r() - 0.5) * 0.3, y * s, (i - (rows - 1) / 2) * spacing), q, new THREE.Vector3(s, s * (kind === 'cabbage' ? 0.75 : 1), s));
    plant.setMatrixAt(k, m4); plant.setColorAt(k++, col.setHex(greens[Math.floor(r() * greens.length)]));
  }
  g.add(plant);
  if (kind === 'corn') { const cob = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.16, 0.5, 4, 8), M(0xf3c623, 0.6), n); for (let i = 0; i < n; i++) { plant.getMatrixAt(i, m4); const p = new THREE.Vector3().setFromMatrixPosition(m4); m4.makeRotationZ(0.4); m4.setPosition(p.x + 0.25, p.y + 0.1, p.z); cob.setMatrixAt(i, m4); } g.add(cob); }
  return shadowed(g);
}

export function tractor({ color = 0x2fa05a, seed = 1 } = {}) {
  const g = new THREE.Group(), body = M(color, 0.4), dark = M(0x23262e, 0.7);
  g.add(mesh(rbox(3.0, 1.6, 5.4, 0.3), body, 0, 2.2, 0.6));
  g.add(mesh(rbox(2.6, 1.3, 2.6, 0.25), body, 0, 2.2, 2.6));
  g.add(mesh(rbox(2.8, 2.6, 2.4, 0.2), M(0x9fd0ff, 0.15), 0, 4.2, -0.6));
  g.add(mesh(rbox(3.2, 0.25, 2.8, 0.08), body, 0, 5.6, -0.6));
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.8, 8), dark, 0.9, 3.8, 2.8));
  for (const s of [-1, 1]) {
    const big = mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.2, 24).rotateZ(Math.PI / 2), dark, s * 2.1, 1.9, -1.2); g.add(big);
    g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.25, 20).rotateZ(Math.PI / 2), M(0xf3c623, 0.5), s * 2.12, 1.9, -1.2));
    g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.9, 20).rotateZ(Math.PI / 2), dark, s * 1.75, 1.0, 2.9));
  }
  return shadowed(g);
}

// ─────────────────────────────── REFERENCE ───────────────────────────────
/** Material sample (visual atlas / look-dev): a rounded slab + sphere carrying one surface kind. */
export function swatch({ surface = 'plastic', color = 0xd8d2c8, size = 2, repeat = 1 } = {}) {
  const g = new THREE.Group();
  const m = M(color, 0.7, { surface, repeat });
  g.add(mesh(rbox(size * 1.6, size * 0.5, size * 1.6, 0.18, 3), m, 0, size * 0.25, 0));
  g.add(mesh(new THREE.SphereGeometry(size * 0.45, 48, 32), m, 0, size * 0.5 + size * 0.45, 0));
  return shadowed(g);
}

// ─────────────────────────────── GRAVITY-OPTIONAL TOWN ("In this town") ───────────────────────────────
const bob = (o, amp = 0.25, freq = 0.35, phase = 0, spin = 0) => {
  const y0 = () => o.userData.y0 ?? (o.userData.y0 = o.position.y);
  o.userData.tick = (t) => { o.position.y = y0() + Math.sin(t * freq * 2 * Math.PI + phase) * amp; if (spin) o.rotation.y = (o.userData.ry0 ??= o.rotation.y) + t * spin; };
  return o;
};

/** Toy house: 2 floors, pitched roof, door + windows. Faces +Z. opts.float = studs above ground (bobs). */
/**
 * House. float > 0 lifts it (bobbing) above its lot; foundation ('earth' | 'slab' | null) is what hangs
 * under a house that is not on the ground: a thick concrete slab on steel beams with four anchor rings
 * (where the ropes are tied: g.userData.anchors, Object3D markers that move with the house), and for
 * 'earth' the chunk of soil the house was pulled out with, roots hanging. Never a hollow box from below.
 */
export function house({ w = 7, h = 6, d = 6, color = 0xf2d9b0, roof = 0xe94b3c, door = 0x7b4a2a, float = 0, seed = 1, trim = 0xffffff, wall, foundation } = {}) {
  // windows, door and porch keep a CHARACTER scale (a door is ~1.2× a character), so a big house reads as gigantic
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const R = rng(seed + 11);
  const wallKind = wall || (seed % 3 === 1 ? 'brick' : 'stucco');
  body.add(mesh(rbox(w, h, d, 0.25), M(color, 0.85, { surface: wallKind, repeat: wallKind === 'brick' ? Math.max(1, Math.round(h / 4)) : 2 }), 0, h / 2, 0));
  body.add(mesh(rbox(w + 0.3, 0.5, d + 0.3, 0.12), M(trim, 0.6), 0, h, 0));                       // eave trim
  body.add(mesh(rbox(w + 0.2, 1.0, d + 0.2, 0.12), M(new THREE.Color(color).offsetHSL(0, 0, -0.14).getHex(), 0.85, { surface: 'stone' }), 0, 0.5, 0)); // plinth
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.78, h * 0.55, 4, 1), M(roof, 0.7, { flatShading: true, surface: 'stone' }));
  r.position.y = h + h * 0.27; r.rotation.y = Math.PI / 4; r.scale.z = d / w; body.add(r);
  if (w > 9) body.add(mesh(rbox(1.4, h * 0.45, 1.4, 0.1), M(0xb5452f, 0.8, { surface: 'stone' }), w * 0.22, h + h * 0.3, -d * 0.15)); // chimney
  const big = w > 9, dw = big ? 2.6 : 1.4, dh = big ? 4.6 : 2.4;
  body.add(mesh(rbox(dw + 0.5, dh + 0.4, 0.25, 0.08), M(trim, 0.5), 0, dh / 2 + 0.2, d / 2 + 0.06));
  body.add(mesh(rbox(dw, dh, 0.3, 0.08), M(door, 0.6, { surface: 'wood' }), 0, dh / 2 + 0.2, d / 2 + 0.1));
  body.add(mesh(new THREE.SphereGeometry(0.15, 10, 8), M(0xd9b24a, 0.3, { metalness: 0.7 }), dw * 0.3, dh * 0.5, d / 2 + 0.3));
  if (big) { // little porch roof + step
    body.add(mesh(rbox(dw + 2.4, 0.35, 2.2, 0.1), M(roof, 0.7), 0, dh + 1.0, d / 2 + 1.0));
    for (const sx of [-1, 1]) body.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, dh + 0.9, 10), M(trim, 0.5), sx * (dw / 2 + 0.9), (dh + 0.9) / 2, d / 2 + 1.9));
    body.add(mesh(rbox(dw + 1.6, 0.4, 1.6, 0.08), M(0xd8cdb8, 0.9, { surface: 'stone' }), 0, 0.2, d / 2 + 0.8));
  }
  const win = GLASS(), frame = M(trim, 0.5);
  const shutter = M(new THREE.Color(roof).offsetHSL(0, -0.1, 0.05).getHex(), 0.7);
  const floors = Math.max(2, Math.round(h / 5)), cols = Math.max(2, Math.round(w / 4.2)), ww = big ? 1.9 : 1.0, wh = big ? 2.2 : 1.0;
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const x = (c - (cols - 1) / 2) * (w / cols), y = (f + 0.62) * (h / floors);
    if (f === 0 && Math.abs(x) < dw) continue; // the door
    body.add(mesh(rbox(ww + 0.35, wh + 0.35, 0.2, 0.06), frame, x, y, d / 2 + 0.04));
    body.add(mesh(rbox(ww, wh, 0.22, 0.04), win, x, y, d / 2 + 0.06));
    if (big) { for (const sx of [-1, 1]) body.add(mesh(rbox(0.5, wh + 0.2, 0.12, 0.04), shutter, x + sx * (ww / 2 + 0.45), y, d / 2 + 0.08)); body.add(mesh(rbox(ww + 0.6, 0.25, 0.6, 0.05), frame, x, y - wh / 2 - 0.2, d / 2 + 0.3)); }
    if (big && f > 0 && R() < 0.35) for (let k = 0; k < 3; k++) body.add(mesh(new THREE.SphereGeometry(0.22, 8, 6), M([0xff6a8a, 0xffd84a, 0xffffff][k], 0.6), x + (k - 1) * 0.5, y - wh / 2 - 0.02, d / 2 + 0.45)); // window-box flowers
  }
  for (let c = 0; c < cols && big; c++) { // side windows
    const z = (c - (cols - 1) / 2) * (d / cols) * 0.8;
    for (const sx of [-1, 1]) for (let f = 0; f < floors; f++) { const y = (f + 0.62) * (h / floors); body.add(mesh(rbox(0.2, wh, ww, 0.04), win, sx * (w / 2 + 0.06), y, z)); }
  }
  const fnd = foundation === undefined ? (float >= 4 ? 'earth' : float > 0 ? 'slab' : null) : foundation;
  g.userData.anchors = [];
  if (fnd) {
    const slab = M(0xbfc3c8, 0.9, { surface: 'concrete', repeat: 2 }), steel = METAL(0x4a505c, 0.4);
    body.add(mesh(rbox(w + 0.8, 1.2, d + 0.8, 0.15), slab, 0, -0.6, 0));                     // thick concrete slab
    for (let i = -1; i <= 1; i++) body.add(mesh(rbox(0.5, 0.6, d + 0.4, 0.05), steel, i * w * 0.33, -1.5, 0)); // I-beams
    for (const sz of [-1, 1]) body.add(mesh(rbox(w + 0.4, 0.5, 0.5, 0.05), steel, 0, -1.55, sz * d * 0.42));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), steel, sx * (w / 2 + 0.25), -1.35, sz * (d / 2 + 0.25)); ring.rotation.y = Math.PI / 4; body.add(ring);
      body.add(mesh(rbox(0.5, 0.5, 0.5, 0.06), steel, sx * (w / 2 + 0.25), -1.0, sz * (d / 2 + 0.25)));
      const a = new THREE.Object3D(); a.position.set(sx * (w / 2 + 0.25), -1.55, sz * (d / 2 + 0.25)); body.add(a); g.userData.anchors.push(a);
    }
    if (fnd === 'earth') {
      const depth = Math.max(1.0, Math.min(h * 0.5, float > 0 ? float - 2.9 : h * 0.5)), rad = Math.max(w, d) * 0.5; // the soil never reaches the ground
      const geo = new THREE.ConeGeometry(rad, depth, 9, 3); const p = geo.attributes.position, rr = rng(seed + 5);
      for (let i = 0; i < p.count; i++) { const k = 0.82 + rr() * 0.3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * (d / w)); }
      geo.computeVertexNormals();
      const soil = mesh(geo, M(0x7a5634, 0.95, { flatShading: true, surface: 'soil', repeat: 2 }), 0, -1.9 - depth / 2, 0); soil.rotation.x = Math.PI; body.add(soil);
      const root = M(0x5a3a22, 0.9, { surface: 'bark' });
      for (let i = 0; i < 9; i++) { // roots hanging out of the soil, swaying with the house
        const a = rr() * Math.PI * 2, rx = Math.cos(a) * rad * (0.25 + rr() * 0.45), rz = Math.sin(a) * rad * (0.25 + rr() * 0.45) * (d / w), y0 = -1.9 - depth * (0.3 + rr() * 0.4), L = 1.2 + rr() * 2.2;
        const c = new THREE.CatmullRomCurve3([new THREE.Vector3(rx, y0, rz), new THREE.Vector3(rx + (rr() - 0.5) * 0.6, y0 - L * 0.5, rz + (rr() - 0.5) * 0.6), new THREE.Vector3(rx + (rr() - 0.5) * 0.9, y0 - L, rz + (rr() - 0.5) * 0.9)]);
        body.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.07 + rr() * 0.05, 5), root));
      }
    }
  }
  body.position.y = float;
  if (float) bob(body, 0.3, 0.12, seed);
  return shadowed(g);
}

/** Cheap background townsperson (block R6 silhouette, ~6 studs, faces +Z): crowds in wide shots, not for acting. */
export function townsperson({ shirt = 0x2d63c8, pants = 0x34384a, skin = 0xf2c9a0, hair = 0x5a3a22, pose = 'float', seed = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed), S = M(skin, 0.6), T = M(shirt, 0.75, { surface: 'fabric' }), Pm = M(pants, 0.75, { surface: 'fabric' });
  const add = (geo, m, x, y, z, parent = g) => { const o = mesh(geo, m, x, y, z); parent.add(o); return o; };
  add(rbox(2, 2, 1, 0.12), T, 0, 3.4, 0);
  const head = add(rbox(1.3, 1.3, 1.3, 0.25), S, 0, 5.1, 0);
  add(rbox(1.38, 0.45, 1.38, 0.15), M(hair, 0.8), 0, 5.62, -0.03);
  for (const sx of [-1, 1]) add(rbox(0.16, 0.22, 0.05, 0.02), M(0x1d1a1a, 0.3), sx * 0.28, 5.15, 0.66);
  add(rbox(0.5, 0.1, 0.05, 0.02), M(0x1d1a1a, 0.3), 0, 4.8, 0.66);
  const limbs = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 1.5, 4.3, 0); g.add(arm);
    add(rbox(1, 2, 1, 0.12), T, 0, -0.9, 0, arm); add(rbox(0.98, 0.5, 0.98, 0.12), S, 0, -1.75, 0, arm);
    arm.rotation.z = sx * (pose === 'float' ? 0.5 + R() * 0.5 : 0.05);
    const leg = new THREE.Group(); leg.position.set(sx * 0.5, 2.4, 0); g.add(leg);
    add(rbox(1, 2.4, 1, 0.12), Pm, 0, -1.2, 0, leg);
    leg.rotation.x = pose === 'float' ? (R() - 0.3) * 0.7 : 0; leg.rotation.z = pose === 'float' ? sx * 0.15 : 0;
    limbs.push(arm, leg);
  }
  const ph = R() * 6, w0 = limbs.map((l) => l.rotation.z);
  g.userData.tick = (t) => { if (pose !== 'float') return; limbs.forEach((l, i) => { l.rotation.z = w0[i] + Math.sin(t * 1.6 + ph + i) * 0.12; }); head.rotation.y = Math.sin(t * 0.5 + ph) * 0.3; };
  return shadowed(g);
}

/** String of triangular party flags between two points (v2 bunting). */
export function bunting({ a = [-8, 9, 0], b = [8, 9, 0], sag = 1.4, n = 18, seed = 1 } = {}) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), pal = [0xe94b3c, 0xf3c623, 0x3fae5a, 0x2d63c8, 0xd457b8, 0xf27b3d, 0x34bfae];
  const pt = (u) => A.clone().lerp(B, u).add(new THREE.Vector3(0, -4 * sag * u * (1 - u), 0));
  const pts = Array.from({ length: 13 }, (_, i) => pt(i / 12));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05, 5), M(0xf3efe6, 0.8)));
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.45, 0, 0, 0.45, 0, 0, 0, -1.1, 0], 3)); tri.computeVertexNormals();
  const dir = B.clone().sub(A).normalize(), ry = Math.atan2(-dir.z, dir.x);
  for (let i = 1; i < n; i++) { const f = new THREE.Mesh(tri, M(pal[(i + seed) % pal.length], 0.7, { side: THREE.DoubleSide })); f.position.copy(pt(i / n)); f.rotation.y = ry; g.add(f); }
  return g;
}

/** Flower bed / planter strip. */
export function flowerBed({ length = 6, width = 1.2, seed = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed), pal = [0xff6a8a, 0xffd84a, 0xffffff, 0xb98aff, 0xff7a3a];
  g.add(mesh(rbox(width + 0.3, 0.5, length + 0.3, 0.1), M(0xb07a46, 0.8, { surface: 'wood' }), 0, 0.25, 0));
  g.add(mesh(rbox(width, 0.3, length, 0.1), M(0x5a3a22, 0.95), 0, 0.5, 0));
  for (let i = 0; i < length * 3; i++) {
    const x = (R() - 0.5) * width * 0.8, z = (R() - 0.5) * length * 0.9;
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5), M(0x3f9e32, 0.8), x, 0.85, z));
    g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), M(pal[i % pal.length], 0.6), x, 1.2, z));
  }
  return shadowed(g);
}

/** Trimmed hedge. */
export function hedge({ length = 6, height = 1.8, depth = 1.4, color = 0x3f9e32 } = {}) {
  const g = new THREE.Group(); g.add(mesh(rbox(depth, height, length, 0.4, 3), M(color, 0.9, { surface: 'grass', repeat: 2 }), 0, height / 2, 0));
  return shadowed(g);
}

/** Mailbox on a post. */
export function mailbox({ color = 0x2d63c8 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.25, 2.6, 0.25, 0.05), M(0xb07a46, 0.7, { surface: 'wood' }), 0, 1.3, 0));
  g.add(mesh(rbox(0.9, 0.8, 1.4, 0.3), M(color, 0.5), 0, 2.9, 0));
  g.add(mesh(rbox(0.06, 0.6, 0.2, 0.02), M(0xe94b3c, 0.5), 0.5, 3.3, -0.3));
  return shadowed(g);
}

/** Black-and-white blocky cow (faces +Z). */
export function cow({ color = 0xf6f3ee, spots = 0x2b2523, seed = 3 } = {}) {
  const g = new THREE.Group(), W = M(color, 0.7), B = M(spots, 0.7), P = M(0xf0a0a8, 0.6);
  g.add(mesh(rbox(2.2, 1.7, 3.4, 0.35), W, 0, 2.2, 0));
  const R = rng(seed);
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(0.06, 0.7 + R() * 0.5, 0.9 + R() * 0.6, 0.03), B, (i % 2 ? -1 : 1) * 1.11, 2.1 + (R() - 0.5) * 0.7, (R() - 0.5) * 2.2));
  g.add(mesh(rbox(1.0, 0.06, 1.2, 0.03), B, 0.3, 3.07, -0.6));
  g.add(mesh(rbox(1.4, 1.4, 1.3, 0.3), W, 0, 3.0, 2.1));
  g.add(mesh(rbox(1.2, 0.6, 0.5, 0.2), P, 0, 2.6, 2.85));
  for (const s of [-1, 1]) {
    g.add(mesh(rbox(0.18, 0.5, 0.18, 0.06), M(0xf3e6b8, 0.5), s * 0.5, 3.85, 2.0));
    g.add(mesh(rbox(0.5, 0.2, 0.3, 0.08), B, s * 0.9, 3.35, 2.0));
    for (const z of [-1.2, 1.2]) g.add(mesh(rbox(0.5, 1.4, 0.5, 0.12), W, s * 0.7, 0.9, z), mesh(rbox(0.52, 0.3, 0.52, 0.08), B, s * 0.7, 0.15, z));
  }
  for (const s of [-1, 1]) { const eye = mesh(new THREE.SphereGeometry(0.11, 12, 8), M(0x111111, 0.2), s * 0.38, 3.25, 2.76); eye.scale.z = 0.5; g.add(eye); }
  return shadowed(g);
}

/** Small blocky dog (faces +Z). */
export function dog({ color = 0xc8894a, ear = 0x7a4a26 } = {}) {
  const g = new THREE.Group(), C = M(color, 0.7, { surface: 'fabric' }), E = M(ear, 0.7);
  g.add(mesh(rbox(0.9, 0.8, 1.6, 0.25), C, 0, 0.95, 0));
  g.add(mesh(rbox(0.85, 0.8, 0.8, 0.25), C, 0, 1.55, 0.85));
  g.add(mesh(rbox(0.5, 0.35, 0.45, 0.12), C, 0, 1.4, 1.35));
  g.add(mesh(rbox(0.22, 0.16, 0.12, 0.05), M(0x1d1a1a, 0.3), 0, 1.5, 1.58));
  for (const s of [-1, 1]) {
    g.add(mesh(rbox(0.22, 0.55, 0.3, 0.08), E, s * 0.48, 1.65, 0.8));
    const eye = mesh(new THREE.SphereGeometry(0.08, 10, 8), M(0x111111, 0.2), s * 0.2, 1.7, 1.26); eye.scale.z = 0.5; g.add(eye);
    for (const z of [-0.55, 0.55]) g.add(mesh(rbox(0.25, 0.6, 0.25, 0.08), C, s * 0.3, 0.3, z));
  }
  const tail = mesh(rbox(0.15, 0.6, 0.15, 0.06), C, 0, 1.4, -0.85); tail.rotation.x = -0.6; g.add(tail);
  g.add(mesh(rbox(0.95, 0.14, 0.2, 0.05), M(0xe94b3c, 0.5), 0, 1.18, 0.65)); // collar
  tail.userData.base = -0.6;
  g.userData.tick = (t) => { tail.rotation.z = Math.sin(t * 14) * 0.5; };
  return shadowed(g);
}

/** Giant grey pigeon (faces +Z), wings flap; opts.saddle adds a leather seat, tiny blanket and juice box. */
export function pigeon({ saddle = true, size = 1 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(size);
  const G = M(0x9aa3b5, 0.75, { surface: 'fabric' }), D = M(0x5d6478, 0.7), N = M(0x4fa58a, 0.4, { metalness: 0.3 });
  const torso = mesh(new THREE.SphereGeometry(1.6, 24, 16), G, 0, 3, 0); torso.scale.set(1, 0.85, 1.35); body.add(torso);
  body.add(mesh(new THREE.SphereGeometry(0.95, 20, 14), N, 0, 4.1, 1.5));
  body.add(mesh(new THREE.SphereGeometry(0.8, 20, 14), G, 0, 4.9, 1.9));
  const beak = mesh(new THREE.ConeGeometry(0.22, 0.6, 10), M(0xe9c27a, 0.5), 0, 4.8, 2.75); beak.rotation.x = Math.PI / 2; body.add(beak);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.13, 10, 8), M(0xf2a23a, 0.3), s * 0.45, 5.05, 2.45); body.add(e); body.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), M(0x111111, 0.2), s * 0.47, 5.06, 2.55)); }
  const tail = mesh(rbox(1.6, 0.25, 1.6, 0.1), D, 0, 2.8, -2.4); tail.rotation.x = 0.35; body.add(tail);
  for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) body.add(mesh(rbox(0.12, 1.2, 0.12, 0.04), M(0xd9707a, 0.5), s * 0.5 + z * 0.2, 0.9, z));
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 1.3, 3.5, 0); const w = mesh(rbox(2.6, 0.25, 2.2, 0.1), D, s * 1.2, 0, -0.2); p.add(w); body.add(p); return [p, s]; });
  if (saddle) {
    body.add(mesh(rbox(1.5, 0.35, 1.5, 0.12), M(0x7a3f1d, 0.45, { surface: 'knit' }), 0, 4.35, -0.1));
    body.add(mesh(rbox(1.5, 1.2, 0.3, 0.12), M(0x7a3f1d, 0.45, { surface: 'knit' }), 0, 4.9, -0.8));
    body.add(mesh(rbox(1.0, 0.12, 0.9, 0.04), M(0xd457b8, 0.8, { surface: 'fabric' }), 0.2, 4.6, 0.2));
    body.add(mesh(rbox(0.3, 0.45, 0.2, 0.04), M(0xf27b3d, 0.5), 0.85, 4.6, 0.3));
    body.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), M(0xffffff, 0.4), 0.9, 4.95, 0.3));
  }
  g.userData.seat = [0, 4.55 * size, -0.1 * size]; // where a rider's hips go (local)
  g.userData.tick = (t) => { const a = Math.sin(t * 9) * 0.6; for (const [p, s] of wings) p.rotation.z = s * a; body.position.y = Math.sin(t * 9 + 1.2) * 0.12; };
  return shadowed(g);
}

/** Cartoon anvil (dark iron). Horn points +Z. */
export function anvil({ s = 1, color = 0x5a6074 } = {}) {
  const g = new THREE.Group(), I = METAL(color, 0.28);
  g.add(mesh(rbox(0.9 * s, 0.3 * s, 0.8 * s, 0.06), I, 0, 0.15 * s, 0));
  g.add(mesh(rbox(0.45 * s, 0.4 * s, 0.45 * s, 0.05), I, 0, 0.5 * s, 0));
  g.add(mesh(rbox(0.95 * s, 0.3 * s, 1.3 * s, 0.06), I, 0, 0.85 * s, -0.1 * s));
  const horn = mesh(new THREE.ConeGeometry(0.2 * s, 0.7 * s, 12), I, 0, 0.88 * s, 0.85 * s); horn.rotation.x = Math.PI / 2; g.add(horn);
  return shadowed(g);
}

/** A brick used as a shoe. color 0xffffff + 'stone' = marble shoe for fancy people. */
export function brick({ color = 0xb5452f, marble = false } = {}) {
  const m = marble ? M(0xf4f1ea, 0.25, { surface: 'stone' }) : M(color, 0.9, { surface: 'stone' });
  const g = new THREE.Group(); g.add(mesh(rbox(1.15, 0.55, 1.6, 0.06), m, 0, 0.27, 0));
  if (!marble) for (const z of [-0.4, 0.4]) g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), M(0x8a3424, 0.9), 0, 0.56, z));
  else g.add(mesh(rbox(1.17, 0.04, 1.62, 0.02), M(0xd9b24a, 0.3, { metalness: 0.7 }), 0, 0.45, 0));
  return shadowed(g);
}

/** Backpack leaf blower: engine pack + long tube pointing -Y/back (thrust). */
export function leafBlower({ color = 0xf27b3d } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(1.3, 1.5, 0.9, 0.2), M(color, 0.5), 0, 0, 0));
  const fan = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 18), M(0x2b2523, 0.6), 0, 0.2, -0.5); fan.rotation.x = Math.PI / 2; g.add(fan);
  const tube = mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 12), M(0x34384a, 0.5), 0.75, -1.0, -0.3); tube.rotation.z = 0.25; g.add(tube);
  const flame = mesh(new THREE.ConeGeometry(0.3, 1.2, 10), new THREE.MeshBasicMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.5 }), 1.05, -2.6, -0.3); flame.rotation.z = 0.25 + Math.PI; g.add(flame);
  g.userData.tick = (t) => { flame.scale.y = 0.8 + Math.sin(t * 40) * 0.2; };
  return shadowed(g);
}

/** Floating ball of soup with noodles + a carrot cube inside. */
export function soupBubble({ r = 0.6, seed = 2 } = {}) {
  const g = new THREE.Group();
  const s = mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf2a23a, roughness: 0.15, transparent: true, opacity: 0.82 }), 0, 0, 0); g.add(s);
  const R = rng(seed), noodle = M(0xf6e7a8, 0.5);
  for (let i = 0; i < 4; i++) { const n = mesh(new THREE.TorusGeometry(r * 0.35, 0.035, 6, 16, Math.PI * 1.2), noodle, (R() - 0.5) * r * 0.6, (R() - 0.5) * r * 0.6, (R() - 0.5) * r * 0.6); n.rotation.set(R() * 3, R() * 3, 0); g.add(n); }
  g.add(mesh(rbox(r * 0.25, r * 0.25, r * 0.25, 0.03), M(0xf27b3d, 0.5), r * 0.2, -r * 0.2, 0));
  return bob(g, 0.15, 0.5, seed, 0.6);
}

/** Butterfly net: pole along +Y, hoop + translucent net at the top. */
export function butterflyNet({ length = 3 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, length, 8), M(0xb07a46, 0.6, { surface: 'wood' }), 0, length / 2, 0));
  const hoop = mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 24), M(0xdddddd, 0.3, { metalness: 0.5 }), 0, length + 0.6, 0); g.add(hoop);
  const net = mesh(new THREE.ConeGeometry(0.6, 1.0, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), 0, length + 0.6, -0.5); net.rotation.x = -Math.PI / 2; g.add(net);
  return shadowed(g);
}

/** Glass jar full of fireflies (emissive, they swirl) – the town's light bulbs. */
export function fireflyJar({ h = 1.0, n = 9, seed = 5 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, h, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide }), 0, h / 2, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 20), M(0xd9b24a, 0.35, { metalness: 0.6 }), 0, h + 0.07, 0));
  const glow = new THREE.PointLight(0xffe27a, 2.2, 7, 1.6); glow.position.y = h / 2; g.add(glow);
  const R = rng(seed), bugs = [];
  for (let i = 0; i < n; i++) { const b = mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff3a0 }), 0, 0, 0); b.userData.p = [R() * 6, R() * 6, 0.12 + R() * 0.2]; g.add(b); bugs.push(b); }
  g.userData.tick = (t) => { for (const b of bugs) { const [a, c, rr] = b.userData.p; b.position.set(Math.cos(t * 2 + a) * rr, h * 0.5 + Math.sin(t * 1.7 + c) * h * 0.35, Math.sin(t * 2.3 + a) * rr); } glow.intensity = 2.0 + Math.sin(t * 5) * 0.3; };
  return g;
}

/** Floating light bulb (escaped from its socket). */
export function lightBulb({ seed = 1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.35, 18, 14), new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0x5a4a1a, roughness: 0.1, transparent: true, opacity: 0.9 }), 0, 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 12), M(0xb8bcc6, 0.3, { metalness: 0.7 }), 0, -0.05, 0));
  return bob(g, 0.2, 0.4, seed, 0.3);
}

/** Bed with pillow, blanket and a seatbelt strap across the mattress (faces +Z: foot of the bed). */
export function bed({ color = 0x2d63c8, frame = 0xb07a46, belt = true, beltY = 1.6 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(3.2, 0.6, 5.6, 0.15), M(frame, 0.6, { surface: 'wood' }), 0, 0.7, 0));
  for (const sx of [-1.35, 1.35]) for (const sz of [-2.55, 2.55]) g.add(mesh(rbox(0.4, 0.42, 0.4, 0.06), M(frame, 0.6, { surface: 'wood' }), sx, 0.21, sz)); // legs: rests on y = 0
  g.add(mesh(rbox(3.4, 2.5, 0.35, 0.12), M(frame, 0.6, { surface: 'wood' }), 0, 1.25, -2.8)); // headboard down to the floor
  g.add(mesh(rbox(3.0, 0.5, 5.3, 0.2), M(0xf3efe6, 0.85, { surface: 'fabric' }), 0, 1.2, 0));
  g.add(mesh(rbox(1.8, 0.4, 0.9, 0.2), M(0xffffff, 0.85, { surface: 'fabric' }), 0, 1.6, -2.1));
  g.add(mesh(rbox(3.05, 0.12, 3.2, 0.1), M(color, 0.85, { surface: 'fabric' }), 0, 1.48, 0.9));
  if (belt) { g.add(mesh(rbox(3.3, 0.08, 0.35, 0.03), M(0x2b2523, 0.6, { surface: 'knit' }), 0, beltY, -0.3)); g.add(mesh(rbox(0.4, 0.1, 0.45, 0.03), METAL(0xd8dce4, 0.18), 0, beltY + 0.05, -0.3)); }
  return shadowed(g);
}

/** Simple staircase (rises towards -Z). */
export function stairs({ steps = 7, w = 3, rise = 0.55, run = 0.8, color = 0xd99a4e } = {}) {
  const g = new THREE.Group(), m = M(color, 0.6, { surface: 'wood' });
  for (let i = 0; i < steps; i++) g.add(mesh(rbox(w, rise * (i + 1), run, 0.05), m, 0, rise * (i + 1) / 2, -i * run));
  return shadowed(g);
}

/** Display pedestal that slowly turns (showroom), with a glossy top. */
export function pedestal({ r = 1.6, h = 1.2, color = 0xf3efe6 } = {}) {
  const g = new THREE.Group(), top = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 40), M(color, 0.25), 0, h / 2, 0));
  g.add(mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.08, 40), M(0xd9b24a, 0.25, { metalness: 0.8 }), 0, h, 0));
  top.position.y = h + 0.04; g.add(top); g.userData.top = top;
  g.userData.tick = (t) => { top.rotation.y = t * 0.6; };
  return shadowed(g);
}

/** Bowl with cereal rings escaping upwards. */
export function cerealBowl({ seed = 4 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xffffff, 0.3, { side: THREE.DoubleSide }), 0, 0.6, 0));
  const R = rng(seed), rings = [], cols = [0xf3c623, 0xe94b3c, 0x3fae5a, 0xf27b3d, 0xd457b8];
  for (let i = 0; i < 16; i++) { const o = mesh(new THREE.TorusGeometry(0.09, 0.04, 6, 12), M(cols[i % 5], 0.6), 0, 0, 0); o.userData.p = [(R() - 0.5) * 0.9, 0.7 + R() * 2.4, (R() - 0.5) * 0.9, R() * 6]; rings.push(o); g.add(o); }
  g.userData.tick = (t) => { for (const o of rings) { const [x, y, z, ph] = o.userData.p; o.position.set(x + Math.sin(t + ph) * 0.1, y + Math.sin(t * 1.3 + ph) * 0.15, z); o.rotation.set(t + ph, t * 0.7, 0); } };
  return g;
}

/** Hammer (handle along +Y, head on top). */
export function hammer() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.2, 8), M(0xb07a46, 0.6, { surface: 'wood' }), 0, 0.6, 0));
  g.add(mesh(rbox(0.6, 0.25, 0.25, 0.04), M(0x6b7080, 0.3, { metalness: 0.7 }), 0, 1.25, 0));
  return shadowed(g);
}

/** Something gigantic hidden above the clouds: a dark, slowly moving mass whose shadow covers the town. Never fully shown. */
export function giantShadow({ size = 70 } = {}) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x1b1d2b, roughness: 1 });
  const body = mesh(new THREE.SphereGeometry(size * 0.5, 24, 16), m, 0, 0, 0); body.scale.set(1.4, 0.35, 1); body.castShadow = true; g.add(body);
  for (const [x, z, s] of [[-0.55, 0.35, 0.3], [0.5, 0.4, 0.28], [-0.4, -0.45, 0.25], [0.6, -0.35, 0.3]]) { const l = mesh(new THREE.SphereGeometry(size * s * 0.5, 16, 12), m, x * size, -size * 0.06, z * size); l.scale.y = 0.4; l.castShadow = true; g.add(l); }
  g.userData.tick = (t) => { g.rotation.y = t * 0.02; };
  return g;
}

/** Big cartoon scissors (blades along +Y, open). */
export function scissors({ open = 0.35 } = {}) {
  const g = new THREE.Group(), steel = M(0xd5d9e0, 0.2, { metalness: 0.8, surface: 'metal' }), handle = M(0xe94b3c, 0.5);
  for (const s of [-1, 1]) {
    const half = new THREE.Group(); half.rotation.z = s * open / 2; g.add(half);
    half.add(mesh(rbox(0.12, 1.0, 0.04, 0.02), steel, s * 0.04, 0.55, 0));
    const ring = mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 16), handle, s * 0.12, -0.25, 0); half.add(ring);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), steel, 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2;
  return shadowed(g);
}
export * from './props_league.js';
export * from './props_petryk.js';
export * from './props_court.js';
export { banner } from './lumen_common.js';
export * from './props_lumenfx.js';
export * from './lumen_castle.js';
export * from './lumen_stadium.js';
export * from './lumen_stairs.js';
export * from './lumen_places.js';
export * from './props_memes.js';
export * from './props_memestreet.js';
export * from './props_sportstreet.js';
export * from './props_ogre.js';
export * from './props_gormgiant.js';
export * from './props_gutfx.js';
export * from './props_heaven.js';
export { hiveHouse, hiveBalcony } from './hive.js';
export * from './props_hog.js';
export * from './props_hogspells.js';
export * from './props_hogplaces.js';
export * from './props_hoghall.js';
export * from './props_lumenspells.js';
export * from './lumen_citadel.js';
