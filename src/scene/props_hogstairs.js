/**
 * HOGWARTS STAIRCASE HALL + PORTRAITS (v2)
 * ---------------------------------------------------------------------------
 *  portrait({who})   an oil painting in a gilded baroque frame with a brass nameplate; eight recognisable inhabitants
 *                    (0 the Fat Lady in pink silk, 1 Sir Cadogan the knight with his plume and little pony, 2 an ancient wizard with a long beard,
 *                    3 a witch with a green gown, hat and black cat, 4 a crowned medieval king, 5 a Renaissance lady with a fan,
 *                    6 a Slytherin sorcerer with a serpent, 7 a Gryffindor swordsman in a lion cloak). Their pose changes (they whisper behind a
 *                    hand, glance sideways, wink); the painting is lit by a small brass picture lamp. Hang on a wall facing +Z.
 *  grandStairs       a 70 × 70 × 140 stairwell: masonry walls with pointed-arch niches (portraits inside), a chequered floor, columns, knight armour,
 *                    iron chandeliers with candles, tall moonlit windows and SIX heavy stone flights with carved balusters that swing between
 *                    landings on a slow rhythm (the staircases move).
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { masonryMat } from './castle_hog.js';
import { floatingCandles } from './props_hog.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const glowTex = (hex) => cv(64, 64, (x, W, H) => { const c = new THREE.Color(hex), r = (c.r * 255) | 0, g = (c.g * 255) | 0, b = (c.b * 255) | 0, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, `rgba(${r},${g},${b},0.85)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, W, H); });
const flame = (size, hex = 0xffa040) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); return s; };

// ───────────────────────────── paintings ─────────────────────────────
const NAMES = ['The Fat Lady', 'Sir Cadogan', 'Merlin the Elder', 'Dame Morwen', 'King Alaric', 'Lady Isolde', 'Salazar the Sly', 'Godric the Bold'];
function paint(who, pose, w, h) {
  return cv(384, Math.round(384 * h / w), (x, W, H) => {
    const R = rng(who * 7 + 1);
    // oil-paint background: a dusky landscape or a dim drawing room, with brush noise and a vignette
    const sky = x.createLinearGradient(0, 0, 0, H * 0.6); const SK = [['#6a5a8a', '#e8b890'], ['#3a4a6a', '#c8a878'], ['#2a3a4a', '#7a8a6a'], ['#1a2a1a', '#4a6a3a'], ['#4a2a2a', '#c89060'], ['#2a2a3a', '#8a7a9a'], ['#102418', '#3a6a4a'], ['#4a1a1a', '#e0a050']][who]; sky.addColorStop(0, SK[0]); sky.addColorStop(1, SK[1]); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(20,30,20,0.55)'; x.beginPath(); x.moveTo(0, H * 0.58); for (let i = 0; i <= 8; i++) x.lineTo(i * W / 8, H * (0.52 + R() * 0.1)); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = 'rgba(14,22,12,0.7)'; for (let i = 0; i < 6; i++) { const bx = R() * W, bh = 60 + R() * 90; x.beginPath(); x.moveTo(bx - 28, H * 0.62); x.lineTo(bx, H * 0.62 - bh); x.lineTo(bx + 28, H * 0.62); x.fill(); }
    // figure helper bits
    const cx = W / 2 + (pose === 1 ? 18 : pose === 2 ? -14 : 0), headY = H * 0.36, hr = W * 0.17;
    const face = (skin, rouge = 0) => { x.fillStyle = skin; x.beginPath(); x.ellipse(cx, headY, hr * 0.92, hr * 1.1, pose === 1 ? 0.14 : pose === 2 ? -0.1 : 0, 0, 6.283); x.fill(); if (rouge) { x.fillStyle = `rgba(220,90,90,${rouge})`; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * hr * 0.5, headY + hr * 0.3, hr * 0.22, hr * 0.15, 0, 0, 6.283); x.fill(); } } };
    const eyes = () => { for (const s of [-1, 1]) { x.fillStyle = '#f6f0e4'; x.beginPath(); x.ellipse(cx + s * hr * 0.38, headY - hr * 0.1, hr * 0.2, pose === 3 && s > 0 ? hr * 0.03 : hr * 0.14, 0, 0, 6.283); x.fill(); x.fillStyle = '#251a14'; x.beginPath(); x.arc(cx + s * hr * 0.38 + (pose === 1 ? hr * 0.1 : pose === 2 ? -hr * 0.1 : 0), headY - hr * 0.08, hr * 0.075, 0, 6.283); x.fill(); x.strokeStyle = '#3a2418'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + s * hr * 0.18, headY - hr * 0.4 - (pose === 2 ? 4 : 0)); x.lineTo(cx + s * hr * 0.62, headY - hr * 0.34); x.stroke(); } x.strokeStyle = '#6a2a24'; x.lineWidth = 5; x.beginPath(); if (pose === 1 || pose === 3) { x.ellipse(cx + (pose === 1 ? 8 : 0), headY + hr * 0.52, hr * 0.14, hr * 0.1, 0, 0, 6.283); x.stroke(); } else { x.arc(cx, headY + hr * 0.35, hr * 0.3, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); } };
    const hand = () => { if (pose === 1) { x.fillStyle = '#e8c8a0'; x.beginPath(); x.ellipse(cx + hr * 1.15, headY + hr * 0.65, hr * 0.36, hr * 0.5, 0.6, 0, 6.283); x.fill(); } };
    const shoulders = (col, hl) => { const g = x.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, hl); g.addColorStop(1, col); x.fillStyle = g; x.beginPath(); x.moveTo(cx - W * 0.46, H); x.quadraticCurveTo(cx - W * 0.44, H * 0.58, cx - hr * 0.5, H * 0.54); x.lineTo(cx + hr * 0.5, H * 0.54); x.quadraticCurveTo(cx + W * 0.44, H * 0.58, cx + W * 0.46, H); x.fill(); };
    if (who === 0) { shoulders('#c4457a', '#f09ac0'); x.fillStyle = '#f3d6bc'; x.beginPath(); x.ellipse(cx, H * 0.56, hr * 1.1, hr * 0.5, 0, 0, 3.15); x.fill(); x.fillStyle = '#5a2a1a'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(cx + (i - 3.5) * hr * 0.3, headY - hr * 1.0 + Math.sin(i) * 8, hr * 0.3, 0, 6.283); x.fill(); } face('#f3d6bc', 0.5); eyes(); x.fillStyle = '#e8d890'; x.beginPath(); x.arc(cx, H * 0.6, 6, 0, 6.283); x.fill(); x.fillStyle = 'rgba(180,40,60,0.85)'; x.fillRect(cx + hr * 1.3, H * 0.66, 14, 36); x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillRect(cx + hr * 1.3 + 3, H * 0.66, 3, 30); }
    else if (who === 1) { shoulders('#7a8590', '#d6dde4'); x.fillStyle = '#9aa4ae'; x.beginPath(); x.ellipse(cx, headY - hr * 0.1, hr * 1.12, hr * 1.35, 0, 0, 6.283); x.fill(); x.fillStyle = '#2a2a30'; x.fillRect(cx - hr * 0.9, headY - hr * 0.1, hr * 1.8, hr * 0.22); face('#f0cca0'); x.fillStyle = '#9aa4ae'; x.beginPath(); x.ellipse(cx, headY - hr * 0.8, hr * 1.05, hr * 0.6, 0, 0, 6.283); x.fill(); x.fillStyle = '#c8302a'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(cx + 10 + i * 9, headY - hr * 1.7 + i * 5, 10, 54, 0.4 + i * 0.12, 0, 6.283); x.fill(); } eyes(); x.fillStyle = '#4a2a14'; x.beginPath(); x.moveTo(cx - hr * 0.7, headY + hr * 0.3); x.quadraticCurveTo(cx, headY + hr * 0.1, cx + hr * 0.7, headY + hr * 0.3); x.quadraticCurveTo(cx, headY + hr * 0.5, cx - hr * 0.7, headY + hr * 0.3); x.fill(); x.fillStyle = '#9a5a2a'; x.beginPath(); x.ellipse(W * 0.8, H * 0.82, 46, 28, 0, 0, 6.283); x.fill(); x.beginPath(); x.arc(W * 0.9, H * 0.76, 18, 0, 6.283); x.fill(); x.fillStyle = '#e8e0d0'; x.fillRect(W * 0.12, H * 0.5, 7, H * 0.4); }
    else if (who === 2) { shoulders('#2a3a8a', '#5a6ac0'); x.fillStyle = '#e8e8ee'; x.beginPath(); x.ellipse(cx, headY - hr * 0.1, hr * 1.2, hr * 1.35, 0, 0, 6.283); x.fill(); face('#ecc9a2'); x.fillStyle = '#e8e8ee'; x.beginPath(); x.moveTo(cx - hr * 0.95, headY + hr * 0.2); x.quadraticCurveTo(cx, headY + hr * 3.6, cx + hr * 0.95, headY + hr * 0.2); x.quadraticCurveTo(cx, headY + hr * 0.8, cx - hr * 0.95, headY + hr * 0.2); x.fill(); x.fillStyle = '#25306a'; x.beginPath(); x.moveTo(cx - hr * 1.3, headY - hr * 0.7); x.lineTo(cx + hr * 0.2, headY - hr * 3.2); x.lineTo(cx + hr * 1.3, headY - hr * 0.7); x.closePath(); x.fill(); x.fillStyle = '#f2d85a'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(cx - hr * 0.6 + R() * hr * 1.4, headY - hr * 2.0 + R() * hr * 1.0, 4, 0, 6.283); x.fill(); } eyes(); x.strokeStyle = '#6a4a22'; x.lineWidth = 8; x.beginPath(); x.moveTo(W * 0.86, H * 0.2); x.lineTo(W * 0.8, H); x.stroke(); }
    else if (who === 3) { shoulders('#1f6a3a', '#5ac080'); x.fillStyle = '#1a1a1a'; x.beginPath(); x.ellipse(cx, headY - hr * 0.1, hr * 1.0, hr * 1.2, 0, 0, 6.283); x.fill(); face('#e6c8a8', 0.3); x.fillStyle = '#1a1a1a'; x.beginPath(); x.ellipse(cx, headY - hr * 0.95, hr * 1.7, hr * 0.28, 0, 0, 6.283); x.fill(); x.beginPath(); x.moveTo(cx - hr * 0.95, headY - hr * 0.95); x.lineTo(cx + hr * 0.3, headY - hr * 3.4); x.lineTo(cx + hr * 0.95, headY - hr * 0.95); x.closePath(); x.fill(); x.fillStyle = '#c9a24a'; x.fillRect(cx - hr * 0.95, headY - hr * 1.15, hr * 1.9, 8); eyes(); x.fillStyle = '#101010'; x.beginPath(); x.ellipse(W * 0.78, H * 0.8, 36, 30, 0, 0, 6.283); x.fill(); x.beginPath(); x.moveTo(W * 0.7, H * 0.7); x.lineTo(W * 0.72, H * 0.62); x.lineTo(W * 0.76, H * 0.68); x.fill(); x.beginPath(); x.moveTo(W * 0.82, H * 0.7); x.lineTo(W * 0.86, H * 0.62); x.lineTo(W * 0.88, H * 0.7); x.fill(); x.fillStyle = '#ffd83a'; x.beginPath(); x.arc(W * 0.75, H * 0.77, 4, 0, 6.283); x.arc(W * 0.81, H * 0.77, 4, 0, 6.283); x.fill(); }
    else if (who === 4) { shoulders('#7a1a1a', '#c84a3a'); x.fillStyle = '#e6e0d0'; x.beginPath(); x.ellipse(cx, H * 0.58, hr * 1.2, hr * 0.45, 0, 0, 3.15); x.fill(); face('#e8c4a0', 0.2); x.fillStyle = '#c05a18'; x.beginPath(); x.ellipse(cx, headY + hr * 0.5, hr * 0.92, hr * 0.9, 0, 0.1, 3.05); x.fill(); eyes(); x.fillStyle = '#e6b422'; x.beginPath(); x.moveTo(cx - hr * 0.9, headY - hr * 0.9); for (let i = 0; i <= 5; i++) { x.lineTo(cx - hr * 0.9 + i * hr * 0.36, headY - hr * (i % 2 ? 1.3 : 1.9)); } x.lineTo(cx + hr * 0.9, headY - hr * 0.8); x.closePath(); x.fill(); x.fillStyle = '#c8302a'; x.beginPath(); x.arc(cx, headY - hr * 1.25, 6, 0, 6.283); x.fill(); x.fillStyle = '#e6b422'; x.fillRect(cx - hr * 0.5, H * 0.6, hr, 12); }
    else if (who === 5) { shoulders('#2a2a4a', '#6a6a9a'); x.fillStyle = '#f2e2d0'; x.beginPath(); x.ellipse(cx, H * 0.565, hr * 1.2, hr * 0.5, 0, 0, 3.15); x.fill(); x.fillStyle = '#3a2418'; x.beginPath(); x.ellipse(cx, headY - hr * 0.25, hr * 1.1, hr * 1.15, 0, 0, 6.283); x.fill(); face('#f5ddc8', 0.45); x.fillStyle = '#3a2418'; x.beginPath(); x.ellipse(cx, headY - hr * 0.9, hr * 0.9, hr * 0.4, 0, 0, 6.283); x.fill(); eyes(); x.fillStyle = '#e8e0f0'; x.beginPath(); x.moveTo(W * 0.74, H * 0.7); for (let i = 0; i < 6; i++) x.lineTo(W * 0.74 + Math.cos(-1 + i * 0.4) * 80, H * 0.7 + Math.sin(-1 + i * 0.4) * 80); x.closePath(); x.fill(); x.fillStyle = '#e8d890'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(cx + (i - 2.5) * 11, H * 0.6, 4, 0, 6.283); x.fill(); } }
    else if (who === 6) { shoulders('#103a22', '#2f8a52'); x.fillStyle = '#10100e'; x.beginPath(); x.ellipse(cx, headY - hr * 0.2, hr * 1.0, hr * 1.2, 0, 0, 6.283); x.fill(); face('#e0d4b8'); x.fillStyle = '#10100e'; x.beginPath(); x.ellipse(cx, headY - hr * 0.85, hr * 1.0, hr * 0.45, 0, 0, 6.283); x.fill(); eyes(); x.fillStyle = '#10100e'; x.beginPath(); x.moveTo(cx - hr * 0.35, headY + hr * 0.62); x.lineTo(cx, headY + hr * 1.3); x.lineTo(cx + hr * 0.35, headY + hr * 0.62); x.fill(); x.strokeStyle = '#3ad070'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(W * 0.14, H * 0.95); x.bezierCurveTo(W * 0.1, H * 0.7, W * 0.3, H * 0.62, W * 0.22, H * 0.46); x.bezierCurveTo(W * 0.16, H * 0.34, W * 0.3, H * 0.3, W * 0.36, H * 0.24); x.stroke(); x.fillStyle = '#3ad070'; x.beginPath(); x.ellipse(W * 0.37, H * 0.23, 17, 11, -0.5, 0, 6.283); x.fill(); x.fillStyle = '#e8e8f0'; x.fillRect(W * 0.8, H * 0.66, 30, 30); }
    else { shoulders('#b02a1a', '#f08a4a'); x.fillStyle = '#e6b422'; x.beginPath(); x.ellipse(cx, H * 0.56, hr * 1.4, hr * 0.55, 0, 0, 3.15); x.fill(); x.fillStyle = '#5a2a10'; x.beginPath(); x.ellipse(cx, headY - hr * 0.2, hr * 1.15, hr * 1.25, 0, 0, 6.283); x.fill(); face('#ecc4a0', 0.15); x.fillStyle = '#5a2a10'; x.beginPath(); x.ellipse(cx, headY - hr * 0.95, hr * 1.0, hr * 0.5, 0, 0, 6.283); x.fill(); eyes(); x.fillStyle = '#3a1a08'; x.beginPath(); x.moveTo(cx - hr * 0.6, headY + hr * 0.42); x.quadraticCurveTo(cx, headY + hr * 0.2, cx + hr * 0.6, headY + hr * 0.42); x.quadraticCurveTo(cx, headY + hr * 0.62, cx - hr * 0.6, headY + hr * 0.42); x.fill(); x.fillStyle = '#c8d0d8'; x.fillRect(W * 0.2, H * 0.28, 12, H * 0.5); x.fillStyle = '#e6b422'; x.fillRect(W * 0.14, H * 0.28, 24, 12); }
    hand();
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,235,200' : '0,0,0'},${0.015 + R() * 0.035})`; x.save(); x.translate(R() * W, R() * H); x.rotate(0.6); x.fillRect(0, 0, 8 + R() * 24, 1.5); x.restore(); }
    const vg = x.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    const cr = x.createLinearGradient(0, 0, W, H); cr.addColorStop(0, 'rgba(255,220,160,0.10)'); cr.addColorStop(0.5, 'rgba(255,255,255,0)'); cr.addColorStop(1, 'rgba(255,220,160,0.08)'); x.fillStyle = cr; x.fillRect(0, 0, W, H);
  });
}
function frameTexture(w, h) {
  return cv(512, Math.round(512 * (h + 1.6) / (w + 1.6)), (x, W, H) => {
    x.clearRect(0, 0, W, H); const t = 52;
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#f2d27a'); gr.addColorStop(0.35, '#b88a2a'); gr.addColorStop(0.65, '#f6dc8a'); gr.addColorStop(1, '#8a6218');
    x.fillStyle = gr; x.beginPath(); x.rect(0, 0, W, H); x.rect(t, t, W - 2 * t, H - 2 * t); x.fill('evenodd');
    x.strokeStyle = 'rgba(60,36,6,0.8)'; x.lineWidth = 3; x.strokeRect(2, 2, W - 4, H - 4); x.strokeRect(t, t, W - 2 * t, H - 2 * t); x.strokeStyle = 'rgba(255,240,180,0.7)'; x.lineWidth = 2; x.strokeRect(t * 0.45, t * 0.45, W - t * 0.9, H - t * 0.9);
    const R = rng(3); x.fillStyle = 'rgba(70,44,8,0.55)'; for (let i = 0; i < 26; i++) { const px = t * 0.5 + (i / 25) * (W - t), py = t * 0.5; x.beginPath(); x.arc(px, py, 6, 0, 6.28); x.arc(px, H - t * 0.5, 6, 0, 6.28); x.fill(); } for (let i = 0; i < 32; i++) { const py = t * 0.5 + (i / 31) * (H - t); x.beginPath(); x.arc(t * 0.5, py, 6, 0, 6.28); x.arc(W - t * 0.5, py, 6, 0, 6.28); x.fill(); }
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) { x.save(); x.translate(cx, cy); x.scale(sx, sy); x.fillStyle = '#f6dc8a'; x.strokeStyle = '#6a4a10'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(110, 0); x.quadraticCurveTo(80, 40, 40, 40); x.quadraticCurveTo(40, 80, 0, 110); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.arc(46, 46, 16, 0, 6.28); x.fillStyle = '#b88a2a'; x.fill(); x.stroke(); x.restore(); }
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,245,200' : '70,40,8'},${0.05 + R() * 0.1})`; x.fillRect(R() * W, R() * H, 4 + R() * 12, 1.5); }
  });
}
export function portrait({ w = 6, h = 8, seed = 1, who = 0 } = {}) {
  const g = new THREE.Group(), id = who % 8, frames = [0, 1, 2, 3].map((p) => paint(id, p, w, h));
  const fm = new THREE.MeshStandardMaterial({ map: frameTexture(w, h), transparent: true, alphaTest: 0.05, metalness: 0.7, roughness: 0.35, emissive: 0x3a2a08, emissiveIntensity: 0.25 });
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.6, h + 1.6), fm); frame.position.set(0, h / 2, 0.56); frame.castShadow = true; g.add(frame);
  g.add(mesh(rbox(w + 1.3, h + 1.3, 0.5, 0.15), M(0x6a4a14, 0.5, { metalness: 0.6, surface: 'none' }), 0, h / 2, 0.18));            // frame depth
  g.add(mesh(rbox(w + 0.2, h + 0.2, 0.3, 0.05), M(0x120c06, 0.9), 0, h / 2, 0.36));                                                      // inner shadow lip
  const pm = new THREE.MeshStandardMaterial({ map: frames[0], roughness: 0.6, emissive: 0xffffff, emissiveMap: frames[0], emissiveIntensity: 0.32 }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); pl.position.set(0, h / 2, 0.52); g.add(pl);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, 0.62), new THREE.MeshStandardMaterial({ map: cv(256, 40, (x, W, H) => { x.fillStyle = '#c9a24a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#6a4a10'; x.lineWidth = 3; x.strokeRect(2, 2, W - 4, H - 4); x.fillStyle = '#2a1a06'; x.font = 'italic 700 22px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(NAMES[id], W / 2, H / 2 + 1, W - 14); }), metalness: 0.6, roughness: 0.4 })); plate.position.set(0, -0.5, 0.6); g.add(plate);
  const arm = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 6), M(0xc9a24a, 0.3, { metalness: 0.9, surface: 'none' }), 0, h + 1.5, 0.95); arm.rotation.x = 0.8; g.add(arm); const shade = mesh(new THREE.CylinderGeometry(0.2, 0.5, 0.5, 10, 1, true), M(0xc9a24a, 0.3, { metalness: 0.9, surface: 'none' }), 0, h + 2.2, 1.55); shade.rotation.x = 0.3; g.add(shade); const lf = flame(2.2, 0xffd890); lf.position.set(0, h + 2.1, 1.55); g.add(lf);
  const R = rng(seed * 5 + who);
  g.userData.tick = (t) => { const ph = t * (0.5 + id * 0.03) + id * 1.7 + R() * 0; const u = ((ph % 4) + 4) % 4; const k = u < 1.6 ? 0 : u < 2.3 ? 1 : u < 3.0 ? 2 : u < 3.2 ? 3 : 0; pm.map = frames[k]; pm.emissiveMap = frames[k]; lf.material.opacity = 0.85 + Math.sin(t * 9 + id) * 0.1; };
  g.userData.tick(0); return g;
}

// ───────────────────────────── the staircase hall ─────────────────────────────
export function grandStairs({ seed = 2 } = {}) {
  const g = new THREE.Group(), R = rng(seed), W = 70, H = 140, wall = masonryMat('plain'), stone = M(0x8a857b, 0.9, { surface: 'stone', repeat: 4 }), dark = M(0x4a4742, 0.9, { surface: 'stone', repeat: 3 }), wood = M(0x4a2e16, 0.65, { surface: 'wood', repeat: 2 }), gold = M(0xc9a24a, 0.35, { metalness: 0.85, surface: 'none' });
  // floor: chequered flagstones
  const chk = cv(512, 512, (x, Wd, Hd) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#8a8478' : '#58544c'; x.fillRect(i * 64, j * 64, 64, 64); const r = rng(i * 9 + j); for (let k = 0; k < 20; k++) { x.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; x.fillRect(i * 64 + r() * 60, j * 64 + r() * 60, 3 + r() * 14, 2); } } }); chk.wrapS = chk.wrapT = THREE.RepeatWrapping; chk.repeat.set(5, 5);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshStandardMaterial({ map: chk, bumpMap: chk, bumpScale: 0.8, roughness: 0.5, metalness: 0.05 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  // four masonry walls with pointed-arch niches holding portraits, stone ribs, and tall moonlit windows high up
  const walls = [[-W / 2, 0, Math.PI / 2], [W / 2, 0, -Math.PI / 2], [0, -W / 2, 0], [0, W / 2, Math.PI]];
  const moonT = new THREE.MeshBasicMaterial({ color: 0x7fa0ff, toneMapped: false, transparent: true, opacity: 0.85 });
  let pi = 0;
  walls.forEach(([x, z, ry], wi) => {
    const w = new THREE.Group(); w.position.set(x, 0, z); w.rotation.y = ry; g.add(w);
    const slab = mesh(new THREE.BoxGeometry(W + 4, H, 3), wall); slab.position.set(0, H / 2, -1.5); w.add(slab);
    for (let i = 0; i < 6; i++) w.add(mesh(rbox(3.2, H, 2.6, 0.3), stone, -W / 2 + 2 + i * (W - 4) / 5, H / 2, 0.5));
    for (let k = 0; k < 6; k++) { const y = 22 + k * 22; const rib = mesh(new THREE.TorusGeometry(W / 2, 0.9, 6, 30, Math.PI), dark, 0, y - 12, 0.7); rib.scale.set(1, 0.1, 1); w.add(rib); w.add(mesh(rbox(W, 1.0, 1.6, 0.1), stone, 0, y - 12.6, 0.4)); }
    for (let c = 0; c < 4; c++) for (let r2 = 0; r2 < 5; r2++) { // niches with portraits (not on the top row, where the windows are)
      const nx = -W / 2 + 12 + c * 15.4, ny = 7 + r2 * 24; if ((wi + c + r2) % 3 === 0) continue;
      w.add(mesh(rbox(8.4, 12.4, 1.2, 0.2), M(0x16110c, 0.95), nx, ny + 5.6, -0.2)); const arch = mesh(new THREE.TorusGeometry(4.5, 0.7, 6, 18, Math.PI), stone, nx, ny + 11.6, 0.55); w.add(arch); w.add(mesh(rbox(1.2, 12, 1.2, 0.1), stone, nx - 4.6, ny + 5.8, 0.5)); w.add(mesh(rbox(1.2, 12, 1.2, 0.1), stone, nx + 4.6, ny + 5.8, 0.5));
      const p = portrait({ w: 5.4, h: 7.6, seed: pi + 1, who: pi }); p.position.set(nx, ny + 1.0, 0.1); w.add(p); pi++;
    }
    for (let i = 0; i < 4; i++) { const wx = -W / 2 + 10 + i * 17, wy = H - 22; w.add(mesh(rbox(8.8, 24, 0.6, 0.2), dark, wx, wy, 0.4)); const pane = mesh(new THREE.PlaneGeometry(7.2, 21), moonT, wx, wy - 0.5, 0.75); pane.castShadow = false; w.add(pane); for (let k = 0; k < 3; k++) w.add(mesh(rbox(7.4, 0.3, 0.3, 0.05), dark, wx, wy - 8 + k * 7, 0.85)); w.add(mesh(rbox(0.3, 21, 0.3, 0.05), dark, wx, wy - 0.5, 0.85)); }
  });
  g.add(mesh(rbox(W + 6, 4, W + 6, 0.5), dark, 0, H + 2, 0));
  // suits of armour on plinths at the corners
  for (const [x, z, ry] of [[-26, -26, 0.6], [26, -26, -0.6], [-26, 26, Math.PI - 0.6], [26, 26, Math.PI + 0.6], [-8, -30, 0.1], [10, -30, -0.1]]) { const a = new THREE.Group(); a.position.set(x, 0, z); a.rotation.y = ry; g.add(a); const mt = M(0x9aa2ac, 0.35, { metalness: 0.9, surface: 'metal' }); a.add(mesh(rbox(3.6, 1.6, 3.6, 0.2), stone, 0, 0.8, 0)); a.add(mesh(rbox(2.2, 3.6, 1.4, 0.3), mt, 0, 4.2, 0)); a.add(mesh(new THREE.SphereGeometry(0.95, 14, 10), mt, 0, 6.6, 0)); a.add(mesh(rbox(1.3, 0.25, 0.3, 0.05), M(0x101010, 0.5), 0, 6.7, 0.9)); for (const s of [-1, 1]) { a.add(mesh(rbox(0.7, 3.2, 0.7, 0.15), mt, s * 1.6, 4.2, 0)); a.add(mesh(rbox(0.8, 2.6, 0.8, 0.15), mt, s * 0.6, 2.2, 0)); } a.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 8, 6), wood, 2.3, 4.4, 0.4)); a.add(mesh(new THREE.ConeGeometry(0.32, 1.2, 6), mt, 2.3, 8.8, 0.4)); }
  // chandeliers: iron rings with candles, on chains
  const chand = []; for (const y of [48, 92, 126]) { const c = new THREE.Group(); c.position.set(0, y, 0); g.add(c); const ringM = mesh(new THREE.TorusGeometry(7, 0.35, 8, 36), M(0x1d1d22, 0.4, { metalness: 0.8, surface: 'metal' })); ringM.rotation.x = Math.PI / 2; c.add(ringM); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; c.add(mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.4, 8), M(0xf4ecd2, 0.7, { surface: 'none' }), Math.cos(a) * 7, 0.9, Math.sin(a) * 7)); const f = flame(3.2); f.position.set(Math.cos(a) * 7, 2.1, Math.sin(a) * 7); c.add(f); } for (let k = 0; k < 4; k++) c.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 18, 6), M(0x1d1d22, 0.5), Math.cos(k * 1.57) * 5, 9, Math.sin(k * 1.57) * 5)); chand.push(c); }
  // the flights: heavy stone with stringers, carved balusters and a wooden handrail; each swings about its landing
  const flights = [], landings = [];
  const flight = (x, y, z, ry, steps, phase, swing, period) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, z); g.add(pivot); const body = new THREE.Group(); body.rotation.y = ry; pivot.add(body);
    const rise = 0.95, run = 1.5, len = steps * run, hgt = steps * rise;
    for (let i = 0; i < steps; i++) { body.add(mesh(rbox(9, 0.7, run * 1.02, 0.1), stone, 0, 0.35 + i * rise, run / 2 + i * run)); body.add(mesh(rbox(9, i * rise + 0.4, run * 1.0, 0.05), dark, 0, (i * rise + 0.4) / 2 - 0.1, run / 2 + i * run)); }
    const ang = Math.atan2(rise, run);
    for (const sx of [-1, 1]) { const rail = mesh(rbox(0.5, 0.5, Math.hypot(len, hgt) + 1, 0.12), wood, sx * 4.6, hgt / 2 + 4.0, len / 2); rail.rotation.x = -ang; body.add(rail); for (let i = 0; i <= steps; i += 2) { body.add(mesh(new THREE.CylinderGeometry(0.16, 0.24, 3.4, 8), stone, sx * 4.6, 1.9 + i * rise, i * run)); } const stringer = mesh(rbox(0.9, 1.6, Math.hypot(len, hgt) + 0.6, 0.15), stone, sx * 4.8, hgt / 2 + 0.6, len / 2); stringer.rotation.x = -ang; body.add(stringer); }
    flights.push({ pivot, phase, swing, period }); return pivot;
  };
  for (let k = 0; k < 6; k++) { const y = 4 + k * 22, side = k % 2 ? 1 : -1; const lx = side * 24, lz = -22 + (k % 3) * 8; const land = new THREE.Group(); land.position.set(lx, y - 1, lz); g.add(land); land.add(mesh(rbox(24, 2.2, 22, 0.3), stone, 0, 0, 0)); land.add(mesh(rbox(26, 1.0, 24, 0.2), dark, 0, 1.4, 0)); for (const sx of [-1, 1]) land.add(mesh(rbox(0.8, 3, 22, 0.1), stone, sx * 11.5, 2.4, 0)); for (const [px, pz] of [[-11.5, -10.5], [11.5, -10.5], [11.5, 10.5], [-11.5, 10.5]]) land.add(mesh(new THREE.CylinderGeometry(0.9, 1.1, 22, 12), stone, px, -11.5, pz)); landings.push(land); flight(lx - side * 9, y, lz + 11 + 0, k % 2 ? Math.PI : 0, 22, k * 1.1, 1.0 + (k % 2) * 0.35, 9 + k); }
  // the floor-level flight, always there (a grand double staircase), with an arch behind it
  flight(-14, 0, 28, Math.PI, 20, 0, 0.0, 10);
  g.add(mesh(new THREE.TorusGeometry(10, 1.4, 8, 24, Math.PI), dark, 0, 18, -33));
  const lights = []; [[0, 24, 0], [0, 66, 0], [0, 108, 0], [-22, 44, 16], [22, 88, -16]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffc890, 420, 160, 1.5); l.position.set(x, y, z); g.add(l); lights.push(l); });
  const cand = floatingCandles({ count: 110, area: [-27, 6, -27, 27, 130, 27], seed: seed + 5 }); g.add(cand);
  g.userData.tick = (t) => { cand.userData.tick(t); g.traverse((o) => { if (o !== g && o.userData.tick && o !== cand && o.userData.isPortrait !== false && o.userData.tick !== g.userData.tick) o.userData.tick(t); }); flights.forEach(({ pivot, phase, swing, period }) => { const c = Math.sin((t / period) * 6.283 + phase); pivot.rotation.y = smooth(clamp01(c * 1.8 * 0.5 + 0.5)) * Math.PI * swing - Math.PI * swing * 0.5; }); chand.forEach((c, i) => { c.rotation.y = Math.sin(t * 0.3 + i) * 0.1; c.position.y += 0; }); lights.forEach((l, i) => { l.intensity = 420 * (1 + Math.sin(t * 6 + i) * 0.05); }); };
  g.userData.tick(0);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
