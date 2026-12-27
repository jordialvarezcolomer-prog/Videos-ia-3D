/**
 * SPORT STREET PROPS – "In this town, every house is a sport" (eight houses, eight gags). Same rules as props.js:
 * Group out, options in, studs, toonMat surfaces, deterministic; everything faces +Z and stands on y = 0; `userData.tick(t)` animates.
 *
 *  footballHouse   green striped mini-stadium, floodlights, crest, confetti cannons; the goal and ball are soccerGoal/soccerBall props
 *  hoopHouse       orange house with a pro hoop on the roof edge (`swishes` = local times the net snaps), glass backboard
 *  boxingHouse     red/blue house with two giant gloves that trade punches (`punches` = times);  boxingRing  roped ring for the sparring
 *  surfHouse       beach hut with boards, palms and a sign;  surfWave  curling wave with foam (move it with propPath);  surfboard
 *  f1House         luxury glass-and-gold mansion with a pedestal car; f1Car (jack, wheels swap at `pitAt`, spark flash), pitLane
 *  skateHouse      house with a quarter-pipe on each side of the roof and graffiti;  skateboard
 *  tennisHouse     house with a tennis court on the roof (net, lines, fence) ; racket ; tennisBall
 *  rugbyHouse      muddy-lawn house with H goalposts;  rugbyBall;  basketball
 *  sportBanners    row of championship pennants over the street
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const GL = (c = 0xa9dcff, em = 0x203a55, ei = 0.5) => M(c, 0.12, { metalness: 0.2, surface: 'none', emissive: em, emissiveIntensity: ei });
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sign = (text, w, h, { bg = '#101018', ink = '#ffe14a', glow = '#ffb300', size = 0.62 } = {}) => {
  const t = cv(512, Math.max(32, Math.round(512 * h / w)), (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = ink; x.lineWidth = 8; x.strokeRect(8, 8, W - 16, H - 16); x.fillStyle = ink; x.shadowColor = glow; x.shadowBlur = 16; x.font = `900 ${H * size}px "Arial Black", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H * 0.53); });
  const g = new THREE.Group(); g.add(mesh(rbox(w + 0.5, h + 0.5, 0.5, 0.12), M(0x20202a, 0.5)));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); f.position.z = 0.27; g.add(f); return g;
};
const windowAt = (g, x, y, w, h, z, frame = 0xfff6e0, glass = GL()) => { g.add(mesh(rbox(w + 0.5, h + 0.5, 0.25, 0.06), M(frame, 0.55), x, y, z)); g.add(mesh(rbox(w, h, 0.3, 0.04), glass, x, y, z + 0.06)); g.add(mesh(rbox(0.16, h, 0.2, 0.02), M(frame, 0.55), x, y, z + 0.2)); };
const door = (g, x, w, h, z, col, trim = 0xfff6e0) => { g.add(mesh(rbox(w + 0.7, h + 0.5, 0.3, 0.08), M(trim, 0.55), x, h / 2 + 0.55, z)); g.add(mesh(rbox(w, h, 0.36, 0.08), M(col, 0.55, { surface: 'wood' }), x, h / 2 + 0.5, z + 0.06)); };
const base = (g, w, h, d, color, trim = 0xffffff, surface = 'stucco') => { g.add(mesh(rbox(w, h, d, 0.4), M(color, 0.85, { surface, repeat: 3 }), 0, h / 2 + 0.5, 0)); g.add(mesh(rbox(w + 1.2, 1.0, d + 1.2, 0.2), M(0xcfd6dc, 0.8, { surface: 'stone' }), 0, 0.5, 0)); g.add(mesh(rbox(w + 1.0, 0.7, d + 1.0, 0.2), M(trim, 0.55), 0, h + 0.85, 0)); };

// ───────────────────────────── 1 · football ─────────────────────────────
export function footballHouse({ w = 28, h = 13, d = 14 } = {}) {
  const g = new THREE.Group();
  const stripes = cv(256, 256, (x, W, H) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#2f9e46' : '#3fb458'; x.fillRect(0, (i * H) / 8, W, H / 8 + 1); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.repeat.set(1, 1.6);
  g.add(mesh(rbox(w, h, d, 0.5), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.85 }), 0, h / 2 + 0.5, 0));
  g.add(mesh(rbox(w + 1.2, 1.0, d + 1.2, 0.2), M(0xcfd6dc, 0.8, { surface: 'stone' }), 0, 0.5, 0)); g.add(mesh(rbox(w + 1.0, 0.8, d + 1.0, 0.2), M(0xffffff, 0.55), 0, h + 0.9, 0));
  const z = d / 2 + 0.05;
  for (let i = 0; i < 6; i++) windowAt(g, (i - 2.5) * 4.2, h * 0.64 + 0.5, 2.6, 3.0, z, 0xffffff);
  door(g, 0, 4.0, 5.6, z, 0xffffff, 0xffffff);
  // centre-circle crest + banner
  const crest = new THREE.Mesh(new THREE.CircleGeometry(2.1, 28), new THREE.MeshBasicMaterial({ toneMapped: false, map: cv(256, 256, (x, W, H) => { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(W / 2, H / 2, H / 2 - 4, 0, 7); x.fill(); x.fillStyle = '#1c4fd0'; x.beginPath(); x.arc(W / 2, H / 2, H / 2 - 28, 0, 7); x.fill(); x.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.2832 - 1.57; x.beginPath(); x.arc(W / 2 + Math.cos(a) * 56, H / 2 + Math.sin(a) * 56, 18, 0, 7); x.fill(); } }) })); crest.position.set(0, h - 1.0, z + 0.2); g.add(crest);
  const nm = sign('GOAL!', 9, 2.4, { bg: '#0d3a1a', ink: '#ffffff', glow: '#9dffb0', size: 0.72 }); nm.position.set(0, h + 3.0, d / 2 - 1.2); g.add(nm);
  for (const sx of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 9, 8), M(0x3a3f4a, 0.5, { metalness: 0.5 }), sx * (w / 2 - 1.6), h + 4.6, d / 2 - 2)); const lamp = mesh(rbox(3.6, 2.2, 0.6, 0.1), M(0xeaf2ff, 0.4), sx * (w / 2 - 1.6), h + 9.4, d / 2 - 1.7); lamp.rotation.x = 0.18; g.add(lamp); g.add(mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), sx * (w / 2 - 1.6), h + 9.4, d / 2 - 1.35)); }
  // confetti cannons
  for (const sx of [-1, 1]) { const cn = mesh(new THREE.CylinderGeometry(0.4, 0.55, 1.8, 10), M(0xd8202a, 0.5), sx * (w / 2 - 4), h + 1.9, d / 2 - 2.4); cn.rotation.z = -sx * 0.3; g.add(cn); }
  g.userData.cannons = [[-(w / 2 - 4), h + 3, d / 2 - 2.4], [w / 2 - 4, h + 3, d / 2 - 2.4]];
  return shadowed(g);
}

// ───────────────────────────── 2 · basketball ─────────────────────────────
export function hoopHouse({ w = 24, h = 12, d = 14, swishes = [], rimAt = null } = {}) {
  const g = new THREE.Group(); base(g, w, h, d, 0xf28a2a, 0xffffff);
  const z = d / 2 + 0.05;
  for (const sx of [-1, 1]) for (const [y, ww, hh] of [[h * 0.4 + 0.5, 3, 3.4], [h * 0.8, 3, 2.6]]) windowAt(g, sx * w * 0.32, y, ww, hh, z, 0xffffff);
  door(g, 0, 3.6, 5.4, z, 0x1b1b24, 0xffffff);
  // court lines painted on the facade + ball logo
  const ball = new THREE.Mesh(new THREE.CircleGeometry(2.2, 28), new THREE.MeshBasicMaterial({ toneMapped: false, map: cv(256, 256, (x, W, H) => { x.fillStyle = '#e8741c'; x.beginPath(); x.arc(W / 2, H / 2, H / 2 - 4, 0, 7); x.fill(); x.strokeStyle = '#1a0d05'; x.lineWidth = 10; x.beginPath(); x.arc(W / 2, H / 2, H / 2 - 6, 0, 7); x.moveTo(W / 2, 6); x.lineTo(W / 2, H - 6); x.moveTo(6, H / 2); x.lineTo(W - 6, H / 2); x.stroke(); }) })); ball.position.set(0, 8.2, z + 0.25); g.add(ball);
  // the hoop: tall post, glass backboard with a red target, orange rim, white net
  const hx = 0, hy = h + 6.2, hz = d / 2 + 1.6;
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.36, 7, 10), M(0x2a2f3a, 0.5, { metalness: 0.5 }), 0, h + 3.9, d / 2 - 0.5));
  g.add(mesh(rbox(0.5, 0.5, 2.4, 0.1), M(0x2a2f3a, 0.5), 0, hy - 0.5, d / 2 + 0.4));
  const board = mesh(rbox(9, 5.4, 0.3, 0.12), new THREE.MeshPhysicalMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.1 }), hx, hy + 1.6, hz - 1.0); g.add(board);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshBasicMaterial({ transparent: true, map: cv(128, 96, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#d8202a'; x.lineWidth = 8; x.strokeRect(6, 6, W - 12, H - 12); }) })); sq.position.set(hx, hy + 0.9, hz - 0.82); g.add(sq);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.14, 8, 28), M(0xff5a1f, 0.4, { metalness: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.set(hx, hy, hz + 0.6); g.add(rim);
  const netG = new THREE.Group(); netG.position.set(hx, hy, hz + 0.6); g.add(netG);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.8, 2.0, 14, 4, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.85 })); net.position.y = -1.0; netG.add(net);
  g.userData.rim = [hx, hy, hz + 0.6];
  const nm = sign('HOOP HOUSE', 10, 1.8, { bg: '#1b1b24', ink: '#ffb347', glow: '#ff8a00', size: 0.6 }); nm.position.set(0, h + 0.2, z + 1.2); nm.scale.setScalar(0.7); g.add(nm);
  g.userData.tick = (t) => { let k = 0; for (const s0 of swishes) { const u = (t - s0) / 0.7; if (u >= 0 && u < 1) k = Math.max(k, Math.sin(Math.PI * Math.min(1, u * 1.3)) * Math.exp(-3 * u)); } net.scale.set(1 - k * 0.35, 1 + k * 0.5, 1 - k * 0.35); rim.position.y = hy - k * 0.18; };
  g.userData.tick(-9);
  return shadowed(g);
}

// ───────────────────────────── 3 · boxing ─────────────────────────────
function glove(red = true) {
  const g = new THREE.Group(), c = red ? 0xd8202a : 0x1c4fd0, m = M(c, 0.45, { surface: 'plastic' });
  g.add(mesh(new THREE.SphereGeometry(2.6, 22, 16).scale(1, 0.95, 1.05), m, 0, 0, 0));
  g.add(mesh(new THREE.SphereGeometry(1.2, 14, 12), m, 1.5, -1.0, 1.9)); g.add(mesh(new THREE.CylinderGeometry(1.8, 1.9, 2.1, 18), M(0xffffff, 0.6), 0, -3.1, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.4, 18), M(0x1b1b24, 0.6), 0, -2.3, 0));
  return g;
}
export function boxingHouse({ w = 26, h = 12, d = 14, punches = [] } = {}) {
  const g = new THREE.Group(); base(g, w, h, d, 0x2a4ea8, 0xffffff);
  const z = d / 2 + 0.05;
  g.add(mesh(rbox(w + 0.4, 1.6, 0.4, 0.1), M(0xd8202a, 0.6), 0, h - 0.2, z)); g.add(mesh(rbox(w + 0.4, 0.4, 0.4, 0.1), M(0xffffff, 0.6), 0, h - 1.2, z));
  door(g, 0, 3.6, 5.4, z, 0x1b1b24, 0xffffff);
  for (const sx of [-1, 1]) windowAt(g, sx * 9.2, 5.0, 3.0, 3.2, z, 0xffffff);
  const gl = [glove(true), glove(false)]; gl[0].position.set(-6.4, h * 0.55 + 1, z + 3.2); gl[1].position.set(6.4, h * 0.55 + 1, z + 3.2);
  gl[0].rotation.z = -Math.PI / 2 + 0.0; gl[1].rotation.z = Math.PI / 2; gl.forEach((o) => g.add(o));
  const nm = sign('KO GYM', 8, 2.2, { bg: '#10131c', ink: '#ffd51a', glow: '#ff9a00', size: 0.7 }); nm.position.set(0, h + 2.4, d / 2 - 1.2); g.add(nm);
  g.userData.tick = (t) => {
    let a = 0, b = 0;
    punches.forEach((p0, i) => { const u = (t - p0) / 0.5, v = u < 0.3 ? smooth(clamp01(u / 0.3)) : 1 - smooth(clamp01((u - 0.3) / 0.7)); if (u >= 0 && u < 1) { if (i % 2) b = Math.max(b, v); else a = Math.max(a, v); } });
    gl[0].position.x = -6.4 + a * 5.6; gl[1].position.x = 6.4 - b * 5.6; gl[0].rotation.y = Math.sin(t * 3) * 0.05; gl[1].rotation.y = -Math.sin(t * 3) * 0.05;
  };
  g.userData.tick(-9);
  return shadowed(g);
}
export function boxingRing({ s = 12 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(s + 2, 0.9, s + 2, 0.15), M(0x1c2a5a, 0.7), 0, 0.45, 0)); g.add(mesh(rbox(s, 0.14, s, 0.04), M(0xe8e4d8, 0.8, { surface: 'fabric' }), 0, 0.95, 0));
  const cols = [0xd8202a, 0xffffff, 0x1c4fd0];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.2, 10), M(0x9aa3b0, 0.4, { metalness: 0.7 }), sx * s / 2, 3.2, sz * s / 2)); g.add(mesh(rbox(0.9, 1.4, 0.9, 0.2), M(cols[sx > 0 ? 0 : 2], 0.5), sx * s / 2, 4.2, sz * s / 2)); }
  cols.forEach((c, i) => { const y = 2.2 + i * 1.1; for (const [ax, az, len, ry] of [[0, -s / 2, s, 0], [0, s / 2, s, 0], [-s / 2, 0, s, Math.PI / 2], [s / 2, 0, s, Math.PI / 2]]) { const r = mesh(new THREE.CylinderGeometry(0.1, 0.1, len, 8).rotateZ(Math.PI / 2), M(c, 0.5), ax, y, az); r.rotation.y = ry; g.add(r); } });
  return shadowed(g);
}

// ───────────────────────────── 4 · surf ─────────────────────────────
export function surfHouse({ w = 24, h = 11, d = 14 } = {}) {
  const g = new THREE.Group(); base(g, w, h, d, 0x3fd1c4, 0xfff6e0);
  const z = d / 2 + 0.05;
  const stripe = cv(64, 256, (x, W, H) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#ff6a5a'; x.fillRect(0, H * 0.18, W, H * 0.12); x.fillStyle = '#1c9ad6'; x.fillRect(0, H * 0.62, W, H * 0.1); });
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 7.2, 6, 14), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.4 })); b.position.set(-8.6 + i * 2.1, 5.2, z + 1.0 + (i % 2) * 0.2); b.rotation.z = (i - 1.5) * 0.12; b.scale.z = 0.35; g.add(b); }
  door(g, 6.4, 3.4, 5.2, z, 0xc9873a, 0xfff6e0); windowAt(g, -3.8, 7.6, 3.2, 3.0, z, 0xfff6e0);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.02, w * 0.72, 4.8, 4, 1), M(0xe8c47a, 0.9, { flatShading: true, surface: 'fabric' })); roof.position.y = h + 3.2; roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; g.add(roof);
  const nm = sign('SURF SHACK', 9.6, 1.9, { bg: '#0d4a5a', ink: '#ffffff', glow: '#7ff3ff', size: 0.6 }); nm.position.set(0, h + 0.4, z + 1.4); nm.scale.setScalar(0.8); g.add(nm);
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * (w / 2 + 2.6), 0, d / 2 - 1); g.add(p); p.add(mesh(new THREE.CylinderGeometry(0.34, 0.5, 9, 8), M(0x8a5a2a, 0.85, { surface: 'wood' }), 0, 4.5, 0).rotateZ(sx * 0.12)); for (let k = 0; k < 7; k++) { const lf = mesh(new THREE.ConeGeometry(0.5, 5.2, 4), M(0x2f9e46, 0.7), 0, 9.2, 0); lf.rotation.z = Math.PI / 2 + (k / 7) * 6.28 * 0 ; lf.rotation.y = (k / 7) * 6.2832; lf.rotation.x = 1.15; lf.position.set(Math.sin((k / 7) * 6.2832) * 1.6, 9.0, Math.cos((k / 7) * 6.2832) * 1.6); p.add(lf); } }
  return shadowed(g);
}
export function surfWave({ w = 16, h = 7, len = 8 } = {}) {
  const g = new THREE.Group(), R = rng(7);
  // profile in (z, y): back slope -> crest -> forward curl -> underside (front/curl at negative z)
  const ctrl = [[len, 0.1], [len * 0.7, h * 0.14], [len * 0.45, h * 0.36], [len * 0.2, h * 0.68], [0.6, h * 0.97], [-h * 0.22, h * 1.04], [-h * 0.5, h * 0.9], [-h * 0.66, h * 0.64], [-h * 0.58, h * 0.4], [-h * 0.36, h * 0.28], [-h * 0.1, h * 0.2]];
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([z, y]) => new THREE.Vector3(0, y, z)));
  const NU = 36, NV = 48, pos = [], col = [], idx = [], c = new THREE.Color();
  const deep = new THREE.Color(0x0a4f78), mid = new THREE.Color(0x14aee6), top = new THREE.Color(0x8ff0ff), white = new THREE.Color(0xf4ffff);
  for (let j = 0; j <= NV; j++) {
    const v = j / NV, p = curve.getPoint(v);
    for (let i = 0; i <= NU; i++) {
      const u = i / NU - 0.5, edge = Math.pow(Math.abs(u) * 2, 5), ripple = Math.sin(u * 22 + v * 9) * 0.12 * (0.4 + v);
      pos.push(u * w, Math.max(0.05, p.y * (1 - edge * 0.5) + ripple), p.z + ripple * 0.8);
      if (v < 0.5) c.copy(mid).lerp(top, Math.pow(v / 0.5, 1.6)); else if (v < 0.72) c.copy(top).lerp(white, (v - 0.5) / 0.22); else c.copy(white).lerp(mid, (v - 0.72) / 0.1).lerp(deep, Math.min(1, (v - 0.78) / 0.22));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a0 = j * (NU + 1) + i, b0 = a0 + 1, c0 = a0 + NU + 1, d0 = c0 + 1; idx.push(a0, c0, b0, b0, c0, d0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const water = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.15, emissive: 0x0a6a96, emissiveIntensity: 0.45, side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(geo, water); sheet.castShadow = true; g.add(sheet);
  // white-water: a foamy band at the base in front, a long wake behind
  const foamTex = (wd, ht, n, seed) => { const r = rng(seed); return cv(512, Math.round(512 * ht / wd), (x, W, H) => { x.clearRect(0, 0, W, H); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; x.beginPath(); x.ellipse(r() * W, r() * H, 2 + r() * 7, 1.5 + r() * 4, r() * 3, 0, 7); x.fill(); } }); };
  const band = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.05, 5.5), new THREE.MeshBasicMaterial({ map: foamTex(w * 1.05, 5.5, 700, 3), transparent: true, depthWrite: false, toneMapped: false })); band.rotation.x = -Math.PI / 2; band.position.set(0, 0.16, -h * 0.5); g.add(band);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.0, 30), new THREE.MeshBasicMaterial({ map: foamTex(w, 30, 1400, 5), transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })); wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.14, len + 15); g.add(wake);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, len + h * 0.9), new THREE.MeshStandardMaterial({ color: 0x1c9ccc, roughness: 0.2, transparent: true, opacity: 0.8 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.1, len * 0.2); g.add(sea);
  // lip foam + spray droplets
  const lipN = 130, lip = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), lipN), m4 = new THREE.Matrix4();
  const lipBase = [];
  for (let i = 0; i < lipN; i++) { const x = (R() - 0.5) * w * 0.95, v = 0.52 + R() * 0.18, p = curve.getPoint(v), edge = Math.pow(Math.abs(x / w) * 2, 5); lipBase.push([x, p.y * (1 - edge * 0.5) + 0.15, p.z, 0.6 + R() * 0.9, R() * 6.28]); }
  g.add(lip);
  const sprN = 90, spr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 5, 4), new THREE.MeshBasicMaterial({ color: 0xe8ffff, toneMapped: false }), sprN), sprBase = [];
  for (let i = 0; i < sprN; i++) sprBase.push([(R() - 0.5) * w * 0.9, h * (0.9 + R() * 0.25), -h * (0.1 + R() * 0.45), R() * 6.28, 0.8 + R() * 1.6]);
  g.add(spr);
  g.userData.tick = (t) => {
    lipBase.forEach(([x, y, z, sc, ph], i) => { const k = sc * (0.8 + 0.25 * Math.sin(t * 8 + ph)); m4.compose(new THREE.Vector3(x, y + Math.sin(t * 6 + ph) * 0.12, z), new THREE.Quaternion(), new THREE.Vector3(k, k * 0.7, k)); lip.setMatrixAt(i, m4); }); lip.instanceMatrix.needsUpdate = true;
    sprBase.forEach(([x, y, z, ph, sp], i) => { const u = (t * sp * 0.6 + ph) % 1, k = 0.4 + 0.6 * (1 - u); m4.compose(new THREE.Vector3(x + Math.sin(ph + t) * 0.4, y + u * 2.4, z - u * 1.6), new THREE.Quaternion(), new THREE.Vector3(k, k, k)); spr.setMatrixAt(i, m4); }); spr.instanceMatrix.needsUpdate = true;
    wake.material.opacity = 0.75 + Math.sin(t * 5) * 0.1;
  };
  g.userData.tick(0);
  return g;
}
export function surfboard({ len = 7.2 } = {}) {
  const g = new THREE.Group(), stripe = cv(64, 256, (x, W, H) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#ff6a5a'; x.fillRect(0, 0, W, H * 0.22); x.fillStyle = '#1c9ad6'; x.fillRect(0, H * 0.7, W, H * 0.12); });
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, len - 1.7, 6, 14), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.35 })); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 0.22); b.position.y = 0.2; g.add(b);
  g.add(mesh(rbox(0.1, 0.9, 1.2, 0.04), M(0x1a1a22, 0.5), 0, -0.1, -len * 0.38));
  return shadowed(g);
}

// ───────────────────────────── 5 · F1 luxury ─────────────────────────────
export function f1House({ w = 30, h = 15, d = 16 } = {}) {
  const g = new THREE.Group(), gold = M(0xe0b84a, 0.25, { metalness: 0.85, surface: 'metal' }), white = M(0xf4f2ee, 0.45);
  g.add(mesh(rbox(w, h, d, 0.5), white, 0, h / 2 + 0.5, 0)); g.add(mesh(rbox(w + 2, 1.0, d + 2, 0.2), M(0x2b2b33, 0.5), 0, 0.5, 0)); g.add(mesh(rbox(w + 1.4, 0.9, d + 1.4, 0.3), gold, 0, h + 0.95, 0));
  const z = d / 2 + 0.05;
  // glass showroom lobby lit warm, a pedestal car inside
  g.add(mesh(rbox(w - 7, 8.4, 0.5, 0.1), GL(0xffe0a0, 0xffc060, 0.9), -2, 5.4, z)); for (let i = 1; i < 6; i++) g.add(mesh(rbox(0.2, 8.4, 0.3, 0.04), gold, -2 - (w - 7) / 2 + (i * (w - 7)) / 6, 5.4, z + 0.2));
  g.add(mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.7, 28), M(0x2b2b33, 0.3, { metalness: 0.5 }), -6, 1.2, d / 2 - 3)); g.add(carBody(0xc8102a, 0.62, -6, 1.9, d / 2 - 3));
  for (let i = 0; i < 4; i++) { const x = 9.2 + (i % 2) * 0, col = mesh(new THREE.CylinderGeometry(0.7, 0.78, h - 1, 18), gold, w / 2 - 2.2 - i * 2.2, (h - 1) / 2 + 1, z + 3.2); g.add(col); }
  g.add(mesh(rbox(w * 0.34, 0.9, 5, 0.2), gold, w / 2 - 5.4, h - 0.3, z + 3.2));
  door(g, w / 2 - 5.4, 3.6, 6.2, z + 0.1, 0x14141a, 0xe0b84a);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(5, 26), M(0x8a1224, 0.8, { surface: 'fabric' })); rug.rotation.x = -Math.PI / 2; rug.position.set(w / 2 - 5.4, 0.1, z + 13); rug.receiveShadow = true; g.add(rug);
  const nm = sign('LUXE GRAND PRIX', 15, 2.6, { bg: '#0b0b10', ink: '#f2cd62', glow: '#ffd25a', size: 0.55 }); nm.position.set(0, h + 3.4, d / 2 - 1.4); g.add(nm);
  const chk = cv(128, 128, (x, W, H) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); } }); chk.wrapS = chk.wrapT = THREE.RepeatWrapping; chk.repeat.set(10, 1);
  g.add(mesh(rbox(w + 1, 1.2, 0.3, 0.05), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.6 }), 0, h - 0.4, z + 0.2));
  // spot cones for the WOW
  for (const sx of [-1, 1]) { const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 22, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.position.set(sx * 11, h + 12, z + 2); g.add(cone); }
  return shadowed(g);
}
function carBody(color, s = 1, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(), c = M(color, 0.3, { metalness: 0.35, surface: 'plastic' }), dark = M(0x15151c, 0.5);
  g.add(mesh(rbox(1.5, 0.7, 6.4, 0.3), c, 0, 0.6, 0)); g.add(mesh(rbox(0.9, 0.5, 3.0, 0.2), c, 0, 0.5, 3.8)); g.add(mesh(rbox(3.6, 0.15, 1.1, 0.05), c, 0, 0.45, 5.0)); g.add(mesh(rbox(3.0, 0.5, 0.35, 0.05), c, 0, 1.45, -3.4));
  g.add(mesh(new THREE.SphereGeometry(0.5, 12, 10), dark, 0, 1.1, -0.4)); g.add(mesh(new THREE.TorusGeometry(0.6, 0.07, 6, 16, Math.PI), dark, 0, 1.2, -0.4)); g.rotation.y = 0;
  g.position.set(x, y, z); g.scale.setScalar(s); return g;
}
export function f1Car({ color = 0xc8102a, pitAt = null, s = 1 } = {}) {
  const g = new THREE.Group(), body = carBody(color, 1, 0, 0.4, 0); g.add(body);
  const tire = M(0x15151a, 0.8, { surface: 'plastic' }), rimM = M(0xe8e8ee, 0.3, { metalness: 0.8 }), wheels = [];
  [[-1.55, 2.6], [1.55, 2.6], [-1.55, -2.2], [1.55, -2.2]].forEach(([x, zz]) => { const w = new THREE.Group(); w.position.set(x, 0.62, zz); w.rotation.z = Math.PI / 2; w.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.9, 20), tire)); w.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 12), rimM)); g.add(w); wheels.push([w, x, zz]); });
  const flash = new THREE.PointLight(0xffd68a, 0, 30, 1.8); flash.position.set(0, 2, 0); g.add(flash);
  const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffd36a, toneMapped: false }), 60), m4 = new THREE.Matrix4(), R = rng(3); g.add(sparks);
  g.userData.tick = (t) => {
    const u = pitAt == null ? -1 : t - pitAt;       // 0..2: lift, wheels off, wheels on, drop
    const lift = u < 0 ? 0 : u < 0.25 ? smooth(u / 0.25) : u < 1.65 ? 1 : 1 - smooth(clamp01((u - 1.65) / 0.25));
    body.position.y = 0.4 + lift * 0.9; wheels.forEach(([w, x, zz], i) => { const off = u > 0.35 + i * 0.05 && u < 0.95 + i * 0.05 ? smooth(clamp01((u - 0.35 - i * 0.05) / 0.12)) * (1 - smooth(clamp01((u - 0.8 - i * 0.05) / 0.15))) : 0; w.position.set(x + Math.sign(x) * off * 3.0, 0.62 + lift * 0.9 + off * 0.5, zz); w.rotation.x = off * 4; });
    flash.intensity = u > 0.3 && u < 1.0 ? 420 * Math.abs(Math.sin(u * 40)) : 0;
    for (let i = 0; i < 60; i++) { const k = (u - 0.3 - R() * 0.7); const act = u > 0.3 && u < 1.1; const px = (R() - 0.5) * 3.4, pz = (R() - 0.5) * 6; m4.compose(new THREE.Vector3(px + (act ? (R() - 0.5) * k * 4 : 0), act ? 0.8 + Math.abs(Math.sin(k * 5 + i)) * 1.6 : -9, pz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); sparks.setMatrixAt(i, m4); }
    sparks.instanceMatrix.needsUpdate = true;
  };
  g.scale.setScalar(s); g.userData.tick(-9);
  return shadowed(g);
}

// ───────────────────────────── 6 · skate ─────────────────────────────
export function skateHouse({ w = 26, h = 12, d = 14 } = {}) {
  const g = new THREE.Group(); base(g, w, h, d, 0x7a4fd6, 0xfff6e0);
  const z = d / 2 + 0.05;
  for (const sx of [-1, 1]) windowAt(g, sx * 8.6, 5.2, 3.0, 3.2, z);
  door(g, 0, 3.6, 5.4, z, 0x1b1b24, 0xfff6e0);
  // graffiti panels
  const gr = cv(512, 256, (x, W, H) => { x.fillStyle = '#16161e'; x.fillRect(0, 0, W, H); ['#ff3ea5', '#3ef0ff', '#ffd23f', '#7dff8a'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.ellipse(70 + i * 120, 130 + (i % 2) * 20, 50, 60, i, 0, 7); x.fill(); }); x.fillStyle = '#fff'; x.font = '900 70px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('SKATE', W / 2, H * 0.58); });
  const pnl = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), new THREE.MeshStandardMaterial({ map: gr, roughness: 0.7 })); pnl.position.set(0, h - 2.8, z + 0.15); g.add(pnl);
  // roof: a quarter-pipe on each side with a flat deck between (ramp profile lives in the x–y plane)
  const R = 5.2, prof = new THREE.Shape(); prof.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; prof.lineTo(R - Math.cos(a) * R, R - Math.sin(a) * R + 0 ); } prof.lineTo(R, 0); prof.lineTo(0, 0);
  const ramp = (sx) => { const geo = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, R), ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI / 2; return new THREE.Vector2(R - Math.sin(a) * R * 0 + (1 - Math.cos(a)) * R * 0, R - Math.sin(a) * R + (1 - Math.cos(a)) * 0); }), new THREE.Vector2(R, 0)]), { depth: d - 2, bevelEnabled: false }); return geo; };
  for (const sx of [-1, 1]) {
    const pts = [new THREE.Vector2(0, 0)]; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; pts.push(new THREE.Vector2(R * (1 - Math.cos(a)) , R * Math.sin(a))); } pts.push(new THREE.Vector2(R, 0));
    const shp = new THREE.Shape(pts); const geo = new THREE.ExtrudeGeometry(shp, { depth: d - 2, bevelEnabled: false }); geo.translate(0, 0, -(d - 2) / 2);
    const m = mesh(geo, M(0xd9a15a, 0.7, { surface: 'wood' }), sx * (w / 2 - 1.2 - (sx > 0 ? 0 : 0)), h + 1.2, 0); if (sx < 0) { m.scale.x = -1; m.position.x = -(w / 2 - 1.2); } else { m.scale.x = -1; m.position.x = w / 2 - 1.2; } m.position.x = sx * (w / 2 - 1.2 - R); m.scale.x = sx > 0 ? 1 : -1; m.position.x = sx * (w / 2 - 1.2 - R) + (sx > 0 ? 0 : 0); g.add(m);
  }
  g.add(mesh(rbox(w - 2 * (R + 1.2) + 2.4, 0.5, d - 2, 0.1), M(0xd9a15a, 0.7, { surface: 'wood' }), 0, h + 1.0, 0));
  const nm = sign('SKATE HOUSE', 10, 1.8, { bg: '#16161e', ink: '#3ef0ff', glow: '#3ef0ff', size: 0.6 }); nm.position.set(0, h + 1.4, z + 1.0); nm.scale.setScalar(0.8); g.add(nm);
  g.userData.ramp = { R, w, h };
  return shadowed(g);
}
export function skateboard({ yaw = 0, spins = [] } = {}) {
  const g = new THREE.Group(), deck = M(0xff3ea5, 0.45, { surface: 'plastic' });
  g.add(mesh(rbox(2.6, 0.22, 0.8, 0.1), deck, 0, 0.55, 0)); for (const sx of [-1, 1]) { g.add(mesh(rbox(0.5, 0.22, 0.8, 0.1), deck, sx * 1.4, 0.68, 0)); for (const sz of [-0.3, 0.3]) { const w = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12), M(0xffffff, 0.4), sx * 0.9, 0.28, sz * 1.2); w.rotation.x = Math.PI / 2; g.add(w); } }
  g.userData.tick = (t) => { let a = 0; for (const [t0, d] of spins) { const u = clamp01((t - t0) / d); a += smooth(u) * Math.PI * 2; } g.rotation.y = yaw + a; };
  g.userData.tick(-9);
  return shadowed(g);
}

// ───────────────────────────── 7 · tennis ─────────────────────────────
export function tennisHouse({ w = 26, h = 11, d = 15 } = {}) {
  const g = new THREE.Group(); base(g, w, h, d, 0xf5efe0, 0xffffff);
  const z = d / 2 + 0.05;
  for (const sx of [-1, 1]) for (const y of [4.4, 8.0]) windowAt(g, sx * 7.4, y, 3.0, 2.8, z);
  door(g, 0, 3.6, 5.2, z, 0x2f6a3a, 0xffffff);
  // the court on the roof: blue rectangle, white lines, net, a fence of poles + translucent screens
  const cw = w - 2, cd = d - 2, court = cv(512, 256, (x, W, H) => { x.fillStyle = '#2f6fc0'; x.fillRect(0, 0, W, H); x.fillStyle = '#3f8f58'; x.fillRect(24, 24, W - 48, H - 48); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(40, 40, W - 80, H - 80); x.beginPath(); x.moveTo(W / 2, 40); x.lineTo(W / 2, H - 40); x.moveTo(40, H / 2); x.lineTo(W - 40, H / 2); x.moveTo(W * 0.27, 40); x.lineTo(W * 0.27, H - 40); x.moveTo(W * 0.73, 40); x.lineTo(W * 0.73, H - 40); x.stroke(); });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), new THREE.MeshStandardMaterial({ map: court, roughness: 0.8 })); cm.rotation.x = -Math.PI / 2; cm.position.set(0, h + 1.3, 0); cm.receiveShadow = true; g.add(cm);
  g.add(mesh(rbox(cw + 0.6, 0.5, cd + 0.6, 0.1), M(0xf5efe0, 0.6), 0, h + 1.0, 0));
  const net = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1), new THREE.MeshBasicMaterial({ visible: false })); g.add(net);
  const netM = new THREE.Mesh(new THREE.PlaneGeometry(cd - 1, 2.0), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); netM.rotation.y = Math.PI / 2; netM.position.set(0, h + 2.4, 0); g.add(netM);
  for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), M(0xdddddd, 0.4, { metalness: 0.6 }), 0, h + 2.4, sz * (cd / 2 - 0.5)));
  const fence = M(0x1f2a36, 0.5);
  for (let i = -3; i <= 3; i++) for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), fence, i * (cw / 6), h + 3.6, sz * (cd / 2 + 0.1)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), fence, sx * cw / 2, h + 3.6, sz * (cd / 2 + 0.1)));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(cw, 4), new THREE.MeshBasicMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); scr.position.set(0, h + 3.6, -cd / 2 - 0.1); g.add(scr);
  const nm = sign('TENNIS CLUB', 10, 1.8, { bg: '#124a22', ink: '#ffffff', glow: '#b5ff9a', size: 0.6 }); nm.position.set(0, h - 1.6, z + 0.5); nm.scale.setScalar(0.85); g.add(nm);
  g.userData.court = { y: h + 1.4, w: cw, d: cd };
  return shadowed(g);
}
export function racket() {
  const g = new THREE.Group(), fr = M(0xd8202a, 0.4, { metalness: 0.4 });
  const head = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.12, 8, 24), fr); head.scale.set(0.82, 1, 1); head.position.y = 2.4; g.add(head);
  const strings = new THREE.Mesh(new THREE.CircleGeometry(0.98, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); strings.scale.set(0.8, 1, 1); strings.position.y = 2.4; g.add(strings);
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.7, 8), fr, 0, 0.95, 0)); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.0, 8), M(0x15151a, 0.8), 0, 0.2, 0));
  return shadowed(g);
}
export function tennisBall({ r = 0.42 } = {}) { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(r, 14, 10), M(0xd4f23a, 0.7, { surface: 'fabric' }))); return g; }

// ───────────────────────────── 8 · rugby ─────────────────────────────
export function rugbyHouse({ w = 26, h = 12, d = 14 } = {}) {
  const g = new THREE.Group(); base(g, w, h, d, 0x8a2a2a, 0xffffff, 'brick');
  const z = d / 2 + 0.05;
  for (const sx of [-1, 1]) for (const y of [4.6, 8.4]) windowAt(g, sx * 8, y, 3.0, 2.8, z);
  door(g, 0, 3.8, 5.4, z, 0x1b1b24, 0xffffff);
  // H goalposts on the roof edge
  const post = M(0xf2f2f2, 0.4, { metalness: 0.4 });
  for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 13, 8), post, sx * 4, h + 7, d / 2 - 1.4));
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 8, 8).rotateZ(Math.PI / 2), post, 0, h + 4.4, d / 2 - 1.4)); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 8), post, 0, h + 2.9, d / 2 - 1.4));
  // mud pitch in front with chalk lines
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshStandardMaterial({ roughness: 1, map: cv(256, 160, (x, W, H) => { x.fillStyle = '#5a4026'; x.fillRect(0, 0, W, H); const R = rng(5); for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(${40 + R() * 40},${28 + R() * 30},${16 + R() * 16},0.5)`; x.beginPath(); x.ellipse(R() * W, R() * H, 4 + R() * 12, 3 + R() * 7, R() * 3, 0, 7); x.fill(); } x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.strokeRect(6, 6, W - 12, H - 12); x.beginPath(); x.moveTo(W * 0.3, 6); x.lineTo(W * 0.3, H - 6); x.moveTo(W * 0.7, 6); x.lineTo(W * 0.7, H - 6); x.stroke(); }) })); mud.rotation.x = -Math.PI / 2; mud.position.set(0, 0.08, z + 11); mud.receiveShadow = true; g.add(mud);
  const nm = sign('RUGBY CLUB', 10, 1.8, { bg: '#2a0d0d', ink: '#ffffff', glow: '#ff9a9a', size: 0.6 }); nm.position.set(0, h + 0.2, z + 1.2); nm.scale.setScalar(0.8); g.add(nm);
  return shadowed(g);
}
export function rugbyBall() { const g = new THREE.Group(), b = mesh(new THREE.SphereGeometry(0.5, 16, 12), M(0x6a3a1c, 0.6, { surface: 'plastic' })); b.scale.set(1.7, 1, 1); g.add(b); const st = mesh(new THREE.TorusGeometry(0.35, 0.04, 6, 14), M(0xffffff, 0.6), 0, 0, 0.5); st.scale.set(1.6, 1, 1); g.add(st); return g; }
export function hoopBall({ r = 0.62 } = {}) { const g = new THREE.Group(), tex = cv(128, 64, (x, W, H) => { x.fillStyle = '#e8741c'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1a0d05'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.moveTo(W / 4, 0); x.lineTo(W / 4, H); x.moveTo((W * 3) / 4, 0); x.lineTo((W * 3) / 4, H); x.stroke(); }); g.add(mesh(new THREE.SphereGeometry(r, 18, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }))); return g; }

export function sportBanners({ a = [-10, 10.5, 0], b = [10, 10.5, 0], sag = 1.2, n = 10, seed = 1 } = {}) {
  const g = new THREE.Group(), pal = [0xd8202a, 0xffd51a, 0x1c4fd0, 0x2f9e46, 0xff8a1f, 0xffffff], A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const pt = (u) => A.clone().lerp(B, u).add(new THREE.Vector3(0, -4 * sag * u * (1 - u), 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pt(i / 12))), 24, 0.05, 5), M(0x20202a, 0.8)));
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.7, 0, 0, 0.7, 0, 0, 0, -2.2, 0], 3)); tri.computeVertexNormals();
  for (let i = 1; i < n; i++) { const f = new THREE.Mesh(tri, new THREE.MeshBasicMaterial({ color: pal[(i + seed) % pal.length], side: THREE.DoubleSide })); f.position.copy(pt(i / n)); g.add(f); }
  return g;
}
