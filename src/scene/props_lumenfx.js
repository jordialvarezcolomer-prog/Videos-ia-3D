/**
 * LUMEN FX PROPS – light, shadow and sky effects of the Lumengarde story (all original; re-exported from props.js).
 *  starDome      a field of stars that a wave of darkness snuffs out (snuff*) and a wave of light relights (relight*)
 *  aurora        slow curtains of green / teal / violet light
 *  fogLayer      soft drifting fog sheet (horizontal or upright) – stack several for volumetric depth
 *  lightBeam     additive beam of light between two points, envelope start→end, with a flare at the target
 *  lumenShield    fresnel hemisphere with a faint hex lattice and ripples where it is hit (see-through at the centre)
 *  lightSpirit   a whale of light (loft + travelling wave + FRESNEL rim shader) that swims along a keyed path
 *  debris        rocks thrown outwards by an impact (analytic ballistics, deterministic)
 *  umbra         the shadow mass: a dark vortex with tendrils that feeds on the stars
 *  starFragment  a fallen shard of starlight;  lanternRod  the apprentice's rod with a glowing crystal
 *  motes         drifting dust / spores / fireflies (Points)
 * Times are LOCAL scene seconds (the episode builder converts {__abs}).
 */
import * as THREE from 'three';
import { M, mesh, rbox, smooth, clamp01, rng, glowSprite, glowTexture, cv, noise2, fbm } from './lumen_common.js';

const ADD = THREE.AdditiveBlending;
const ramp = (t, a, b) => (isFinite(a) ? clamp01((t - a) / (isFinite(b) ? Math.max(0.01, b - a) : 1)) : 0);
const env = (t, a, b, rise = 0.2, fall = 0.3) => (t < a - 1e-6 || t > b + fall ? 0 : smooth(clamp01((t - a) / rise)) * (1 - smooth(clamp01((t - b) / fall))));

// ─────────────────────────────── STARS ───────────────────────────────
export function starDome({ count = 1500, radius = 430, seed = 7, size = 2.4, snuffAt = Infinity, snuffEnd = Infinity, relightAt = Infinity, relightEnd = Infinity, origin = [0, 0.2, -1], minY = 0.02, tint = 0xdfeaff, flat = null } = {}) {
  const R = rng(seed), pos = [], sz = [], ph = [], ord = [], col = [];
  const o = new THREE.Vector3(...origin).normalize(), c = new THREE.Color(tint), warm = new THREE.Color(0xffe6b0), cool = new THREE.Color(0xa8c8ff);
  for (let i = 0; i < count; i++) {
    let y = minY + (1 - minY) * Math.pow(R(), 0.8), a = R() * 6.2832, r = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (flat) { const px = flat.cx + (R() - 0.5) * flat.w, pz = flat.cz + (R() - 0.5) * flat.d; pos.push(px, flat.y, pz); ord.push(Math.min(1, Math.hypot(px - flat.ox, pz - flat.oz) / flat.max)); }
    else { pos.push(d.x * radius, d.y * radius, d.z * radius); ord.push(Math.min(1, Math.acos(THREE.MathUtils.clamp(d.dot(o), -1, 1)) / Math.PI * 1.04)); }
    sz.push(0.6 + Math.pow(R(), 4) * 2.4); ph.push(R() * 6.28);
    const k = R(); const cc = c.clone().lerp(k < 0.3 ? warm : cool, R() * 0.6); col.push(cc.r, cc.g, cc.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.Float32BufferAttribute(sz, 1));
  geo.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1)); geo.setAttribute('ord', new THREE.Float32BufferAttribute(ord, 1)); geo.setAttribute('col', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, fog: false,
    uniforms: { uT: { value: 0 }, uS: { value: 0 }, uR: { value: 0 }, uPx: { value: size }, uBrightness: { value: 1 } },
    vertexShader: `attribute float size; attribute float ph; attribute float ord; attribute vec3 col; uniform float uT, uS, uR, uPx; varying float vA; varying vec3 vC;
      void main(){ float dim = smoothstep(ord - 0.06, ord, uS * 1.1); float relit = smoothstep(1.0 - ord - 0.06, 1.0 - ord, uR * 1.1);
        float vis = (1.0 - dim) + dim * relit; float tw = 0.75 + 0.25 * sin(uT * (1.5 + ph) + ph * 9.0);
        vA = vis * tw; vC = col; gl_PointSize = size * uPx * (0.55 + 0.45 * vis); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float vA; varying vec3 vC; uniform float uBrightness; void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); float a = smoothstep(0.5, 0.0, d); a = a * a * 1.6 + smoothstep(0.12, 0.0, d); gl_FragColor = vec4(vC * a * vA * uBrightness, a * vA); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = -0.5;
  const g = new THREE.Group(); g.add(pts);
  pts.onBeforeRender = (renderer, scene, camera) => { if (!flat) pts.position.copy(camera.position); const h = renderer.getDrawingBufferSize(new THREE.Vector2()).y; mat.uniforms.uPx.value = size * h / 1024; };
  g.userData.cfg = (o = {}) => { if (o.snuffAt !== undefined) snuffAt = o.snuffAt; if (o.snuffEnd !== undefined) snuffEnd = o.snuffEnd; if (o.relightAt !== undefined) relightAt = o.relightAt; if (o.relightEnd !== undefined) relightEnd = o.relightEnd; };
  g.userData.tick = (t) => { const u = mat.uniforms; u.uT.value = t; u.uS.value = ramp(t, snuffAt, snuffEnd); u.uR.value = ramp(t, relightAt, relightEnd); };
  g.userData.tick(0);
  return g;
}

export function aurora({ width = 700, height = 150, color = [0x2cff9a, 0x1fd0c8, 0x8a5cff], seed = 3, strength = 0.55, bend = 0.5 } = {}) {
  const g = new THREE.Group();
  color.forEach((c, i) => {
    const geo = new THREE.PlaneGeometry(width, height, 80, 12);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, fog: false,
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(c) }, uK: { value: strength * (1 - i * 0.18) }, uSeed: { value: seed + i * 3.1 } },
      vertexShader: `uniform float uT, uSeed; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x * 0.012 + uT * 0.25 + uSeed) * 60.0 + sin(p.x * 0.031 - uT * 0.4) * 18.0; p.y += sin(p.x * 0.02 + uT * 0.3 + uSeed) * 10.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform vec3 uC; uniform float uK, uT, uSeed; varying vec2 vUv;
        float h(float x){ return fract(sin(x * 91.3 + uSeed) * 43758.5); }
        void main(){ float rays = 0.55 + 0.45 * sin(vUv.x * 170.0 + sin(vUv.x * 23.0 + uT * 0.5) * 3.0) * sin(vUv.x * 61.0 - uT * 0.7);
          float fall = pow(1.0 - vUv.y, 1.7) * smoothstep(0.0, 0.12, vUv.y); float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
          float band = 0.6 + 0.4 * sin(vUv.x * 6.0 + uT * 0.15 + uSeed); gl_FragColor = vec4(uC * rays * fall * edge * band * uK, 1.0); }`,
    });
    const m = new THREE.Mesh(geo, mat); m.position.set(0, 0, -i * 40); m.rotation.y = 0; m.frustumCulled = false; m.renderOrder = -0.4; g.add(m);
  });
  g.userData.tick = (t) => g.children.forEach((m) => { m.material.uniforms.uT.value = t; });
  return g;
}

// ─────────────────────────────── FOG ───────────────────────────────
let _fogTex;
const fogTex = () => _fogTex || (_fogTex = (() => {
  const n = noise2(5), S = 256;
  return cv(S, S, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w, v = j / h; // tileable via mirrored coords
    const a = fbm(n, (Math.abs(u - 0.5) * 2) * 5, (Math.abs(v - 0.5) * 2) * 5, 5), e = Math.min(1, Math.sin(u * Math.PI) * 2.4) * Math.min(1, Math.sin(v * Math.PI) * 2.4);
    const k = Math.max(0, (a - 0.28) * 1.9) * e; const q = (j * w + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = Math.min(255, k * 255); }
    x.putImageData(im, 0, 0); });
})());
export function fogLayer({ w = 200, d = 200, color = 0xcfe4ff, opacity = 0.4, speed = 0.01, seed = 1, vertical = false, tile = 1.2 } = {}) {
  const t = fogTex().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(tile, tile * (vertical ? d / w : 1)); t.offset.set(seed * 0.37, seed * 0.61); t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  if (!vertical) m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.frustumCulled = false;
  const g = new THREE.Group(); g.add(m);
  g.userData.tick = (tt) => { t.offset.x = seed * 0.37 + tt * speed; t.offset.y = seed * 0.61 + tt * speed * 0.4; };
  return g;
}

// ─────────────────────────────── BEAMS & SHIELD ───────────────────────────────
const beamMat = (color, power, flow = 1) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, fog: false, toneMapped: false,
  uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 0 }, uT: { value: 0 }, uP: { value: power }, uF: { value: flow } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uC; uniform float uA, uT, uP, uF; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
    void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), uP); float band = 0.78 + 0.22 * sin(vUv.y * 40.0 * uF - uT * 22.0) * sin(vUv.y * 13.0 + uT * 9.0); gl_FragColor = vec4(uC * f * band * uA, 1.0); }`,
});

/** cylinder from a to b (radius r) – the geometry is built along +Y, then oriented */
function between(obj, a, b) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); obj.position.copy(A).addScaledVector(d, 0.5); obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return L; }

export function lightBeam({ from = [0, 3, 0], to = [0, 3, 20], radius = 0.45, color = 0x9fe8ff, core = 0xe8fbff, start = 0, end = 1e9, rise = 0.18, fall = 0.3, strength = 0.9, flare = true, jitter = 0.04, grow = 0 } = {}) {
  const g = new THREE.Group(), outer = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), beamMat(color, 1.2)), inner = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), beamMat(core, 1.8, 1.6));
  [outer, inner].forEach((m) => { m.frustumCulled = false; m.renderOrder = 5; g.add(m); });
  const L = between(outer, from, to); between(inner, from, to);
  const fl = flare ? glowSprite(color, radius * 6, 0.6) : null, fl0 = flare ? glowSprite(core, radius * 3.5, 0.5) : null;
  if (fl) { fl.position.set(...to); fl0.position.set(...from); g.add(fl, fl0); }
  g.userData.tick = (t) => {
    const a = env(t, start, end, rise, fall) * strength, vis = a > 0.001; g.visible = vis; if (!vis) return;
    const reach = grow ? smooth(clamp01((t - start) / grow)) : 1, fl_ = 1 + Math.sin(t * 61) * jitter + Math.sin(t * 23) * jitter;
    for (const [m, k, c] of [[outer, 1, color], [inner, 0.34, core]]) { m.scale.set(radius * k * fl_ * (1.4 - 0.4 * (1 - a)), L * reach, radius * k * fl_ * (1.4 - 0.4 * (1 - a))); m.material.uniforms.uA.value = a * (k === 1 ? 0.55 : 0.8); m.material.uniforms.uT.value = t; }
    // re-seat the cylinders so growing beams stay attached at `from`
    const A = new THREE.Vector3(...from), B = new THREE.Vector3(...to), d = B.clone().sub(A);
    for (const m of [outer, inner]) m.position.copy(A).addScaledVector(d, 0.5 * reach);
    if (fl) { fl.position.copy(A).addScaledVector(d, reach); fl.material.opacity = a * 0.55; fl0.material.opacity = a * 0.45; fl.scale.setScalar(radius * (5.5 + Math.sin(t * 40) * 0.8)); }
  };
  g.userData.tick(-9);
  return g;
}

/** a lighthouse beam: long soft cone that sweeps around; for the castle towers (visible volumetric shafts) */
export function sweepBeam({ length = 260, spread = 5, color = 0xcffff0, speed = 0.35, phase = 0, strength = 0.5, tilt = 0.06, wobble = 0 } = {}) {
  const geo = new THREE.ConeGeometry(spread, length, 24, 1, true); geo.translate(0, -length / 2, 0); geo.rotateX(Math.PI / 2); // apex at origin, opening towards +Z
  geo.rotateX(0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, fog: false, toneMapped: false,
    uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: strength }, uL: { value: length } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vZ; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vZ = abs(position.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uA, uL; varying vec3 vN; varying vec3 vV; varying float vZ; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fade = (1.0 - smoothstep(0.0, 1.0, vZ / uL)) * smoothstep(0.0, 0.05, vZ / uL); gl_FragColor = vec4(uC * f * fade * uA, 1.0); }`,
  });
  const cone = new THREE.Mesh(geo, mat); cone.frustumCulled = false; cone.renderOrder = 4;
  const g = new THREE.Group(); g.add(cone);
  g.userData.tick = (t) => { g.rotation.y = phase + t * speed; g.rotation.x = tilt + Math.sin(t * 0.7 + phase) * wobble; };
  g.userData.tick(0);
  return g;
}

export function lumenShield({ radius = 14, color = 0x8fe6ff, start = 0, end = 1e9, grow = 0.7, fall = 0.6, ripples = [], strength = 1, rim = 2.6, hexes = 14 } = {}) {
  const geo = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  const rp = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, -9));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, fog: false, toneMapped: false,
    uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 0 }, uT: { value: 0 }, uRim: { value: rim }, uHex: { value: hexes }, uRip: { value: rp } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uA, uT, uRim, uHex; uniform vec4 uRip[4]; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uRim);
        vec2 q = vec2(atan(vP.z, vP.x) * uHex / 3.14159, vP.y * uHex * 1.1); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 c = abs(fract(q) - 0.5); float hexl = smoothstep(0.43, 0.5, max(c.x * 1.1, c.y)) ;
        float rip = 0.0; for (int i = 0; i < 4; i++) { vec4 r = uRip[i]; float age = uT - r.w; if (age > 0.0 && age < 1.6) { float d = distance(vP, r.xyz); float ring = exp(-pow((d - age * 1.6) * 5.0, 2.0)); rip += ring * (1.0 - age / 1.6) * 1.6; } }
        float a = f * 0.9 + hexl * (0.16 + f * 0.5) + rip * 0.55 + 0.03; gl_FragColor = vec4(uC * a * uA, 1.0); }`,
  });
  const dome = new THREE.Mesh(geo, mat); dome.frustumCulled = false; dome.renderOrder = 6;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: ADD, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
  const g = new THREE.Group(); g.add(dome, ring);
  g.userData.tick = (t) => {
    const a = env(t, start, end, grow, fall) * strength; g.visible = a > 0.001; if (!g.visible) return;
    const s = radius * (0.55 + 0.45 * smooth(clamp01((t - start) / grow))); dome.scale.setScalar(s); ring.scale.setScalar(s);
    mat.uniforms.uA.value = a; mat.uniforms.uT.value = t; ring.material.opacity = a * 0.7;
    ripples.slice(0, 4).forEach((r, i) => rp[i].set(r.at[0] / s, r.at[1] / s, r.at[2] / s, r.t)); // local, unit-sphere coordinates
  };
  g.userData.tick(-9);
  return g;
}

// ─────────────────────────────── LIGHT WHALE ───────────────────────────────
function whaleGeometry(len = 22, segs = 40, ring = 14) {
  const pos = [], idx = [], uv = [];
  const prof = (u) => { // radius profile along the body (0 = nose, 1 = tail tip)
    const nose = Math.sqrt(Math.min(1, u / 0.12)), tail = Math.pow(1 - u, 0.9);
    return (0.06 + 0.94 * Math.sin(Math.min(1, u * 1.18) * Math.PI * 0.5)) * nose * Math.min(1, tail * 1.6) * (1 - 0.35 * u);
  };
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, z = (0.5 - u) * len, r = prof(u) * len * 0.12;
    for (let j = 0; j <= ring; j++) { const a = (j / ring) * Math.PI * 2; pos.push(Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.9 - (u < 0.5 ? r * 0.06 : 0), z); uv.push(u, j / ring); }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
function finGeometry(len, wid, sweep = 0.6) { // flat swept fin in the XZ plane, root at the origin
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(wid * 0.5, -len * 0.1, wid, -len * sweep); s.quadraticCurveTo(wid * 0.45, -len * 0.45, 0, -len * 0.42); s.closePath();
  const g = new THREE.ShapeGeometry(s, 10); g.rotateX(-Math.PI / 2); return g;
}
export function lightSpirit({ length = 22, color = 0x7fd8ff, rimColor = 0xe9fbff, deep = 0x2a6bff, path = [[0, 0, 4, 0], [10, 0, 4, 0]], start = 0, end = 1e9, rise = 0.8, fall = 0.8, strength = 1, wave = 0.9, speed = 1.6 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, fog: false, toneMapped: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color(color) }, uR: { value: new THREE.Color(rimColor) }, uD: { value: new THREE.Color(deep) }, uW: { value: wave }, uS: { value: speed }, uLen: { value: length } },
    vertexShader: `uniform float uT, uW, uS, uLen; varying vec3 vN; varying vec3 vV; varying vec3 vO; varying float vU;
      void main(){ vec3 p = position; float u = clamp(0.5 - p.z / uLen, 0.0, 1.0); vU = u; float amp = uW * (0.05 + u * u * 2.1); p.x += sin(u * 7.0 - uT * uS * 3.0) * amp * uLen * 0.06; p.y += sin(u * 5.0 - uT * uS * 3.0 + 1.3) * amp * uLen * 0.035; vO = position;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uA; uniform vec3 uC, uR, uD; varying vec3 vN; varying vec3 vV; varying vec3 vO; varying float vU;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.3); vec3 q = floor(vO * 1.8); float st = step(0.965, h(q)) * (0.6 + 0.4 * sin(uT * 3.0 + h(q) * 20.0));
        float vein = 0.5 + 0.5 * sin(vU * 40.0 - uT * 2.0 + vO.x * 1.5); vec3 col = mix(uD, uC, 0.35 + 0.35 * vein) * 0.55 + uR * f * 1.25 + vec3(st) * 0.9;
        float a = (0.22 + f * 0.95) * uA * (1.0 - 0.45 * vU); gl_FragColor = vec4(col * a, 1.0); }`,
  });
  const bodyMesh = new THREE.Mesh(whaleGeometry(length), mat); bodyMesh.frustumCulled = false; bodyMesh.renderOrder = 7; body.add(bodyMesh);
  const fins = [];
  for (const s of [-1, 1]) { const f = new THREE.Mesh(finGeometry(length * 0.3, length * 0.2, 0.9), mat); f.position.set(s * length * 0.08, -length * 0.03, length * 0.12); f.scale.x = s; f.rotation.z = s * -0.25; f.frustumCulled = false; f.renderOrder = 7; body.add(f); fins.push([f, s]); }
  const tail = new THREE.Group(); tail.position.z = -length * 0.5; body.add(tail);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(finGeometry(length * 0.34, length * 0.27, 0.8), mat); f.rotation.y = Math.PI; f.scale.x = s; f.position.z = length * 0.07; f.frustumCulled = false; f.renderOrder = 7; tail.add(f); }
  // trail of motes (analytic: samples of the path a few instants back)
  const N = 90, tp = new Float32Array(N * 3), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  const trail = new THREE.Points(tg, new THREE.PointsMaterial({ color: rimColor, size: 0.9, transparent: true, opacity: 0.8, blending: ADD, depthWrite: false, sizeAttenuation: true, fog: false, toneMapped: false })); trail.frustumCulled = false; trail.renderOrder = 7;
  const halo = glowSprite(color, length * 1.2, 0.18); body.add(halo);
  const trk = [0, 1, 2].map((i) => path.map((k) => k[i + 1])), kt = path.map((k) => k[0]);
  const at = (t, out) => { const T = Math.min(Math.max(t, kt[0]), kt[kt.length - 1]); let i = 0; while (i < kt.length - 2 && T > kt[i + 1]) i++; const u = (T - kt[i]) / (kt[i + 1] - kt[i] || 1), p = (a) => trk[a]; const cr = (a, k) => { const p0 = trk[a][Math.max(0, i - 1)], p1 = trk[a][i], p2 = trk[a][i + 1], p3 = trk[a][Math.min(kt.length - 1, i + 2)]; return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u); }; return out.set(cr(0), cr(1), cr(2)); };
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), tmp = new THREE.Vector3();
  g.add(trail);
  g.userData.tick = (t) => {
    const a = env(t, start, end, rise, fall) * strength; g.visible = a > 0.001; if (!g.visible) return;
    at(t, P0); at(t + 0.12, P1); tmp.copy(P1).sub(P0); if (tmp.lengthSq() < 1e-6) tmp.set(0, 0, 1);
    body.position.copy(P0); body.lookAt(P0.clone().add(tmp)); body.rotateZ(Math.sin(t * 0.8) * 0.12);
    mat.uniforms.uT.value = t; mat.uniforms.uA.value = a; halo.material.opacity = 0.16 * a;
    fins.forEach(([f, s]) => { f.rotation.z = s * (-0.25 - Math.sin(t * speed * 2.2 + s) * 0.25); }); tail.rotation.x = Math.sin(t * speed * 3 - 1.2) * 0.35 * wave;
    for (let i = 0; i < N; i++) { at(t - 0.05 - i * 0.07, tmp); const n = Math.sin(i * 12.9 + t) * 0.5; tp[i * 3] = tmp.x + Math.sin(i * 3.1) * 1.4 + n * 0.4; tp[i * 3 + 1] = tmp.y + Math.cos(i * 2.3) * 1.4 - i * 0.012; tp[i * 3 + 2] = tmp.z + Math.cos(i * 4.7) * 1.4 + n * 0.4; }
    tg.attributes.position.needsUpdate = true; trail.material.opacity = 0.8 * a;
    body.updateMatrixWorld();
  };
  g.userData.tick(-9);
  return g;
}

// ─────────────────────────────── DEBRIS / SHARDS ───────────────────────────────
export function debris({ center = [0, 0, 0], count = 40, spread = 14, up = 12, start = 0, size = 0.7, seed = 4, color = 0x6b6a74, glow = 0, life = 3.2, ground = 0 } = {}) {
  const R = rng(seed), geo = new THREE.DodecahedronGeometry(1, 0), mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, emissive: glow ? color : 0x000000, emissiveIntensity: glow });
  const im = new THREE.InstancedMesh(geo, mat, count); im.castShadow = true; im.frustumCulled = false;
  const it = Array.from({ length: count }, () => { const a = R() * 6.28, sp = (0.25 + R() * 0.75) * spread; return { v: [Math.cos(a) * sp, up * (0.4 + R() * 0.8), Math.sin(a) * sp], s: size * (0.35 + R() * 1.1), w: [R() * 5, R() * 5, R() * 5], o: [(R() - 0.5) * 3, 0, (R() - 0.5) * 3] }; });
  const d = new THREE.Object3D(), G = 20;
  im.userData = {};
  const g = new THREE.Group(); g.add(im);
  g.userData.tick = (t) => {
    const u = t - start; im.visible = u >= 0;
    if (u < 0) return;
    it.forEach((p, i) => { let y = center[1] + p.v[1] * u - 0.5 * G * u * u, vy = p.v[1] - G * u, xx = center[0] + p.o[0] + p.v[0] * Math.min(u, life), zz = center[2] + p.o[2] + p.v[2] * Math.min(u, life); if (y < ground + p.s * 0.6) y = ground + p.s * 0.6;
      d.position.set(xx, y, zz); d.rotation.set(p.w[0] * u, p.w[1] * u, p.w[2] * u); d.scale.setScalar(p.s * (u > life + 1.2 ? Math.max(0, 1 - (u - life - 1.2)) : 1)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(-1);
  return g;
}

// ─────────────────────────────── THE SHADOW ───────────────────────────────
export function umbra({ size = 14, start = -1, grow = 3, seed = 2, tendrils = 14, rim = 0x9a6bff, dark = 0x04030a, reach = 1.0, hover = 0, endAt = Infinity, endDur = 1.4 } = {}) {
  const R = rng(seed), g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const mk = (extra = '') => new THREE.ShaderMaterial({
    fog: false, toneMapped: true, transparent: false,
    uniforms: { uT: { value: 0 }, uD: { value: new THREE.Color(dark) }, uR: { value: new THREE.Color(rim) }, uRim: { value: 1 } },
    vertexShader: `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP; ${extra}
      void main(){ vec3 p = position; ${extra ? 'p = bend(p);' : 'p += normal * (sin(p.y * 1.7 + uT * 1.3) * 0.18 + sin(p.x * 2.3 - uT * 1.7 + p.z) * 0.14);'} vP = p; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uD, uR; uniform float uT, uRim; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6); float cr = 0.5 + 0.5 * sin(vP.y * 5.0 + vP.x * 3.0 - uT * 2.0); vec3 c = uD + uR * (f * 0.95 * uRim + f * f * cr * 0.5); gl_FragColor = vec4(c, 1.0); }`,
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(size * 0.5, 4), mk()); core.frustumCulled = false; root.add(core);
  const bend = `vec3 bend(vec3 p){ float h = max(0.0, position.y); float a = h * 0.9; p.x += sin(h * 1.1 - uT * 2.4 + p.z * 0.4) * 0.55 * h * 0.5; p.z += cos(h * 0.9 - uT * 1.9) * 0.45 * h * 0.5; return p; }`;
  const tms = [];
  for (let i = 0; i < tendrils; i++) {
    const L = size * (0.9 + R() * 1.5) * reach, r0 = size * (0.07 + R() * 0.07), geo = new THREE.ConeGeometry(r0, L, 10, 22, true); geo.translate(0, L / 2, 0);
    const m = mk(bend); const t = new THREE.Mesh(geo, m); t.frustumCulled = false; const a = R() * 6.283, e = (R() * 0.9 - 0.15) * Math.PI;
    t.position.set(Math.cos(a) * size * 0.35, (R() - 0.3) * size * 0.4, Math.sin(a) * size * 0.35); t.rotation.set(Math.sin(a) * (0.5 + R()) * 1.1, 0, -Math.cos(a) * (0.5 + R()) * 1.1 - 0.2 + e * 0.2); t.userData.ph = R() * 6;
    root.add(t); tms.push(t);
  }
  const aura = glowSprite(rim, size * 4.6, 0.0); aura.material.blending = THREE.NormalBlending; aura.material.color.set(dark); aura.material.opacity = 0.55; root.add(aura);
  g.userData.tick = (t) => {
    const k = smooth(clamp01((t - start) / grow)) * (1 - smooth(clamp01((t - endAt) / endDur))); g.visible = k > 0.001; if (!g.visible) return;
    root.scale.setScalar(k); root.position.y = hover + Math.sin(t * 0.9) * size * 0.04; core.rotation.y = t * 0.2;
    for (const m of [core, ...tms]) m.material.uniforms.uT.value = t;
    tms.forEach((m, i) => { m.rotation.z += Math.sin(t * 1.1 + m.userData.ph) * 0.0015; });
  };
  g.userData.tick(-9);
  return g;
}

export function starFragment({ size = 1.2, color = 0xbff4ff, start = -1e9, intensity = 40, dimAt = Infinity, dimEnd = Infinity } = {}) {
  const g = new THREE.Group(), geo = new THREE.OctahedronGeometry(size, 0); geo.scale(0.6, 1.5, 0.6);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe8fbff, emissive: color, emissiveIntensity: 2.2, roughness: 0.15, metalness: 0.2, flatShading: true })); g.add(m);
  const gl = glowSprite(color, size * 9, 0.7); g.add(gl); const L = new THREE.PointLight(color, intensity, size * 30, 1.6); g.add(L);
  g.userData.tick = (t) => { m.rotation.y = t * 0.8; m.position.y = Math.sin(t * 1.4) * 0.12 * size; const dim = 1 - smooth(ramp(t, dimAt, dimEnd)), f = (0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1)) * (dim < 1 ? dim * (0.6 + 0.4 * Math.sin(t * 31)) : 1); gl.material.opacity = 0.7 * f; L.intensity = intensity * f; m.material.emissiveIntensity = 2.2 * Math.max(0.03, dim); g.visible = t >= start; };
  return g;
}

/** the apprentice's lantern rod (held in the hand): wooden handle, brass cage, glowing crystal; charge ramps up the glow */
export function lanternRod({ length = 3.2, color = 0xffe6a0, glow = 1, chargeAt = Infinity, chargeEnd = Infinity, light = true } = {}) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  inner.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, length, 10), M(0x5a3a1c, 0.5, { surface: 'wood' }), 0, length / 2, 0));
  inner.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 10), M(0xd9a93a, 0.3, { metalness: 0.7 }), 0, 0.55, 0));
  const cage = new THREE.Group(); cage.position.y = length; inner.add(cage);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: color, emissiveIntensity: 1.6, roughness: 0.1 })); crystal.scale.y = 1.5; cage.add(crystal);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, bar = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 5), M(0xd9a93a, 0.3, { metalness: 0.7 }), Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); cage.add(bar); }
  cage.add(mesh(new THREE.TorusGeometry(0.3, 0.035, 5, 14), M(0xd9a93a, 0.3, { metalness: 0.7 }), 0, 0.45, 0).rotateX(Math.PI / 2)); cage.add(mesh(new THREE.TorusGeometry(0.3, 0.035, 5, 14), M(0xd9a93a, 0.3, { metalness: 0.7 }), 0, -0.45, 0).rotateX(Math.PI / 2));
  const gl = glowSprite(color, 1.4, 0.5); cage.add(gl); const L = light ? new THREE.PointLight(color, 0, 24, 1.8) : null; if (L) cage.add(L);
  g.userData.tick = (t) => { const c = ramp(t, chargeAt, chargeEnd); const k = (0.55 + 0.45 * smooth(c)) * glow * (0.93 + 0.07 * Math.sin(t * 9)); crystal.material.emissiveIntensity = 1.2 + 3 * k; gl.material.opacity = 0.3 + 0.4 * k; gl.scale.setScalar(1.0 + 1.9 * k * smooth(c) + 0.4 * k); if (L) L.intensity = 6 + 60 * k * (0.4 + 0.6 * smooth(c)); };
  g.userData.tick(0);
  return g;
}

/** drifting motes (dust, spores, fireflies): Points whose positions loop analytically */
export function motes({ count = 300, size = [60, 20, 60], center = [0, 8, 0], color = 0xcfffe8, speed = 0.4, seed = 5, px = 0.7, opacity = 0.8, rise = 0.15 } = {}) {
  const R = rng(seed), base = new Float32Array(count * 3), pos = new Float32Array(count * 3), ph = Array.from({ length: count }, () => [R() * 6.28, R() * 6.28, 0.4 + R()]);
  for (let i = 0; i < count; i++) { base[i * 3] = (R() - 0.5) * size[0]; base[i * 3 + 1] = (R() - 0.5) * size[1]; base[i * 3 + 2] = (R() - 0.5) * size[2]; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: px, transparent: true, opacity, blending: ADD, depthWrite: false, map: glowTexture(), sizeAttenuation: true, fog: false, toneMapped: false })); pts.frustumCulled = false;
  const g = new THREE.Group(); g.add(pts);
  g.userData.tick = (t) => { for (let i = 0; i < count; i++) { const [a, b, s] = ph[i]; pos[i * 3] = center[0] + base[i * 3] + Math.sin(t * speed * s + a) * 2.2; pos[i * 3 + 1] = center[1] + ((base[i * 3 + 1] + size[1] / 2 + t * rise * s * 3 + 1e4 * size[1]) % size[1]) - size[1] / 2 + Math.sin(t * speed + b) * 0.4; pos[i * 3 + 2] = center[2] + base[i * 3 + 2] + Math.cos(t * speed * s + b) * 2.2; } geo.attributes.position.needsUpdate = true; };
  g.userData.tick(0);
  return g;
}
