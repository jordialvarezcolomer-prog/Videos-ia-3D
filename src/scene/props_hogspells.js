/**
 * HOGWARTS PROPS (2/3) – magic: beams that clash, the golden shield, the silver stag, the Dark Mark storm, shards and ash.
 * ---------------------------------------------------------------------------
 * Everything is analytic in the local scene time `t` (deterministic renders) and uses additive, un-tonemapped materials so bloom picks it up.
 * Times are local scene seconds (the episode converts the absolute narration times).
 *
 *  spellClash   two beams from the wand tips `a` and `b` meeting at a clash point that slides (tKeys/uKeys: 0 = at a, 1 = at b)
 *  spellBeam    a single beam from `a` to `b`
 *  shieldDome   golden hemispherical shield with a glowing hex lattice; `hits` = times it ripples; grows at `start`, fades at `end`
 *  patronus     a stag of silver light, galloping (move it with propPath, facePath); sparkles trail behind
 *  darkSky      the Dark Mark (green skull + snake) over swirling storm clouds with lightning
 *  debrisBurst  glass / stone / ash shards that fly out of a point at `at` (windows exploding, rubble, Voldemort turning to ash)
 *  magicMotes   drifting golden sparkles
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const ADD = (hex, op = 1, extra = {}) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...extra });
const glowTex = (hex) => cv(64, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g = (c.g * 255) | 0, b = (c.b * 255) | 0, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, `rgba(${r},${g},${b},0.8)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
const sprite = (hex, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: op })); s.scale.setScalar(size); return s; };
const streakTex = (hex) => cv(256, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g = (c.g * 255) | 0, b = (c.b * 255) | 0; x.fillStyle = `rgba(${r},${g},${b},0.35)`; x.fillRect(0, 0, W, H); const R = rng(7); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${0.1 + R() * 0.5})`; x.fillRect(R() * W, R() * H, 10 + R() * 70, 1 + R() * 4); } for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${r},${g},${b},${0.2 + R() * 0.5})`; x.fillRect(R() * W, R() * H, 20 + R() * 90, 2 + R() * 6); } });
const interp = (keys, vals, t) => { if (!keys.length) return 0.5; if (t <= keys[0]) return vals[0]; for (let i = 1; i < keys.length; i++) if (t <= keys[i]) { const u = (t - keys[i - 1]) / Math.max(1e-6, keys[i] - keys[i - 1]); return vals[i - 1] + (vals[i] - vals[i - 1]) * smooth(u); } return vals[vals.length - 1]; };

function beamMeshes(hex, rCore, rMid, rOut) {
  const g = new THREE.Group(), tex = streakTex(hex); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 1);
  const mk = (r, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 1, 16, 1, true), mat); m.frustumCulled = false; g.add(m); return m; };
  const core = mk(rCore, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), mid = mk(rMid, ADD(hex, 0.85, { map: tex })), out = mk(rOut, ADD(hex, 0.3));
  g.userData = { core, mid, out, tex };
  return g;
}
const place = (m, p0, p1, thick = 1) => { const d = new THREE.Vector3().subVectors(p1, p0), L = d.length(); m.position.copy(p0).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); m.scale.set(thick, Math.max(L, 1e-3), thick); };

/** two beams that collide: green from `a`, red from `b`; the clash point slides along a→b following (tKeys, uKeys) */
export function spellClash({ a = [-10, 4, 0], b = [10, 4, 0], colA = 0x45ff62, colB = 0xff3a30, start = 0, end = Infinity, grow = 0.3, tKeys = [], uKeys = [], width = 1 } = {}) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const bA = beamMeshes(colA, 0.24 * width, 0.55 * width, 1.0 * width), bB = beamMeshes(colB, 0.24 * width, 0.55 * width, 1.0 * width); g.add(bA, bB);
  const mix = new THREE.Color(colA).lerp(new THREE.Color(colB), 0.5), orb = new THREE.Group(); g.add(orb);
  const core = mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); orb.add(core);
  const shellA = mesh(new THREE.SphereGeometry(1.5, 20, 14), ADD(colA, 0.22)), shellB = mesh(new THREE.SphereGeometry(1.5, 20, 14), ADD(colB, 0.22)); orb.add(shellA, shellB);
  const halo = sprite(mix.getHex(), 22, 0.55); orb.add(halo); const halo2 = sprite(0xffffff, 9, 0.5); orb.add(halo2);
  const ring = mesh(new THREE.TorusGeometry(1, 0.1, 6, 40), ADD(0xffffff, 0.9)); orb.add(ring);
  const lt = new THREE.PointLight(mix.getHex(), 0, 70, 1.6); orb.add(lt);
  const R = rng(11), N = 120, sp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N), data = []; sp.frustumCulled = false; orb.add(sp);
  for (let i = 0; i < N; i++) { const th = R() * 6.283, ph = Math.acos(1 - 2 * R()); data.push([Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th), 3 + R() * 7, R()]); sp.setColorAt(i, new THREE.Color().lerpColors(new THREE.Color(colA), new THREE.Color(colB), R()).lerp(new THREE.Color(0xffffff), 0.4)); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  const C = new THREE.Vector3();
  const swirlTex = (hex) => cv(256, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g2 = (c.g * 255) | 0, b = (c.b * 255) | 0; x.clearRect(0, 0, W, H); for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(${r},${g2},${b},0.9)`; x.lineWidth = 3; x.beginPath(); x.moveTo(0, (i / 9) * H); x.bezierCurveTo(W * 0.3, (i / 9) * H + 26, W * 0.6, (i / 9) * H - 26, W, (i / 9) * H + 10); x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.2; x.stroke(); } });
  const swirls = [[colA, bA], [colB, bB]].map(([hex, bm]) => { const tx = swirlTex(hex); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(5, 1); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.85 * width, 0.9 * width, 1, 18, 1, true), new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; bm.add(m); return { m, tx }; });
  const arcs = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); arcs.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 8 * 2 * 3), 3)); arcs.frustumCulled = false; g.add(arcs);
  const rings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 6, 48), ADD(i % 2 ? colA : colB, 0.8)); r.frustumCulled = false; orb.add(r); return r; });
  const flareA = sprite(colA, 9, 0.9), flareB = sprite(colB, 9, 0.9); flareA.position.copy(A); flareB.position.copy(B); g.add(flareA, flareB);
  const starA = mesh(new THREE.TorusGeometry(1, 0.08, 4, 5), ADD(0xffffff, 0.9)); starA.position.copy(A); const starB = starA.clone(); starB.position.copy(B); g.add(starA, starB);
  g.userData.tick = (t) => {
    const live = t >= start && t < end; g.visible = live; if (!live) { lt.intensity = 0; return; }
    const u = interp(tKeys, uKeys, t), gr = smooth(clamp01((t - start) / grow)), fade = 1 - smooth(clamp01((t - (end - 0.35)) / 0.35));
    C.lerpVectors(A, B, u);
    const cA = new THREE.Vector3().lerpVectors(A, C, gr), cB = new THREE.Vector3().lerpVectors(B, C, gr);
    const wob = 1 + Math.sin(t * 38) * 0.08 + Math.sin(t * 61) * 0.05, th = fade * wob;
    for (const [bm, p0, p1] of [[bA, A, cA], [bB, B, cB]]) { const { core: c0, mid, out, tex } = bm.userData; place(c0, p0, p1, th); place(mid, p0, p1, th * (1 + Math.sin(t * 50 + (p0 === A ? 0 : 2)) * 0.1)); place(out, p0, p1, th * (1.0 + Math.sin(t * 23) * 0.15)); tex.offset.x = -t * 3.2 * (p0 === A ? 1 : -1); }
    orb.position.copy(C); orb.visible = gr > 0.85; orb.lookAt(B.x, B.y, B.z);
    swirls.forEach((sw, i) => { const [p0, p1] = i ? [B, cB] : [A, cA]; place(sw.m, p0, p1, th * (1 + Math.sin(t * 17 + i) * 0.12)); sw.m.rotateY(t * (i ? -9 : 9)); sw.tx.offset.x = -t * 4.2 * (i ? -1 : 1); sw.m.material.opacity = 0.9 * fade; });
    rings.forEach((rg, i) => { const k = ((t * 1.3 + i / 3) % 1); rg.scale.setScalar(1.5 + k * 16); rg.material.opacity = 0.85 * (1 - k) * fade * gr; });
    { const fr = Math.floor(t * 20), rr2 = rng(fr * 13 + 5), pa = arcs.geometry.attributes.position.array; let w2 = 0; for (let a2 = 0; a2 < 16; a2++) { const th2 = rr2() * 6.283, ph2 = Math.acos(1 - 2 * rr2()), len = 7 + rr2() * 9, d0 = new THREE.Vector3(Math.sin(ph2) * Math.cos(th2), Math.cos(ph2), Math.sin(ph2) * Math.sin(th2)); let prev = C.clone(); for (let k = 1; k <= 8; k++) { const nx = C.clone().addScaledVector(d0, (k / 8) * len).add(new THREE.Vector3((rr2() - 0.5) * 2.2, (rr2() - 0.5) * 2.2, (rr2() - 0.5) * 2.2) .multiplyScalar(k > 1 ? 1 : 0)); pa[w2++] = prev.x; pa[w2++] = prev.y; pa[w2++] = prev.z; pa[w2++] = nx.x; pa[w2++] = nx.y; pa[w2++] = nx.z; prev = nx; } } arcs.geometry.attributes.position.needsUpdate = true; arcs.material.opacity = 0.9 * fade * gr; }
    flareA.scale.setScalar((8 + Math.sin(t * 40) * 1.4) * fade * gr + 0.01); flareB.scale.setScalar((8 + Math.sin(t * 37) * 1.4) * fade * gr + 0.01); starA.scale.setScalar(2.2 * fade * gr + 0.01); starB.scale.setScalar(2.2 * fade * gr + 0.01); starA.rotation.z = t * 6; starB.rotation.z = -t * 6; starA.lookAt(B.x, B.y, B.z); starB.lookAt(A.x, A.y, A.z); starA.rotateZ(t * 6); starB.rotateZ(-t * 6); const pulse = 1 + Math.sin(t * 31) * 0.14 + Math.sin(t * 17) * 0.1, sc = (1.25 + 0.5 * Math.sin(t * 9)) * pulse * fade;
    core.scale.setScalar(sc * 0.6); shellA.scale.setScalar(sc * 1.15); shellB.scale.setScalar(sc * 1.35); shellA.rotation.set(t * 2, t * 3, 0); shellB.rotation.set(-t * 3, t * 2, 0);
    halo.scale.setScalar(11 * pulse * fade); halo2.scale.setScalar(4.5 * pulse * fade); const rr = ((t * 1.7) % 1); ring.scale.setScalar(2 + rr * 10); ring.material.opacity = 0.9 * (1 - rr) * fade; ring.rotation.x = Math.PI / 2 + Math.sin(t) * 0.4;
    lt.intensity = (110 + Math.sin(t * 25) * 25) * fade;
    for (let i = 0; i < N; i++) { const [dx, dy, dz, spd, ph] = data[i]; const k = ((t * 1.9 + ph) % 1), dist = k * spd * 2.6 + 1.2; p.set(dx * dist, dy * dist - k * k * 2.5, dz * dist); q.setFromUnitVectors(up, new THREE.Vector3(dx, dy, dz).normalize()); sp.setMatrixAt(i, m4.compose(p, q, s3.set(1, 1, (1 - k) * 2.2 * fade + 0.01))); }
    sp.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0); return g;
}
export function spellBeam({ a = [0, 4, 0], b = [0, 4, 20], col = 0xff3a30, start = 0, end = Infinity, grow = 0.2, width = 1 } = {}) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), bm = beamMeshes(col, 0.3 * width, 0.7 * width, 1.3 * width); g.add(bm);
  const tipGlow = sprite(col, 8, 0.9); g.add(tipGlow); const hit = sprite(0xffffff, 6, 0.9); g.add(hit);
  g.userData.tick = (t) => { const live = t >= start && t < end; g.visible = live; if (!live) return; const gr = smooth(clamp01((t - start) / grow)), fade = 1 - smooth(clamp01((t - (end - 0.25)) / 0.25)), P = new THREE.Vector3().lerpVectors(A, B, gr), { core, mid, out, tex } = bm.userData, th = fade * (1 + Math.sin(t * 44) * 0.08); place(core, A, P, th); place(mid, A, P, th); place(out, A, P, th * 1.1); tex.offset.x = -t * 3.2; tipGlow.position.copy(A); hit.position.copy(P); tipGlow.scale.setScalar(7 * fade + 0.01); hit.scale.setScalar(5 * fade + 0.01); };
  g.userData.tick(0); return g;
}

/** golden hemisphere shield with a hex lattice that ripples at the `hits` times */
export function shieldDome({ r = 9, color = 0xffd35a, start = 0, end = Infinity, hits = [], grow = 0.4 } = {}) {
  const g = new THREE.Group();
  const lat = cv(512, 512, (x, W, H) => { x.fillStyle = 'rgba(255,200,80,0.14)'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(255,236,150,0.95)'; x.lineWidth = 3; const s = 38, hh = s * Math.sqrt(3) / 2; for (let row = -1; row < H / hh + 1; row++) for (let col = -1; col < W / (s * 1.5) + 1; col++) { const cx = col * s * 1.5, cy = row * hh * 2 + (col % 2 ? hh : 0); x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const px = cx + Math.cos(a) * s * 0.52, py = cy + Math.sin(a) * s * 0.52; if (k) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); x.stroke(); } });
  lat.wrapS = lat.wrapT = THREE.RepeatWrapping; lat.repeat.set(5, 2.5);
  const dome = mesh(new THREE.SphereGeometry(r, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2), ADD(color, 0.55, { map: lat })); g.add(dome);
  const fill = mesh(new THREE.SphereGeometry(r * 0.985, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), ADD(color, 0.16)); g.add(fill);
  const rim = mesh(new THREE.TorusGeometry(r, 0.22, 8, 64), ADD(0xffeeaa, 0.95)); rim.rotation.x = Math.PI / 2; g.add(rim);
  const glow = sprite(color, r * 2.4, 0.3); glow.position.y = r * 0.5; g.add(glow);
  const lt = new THREE.PointLight(color, 0, 60, 1.6); lt.position.y = r * 0.6; g.add(lt);
  g.userData.tick = (t) => { const live = t >= start && t < end + 0.5; g.visible = live; if (!live) { lt.intensity = 0; return; } const gr = smooth(clamp01((t - start) / grow)), fade = 1 - smooth(clamp01((t - end) / 0.5)); let hit = 0; for (const h of hits) { const u = t - h; if (u >= 0 && u < 0.5) hit = Math.max(hit, 1 - u / 0.5); } const sc = (0.15 + 0.85 * gr) * (1 + hit * 0.04); g.scale.setScalar(sc); dome.material.opacity = (0.55 + hit * 0.45 + Math.sin(t * 7) * 0.05) * fade; fill.material.opacity = (0.05 + hit * 0.2) * fade; glow.material.opacity = (0.2 + hit * 0.4) * fade; lat.offset.y = t * 0.05; lt.intensity = (25 + hit * 90 + Math.sin(t * 9) * 5) * fade * gr; };
  g.userData.tick(0); return g;
}

const FRESNEL = (hex, base = 0.2, rim = 1.0) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(hex) }, uTime: { value: 0 }, uBase: { value: base }, uRim: { value: rim }, uFade: { value: 1 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }', fragmentShader: 'uniform vec3 uColor; uniform float uTime,uBase,uRim,uFade; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.0); float n = 0.5+0.5*sin(vP.y*3.0+vP.z*2.2-uTime*5.0); float a = (uBase*(0.7+0.3*n) + uRim*f)*uFade; gl_FragColor = vec4(uColor*(0.7+1.3*f), clamp(a,0.0,1.0)); }' });
/** the silver stag: translucent, glowing, antlered; legs gallop; `start` makes it burst out of the wand, `end` fades it */
export function patronus({ s = 1, start = 0, end = Infinity, gallop = 1, color = 0xcfe6ff } = {}) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); rig.scale.setScalar(s);
  const mat = FRESNEL(color, 0.32, 1.15), mat2 = FRESNEL(0x9fd0ff, 0.08, 0.5), core = ADD(0xffffff, 0.9);
  const parts = [];
  const rbx = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, m = mat, grp = rig) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1, 6, 12), m); b.scale.set(w, h, d); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); grp.add(b); return b; };
  rbx(1.7, 1.2, 2.5, 0, 5.2, 0, Math.PI / 2, 0, 0); rbx(2.0, 1.45, 3.0, 0, 5.2, 0, Math.PI / 2, 0, 0, mat2);               // torso + glow shell
  rbx(1.2, 1.0, 1.4, 0, 5.1, 2.7, Math.PI / 2, 0, 0); rbx(1.1, 1.0, 1.4, 0, 5.2, -2.7, Math.PI / 2, 0, 0);               // chest + haunch
  const neck = new THREE.Group(); neck.position.set(0, 6.0, 3.0); rig.add(neck);
  rbx(0.9, 0.7, 2.2, 0, 1.0, 0.7, 0.9, 0, 0, mat, neck);
  const head = new THREE.Group(); head.position.set(0, 2.2, 1.7); neck.add(head);
  rbx(0.95, 0.8, 1.5, 0, 0, 0.5, 1.35, 0, 0, mat, head); rbx(0.65, 0.55, 1.1, 0, -0.35, 1.5, 1.4, 0, 0, mat, head);          // skull + muzzle
  rig.add(new THREE.Mesh(new THREE.SphereGeometry(0.01), mat));
  const eye = sprite(0xffffff, 0.9, 1); eye.position.set(0.5, 0.35, 0.65); head.add(eye); const eye2 = sprite(0xffffff, 0.9, 1); eye2.position.set(-0.5, 0.35, 0.65); head.add(eye2);
  for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.28, 1.0, 8), mat, sx * 0.55, 0.65, 0.05); ear.rotation.z = -sx * 0.7; ear.rotation.x = -0.25; head.add(ear);
    // antlers: a main beam curving back and up, with tines
    const ant = new THREE.Group(); ant.position.set(sx * 0.35, 0.6, 0.1); head.add(ant);
    let px = 0, py = 0, pz = 0; for (let k = 0; k < 6; k++) { const nx = px + sx * 0.18 * (k < 3 ? 1 : 0.2), ny = py + 0.8, nz = pz - 0.35 + (k > 3 ? 0.2 : 0); const L = Math.hypot(nx - px, ny - py, nz - pz); const seg = mesh(new THREE.CylinderGeometry(0.07 - k * 0.006, 0.09 - k * 0.006, L, 6), mat, (px + nx) / 2, (py + ny) / 2, (pz + nz) / 2); seg.lookAt(nx, ny, nz); seg.rotateX(Math.PI / 2); ant.add(seg);
      if (k > 0 && k < 5) { const t1 = mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.95, 5), mat, nx + sx * 0.18, ny + 0.38, nz + 0.12); t1.rotation.z = -sx * 0.55; t1.rotation.x = 0.2; ant.add(t1); }
      px = nx; py = ny; pz = nz; } }
  const legs = [];
  for (const [x, z, front] of [[-0.55, 2.4, true], [0.55, 2.4, true], [-0.55, -2.5, false], [0.55, -2.5, false]]) { const l = new THREE.Group(); l.position.set(x, 4.6, z); rig.add(l); rbx(0.45, 1.9, 0.5, 0, -1.2, 0, 0, 0, 0, mat, l); const k = new THREE.Group(); k.position.set(0, -2.4, 0); l.add(k); rbx(0.32, 2.3, 0.36, 0, -1.2, 0, 0, 0, 0, mat, k); const hoof = mesh(new THREE.SphereGeometry(0.32, 8, 6), core, 0, -2.5, 0.1); k.add(hoof); legs.push({ l, k, front }); }
  rbx(0.4, 0.5, 0.45, 0, 6.3, -3.8, -0.6, 0, 0, mat);                                                                       // tail
  const halo = sprite(color, 12, 0.3); halo.position.set(0, 6, 0); rig.add(halo);
  const N = 80, R = rng(3), motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex(0xdff2ff), size: 1.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true })); motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); motes.frustumCulled = false; rig.add(motes);
  const md = Array.from({ length: N }, () => [R(), (R() - 0.5) * 6, R() * 7 + 1, R() * 6.28]);
  const lt = new THREE.PointLight(0xaed6ff, 0, 60, 1.6); lt.position.y = 6; rig.add(lt);
  const TN = 90, trail = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex(0xcfe8ff), size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true, opacity: 0.85 })); trail.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 3), 3)); trail.frustumCulled = false; g.add(trail);
  const hist = []; let lastH = -1;
  g.userData.tick = (t) => {
    const live = t >= start && t < end + 0.6; g.visible = live; if (!live) { lt.intensity = 0; return; }
    if (t < lastH) hist.length = 0; if (t - lastH >= 0.02 || lastH < 0) { hist.push([g.position.x, g.position.y, g.position.z, t]); lastH = t; if (hist.length > TN) hist.shift(); }
    { const ta = trail.geometry.attributes.position.array, c = Math.cos(-g.rotation.y), sn = Math.sin(-g.rotation.y); for (let i = 0; i < TN; i++) { const h = hist[hist.length - 1 - i]; if (!h || t - h[3] > 1.4) { ta[i * 3] = 0; ta[i * 3 + 1] = -999; ta[i * 3 + 2] = 0; continue; } const dx = h[0] - g.position.x, dz = h[2] - g.position.z; ta[i * 3] = dx * c + dz * sn + Math.sin(i * 2.3 + t * 3) * 0.5; ta[i * 3 + 1] = h[1] - g.position.y + 5.2 + Math.sin(i * 1.7) * 1.2; ta[i * 3 + 2] = -dx * sn + dz * c; } trail.geometry.attributes.position.needsUpdate = true; trail.material.opacity = 0.85 * (1 - smooth(clamp01((t - end) / 0.6))); }
    const gr = smooth(clamp01((t - start) / 0.45)), fade = 1 - smooth(clamp01((t - end) / 0.6)); rig.scale.setScalar(s * (0.15 + 0.85 * gr)); mat.uniforms.uFade.value = fade; mat2.uniforms.uFade.value = fade; mat.uniforms.uTime.value = t; mat2.uniforms.uTime.value = t;
    const w = (t - start) * 9.5 * gallop, bob = Math.sin(w * 2) * 0.45;
    rig.position.y = Math.abs(Math.sin(w)) * 1.0; neck.rotation.x = Math.sin(w * 2 - 0.6) * 0.07 - 0.1; head.rotation.x = Math.sin(w * 2) * 0.05;
    legs.forEach(({ l, k, front }, i) => { const ph = w + (front ? (i % 2 ? 0.55 : 0) : 1.9 + (i % 2 ? 0.55 : 0)); l.rotation.x = Math.sin(ph) * 0.85; k.rotation.x = Math.max(0, -Math.sin(ph + 0.9)) * 1.5; });
    halo.material.opacity = 0.3 * fade; lt.intensity = 55 * fade * gr;
    const a = motes.geometry.attributes.position.array; md.forEach(([u, dx, dz, ph], i) => { const k = (t * 0.8 + u) % 1; a[i * 3] = dx + Math.sin(t * 3 + ph) * 0.6; a[i * 3 + 1] = 3 + k * 6 * (0.4 + u) + Math.sin(ph) * 0.6; a[i * 3 + 2] = -dz * k * 1.8 - 2 + Math.cos(t * 2 + ph) * 0.5; }); motes.geometry.attributes.position.needsUpdate = true;
  };
  g.userData.tick(0); return g;
}

/** the Dark Mark (green skull with a snake) glowing over a swirl of storm clouds; lightning flashes */
export function darkSky({ start = 0, end = Infinity, size = 1, flashes = [] } = {}) {
  const g = new THREE.Group(), R = rng(5), grp = new THREE.Group(); g.add(grp); grp.scale.setScalar(size);
  const gm = ADD(0x58ff7a, 0.9), gm2 = ADD(0x58ff7a, 0.3), dark = new THREE.MeshBasicMaterial({ color: 0x06180c, toneMapped: false });
  const skull = new THREE.Group(); skull.position.set(0, 60, 0); grp.add(skull);
  skull.add(mesh(new THREE.SphereGeometry(13, 28, 20), gm)); skull.add(mesh(new THREE.SphereGeometry(15, 20, 14), gm2));
  const jaw = mesh(new THREE.BoxGeometry(14, 6, 10), gm, 0, -14, 3); skull.add(jaw);
  for (const sx of [-1, 1]) { skull.add(mesh(new THREE.SphereGeometry(3.6, 14, 10), dark, sx * 5.2, 1.5, 10.5)); }
  { const nose = mesh(new THREE.ConeGeometry(1.8, 4, 4), dark, 0, -4, 12.2); nose.rotation.x = Math.PI; skull.add(nose); }
  for (let i = -3; i <= 3; i++) skull.add(mesh(new THREE.BoxGeometry(1.4, 3.4, 1.2), dark, i * 1.8, -13.6, 8.6));
  const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push(new THREE.Vector3(Math.sin(u * 12) * 5 * (1 - u * 0.4), -14 - u * 56, 7 + Math.cos(u * 9) * 3)); }
  const snake = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 2.2, 10), gm); skull.add(snake);
  const head2 = mesh(new THREE.SphereGeometry(3, 12, 10), gm, pts[0].x, pts[0].y + 0.5, pts[0].z); head2.scale.set(1, 0.8, 1.6); skull.add(head2);
  const glow = sprite(0x40ff70, 140, 0.55); glow.position.set(0, 58, 6); grp.add(glow);
  const lt = new THREE.PointLight(0x40ff70, 0, 400, 1.2); lt.position.set(0, 60, 40); grp.add(lt);
  // swirling storm clouds: many dark lumps in a spiral around the mark
  const N = 90, clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 1, flatShading: false }), N), cd = [];
  for (let i = 0; i < N; i++) { const a = R() * 6.283, d = 70 + R() * 120; cd.push([a, d, 105 + R() * 50, 16 + R() * 24, R() * 0.5 + 0.2]); }
  clouds.frustumCulled = false; grp.add(clouds);
  const bolts = [], bm = ADD(0xcfe0ff, 1);
  for (let i = 0; i < 3; i++) { const p2 = [new THREE.Vector3(0, 0, 0)]; let cx = 0, cy = 0; for (let k = 1; k <= 14; k++) { cx += (R() - 0.5) * 16; cy -= 12; p2.push(new THREE.Vector3(cx, cy, (R() - 0.5) * 8)); } const b = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p2), 40, 0.7, 5), bm); b.position.set(-90 + i * 90 + R() * 30, 130, -70 + R() * 80); b.visible = false; grp.add(b); bolts.push(b); }
  // volumetric god-rays falling from the skull onto the castle, green mist around the base, and a long reflection on the water
  const rayTex = cv(64, 256, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(120,255,150,0.9)'); gr.addColorStop(0.5, 'rgba(60,220,110,0.25)'); gr.addColorStop(1, 'rgba(40,200,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); const g2 = x.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, W, H); });
  const rays = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, len = 150 + (i % 3) * 30; const m = new THREE.Mesh(new THREE.ConeGeometry(18 + (i % 2) * 8, len, 14, 1, true), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set(Math.cos(a) * 24, 60 - len / 2 - 6, Math.sin(a) * 24 + 10); m.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); grp.add(m); rays.push(m); }
  const reflT = cv(128, 512, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(90,255,140,0.75)'); gr.addColorStop(1, 'rgba(40,200,100,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < 80; i++) { x.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.3})`; x.fillRect(0, r() * H, W, 1 + r() * 4); } const g2 = x.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, W, H); });
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(90, 330), new THREE.MeshBasicMaterial({ map: reflT, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); refl.rotation.x = -Math.PI / 2; refl.position.set(0, -94, 140); grp.add(refl);
  const gmist = []; for (let i = 0; i < 16; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(0x48ff80), transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.position.set((i - 8) * 22 + Math.sin(i) * 10, -50 + (i % 4) * 8, 20 + (i % 3) * 16); sp.scale.set(120, 40, 1); grp.add(sp); gmist.push(sp); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler();
  g.userData.tick = (t) => {
    const live = t >= start && t < end; g.visible = live; if (!live) { lt.intensity = 0; return; }
    const gr = smooth(clamp01((t - start) / 1.2)); grp.scale.setScalar(size * (0.4 + 0.6 * gr)); [gm, gm2].forEach((m, i) => { m.opacity = (i ? 0.3 : 0.9) * gr * (0.9 + Math.sin(t * 5) * 0.08); }); glow.material.opacity = 0.5 * gr; lt.intensity = 1100 * gr * (0.85 + Math.sin(t * 3) * 0.15); rays.forEach((m, i) => { m.material.opacity = (0.11 + Math.sin(t * 2 + i * 1.3) * 0.04) * gr; }); refl.material.opacity = (0.55 + Math.sin(t * 3.1) * 0.08) * gr; gmist.forEach((sp, i) => { sp.material.opacity = (0.22 + Math.sin(t * 1.4 + i) * 0.06) * gr; }); skull.rotation.y = Math.sin(t * 0.5) * 0.18; jaw.rotation.x = Math.sin(t * 1.5) * 0.04;
    cd.forEach(([a, d, y, r, sp], i) => { const aa = a + t * sp * 0.05; e.set(0, aa, 0); q.setFromEuler(e); clouds.setMatrixAt(i, m4.compose(p.set(Math.cos(aa) * d, y + Math.sin(t * 0.4 + i) * 2, Math.sin(aa) * d - 40), q, sc.set(r * 1.6, r * 0.75, r * 1.3))); }); clouds.instanceMatrix.needsUpdate = true;
    let f = 0; for (const h of flashes) { const u = t - h; if (u >= 0 && u < 0.22) f = Math.max(f, Math.sin(u / 0.22 * Math.PI * 3) * 0.5 + 0.5); } bolts.forEach((b, i) => { b.visible = f > 0.3 && (i === Math.floor(t * 3.7) % 3 || f > 0.9); });
  };
  g.userData.tick(0); return g;
}

/** a burst of shards: glass (blue-white), stone (grey chunks) or ash (soft dark motes drifting up); starts at `at` from `center` */
export function debrisBurst({ center = [0, 0, 0], at = 0, count = 120, spread = 18, kind = 'stone', gravity = 28, life = 2.2, seed = 9, dir = [0, 0, 0], size = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed), ash = kind === 'ash', glass = kind === 'glass', goldK = kind === 'gold';
  const geo = goldK ? new THREE.CylinderGeometry(0.7 * size, 0.7 * size, 0.12, 12) : glass ? new THREE.TetrahedronGeometry(0.45 * size, 0) : ash ? new THREE.SphereGeometry(0.2 * size, 6, 5) : new THREE.DodecahedronGeometry(0.55 * size, 0);
  const mat = goldK ? new THREE.MeshStandardMaterial({ color: 0xe6b422, metalness: 0.9, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.4 }) : glass ? new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0.2, emissive: 0x3a5a8a, emissiveIntensity: 0.6, transparent: true, opacity: 0.9, side: THREE.DoubleSide }) : ash ? new THREE.MeshBasicMaterial({ color: 0x3a3a40, transparent: true, opacity: 0.85, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: 0x77736c, roughness: 0.95, flatShading: true });
  const inst = new THREE.InstancedMesh(geo, mat, count), data = []; inst.frustumCulled = false; inst.castShadow = !ash; g.add(inst);
  for (let i = 0; i < count; i++) { const th = R() * 6.283, ph = Math.acos(1 - 2 * R()), sp = (0.35 + R() * 0.65) * spread; data.push([Math.sin(ph) * Math.cos(th) * sp + dir[0] * R() * spread, Math.abs(Math.cos(ph)) * sp * (ash ? 0.8 : 0.7) + dir[1] * R() * spread + (ash ? 3 : 4), Math.sin(ph) * Math.sin(th) * sp + dir[2] * R() * spread, R() * 6.28, R() * 6.28, 0.5 + R() * 1.6]); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), zero = new THREE.Vector3(0, 0, 0);
  g.userData.tick = (t) => { const u = t - at; data.forEach(([vx, vy, vz, a, b, s], i) => { if (u < 0 || u > life * (ash ? 1.6 : 1)) { inst.setMatrixAt(i, m4.compose(p.set(0, -999, 0), q.identity(), zero)); return; } const gg = ash ? -1.2 : gravity, dr = ash ? Math.exp(-u * 1.1) : 1, y = center[1] + vy * u * (ash ? 1 : 1) + 0.5 * gg * u * u; e.set(a + u * 5 * s, b + u * 4, 0); q.setFromEuler(e); inst.setMatrixAt(i, m4.compose(p.set(center[0] + vx * u * (ash ? (1 - dr) / 1.1 + 0.4 * u * dr : 1), Math.max(y, ash ? -999 : 0.1), center[2] + vz * u * (ash ? (1 - dr) / 1.1 + 0.4 * u * dr : 1)), q, sc.setScalar(s * (ash ? Math.max(0, 1 - u / (life * 1.6)) : 1)))); }); inst.instanceMatrix.needsUpdate = true; };
  g.userData.tick(0); return g;
}

/** soft golden sparkles floating up in a box (final shot) */
export function magicMotes({ center = [0, 10, 0], area = [60, 30, 60], count = 160, seed = 2, hex = 0xffe08a, size = 1.6 } = {}) {
  const g = new THREE.Group(), R = rng(seed), d = Array.from({ length: count }, () => [R(), R(), R(), R() * 6.28, 0.4 + R()]);
  const pts = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex(hex), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true })); pts.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); pts.frustumCulled = false; g.add(pts);
  g.userData.tick = (t) => { const a = pts.geometry.attributes.position.array; d.forEach(([x, y, z, ph, sp], i) => { const k = ((y + t * 0.05 * sp) % 1 + 1) % 1; a[i * 3] = center[0] + (x - 0.5) * area[0] + Math.sin(t * sp + ph) * 1.2; a[i * 3 + 1] = center[1] + (k - 0.3) * area[1]; a[i * 3 + 2] = center[2] + (z - 0.5) * area[2] + Math.cos(t * sp * 0.8 + ph) * 1.2; }); pts.geometry.attributes.position.needsUpdate = true; };
  g.userData.tick(0); return g;
}
