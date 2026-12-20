/**
 * LUMEN SPELLS & GEAR – wands, flying brooms and the showy powers of the duel (original designs; re-exported from props.js).
  *  lumenWand        short carved wand with a glowing tip (held in the hand; charge ramps the glow)
  *  lumenBroom       a rider's flying broom: ash shaft, bound bristle tail, brass ferrules, a soft glow wake; `deck` = seat height
 *  sigil       a floating arcane circle (rotating rings + runes) that opens in front of a caster
 *  shockRing   expanding ground ring + dust with a bright rim (impacts, landings)
 *  boltArc     jagged crackling bolt between two points (re-rolled several times a second)
 *  energyOrb   glowing sphere with a comet tail (move it with propPath)
 * All times are LOCAL scene seconds.
 */
import * as THREE from 'three';
import { M, mesh, smooth, clamp01, rng, glowSprite, glowTexture, cv } from './lumen_common.js';
const ADD = THREE.AdditiveBlending;
const ramp = (t, a, b) => (isFinite(a) ? clamp01((t - a) / (isFinite(b) ? Math.max(0.01, b - a) : 1)) : 0);
const wnd = (t, a, b, r = 0.15, f = 0.3) => (t < a - 1e-6 || t > b + f ? 0 : smooth(clamp01((t - a) / r)) * (1 - smooth(clamp01((t - b) / f))));

export function lumenWand({ length = 2.6, color = 0xffe6a0, glow = 1, chargeAt = Infinity, chargeEnd = Infinity, light = true, wood = 0x4a2f1a } = {}) {
  const g = new THREE.Group(), W = M(wood, 0.5, { surface: 'wood' });
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.13, length, 8), W, 0, length / 2, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.55, 8), M(0xd9a93a, 0.3, { metalness: 0.8 }), 0, 0.3, 0));
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.TorusGeometry(0.085, 0.022, 5, 10), M(0xd9a93a, 0.3, { metalness: 0.8 }), 0, 0.9 + i * 0.28, 0).rotateX(Math.PI / 2));
  const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: color, emissiveIntensity: 2, roughness: 0.1 })); tip.position.y = length + 0.1; tip.scale.y = 1.5; g.add(tip);
  const gl = glowSprite(color, 0.9, 0.5); gl.position.y = length + 0.1; g.add(gl);
  const L = light ? new THREE.PointLight(color, 0, 22, 1.8) : null; if (L) { L.position.y = length + 0.2; g.add(L); }
  g.userData.tick = (t) => { const c = ramp(t, chargeAt, chargeEnd), k = (0.5 + 0.5 * smooth(c)) * glow * (0.93 + 0.07 * Math.sin(t * 11)); tip.material.emissiveIntensity = 1.2 + 3.4 * k; gl.material.opacity = 0.3 + 0.45 * k; gl.scale.setScalar(0.7 + 1.3 * k * (0.4 + 0.6 * smooth(c))); if (L) L.intensity = 4 + 45 * k * (0.3 + 0.7 * smooth(c)); };
  g.userData.tick(0);
  return g;
}

/** broom: z = forward; the rider sits astride at `deck` above the shaft */
export function lumenBroom({ size = 1, color = 0xffd56a, accent = 0xffffff, seed = 1, bank = 0.12, length = 8 } = {}) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const ash = M(0x8a6238, 0.55, { surface: 'wood' }), straw = M(0xc9a35a, 0.9, { surface: 'fabric' }), brass = M(0xd9a93a, 0.3, { metalness: 0.85 }), cord = M(0x4a2f1a, 0.8);
  const shaft = mesh(new THREE.CylinderGeometry(0.16, 0.2, length, 10), ash, 0, 0, 0); shaft.rotation.x = Math.PI / 2; inner.add(shaft);
  const head = mesh(new THREE.SphereGeometry(0.2, 10, 8), ash, 0, 0, length / 2); head.scale.set(1, 1, 1.6); inner.add(head);
  // bristle tail: a bundle of tapered cones with a binding
  const R = rng(seed * 5 + 1); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = 0.22, b = mesh(new THREE.ConeGeometry(0.2, 2.6, 5), straw, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, -length / 2 - 1.1 - R() * 0.35); b.rotation.x = -Math.PI / 2 + Math.sin(a) * 0.12; b.rotation.y = Math.cos(a) * 0.16; inner.add(b); }
  for (const z of [-length / 2 + 0.1, -length / 2 - 0.35]) inner.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 12), cord, 0, 0, z).rotateX(Math.PI / 2));
  for (const z of [-length / 2 + 0.7, length / 2 - 0.6]) inner.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 10), brass, 0, 0, z).rotateX(Math.PI / 2));
  inner.add(mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 14), new THREE.MeshStandardMaterial({ color: accent, emissive: color, emissiveIntensity: 0.8 }), 0, 0, length / 2 - 0.2));
  const wake = glowSprite(color, 2.6, 0.45); wake.position.set(0, 0, -length / 2 - 2.4); inner.add(wake);
  const trail = []; for (let i = 0; i < 12; i++) { const s = glowSprite(color, 0.9 - i * 0.05, 0.5 - i * 0.04); s.position.set(0, 0, -length / 2 - 2.2 - i * 0.9); inner.add(s); trail.push(s); }
  g.scale.setScalar(size); g.userData.deck = 0.5 * size;
  g.userData.tick = (t) => { inner.rotation.z = Math.sin(t * 1.2 + seed) * bank; inner.rotation.x = Math.sin(t * 0.8 + seed * 2) * 0.04; trail.forEach((s, i) => { s.position.x = Math.sin(t * 7 - i * 0.7 + seed) * 0.2 * (1 + i * 0.3); s.position.y = Math.cos(t * 6 - i * 0.5 + seed) * 0.15 * (1 + i * 0.2); s.material.opacity = (0.5 - i * 0.04) * (0.8 + 0.2 * Math.sin(t * 9 + i)); }); wake.material.opacity = 0.4 + 0.1 * Math.sin(t * 6 + seed); };
  return g;
}

let _sig;
const sigilTex = () => _sig || (_sig = cv(512, 512, (x, w, h) => {
  x.translate(w / 2, h / 2); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineCap = 'round';
  x.lineWidth = 10; x.beginPath(); x.arc(0, 0, 238, 0, 7); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 214, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 150, 0, 7); x.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; x.save(); x.rotate(a); x.fillRect(-7, -208, 14, 30 + (i % 3) * 12); x.restore(); }
  x.lineWidth = 7; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i < 6; i++) { const a = k * 0.5236 + i * 1.0472 - Math.PI / 2; x.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); } x.closePath(); x.stroke(); }
  x.lineWidth = 6; x.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2.5133; x.lineTo(Math.cos(a) * 112, Math.sin(a) * 112); } x.closePath(); x.stroke(); x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill();
}));
export function sigil({ radius = 5, color = 0xffd56a, start = 0, end = 1e9, rise = 0.3, fall = 0.4, strength = 0.55, spin = 0.8, facing = [1, 0, 0] } = {}) {
  const g = new THREE.Group(), rings = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2 * (1 - i * 0.22), radius * 2 * (1 - i * 0.22)), new THREE.MeshBasicMaterial({ map: sigilTex(), color, transparent: true, opacity: 0, blending: ADD, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.position.z = i * 0.25; m.renderOrder = 8; g.add(m); rings.push(m); }
  const fl = glowSprite(color, radius * 2.8, 0.0); g.add(fl);
  g.lookAt(new THREE.Vector3(...facing).add(g.position));
  g.userData.tick = (t) => { const a = wnd(t, start, end, rise, fall) * strength; g.visible = a > 0.001; if (!g.visible) return; const k = 0.6 + 0.4 * smooth(clamp01((t - start) / rise)); g.scale.setScalar(k); rings.forEach((m, i) => { m.rotation.z = t * spin * (i % 2 ? -1 : 1) * (1 + i * 0.4); m.material.opacity = a * (0.85 - i * 0.18); }); fl.material.opacity = 0.22 * a; };
  g.userData.tick(-9);
  return g;
}

export function shockRing({ at = 0, color = 0xfff0c0, radius = 22, thick = 1.6, dur = 0.9, count = 1, gap = 0.18, up = 0.15, dust = true } = {}) {
  const g = new THREE.Group(), items = [];
  for (let i = 0; i < count; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: ADD, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.y = up; m.renderOrder = 8; g.add(m); items.push(m); }
  const R = rng(7), puffs = []; if (dust) for (let i = 0; i < 26; i++) { const s = glowSprite(0xb8b0a0, 2.8, 0); s.material.blending = THREE.NormalBlending; g.add(s); puffs.push([s, R() * 6.283, 0.6 + R() * 0.5, R()]); }
  g.userData.tick = (t) => { items.forEach((m, i) => { const u = (t - at - i * gap) / dur; if (u < 0 || u > 1) { m.visible = false; return; } m.visible = true; const e = 1 - Math.pow(1 - u, 2.2); m.scale.setScalar(Math.max(0.01, radius * e)); const th = thick / Math.max(2, radius * e); m.material.opacity = (1 - u) * 0.9; }); puffs.forEach(([s, a, v, r]) => { const u = (t - at) / (dur * 1.6); if (u < 0 || u > 1) { s.visible = false; return; } s.visible = true; const d = radius * v * (1 - Math.pow(1 - u, 2)); s.position.set(Math.cos(a) * d * 0.85, 0.8 + u * 2.2 * r, Math.sin(a) * d * 0.85); s.scale.setScalar(2.2 + u * 5); s.material.opacity = 0.35 * (1 - u); }); };
  g.userData.tick(-9);
  return g;
}

export function boltArc({ from = [0, 4, 0], to = [10, 4, 0], color = 0xb48cff, core = 0xf0e6ff, start = 0, end = 1e9, strength = 1, width = 0.18, seg = 16, jag = 0.9, rate = 18, forks = 2 } = {}) {
  const g = new THREE.Group(), N = seg + 1, mk = (w) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: w ? core : color, transparent: true, opacity: 0, blending: ADD, depthWrite: false, toneMapped: false, fog: false })); l.frustumCulled = false; l.renderOrder = 9; return l; };
  const lines = [mk(0), mk(0), mk(1)], fk = Array.from({ length: forks }, () => mk(0));
  [...lines, ...fk].forEach((l) => g.add(l));
  const A = new THREE.Vector3(...from), B = new THREE.Vector3(...to), D = B.clone().sub(A), L = D.length(), dir = D.clone().normalize(), n1 = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), n2 = new THREE.Vector3().crossVectors(dir, n1).normalize();
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const fill = (line, frame, off, scale, from0 = A, len = 1) => { const p = line.geometry.attributes.position; for (let i = 0; i < N; i++) { const u = i / (N - 1), env = Math.sin(u * Math.PI), a = (hash(i + off, frame) - 0.5) * 2 * jag * env * scale, b = (hash(i + off + 50, frame) - 0.5) * 2 * jag * env * scale; const P = from0.clone().addScaledVector(D, u * len).addScaledVector(n1, a).addScaledVector(n2, b); p.setXYZ(i, P.x, P.y, P.z); } p.needsUpdate = true; };
  g.userData.tick = (t) => {
    const a = wnd(t, start, end, 0.08, 0.15) * strength; g.visible = a > 0.001; if (!g.visible) return;
    const f = Math.floor(t * rate); fill(lines[0], f, 0, 1.2); fill(lines[1], f, 7, 0.8); fill(lines[2], f, 3, 0.5);
    lines[0].material.opacity = a * 0.7; lines[1].material.opacity = a * 0.9; lines[2].material.opacity = a;
    fk.forEach((l, i) => { const o = hash(i, f); fill(l, f, 20 + i * 9, 1.6, A.clone().addScaledVector(D, 0.2 + o * 0.5), 0.35); l.material.opacity = a * 0.6 * (hash(i + 3, f) > 0.4 ? 1 : 0); });
  };
  g.userData.tick(-9);
  return g;
}

export function energyOrb({ radius = 0.9, color = 0xffd56a, core = 0xffffff, trail = 14, glow = 1.2 } = {}) {
  const g = new THREE.Group(), c = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.55, 16, 12), new THREE.MeshBasicMaterial({ color: core, toneMapped: false })); g.add(c);
  const h = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: ADD, depthWrite: false, toneMapped: false })); g.add(h);
  g.add(glowSprite(color, radius * 6 * glow, 0.5));
  const tr = []; for (let i = 0; i < trail; i++) { const s = glowSprite(color, radius * (3.4 - i * 0.2), 0.5 - i * 0.035); s.position.z = -(i + 1) * radius * 1.3; g.add(s); tr.push(s); }
  g.userData.tick = (t) => { h.scale.setScalar(1 + Math.sin(t * 17) * 0.1); tr.forEach((s, i) => { s.position.x = Math.sin(t * 9 - i * 0.8) * 0.12 * i; s.position.y = Math.cos(t * 8 - i) * 0.12 * i; }); };
  return g;
}

/** a ring of dark spikes that erupt along a line (from → to on the ground) one after another, stay, then shatter */
export function groundSpikes({ from = [0, 0], to = [10, 0], start = 0, dur = 0.7, hold = 1.2, count = 12, color = 0x14081f, rim = 0x9a6bff, height = 5, seed = 4 } = {}) {
  const R = rng(seed), g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.3, emissive: rim, emissiveIntensity: 0.35, flatShading: true });
  const items = Array.from({ length: count }, (_, i) => { const u = (i + 0.5) / count, x = from[0] + (to[0] - from[0]) * u + (R() - 0.5) * 3, z = from[1] + (to[1] - from[1]) * u + (R() - 0.5) * 3, h = height * (0.7 + R() * 0.8), m = new THREE.Mesh(new THREE.ConeGeometry(0.55 + R() * 0.5, 1, 6), mat); m.castShadow = true; m.position.set(x, 0, z); m.rotation.set((R() - 0.5) * 0.35, R() * 6, (R() - 0.5) * 0.35); g.add(m); return { m, u, h }; });
  g.userData.tick = (t) => items.forEach(({ m, u, h }) => { const a = start + u * dur, rise = smooth(clamp01((t - a) / 0.14)), fall = smooth(clamp01((t - (a + hold)) / 0.25)); const k = rise * (1 - fall); m.visible = k > 0.001; m.scale.set(1 + fall * 0.8, Math.max(0.001, h * k), 1 + fall * 0.8); m.position.y = h * k / 2; });
  g.userData.tick(-9);
  return g;
}

/** the game ball: a leather-and-gold ball with a faint glow; move it with propPath (rider to rider) */
export function playBall({ radius = 1.1, color = 0xffd56a } = {}) {
  const g = new THREE.Group(), tex = cv(256, 128, (x, w, h) => { x.fillStyle = '#7a3a1a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2c14a'; x.lineWidth = 6; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * w / 8, 0); x.quadraticCurveTo(i * w / 8 + 18, h / 2, i * w / 8, h); x.stroke(); } x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); }), spin = new THREE.Group();
  spin.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: color, emissiveIntensity: 0.25 })));
  g.add(spin, glowSprite(color, radius * 5, 0.35));
  const tr = []; for (let i = 0; i < 8; i++) { const s = glowSprite(color, radius * (2.4 - i * 0.2), 0.4 - i * 0.04); s.position.z = -(i + 1) * radius * 1.4; g.add(s); tr.push(s); }
  g.userData.radius = radius; g.userData.spin = spin;
  g.userData.tick = (t) => { spin.rotation.set(t * 5, t * 3, 0); };
  return g;
}
