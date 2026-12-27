/**
 * MEME PROPS – "In this town, every house is a meme."
 * ---------------------------------------------------------------------------
 * Same rules as props.js (Group out, options in, studs, toonMat surfaces, deterministic); re-exported from props.js.
 * Everything faces +Z and stands on y = 0. `tick(t)` (local scene seconds) animates the live ones.
 *
 *  house67          a house built as the numerals 6 (red brick) and 7 (blue stucco): glass atrium in the loop of the 6, door, windows
 *  skibidiToilet    giant glossy toilet with a door, window and water; `userData.headAt` = where the singing head comes out
 *  tungBat          Tung Tung Tung Sahur: wooden log-man with a huge face and a bat; `knocks` = local times of each swing
 *  clockSign        red LED clock sign ("3:00 AM")
 *  iceStadium       small stadium house, blue brick, snowy roof with icicles, floodlights, sign; smallPitch = its frozen lawn
 *  landShark        blocky shark on stubby legs and sneakers (walks, wags its tail)
 *  bankDuck         a duck in a suit and tie;  duckBank  columned bank with a podium (userData.duckAt) and gold sign
 *  cornField        swaying instanced corn;  roadSign  big roadside sign ("WELCOME TO OHIO")
 *  welcomeGate      two posts and a wooden banner across the road
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const GL = () => M(0x5f92c4, 0.5, { metalness: 0.1, surface: 'none', emissive: 0x16283c, emissiveIntensity: 0.25 });
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const PORCELAIN = (c = 0xffffff) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: 0x2a2f38, emissiveIntensity: 0.55 });
const BOARD = (text, w, h, { bg = '#f1d9a0', ink = '#3a2410', edge = '#8a5a2a', font = '"Arial Black", Impact, sans-serif', size = 0.5 } = {}) =>
  cv(512, Math.round(512 * h / w), (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = edge; x.lineWidth = 14; x.strokeRect(7, 7, W - 14, H - 14); x.fillStyle = ink; x.font = `900 ${H * size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 4, W - 50); });

// ───────────────────────────── 67 · the house ─────────────────────────────
export function house67({ H = 26, W = 15, T = 5.6, D = 13, gap = 3 } = {}) {
  const g = new THREE.Group();
  const red = M(0xe94b3c, 0.8, { surface: 'brick', repeat: 5 }), blue = M(0x2d63c8, 0.8, { surface: 'stucco', repeat: 3 }), trimW = M(0xfff6e0, 0.55), gl = GL();
  const bar = (m, x, y, w, h, z = 0) => { g.add(mesh(rbox(w, h, D, 0.4), m, x, y, z)); };
  const x6 = -(W + gap) / 2, x7 = (W + gap) / 2;
  // the 6
  bar(red, x6 - W / 2 + T / 2, H / 2, T, H);                  // left spine
  bar(red, x6, H - T / 2, W, T);                              // top
  bar(red, x6, H / 2 + 0.2, W, T * 0.8);                      // middle
  bar(red, x6, T / 2, W, T);                                  // bottom
  bar(red, x6 + W / 2 - T / 2, H * 0.27, T, H * 0.54);        // right lower
  // glass atrium in the loop of the 6
  const loopW = W - 2 * T + 0.2, loopH = H / 2 - T * 0.5 - T * 0.4 - 0.2, loopY = T + loopH / 2 - 0.2;
  g.add(mesh(rbox(loopW, loopH, 0.5, 0.05), gl, x6 + (T - T) / 2, loopY + 0.2, D / 2 - 1.2));
  for (let i = 1; i < 3; i++) g.add(mesh(rbox(0.22, loopH, 0.3, 0.04), trimW, x6 - loopW / 2 + (i * loopW) / 3, loopY + 0.2, D / 2 - 0.9));
  g.add(mesh(rbox(loopW, 0.22, 0.3, 0.04), trimW, x6, loopY + 0.2 + loopH * 0.05, D / 2 - 0.9));
  // the 7 : a bar across the top and one long slanted stroke
  bar(blue, x7, H - T / 2, W, T);
  const sx0 = x7 + W / 2 - T * 0.5, sx1 = x7 - W * 0.12, sy0 = H - T * 0.9, sy1 = T * 0.5, len = Math.hypot(sx0 - sx1, sy0 - sy1) + T * 0.4, ang = Math.atan2(sx0 - sx1, sy0 - sy1);
  const slant = mesh(rbox(T, len, D, 0.4), blue, (sx0 + sx1) / 2, (sy0 + sy1) / 2, 0); slant.rotation.z = ang; g.add(slant);
  // door in the bottom bar of the 6
  const dw = 2.8, dh = 4.4;
  g.add(mesh(rbox(dw + 0.6, dh + 0.5, 0.3, 0.08), trimW, x6 - 0.2, dh / 2 + 0.5, D / 2 + 0.04));
  g.add(mesh(rbox(dw, dh, 0.34, 0.08), M(0x2b6a3c, 0.55, { surface: 'wood' }), x6 - 0.2, dh / 2 + 0.55, D / 2 + 0.1));
  g.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), M(0xd9b24a, 0.3, { metalness: 0.7 }), x6 - 0.2 + dw * 0.32, dh * 0.5 + 0.5, D / 2 + 0.34));
  g.add(mesh(rbox(dw + 2.2, 0.35, 2.0, 0.1), M(0xf3c623, 0.6), x6 - 0.2, dh + 1.1, D / 2 + 0.9));                   // porch roof
  // windows on every stroke
  const win = (x, y, ww = 1.7, wh = 2.1, z = D / 2) => { g.add(mesh(rbox(ww + 0.4, wh + 0.4, 0.2, 0.06), trimW, x, y, z + 0.05)); g.add(mesh(rbox(ww, wh, 0.24, 0.04), gl, x, y, z + 0.08)); };
  [H * 0.62, H * 0.84].forEach((y) => win(x6 - W / 2 + T / 2, y));
  win(x6 + 1.5, H - T / 2, 2.2, 2.0); win(x6 - 3, H - T / 2, 2.2, 2.0); win(x6 + 3.8, H - T / 2, 2.2, 2.0);
  win(x6 + W / 2 - T / 2, H * 0.27 + 2.2, 1.8, 2.1);
  win(x7 - 3.3, H - T / 2, 2.2, 2.0); win(x7 + 0.6, H - T / 2, 2.2, 2.0); win(x7 + 4.4, H - T / 2, 2.2, 2.0);
  for (let i = 0; i < 4; i++) { const u = 0.18 + i * 0.2, x = sx0 + (sx1 - sx0) * u * 1.25, y = sy0 + (sy1 - sy0) * u * 1.25 - 1.2; win(x, y, 1.5, 1.9, D / 2 - 0.0 + 0.0); }
  // roof caps + two little chimneys so it reads as a building
  for (const [x, w] of [[x6, W], [x7, W]]) g.add(mesh(rbox(w + 0.5, 0.5, D + 0.5, 0.1), trimW, x, H + 0.1, 0));
  g.add(mesh(rbox(1.6, 3.2, 1.6, 0.1), M(0xb5452f, 0.8, { surface: 'brick' }), x6 - 3, H + 1.9, -2)); g.add(mesh(rbox(1.6, 3.2, 1.6, 0.1), M(0xb5452f, 0.8, { surface: 'brick' }), x7 + 3, H + 1.9, -2));
  // a little neon "67" over the door so nobody doubts it
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.3), new THREE.MeshBasicMaterial({ map: cv(256, 105, (x, W2, H2) => { x.fillStyle = '#10131c'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#ffd51a'; x.lineWidth = 6; x.strokeRect(5, 5, W2 - 10, H2 - 10); x.fillStyle = '#ffe14a'; x.shadowColor = '#ffcf00'; x.shadowBlur = 16; x.font = '900 82px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('6 7', W2 / 2, H2 / 2 + 4); }), toneMapped: false }));
  sign.position.set(x6 - 0.2, dh + 2.9, D / 2 + 0.35); g.add(sign);
  g.userData.size = { H, W: 2 * W + gap, D, door: [x6 - 0.2, D / 2 + 1.0] };
  return shadowed(g);
}

// ───────────────────────────── Skibidi toilet ─────────────────────────────
export function skibidiToilet({ s = 1 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(s);
  const P = PORCELAIN(), P2 = PORCELAIN(0xf1f4fa), METAL = M(0xcfd6e0, 0.25, { metalness: 0.9, surface: 'metal' });
  // pedestal + bowl (lathe), elliptical (deeper than wide)
  const prof = [[0.01, 0], [3.4, 0], [3.8, 0.4], [3.6, 1.6], [3.3, 3.2], [4.6, 4.6], [6.2, 6.0], [7.2, 7.4], [7.5, 8.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const bowl = mesh(new THREE.LatheGeometry(prof, 40), P, 0, 0, 2.2); bowl.scale.z = 1.22; body.add(bowl);
  const rim = mesh(new THREE.TorusGeometry(7.15, 0.55, 14, 48), P, 0, 8.0, 2.2); rim.rotation.x = Math.PI / 2; rim.scale.y = 1.22; body.add(rim);
  // inner shell: darker porcelain + the water
  const inner = mesh(new THREE.LatheGeometry([[0.01, 5.6], [4.2, 5.6], [6.2, 6.9], [6.9, 8.0]].map(([r, y]) => new THREE.Vector2(r, y)), 40), M(0xdfe6f0, 0.2, { surface: 'none', side: THREE.BackSide }), 0, 0.02, 2.2); inner.scale.z = 1.22; body.add(inner);
  const water = mesh(new THREE.CircleGeometry(5.2, 40), M(0x64c8ff, 0.05, { surface: 'none', metalness: 0.2, emissive: 0x1a6fa0, emissiveIntensity: 0.4 }), 0, 6.5, 2.2); water.rotation.x = -Math.PI / 2; water.scale.y = 1.22; body.add(water);
  const ring = mesh(new THREE.TorusGeometry(4.0, 0.12, 6, 40), M(0xffffff, 0.2, { surface: 'none', transparent: true, opacity: 0.8 }), 0, 6.55, 2.2); ring.rotation.x = Math.PI / 2; ring.scale.y = 1.22; body.add(ring);
  // seat (raised, leaning on the tank) + tank
  const seat = mesh(new THREE.TorusGeometry(6.5, 0.4, 10, 40), M(0x1d4fd8, 0.3), 0, 8.5, 2.2); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.22; body.add(seat);
  body.add(mesh(rbox(13.5, 11, 4.6, 0.9), P, 0, 11.5, -5.2)); body.add(mesh(rbox(14.6, 1.1, 5.4, 0.45), P2, 0, 17.4, -5.2));
  const lever = new THREE.Group(); lever.position.set(-5.4, 14.2, -2.7); body.add(lever);
  lever.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.2, 10).rotateX(Math.PI / 2), METAL)); lever.add(mesh(rbox(2.6, 0.4, 0.4, 0.15), METAL, 1.1, 0, 0.6));
  // house touches: a round window on the tank, a little door on the pedestal, a pipe chimney, a WC plate
  const win = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 24).rotateX(Math.PI / 2), GL(), 3.2, 12.8, -2.8); body.add(win);
  body.add(mesh(new THREE.TorusGeometry(1.7, 0.22, 8, 24), M(0x1d4fd8, 0.4), 3.2, 12.8, -2.75));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.5), new THREE.MeshBasicMaterial({ map: BOARD('WC', 4.2, 1.5, { bg: '#1d4fd8', ink: '#ffffff', edge: '#ffffff', size: 0.7 }), toneMapped: false })); plate.position.set(-3.0, 12.4, -2.88); body.add(plate);
  const pipe = mesh(new THREE.CylinderGeometry(0.55, 0.55, 5, 12), METAL, 5.4, 20, -5.8); body.add(pipe);
  const door = mesh(rbox(2.0, 2.6, 0.3, 0.1), M(0xf3c623, 0.5, { surface: 'wood' }), 0, 1.6, 4.1); body.add(door);
  g.userData.headAt = [0, 6.4 * s, 2.2 * s];
  g.userData.tick = (t) => { water.rotation.z = t * 0.9; ring.scale.x = 1 + Math.sin(t * 2.2) * 0.04; ring.scale.y = 1.22 + Math.sin(t * 2.2) * 0.05; lever.rotation.z = Math.sin(t * 3.4) * 0.05; };
  g.userData.tick(0);
  return shadowed(g);
}

// ───────────────────────────── Tung Tung Tung Sahur ─────────────────────────────
export function tungBat({ s = 1, knocks = [], knockDur = 0.34 } = {}) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); rig.scale.setScalar(s);
  const wood = M(0xc88a45, 0.62, { surface: 'wood', repeat: 2 }), dark = M(0x15110e, 0.5), white = M(0xffffff, 0.3);
  // log body: fat lathe, flat bottom, rounded top
  const rad = (y) => (y < 0.6 ? 2.0 + y * 0.6 : y > 8.4 ? 2.8 * Math.sqrt(Math.max(0, 1 - ((y - 8.4) / 2.0) ** 2)) + 0.05 : 2.45 + 0.35 * Math.sin((y - 0.6) / 7.8 * Math.PI));
  const pts = []; for (let i = 0; i <= 24; i++) { const y = (i / 24) * 10.4; pts.push(new THREE.Vector2(Math.max(0.02, rad(y)), 2.6 + y)); }
  const log = mesh(new THREE.LatheGeometry(pts, 32), wood); rig.add(log);
  const topCap = mesh(new THREE.CircleGeometry(2.0, 24), M(0xe5b878, 0.7, { surface: 'wood' }), 0, 2.6, 0); topCap.rotation.x = Math.PI / 2; rig.add(topCap);
  // face: huge eyes, brows, a wide grin with teeth
  const fy = 9.0, fz = rad(fy - 2.6) + 0.04;
  for (const sx of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.95, 20, 16), white, sx * 1.05, fy + 0.9, fz - 0.35); e.scale.z = 0.5; rig.add(e);
    rig.add(mesh(new THREE.SphereGeometry(0.42, 14, 12), dark, sx * 0.98, fy + 0.85, fz + 0.12));
    rig.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), white, sx * 0.86, fy + 1.05, fz + 0.5));
    const br = mesh(rbox(1.5, 0.28, 0.3, 0.1), dark, sx * 1.1, fy + 2.15, fz - 0.1); br.rotation.z = -sx * 0.32; rig.add(br);
  }
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.9), new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, map: cv(320, 190, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#6b1520'; x.strokeStyle = '#15110e'; x.lineWidth = 12; x.beginPath(); x.moveTo(16, 24); x.quadraticCurveTo(W / 2, H * 1.25, W - 16, 24); x.quadraticCurveTo(W / 2, 46, 16, 24); x.fill(); x.stroke(); x.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const u = 0.2 + i * 0.12; x.fillRect(W * u - 11, 38 + Math.sin(u * 3.14) * 10 + (i % 2 ? 2 : 0), 20, 22); } }) }));
  mouth.position.set(0, fy - 0.55, fz + 0.18); rig.add(mouth);
  // stick legs with round black shoes
  const legs = [];
  for (const sx of [-1, 1]) { const l = new THREE.Group(); l.position.set(sx * 1.0, 2.7, 0); rig.add(l); l.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.6, 8), dark, 0, -1.3, 0)); l.add(mesh(new THREE.SphereGeometry(0.7, 12, 10), dark, 0, -2.65, 0.28)); legs.push(l); l.children[1].scale.set(1, 0.5, 1.4); }
  // arms: left rests; right holds the club
  const armL = new THREE.Group(); armL.position.set(-2.6, 8.0, 0.2); rig.add(armL); armL.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 3.2, 8), dark, 0, -1.6, 0)); armL.add(mesh(new THREE.SphereGeometry(0.55, 10, 8), dark, 0, -3.25, 0)); armL.rotation.z = 0.28;
  const armR = new THREE.Group(); armR.position.set(2.6, 8.0, 0.2); rig.add(armR); armR.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 3.2, 8), dark, 0, -1.6, 0)); armR.add(mesh(new THREE.SphereGeometry(0.55, 10, 8), dark, 0, -3.25, 0));
  const clubPts = [[0.01, 0], [0.22, 0.05], [0.26, 1.6], [0.4, 3.2], [0.62, 4.6], [0.7, 5.8], [0.66, 6.2], [0.01, 6.3]].map(([r, y]) => new THREE.Vector2(r, y));
  const club = mesh(new THREE.LatheGeometry(clubPts, 18), M(0xf0c987, 0.5, { surface: 'wood' }), 0, -3.0, 0.3); club.scale.setScalar(1.5); club.rotation.x = -Math.PI / 2 + 0.25; club.position.set(0, -3.25, 0.5); armR.add(club);
  const hit = []; // swing curve for each knock
  g.userData.knocks = knocks;
  g.userData.tick = (t) => {
    let up = 0, strike = 0;
    for (const k of knocks) { const u = (t - k) / knockDur; if (u > -0.55 && u < 1.4) { const wind = smooth(clamp01((u + 0.55) / 0.5)), fall = u < 0 ? 0 : smooth(clamp01(u / 0.28)), back = u > 0.28 ? smooth(clamp01((u - 0.28) / 1.1)) : 0; up = Math.max(up, wind * (1 - fall) + back * 0.0); strike = Math.max(strike, fall * (1 - back)); } }
    const ready = 0.35 + Math.sin(t * 2.1) * 0.05;
    armR.rotation.x = -(0.35 + up * 2.45 - strike * 0.0) + strike * 0.0; armR.rotation.x = -(ready + up * 2.3) + strike * (ready + 0.2);
    armR.rotation.z = -0.25 - up * 0.2;
    armL.rotation.x = Math.sin(t * 2.1 + 1) * 0.06; armL.rotation.z = 0.28 + Math.sin(t * 1.7) * 0.04;
    const hop = strike * 0.45 + Math.sin(t * 6.3) * 0.04; rig.position.y = hop * (strike > 0.2 ? 0.5 : 0.2); log.scale.set(1 + strike * 0.04, 1 - strike * 0.05, 1 + strike * 0.04);
    legs[0].rotation.x = Math.sin(t * 6.3) * 0.12; legs[1].rotation.x = -Math.sin(t * 6.3) * 0.12; rig.rotation.z = Math.sin(t * 2.1) * 0.025 + up * 0.04;
  };
  g.userData.tick(0);
  return shadowed(g);
}

/** red LED clock sign: "3:00 AM" */
export function clockSign({ text = '3:00 AM', w = 7, h = 2.6, arms = 1.3 } = {}) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(mesh(rbox(0.22, 0.22, arms, 0.05), M(0x2b2e36, 0.45, { metalness: 0.6 }), sx * w * 0.36, sy * h * 0.3, -0.2 - arms / 2)); // brackets into the wall behind
  g.add(mesh(rbox(w + 0.5, h + 0.5, 0.5, 0.15), M(0x15151b, 0.5), 0, 0, 0));
  const t = cv(512, Math.round(512 * h / w), (x, W, H) => { x.fillStyle = '#12090a'; x.fillRect(0, 0, W, H); x.fillStyle = '#ff2a2a'; x.shadowColor = '#ff3030'; x.shadowBlur = 24; x.font = `700 ${H * 0.72}px "Courier New", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 6, W - 40); });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); face.position.z = 0.27; g.add(face);
  g.userData.sign = 'wall';
  g.userData.tick = (tt) => { face.material.color.setScalar(0.85 + 0.15 * (Math.sin(tt * 9) > -0.6 ? 1 : 0.2)); };
  return shadowed(g);
}

// ───────────────────────────── Cole Palmer · the ice stadium ─────────────────────────────
export function iceStadium({ w = 34, h = 13, d = 14, seed = 5 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const blue = M(0x1c4fd0, 0.78, { surface: 'brick', repeat: 5 }), white = M(0xf4f9ff, 0.55), snow = M(0xffffff, 0.9, { surface: 'stucco', repeat: 3 }), ice = new THREE.MeshPhysicalMaterial({ color: 0xcfeeff, roughness: 0.08, transmission: 0.55, thickness: 0.8, ior: 1.31, transparent: true, opacity: 0.9 });
  g.add(mesh(rbox(w, h, d, 0.5), blue, 0, h / 2, 0));
  g.add(mesh(rbox(w + 0.6, 0.9, d + 0.6, 0.2), white, 0, h + 0.05, 0));
  // arches with warm lit windows
  const n = 5; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w / n); g.add(mesh(rbox(3.2, 5.2, 0.4, 0.12), white, x, 3.9, d / 2 + 0.06)); const arch = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), white, x, 6.5, d / 2 + 0.06); g.add(arch); g.add(mesh(rbox(2.6, 4.4, 0.45, 0.1), M(0xfff1b8, 0.4, { surface: 'none', emissive: 0xffd76a, emissiveIntensity: 0.55 }), x, 3.5, d / 2 + 0.12)); }
  // snowy roof, icicles hanging off the eave, a snow-capped tower on each side
  const roof = mesh(rbox(w + 1.4, 1.5, d + 1.4, 0.7), snow, 0, h + 0.95, 0); roof.scale.y = 1; g.add(roof);
  for (let i = 0; i < 46; i++) { const x = -w / 2 - 0.3 + (i / 45) * (w + 0.6), L = 0.9 + R() * 2.2; const c = mesh(new THREE.ConeGeometry(0.2 + R() * 0.12, L, 6), ice, x, h - 0.2 - L / 2 + 0.2, d / 2 + 0.55); c.rotation.x = Math.PI; g.add(c); }
  for (const sx of [-1, 1]) { g.add(mesh(rbox(4.6, h + 5, 4.6, 0.5), blue, sx * (w / 2 - 1.6), (h + 5) / 2, -d / 2 + 1.0)); g.add(mesh(new THREE.SphereGeometry(3.0, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), snow, sx * (w / 2 - 1.6), h + 5, -d / 2 + 1.0)); }
  // floodlight masts with real light
  for (const sx of [-1, 1]) {
    const m = new THREE.Group(); m.position.set(sx * (w / 2 + 5), 0, 3); g.add(m);
    m.add(mesh(new THREE.CylinderGeometry(0.35, 0.5, 21, 10), M(0xb8c2d2, 0.4, { metalness: 0.8, surface: 'metal' }), 0, 10.5, 0));
    m.add(mesh(rbox(5.4, 2.8, 0.7, 0.2), M(0x20252e, 0.5), 0, 21.5, 0));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) m.add(mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), -1.9 + c * 1.27, 21.9 - r * 1.0, 0.45));
  }
  // sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(22, 4), new THREE.MeshBasicMaterial({ map: cv(1024, 186, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#e9f8ff'); gr.addColorStop(1, '#8fd0ff'); x.fillStyle = '#0a2a7a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e9f8ff'; x.lineWidth = 10; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = gr; x.font = '900 128px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#7fd1ff'; x.shadowBlur = 18; x.fillText('COLD PALMER', W / 2, H / 2 + 6, W - 60); }), toneMapped: false })); sign.position.set(0, h + 3.2, d / 2 + 0.7); g.add(sign);
  g.add(mesh(rbox(22.8, 4.8, 0.3, 0.15), white, 0, h + 3.2, d / 2 + 0.5));
  // a stadium crowd silhouette on the roof line? no: a flag for the street
  g.userData.size = { w, h, d };
  return shadowed(g);
}

/** the frozen lawn in front of it: striped turf with white lines, patches of frost and snow (faces +Z, goal at -Z end) */
export function smallPitch({ w = 38, d = 30 } = {}) {
  const g = new THREE.Group();
  const tex = cv(1024, 800, (x, W, H) => {
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#2f9a4c' : '#36a955'; x.fillRect((i * W) / 12, 0, W / 12 + 1, H); }
    const r = rng(9); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(235,248,255,${0.04 + r() * 0.1})`; x.beginPath(); x.ellipse(r() * W, r() * H, 20 + r() * 70, 10 + r() * 40, r() * 3, 0, 6.28); x.fill(); }
    x.strokeStyle = 'rgba(255,255,255,0.92)'; x.lineWidth = 7; x.strokeRect(24, 24, W - 48, H - 48); x.beginPath(); x.moveTo(24, H / 2); x.lineTo(W - 24, H / 2); x.stroke(); x.beginPath(); x.arc(W / 2, H / 2, 90, 0, 6.28); x.stroke();
    x.strokeRect(W / 2 - 200, 24, 400, 160); x.strokeRect(W / 2 - 100, 24, 200, 66); x.strokeRect(W / 2 - 200, H - 184, 400, 160);
  });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(0xffffff, 0.92, { map: tex, surface: 'turf', repeat: 14 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.04; lawn.receiveShadow = true; g.add(lawn);
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.5, 0.9, d, 0.15), M(0xf4f9ff, 0.7), sx * (w / 2 + 0.3), 0.45, 0));
  g.add(mesh(rbox(w + 1, 0.9, 0.5, 0.15), M(0xf4f9ff, 0.7), 0, 0.45, d / 2 + 0.3));
  return g;
}

// ───────────────────────────── Ohio ─────────────────────────────
/** a land shark: slate back, white belly, fin, tail, teeth, sneakers; walks while it exists */
export function landShark({ s = 1, walk = 1, color = 0x7c93ad } = {}) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); rig.scale.setScalar(s);
  const C = M(color, 0.45, { surface: 'none' }), B = M(0xf4f6f8, 0.5, { surface: 'none' }), dark = M(0x16181c, 0.4);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), C); body.scale.set(1.35, 1.35, 3.2); body.position.set(0, 2.5, 0); body.castShadow = true; rig.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), B); belly.scale.set(1.2, 1.0, 2.9); belly.position.set(0, 2.05, 0.15); belly.castShadow = true; rig.add(belly);
  const fin = mesh(new THREE.ConeGeometry(0.75, 2.0, 4), C, 0, 4.4, -0.2); fin.scale.z = 0.35; fin.rotation.x = -0.25; rig.add(fin);
  const tail = new THREE.Group(); tail.position.set(0, 2.5, -3.1); rig.add(tail); const tf = mesh(new THREE.ConeGeometry(1.0, 2.5, 4), C, 0, 0.5, -0.6); tf.rotation.x = -Math.PI / 2 - 0.5; tf.scale.x = 0.35; tail.add(tf);
  const tf2 = mesh(new THREE.ConeGeometry(0.9, 2.0, 4), C, 0, -0.9, -0.6); tf2.rotation.x = -Math.PI / 2 + 0.6; tf2.scale.x = 0.35; tail.add(tf2);
  for (const sx of [-1, 1]) { rig.add(mesh(new THREE.SphereGeometry(0.34, 10, 8), B, sx * 0.9, 3.35, 2.45)); rig.add(mesh(new THREE.SphereGeometry(0.17, 8, 6), dark, sx * 0.97, 3.35, 2.73)); const fl = mesh(new THREE.ConeGeometry(0.5, 1.5, 4), C, sx * 1.45, 2.0, 0.6); fl.rotation.z = sx * 1.9; fl.scale.z = 0.3; rig.add(fl); }
  // jaw with teeth
  const jaw = new THREE.Group(); jaw.position.set(0, 1.55, 2.5); rig.add(jaw);
  jaw.add(mesh(rbox(1.7, 0.4, 1.7, 0.15), B, 0, -0.1, 0.55)); for (let i = -2; i <= 2; i++) jaw.add(mesh(new THREE.ConeGeometry(0.17, 0.5, 4), M(0xffffff, 0.3, { surface: 'none' }), i * 0.32, 0.25, 1.15));
  for (let i = -2; i <= 2; i++) { const tth = mesh(new THREE.ConeGeometry(0.15, 0.45, 4), M(0xffffff, 0.3, { surface: 'none' }), i * 0.32, 1.45, 3.4); tth.rotation.x = Math.PI; rig.add(tth); }
  rig.add(mesh(rbox(1.5, 0.12, 0.4, 0.05), dark, 0, 1.78, 3.5));
  // stubby legs + red sneakers
  const legs = [];
  for (const [x, z] of [[-0.85, 1.7], [0.85, 1.7], [-0.85, -1.4], [0.85, -1.4]]) { const l = new THREE.Group(); l.position.set(x, 1.3, z); rig.add(l); l.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 8), C, 0, -0.5, 0)); l.add(mesh(rbox(0.8, 0.45, 1.2, 0.2), M(0xe94b3c, 0.4), 0, -1.1, 0.25)); legs.push(l); }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 8, 24), M(0xf3c623, 0.4)); collar.position.set(0, 2.5, 2.2); collar.rotation.y = Math.PI / 2; collar.scale.set(1, 1.15, 1); rig.add(collar);
  g.userData.leash = [0, 2.1 * s, 3.3 * s];
  g.userData.tick = (t) => { const w = t * 7.4 * walk; legs[0].rotation.x = Math.sin(w) * 0.6; legs[3].rotation.x = Math.sin(w) * 0.6; legs[1].rotation.x = -Math.sin(w) * 0.6; legs[2].rotation.x = -Math.sin(w) * 0.6; rig.position.y = Math.abs(Math.sin(w)) * 0.14; rig.rotation.z = Math.sin(w) * 0.03; tail.rotation.y = Math.sin(w * 0.9) * 0.55; jaw.rotation.x = 0.05 + (Math.sin(t * 2.3) > 0.7 ? 0.35 : 0.03); };
  g.userData.tick(0);
  return shadowed(g);
}

/** a duck in a business suit: black jacket, white shirt, red tie, round glasses, stamps papers (head nods, wing flaps) */
export function bankDuck({ s = 1 } = {}) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); rig.scale.setScalar(s);
  const Y = M(0xffd934, 0.5, { surface: 'none' }), O = M(0xf08a1c, 0.5, { surface: 'none' }), suit = M(0x1b1d28, 0.6, { surface: 'fabric' }), shirt = M(0xffffff, 0.5, { surface: 'fabric' });
  const bd = mesh(new THREE.SphereGeometry(1, 24, 18), Y, 0, 2.2, 0); bd.scale.set(1.6, 1.8, 1.5); rig.add(bd);
  const jacket = mesh(rbox(3.0, 2.6, 2.6, 0.7), suit, 0, 1.95, 0.1); rig.add(jacket); rig.add(mesh(rbox(0.9, 2.2, 0.15, 0.06), shirt, 0, 2.05, 1.38));
  const tie = mesh(rbox(0.38, 1.7, 0.1, 0.05), M(0xe0272c, 0.4), 0, 1.9, 1.48); rig.add(tie);
  const head = new THREE.Group(); head.position.set(0, 4.2, 0.2); rig.add(head);
  head.add(mesh(new THREE.SphereGeometry(1.15, 22, 16), Y, 0, 0, 0));
  const bill = mesh(rbox(1.5, 0.45, 1.2, 0.2), O, 0, -0.25, 1.15); head.add(bill); const bill2 = mesh(rbox(1.3, 0.28, 0.9, 0.12), O, 0, -0.5, 1.05); head.add(bill2);
  for (const sx of [-1, 1]) { head.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), M(0x111111, 0.3), sx * 0.52, 0.28, 1.0)); const r = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 20), M(0x222222, 0.4)); r.position.set(sx * 0.52, 0.28, 1.03); head.add(r); }
  head.add(mesh(rbox(0.34, 0.06, 0.06, 0.02), M(0x222222, 0.4), 0, 0.3, 1.04));
  const wings = [-1, 1].map((sx) => { const w = new THREE.Group(); w.position.set(sx * 1.7, 2.7, 0); rig.add(w); const wm = mesh(rbox(0.6, 2.0, 1.2, 0.25), suit, sx * 0.2, -0.9, 0); w.add(wm); w.add(mesh(new THREE.SphereGeometry(0.4, 10, 8), Y, sx * 0.2, -2.0, 0)); return w; });
  for (const sx of [-1, 1]) rig.add(mesh(rbox(0.9, 0.3, 1.5, 0.12), O, sx * 0.7, 0.18, 0.45));
  g.userData.tick = (t) => { const k = (Math.sin(t * 3.2) + 1) / 2; head.rotation.x = 0.1 + k * 0.28; wings[0].rotation.z = -0.15 - Math.max(0, Math.sin(t * 6.4)) * 0.5; wings[1].rotation.z = 0.15 + Math.max(0, Math.sin(t * 6.4 + 1.6)) * 0.35; rig.position.y = Math.abs(Math.sin(t * 3.2)) * 0.08; };
  g.userData.tick(0);
  return shadowed(g);
}

/** a columned bank (faces +Z) with a gold sign, steps, a vault door and a podium on the porch for the duck (userData.duckAt) */
export function duckBank({ w = 26, h = 14, d = 16, seed = 3 } = {}) {
  const g = new THREE.Group(), stone = M(0xe9e2d0, 0.7, { surface: 'stone', repeat: 3 }), dark = M(0x6a5a44, 0.8, { surface: 'stone' }), gold = M(0xe6b422, 0.3, { metalness: 0.85, surface: 'none' });
  g.add(mesh(rbox(w, h, d, 0.4), stone, 0, h / 2 + 1.0, 0));
  for (let i = 0; i < 4; i++) g.add(mesh(rbox(w + 4 - i * 0.7, 0.5, d + 7 - i * 1.4, 0.1), dark, 0, 0.25 + i * 0.25, 4.5 - i * 0.2)); // steps? kept low, wide
  for (let i = 0; i < 5; i++) { const x = (i - 2) * (w / 5.3); const c = mesh(new THREE.CylinderGeometry(0.85, 0.95, h - 1.6, 16), stone, x, (h - 1.6) / 2 + 1.5, d / 2 + 2.4); g.add(c); g.add(mesh(rbox(2.4, 0.5, 2.4, 0.1), stone, x, h - 0.1, d / 2 + 2.4)); g.add(mesh(rbox(2.2, 0.5, 2.2, 0.1), stone, x, 1.25, d / 2 + 2.4)); }
  const ped = mesh(new THREE.ConeGeometry(w / 2 + 3.2, 4.4, 3), stone, 0, h + 3.0, d / 2 + 1.0); ped.rotation.set(Math.PI / 2 * 0, Math.PI / 2, 0); ped.scale.set(0.2, 1, 1); ped.rotation.z = 0; g.add(mesh(rbox(w + 4.4, 1.0, d + 3.2, 0.2), dark, 0, h + 1.5, 1.0));
  const tri = new THREE.Shape(); tri.moveTo(-w / 2 - 1.2, 0); tri.lineTo(w / 2 + 1.2, 0); tri.lineTo(0, 4.6); tri.closePath();
  const pt = mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.1, bevelEnabled: false }), stone, 0, h + 2.0, d / 2 + 2.9 - 0.55); g.add(pt);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), new THREE.MeshBasicMaterial({ map: cv(512, 136, (x, W, H) => { x.fillStyle = '#0f2a1d'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e6b422'; x.lineWidth = 10; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = '#ffd34a'; x.font = '900 82px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DUCK BANK', W / 2, H / 2 + 4, W - 40); }), toneMapped: false })); sign.position.set(0, h - 1.4, d / 2 + 0.2); sign.visible = false; g.add(sign);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshBasicMaterial({ map: cv(768, 142, (x, W, H) => { x.fillStyle = '#0f2a1d'; x.fillRect(0, 0, W, H); x.strokeStyle = '#e6b422'; x.lineWidth = 10; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = '#ffd34a'; x.font = '900 92px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DUCK BANK', W / 2, H / 2 + 4, W - 40); }), toneMapped: false })); board.position.set(0, h - 0.6, d / 2 + 0.28); g.add(board);
  g.add(mesh(rbox(3.6, 6.2, 0.4, 0.15), M(0x2a3b2f, 0.5, { surface: 'metal', metalness: 0.7 }), 0, 4.1, d / 2 + 0.2));
  g.add(mesh(new THREE.TorusGeometry(1.1, 0.14, 8, 28), gold, 0, 4.1, d / 2 + 0.5));
  const dollar = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: cv(128, 128, (x, W, H) => { x.fillStyle = '#e6b422'; x.font = '900 112px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', W / 2, H / 2 + 6); }), transparent: true, toneMapped: false })); dollar.position.set(0, 4.1, d / 2 + 0.52); g.add(dollar);
  const pod = new THREE.Group(); pod.position.set(w / 2 - 2.0, 1.5, d / 2 + 3.6); g.add(pod); pod.add(mesh(rbox(3.4, 2.8, 2.2, 0.2), M(0x7a4a2a, 0.6, { surface: 'wood' }), 0, 1.4, 0)); pod.add(mesh(rbox(3.7, 0.3, 2.5, 0.1), M(0x4a2c18, 0.5, { surface: 'wood' }), 0, 2.85, 0));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), new THREE.MeshBasicMaterial({ map: BOARD('MANAGER', 2.6, 0.7, { bg: '#e6b422', ink: '#2a1c08', edge: '#6b4a10', size: 0.5 }), toneMapped: false })); plate.position.set(0, 1.5, 1.14); pod.add(plate);
  g.userData.duckAt = [w / 2 - 2.0, 4.4, d / 2 + 3.6];
  return shadowed(g);
}

/** rows of corn that sway (instanced) */
export function cornField({ rows = 12, cols = 16, gap = 2.0, seed = 4, height = 8 } = {}) {
  const g = new THREE.Group(), R = rng(seed), n = rows * cols;
  const stalk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0), M(0x7ea34a, 0.7, { surface: 'none' }), n);
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x5fa83a, roughness: 0.7, side: THREE.DoubleSide }), n * 4);
  const cobs = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 0.9, 4, 8), M(0xf5d34a, 0.5, { surface: 'none' }), n);
  const data = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) data.push([(c - (cols - 1) / 2) * gap + (R() - 0.5) * 0.5, (r - (rows - 1) / 2) * gap + (R() - 0.5) * 0.5, height * (0.85 + R() * 0.3), R() * 6.28]);
  [stalk, leaves, cobs].forEach((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const upd = (t) => {
    data.forEach(([x, z, H, ph], i) => {
      const sw = Math.sin(t * 1.6 + x * 0.25 + z * 0.2 + ph * 0.1) * 0.05;
      e.set(sw, 0, -sw * 0.6); q.setFromEuler(e); stalk.setMatrixAt(i, m4.compose(p.set(x, 0, z), q, sc.set(1, H, 1)));
      for (let k = 0; k < 4; k++) { const a = ph + k * 1.57, y = H * (0.35 + 0.14 * k); e.set(-0.9 + sw * 2, a, 0, 'YXZ'); q.setFromEuler(e); leaves.setMatrixAt(i * 4 + k, m4.compose(p.set(x + sw * y, y, z), q, sc.set(1, 2.4 - k * 0.2, 1))); }
      e.set(sw, ph, 0); q.setFromEuler(e); cobs.setMatrixAt(i, m4.compose(p.set(x + sw * H * 0.55 + 0.25, H * 0.55, z), q, sc.set(1, 1, 1)));
    });
    [stalk, leaves, cobs].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
  g.userData.tick = upd; upd(0);
  g.userData.size = [cols * gap, rows * gap];
  return g;
}

/** big roadside sign on two posts (faces +Z) */
export function roadSign({ text = 'WELCOME TO OHIO', sub = 'ONLY IN OHIO', w = 16, h = 6 } = {}) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.7, 8.5, 0.7, 0.1), M(0x6b4326, 0.85, { surface: 'wood' }), sx * (w / 2 - 1.2), 3.25, -0.2));
  g.add(mesh(rbox(w + 0.6, h + 0.6, 0.6, 0.2), M(0xf4f4f4, 0.5), 0, 7.5 + h / 2 - 0.4, 0));
  const t = cv(1024, Math.round(1024 * h / w), (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#c0392b'); gr.addColorStop(1, '#8e1b13'); x.fillStyle = gr; x.fillRect(0, 0, W, H); x.strokeStyle = '#ffffff'; x.lineWidth = 16; x.strokeRect(10, 10, W - 20, H - 20); x.fillStyle = '#ffffff'; x.font = `900 ${H * 0.3}px "Arial Black", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H * 0.36, W - 70); x.fillStyle = '#ffd34a'; x.font = `900 ${H * 0.2}px "Arial Black", Impact, sans-serif`; x.fillText(sub, W / 2, H * 0.74, W - 90); });
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 7.5 + h / 2 - 0.4, 0.32));
  g.userData.sign = 'posts';
  return shadowed(g);
}

/** two posts and a banner across the way, e.g. MEME STREET (faces +Z) */
export function welcomeGate({ text = 'MEME STREET', w = 26, h = 4.2, post = 9 } = {}) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) { g.add(mesh(rbox(1.0, post, 1.0, 0.2), M(0x6b4326, 0.85, { surface: 'wood' }), sx * (w / 2), post / 2, 0)); g.add(mesh(new THREE.SphereGeometry(0.9, 14, 10), M(0xf3c623, 0.4), sx * (w / 2), post + 0.4, 0)); }
  g.add(mesh(rbox(w + 1.2, h + 0.7, 0.7, 0.25), M(0x8a5a2a, 0.8, { surface: 'wood' }), 0, post - h / 2 + 0.3, 0));
  const t = cv(1024, Math.round(1024 * h / w), (x, W, H) => { x.fillStyle = '#ffe9a6'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d4482b'; x.lineWidth = 14; x.strokeRect(8, 8, W - 16, H - 16); x.fillStyle = '#d4482b'; x.font = `900 ${H * 0.62}px "Arial Black", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 6, W - 60); });
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, post - h / 2 + 0.3, 0.38));
  return shadowed(g);
}
