/**
 * SKY ISLAND – Sky League hook v4: ONE floating island among heavenly clouds, perfectly divided between 32 countries.
 * ---------------------------------------------------------------------------
 * No skyscrapers, no towers: a lawn with cream promenades and 32 football plots in a 6 × 6 grid (corners are parks).
 * Each plot = a pod tinted in the country's colour + a full pitch (stands with FACED fans in the national colours,
 * goals with nets, corner flags) + a GIANT waving national flag on a pole, so the hook already says who plays whom.
 * White-cream rock underneath with waterfalls and crystals, a sea of soft clouds below and around, a deep blue sky.
 * The open edge faces +z (the referee's promenade, z ≈ 180; "out" = beyond z ≈ 214).
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { fieldTop } from './fieldcity.js';
import { floatBall } from './skycity.js';
import { ISLAND, islandLayout, COUNTRY_COLORS } from './skyleague_layout.js';
import { TEAMS } from '../library/kits.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const primary = (c) => (TEAMS[c] ? TEAMS[c].shirt : (COUNTRY_COLORS[c] || [0x888888])[0]);
const second = (c) => (TEAMS[c] ? TEAMS[c].trim : (COUNTRY_COLORS[c] || [0, 0x888888])[1]);
const lum = (n) => ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;

export function skyIsland({ seed = 21, tick = [] } = {}) {
  const g = new THREE.Group(), R = rng(seed), { a, b, step } = ISLAND, [sx, sz] = step;
  // lawn with mowing stripes
  const lawn = cv(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#4fb35c' : '#5cc268'; x.fillRect(i * 32, 0, 33, h); } });
  lawn.wrapS = lawn.wrapT = THREE.RepeatWrapping; lawn.repeat.set(26, 24);
  const top = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshStandardMaterial({ map: lawn, roughness: 0.95 })); top.rotation.x = -Math.PI / 2; top.scale.set(a, 1, b); top.receiveShadow = true; g.add(top);
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.975, 1.0, 96), new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.8 })); rim.rotation.x = -Math.PI / 2; rim.scale.set(a, 1, b); rim.position.y = 0.08; g.add(rim);
  // underside: pale rock cone with crystals and waterfalls
  const depth = 190, under = new THREE.Mesh(new THREE.ConeGeometry(1, depth, 56, 10, true), M(0xd8c9b2, 1, { flatShading: true, surface: 'stone', repeat: 5 })); under.material.side = THREE.DoubleSide;
  { const p = under.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), ang = Math.atan2(p.getZ(i), p.getX(i)), t = 1 - (y + depth / 2) / depth, k = 0.86 + 0.14 * Math.sin(ang * 7 + y * 0.05) + 0.07 * Math.sin(ang * 17 - y * 0.11) + (R() - 0.5) * 0.06 * (0.3 + t); p.setX(i, p.getX(i) * a * 0.985 * k); p.setZ(i, p.getZ(i) * b * 0.985 * k); p.setY(i, y + (R() - 0.5) * 2.2); } under.geometry.computeVertexNormals(); }
  under.rotation.x = Math.PI; under.position.y = -depth / 2 - 0.4; g.add(under);
  const crys = new THREE.MeshStandardMaterial({ color: 0x8fe9ff, emissive: 0x39c0f0, emissiveIntensity: 1.2, roughness: 0.2, flatShading: true });
  for (let i = 0; i < 26; i++) { const an = R() * 6.28, r = 0.3 + R() * 0.55, c = new THREE.Mesh(new THREE.OctahedronGeometry(2 + R() * 2.8), crys); c.scale.y = 2.6; c.position.set(Math.cos(an) * a * r * (1 - r * 0.35), -12 - r * 120 - R() * 26, Math.sin(an) * b * r * (1 - r * 0.35)); c.rotation.set(R(), R(), R()); g.add(c); }
  const wf = new THREE.MeshStandardMaterial({ color: 0xe6f6ff, emissive: 0xaedfff, emissiveIntensity: 0.6, transparent: true, opacity: 0.72, roughness: 0.3 });
  for (let i = 0; i < 12; i++) { const an = (i / 12) * 6.28 + 0.3, len = 90 + R() * 90, f = new THREE.Mesh(new THREE.CylinderGeometry(2 + R() * 2.4, 1.2, len, 10, 1, true), wf); f.position.set(Math.cos(an) * (a - 7), -len / 2, Math.sin(an) * (b - 7)); g.add(f); }
  // cream promenades between the plots (and round the island)
  const pave = new THREE.MeshStandardMaterial({ color: 0xf4ecd6, roughness: 0.9 }), strip = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pave); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); m.receiveShadow = true; g.add(m); };
  for (let j = 0; j <= ISLAND.rows; j++) { const z = (j - ISLAND.rows / 2) * sz, ch = 2 * a * Math.sqrt(Math.max(0, 1 - (z / b) ** 2)) - 14; if (ch > 10) strip(ch, 7, 0, z); }
  for (let i = 0; i <= ISLAND.cols; i++) { const x = (i - ISLAND.cols / 2) * sx, ch = 2 * b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)) - 14; if (ch > 10) strip(7, ch, x, 0); }
  strip(2 * a * 0.7, 36, 0, b - 40);                      // the front promenade (the referee's)
  // the 32 plots
  const plots = islandLayout();
  for (const p of plots) {
    const col = lum(primary(p.country)) > 215 ? second(p.country) : primary(p.country), pod = new THREE.Mesh(new THREE.BoxGeometry(56, 1.6, 50), M(col, 0.7, { surface: 'plastic' }));
    pod.position.set(p.x, 0.8, p.z); pod.castShadow = pod.receiveShadow = true; g.add(pod);
    const pitch = fieldTop({ seed: 3 + p.i * 7 + p.j, country: p.country, tick, crowd: 1 }); pitch.position.set(p.x, 1.6, p.z); g.add(pitch);
    const fl = P.flag({ country: p.country, size: 17, pole: 30 }); fl.position.set(p.x - 24, 1.6, p.z + 27); g.add(fl); tick.push(fl);
    const back = P.flag({ country: p.country, size: 17, pole: 30 }); back.position.set(p.x - 24, 1.6, p.z - 27); back.rotation.y = Math.PI; back.position.x += 48; g.add(back); tick.push(back);
  }
  // park trees on the corner lawns and along the rim
  const trunk = M(0x8a5a36, 0.9), leaf = [M(0x3fae55, 0.8), M(0x56c46a, 0.8), M(0x2f9a52, 0.8)];
  const tree = (x, z, s) => { const t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * s, 0.5 * s, 3 * s, 6), trunk); tr.position.y = 1.5 * s; const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 * s, 1), leaf[Math.floor(R() * 3)]); cr.position.y = 4.2 * s; cr.castShadow = true; t.add(tr, cr); t.position.set(x, 0, z); g.add(t); };
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 0; i < 16; i++) { const x = cx * (sx * 2.5 + (R() - 0.5) * 44), z = cz * (sz * 2.5 + (R() - 0.5) * 38); if ((x / a) ** 2 + (z / b) ** 2 < 0.8) tree(x, z, 0.9 + R() * 0.9); }
  for (let i = 0; i < 40; i++) { const an = R() * 6.28, r = 0.9 + R() * 0.05; tree(Math.cos(an) * a * r, Math.sin(an) * b * r, 0.8 + R() * 0.8); }
  // heavenly clouds: a sea below and round, banks at the horizon, none in the middle of the island's airspace
  const kinds = ['cumulus', 'stratus', 'cumulus'];
  for (let i = 0; i < 90; i++) { const an = R() * 6.28, d = 0.2 + R() * 1.9, x = Math.cos(an) * a * d, z = Math.sin(an) * b * d, y = -250 + R() * 100; place(g, P.cloud({ size: 22 + R() * 28, seed: 900 + i, kind: kinds[i % 3] }), x, y, z, R() * 6); }
  for (let i = 0; i < 16; i++) { const an = R() * 6.28, d = 1.9 + R() * 1.4, y = -20 + R() * 100; place(g, P.cloud({ size: 24 + R() * 18, seed: 1300 + i, kind: kinds[(i + 1) % 3] }), Math.cos(an) * a * d, y, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 16; i++) { const an = (i / 16) * 6.28 + R() * 0.3, d = 1.12 + R() * 0.25; place(g, P.cloud({ size: 13 + R() * 11, seed: 1500 + i, kind: kinds[i % 3] }), Math.cos(an) * a * d, -75 + R() * 40, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 4; i++) { const f = P.birdFlock({ count: 11, radius: 40 + i * 9, speed: 0.06 + i * 0.012, seed: i + 3 }); place(g, f, (R() - 0.5) * 360, 60 + R() * 80, (R() - 0.5) * 300); }
  // a few balls hover and turn up there (none rests)
  for (let i = 0; i < 14; i++) { const an = R() * 6.28, d = 0.3 + R() * 0.9, bl = floatBall(1.8 + R() * 1.6, i, { amp: 1.4 + R() * 2, speed: 0.3 + R() * 0.4 }); place(g, bl, Math.cos(an) * a * d, 50 + R() * 110, Math.sin(an) * b * d, R() * 6); tick.push(bl); }
  g.userData.plots = plots; return g;
}
