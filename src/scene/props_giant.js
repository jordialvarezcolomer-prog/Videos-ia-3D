/**
 * realGiant – Gorm as a realistic man-sized-up-to-a-mountain: skinned body (152 bones), expression morphs, ginger hair,
 * beard and brows strand by strand, real eyes with lids, patched trousers. Data: tools/giant/build_giant.py.
 * `keys` = [[t, {param: value}]]: each value is reached at its key, easing over up to 1.1 s before it; see DEF.
 * Rest frame: y up (crown), z front. Lying (lie = 1) he is on his back, head toward −z, feet toward +z.
 */
import * as THREE from 'three';
import { GIANT } from '../assets/giant_data.js';

export const GIANT_SCALE = 18;                                   // studs per model unit (≈ 320 studs from crown to heel)
export const GIANT_BACK = 1.22;                               // how far his back reaches behind the model origin (units)

const DOM = typeof document !== 'undefined';
const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
const i16 = (s) => { const q = new Int16Array(bytes(s)), f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] / GIANT.unit; return f; };
const u8 = (s) => new Uint8Array(bytes(s));
const uv16 = (s) => { const q = new Uint16Array(bytes(s)), f = new Float32Array(q.length); for (let i = 0; i < q.length; i += 2) { f[i] = q[i] / 65535; f[i + 1] = q[i + 1] / 65535; } return f; };
const IMG = new Map(), TEX = new Map();
const tex = (url) => {                               // shared textures over images decoded once, up front
  if (!DOM) return null;
  if (!TEX.has(url)) { const t = new THREE.Texture(IMG.get(url)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (IMG.get(url)?.complete) t.needsUpdate = true; else IMG.get(url)?.addEventListener('load', () => { t.needsUpdate = true; }); TEX.set(url, t); }
  return TEX.get(url);
};
/** resolves when every embedded image has decoded (the renderer waits for it) */
export const giantReady = DOM ? Promise.all([GIANT.skin, GIANT.eyes.map, GIANT.lashes.map, GIANT.teeth.map].map((u) => new Promise((ok) => { const i = new Image(); IMG.set(u, i); i.onload = () => ok(); i.onerror = () => ok(); i.src = u; }))) : Promise.resolve();

const MORPHS = ['closed', 'mouth', 'smile', 'sad', 'scrunch', 'wide', 'breath'];
function expand(morph, n, map) {               // sparse deltas → full morph attributes, in MORPHS order
  return MORPHS.map((name) => {
    const a = new Float32Array(n * 3), m = morph?.[name];
    if (m) { const idx = new Uint32Array(bytes(m.i)), d = i16(m.d); for (let k = 0; k < m.n; k++) { const v = idx[k]; if (map) { for (const t of map(v)) a.set(d.subarray(k * 3, k * 3 + 3), t * 3); } else a.set(d.subarray(k * 3, k * 3 + 3), v * 3); } }
    return new THREE.BufferAttribute(a, 3);
  });
}

let cache = null;
function geometries() {
  if (cache) return cache;
  const skinned = (g, si, sw) => { g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); return g; };
  const B = GIANT.body, body = new THREE.BufferGeometry(), pos = i16(B.pos), n = pos.length / 3;
  const nrm = new Float32Array(new Int8Array(bytes(B.nrm))).map((v) => v / 127);
  body.setAttribute('position', new THREE.BufferAttribute(pos, 3)); body.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  body.setAttribute('uv', new THREE.BufferAttribute(uv16(B.uv), 2)); body.setAttribute('color', new THREE.BufferAttribute(u8(B.tint), 3, true));
  body.setAttribute('noseW', new THREE.BufferAttribute(u8(B.nose), 1, true));
  body.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(B.idx)), 1));
  body.morphAttributes.position = expand(B.morph, n); body.morphTargetsRelative = true;
  skinned(body, u8(B.si), u8(B.sw));

  // hair: ribbons of SEG segments; skin weights and morphs come from each strand's root
  const H = GIANT.hair, per = (H.seg + 1) * 2, hp = i16(H.pos), N = H.n, col = u8(H.col), si = u8(H.si), sw = u8(H.sw);
  const hc = new Uint8Array(N * per * 3), hsi = new Uint8Array(N * per * 4), hsw = new Uint8Array(N * per * 4), hidx = new Uint32Array(N * H.seg * 6);
  for (let s = 0, k = 0; s < N; s++) {
    for (let v = 0; v < per; v++) { const o = s * per + v, shade = 0.55 + 0.45 * ((v >> 1) / H.seg); for (let c = 0; c < 3; c++) hc[o * 3 + c] = col[s * 3 + c] * shade; hsi.set(si.subarray(s * 4, s * 4 + 4), o * 4); hsw.set(sw.subarray(s * 4, s * 4 + 4), o * 4); }
    for (let j = 0; j < H.seg; j++) { const a = s * per + j * 2; hidx.set([a, a + 1, a + 3, a, a + 3, a + 2], k); k += 6; }
  }
  const hair = new THREE.BufferGeometry();
  hair.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hair.setAttribute('color', new THREE.BufferAttribute(hc, 3, true));
  hair.setIndex(new THREE.BufferAttribute(hidx, 1)); hair.computeVertexNormals();
  { // soft, volumetric lighting: lean the ribbon normals outward from the middle of the skull
    const head = GIANT.joints.find((j) => j.name === 'head').pos, nn = hair.attributes.normal, v = new THREE.Vector3(), o = new THREE.Vector3();
    for (let i = 0; i < nn.count; i++) { v.fromBufferAttribute(nn, i); o.set(hp[i * 3] - head[0], hp[i * 3 + 1] - head[1] - 0.6, hp[i * 3 + 2] - head[2]).normalize(); if (v.dot(o) < 0) v.negate(); v.lerp(o, 0.65).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
  }
  hair.morphAttributes.position = expand(H.morph, N * per, (s) => Array.from({ length: per }, (_, v) => s * per + v)); hair.morphTargetsRelative = true;
  skinned(hair, hsi, hsw);

  const Sh = GIANT.shell, shell = new THREE.BufferGeometry(), sp = i16(Sh.pos);       // hair, beard and brow volumes
  shell.setAttribute('position', new THREE.BufferAttribute(sp, 3)); shell.setAttribute('color', new THREE.BufferAttribute(u8(Sh.col), 3, true));
  shell.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(Sh.idx)), 1)); shell.computeVertexNormals();
  shell.morphAttributes.position = expand(Sh.morph, sp.length / 3); shell.morphTargetsRelative = true;
  skinned(shell, u8(Sh.si), u8(Sh.sw));

  const C = GIANT.cloth, cloth = new THREE.BufferGeometry(), cp = i16(C.pos);
  cloth.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cloth.setAttribute('color', new THREE.BufferAttribute(u8(C.col), 3, true));
  cloth.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(C.idx)), 1)); cloth.computeVertexNormals();
  cloth.morphAttributes.position = expand(C.morph, cp.length / 3); cloth.morphTargetsRelative = true;
  skinned(cloth, u8(C.si), u8(C.sw));

  const prox = (P) => {
    const g = new THREE.BufferGeometry(), p = i16(P.pos);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv16(P.uv), 2));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(P.idx)), 1)); g.computeVertexNormals();
    g.morphAttributes.position = expand(P.morph, p.length / 3); g.morphTargetsRelative = true;
    return g;
  };
  return (cache = { body, hair, shell, cloth, eyes: prox(GIANT.eyes), lashes: prox(GIANT.lashes), teeth: prox(GIANT.teeth) });
}

const NOISE = `
float gH(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gH(i), gH(i + vec3(1,0,0)), f.x), mix(gH(i + vec3(0,1,0)), gH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gH(i + vec3(0,0,1)), gH(i + vec3(1,0,1)), f.x), mix(gH(i + vec3(0,1,1)), gH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/** painted character skin: smooth, warm light bleeding through, a nose that can redden, frost in winter */
function skinMaterial(uni) {
  const m = new THREE.MeshStandardMaterial({ map: tex(GIANT.skin), vertexColors: true, roughness: 0.56 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float noseW; varying float vNose; varying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vNose = noseW; vObj = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vNose; varying vec3 vObj; uniform float uRed, uFrost;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 0.965 + 0.07 * gN(vObj * 7.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.035, 0.022), clamp(uRed * vNose * 1.15, 0.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.95), uFrost * 0.65 * smoothstep(0.62, 0.82, gN(vObj * 3.0) * 0.55 + gN(vObj * 14.0) * 0.45));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = 0.56 - uRed * vNose * 0.06;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.07, 0.022, 0.012);');
  };
  m.customProgramCacheKey = () => 'giantSkin';
  return m;
}

/** woven wool with a little bump */
function clothMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj;\n${NOISE}
      float weave(vec3 p){ return (abs(sin(p.x * 46.0)) + abs(sin(p.y * 46.0)) + abs(sin(p.z * 46.0))) * 0.18 + gN(p * 9.0) * 0.5; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.72 + 0.5 * weave(vObj);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float h = weave(vObj) * ${(GIANT_SCALE * 0.016).toFixed(3)};
          float dhx = dFdx(h), dhy = dFdy(h); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2)); }`);
  };
  m.customProgramCacheKey = () => 'giantCloth';
  return m;
}

const DEF = {
  px: 0, py: 0, pz: 0, yaw: 0, lie: 1, sit: 0, frost: 0,
  lsz: 0.16, lsx: -0.05, lsy: 0, lel: -0.92, rsz: 0.16, rsx: -0.05, rsy: 0, rel: -0.92, curl: 0.3, point: 0,
  headX: 0, headY: 0, headZ: 0, eyes: 0, smile: 0.35, sad: 0, scrunch: 0, mouth: 0, wide: 0, red: 0, twitch: 0, snore: 1, scarf: 0, sail: 0,
  lookX: 0, lookY: 0,
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);

export function realGiant({ keys = [] } = {}) {
  const G = geometries(), root = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group();
  root.add(pivot); pivot.add(body);
  const J = GIANT.joints, bones = J.map((j) => { const b = new THREE.Bone(); b.name = j.name; return b; });
  const bone = Object.fromEntries(J.map((j, i) => [j.name, bones[i]])), P = (n) => new THREE.Vector3(...J.find((j) => j.name === n).pos);
  J.forEach((j, i) => { const p = j.parent < 0 ? [0, 0, 0] : J[j.parent].pos; bones[i].position.set(j.pos[0] - p[0], j.pos[1] - p[1], j.pos[2] - p[2]); (j.parent < 0 ? body : bones[j.parent]).add(bones[i]); });
  body.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), uni = { uRed: { value: 0 }, uFrost: { value: 0 } };
  const skinned = (geo, mat, shadow = true) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(skeleton, new THREE.Matrix4()); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.updateMorphTargets(); body.add(m); return m; };
  const skin = skinned(G.body, skinMaterial(uni));
  bone.head.scale.setScalar(1.22); for (const s of ['L', 'R']) { bone['wrist.' + s].scale.setScalar(1.24); bone['foot.' + s].scale.setScalar(1.16); }
  const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, side: THREE.DoubleSide, emissive: 0x1a0903, emissiveIntensity: 0.6 });
  const hair = skinned(G.hair, hairMat);
  const tuft = skinned(G.shell, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x1a0903, emissiveIntensity: 0.6 }));
  const cloth = skinned(G.cloth, clothMaterial());

  // on the head bone: eyes (they turn), lashes, teeth, the dark of the mouth and two little tusks
  const headJ = P('head'), onHead = new THREE.Group(); onHead.position.copy(headJ).negate(); bone.head.add(onHead);
  const mesh = (geo, mat, parent = onHead) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = true; parent.add(m); if (geo.morphAttributes.position) m.updateMorphTargets(); return m; };
  const eyeMat = new THREE.MeshPhysicalMaterial({ map: tex(GIANT.eyes.map), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, transparent: false, alphaTest: 0.5 });
  // split the two eyeballs so each can turn about its own centre
  const eyeBalls = [-1, 1].map((s) => {
    const src = G.eyes, p = src.attributes.position, idx = src.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 3) if (Math.sign(p.getX(idx[i])) === s) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'uv', 'normal']) g.setAttribute(k, src.attributes[k]); g.setIndex(keep);
    const c = new THREE.Vector3(); for (const v of keep) c.add(new THREE.Vector3().fromBufferAttribute(p, v)); c.divideScalar(keep.length);
    const piv = new THREE.Group(); piv.position.copy(c); onHead.add(piv); const m = mesh(g, eyeMat, piv); m.position.copy(c).negate(); return piv;
  });
  const lashes = mesh(G.lashes, new THREE.MeshStandardMaterial({ map: tex(GIANT.lashes.map), color: 0x6a3416, alphaTest: 0.72, side: THREE.DoubleSide, roughness: 0.7 }));
  const teeth = mesh(G.teeth, new THREE.MeshStandardMaterial({ map: tex(GIANT.teeth.map), color: 0xf2e6c8, roughness: 0.3 }));
  const tip = [0, P('eye.L').y - 0.455, 1.76], mouthY = tip[1] - 0.43;
  const hole = mesh(new THREE.SphereGeometry(0.36, 24, 16), new THREE.MeshStandardMaterial({ color: 0x2a0a08, roughness: 0.9 })); hole.position.set(0, mouthY - 0.02, tip[2] - 0.92); hole.scale.set(1, 0.4, 0.5);

  // the knitted scarf round his neck, and the windmill sail he wraps himself in
  const onBone = (name) => { const h = new THREE.Group(); h.position.copy(P(name)).negate(); bone[name].add(h); return h; };
  const knit = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
  const scarf = onBone('neck01'), neck = P('neck01');
  [0xd8473a, 0xf2c14a, 0x3a7bd0].forEach((c, k) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1.06 - k * 0.04, 0.2, 16, 64).rotateX(Math.PI / 2 + 0.22), knit(c)); m.position.set(neck.x, neck.y - 0.14 + k * 0.24, neck.z + 0.12); m.scale.z = 1.04; m.castShadow = true; scarf.add(m); });
  { // the two hanging ends: a flat striped band lying on his chest
    const front = [[6.45, 0.95], [6.0, 1.12], [5.5, 1.42], [5.0, 1.62], [4.5, 1.72], [3.9, 1.78]], cols = [0xd8473a, 0xf2c14a, 0x3a7bd0].map((c) => new THREE.Color(c)), N = 24;
    for (const [x0, len] of [[0.5, 1], [-0.62, 0.62]]) {
      const pos = [], col = [], idx = [], at = (u) => { const t = u * (front.length - 1) * len, k = Math.min(front.length - 2, Math.floor(t)), f = t - k; return [front[k][0] + (front[k + 1][0] - front[k][0]) * f, front[k][1] + (front[k + 1][1] - front[k][1]) * f]; };
      for (let i = 0; i < N; i++) { const [ya, za] = at(i / N), [yb, zb] = at((i + 1) / N), c = cols[Math.floor(i / 3) % 3], o = pos.length / 3, xa = x0 * (1 + i / N * 0.25), xb = x0 * (1 + (i + 1) / N * 0.25); pos.push(xa - 0.3, ya, za, xa + 0.3, ya, za, xb + 0.3, yb, zb, xb - 0.3, yb, zb); for (let k = 0; k < 4; k++) col.push(c.r, c.g, c.b); idx.push(o, o + 2, o + 1, o, o + 3, o + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = true; scarf.add(m);
    }
  }
  // a windmill sail wrapped round him like a blanket: canvas with its wooden battens
  const sail = onBone('spine03'), mid = P('spine03');
  { const open = 0.3, ring = (y) => { const top = Math.max(0, (y - 0.9) / 1.3); return [2.22 - top * 0.14, 2.06 - top * 0.3]; };
    const g = new THREE.CylinderGeometry(1, 1, 3.6, 96, 24, true, open, Math.PI * 2 - open * 2), pos = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const a = Math.atan2(v.x, v.z), [rx, rz] = ring(v.y), k = 1 + Math.sin(a * 13 + v.y * 3.1) * 0.025 + Math.sin(v.y * 7 + a * 3) * 0.012; pos.setXYZ(i, Math.sin(a) * rx * k, v.y + (v.y > 1.6 ? Math.sin(a * 2) * 0.2 : 0), Math.cos(a) * rz * k); }
    g.computeVertexNormals();
    const cloth = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xefe4c6, roughness: 0.93, side: THREE.DoubleSide })); cloth.position.set(mid.x, mid.y + 0.62, mid.z + 0.46); cloth.castShadow = cloth.receiveShadow = true; sail.add(cloth);
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.8 });
    for (const y of [-1.5, -0.5, 0.5, 1.45]) { const pts = []; for (let i = 0; i <= 48; i++) { const a = open + (i / 48) * (Math.PI * 2 - open * 2), [rx, rz] = ring(y); pts.push(new THREE.Vector3(Math.sin(a) * rx * 1.035, y, Math.cos(a) * rz * 1.035)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.055, 6), wood); m.position.copy(cloth.position); sail.add(m); }
  }

  // finger joints: curl axis = finger direction × palm normal
  const curlAxes = {};
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const w = P('wrist.' + side), n = new THREE.Vector3().crossVectors(P(`finger2-1.${side}`).sub(w), P(`finger5-1.${side}`).sub(w)).normalize();
    if (n.x * sx > 0) n.negate();
    for (let f = 2; f <= 5; f++) for (let k = 1; k <= 3; k++) { const a = P(`finger${f}-${k}.${side}`), b = k < 3 ? P(`finger${f}-${k + 1}.${side}`) : a.clone().add(a.clone().sub(P(`finger${f}-${k - 1}.${side}`))); curlAxes[`finger${f}-${k}.${side}`] = new THREE.Vector3().crossVectors(b.sub(a).normalize(), n).normalize(); }
  }

  const tracks = {}; const K = [...keys].sort((a, b) => a[0] - b[0]);
  for (const k of Object.keys(DEF)) { const tr = [[-99, DEF[k]]]; for (const [t, o] of K) if (o[k] !== undefined) tr.push([t, o[k]]); tracks[k] = tr; }
  const val = (k, t) => { const tr = tracks[k]; let i = 0; while (i + 1 < tr.length && tr[i + 1][0] <= t) i++; if (i + 1 >= tr.length) return tr[i][1]; const [t0, a] = tr[i], [t1, b] = tr[i + 1]; const from = Math.max(t0, t1 - Math.min(1.1, t1 - t0)); return a + (b - a) * smooth(clamp01((t - from) / Math.max(1e-3, t1 - from))); };
  const morphSet = (m, v) => { if (m.morphTargetInfluences) MORPHS.forEach((n, i) => { m.morphTargetInfluences[i] = v[n] || 0; }); };

  root.userData.tick = (t) => {
    const p = {}; for (const k in DEF) p[k] = val(k, t);
    // a slow, heavy sleep: in over 40 %, a longer sigh out
    const cyc = ((t + 0.4) / 3.6) % 1, br = cyc < 0.42 ? smooth(cyc / 0.42) : 1 - smooth((cyc - 0.42) / 0.58);
    root.position.set(p.px, p.py, p.pz); root.rotation.y = p.yaw;
    pivot.rotation.x = -p.lie * Math.PI / 2; pivot.position.y = p.lie * GIANT_BACK * GIANT_SCALE; body.scale.setScalar(GIANT_SCALE);
    const tw = p.twitch * Math.sin(t * 34) * 0.02;
    bone.spine05.rotation.x = p.sit * 0.62; bone.spine04.rotation.x = p.sit * 0.42; bone.spine03.rotation.x = p.sit * 0.3;
    bone.spine01.rotation.x = -p.sit * 0.06;
    for (const n of ['neck01', 'neck02', 'head']) { const k = n === 'head' ? 0.5 : 0.25; bone[n].rotation.set(p.headX * k + tw * 0.3, p.headY * k, p.headZ * k + tw * 0.15); }
    for (const [side, sx, sz, sxr, el, sy] of [['L', 1, p.lsz, p.lsx, p.lel, p.lsy], ['R', -1, p.rsz, p.rsx, p.rel, p.rsy]]) {
      bone['upperarm01.' + side].rotation.set(-sxr, sx * sy, -sx * (0.62 - sz));  // sz = angle away from the body, sy = twist
      bone['lowerarm01.' + side].rotation.x = -el;
      for (let f = 2; f <= 5; f++) for (let k = 1; k <= 3; k++) {
        const n = `finger${f}-${k}.${side}`; if (!bone[n]) continue;
        const straight = f === 2 ? p.point : 0, c = (p.curl + (side === 'R' && f > 2 ? p.point * 0.9 : 0)) * (1 - straight);
        bone[n].quaternion.setFromAxisAngle(curlAxes[n], c * 0.55);
      }
    }
    const blink = p.eyes > 0.5 && ((t + 0.6) % 3.7) < 0.13 ? 1 : 0, open = clamp01(p.eyes);
    const snoreMouth = p.snore > 0.5 ? br * 0.1 : 0;
    const M = { closed: Math.max(1 - open, blink), mouth: clamp01(p.mouth + snoreMouth), smile: p.smile, sad: p.sad, scrunch: clamp01(p.scrunch), wide: p.wide, breath: br * p.snore + p.mouth * 0.2 };
    for (const m of [skin, hair, tuft, cloth, lashes, teeth]) morphSet(m, M);
    lashes.visible = M.closed > 0.6;                                   // open-eyed he has none to speak of
    hole.visible = M.mouth > 0.08; hole.scale.set(0.95 + M.mouth * 0.15, 0.2 + M.mouth * 0.42, 0.5); hole.position.y = mouthY - M.mouth * 0.1;
    eyeBalls.forEach((e) => e.rotation.set(p.lookY + Math.sin(t * 1.3) * 0.02, p.lookX + Math.sin(t * 0.8) * 0.03, 0));
    scarf.visible = p.scarf > 0.5; sail.visible = p.sail > 0.5;
    uni.uRed.value = p.red; uni.uFrost.value = p.frost;
  };
  root.userData.tick(0);
  root.userData.bones = bone;
  root.userData.ready = giantReady;
  return root;
}
