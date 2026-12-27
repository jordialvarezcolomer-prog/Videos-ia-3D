/**
 * SKY LEAGUE PROPS – football in the clouds, one theme per country.
 * ---------------------------------------------------------------------------
 * Same rules as props.js (Group out, options in, sizes in studs, textures via toonMat surfaces); re-exported
 * from props.js so scenes can use them by name.
 *
 *  identity : flag, banner, scoreboard, trophy, goldenBall
 *  Brazil   : palm, drum, hammock          Japan   : sakura, torii, paperLantern, robotBall
 *  Italy    : colosseum, pasta             England : umbrella, rainCloud, teaSet
 *  Argentina: parrilla                      Netherlands: windmill, tulips
 *  Egypt    : pyramid                       Pitch   : skySlab (floating rock slab under a pitch)
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const hex = (n) => '#' + n.toString(16).padStart(6, '0');


/** 25 more national flags (simplified real designs) so a 32-country league can wave its colours */
function extraFlag(x, w, h, c) {
  const band = (cols, vertical, wts) => { const t = wts ? wts.reduce((a, b) => a + b, 0) : cols.length; let o = 0; cols.forEach((col, i) => { const f = (wts ? wts[i] : 1) / t; x.fillStyle = col; vertical ? x.fillRect(o * w, 0, f * w + 1, h) : x.fillRect(0, o * h, w, f * h + 1); o += f; }); };
  const disc = (px, py, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(px * w, py * h, r * h, 0, 7); x.fill(); };
  const star = (px, py, r, col, rot = -Math.PI / 2) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; x[i ? 'lineTo' : 'moveTo'](px * w + Math.cos(a) * rr * h, py * h + Math.sin(a) * rr * h); } x.fill(); };
  const cross = (col, cx, th, col2, th2) => { if (col2) { x.fillStyle = col2; x.fillRect(0, h * (0.5 - th2 / 2), w, h * th2); x.fillRect(w * (cx - th2 * h / w / 2), 0, th2 * h, h); } x.fillStyle = col; x.fillRect(0, h * (0.5 - th / 2), w, h * th); x.fillRect(w * (cx - th * h / w / 2), 0, th * h, h); };
  switch (c) {
    case 'spain': band(['#aa151b', '#f1bf00', '#aa151b'], false, [1, 2, 1]); break;
    case 'france': band(['#0055a4', '#ffffff', '#ef4135'], true); break;
    case 'portugal': band(['#006600', '#ff0000'], true, [2, 3]); disc(0.4, 0.5, 0.2, '#ffcc00'); disc(0.4, 0.5, 0.11, '#ff0000'); break;
    case 'germany': band(['#000000', '#dd0000', '#ffce00'], false); break;
    case 'belgium': band(['#000000', '#fdda24', '#ef3340'], true); break;
    case 'croatia': band(['#ff0000', '#ffffff', '#171796'], false); x.fillStyle = '#ff0000'; x.fillRect(w * 0.4, h * 0.3, w * 0.2, h * 0.4); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(w * (0.4 + i * 0.05), h * (0.3 + j * 0.1), w * 0.05, h * 0.1); break;
    case 'mexico': band(['#006847', '#ffffff', '#ce1126'], true); disc(0.5, 0.5, 0.13, '#8a5a2a'); break;
    case 'usa': for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#b22234'; x.fillRect(0, i * h / 13, w, h / 13 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w * 0.42, h * 7 / 13); x.fillStyle = '#fff'; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(w * (0.05 + i * 0.078), h * (0.07 + j * 0.12), h * 0.016, 0, 7); x.fill(); } break;
    case 'canada': band(['#d52b1e', '#ffffff', '#d52b1e'], true, [1, 2, 1]); x.fillStyle = '#d52b1e'; x.beginPath(); [[0.5, 0.2], [0.56, 0.36], [0.64, 0.3], [0.61, 0.5], [0.69, 0.55], [0.54, 0.62], [0.5, 0.78], [0.46, 0.62], [0.31, 0.55], [0.39, 0.5], [0.36, 0.3], [0.44, 0.36]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * w, b * h)); x.fill(); break;
    case 'colombia': band(['#fcd116', '#003893', '#ce1126'], false, [2, 1, 1]); break;
    case 'uruguay': for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#0038a8' : '#ffffff'; x.fillRect(0, i * h / 9, w, h / 9 + 1); } x.fillStyle = '#fff'; x.fillRect(0, 0, w * 0.4, h * 5 / 9); disc(0.2, 0.28, 0.14, '#fcd116'); break;
    case 'chile': band(['#ffffff', '#d52b1e'], false); x.fillStyle = '#0039a6'; x.fillRect(0, 0, w * 0.33, h / 2); star(0.165, 0.25, 0.17, '#fff'); break;
    case 'peru': band(['#d91023', '#ffffff', '#d91023'], true); break;
    case 'southkorea': x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#cd2e3a'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.24, Math.PI, 0); x.fill(); x.fillStyle = '#0047a0'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.24, 0, Math.PI); x.fill(); x.fillStyle = '#000'; for (const [px, py] of [[0.13, 0.17], [0.87, 0.17], [0.13, 0.83], [0.87, 0.83]]) { x.save(); x.translate(px * w, py * h); x.rotate(px < 0.5 ? (py < 0.5 ? 0.6 : -0.6) : (py < 0.5 ? -0.6 : 0.6)); for (let i = -1; i <= 1; i++) x.fillRect(-w * 0.07, i * h * 0.06 - h * 0.015, w * 0.14, h * 0.03); x.restore(); } break;
    case 'morocco': x.fillStyle = '#c1272d'; x.fillRect(0, 0, w, h); x.strokeStyle = '#006233'; x.lineWidth = h * 0.03; x.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; x[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * h * 0.26, h / 2 + Math.sin(a) * h * 0.26); } x.closePath(); x.stroke(); break;
    case 'senegal': band(['#00853f', '#fdef42', '#e31b23'], true); star(0.5, 0.5, 0.17, '#00853f'); break;
    case 'nigeria': band(['#008751', '#ffffff', '#008751'], true); break;
    case 'ghana': band(['#ce1126', '#fcd116', '#006b3f'], false); star(0.5, 0.5, 0.17, '#000'); break;
    case 'cameroon': band(['#007a5e', '#ce1126', '#fcd116'], true); star(0.5, 0.5, 0.15, '#fcd116'); break;
    case 'ivorycoast': band(['#f77f00', '#ffffff', '#009e60'], true); break;
    case 'sweden': x.fillStyle = '#006aa7'; x.fillRect(0, 0, w, h); cross('#fecc00', 0.36, 0.2); break;
    case 'norway': x.fillStyle = '#ba0c2f'; x.fillRect(0, 0, w, h); cross('#00205b', 0.34, 0.12, '#ffffff', 0.3); break;
    case 'denmark': x.fillStyle = '#c8102e'; x.fillRect(0, 0, w, h); cross('#ffffff', 0.34, 0.16); break;
    case 'switzerland': x.fillStyle = '#d52b1e'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(w * 0.44, h * 0.18, w * 0.12, h * 0.64); x.fillRect(w * 0.3, h * 0.44, w * 0.4, h * 0.12); break;
    case 'poland': band(['#ffffff', '#dc143c'], false); break;
    default: x.fillStyle = '#888'; x.fillRect(0, 0, w, h);
  }
}
const flagCache = new Map();
// ─────────────────────────────── IDENTITY ───────────────────────────────
/** National flag drawn on a canvas (real designs, simplified). */
function flagTexture(country) {
  if (flagCache.has(country)) return flagCache.get(country);
  const tex = cv(384, 256, (x, w, h) => {
    const band = (cols, vertical) => cols.forEach((c, i) => { x.fillStyle = c; vertical ? x.fillRect(i * w / cols.length, 0, w / cols.length + 1, h) : x.fillRect(0, i * h / cols.length, w, h / cols.length + 1); });
    switch (country) {
      case 'brazil': x.fillStyle = '#009c3b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffdf00'; x.beginPath(); x.moveTo(w / 2, h * 0.1); x.lineTo(w * 0.92, h / 2); x.lineTo(w / 2, h * 0.9); x.lineTo(w * 0.08, h / 2); x.fill();
        x.fillStyle = '#002776'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.27, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(w * 0.3, h * 0.46, w * 0.4, h * 0.05); break;
      case 'japan': x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#bc002d'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.3, 0, 7); x.fill(); break;
      case 'italy': band(['#009246', '#ffffff', '#ce2b37'], true); break;
      case 'england': x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#cf142b'; x.fillRect(w * 0.42, 0, w * 0.16, h); x.fillRect(0, h * 0.42, w, h * 0.16); break;
      case 'argentina': band(['#74acdf', '#ffffff', '#74acdf'], false); x.fillStyle = '#f6b40e'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.11, 0, 7); x.fill(); break;
      case 'netherlands': band(['#ae1c28', '#ffffff', '#21468b'], false); break;
      case 'egypt': band(['#ce1126', '#ffffff', '#000000'], false); x.fillStyle = '#c09300'; x.beginPath(); x.arc(w / 2, h / 2, h * 0.1, 0, 7); x.fill(); break;
      default: extraFlag(x, w, h, country);
    }
  });
  flagCache.set(country, tex); return tex;
}

/** Flag on a pole; the cloth ripples (tick). `size` = cloth width. */
export function flag({ country = 'brazil', size = 5, pole = 9 } = {}) {
  const g = new THREE.Group(), h = size * 0.66;
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.16, pole, 10), M(0xe8e4da, 0.3, { metalness: 0.7, surface: 'metal' }), 0, pole / 2, 0));
  g.add(mesh(new THREE.SphereGeometry(0.26, 12, 10), M(0xf2c94c, 0.3, { metalness: 0.8, surface: 'metal' }), 0, pole + 0.1, 0));
  const geo = new THREE.PlaneGeometry(size, h, 24, 8), base = geo.attributes.position.array.slice();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: flagTexture(country), roughness: 0.8, side: THREE.DoubleSide }));
  cloth.position.set(size / 2 + 0.1, pole - h / 2 - 0.2, 0); cloth.castShadow = true; g.add(cloth);
  g.userData.tick = (t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = (base[i * 3] + size / 2) / size; p.setZ(i, Math.sin(u * 7 - t * 4.2) * 0.16 * u + Math.sin(u * 3 - t * 2.1) * 0.06 * u); } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.userData.tick(0);
  return g;
}

/** Wide banner with a country name over its flag colours (replaces the old text-on-pink billboard for names). */
export function banner({ text = 'BRAZIL', colors = ['#009c3b', '#ffdf00'], w = 14, h = 3.2, textColor = '#ffffff', outline = '#10202c' } = {}) {
  const g = new THREE.Group();
  const tex = cv(1024, Math.round(1024 * h / w), (x, cw, ch) => {
    const gr = x.createLinearGradient(0, 0, cw, 0); colors.forEach((c, i) => gr.addColorStop(i / Math.max(1, colors.length - 1), c)); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, cw, ch * 0.08); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, ch * 0.92, cw, ch * 0.08);
    let fs = Math.round(ch * 0.66); x.font = `900 ${fs}px "Arial Black", Impact, sans-serif`; while (x.measureText(text).width > cw * 0.9 && fs > 20) { fs -= 4; x.font = `900 ${fs}px "Arial Black", Impact, sans-serif`; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = ch * 0.1; x.strokeStyle = outline; x.strokeText(text, cw / 2, ch * 0.54); x.fillStyle = textColor; x.fillText(text, cw / 2, ch * 0.54);
  });
  g.add(mesh(rbox(w + 0.5, h + 0.5, 0.5, 0.12), M(0x2b2f3a, 0.5, { surface: 'metal' }), 0, 0, 0));
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0, 0.26));
  const back = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0, -0.26); back.rotation.y = Math.PI; g.add(back);
  return g;
}

/** LED scoreboard on two legs: `home 1 - 0 away`. */
export function scoreboard({ home = 'BRA', away = 'JPN', hs = 0, as = 0, homeColor = '#ffdf00', awayColor = '#1d4fd8', time = "90'" } = {}) {
  const g = new THREE.Group();
  const tex = cv(1024, 256, (x, w, h) => {
    x.fillStyle = '#0b1020'; x.fillRect(0, 0, w, h); x.fillStyle = homeColor; x.fillRect(0, 0, 18, h); x.fillStyle = awayColor; x.fillRect(w - 18, 0, 18, h);
    x.font = '900 120px "Arial Black", Impact, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillStyle = '#fff'; x.fillText(home, 190, 130); x.fillText(away, w - 190, 130);
    x.fillStyle = '#ffd84a'; x.fillText(`${hs} - ${as}`, w / 2, 112); x.font = '700 54px sans-serif'; x.fillStyle = '#7fe0ff'; x.fillText(time, w / 2, 214);
  });
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.6, 8), M(0x3a3f4d, 0.5, { surface: 'metal' }), s * 4.4, 2.3, 0));
  g.add(mesh(rbox(10.4, 3.0, 0.5, 0.15), M(0x1a1f2c, 0.4, { surface: 'metal' }), 0, 5.4, 0));
  g.add(mesh(new THREE.PlaneGeometry(10, 2.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 5.4, 0.27));
  return g;
}

/** Golden trophy (cup) on a base; spins slowly. */
export function trophy({ s = 1 } = {}) {
  const g = new THREE.Group(), gold = M(0xf2b51d, 0.22, { metalness: 0.95, surface: 'metal' });
  const bowlMat = gold.clone(); bowlMat.side = THREE.DoubleSide;
  g.add(mesh(rbox(2.2, 0.5, 2.2, 0.1), M(0x2b2f3a, 0.4), 0, 0.25, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.1, 14), gold, 0, 1.05, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.95, 0.32, 1.6, 20, 1, true), bowlMat, 0, 2.2, 0));
  g.add(mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24).rotateX(Math.PI / 2), gold, 0, 3.0, 0));
  for (const s2 of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 16, Math.PI).rotateZ(s2 > 0 ? -Math.PI / 2 : Math.PI / 2), gold, s2 * 0.98, 2.4, 0));
  g.scale.setScalar(s); g.userData.tick = (t) => { g.rotation.y = t * 0.8; };
  return shadowed(g);
}

/** Golden match ball with an emissive glint. */
export function goldenBall({ r = 0.62 } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(r, 3), gold = M(0xffc928, 0.2, { metalness: 0.95, surface: 'none', emissive: 0xb07a00, emissiveIntensity: 0.35 });
  const ball = mesh(geo, gold, 0, r, 0); g.add(ball);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const p = mesh(new THREE.CircleGeometry(r * 0.2, 5), M(0x7a4a00, 0.4, { metalness: 0.8, surface: 'none' }), Math.cos(a) * r * 0.96, r + Math.sin(a * 2) * r * 0.6, Math.sin(a) * r * 0.96); p.lookAt(0, r, 0); p.rotateY(Math.PI); g.add(p); }
  const glow = mesh(new THREE.SphereGeometry(r * 1.55, 18, 14), new THREE.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }), 0, r, 0); glow.castShadow = false; g.add(glow);
  g.userData.spin = ball; g.userData.radius = r;
  return g;
}

// ─────────────────────────────── BRAZIL ───────────────────────────────
export function palm({ height = 11, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group(), n = 9;
  const trunk = M(0x9c7447, 0.9, { surface: 'bark', repeat: 2 });
  let x = 0, y = 0; const lean = (r() - 0.5) * 1.2;
  for (let i = 0; i < n; i++) { const t = i / n, seg = mesh(new THREE.CylinderGeometry(0.5 - t * 0.18, 0.56 - t * 0.18, height / n + 0.12, 9), trunk, x, y + height / n / 2, 0); seg.rotation.z = -lean * 0.12; g.add(seg); x += Math.sin(lean * 0.12) * (height / n) * -1; y += height / n * 0.99; }
  const top = new THREE.Group(); top.position.set(x, y, 0); g.add(top);
  const leaf = new THREE.MeshStandardMaterial({ color: 0x2f9e3f, roughness: 0.7, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.3, L = 5.2 + r() * 1.6;
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(L * 0.5, 1.1, L, 0); shape.quadraticCurveTo(L * 0.5, -0.5, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 8), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) / L; p.setZ(k, -u * u * 2.6); } geo.computeVertexNormals();
    const fr = mesh(geo, leaf); fr.rotation.order = 'YZX'; fr.rotation.set(0, -a, 0.2 + r() * 0.25); top.add(fr);
  }
  for (let i = 0; i < 3; i++) top.add(mesh(new THREE.SphereGeometry(0.34, 8, 8), M(0x6b4a22, 0.8), Math.cos(i * 2.1) * 0.5, -0.3, Math.sin(i * 2.1) * 0.5));
  g.userData.tick = (t) => { top.rotation.z = Math.sin(t * 0.9 + seed) * 0.035; };
  return shadowed(g);
}

export function drum({ color = 0xe94b3c, s = 1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.7, 20), M(color, 0.5, { surface: 'plastic' }), 0, 0.85, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.12, 20), M(0xdadde4, 0.3, { metalness: 0.8, surface: 'metal' }), 0, 1.74, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.12, 20), M(0xdadde4, 0.3, { metalness: 0.8, surface: 'metal' }), 0, 0.02, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.05, 20), M(0xf4ecd8, 0.8, { surface: 'fabric' }), 0, 1.82, 0));
  g.scale.setScalar(s); g.userData.tick = (t) => { g.children[3].scale.y = 1 + Math.max(0, Math.sin(t * 8)) * 0.3; };
  return shadowed(g);
}

export function hammock({ w = 7, color = 0xff7a3d } = {}) {
  const g = new THREE.Group(), wood = M(0x8a5a2a, 0.8, { surface: 'bark', repeat: 2 });
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 5.2, 8), wood, s * w / 2, 2.6, 0));
  const geo = new THREE.PlaneGeometry(w * 0.92, 2.4, 24, 4); geo.rotateX(-Math.PI / 2);   // lies flat: x along the poles, z across
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w * 0.46); p.setY(i, 4.2 - (1 - u * u) * 1.2 + Math.abs(p.getZ(i)) * 0.18); }   // sag in the middle, edges curl up
  geo.computeVertexNormals();
  const tex = cv(256, 64, (x, cw, ch) => { for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? hex(color) : '#ffe3a0'; x.fillRect(i * cw / 14, 0, cw / 14 + 1, ch); } });
  g.add(Object.assign(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide })), { castShadow: true }));
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5), M(0xf4ecd8, 0.8, { surface: 'none' }), s * w * 0.47, 4.55, 0));
  return shadowed(g);
}

// ─────────────────────────────── JAPAN ───────────────────────────────
export function sakura({ height = 9, crown = 4, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const trunk = M(0x5a3a2a, 0.95, { surface: 'bark', repeat: 2 });
  g.add(mesh(new THREE.CylinderGeometry(0.35, 0.6, height * 0.6, 9), trunk, 0, height * 0.3, 0));
  for (const s of [-1, 1]) { const b = mesh(new THREE.CylinderGeometry(0.16, 0.28, height * 0.45, 7), trunk, s * height * 0.12, height * 0.62, 0); b.rotation.z = -s * 0.7; g.add(b); }
  const pinks = [0xffb7d1, 0xff9ec1, 0xffd3e2, 0xf78fb3];
  const mats = pinks.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, emissive: c, emissiveIntensity: 0.12, flatShading: true }));
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * crown * 0.7, rad = crown * (0.28 + r() * 0.25); g.add(mesh(new THREE.IcosahedronGeometry(rad, 2), mats[i % 4], Math.cos(a) * d, height * 0.85 + (r() - 0.3) * crown * 0.7, Math.sin(a) * d)); }
  const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xffc4d8, side: THREE.DoubleSide, toneMapped: false }), 40), m4 = new THREE.Matrix4(), seedP = [];
  for (let i = 0; i < 40; i++) seedP.push([r() * 6.28, r() * crown * 1.3, r(), r() * 6.28]);
  g.userData.tick = (t) => { for (let i = 0; i < 40; i++) { const [a, d, ph, ro] = seedP[i], f = (t * 0.25 + ph) % 1; m4.makeRotationFromEuler(new THREE.Euler(t + ro, ro, t * 0.7)); m4.setPosition(Math.cos(a) * d + Math.sin(t + ph * 6) * 0.5, height * 0.95 - f * height * 0.9, Math.sin(a) * d); petals.setMatrixAt(i, m4); } petals.instanceMatrix.needsUpdate = true; };
  g.userData.tick(0); g.add(petals);
  return shadowed(g);
}

export function torii({ w = 9, h = 8, color = 0xd8322c } = {}) {
  const g = new THREE.Group(), red = M(color, 0.55, { surface: 'paint' }), black = M(0x1b1b20, 0.5);
  for (const s of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(0.48, 0.55, h, 14), red, s * w * 0.38, h / 2, 0)); g.add(mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.35, 14), black, s * w * 0.38, 0.17, 0)); }
  g.add(mesh(rbox(w * 0.95, 0.65, 0.7, 0.12), red, 0, h * 0.78, 0));
  const top = mesh(rbox(w * 1.25, 0.7, 1.1, 0.14), black, 0, h + 0.3, 0); g.add(top);
  for (const s of [-1, 1]) { const tip = mesh(rbox(1.6, 0.7, 1.1, 0.14), black, s * w * 0.64, h + 0.55, 0); tip.rotation.z = s * 0.28; g.add(tip); }
  g.add(mesh(rbox(0.55, 1.4, 0.5, 0.08), red, 0, h * 0.89, 0));
  return shadowed(g);
}

export function paperLantern({ r = 0.9, color = 0xff4a3a } = {}) {
  const g = new THREE.Group(); const body = mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.65 }), 0, 0, 0); body.scale.y = 1.25; g.add(body);
  for (const y of [-r * 1.2, r * 1.2]) g.add(mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.18, 12), M(0x1b1b20, 0.5), 0, y, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 5), M(0x222222, 0.5), 0, r * 1.2 + 1.0, 0));
  g.userData.tick = (t) => { g.rotation.z = Math.sin(t * 1.3 + r * 7) * 0.06; };
  return shadowed(g, false, false);
}

/** The robot ball: round body, glowing eyes, little propellers; apologises (tick spins the propellers). */
export function robotBall({ r = 0.75 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.y = r; g.add(body);
  body.add(mesh(new THREE.SphereGeometry(r, 24, 18), M(0xf2f4f8, 0.25, { metalness: 0.5, surface: 'metal' })));
  for (const a of [-0.35, 0.35]) body.add(mesh(new THREE.SphereGeometry(r * 0.17, 12, 10), new THREE.MeshBasicMaterial({ color: 0x4af0ff, toneMapped: false }), Math.sin(a) * r * 0.9, r * 0.18, Math.cos(a) * r * 0.9));
  body.add(mesh(new THREE.TorusGeometry(r * 0.98, 0.05, 6, 28).rotateX(Math.PI / 2), M(0xe94b3c, 0.4), 0, -r * 0.1, 0));
  const props = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * r * 0.95, r * 0.3, 0); p.add(mesh(new THREE.BoxGeometry(r * 1.3, 0.04, 0.16), M(0x2b2f3a, 0.4))); p.add(mesh(new THREE.BoxGeometry(0.16, 0.04, r * 1.3), M(0x2b2f3a, 0.4))); body.add(p); props.push(p); }
  g.userData.tick = (t) => { props.forEach((p, i) => { p.rotation.y = t * 28 + i; }); };
  g.userData.spin = body; g.userData.radius = r;
  return shadowed(g);
}

// ─────────────────────────────── ITALY ───────────────────────────────
/** Colosseum-style stands: two rings of arches, a curved wall that wraps a quarter circle behind the pitch. */
export function colosseum({ radius = 34, arc = Math.PI * 0.95, tiers = 3, h = 6, color = 0xe6d2a6 } = {}) {
  const g = new THREE.Group(), stone = M(color, 0.95, { surface: 'stone', repeat: 3 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c140c, roughness: 1 });
  const n = 22, w = (radius * arc) / n;
  for (let t = 0; t < tiers; t++) for (let i = 0; i < n; i++) {
    const a = -arc / 2 + (i + 0.5) * (arc / n);                          // angle around the −Z axis
    const seg = new THREE.Group(); seg.position.set(Math.sin(a) * radius, t * h, -Math.cos(a) * radius); seg.rotation.y = -a;
    seg.add(mesh(rbox(w * 1.02, h, 3.2, 0.12), stone, 0, h / 2, 0));
    const aw = w * 0.64, ah = h * 0.62;                                  // the arch: dark recess + rounded top, framed by two half-pillars
    seg.add(mesh(rbox(aw, ah - aw / 2, 0.5, 0.04), dark, 0, h * 0.1 + (ah - aw / 2) / 2, 1.5));
    seg.add(mesh(new THREE.CylinderGeometry(aw / 2, aw / 2, 0.5, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), dark, 0, h * 0.1 + ah - aw / 2, 1.5));
    for (const sx of [-1, 1]) seg.add(mesh(new THREE.CylinderGeometry(w * 0.07, w * 0.07, h * 0.86, 8), M(0xf0e2bc, 0.9, { surface: 'stone' }), sx * (aw / 2 + w * 0.05), h * 0.45, 1.75));
    seg.add(mesh(rbox(w * 1.06, 0.36, 3.6, 0.06), M(0xf3e6c4, 0.9, { surface: 'stone' }), 0, h - 0.12, 0));   // cornice
    g.add(seg);
  }
  return shadowed(g);
}

export function pasta({ color = 0xf4c542 } = {}) {
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.9, 0.55, 0.5, 18), M(0xf6f1e6, 0.3, { surface: 'none' }), 0, 0.25, 0));
  const tex = M(color, 0.6, { surface: 'none' });
  for (let i = 0; i < 4; i++) { const m = mesh(new THREE.TorusGeometry(0.42 - i * 0.04, 0.09, 8, 18), tex, 0, 0.62 + i * 0.12, 0); m.rotation.x = Math.PI / 2 + (i % 2) * 0.2; g.add(m); }
  g.add(mesh(new THREE.SphereGeometry(0.3, 10, 8), M(0xd8322c, 0.5, { surface: 'none' }), 0, 1.05, 0)); g.userData.tick = (t) => { g.children[g.children.length - 1].position.y = 1.05 + Math.sin(t * 3) * 0.02; };
  return shadowed(g);
}

// ─────────────────────────────── ENGLAND ───────────────────────────────
export function umbrella({ color = 0xd8202e, s = 1, open = true } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), M(0x2b2f3a, 0.4, { metalness: 0.6, surface: 'metal' }), 0, 1.3, 0));
  const dome = mesh(new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ map: cv(256, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? hex(color) : '#ffffff'; x.fillRect(i * w / 8, 0, w / 8 + 1, h); } }), roughness: 0.6, side: THREE.DoubleSide }), 0, 2.2, 0);
  dome.scale.y = 0.75; g.add(dome);
  g.add(mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 12, Math.PI * 1.2), M(0x2b2f3a, 0.4), 0, -0.05, 0));
  g.scale.setScalar(s); return shadowed(g);
}

/** Private rain cloud: dark cumulus + animated rain streaks falling `fall` studs. Follows its owner (the scene moves it). */
export function rainCloud({ size = 5, fall = 14, seed = 3, drops = 320 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8c97a8, roughness: 1, emissive: 0x4a5568, emissiveIntensity: 0.3, flatShading: false });
  for (let i = 0; i < 12; i++) { const rad = size * (0.3 + r() * 0.3), o = mesh(new THREE.IcosahedronGeometry(rad, 2), mat, (r() - 0.5) * size * 1.6, rad * 0.4 + r() * size * 0.3, (r() - 0.5) * size * 0.8); o.castShadow = false; g.add(o); }
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(drops * 6), ph = [];
  for (let i = 0; i < drops; i++) ph.push([(r() - 0.5) * size * 1.6, (r() - 0.5) * size * 0.8, r(), 0.8 + r() * 0.6]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.95 })); rain.frustumCulled = false; g.add(rain);
  g.userData.tick = (t) => { for (let i = 0; i < drops; i++) { const [x, z, p, sp] = ph[i], f = (t * 0.9 * sp + p) % 1, y = -f * fall; pos.set([x, y, z, x - 0.04, y - 0.9, z], i * 6); } geo.attributes.position.needsUpdate = true; };
  g.userData.tick(0);
  return g;
}

export function teaSet({ s = 1 } = {}) {
  const g = new THREE.Group(), china = M(0xf6f3ee, 0.2, { surface: 'none' });
  g.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 18), M(0xc89a62, 0.6, { surface: 'wood' }), 0, 1.6, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 8), M(0x8a5a2a, 0.7, { surface: 'wood' }), 0, 0.8, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.7, 0.55, 0.9, 14), china, -0.2, 2.1, 0)); g.add(mesh(new THREE.SphereGeometry(0.25, 10, 8), china, -0.2, 2.65, 0));
  const spout = mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.7, 8), china, 0.62, 2.3, 0); spout.rotation.z = -0.9; g.add(spout);
  for (const a of [0.6, 2.4]) g.add(mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.28, 12), china, Math.cos(a) * 0.95, 1.78, Math.sin(a) * 0.95));
  g.scale.setScalar(s); return shadowed(g);
}

// ─────────────────────────────── ARGENTINA ───────────────────────────────
/** Parrilla (asado grill): brick base, grate with sausages and steaks, glowing coals and rising smoke. */
export function parrilla({ w = 5 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(w, 1.6, 2.2, 0.1), M(0xb5452f, 0.95, { surface: 'brick', repeat: 2 }), 0, 0.8, 0));
  g.add(mesh(rbox(w * 0.92, 0.3, 1.8, 0.05), new THREE.MeshStandardMaterial({ color: 0x1b1210, emissive: 0xff5a1a, emissiveIntensity: 1.4, roughness: 0.9 }), 0, 1.6, 0));
  for (let i = 0; i < 11; i++) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 5).rotateX(Math.PI / 2), M(0x2b2f3a, 0.4, { metalness: 0.8, surface: 'metal' }), -w * 0.42 + i * (w * 0.84 / 10), 1.95, 0));
  for (let i = 0; i < 5; i++) { const s = mesh(new THREE.CapsuleGeometry(0.18, 0.9, 4, 8), M(i % 2 ? 0xa4452e : 0x8a3a24, 0.6, { surface: 'none' }), -w * 0.32 + i * (w * 0.16), 2.12, (i % 2 - 0.5) * 0.4); s.rotation.z = Math.PI / 2; g.add(s); }
  for (let i = 0; i < 2; i++) g.add(mesh(rbox(0.9, 0.12, 0.7, 0.04), M(0xc2403a, 0.6, { surface: 'none' }), w * 0.28 + i * 0.1, 2.08 + i * 0.1, -0.2 + i * 0.3));
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.2, 8), M(0xb5452f, 0.95, { surface: 'brick', repeat: 1 }), -w * 0.5 - 0.2, 1.6, -0.7));
  const smoke = []; for (let i = 0; i < 6; i++) { const s = mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xdadde6, transparent: true, opacity: 0.4, depthWrite: false }), -w * 0.5 - 0.2, 3.5, -0.7); s.castShadow = false; smoke.push(s); g.add(s); }
  g.userData.tick = (t) => smoke.forEach((s, i) => { const f = (t * 0.35 + i / 6) % 1; s.position.set(-w * 0.5 - 0.2 + Math.sin(f * 5 + i) * 0.5 + f * 1.2, 3.4 + f * 6, -0.7); s.scale.setScalar(0.6 + f * 1.6); s.material.opacity = 0.45 * (1 - f); });
  return shadowed(g);
}

// ─────────────────────────────── NETHERLANDS ───────────────────────────────
/** Dutch windmill: tapered brick tower, cap, four sails that turn (`spin` rad/s). */
export function windmill({ h = 16, color = 0xf0e6d2, spin = 0.9, seed = 1 } = {}) {
  const g = new THREE.Group();
  const tower = mesh(new THREE.CylinderGeometry(h * 0.16, h * 0.28, h, 12), M(color, 0.9, { surface: 'stucco', repeat: 2 }), 0, h / 2, 0); g.add(tower);
  g.add(mesh(new THREE.CylinderGeometry(h * 0.3, h * 0.3, h * 0.08, 12), M(0x6b4a2a, 0.8, { surface: 'wood' }), 0, h * 0.04, 0));
  g.add(mesh(new THREE.ConeGeometry(h * 0.2, h * 0.22, 12), M(0xb5452f, 0.8, { surface: 'brick', repeat: 2 }), 0, h + h * 0.1, 0));
  g.add(mesh(rbox(h * 0.1, h * 0.17, 0.2, 0.03), M(0x6b4a2a, 0.8, { surface: 'wood' }), 0, h * 0.09, h * 0.28 - 0.35));
  const hub = new THREE.Group(); hub.position.set(0, h * 0.86, h * 0.2); g.add(hub);
  hub.add(mesh(new THREE.CylinderGeometry(h * 0.04, h * 0.04, h * 0.1, 10).rotateX(Math.PI / 2), M(0x3a3f4a, 0.5, { surface: 'metal' }), 0, 0, h * 0.02));
  for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; hub.add(arm);
    arm.add(mesh(rbox(h * 0.035, h * 0.62, h * 0.03, 0.02), M(0x6b4a2a, 0.8, { surface: 'wood' }), 0, h * 0.32, 0.06));
    const lat = mesh(rbox(h * 0.13, h * 0.4, h * 0.012, 0.01), M(0xf6efe0, 0.9, { surface: 'fabric', repeat: 2 }), h * 0.085, h * 0.36, 0.08); arm.add(lat); }
  g.userData.hub = hub; g.userData.tick = (t) => { hub.rotation.z = -t * spin + seed; };
  return shadowed(g);
}

export function tulips({ length = 8, rows = 3, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group(), cols = [0xe0352f, 0xffc928, 0xff6f9a, 0xffffff, 0xff8a1a];
  const stem = M(0x3f9e32, 0.8, { surface: 'foliage' });
  g.add(mesh(rbox(length, 0.4, rows * 1.1, 0.12), M(0x6a4a2a, 0.95, { surface: 'soil', repeat: 2 }), 0, 0.2, 0));
  for (let k = 0; k < rows; k++) for (let i = 0; i < length * 1.4; i++) {
    const x = -length / 2 + 0.3 + i * (length / (length * 1.4)), z = (k - (rows - 1) / 2) * 1.0 + (r() - 0.5) * 0.2, c = cols[(k + (i >> 2)) % cols.length], hh = 0.9 + r() * 0.4;
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, hh, 5), stem, x, 0.4 + hh / 2, z));
    const bud = mesh(new THREE.SphereGeometry(0.2, 8, 7), M(c, 0.6, { surface: 'none' }), x, 0.4 + hh + 0.05, z); bud.scale.set(0.85, 1.25, 0.85); g.add(bud);
  }
  return shadowed(g);
}

// ─────────────────────────────── EGYPT ───────────────────────────────
/** Stepped-smooth pyramid with sandstone texture and a darker entrance; `count` makes a family. */
export function pyramid({ w = 30, h = 20, color = 0xe2b866, seed = 1 } = {}) {
  const g = new THREE.Group(), sand = M(color, 0.97, { surface: 'stone', repeat: 5 });
  const body = mesh(new THREE.ConeGeometry(w * Math.SQRT1_2, h, 4, 4).rotateY(Math.PI / 4), sand, 0, h / 2, 0); g.add(body);
  for (let i = 1; i < 9; i++) { const y = (i / 9) * h, ww = w * (1 - i / 9); const ring = mesh(rbox(ww + 0.35, 0.28, ww + 0.35, 0.05), M(0xc79d4c, 1, { surface: 'stone' }), 0, y, 0); ring.castShadow = false; g.add(ring); }
  g.add(mesh(new THREE.ConeGeometry(w * 0.045, h * 0.06, 4).rotateY(Math.PI / 4), M(0xffd24a, 0.3, { metalness: 0.9, surface: 'metal' }), 0, h - 0.1, 0));
  g.add(mesh(rbox(w * 0.1, h * 0.14, 0.4, 0.05), new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 1 }), 0, h * 0.07, w / 2 * 0.98 - h * 0.0));
  return shadowed(g);
}

// ─────────────────────────────── PITCH ───────────────────────────────
/** The rock slab a pitch floats on: grass-edged top plate + a rocky inverted cone with hanging stalactites, vines and glowing crystals. */
export function skySlab({ w = 70, d = 46, depth = 22, rock = 0xa08a6a, edge = 0x5cba44, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group();
  g.add(mesh(rbox(w + 1.2, 1.2, d + 1.2, 0.35), M(edge, 0.9, { surface: 'grass', repeat: 20 }), 0, -0.62, 0));
  const rockMat = M(rock, 1, { flatShading: true, surface: 'stone', repeat: 6 });
  const geo = new THREE.CylinderGeometry(1, 0.2, depth, 28, 7, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = (y + depth / 2) / depth, a = Math.atan2(p.getZ(i), p.getX(i)), k = 0.78 + 0.22 * Math.sin(a * 5 + y * 0.9 + seed) + (r() - 0.5) * 0.13; const rx = (w / 2) * Math.max(0.12, 0.2 + 0.8 * t) * k, rz = (d / 2) * Math.max(0.12, 0.2 + 0.8 * t) * k; p.setX(i, Math.cos(a) * rx); p.setZ(i, Math.sin(a) * rz); p.setY(i, y - depth / 2 - 1.2 + (r() - 0.5) * 0.6); }
  geo.computeVertexNormals(); const body = mesh(geo, rockMat); body.material = rockMat.clone(); body.material.side = THREE.DoubleSide; g.add(body);
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, rr = 0.55 + r() * 0.35, L = 4 + r() * 8; const s = mesh(new THREE.ConeGeometry(0.9 + r() * 1.3, L, 6), rockMat, Math.cos(a) * w / 2 * rr * 0.55, -depth * 0.55 - L / 2 + r() * 3, Math.sin(a) * d / 2 * rr * 0.55); s.rotation.x = Math.PI; g.add(s); }
  const crys = new THREE.MeshStandardMaterial({ color: 0x6fe3ff, emissive: 0x2fb8e8, emissiveIntensity: 1.1, roughness: 0.2, metalness: 0.2, flatShading: true });
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, rr = 0.7 + r() * 0.2; const c = mesh(new THREE.OctahedronGeometry(0.7 + r() * 0.7), crys, Math.cos(a) * w / 2 * rr * 0.62, -3 - r() * depth * 0.45, Math.sin(a) * d / 2 * rr * 0.62); c.scale.y = 2.2; c.rotation.set(r(), r(), r()); c.castShadow = false; g.add(c); }
  g.userData.groundCover = false; return g;
}
