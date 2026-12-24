/**
 * gormGiant – the Blender-sculpted Gorm (tools/blender/make_gorm.py → src/assets/gorm_mesh.js) with a posable rig.
 * `keys` = [[t, {param: value}]], smooth, params keep their last value (see DEF). Lying on his back by default.
 * Skin pores, cloth weave and leather grain are procedural in the shader, so close-ups stay sharp.
 */
import * as THREE from 'three';
import { GORM_MESH } from '../assets/gorm_mesh.js';
import { S, LIE } from './gorm_shape.js';

const bytes = (b64) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const cache = {};
function geometry(name) {
  if (cache[name]) return cache[name];
  const m = GORM_MESH[name], g = new THREE.BufferGeometry();
  const p = new Int16Array(bytes(m.pos)), n = new Int8Array(bytes(m.nrm)), c = new Uint8Array(bytes(m.col));
  const pos = new Float32Array(m.n * 3), nrm = new Float32Array(m.n * 3), col = new Float32Array(m.n * 3), mid = new Float32Array(m.n);
  for (let i = 0; i < m.n * 3; i++) { pos[i] = p[i] / 1500; nrm[i] = n[i] / 127; }
  for (let i = 0; i < m.n; i++) { for (let k = 0; k < 3; k++) col[i * 3 + k] = lin(c[i * 4 + k] / 255); mid[i] = c[i * 4 + 3]; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('mid', new THREE.BufferAttribute(mid, 1));
  g.setIndex(new THREE.BufferAttribute(m.wide ? new Uint32Array(bytes(m.idx)) : new Uint16Array(bytes(m.idx)), 1));
  g.computeBoundingSphere();
  return (cache[name] = g);
}

const NOISE = `
float gH(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gH(i), gH(i + vec3(1,0,0)), f.x), mix(gH(i + vec3(0,1,0)), gH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gH(i + vec3(0,0,1)), gH(i + vec3(1,0,1)), f.x), mix(gH(i + vec3(0,1,1)), gH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/** standard PBR + per-material procedural detail (colour and bump). `uni.uRed` blushes the surface (the nose). */
function detail(extra = {}, uni = { uRed: { value: 0 } }, fixedMid = null) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: fixedMid === null, roughness: 0.62, ...extra });
  m.userData.uni = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${fixedMid === null ? 'attribute float mid;' : ''} varying float vMid; varying vec3 vObj;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vMid = ${fixedMid === null ? 'mid' : fixedMid.toFixed(1)}; vObj = position;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vMid; varying vec3 vObj; uniform float uRed;\n${NOISE}
      float gDetail(vec3 p, float mid){
        if (mid < 0.5) return gN(p * 7.0) * 0.55 + gN(p * 2.4) * 0.45;                                        // skin: pores + blotches
        if (mid < 1.5) return (abs(sin(p.x * 17.0)) + abs(sin(p.y * 17.0)) + abs(sin(p.z * 17.0))) * 0.2 + gN(p * 4.0) * 0.5;   // woven cloth
        return gN(p * 5.0) * 0.6 + gN(p * 11.0) * 0.4;                                                         // leather grain
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n float gd = gDetail(vObj, vMid);\n diffuseColor.rgb *= 0.9 + 0.22 * gd;\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.035, 0.02) * (0.85 + 0.3 * gd), uRed);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor = vMid < 0.5 ? mix(0.48, 0.68, gd) - uRed * 0.12 : vMid < 1.5 ? 0.93 : 0.55;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float h = gDetail(vObj, vMid) * (vMid < 0.5 ? 0.075 : vMid < 1.5 ? 0.06 : 0.05) * ${S.toFixed(1)};
          float dhx = dFdx(h), dhy = dFdy(h); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2)); }`);
  };
  m.customProgramCacheKey = () => 'gorm' + fixedMid;
  return m;
}

const DEF = {
  px: 0, py: 0, pz: 0, yaw: 0, lie: 1, sit: 0, curl: 0,
  lsx: 0.42, lsz: 0.24, lel: -0.06, rsx: 0.42, rsz: 0.24, rel: -0.06, finger: 0,
  headX: 0, headY: 0, headZ: 0, mouth: 0.05, smile: 1, eyes: 0, brow: 0, red: 0, twitch: 0, snore: 1, sail: 0, scarf: 0, sick: 0, belt: 1,
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);

export function gormGiant({ keys = [] } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skinMat = detail(), add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const grp = (parent, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
  const std = (hex, rough = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, ...extra });
  const lidMat = detail({ color: 0x8cb64c }, { uRed: { value: 0 } }, 0), lipMat = std(0x4f6428, 0.5), dark = std(0x1a100b, 0.55), white = std(0xf6f1e2, 0.28),
    gold = std(0xd9a93c, 0.3, { metalness: 0.8 }), leather = detail({ color: 0x5c3a1c }, { uRed: { value: 0 } }, 2), thread = std(0xe6c58c, 0.8), tooth = std(0xefe6c6, 0.35), moss = std(0x4a5a20, 0.9);
  const ball = (r, sx = 1, sy = 1, sz = 1, seg = 40) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)).scale(sx, sy, sz);

  const hips = grp(body, 0, 12, 0), torso = grp(hips);
  const legs = [0, 1].map((i) => { const hip = grp(hips, (i ? 1 : -1) * 3.4, 0, 0); add(hip, geometry('leg' + i), skinMat); return hip; });
  add(torso, geometry('torso'), skinMat); add(torso, geometry('vest'), skinMat);
  // belt, buckle, buttons and the stitched edges of the vest
  const belt = grp(torso); const bt = add(belt, new THREE.TorusGeometry(1, 0.052, 14, 90).rotateX(Math.PI / 2), leather, 0, 2.3, 0.25); bt.scale.set(7.45, 8, 6.8);
  add(belt, new THREE.TorusGeometry(1.05, 0.3, 12, 4).rotateZ(Math.PI / 4).scale(1.3, 1, 0.8), gold, 0, 2.3, 7.1); add(belt, new THREE.BoxGeometry(0.22, 1.5, 0.3), gold, 0, 2.3, 7.35);
  const front = (x, y, g) => Math.max(...[[3.5, 7.1, 6.1, 6.45, 0.25], [8.7, 7.45, 6.0, 5.55, -0.1]].map(([cy, rx, ry, rz, cz]) => { const u = 1 - (x / (rx + g)) ** 2 - ((y - cy) / (ry + g)) ** 2; return u > 0 ? cz + (rz + g) * Math.sqrt(u) : -9; }));
  for (const sx of [-1, 1]) for (let i = 0; i < 20; i++) { const y = 3.6 + i * 0.42, x = sx * (2.25 + Math.max(0, y - 5) * 0.36); const st = add(torso, new THREE.CapsuleGeometry(0.07, 0.24, 3, 8), thread, x, y, front(x, y, 0.42)); st.rotation.z = sx * 0.95; }
  for (let i = 0; i < 4; i++) { const y = 4.2 + i * 1.7; add(torso, ball(0.34, 1, 1, 0.5, 16), dark, 0, y, front(0, y, 0.02) - 0.02); }
  // arms
  const arms = [0, 1].map((i) => {
    const s = i ? 1 : -1, sh = grp(torso, s * 8.3, 10.8, 0); add(sh, geometry('upper' + i), skinMat);
    const el = grp(sh, 0, -5.6, 0); add(el, geometry('fore' + i), skinMat);
    const idx = grp(el, s * -1.3, -6.8, 0.15); add(idx, geometry('index' + i), skinMat);
    return { sh, el, idx };
  });
  // head: the sculpted skull plus live eyes, lids, brows, mouth and nose
  const neck = grp(torso, 0, 13.0, 0.4), head = grp(neck); add(head, geometry('head'), skinMat);
  const C = [0, 5.2, 0.6], at = (x, y, z) => [C[0] + x, C[1] + y, C[2] + z];
  const eyes = [-1, 1].map((s) => {
    const g = grp(head, ...at(s * 2.2, 1.35, 4.02)); add(g, ball(1.3), white);
    const iris = grp(g, 0, 0, 1.17); add(iris, ball(0.66, 1, 1, 0.4, 28), std(0x8a5a1c, 0.25)); add(iris, ball(0.36, 1, 1, 0.4, 20), dark, 0, 0, 0.22); add(iris, ball(0.14, 1, 1, 1, 10), std(0xffffff, 0.2, { emissive: 0xffffff, emissiveIntensity: 0.6 }), -0.2, 0.24, 0.4);
    const upper = add(g, new THREE.SphereGeometry(1.4, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), lidMat), lower = add(g, new THREE.SphereGeometry(1.39, 40, 24, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), lidMat);
    const lash = add(g, new THREE.TorusGeometry(1.15, 0.1, 8, 40, Math.PI * 0.62).rotateZ(Math.PI * 1.19), dark, 0, 0.14, 0.88);
    return { g, iris, upper, lower, lash };
  });
  const brows = [-1, 1].map((s) => { const g = grp(head, ...at(s * 2.35, 3.15, 5.2)); for (let k = -2; k <= 2; k++) add(g, ball(0.5 - Math.abs(k) * 0.06, 1.25, 0.8, 0.9, 16), moss, k * 0.52, -Math.abs(k) * 0.1, -Math.abs(k) * 0.16); return g; });
  const mouth = grp(head, ...at(0, -3.1, 4.55));
  const hole = add(mouth, ball(1, 1, 1, 0.55), std(0x35100c, 0.85), 0, 0, -0.2), tongue = add(mouth, ball(0.75, 1.5, 0.45, 0.7, 24), std(0xc25a55, 0.45), 0, -0.6, 0.0);
  const curve = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 12, false);
  const lipUp = add(mouth, curve([[-2.7, 1.1, -0.15], [-1.7, 0.2, 0.6], [0, -0.18, 0.88], [1.7, 0.2, 0.6], [2.7, 1.1, -0.15]], 0.14), lipMat);
  const lipDown = add(mouth, curve([[-2.3, 0.0, -0.2], [-1.2, -0.45, 0.4], [0, -0.55, 0.6], [1.2, -0.45, 0.4], [2.3, 0.0, -0.2]], 0.42), detail({ color: 0x86ad48 }, { uRed: { value: 0 } }, 0));
  const teeth = grp(mouth); for (let k = -3; k <= 3; k++) add(teeth, new THREE.BoxGeometry(0.46, 0.55, 0.3), tooth, k * 0.52, -0.12, 0.24 - Math.abs(k) * 0.07);
  const tusks = [-1, 1].map((s) => { const t = add(mouth, new THREE.ConeGeometry(0.46, 1.6, 20), tooth, s * 1.65, 0.45, 0.5); t.rotation.z = -s * 0.14; return t; });
  const noseUni = { uRed: { value: 0 } }, nose = grp(head, ...at(0, -0.15, 5.05)); add(nose, geometry('nose'), detail({}, noseUni));
  const sprout = grp(head, ...at(0.35, 5.95, -0.2)); add(sprout, new THREE.CylinderGeometry(0.13, 0.22, 2.6, 10), std(0x7a5a30, 0.8), 0, 1.1, 0);
  for (const s of [-1, 1]) { const lf = add(sprout, ball(1.05, 1.35, 0.14, 0.72, 28), std(0x6fd03a, 0.5), s * 1.3, 2.45 + s * 0.2, 0); lf.rotation.z = s * 0.36; add(sprout, new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6).rotateZ(Math.PI / 2), std(0x3f8a22, 0.6), s * 1.25, 2.6 + s * 0.2, 0).rotation.z = s * 0.36; }
  const capM = std(0xd8322a, 0.4), stemW = std(0xf2ead6, 0.7);
  [[-2.5, 4.85, 2.7, 1.15, 0.38], [-3.8, 3.9, 2.0, 0.78, 0.62], [2.9, 4.7, 2.3, 0.95, -0.45]].forEach(([x, y, z, k, tilt]) => {
    const m = grp(head, ...at(x, y, z)); m.rotation.z = tilt; m.scale.setScalar(k);
    add(m, new THREE.CylinderGeometry(0.28, 0.42, 1.4, 14), stemW, 0, 0.6, 0);
    add(m, new THREE.SphereGeometry(1.05, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), capM, 0, 1.1, 0).scale.y = 0.8;
    add(m, new THREE.CircleGeometry(1.04, 24).rotateX(Math.PI / 2), stemW, 0, 1.12, 0);
    for (let i = 0; i < 7; i++) { const a = i * 0.9, ph = 0.35 + (i % 3) * 0.33; add(m, ball(0.14, 1, 0.5, 1, 8), stemW, Math.sin(ph) * Math.cos(a) * 1.05, 1.1 + Math.cos(ph) * 0.84, Math.sin(ph) * Math.sin(a) * 1.05); }
  });
  // the sick ogre's scarf and the windmill sail he wraps himself in
  const scarf = grp(neck, 0, 0.5, 0.3);
  [0xd8473a, 0xf2c14a, 0x3a7bd0].forEach((c, k) => { const t = add(scarf, new THREE.TorusGeometry(4.35 - k * 0.15, 0.7, 18, 90).rotateX(Math.PI / 2), detail({ color: c }, { uRed: { value: 0 } }, 1), 0, k * 0.85, 0); t.scale.z = 1.04; });
  const sail = grp(torso), cloth = detail({ color: 0xece2c6, side: THREE.DoubleSide }, { uRed: { value: 0 } }, 1);
  const sg = new THREE.SphereGeometry(1, 64, 30, Math.PI / 2 + 0.55, Math.PI * 2 - 1.1, 0.55, 1.75); add(sail, sg, cloth, 0, 6.2, 0).scale.set(9.2, 8.2, 8.0);

  const tracks = {}; const K = [...keys].sort((a, b) => a[0] - b[0]);
  for (const k of Object.keys(DEF)) { const tr = [[-99, DEF[k]]]; for (const [t, o] of K) if (o[k] !== undefined) tr.push([t, o[k]]); tracks[k] = tr; }
  const val = (k, t) => { const tr = tracks[k]; let i = 0; while (i + 1 < tr.length && tr[i + 1][0] <= t) i++; if (i + 1 >= tr.length) return tr[i][1]; const [t0, a] = tr[i], [t1, b] = tr[i + 1]; const from = Math.max(t0, t1 - Math.min(1.1, t1 - t0)); return a + (b - a) * smooth(clamp01((t - from) / Math.max(1e-3, t1 - from))); };
  root.userData.breath = 0;
  root.userData.tick = (t) => {
    const P = {}; for (const k in DEF) P[k] = val(k, t);
    // a slow, heavy snore: in over 40 %, a longer sigh out
    const cyc = ((t + 0.4) / 3.6) % 1, br = (cyc < 0.42 ? smooth(cyc / 0.42) : 1 - smooth((cyc - 0.42) / 0.58)) * 2 - 1;
    root.userData.breath = br * P.snore;
    root.position.set(P.px, P.py, P.pz); root.rotation.y = P.yaw;
    body.rotation.x = -P.lie * Math.PI / 2; body.position.set(0, P.lie * LIE.y, P.lie * LIE.z);
    torso.rotation.x = P.sit * 1.38; torso.scale.set(1 + br * 0.008 * P.snore, 1 + br * 0.006, 1 + br * 0.022 * P.snore);
    legs.forEach((l, i) => { l.rotation.x = 0.27 * P.lie * (1 - P.sit * 0.6) - P.curl; l.rotation.z = (i ? 1 : -1) * 0.04; });
    const A = [[P.lsx, -P.lsz, P.lel], [P.rsx, P.rsz, P.rel]];
    arms.forEach((a, i) => { const [x, z, e] = A[i]; a.sh.rotation.set(x + br * 0.01, 0, z); a.el.rotation.x = e; a.idx.rotation.x = i ? -P.finger : 0; });
    neck.rotation.set(P.headX + br * 0.012 * P.snore, P.headY, P.headZ);
    const blink = ((t + 0.6) % 3.7) < 0.14 ? 0 : 1, open = P.eyes * blink;
    eyes.forEach((e, i) => {
      const o = Math.min(1, open);
      e.upper.rotation.x = 0.5 * Math.PI - o * 0.78 * Math.PI; e.lower.rotation.x = -(o) * 0.32 * Math.PI;
      e.iris.visible = o > 0.2; e.lash.visible = o < 0.12; e.g.scale.setScalar(1 + Math.max(0, open - 1) * 0.3);
      e.iris.position.set(Math.sin(t * 0.8) * 0.07, Math.sin(t * 1.3) * 0.03, 1.17);
    });
    brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = s * P.brow * 0.45; b.position.y = C[1] + 3.15 + Math.abs(P.brow) * 0.22 + Math.max(0, P.eyes - 1) * 0.9; });
    const mo = Math.max(0, P.mouth + (P.snore > 0.5 ? Math.max(0, br) * 0.1 : 0));
    hole.visible = mo > 0.12; hole.scale.set(1.9 + mo * 0.55, 0.1 + mo * 1.75, 1); hole.position.y = -mo * 1.0;
    tongue.visible = teeth.visible = mo > 0.3; tongue.position.y = -0.3 - mo * 2.1; teeth.position.y = mo * 0.45;
    lipUp.position.y = mo * 0.55; lipUp.scale.y = P.smile < 1 ? Math.max(-0.35, P.smile) : 1 + (P.smile - 1) * 1.6; lipUp.scale.x = P.smile < 0.4 ? 0.8 : 1; lipDown.visible = mo > 0.12; lipDown.position.y = -mo * 2.25; lipDown.scale.y = 0.6 + mo * 0.9;
    tusks.forEach((q) => { q.position.y = 0.45 - mo * 2.3; });
    noseUni.uRed.value = clamp01(P.red) * 0.97;
    const tw = P.twitch * Math.sin(t * 36); nose.rotation.z = tw * 0.1; nose.position.x = C[0] + tw * 0.2; nose.scale.setScalar(0.84 + P.red * 0.08 + Math.abs(tw) * 0.05);
    sprout.rotation.z = Math.sin(t * 1.9) * 0.07; sprout.rotation.x = -P.mouth * 0.45 + br * 0.05;
    sail.visible = P.sail > 0.5; scarf.visible = P.scarf > 0.5; belt.visible = P.belt > 0.5;
    if (P.sick) neck.rotation.z += Math.sin(t * 11) * 0.006;
  };
  root.scale.setScalar(S); root.userData.tick(0);
  return root;
}
