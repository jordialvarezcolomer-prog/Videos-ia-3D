/**
 * MEME STREET PROPS – houses 3, 6, 7 and 8 of "In this town, every house is a meme" (v2: one long street).
 * Same rules as props.js (Group out, options in, studs, toonMat surfaces, deterministic). Everything faces +Z, stands on y = 0.
 *
 *  husHouse       the HUS house: pink stucco, red HUS shirt flags, a huge HUS sign; `bounces` = local times of each jump
 *                 (the whole house hops, squashes on landing and puffs dust); `heights` = jump height of each
 *  mewingShop     barbershop: striped pole, big mirror window, a giant jaw sign with a finger on the chin
 *  npcHouse       identical grey boxes, identical windows, one grey flat roof; the sign says NPC
 *  funeralHome    dark columned hall, a big F in a wreath over the door, lilies, a long carpet
 *  streetLamp     warm lamp with a glowing bulb;  stringLights  a sagging line of coloured bulbs between two points
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import * as P from './props.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const GL = (c = 0x9fd0f5, em = 0x203a55) => M(c, 0.12, { metalness: 0.2, surface: 'none', emissive: em, emissiveIntensity: 0.5 });
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sign = (text, w, h, { bg = '#101018', ink = '#ffe14a', glow = '#ffb300', size = 0.62, font = '"Arial Black", Impact, sans-serif' } = {}) => {
  const t = cv(512, Math.max(32, Math.round(512 * h / w)), (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = ink; x.lineWidth = 8; x.strokeRect(8, 8, W - 16, H - 16); x.fillStyle = ink; x.shadowColor = glow; x.shadowBlur = 18; x.font = `900 ${H * size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H * 0.53); });
  const g = new THREE.Group();
  g.add(mesh(rbox(w + 0.5, h + 0.5, 0.5, 0.12), M(0x20202a, 0.5)));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); f.position.z = 0.27; g.add(f);
  return g;
};
const windowAt = (g, x, y, w, h, z, frame = 0xfff6e0, glass = GL()) => { g.add(mesh(rbox(w + 0.5, h + 0.5, 0.25, 0.06), M(frame, 0.55), x, y, z)); g.add(mesh(rbox(w, h, 0.3, 0.04), glass, x, y, z + 0.06)); g.add(mesh(rbox(0.16, h, 0.2, 0.02), M(frame, 0.55), x, y, z + 0.2)); g.add(mesh(rbox(w, 0.16, 0.2, 0.02), M(frame, 0.55), x, y, z + 0.2)); };
const door = (g, x, w, h, z, col, trim = 0xfff6e0) => { g.add(mesh(rbox(w + 0.7, h + 0.5, 0.3, 0.08), M(trim, 0.55), x, h / 2 + 0.55, z)); g.add(mesh(rbox(w, h, 0.36, 0.08), M(col, 0.55, { surface: 'wood' }), x, h / 2 + 0.5, z + 0.06)); g.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), M(0xe0b84a, 0.3, { metalness: 0.7 }), x + w * 0.32, h * 0.5 + 0.5, z + 0.3)); };

// ───────────────────────────── 3 · HUS ─────────────────────────────
export function husHouse({ w = 26, h = 14, d = 15, bounces = [], heights = [], dur = 0.3 } = {}) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const wall = M(0xff9fc2, 0.85, { surface: 'stucco', repeat: 3 }), trim = M(0xfff6e0, 0.55), red = M(0xd8202a, 0.7, { surface: 'fabric' });
  g.add(mesh(rbox(w, h, d, 0.5), wall, 0, h / 2 + 0.8, 0));
  g.add(mesh(rbox(w + 1.4, 1.0, d + 1.4, 0.3), M(0xc7e0ff, 0.7, { surface: 'stone' }), 0, 0.5, 0));                 // plinth
  g.add(mesh(rbox(w + 1.2, 0.7, d + 1.2, 0.2), trim, 0, h + 1.15, 0));                                              // cornice
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.02, w * 0.76, 5.6, 4, 1), M(0x2d63c8, 0.7, { flatShading: true, surface: 'stone' })); roof.position.y = h + 4; roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; roof.castShadow = true; g.add(roof);
  const z = d / 2 + 0.05;
  for (const sx of [-1, 1]) for (const [y, ww, hh] of [[h * 0.42 + 0.8, 3, 3.6], [h * 0.82 + 0.4, 3, 3]]) windowAt(g, sx * w * 0.32, y, ww, hh, z);
  door(g, 0, 3.6, 5.6, z, 0x2d63c8);
  g.add(mesh(rbox(6.6, 0.45, 3, 0.1), M(0xd8202a, 0.6), 0, 7.0, z + 1.3));                                          // awning
  // red HUS shirts hanging from the cornice like flags
  const shirt = cv(128, 128, (x) => { x.fillStyle = '#d8202a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.font = '900 52px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HUS', 64, 66); });
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshStandardMaterial({ map: shirt, roughness: 0.8, side: THREE.DoubleSide })); f.position.set(sx * (w / 2 - 2.2), h - 2.2, d / 2 + 0.7); g.add(f); }
  const big = sign('HUS', 16, 6.0, { bg: '#d8202a', ink: '#ffffff', glow: '#ff6a70', size: 0.8 }); big.position.set(0, h + 7.6, d / 2 - 1.0); g.add(big);
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.5, 4.4, 0.5, 0.1), M(0xfff6e0, 0.55), sx * 6.4, h + 4.4, d / 2 - 1.3));
  // dust ring puffs at each landing
  const dust = new THREE.Group(); root.add(dust); const puffs = [];
  for (let k = 0; k < Math.max(1, bounces.length); k++) { const p = new THREE.Mesh(new THREE.TorusGeometry(1, 0.35, 8, 28), new THREE.MeshBasicMaterial({ color: 0xfff1e0, transparent: true, opacity: 0, depthWrite: false })); p.rotation.x = Math.PI / 2; p.position.y = 0.4; dust.add(p); puffs.push(p); }
  root.userData.tick = (t) => {
    let y = 0, sq = 0;
    bounces.forEach((b, i) => {
      const hh = heights[i] ?? 2.2, u = (t - b) / dur;
      if (u > -0.3 && u < 0) sq = Math.max(sq, smooth((u + 0.3) / 0.3) * 0.5);                      // crouch before the jump
      if (u >= 0 && u <= 1) { y = Math.max(y, hh * Math.sin(Math.PI * u)); sq = Math.max(sq, -Math.sin(Math.PI * u) * 0.4); }      // stretch in the air
      if (u > 1 && u < 1.45) sq = Math.max(sq, Math.sin(((u - 1) / 0.45) * Math.PI) * 0.7);          // squash on landing
      const lu = (t - (b + dur)) / 0.6, p = puffs[i];
      if (p) { if (lu >= 0 && lu < 1) { p.scale.setScalar(2 + lu * 14); p.material.opacity = (1 - lu) * 0.55; } else p.material.opacity = 0; }
    });
    g.position.y = y; g.scale.set(1 + sq * 0.06, 1 - sq * 0.075, 1 + sq * 0.06);
  };
  root.userData.tick(-99);
  return shadowed(root);
}

// ───────────────────────────── 1 · Petryk: the rabbit house ─────────────────────────────
export function rabbitHouse({ w = 24, h = 12, d = 14 } = {}) {
  const g = new THREE.Group(), fur = M(0xf3ece0, 0.9, { surface: 'stucco', repeat: 3 }), pink = M(0xffb3c7, 0.8), white = M(0xffffff, 0.6);
  g.add(mesh(rbox(w, h, d, 0.8), fur, 0, h / 2 + 0.6, 0)); g.add(mesh(rbox(w + 1.2, 0.9, d + 1.2, 0.3), M(0xc9a97a, 0.85, { surface: 'stone' }), 0, 0.45, 0));
  // two big ears (rounded slabs, pink inside), tilted outwards, with a little bend
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(sx * w * 0.24, h + 0.6, -1); ear.rotation.z = -sx * 0.18; g.add(ear);
    ear.add(mesh(rbox(5.2, 15, 2.6, 1.2), fur, 0, 7.5, 0)); ear.add(mesh(rbox(3.2, 12.6, 0.5, 0.8), pink, 0, 7.6, 1.2));
    const tip = mesh(new THREE.SphereGeometry(1.0, 10, 8), fur, sx * 0.5, 15.2, 0); ear.add(tip);
  }
  // face on the front: eyes, nose, whiskers, a big smile with two buck teeth around the door
  const z = d / 2 + 0.05;
  for (const sx of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(1.7, 16, 12), white, sx * 5.2, h - 1.8, z + 0.2)); const pu = mesh(new THREE.SphereGeometry(0.85, 12, 10), M(0x1d1620, 0.3), sx * 5.0, h - 1.9, z + 1.4); g.add(pu); g.add(mesh(new THREE.SphereGeometry(0.28, 8, 6), white, sx * 4.7, h - 1.4, z + 2.0)); for (const dy of [-0.7, 0, 0.7]) { const wh = mesh(rbox(5.2, 0.12, 0.12, 0.04), M(0x5a4a3a, 0.6), sx * 10.3, 3.9 + dy * 1.1, z + 0.6); wh.rotation.z = sx * dy * 0.2; g.add(wh); } }
  g.add(mesh(new THREE.SphereGeometry(1.2, 14, 10), M(0xff6f9a, 0.4), 0, 5.8, z + 1.0));
  g.add(mesh(rbox(3.4, 5.6, 0.4, 0.2), M(0x8a5a2a, 0.6, { surface: 'wood' }), 0, 3.4, z + 0.2));
  for (const sx of [-1, 1]) g.add(mesh(rbox(1.6, 2.4, 0.5, 0.25), white, sx * 1.0, 6.1 - 0.8, z + 0.7));
  for (const sx of [-1, 1]) windowAt(g, sx * 8.0, 4.4, 3, 3.2, z, 0xffffff);
  // fluffy tail at the back, carrot garden at the front
  g.add(mesh(new THREE.SphereGeometry(3.2, 14, 10), white, 0, 4.2, -d / 2 - 2.2));
  const R = rng(9); const carrots = new THREE.Group(); g.add(carrots);
  for (let i = 0; i < 30; i++) { const c = new THREE.Group(); c.position.set(-9 + (i % 10) * 2, 0, z + 5 + Math.floor(i / 10) * 1.8 + R() * 0.4); const body = mesh(new THREE.ConeGeometry(0.34, 1.1, 8), M(0xf28a1c, 0.6), 0, 0.5, 0); body.rotation.x = Math.PI; c.add(body); for (let k = 0; k < 3; k++) { const lf = mesh(new THREE.ConeGeometry(0.16, 0.9, 5), M(0x3fae3a, 0.7), (k - 1) * 0.14, 1.4, 0); lf.rotation.z = (k - 1) * 0.35; c.add(lf); } carrots.add(c); }
  const nm = sign('PETRYK', 8, 2.4, { bg: '#ffd1de', ink: '#7a2a4a', glow: '#ffb3c7', size: 0.7 }); nm.position.set(0, h + 0.2, z + 1.2); nm.scale.setScalar(0.8); g.add(nm);
  return shadowed(g);
}

// ───────────────────────────── 6 · mewing ─────────────────────────────
export function mewingShop({ w = 24, h = 11, d = 14 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(w, h, d, 0.4), M(0x1a2a52, 0.8, { surface: 'brick', repeat: 4 }), 0, h / 2, 0));
  g.add(mesh(rbox(w + 1, 0.8, d + 1, 0.2), M(0xe9e3d5, 0.6), 0, h + 0.4, 0));
  const z = d / 2 + 0.05;
  g.add(mesh(rbox(w - 4, 6.2, 0.4, 0.1), M(0xe9e3d5, 0.5), -2.5, 4.2, z)); g.add(mesh(rbox(w - 4.8, 5.6, 0.44, 0.08), GL(0xc9ecff, 0x36607f), -2.5, 4.2, z + 0.04));
  for (let i = 1; i < 4; i++) g.add(mesh(rbox(0.18, 5.6, 0.3, 0.03), M(0xe9e3d5, 0.5), -2.5 - (w - 4.8) / 2 + (i * (w - 4.8)) / 4, 4.2, z + 0.25));
  door(g, w / 2 - 3, 3, 5.4, z, 0xc9302c, 0xe9e3d5);
  // chair + mirror seen through the glass
  g.add(mesh(rbox(1.8, 3, 1.8, 0.2), M(0xc9302c, 0.5), -5, 2.4, 0)); g.add(mesh(rbox(5, 4.2, 0.2, 0.05), M(0xdff3ff, 0.1, { metalness: 0.9, surface: 'none' }), -5, 5.2, -d / 2 + 0.4));
  // barber pole
  const pole = new THREE.Group(); pole.position.set(w / 2 + 1.2, 6.2, z + 0.6); g.add(pole);
  const stripe = cv(64, 256, (x) => { for (let i = -4; i < 12; i++) { x.fillStyle = ['#d8202a', '#ffffff', '#2d63c8'][((i % 3) + 3) % 3]; x.beginPath(); x.moveTo(0, i * 32); x.lineTo(64, i * 32 - 32); x.lineTo(64, i * 32); x.lineTo(0, i * 32 + 32); x.fill(); } }); stripe.wrapS = stripe.wrapT = THREE.RepeatWrapping;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 4.4, 16), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.4 })); pole.add(cyl);
  for (const sy of [-1, 1]) pole.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.35, 16), M(0xd9d9d9, 0.3, { metalness: 0.8 }), 0, sy * 2.3, 0));
  // the giant jaw sign: a chin outline and a finger pressing it
  const jaw = cv(512, 384, (x, W, H) => { x.fillStyle = '#0d1530'; x.fillRect(0, 0, W, H); x.lineWidth = 14; x.strokeStyle = '#7fe8ff'; x.shadowColor = '#46d6ff'; x.shadowBlur = 24; x.beginPath(); x.moveTo(70, 60); x.quadraticCurveTo(70, 300, 256, 340); x.quadraticCurveTo(442, 300, 442, 60); x.stroke(); x.fillStyle = '#ffd9b0'; x.shadowBlur = 0; x.beginPath(); x.roundRect(236, 250, 40, 150, 20); x.fill(); x.fillStyle = '#7fe8ff'; x.font = '900 58px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('MEWING', 256, 140); });
  const js = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 7.2), new THREE.MeshBasicMaterial({ map: jaw, toneMapped: false })); js.position.set(-3, h + 5.2, d / 2 - 1.2); g.add(js);
  g.add(mesh(rbox(10.2, 7.8, 0.5, 0.15), M(0x20202a, 0.5), -3, h + 5.2, d / 2 - 1.5));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.4, 4.4, 0.4, 0.08), M(0x20202a, 0.5), -3 + sx * 4.4, h + 2.4, d / 2 - 1.5));
  const nm = sign('JAWLINE CUTS', 9, 1.6, { bg: '#0d1530', ink: '#7fe8ff', glow: '#46d6ff', size: 0.62 }); nm.position.set(-2.5, 8.4, z + 0.4); g.add(nm);
  g.userData.pole = cyl; g.userData.tick = (t) => { stripe.offset.y = -t * 0.3; };
  return shadowed(g);
}

// ───────────────────────────── 7 · NPC ─────────────────────────────
export function npcHouse({ w = 26, h = 12, d = 14, n = 4 } = {}) {
  const g = new THREE.Group(), grey = M(0xa7aeb8, 0.9, { surface: 'stucco', repeat: 3 });
  g.add(mesh(rbox(w, h, d, 0.2), grey, 0, h / 2, 0)); g.add(mesh(rbox(w + 0.6, 0.6, d + 0.6, 0.1), M(0x7e8590, 0.8), 0, h + 0.3, 0));
  const z = d / 2 + 0.05;
  for (let f = 0; f < 2; f++) for (let c = 0; c < n; c++) { const x = (c - (n - 1) / 2) * (w / n); if (f === 0 && c === Math.floor(n / 2)) continue; windowAt(g, x, 3.4 + f * 4.7, 2.6, 2.8, z, 0xdfe3e8, GL(0xc8d0d8, 0x2a3038)); }
  door(g, 0, 3.2, 5, z, 0x6d7480, 0xdfe3e8);
  const nm = sign('NPC', 7, 2.6, { bg: '#2a2f38', ink: '#e8ecf2', glow: '#9aa5b5', size: 0.7 }); nm.position.set(0, h + 3.2, d / 2 - 1.0); g.add(nm);
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.4, 3.4, 0.4, 0.08), M(0x7e8590, 0.7), sx * 2.6, h + 1.6, d / 2 - 1.2));
  return shadowed(g);
}

// ───────────────────────────── 8 · press F ─────────────────────────────
export function funeralHome({ w = 28, h = 13, d = 15 } = {}) {
  const g = new THREE.Group(), stone = M(0x5c5f6a, 0.85, { surface: 'stone', repeat: 3 }), white = M(0xe8e6e0, 0.6);
  g.add(mesh(rbox(w, h, d, 0.3), stone, 0, h / 2 + 0.6, 0)); g.add(mesh(rbox(w + 1.2, 1.2, d + 1.2, 0.2), M(0x3f424b, 0.85, { surface: 'stone' }), 0, 0.6, 0));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.02, w * 0.74, 4.4, 4, 1), M(0x2a2c34, 0.8, { flatShading: true, surface: 'stone' })); roof.position.y = h + 2.8; roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; roof.castShadow = true; g.add(roof);
  const z = d / 2;
  for (let i = 0; i < 4; i++) { const x = -5.4 + i * 3.6; g.add(mesh(new THREE.CylinderGeometry(0.7, 0.8, h - 1.4, 16), white, x, (h - 1.4) / 2 + 1.2, z + 2.4)); }
  g.add(mesh(rbox(15.6, 1.2, 4.6, 0.15), white, 0, h - 0.4, z + 2.4));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 8.2, 3.4, 3, 1), white); ped.rotation.z = Math.PI; ped.rotation.y = Math.PI / 2; ped.scale.set(0.3, 1, 1); ped.position.set(0, h + 1.8, z + 2.4); g.add(ped);
  door(g, 0, 3.2, 6, z + 0.05, 0x1a1a1f, 0xe8e6e0);
  // carpet to the door
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 22), M(0x7a1424, 0.85, { surface: 'fabric' })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.08, z + 12); rug.receiveShadow = true; g.add(rug);
  // the F: a wreath ring and a big F
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.5, 10, 32), M(0x2f6a3a, 0.9, { surface: 'fabric' })); ring.position.set(0, h - 4.4, z + 0.5); g.add(ring);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: cv(256, 256, (x) => { x.clearRect(0, 0, 256, 256); x.fillStyle = '#f4f1ea'; x.shadowColor = '#fff'; x.shadowBlur = 20; x.font = '900 210px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('F', 128, 138); }) })); f.position.set(0, h - 4.4, z + 0.62); g.add(f);
  // lilies along the front
  const R = rng(17);
  for (let i = 0; i < 26; i++) { const x = (i / 25 - 0.5) * (w - 2), fl = new THREE.Group(); fl.position.set(x, 0, z + 5.6 + R() * 1.4); fl.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0 + R() * 0.5, 5), M(0x2f6a3a, 0.8), 0, 0.6, 0)); fl.add(mesh(new THREE.SphereGeometry(0.34, 8, 6), M(0xffffff, 0.6), 0, 1.3, 0)); g.add(fl); }
  const bigF = cv(512, 512, (x, W, H) => { x.fillStyle = '#0d0d12'; x.fillRect(0, 0, W, H); x.strokeStyle = '#ffffff'; x.lineWidth = 16; x.strokeRect(14, 14, W - 28, H - 28); x.fillStyle = '#ffffff'; x.shadowColor = '#bcd6ff'; x.shadowBlur = 40; x.font = '900 400px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('F', W / 2, H * 0.55); });
  const bf = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), new THREE.MeshBasicMaterial({ map: bigF, toneMapped: false })); bf.position.set(0, h + 10.6, z + 1.0); g.add(bf);
  g.add(mesh(rbox(10.4, 10.4, 0.6, 0.2), M(0x1c1c24, 0.5), 0, h + 10.6, z + 0.6));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.5, 5.6, 0.5, 0.1), M(0x1c1c24, 0.5), sx * 4.4, h + 3.4, z + 0.6));
  const nm = sign('REST IN PEACE', 11, 1.6, { bg: '#16161c', ink: '#e8e6e0', glow: '#fff', size: 0.58 }); nm.position.set(0, 7.2, z + 4.0); g.add(nm);
  return shadowed(g);
}

// ───────────────────────────── street dressing ─────────────────────────────
export function streetLamp({ height = 10, color = 0xffd27a } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.24, height, 8), M(0x23262e, 0.5, { metalness: 0.6 }), 0, height / 2, 0));
  const arm = mesh(rbox(2.4, 0.18, 0.18, 0.04), M(0x23262e, 0.5, { metalness: 0.6 }), 1.0, height - 0.2, 0); g.add(arm);
  g.add(mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshBasicMaterial({ color, toneMapped: false }), 2.1, height - 0.55, 0));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false })); glow.position.set(2.1, height - 0.55, 0); g.add(glow);
  return shadowed(g);
}

export function stringLights({ a = [-10, 9, 0], b = [10, 9, 0], sag = 1.4, n = 22, seed = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed), cols = [0xff5a5a, 0xffd23f, 0x4fd1ff, 0xff8be0, 0x7dff8a];
  const wire = []; for (let i = 0; i <= 24; i++) { const u = i / 24; wire.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * sag, a[2] + (b[2] - a[2]) * u)); }
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: 0x15151b })));
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), n), m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; m4.makeTranslation(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * sag - 0.25, a[2] + (b[2] - a[2]) * u); bulbs.setMatrixAt(i, m4); bulbs.setColorAt(i, c.set(cols[Math.floor(R() * cols.length)])); }
  g.add(bulbs);
  g.userData.tick = (t) => { bulbs.material.color.setScalar(0.85 + 0.15 * Math.sin(t * 3)); };
  return g;
}

// ───────────────────────────── one wrapper for any house of the street (reactions) ─────────────────────────────
/** house `k` (0 rabbit, 1 six-seven, 2 HUS, 3 flat house + log-man, 4 ice stadium, 5 mewing, 6 NPC, 7 funeral) that can
 *  `shakes` (local times; tremble decaying over ~1 s, `amp` studs) and `jumps` ([time, height]) as a whole. */
export function streetHouse({ k = 0, shakes = [], amp = 0.35, jumps = [], knocks = [], bounces = [], heights = [] } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  let h;
  if (k === 0) h = P.rabbitHouse({});
  else if (k === 1) { h = P.house67({}); h.position.z = -2; }
  else if (k === 2) h = P.husHouse({ bounces, heights, dur: 0.22 });
  else if (k === 3) { h = new THREE.Group(); h.add(P.house({ w: 26, h: 12, d: 14, color: 0x9fc2e8, roof: 0x2a3550, seed: 4, wall: 'stucco' })); const ck = P.clockSign({ text: '3:00 AM', w: 6.4, h: 2.4 }); ck.position.set(0, 9.0, 8.3); h.add(ck); const lg = P.tungBat({ s: 1.5, knocks }); lg.position.set(0, 12.2, -0.5); h.add(lg); }
  else if (k === 4) { h = P.iceStadium({}); h.position.z = -3; }
  else if (k === 5) h = P.mewingShop({});
  else if (k === 6) h = P.npcHouse({});
  else h = P.funeralHome({});
  body.add(h);
  const ticks = []; h.traverse((o) => { if (o.userData && o.userData.tick) ticks.push(o.userData.tick); });
  root.userData.tick = (t) => {
    for (const f of ticks) f(t);
    let x = 0, z = 0, rz = 0, y = 0;
    for (const s0 of shakes) { const u = t - s0; if (u >= 0 && u < 1.4) { const d = Math.exp(-3.2 * u); x += Math.sin(u * 46) * amp * d; z += Math.cos(u * 38) * amp * 0.5 * d; rz += Math.sin(u * 41) * 0.012 * (amp / 0.35) * d; } }
    for (const [j0, jh] of jumps) { const u = (t - j0) / 0.34; if (u >= 0 && u <= 1) y = Math.max(y, jh * Math.sin(Math.PI * u)); }
    body.position.set(x, y, z); body.rotation.z = rz;
  };
  root.userData.tick(-99);
  return root;
}
