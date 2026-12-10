/**
 * FIELD CITY – a metropolis made ONLY of football fields.
 * ---------------------------------------------------------------------------
 * Every block of the city is a stadium podium (facade with windows, tunnel mouth) whose roof is a full pitch: two-tone
 * turf stripes (#2e8b57 / #3cb371), white lines, goals with nets that ripple, corner flags, benches and stands with a
 * crowd that jumps. The podiums stand at different heights (terraces) on avenues of artificial turf and are linked by
 * pedestrian decks with runners, tunnels and ramps. A colossal stadium sits in the middle with blimps (giant screens),
 * floodlight masts with volumetric beams, soft mountains in the haze at the rim.
 *
 *   fieldCity       the whole hook city (island + grid + megastadium + sky life)
 *   fieldBackdrop   the same blocks as the skyline behind a single pitch (country sets)
 *   Life            instanced players (tiny, running), balls passed between them, balls flying between fields
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { applySurface } from './textures.js';
import { towerMat } from './skycity.js';
import { FIELD, fieldCityLayout, COUNTRY_COLORS } from './skyleague_layout.js';
import { TEAMS } from '../library/kits.js';

const [PW, PD] = FIELD.pitch, [WW, WD] = FIELD.pod;
const M = (c, r = 0.75, e) => toonMat(c, r, e);
const TURF = ['#2e8b57', '#3cb371'];
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ─────────────────────────────── shared resources (built once) ───────────────────────────────
/** every white marking of the pitch (touchlines, halfway, circle, boxes, arcs, corner arcs) on a w × h canvas */
function drawMarks(x, w, h) {
    const k = w / PW, m = 1.1 * k; x.strokeStyle = '#fff'; x.lineWidth = 0.28 * k; x.lineJoin = 'miter';
    x.strokeRect(m, m, w - 2 * m, h - 2 * m); x.beginPath(); x.moveTo(w / 2, m); x.lineTo(w / 2, h - m); x.stroke();
    x.beginPath(); x.arc(w / 2, h / 2, 4.2 * k, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h / 2, 0.38 * k, 0, 7); x.fill();
    for (const s of [0, 1]) { const px = s ? w - m : m, d = s ? -1 : 1; x.strokeRect(s ? px - 5.6 * k : px, h / 2 - 7.5 * k, 5.6 * k, 15 * k); x.strokeRect(s ? px - 2 * k : px, h / 2 - 3.6 * k, 2 * k, 7.2 * k); x.beginPath(); x.arc(px + d * 3.8 * k, h / 2, 0.3 * k, 0, 7); x.fill(); x.beginPath(); x.arc(px + d * 5.6 * k, h / 2, 3.2 * k, d > 0 ? -0.95 : Math.PI - 0.95, d > 0 ? 0.95 : Math.PI + 0.95); x.stroke(); }
    for (const [cx, cy, a] of [[m, m, 0], [w - m, m, 1], [w - m, h - m, 2], [m, h - m, 3]]) { x.beginPath(); x.arc(cx, cy, 1.1 * k, a * Math.PI / 2, (a + 1) * Math.PI / 2); x.stroke(); }
}


// ───────────────────────── HQ turf: blade-level grass, six mowing patterns (one per "country style") ─────────────────────────
const TURF_STYLES = ['stripes', 'wide', 'checker', 'diagonal', 'cross', 'rings'];
const TURFHQ = {};
function turfHQ(style = 0) {
  if (TURFHQ[style]) return TURFHQ[style];
  const kind = TURF_STYLES[style % TURF_STYLES.length], W = 1536, H = 1024;
  const DARK = ['#2c8a4a', '#2f8f4e', '#2a8446'], LIGHT = ['#46b565', '#4ab968', '#41ad60'];
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  let s = 17 + style * 101; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const band = (i, j) => { const q = kind === 'checker' ? (i + j) % 2 : kind === 'diagonal' ? (i + j) % 2 : i % 2; return q; };
  const nx = kind === 'wide' ? 8 : kind === 'checker' ? 16 : kind === 'cross' ? 12 : 20, ny = kind === 'checker' ? 10 : kind === 'cross' ? 8 : kind === 'diagonal' ? 14 : 1;
  x.fillStyle = '#2f8f4e'; x.fillRect(0, 0, W, H);
  if (kind === 'rings') { const cx = W / 2, cy = H / 2, n = 16; for (let k = n; k >= 0; k--) { x.fillStyle = k % 2 ? DARK[0] : LIGHT[0]; x.beginPath(); x.ellipse(cx, cy, (k + 1) * W / n * 0.6, (k + 1) * H / n * 0.6 * 1.1, 0, 0, 7); x.fill(); } }
  else if (kind === 'diagonal') { x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); const n = 22, bw = (W + H) / n; for (let k = -n; k < n * 2; k++) { x.fillStyle = k % 2 ? DARK[0] : LIGHT[0]; x.beginPath(); x.moveTo(k * bw, 0); x.lineTo(k * bw + bw, 0); x.lineTo(k * bw + bw - H, H); x.lineTo(k * bw - H, H); x.fill(); } x.restore(); }
  else if (kind === 'cross') { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = (i % 2) ^ (j % 2); x.fillStyle = q ? DARK[0] : LIGHT[0]; x.fillRect(i * W / nx, j * H / ny, W / nx + 1, H / ny + 1); } for (let i = 0; i < nx; i += 2) { x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(i * W / nx, 0, W / nx, H); } }
  else for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = band(i, j); x.fillStyle = q ? DARK[0] : LIGHT[0]; x.fillRect(i * W / nx, j * H / ny, W / nx + 1, H / ny + 1); }
  // soft light variation (cloud shade, wear) so the turf never looks flat
  for (let k = 0; k < 40; k++) { const gx = r() * W, gy = r() * H, gr = x.createRadialGradient(gx, gy, 0, gx, gy, 120 + r() * 220); const light = r() < 0.5; gr.addColorStop(0, light ? 'rgba(255,255,200,0.07)' : 'rgba(0,40,10,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
  // blades: tens of thousands of tiny strokes in lighter / darker greens, leaning along the mowing direction
  x.lineCap = 'round';
  for (let k = 0; k < 120000; k++) { const bx = r() * W, by = r() * H, len = 3 + r() * 6, lean = (r() - 0.5) * 1.6, t = r(); x.strokeStyle = t < 0.4 ? `rgba(120,215,120,${0.12 + r() * 0.2})` : t < 0.75 ? `rgba(18,92,42,${0.12 + r() * 0.2})` : `rgba(200,240,120,${0.06 + r() * 0.1})`; x.lineWidth = 0.8 + r() * 0.9; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + lean * 2, by - len); x.stroke(); }
  // worn patches: goalmouths, centre spot, penalty spots
  for (const [px, py, pr] of [[W / 2, H / 2, 40], [W * 0.1, H / 2, 70], [W * 0.9, H / 2, 70]]) { const gr = x.createRadialGradient(px, py, 0, px, py, pr); gr.addColorStop(0, 'rgba(150,130,70,0.28)'); gr.addColorStop(1, 'rgba(150,130,70,0)'); x.fillStyle = gr; x.fillRect(px - pr, py - pr, pr * 2, pr * 2); }
  drawMarks(x, W, H);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  // fine grass relief (bump): small noisy blobs, repeated
  const b = document.createElement('canvas'); b.width = b.height = 256; const bx = b.getContext('2d'); bx.fillStyle = '#808080'; bx.fillRect(0, 0, 256, 256);
  for (let k2 = 0; k2 < 9000; k2++) { const v = 70 + r() * 150; bx.strokeStyle = `rgb(${v},${v},${v})`; bx.lineWidth = 1 + r(); const px = r() * 256, py = r() * 256; bx.beginPath(); bx.moveTo(px, py); bx.lineTo(px + (r() - 0.5) * 3, py - 3 - r() * 4); bx.stroke(); }
  const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(16, 11); bump.anisotropy = 8;
  // close-up detail: a tiny seamless grass-noise tile multiplied over the albedo (so the turf stays sharp when the camera is a few studs away)
  const dc = document.createElement('canvas'); dc.width = dc.height = 256; const dx = dc.getContext('2d'); dx.fillStyle = '#9a9a9a'; dx.fillRect(0, 0, 256, 256);
  for (let k2 = 0; k2 < 14000; k2++) { const v = 60 + r() * 190, px = r() * 256, py = r() * 256, l = 3 + r() * 8; dx.strokeStyle = `rgba(${v},${v},${v},0.55)`; dx.lineWidth = 0.8 + r() * 1.2; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { dx.beginPath(); dx.moveTo(px + ox, py + oy); dx.lineTo(px + ox + (r() - 0.5) * 4, py + oy - l); dx.stroke(); } }
  const detail = new THREE.CanvasTexture(dc); detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.anisotropy = 16;
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.6, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mat.onBeforeCompile = (sh) => { sh.uniforms.detailMap = { value: detail }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D detailMap;').replace('#include <map_fragment>', '#include <map_fragment>\n  { vec3 d1 = texture2D(detailMap, vMapUv * vec2(46.0, 30.0)).rgb; vec3 d2 = texture2D(detailMap, vMapUv * vec2(11.0, 7.3) + 0.37).rgb; diffuseColor.rgb *= 0.45 + 1.1 * d1 * (0.7 + 0.6 * d2); }'); };
  return TURFHQ[style] = mat;
}

/** generic blade-level grass material for any pitch: mown stripes in `colors`, 100k blades, a fine detail tile for close-ups.
 *  detail = how many times the 256 px detail tile repeats over the plane [x, y] (≈ one tile per 2 studs) */
export function grassMaterial({ colors = [0x2c8a4a, 0x46b565], stripes = 12, detail = [40, 40], seed = 5 } = {}) {
  const W = 1536, H = 768, hx = (n) => '#' + n.toString(16).padStart(6, '0');
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  let sd = seed * 977 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < stripes; i++) { x.fillStyle = hx(colors[i % 2]); x.fillRect(i * W / stripes, 0, W / stripes + 1, H); }
  for (let k = 0; k < 30; k++) { const gx = r() * W, gy = r() * H, gr = x.createRadialGradient(gx, gy, 0, gx, gy, 100 + r() * 200); const light = r() < 0.5; gr.addColorStop(0, light ? 'rgba(255,255,200,0.06)' : 'rgba(0,40,10,0.07)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
  x.lineCap = 'round';
  for (let k = 0; k < 90000; k++) { const bx = r() * W, by = r() * H, len = 3 + r() * 6, lean = (r() - 0.5) * 1.6, t = r(); x.strokeStyle = t < 0.4 ? `rgba(130,220,120,${0.1 + r() * 0.18})` : t < 0.75 ? `rgba(15,85,40,${0.1 + r() * 0.18})` : `rgba(210,240,130,${0.05 + r() * 0.1})`; x.lineWidth = 0.8 + r() * 0.9; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + lean * 2, by - len); x.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const dc = document.createElement('canvas'); dc.width = dc.height = 256; const dx = dc.getContext('2d'); dx.fillStyle = '#9a9a9a'; dx.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 14000; k++) { const v = 60 + r() * 190, px = r() * 256, py = r() * 256, l = 3 + r() * 8; dx.strokeStyle = `rgba(${v},${v},${v},0.55)`; dx.lineWidth = 0.8 + r() * 1.2; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { dx.beginPath(); dx.moveTo(px + ox, py + oy); dx.lineTo(px + ox + (r() - 0.5) * 4, py + oy - l); dx.stroke(); } }
  const dt = new THREE.CanvasTexture(dc); dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.anisotropy = 16;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  mat.onBeforeCompile = (sh) => { sh.uniforms.detailMap = { value: dt }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D detailMap;').replace('#include <map_fragment>', `#include <map_fragment>\n  { vec3 d1 = texture2D(detailMap, vMapUv * vec2(${detail[0].toFixed(1)}, ${detail[1].toFixed(1)})).rgb; vec3 d2 = texture2D(detailMap, vMapUv * vec2(${(detail[0] / 4).toFixed(1)}, ${(detail[1] / 4).toFixed(1)}) + 0.37).rgb; diffuseColor.rgb *= 0.45 + 1.1 * d1 * (0.7 + 0.6 * d2); }`); };
  return mat;
}
export const TURF_STYLE_COUNT = TURF_STYLES.length;
let RES = null;
function res() {
  if (RES) return RES;
  const turf = cv(1024, 683, (x, w, h) => {
    const n = 14; for (let i = 0; i < n; i++) { x.fillStyle = TURF[i % 2]; x.fillRect(i * w / n, 0, w / n + 1, h); }
    drawMarks(x, w, h);
  });
  const avenue = cv(256, 256, (x, w, h) => { x.fillStyle = '#2b7d4c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; x.fillRect(i * 32, 0, 32, h); } x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(0, 0, 5, h); x.fillRect(w - 5, 0, 5, h); });
  avenue.wrapS = avenue.wrapT = THREE.RepeatWrapping;
  const net = cv(64, 64, (x) => { x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(0, 0, 64, 64); }); net.wrapS = net.wrapT = THREE.RepeatWrapping;
  const frame = (() => { const w = 8, h = 2.6, d = 2.2, r = 0.14, a = new THREE.CylinderGeometry(r, r, h, 6).translate(0, h / 2, -w / 2), b = new THREE.CylinderGeometry(r, r, h, 6).translate(0, h / 2, w / 2), c = new THREE.CylinderGeometry(r, r, w, 6).rotateX(Math.PI / 2).translate(0, h, 0), e = new THREE.CylinderGeometry(r * 0.7, r * 0.7, d, 5).rotateZ(Math.PI / 2).translate(-d / 2, 0.05, -w / 2), f = new THREE.CylinderGeometry(r * 0.7, r * 0.7, d, 5).rotateZ(Math.PI / 2).translate(-d / 2, 0.05, w / 2); return mergeGeometries([a, b, c, e, f]); })();
  const netGeo = (() => { const w = 8, h = 2.6, d = 2.2, u = (g, a, b) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); return g; };
    const back = u(new THREE.PlaneGeometry(w, h), w * 1.4, h * 1.4).rotateY(Math.PI / 2).translate(-d, h / 2, 0), top = u(new THREE.PlaneGeometry(d, w), d * 1.4, w * 1.4).rotateX(-Math.PI / 2).translate(-d / 2, h, 0);
    const s1 = u(new THREE.PlaneGeometry(d, h), d * 1.4, h * 1.4).translate(-d / 2, h / 2, -w / 2), s2 = u(new THREE.PlaneGeometry(d, h), d * 1.4, h * 1.4).translate(-d / 2, h / 2, w / 2); return mergeGeometries([back, top, s1, s2]); })();
  // the fans have FACES (three different expressions), tinted per instance by skin colour
  const faceTex = (draw) => cv(64, 64, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); draw(x); });
  const eyes = (x, y = 22) => { x.fillStyle = '#1a1a1a'; x.fillRect(16, y, 8, 11); x.fillRect(40, y, 8, 11); x.fillStyle = '#ffffff'; x.fillRect(19, y + 1, 3, 4); x.fillRect(43, y + 1, 3, 4); };
  const faces = [
    faceTex((x) => { eyes(x); x.fillStyle = '#5a1a1a'; x.beginPath(); x.moveTo(15, 42); x.quadraticCurveTo(32, 62, 49, 42); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(21, 43, 22, 4); }),                                          // grin
    faceTex((x) => { x.strokeStyle = '#1a1a1a'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(20, 30, 6, Math.PI, 0); x.stroke(); x.beginPath(); x.arc(44, 30, 6, Math.PI, 0); x.stroke(); x.fillStyle = '#4a1010'; x.beginPath(); x.ellipse(32, 47, 9, 11, 0, 0, 7); x.fill(); x.fillStyle = '#e0605a'; x.beginPath(); x.ellipse(32, 53, 6, 4, 0, 0, 7); x.fill(); }),    // cheering: happy eyes, open mouth
    faceTex((x) => { eyes(x, 24); x.fillStyle = '#1a1a1a'; x.fillRect(12, 16, 14, 3); x.fillRect(38, 16, 14, 3); x.strokeStyle = '#5a1a1a'; x.lineWidth = 3; x.beginPath(); x.moveTo(22, 46); x.quadraticCurveTo(32, 52, 42, 46); x.stroke(); }),                                                                                   // calm, brows
  ];
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), faceMats = faces.map((t) => { const fm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }); return [skinMat, skinMat, skinMat, skinMat, fm, skinMat]; });
  RES = {
    faceMats, plain: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
    turf, avenue, frame, netGeo,
    turfMat: new THREE.MeshStandardMaterial({ map: turf, roughness: 0.92 }),
    frameMat: M(0xffffff, 0.35, { surface: 'metal' }),
    netMat: new THREE.MeshStandardMaterial({ map: net, alphaMap: net, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9, color: 0xf4f4f4 }),
    step: M(0xcfd3dc, 0.85, { surface: 'concrete', repeat: 2 }),
    rim: M(0xf1ece0, 0.8, { surface: 'concrete', repeat: 2 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.9 }),
    flagPole: M(0xffffff, 0.5), flagCloth: new THREE.MeshStandardMaterial({ color: 0xffd51a, side: THREE.DoubleSide, roughness: 0.8 }),
    bench: M(0x2d63c8, 0.6, { surface: 'plastic' }), benchRoof: new THREE.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55, roughness: 0.15 }),
    body: toonMat(0xffffff, 0.7, { surface: 'fabric' }), head: toonMat(0xf2c59b, 0.6),
    bodyGeo: new THREE.BoxGeometry(1, 1.3, 0.7), headGeo: new THREE.BoxGeometry(0.75, 0.7, 0.7),
    facade: [towerMat(['#efe4cc', '#5f86a8', '#ffd88a']), towerMat(['#e6dcc6', '#6a8fb0', '#ffe9b0']), towerMat(['#f3ead8', '#7c9ab4', '#ffd070'])],
    cone: new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
  };
  return RES;
}
const palettes = (c) => { if (!TEAMS[c] && COUNTRY_COLORS[c]) { const [a, b] = COUNTRY_COLORS[c]; return [a, b, 0xffffff, b, 0xffd51a]; } const T = TEAMS[c] || TEAMS.brazil; return [T.shirt, T.sleeve === T.shirt ? T.trim : T.sleeve, 0xffffff, T.shorts, 0xffd51a]; };

// ─────────────────────────────── crowd (instanced, jumps) ───────────────────────────────
/** rows of people on stepped tiers; `ring` (a, b semi-axes) puts them round an oval instead of a straight stand */
export function crowdMesh(spots, colors, seed, tick) {
  const { body, bodyGeo, headGeo, faceMats, plain } = res(), R = rng(seed), n = spots.length, o = new THREE.Object3D(), col = new THREE.Color();
  const SKIN = [0xf6d3b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c, 0x8a5a36, 0x5e3b26], HAIR = [0x16110d, 0x2b1b10, 0x4a2f1a, 0x7a5230, 0xc9a24a, 0xa23c1e, 0x8f8f8f, 0xe8d9a0];
  const F = Array.from({ length: n }, () => ({ s: 0.84 + R() * 0.3, face: Math.floor(R() * 3), hair: R() < 0.2 ? 0 : R() < 0.55 ? 1 : 2, cap: R() < 0.15, arms: R() < 0.55, aph: R() * 6.28, ph: R() * 6.28, sp: 3 + R() * 3, hop: R() < 0.6 ? 0.5 + R() * 0.8 : 0.12, lean: (R() - 0.5) * 0.18 }));
  const byFace = [[], [], []]; F.forEach((f, i) => byFace[f.face].push(i));
  const bm = new THREE.InstancedMesh(bodyGeo, body, n), hairTop = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.26, 0.76), plain, n), hairBack = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.62, 0.2), plain, n), arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 1.0, 0.3), body, n * 2);
  const heads = byFace.map((idx, k) => new THREE.InstancedMesh(headGeo, faceMats[k], Math.max(1, idx.length)));
  const slot = new Array(n); byFace.forEach((idx) => idx.forEach((i, k) => { slot[i] = k; }));
  spots.forEach((s, i) => {
    const f = F[i], shirt = colors[Math.floor(R() * colors.length)];
    bm.setColorAt(i, col.setHex(shirt)); arms.setColorAt(i * 2, col.setHex(shirt)); arms.setColorAt(i * 2 + 1, col);
    hairTop.setColorAt(i, col.setHex(f.cap ? colors[Math.floor(R() * colors.length)] : HAIR[Math.floor(R() * HAIR.length)])); hairBack.setColorAt(i, col.setHex(HAIR[Math.floor(R() * HAIR.length)]));
    f.skin = SKIN[Math.floor(R() * SKIN.length)]; heads[f.face].setColorAt(slot[i], col.setHex(f.skin));
  });
  const upd = (t) => {
    for (let i = 0; i < n; i++) {
      const s = spots[i], f = F[i], j = Math.max(0, Math.sin(t * f.sp + f.ph)) * f.hop, y0 = s[1] + j, c = Math.cos(s[3]), sn = Math.sin(s[3]);
      o.rotation.set(f.lean * 0.5, s[3], 0); o.scale.set(f.s, f.s, f.s);
      o.position.set(s[0], y0 + 0.65 * f.s, s[2]); o.updateMatrix(); bm.setMatrixAt(i, o.matrix);
      o.position.y = y0 + 1.65 * f.s; o.updateMatrix(); heads[f.face].setMatrixAt(slot[i], o.matrix);
      if (f.hair || f.cap) { o.position.y = y0 + (1.65 + 0.4) * f.s; o.updateMatrix(); hairTop.setMatrixAt(i, o.matrix); } else { o.position.y = -500; o.updateMatrix(); hairTop.setMatrixAt(i, o.matrix); }
      if (f.hair === 2 && !f.cap) { o.position.set(s[0] + sn * -0.3 * f.s, y0 + 1.4 * f.s, s[2] + c * -0.3 * f.s); o.updateMatrix(); hairBack.setMatrixAt(i, o.matrix); } else { o.position.y = -500; o.updateMatrix(); hairBack.setMatrixAt(i, o.matrix); }
      for (const side of [-1, 1]) {                                                         // arms: down, or waving up
        const up = f.arms ? 2.5 + Math.sin(t * 7 + f.aph + side) * 0.35 : 0.08;
        o.rotation.set(0, s[3], -side * up); o.position.set(s[0] + c * side * 0.78 * f.s, y0 + (f.arms ? 1.35 : 0.75) * f.s, s[2] - sn * side * 0.78 * f.s); o.updateMatrix(); arms.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), o.matrix);
      }
    }
    for (const m of [bm, hairTop, hairBack, arms, ...heads]) m.instanceMatrix.needsUpdate = true;
  };
  upd(0); for (const m of [bm, hairTop, hairBack, arms, ...heads]) m.frustumCulled = false; tick.push({ userData: { tick: upd } });
  const g = new THREE.Group(); g.add(bm, hairTop, hairBack, arms, ...heads); return g;
}

// ─────────────────────────────── one pitch on a roof ───────────────────────────────
/** pitch + goals + flags + benches + stands, origin at the pitch centre on the roof (y = 0). */
export function fieldTop({ seed = 1, country = 'brazil', tick = [], crowd = 1, goals = true, hq = false, style = 0 } = {}) {
  const Rs = res(), R = rng(seed), g = new THREE.Group(), pal = palettes(country);
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), hq ? turfHQ(style) : Rs.turfMat); turf.rotation.x = -Math.PI / 2; turf.position.y = 0.02; turf.receiveShadow = true; g.add(turf);
  if (hq) {   // the country's colours on the pitch: painted end zones behind the goals + advertising boards along both touchlines
    const c1 = new THREE.Color(pal[0]), c2 = new THREE.Color(pal[1] ?? pal[0]);
    for (const sg of [-1, 1]) { const z = new THREE.Mesh(new THREE.PlaneGeometry(4.2, PD - 2.4), new THREE.MeshStandardMaterial({ color: c1, transparent: true, opacity: 0.5, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); z.rotation.x = -Math.PI / 2; z.position.set(sg * (PW / 2 - 3.3), 0.035, 0); g.add(z); const z2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, PD - 2.4), new THREE.MeshStandardMaterial({ color: c2, transparent: true, opacity: 0.55, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); z2.rotation.x = -Math.PI / 2; z2.position.set(sg * (PW / 2 - 6.1), 0.04, 0); g.add(z2); }
    for (const sg of [-1, 1]) for (let q = 0; q < 6; q++) { const bd = new THREE.Mesh(new THREE.BoxGeometry(PW / 6 - 0.2, 0.7, 0.18), new THREE.MeshStandardMaterial({ color: q % 2 ? c1 : c2, roughness: 0.5 })); bd.position.set(-PW / 2 + PW / 12 + q * PW / 6, 0.4, sg * (PD / 2 + 0.9)); bd.castShadow = true; g.add(bd); }
  }
  if (goals) for (const s of [-1, 1]) {
    const goal = new THREE.Group(), fr = new THREE.Mesh(Rs.frame, Rs.frameMat), net = new THREE.Mesh(Rs.netGeo, Rs.netMat); fr.castShadow = true; goal.add(fr, net);
    goal.position.set(s * (PW / 2 - 1.1), 0.02, 0); goal.rotation.y = s > 0 ? Math.PI : 0; g.add(goal);
    const T0 = R() * 9; net.userData.tick = (t) => { const e = ((t + T0) % 9); const k = e < 1.6 ? Math.exp(-3.2 * e) * Math.sin(20 * e) : 0; net.scale.set(1 + 0.22 * k, 1 + 0.05 * k, 1 + 0.08 * k); }; tick.push(net);
  }
  for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 5), Rs.flagPole), cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), Rs.flagCloth); pole.position.set(cx * (PW / 2 - 1.1), 0.77, cz * (PD / 2 - 1.1)); cloth.position.set(cx * (PW / 2 - 1.1) + 0.36, 1.25, cz * (PD / 2 - 1.1)); g.add(pole, cloth); }
  const bench = new THREE.Group(); bench.add(new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 1), Rs.bench)); bench.children[0].position.y = 0.5; const roof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 1.8), Rs.benchRoof); roof.position.set(0, 2.1, 0); bench.add(roof); bench.position.set(-4, 0, PD / 2 + 1.6); g.add(bench);
  // stands along both long sides
  const spots = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(PW + 6, 1.6 * (i + 1), 2.2), Rs.step); b.position.set(0, 0.8 * (i + 1), s * (PD / 2 + 3 + i * 2.2)); b.castShadow = b.receiveShadow = true; g.add(b); }
    if (crowd > 0) for (let i = 0; i < 3; i++) for (let x = -PW / 2 - 1.5; x < PW / 2 + 2; x += 1.9 / crowd) if (R() < 0.9) spots.push([x + (R() - 0.5) * 0.4, 1.6 * (i + 1), s * (PD / 2 + 3 + i * 2.2), s > 0 ? Math.PI : 0]);
  }
  if (spots.length) g.add(crowdMesh(spots, pal, seed * 7 + 1, tick));
  return g;
}

/** a podium: facade with windows, roof rim, tunnel mouth at street level; roof = fieldTop */
export function fieldBlock({ h = 12, seed = 1, country = 'brazil', tick = [], crowd = 1 } = {}) {
  const Rs = res(), g = new THREE.Group(), mat = Rs.facade[seed % 3];
  const geo = new THREE.BoxGeometry(WW, h, WD), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(2, Math.round(WW / 6)), uv.getY(i) * Math.max(1, Math.round(h / 5)));
  const body = new THREE.Mesh(geo, mat); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(WW + 1.2, 0.9, WD + 1.2), Rs.rim); rim.position.y = h + 0.45; rim.castShadow = rim.receiveShadow = true; g.add(rim);
  // tunnel mouth + door frame on the street side (the players' tunnel)
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(7, Math.min(5.2, h * 0.8), 0.5), Rs.dark); mouth.position.set(0, Math.min(5.2, h * 0.8) / 2, WD / 2 + 0.1); g.add(mouth);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.3, 6, 16, Math.PI), Rs.rim); arch.position.set(0, Math.min(5.2, h * 0.8), WD / 2 + 0.2); g.add(arch);
  const top = fieldTop({ seed, country, tick, crowd }); top.position.y = h + 0.9; g.add(top);
  g.userData.roof = h + 0.9; return g;
}

// ─────────────────────────────── floodlight masts with volumetric beams, blimps, decks ───────────────────────────────
export function mast({ h = 64, aim = [0, -1, 0.4], beam = true } = {}) {
  const g = new THREE.Group(), metal = M(0xaab3c2, 0.4, { surface: 'metal' });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, h, 8), metal); pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
  const head = new THREE.Group(); head.position.y = h + 1; g.add(head);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(13, 8, 1), metal); frame.castShadow = true; head.add(frame);
  const lamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2c0, emissiveIntensity: 2.4 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), lamp); l.position.set(-5 + i * 2.5, -2.6 + j * 2.6, 0.55); head.add(l); }
  if (beam) { const len = 70, c = new THREE.Mesh(new THREE.ConeGeometry(11, len, 20, 1, true), res().cone); c.geometry.translate(0, -len / 2, 0); c.geometry.rotateX(Math.PI / 2); head.add(c); c.position.z = 0.6; head.lookAt(head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...aim))); head.rotateY(Math.PI); }
  return g;
}
const screenTex = (top, mid) => cv(512, 160, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b1a44'); gr.addColorStop(1, '#14307a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd51a'; x.font = '900 54px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(top, w / 2, h * 0.34); x.fillStyle = '#fff'; x.font = '900 46px "Arial Black", Impact, sans-serif'; x.fillText(mid, w / 2, h * 0.74); });
export function blimp({ len = 46, seed = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed), hull = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), M([0xf3f5fa, 0xffe08a, 0xcfe8ff][seed % 3], 0.5, { surface: 'plastic' })); hull.scale.set(len / 2, len / 5.2, len / 5.2); hull.castShadow = true; g.add(hull);
  const band = new THREE.Mesh(new THREE.TorusGeometry(len / 5.3, 0.5, 6, 24), M(0xe94b3c, 0.5)); band.rotation.y = Math.PI / 2; band.position.x = len * 0.1; band.scale.set(1, 1, 1); g.add(band);
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(len * 0.16, len * 0.012, len * 0.2), M(0xe94b3c, 0.6)); f.position.set(-len * 0.42, Math.sin(a) * len * 0.1, Math.cos(a) * len * 0.1); f.rotation.x = a; g.add(f); }
  const gondola = new THREE.Mesh(new THREE.BoxGeometry(len * 0.18, len * 0.05, len * 0.07), M(0x3a4258, 0.6)); gondola.position.y = -len / 5.2 - 0.4; g.add(gondola);
  const lines = [['SKY LEAGUE', 'LIVE · 90\''], ['BRAZIL 0 – 0 JAPAN', 'THE FINAL'], ['NEVER KICK IT OUT', 'SKY LEAGUE']][seed % 3];
  const scr = new THREE.MeshStandardMaterial({ map: screenTex(lines[0], lines[1]), emissive: 0xffffff, emissiveMap: screenTex(lines[0], lines[1]), emissiveIntensity: 0.9, roughness: 0.4, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.62, len * 0.19), scr); p.position.set(0, 0, s * (len / 5.2 + 0.45)); p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p); }
  return g;
}
/** pedestrian deck of artificial turf between two roofs; runners jog along it */
export function walkway(a, b, { seed = 1, tick = [] } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B), g = new THREE.Group(), w = 5;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, len), new THREE.MeshStandardMaterial({ map: res().avenue, roughness: 0.9 })); deck.receiveShadow = true; g.add(deck);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, len), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fe6ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 })); r.position.set(s * (w / 2 - 0.1), 0.8, 0); g.add(r); }
  const runners = []; const cols = [0xff7a2f, 0x2fb8ff, 0xffd51a, 0xff4f7a];
  for (let i = 0; i < 3; i++) { const r = new THREE.Group(), bd = new THREE.Mesh(res().bodyGeo, M(cols[(seed + i) % 4], 0.7)), hd = new THREE.Mesh(res().headGeo, res().head); bd.position.y = 1.3; hd.position.y = 2.3; bd.scale.set(0.9, 1.1, 0.9); r.add(bd, hd); r.position.x = (i - 1) * 1.1; g.add(r); runners.push(r); }
  g.position.copy(A).lerp(B, 0.5); g.lookAt(B);
  g.userData.tick = (t) => runners.forEach((r, i) => { const u = ((t * (0.05 + i * 0.01) + i * 0.33 + seed * 0.17) % 1); r.position.z = (i % 2 ? 1 - u : u - 0.5 + 0.0) * (len - 3) - (i % 2 ? (len - 3) / 2 : 0); r.rotation.y = i % 2 ? Math.PI : 0; r.position.y = 0.3 + Math.abs(Math.sin(t * 9 + i)) * 0.3; });
  tick.push(g); return g;
}

// ─────────────────────────────── life: tiny players, passes, balls flying between fields ───────────────────────────────
class Life {
  constructor() { this.fields = []; this.balls = []; }
  add(x, y, z, country, seed) { this.fields.push({ x, y, z, seed, a: palettes(country)[0], b: palettes(['egypt', 'japan', 'italy', 'england', 'argentina', 'netherlands'][seed % 6])[0] }); }
  build(tick, rngSeed = 5) {
    const N = this.fields.length * 10, R = rng(rngSeed), g = new THREE.Group(), geoB = new THREE.BoxGeometry(1.1, 1.7, 0.8), geoH = new THREE.BoxGeometry(0.85, 0.85, 0.85);
    const bm = new THREE.InstancedMesh(geoB, M(0xffffff, 0.7), N), hm = new THREE.InstancedMesh(geoH, M(0xf2c59b, 0.6), N), ballM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), M(0xffffff, 0.45), this.fields.length), col = new THREE.Color();
    const pl = []; this.fields.forEach((f, fi) => { for (let k = 0; k < 10; k++) { pl.push({ f, bx: (R() - 0.5) * (PW - 10), bz: (R() - 0.5) * (PD - 8), ax: 3 + R() * 5, az: 2 + R() * 3, sp: 0.5 + R() * 0.7, ph: R() * 6.28 }); bm.setColorAt(fi * 10 + k, col.setHex(k < 5 ? f.a : f.b)); hm.setColorAt(fi * 10 + k, col.setHex([0xf2c59b, 0xb07a4a, 0x8a5a36][k % 3])); } });
    const o = new THREE.Object3D(), pos = (p, t, out) => { out.x = p.f.x + p.bx + Math.sin(t * p.sp + p.ph) * p.ax; out.z = p.f.z + p.bz + Math.cos(t * p.sp * 1.3 + p.ph) * p.az; out.vx = Math.cos(t * p.sp + p.ph) * p.ax * p.sp; out.vz = -Math.sin(t * p.sp * 1.3 + p.ph) * p.az * p.sp * 1.3; return out; };
    const A = { }, B2 = { }, hash = (a, b) => { let h = (a * 374761393 + b * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
    const upd = (t) => {
      pl.forEach((p, i) => { pos(p, t, A); const bob = Math.abs(Math.sin(t * p.sp * 7 + p.ph)) * 0.35; o.position.set(A.x, p.f.y + 0.85 + bob, A.z); o.rotation.set(0, Math.atan2(A.vx, A.vz), Math.sin(t * p.sp * 7 + p.ph) * 0.08); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); o.position.y = p.f.y + 2.15 + bob; o.updateMatrix(); hm.setMatrixAt(i, o.matrix); });
      this.fields.forEach((f, fi) => { const seg = t / 2.4 + fi * 0.37, i = Math.floor(seg), fr = seg - i, a = pl[fi * 10 + Math.floor(hash(fi, i) * 10)], b = pl[fi * 10 + Math.floor(hash(fi, i + 1) * 10)]; pos(a, t, A); pos(b, t, B2); const e = fr * fr * (3 - 2 * fr); o.position.set(A.x + (B2.x - A.x) * e, f.y + 0.5 + Math.sin(Math.PI * e) * 2.2, A.z + (B2.z - A.z) * e); o.rotation.set(t * 6, 0, 0); o.updateMatrix(); ballM.setMatrixAt(fi, o.matrix); });
      bm.instanceMatrix.needsUpdate = hm.instanceMatrix.needsUpdate = ballM.instanceMatrix.needsUpdate = true;
    };
    upd(0); bm.frustumCulled = hm.frustumCulled = ballM.frustumCulled = false; g.add(bm, hm, ballM); tick.push({ userData: { tick: upd } });
    // big balls flying in soft parabolas from one field to another
    const fl = Math.min(18, this.fields.length);
    for (let i = 0; i < fl; i++) {
      const a = this.fields[Math.floor(R() * this.fields.length)], b = this.fields[Math.floor(R() * this.fields.length)], ball = P.soccerBall({ r: 1.5 }), per = 6 + R() * 4, ph = R() * per, hgt = 18 + R() * 20;
      ball.userData.tick = (t) => { const u = ((t + ph) % per) / per, e = u; ball.position.set(a.x + (b.x - a.x) * e, a.y + 2 + (b.y - a.y) * e + Math.sin(Math.PI * e) * hgt, a.z + (b.z - a.z) * e); ball.rotation.set(t * 3, t * 1.7, 0); }; ball.userData.tick(0); g.add(ball); tick.push(ball);
    }
    return g;
  }
}
export { Life };

// ─────────────────────────────── the colossal stadium ───────────────────────────────
export function megaStadium({ seed = 3, tick = [] } = {}) {
  const Rs = res(), g = new THREE.Group(), a = FIELD.megaR, b = a * 0.74, H = 60;
  const ell = (r, h, open = true) => { const geo = new THREE.CylinderGeometry(r, r, h, 72, 1, open); geo.scale(1, 1, b / a); return geo; };
  const wall = ell(a, H); const uv = wall.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 36, uv.getY(i) * 12);
  const outer = new THREE.Mesh(wall, Rs.facade[0]); outer.position.y = H / 2; outer.castShadow = outer.receiveShadow = true; outer.material = Rs.facade[0].clone(); outer.material.side = THREE.DoubleSide; g.add(outer);
  { const N = 64, rib = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, H + 6, 3), Rs.rim, N), o = new THREE.Object3D(); for (let i = 0; i < N; i++) { const ang = (i / N) * Math.PI * 2; o.position.set(Math.cos(ang) * (a + 1.2), (H + 6) / 2, Math.sin(ang) * (b + 1.2)); o.rotation.y = -Math.atan2(Math.sin(ang) * (b / a) * 0 + Math.sin(ang) * a, Math.cos(ang) * b); o.updateMatrix(); rib.setMatrixAt(i, o.matrix); } rib.castShadow = true; g.add(rib);
    const band = new THREE.Mesh(ell(a + 1.6, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd88a, emissiveIntensity: 1.3 })); band.position.y = H * 0.55; g.add(band); }
  // bowl: concentric terraces climbing to the rim
  const tiers = 7, r0 = a * 0.5, spots = [], R = rng(seed), pal = [0xffd51a, 0x1d4fd8, 0xffffff, 0xe94b3c, 0x2fae5a, 0x1a6ae0];
  for (let i = 0; i < tiers; i++) {
    const r = r0 + (a - 2 - r0) * (i / tiers), y = 6 + i * 7.2;
    const wl = new THREE.Mesh(ell(r + (a - r0) / tiers, 7.2), Rs.step); wl.position.y = y - 0.5; wl.material = Rs.step.clone(); wl.material.side = THREE.DoubleSide; wl.receiveShadow = true; g.add(wl);
    const tread = new THREE.Mesh(new THREE.RingGeometry(r, r + (a - r0) / tiers, 72, 1), Rs.step); tread.geometry.scale(1, b / a, 1); tread.rotation.x = -Math.PI / 2; tread.position.y = y + 3.15; tread.receiveShadow = true; g.add(tread);
    const m = Math.floor(r * 0.9); for (let k = 0; k < m; k++) { const ang = (k / m) * Math.PI * 2, rr = r + 2.4 + R() * 2; if (R() < 0.06) continue; spots.push([Math.cos(ang) * rr, y + 3.15, Math.sin(ang) * rr * (b / a), Math.atan2(-Math.cos(ang), -Math.sin(ang) * (a / b)) + Math.PI]); }
  }
  g.add(crowdMesh(spots, pal, seed, tick));
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(a * 1.02, b * 0.9), Rs.turfMat); turf.rotation.x = -Math.PI / 2; turf.position.y = 0.3; turf.receiveShadow = true; g.add(turf);
  for (const s of [-1, 1]) { const gl = new THREE.Group(), fr = new THREE.Mesh(Rs.frame, Rs.frameMat), net = new THREE.Mesh(Rs.netGeo, Rs.netMat); gl.add(fr, net); gl.scale.setScalar(1.9); gl.position.set(s * a * 0.5, 0.3, 0); gl.rotation.y = s > 0 ? Math.PI : 0; g.add(gl); net.userData.tick = (t) => { const e = (t + (s > 0 ? 4 : 0)) % 9, k = e < 1.6 ? Math.exp(-3.2 * e) * Math.sin(20 * e) : 0; net.scale.set(1 + 0.22 * k, 1, 1); }; tick.push(net); }
  const roof = new THREE.Mesh(new THREE.TorusGeometry(a, 1.3, 8, 80), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 1.1 })); roof.rotation.x = Math.PI / 2; roof.scale.y = b / a; roof.position.y = H + 0.5; g.add(roof);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const m = mast({ h: 86, aim: [-sx * 0.8, -1, -sz * 0.6] }); m.position.set(sx * (a + 30), 0, sz * (b + 22)); m.rotation.y = Math.atan2(-sx, -sz) * 0.2; g.add(m); }
  const trophy = P.trophy({ s: 5 }); trophy.position.y = H + 18; g.add(trophy);
  return g;
}

// ─────────────────────────────── soft mountains in the haze ───────────────────────────────
export function mountains({ seed = 4, ring = [520, 900], count = 26, y = -90 } = {}) {
  const R = rng(seed), g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + R() * 0.2, d = ring[0] + R() * (ring[1] - ring[0]), h = 90 + R() * 150, rad = 170 + R() * 190;
    const geo = new THREE.ConeGeometry(rad, h, 9, 4), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const q = 0.8 + R() * 0.35; p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q); p.setY(k, p.getY(k) + (R() - 0.5) * 14); } geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M([0x6f9a78, 0x7aa5a0, 0x88a8b0][i % 3], 1, { flatShading: true })); m.position.set(Math.cos(a) * d, y + h / 2, Math.sin(a) * d); g.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.3, h * 0.22, 9), M(0xf4f8ff, 0.9, { flatShading: true })); cap.position.set(m.position.x, y + h * 0.9, m.position.z); g.add(cap);
  }
  return g;
}

// ─────────────────────────────── the hook city ───────────────────────────────
export function fieldCity({ seed = 12, tick = [], centre = [0, 0, -150] } = {}) {
  const L = fieldCityLayout(), g = new THREE.Group(), life = new Life(), R = rng(seed), [cx, , cz] = centre;
  // plateau: rock underside + a ground of artificial-turf avenues
  const Rr = FIELD.R + 40, under = new THREE.Mesh(new THREE.ConeGeometry(Rr * 0.99, 230, 44, 9, true), M(0x9a8a78, 1, { flatShading: true, surface: 'stone', repeat: 5 })); under.material.side = THREE.DoubleSide;
  { const p = under.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), t = 1 - (y + 115) / 230, k = 0.86 + 0.14 * Math.sin(a * 7 + y * 0.05) + 0.07 * Math.sin(a * 17 - y * 0.11) + (R() - 0.5) * 0.06 * (0.3 + t); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y + (R() - 0.5) * 2.2); } under.geometry.computeVertexNormals(); }
  under.rotation.x = Math.PI; under.position.set(cx, -115, cz); g.add(under);
  const crys = new THREE.MeshStandardMaterial({ color: 0x6fe3ff, emissive: 0x2fb8e8, emissiveIntensity: 1.2, roughness: 0.2, flatShading: true });
  for (let i = 0; i < 24; i++) { const a = R() * 6.28, rr = 0.35 + R() * 0.55, c = new THREE.Mesh(new THREE.OctahedronGeometry(2 + R() * 2.6), crys); c.scale.y = 2.6; c.position.set(cx + Math.cos(a) * Rr * rr * (1 - rr * 0.35), -14 - rr * 140 - R() * 30, cz + Math.sin(a) * Rr * rr * (1 - rr * 0.35)); c.rotation.set(R(), R(), R()); g.add(c); }
  const av = res().avenue.clone(); av.needsUpdate = true; av.repeat.set(Rr / 8, Rr / 8);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(Rr, 80), new THREE.MeshStandardMaterial({ map: av, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.position.set(cx, 0, cz); ground.receiveShadow = true; g.add(ground);
  const rim = new THREE.Mesh(new THREE.RingGeometry(Rr - 8, Rr + 1.5, 80), M(0xf1ece0, 0.9, { surface: 'concrete', repeat: 20 })); rim.rotation.x = -Math.PI / 2; rim.position.set(cx, 0.1, cz); g.add(rim);
  const wf = new THREE.MeshStandardMaterial({ color: 0xcdeeff, emissive: 0x9fd8ff, emissiveIntensity: 0.55, transparent: true, opacity: 0.7, roughness: 0.3 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28 + 0.3, len = 90 + R() * 80; const f = new THREE.Mesh(new THREE.CylinderGeometry(2 + R() * 2, 1.2, len, 10, 1, true), wf); f.position.set(cx + Math.cos(a) * (Rr - 6), -len / 2, cz + Math.sin(a) * (Rr - 6)); g.add(f); }
  // the blocks
  const tops = new Map();
  for (const c of L.cells) { const b = fieldBlock({ h: c.h, seed: c.i + 1, country: c.country, tick }); b.position.set(c.x, 0, c.z); g.add(b); life.add(c.x, c.h + 0.9, c.z, c.country, c.i); tops.set(c.ix + ',' + c.iz, c); }
  // decks between neighbouring roofs
  let n = 0; for (const c of L.cells) for (const [dx, dz] of [[1, 0], [0, 1]]) { const o = tops.get((c.ix + dx) + ',' + (c.iz + dz)); if (!o || Math.abs(c.h - o.h) > 16) continue; const ax = dx ? WW / 2 + 0.6 : 0, az = dz ? WD / 2 + 0.6 : 0; const w = walkway([c.x + ax, c.h + 1.2, c.z + az], [o.x - ax, o.h + 1.2, o.z - az], { seed: n++, tick }); g.add(w); }
  // the colossal stadium + its life
  const mega = megaStadium({ seed: 3, tick }); mega.position.set(cx, 0, cz); g.add(mega);
  // floodlight masts on the roofs of the outer ring
  L.cells.filter((c) => c.r > FIELD.R * 0.68 && (c.i % 2 === 0)).forEach((c) => { const m = mast({ h: 44, aim: [(cx - c.x) * 0.012, -1, (cz - c.z) * 0.012] }); m.position.set(c.x + WW * 0.46, c.h + 0.9, c.z - WD * 0.46); g.add(m); });
  // blimps with giant screens over the central stadium, drifting
  for (let i = 0; i < 3; i++) { const bl = blimp({ len: 56, seed: i }), rad = 110 + i * 38, y0 = 105 + i * 26, ph = i * 2.1; bl.userData.tick = (t) => { const a = t * 0.045 * (i % 2 ? -1 : 1) + ph; bl.position.set(cx + Math.cos(a) * rad, y0 + Math.sin(t * 0.3 + i) * 2.5, cz + Math.sin(a) * rad * 0.8); bl.rotation.y = -a + (i % 2 ? Math.PI / 2 : -Math.PI / 2) + Math.PI; }; bl.userData.tick(0); g.add(bl); tick.push(bl); }
  g.add(life.build(tick));
  g.add(mountains({}));
  return g;
}

// ─────────────────────────────── skyline behind a single pitch (country sets) ───────────────────────────────
export function fieldBackdrop(g, { seed = 1, country = 'brazil', front = -46, tick = [] } = {}) {
  const R = rng(seed + 400), life = new Life(), depth = 250, cz = front - depth / 2, [sx, sz] = FIELD.step;
  const plate = P.skySlab({ w: 520, d: depth, depth: 70, rock: 0xa0917c, edge: 0x2b7d4c, seed: seed + 5 }); plate.position.set(0, 0, cz); g.add(plate);
  const av = res().avenue.clone(); av.needsUpdate = true; av.repeat.set(60, depth / 8);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(520, depth), new THREE.MeshStandardMaterial({ map: av, roughness: 0.95 })); street.rotation.x = -Math.PI / 2; street.position.set(0, 0.02, cz); street.receiveShadow = true; g.add(street);
  const rows = [], cs = ['brazil', 'japan', 'italy', 'england', 'argentina', 'netherlands', 'egypt', 'spain', 'france', 'portugal'];
  for (let iz = 0, z = front - 40; z > front - depth + 20; z -= sz, iz++) { const row = []; for (let ix = -4, x = -240; x <= 240; x += sx, ix++) { const base = 5 + iz * 6.5 + R() * 6, h = Math.min(54, Math.round(base / 4) * 4), p = { x: x + (iz % 2 ? sx * 0.12 : 0) + (R() - 0.5) * 4, z, h }; row.push(p); } rows.push(row); }
  rows.forEach((row, iz) => row.forEach((p, ix) => { if (iz > 0) { const q = rows[iz - 1][ix]; if (q && p.h - q.h > 14) p.h = q.h + 14; } }));
  const tops = [];
  rows.forEach((row, iz) => row.forEach((p, ix) => { const c = cs[Math.floor(R() * cs.length)], b = fieldBlock({ h: p.h, seed: seed + iz * 17 + ix, country: c, tick, crowd: 0.6 }); b.position.set(p.x, 0, p.z); g.add(b); life.add(p.x, p.h + 0.9, p.z, c, iz * 20 + ix); tops.push({ ...p, ix, iz }); }));
  tops.forEach((c) => { const o = tops.find((t) => t.iz === c.iz && t.ix === c.ix + 1); if (!o || Math.abs(c.h - o.h) > 14 || R() < 0.35) return; g.add(walkway([c.x + WW / 2 + 0.6, c.h + 1.2, c.z], [o.x - WW / 2 - 0.6, o.h + 1.2, o.z], { seed: c.iz + c.ix, tick })); });
  // masts on the back rows, blimps, mountains in the haze
  tops.filter((c) => c.iz >= 2 && (c.ix + c.iz) % 3 === 0).forEach((c) => { const m = mast({ h: 40 + c.iz * 2, aim: [0, -1, 0.5] }); m.position.set(c.x + WW * 0.46, c.h + 0.9, c.z + WD * 0.46); g.add(m); });
  for (let i = 0; i < 2; i++) { const bl = blimp({ len: 50, seed: seed + i }), y0 = 95 + i * 30, x0 = (i ? 1 : -1) * 90; bl.userData.tick = (t) => { bl.position.set(x0 + Math.sin(t * 0.06 + i) * 40, y0 + Math.sin(t * 0.3 + i) * 2, front - 90 - i * 40); bl.rotation.y = Math.PI + Math.sin(t * 0.06 + i) * 0.2; }; bl.userData.tick(0); g.add(bl); tick.push(bl); }
  g.add(life.build(tick, seed));
  const m = mountains({ seed: seed + 3, ring: [380, 640], count: 18, y: -80 }); m.position.set(0, 0, front - 120); g.add(m);
  return tops;
}
