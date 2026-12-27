/**
 * COURT PROPS – the Petryk courtroom. Same rules as props.js (Group out, options in, studs; re-exported from props.js).
 *
 *  judgeBench    long raised bench with gown-black front panel, 5 chairs, gavel, name plates (faces +Z; the judges sit behind it)
 *  dock          the defendant's dock: low platform with a wooden rail (open at the back, +Z)
 *  witnessStand  boxed stand with a rail, faces +Z
 *  lawTable      lawyer's table with papers and a briefcase (faces −Z; the lawyer sits behind it at +Z)
 *  pew           a long wooden pew with a back (people sit on it facing −Z)
 *  juryBox       three tiers of benches along a +X wall, with a rail (seats face −X)
 *  courtSeal     the golden scales-of-justice seal;  flagPole  a flag on a pole;  chandelier  hanging lamp ring
 *  seatedCrowd   REAL characters on given seats: sit, stand up together at `standAt`, shout/cheer at `cheerAt`, look around
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat, Character } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const smooth = (x) => x * x * (3 - 2 * x);
const WOOD = (c = 0x8a5a2e, repeat = 2) => M(c, 0.55, { surface: 'wood', repeat });
const GOLD = () => M(0xd9a93a, 0.3, { metalness: 0.7 });

export const SEAT = 0.55;          // seat height above the floor of a pew/tier (hips sit at SEAT + 0.5)
export const BENCH_TOP = 4.5, BENCH_FLOOR = 3.2;

export function judgeBench({ w = 40, seats = [-12, -6, 0, 6, 12, 18],  } = {}) {
  const g = new THREE.Group(), dark = WOOD(0x5e3a1c, 3), mid = WOOD(0x7a4a26, 3);
  g.add(mesh(rbox(w + 2, BENCH_FLOOR, 12, 0.1), mid, 0, BENCH_FLOOR / 2, -26.5));                 // platform the judges sit on
  g.add(mesh(rbox(w, BENCH_TOP, 1.4, 0.15), dark, 0, BENCH_TOP / 2, -22.9));                     // front panel
  for (let i = -8; i <= 8; i++) g.add(mesh(rbox(1.7, BENCH_TOP - 1.2, 0.2, 0.06), mid, i * (w / 17), BENCH_TOP / 2, -22.1));   // raised panels
  g.add(mesh(rbox(w + 1, 0.45, 3.6, 0.12), mid, 0, BENCH_TOP + 0.02, -24.0));                    // desk top
  for (const x of seats) {   // judge chairs: red leather, high back
    g.add(mesh(rbox(3.6, 0.7, 3.0, 0.2), M(0x7a1f26, 0.6, { surface: 'fabric' }), x, BENCH_FLOOR + 0.2, -27.2));
    g.add(mesh(rbox(3.8, 5.2, 0.7, 0.25), M(0x7a1f26, 0.6, { surface: 'fabric' }), x, BENCH_FLOOR + 2.8, -28.9));
    g.add(mesh(rbox(3.2, 0.35, 0.8, 0.1), GOLD(), x, BENCH_FLOOR + 5.5, -28.9));
    g.add(mesh(rbox(0.5, 1.2, 2.8, 0.1), dark, x - 1.9, BENCH_FLOOR + 1.2, -27.2)); g.add(mesh(rbox(0.5, 1.2, 2.8, 0.1), dark, x + 1.9, BENCH_FLOOR + 1.2, -27.2));
  }
  // name plates + gavel in the middle
  seats.forEach((x, i) => {
    const t = cv(256, 64, (c, W, H) => { c.fillStyle = '#d9a93a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#6a4a10'; c.lineWidth = 6; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = '#2a1a05'; c.font = '900 30px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i === seats.length - 1 ? 'CHIEF PETRYK' : 'JUDGE PETRYK', W / 2, H / 2 + 2, W - 20); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.4 })); p.position.set(x, BENCH_TOP + 0.55, -22.7); p.rotation.x = -0.35; g.add(p);
  });
  const gv = new THREE.Group(); gv.position.set(3.4, BENCH_TOP + 0.5, -23.6);
  gv.add(mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.3, 14), WOOD(0x4a2a12), 0, 0.15, 0));
  const hd = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 12), WOOD(0x6a3a16), 0, 0.55, 0); hd.rotation.z = Math.PI / 2; gv.add(hd);
  gv.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 8), WOOD(0x6a3a16), 0.2, 0.4, 0.4));
  g.add(gv);
  return shadowed(g);
}

export function dock({ w = 9, d = 7, h = 0.9 } = {}) {
  const g = new THREE.Group(), wood = WOOD(0x7a4a26, 2), dark = WOOD(0x5e3a1c, 2);
  g.add(mesh(rbox(w, h, d, 0.12), wood, 0, h / 2, 0));
  const R = 2.4;
  for (const [x, z, ww, dd] of [[0, -d / 2 + 0.2, w, 0.4], [-w / 2 + 0.2, 0, 0.4, d], [w / 2 - 0.2, 0, 0.4, d]]) {
    g.add(mesh(rbox(ww, 0.4, dd, 0.08), dark, x, h + R, z));
    const n = Math.round(Math.max(ww, dd) / 1.3);
    for (let i = 0; i <= n; i++) g.add(mesh(rbox(ww > dd ? 0.38 : 0.34, R, dd > ww ? 0.38 : 0.34, 0.05), wood, ww > dd ? -w / 2 + (i / n) * w : x, h + R / 2, dd > ww ? -d / 2 + (i / n) * d : z));
  }
  g.add(mesh(rbox(0.5, R + 0.4, 0.5, 0.08), dark, -w / 2 + 0.2, h + R / 2, -d / 2 + 0.2)); g.add(mesh(rbox(0.5, R + 0.4, 0.5, 0.08), dark, w / 2 - 0.2, h + R / 2, -d / 2 + 0.2));
  return shadowed(g);
}

export function witnessStand({ w = 6, d = 5, h = 1.6 } = {}) {
  const g = new THREE.Group(), wood = WOOD(0x7a4a26, 2), dark = WOOD(0x5e3a1c, 2);
  g.add(mesh(rbox(w, h, d, 0.12), wood, 0, h / 2, 0));
  g.add(mesh(rbox(w, 2.2, 0.5, 0.1), dark, 0, h + 1.1, d / 2 - 0.25));                       // front panel toward the room (+Z)
  for (const s of [-1, 1]) g.add(mesh(rbox(0.5, 2.2, d, 0.1), dark, s * (w / 2 - 0.25), h + 1.1, 0));
  g.add(mesh(rbox(w + 0.3, 0.3, 0.9, 0.08), WOOD(0x4a2a12, 2), 0, h + 2.3, d / 2 - 0.25));
  const b = mesh(rbox(1.7, 0.18, 1.2, 0.05), M(0x1f3a6a, 0.6), 0.9, h + 2.55, d / 2 - 0.2); b.rotation.y = 0.2; g.add(b);       // a book (the oath)
  return shadowed(g);
}

export function lawTable({ w = 9, d = 3.6, h = 2.1, papers = true } = {}) {
  const g = new THREE.Group(), wood = WOOD(0x8a5a2e, 2);
  g.add(mesh(rbox(w, 0.4, d, 0.1), wood, 0, h, 0));
  g.add(mesh(rbox(w - 0.4, h - 0.4, 0.3, 0.06), WOOD(0x6a4220, 2), 0, h / 2 - 0.1, -d / 2 + 0.4));     // modesty panel toward the judge (−Z)
  for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) for (const z of [-d / 2 + 0.4, d / 2 - 0.4]) g.add(mesh(rbox(0.4, h, 0.4, 0.08), WOOD(0x6a4220, 2), x, h / 2, z));
  if (papers) {
    const R = rng(3);
    for (let i = 0; i < 5; i++) { const p = mesh(rbox(1.6, 0.05, 2.2, 0.01), M(0xfbf8ee, 0.9), -w / 2 + 1.5 + i * 0.7 + (R() - 0.5), h + 0.24 + i * 0.02, -0.2 + (R() - 0.5) * 0.5); p.rotation.y = (R() - 0.5) * 0.5; g.add(p); }
    g.add(mesh(rbox(2.2, 1.4, 0.6, 0.15), M(0x4a2f1a, 0.5), w / 2 - 1.6, h + 0.9, -0.2));                   // briefcase
    g.add(mesh(rbox(0.6, 0.2, 0.1, 0.04), GOLD(), w / 2 - 1.6, h + 1.15, 0.12));
  }
  return shadowed(g);
}

/** pew: seat at SEAT, backrest toward +Z (people sit facing −Z). length along X */
export function pew({ length = 26, back = true, color = 0x8a5a2e } = {}) {
  const g = new THREE.Group(), wood = WOOD(color, 2);
  g.add(mesh(rbox(length, 0.35, 2.6, 0.08), wood, 0, SEAT - 0.18, 0));
  for (const x of [-length / 2 + 0.3, length / 2 - 0.3]) g.add(mesh(rbox(0.5, 1.2, 2.6, 0.08), WOOD(0x6a4220, 2), x, SEAT / 2 - 0.1, 0));
  g.add(mesh(rbox(length - 0.6, SEAT - 0.3, 0.3, 0.05), WOOD(0x6a4220, 2), 0, (SEAT - 0.3) / 2, 1.1));
  if (back) { g.add(mesh(rbox(length, 3.4, 0.45, 0.1), wood, 0, SEAT + 1.5, 1.4)); g.add(mesh(rbox(length + 0.2, 0.3, 0.7, 0.08), WOOD(0x5e3a1c, 2), 0, SEAT + 3.3, 1.4)); }
  return shadowed(g);
}

/** jury box: tiers at x = 0,+4,+8 (local) rising 1.5 each, facing −X; z from −(len/2) to +(len/2); front rail */
export function juryBox({ len = 38, rows = 3, rise = 1.5, depth = 4 } = {}) {
  const g = new THREE.Group(), wood = WOOD(0x8a5a2e, 2), dark = WOOD(0x5e3a1c, 2);
  for (let r = 0; r < rows; r++) {
    const x = r * depth, y = r * rise;
    g.add(mesh(rbox(depth, y + 0.3, len, 0.1), r % 2 ? WOOD(0x7a4a26, 3) : WOOD(0x6a4220, 3), x, y / 2 - 0.1, 0));        // riser block
    g.add(mesh(rbox(1.6, 0.35, len, 0.08), wood, x + 0.8, y + SEAT - 0.18, 0));                                                   // seat plank
    g.add(mesh(rbox(0.35, 3.0, len, 0.08), wood, x + 1.7, y + SEAT + 1.3, 0));                                                    // back plank
  }
  g.add(mesh(rbox(0.6, 2.6, len + 1, 0.1), dark, -2.2, 1.3, 0));                              // front wall of the box
  g.add(mesh(rbox(1.2, 0.4, len + 1.6, 0.1), WOOD(0x4a2a12, 2), -2.2, 2.7, 0));
  g.add(mesh(rbox(0.6, (rows - 1) * rise + 4.5, len + 1, 0.1), dark, rows * depth - 0.2, ((rows - 1) * rise + 4.5) / 2, 0));    // back wall
  return shadowed(g);
}

export function courtSeal({ r = 4.2 } = {}) {
  const g = new THREE.Group();
  const t = cv(512, 512, (c, W, H) => {
    c.fillStyle = '#f6ead0'; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 4, 0, 7); c.fill();
    c.strokeStyle = '#b98a22'; c.lineWidth = 18; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 22, 0, 7); c.stroke(); c.lineWidth = 6; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 60, 0, 7); c.stroke();
    c.strokeStyle = '#8a5f10'; c.fillStyle = '#8a5f10'; c.lineWidth = 12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(W / 2, 150); c.lineTo(W / 2, 360); c.stroke(); c.beginPath(); c.moveTo(150, 190); c.lineTo(362, 190); c.stroke();
    for (const x of [150, 362]) { c.beginPath(); c.moveTo(x, 190); c.lineTo(x - 36, 260); c.moveTo(x, 190); c.lineTo(x + 36, 260); c.stroke(); c.beginPath(); c.ellipse(x, 266, 48, 16, 0, 0, 3.14); c.fill(); }
    c.fillRect(W / 2 - 52, 360, 104, 22);
    c.font = '900 40px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.fillText('PETRYK COURT', W / 2, 442);
  });
  const p = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.2 })); g.add(p);
  g.add(mesh(new THREE.TorusGeometry(r, 0.18, 8, 48), GOLD(), 0, 0, 0.05));
  return g;
}

export function flagPole({ h = 15, color = '#2d63c8', text = 'PETRYK' } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.25, h, 10), WOOD(0x5e3a1c, 1), 0, h / 2, 0));
  g.add(mesh(new THREE.SphereGeometry(0.4, 12, 10), GOLD(), 0, h + 0.2, 0));
  const t = cv(256, 192, (c, W, H) => { c.fillStyle = color; c.fillRect(0, 0, W, H); c.fillStyle = '#f5c542'; c.fillRect(0, H * 0.78, W, 10); c.fillStyle = '#fff'; c.font = '900 36px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H * 0.45, W - 20); });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.5, 8, 6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide })); f.position.set(3.2, h - 2.6, 0); g.add(f);
  const pos = f.geometry.attributes.position; const base = Float32Array.from(pos.array);
  g.userData.tick = (time) => { for (let i = 0; i < pos.count; i++) { const x = base[i * 3] / 6 + 0.5; pos.setZ(i, Math.sin(time * 2.4 - x * 4 + 0.3 * base[i * 3 + 1]) * 0.35 * x); } pos.needsUpdate = true; };
  return shadowed(g);
}

export function chandelier({ r = 4, n = 8, light = true } = {}) {
  const g = new THREE.Group(), gold = GOLD();
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), gold, 0, 2.5, 0));
  g.add(mesh(new THREE.TorusGeometry(r, 0.18, 8, 32), gold, 0, 0, 0).rotateX(Math.PI / 2));
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c0, toneMapped: false })); bulb.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r); g.add(bulb); g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6), gold, Math.cos(a) * r, 0.2, Math.sin(a) * r)); }
  if (light) { const L = new THREE.PointLight(0xffe2b0, 90, 46, 1.5); L.position.set(0, -1, 0); g.add(L); }
  return g;
}

/** REAL characters on explicit seats. seats: [[x, y(floor of the seat), z, heading], …]. specs: array of Character specs (templates, cycled by seed).
 *  mode 'sit' (default) sits on the seat; at `standAt` (local seconds) everybody gets up together (0.6 s, small per-person lag) and, from `cheerAt`, shouts with both arms
 *  up. `fidget` makes some of them look around / gasp. `lookAt: [x,z]` makes the seated ones turn their heads to a point. */
export function seatedCrowd({ seats = [], specs = [], seed = 3, standAt = Infinity, sitAt = Infinity, cheerAt = Infinity, cheerEnd = Infinity, fidget = 0.3, lookAt = null, stand = false, scale = 1 } = {}) {
  standAt = standAt ?? Infinity; sitAt = sitAt ?? Infinity; cheerAt = cheerAt ?? Infinity; cheerEnd = cheerEnd ?? Infinity;
  const R = rng(seed), g = new THREE.Group();
  const tpl = specs.map((s) => new Character(s).root);
  const people = seats.map(([x, y, z, ry], i) => {
    const root = tpl[(i * 5 + Math.floor(R() * 3)) % tpl.length].clone(true), J = {};
    root.traverse((o) => { if (o.name) J[o.name] = o; });
    const sc = scale * (0.95 + R() * 0.1); root.scale.setScalar(sc); root.position.set(x, y, z); root.rotation.y = ry; g.add(root);
    return { root, J, y, sc, ry, ph: R() * 6.28, hip: J.hips.position.y, fid: R() < fidget, lag: R() * 0.3, head0: 0 };
  });
  const seatedHip = SEAT + 0.5;
  g.userData.count = people.length;
  g.userData.cfg = (o = {}) => { if (o.cheerAt !== undefined) cheerAt = o.cheerAt; if (o.cheerEnd !== undefined) cheerEnd = o.cheerEnd; if (o.standAt !== undefined) standAt = o.standAt; if (o.sitAt !== undefined) sitAt = o.sitAt; };
  g.userData.tick = (t) => {
    people.forEach((p, i) => {
      const { J } = p;
      const k = stand ? 1 : smooth(THREE.MathUtils.clamp((t - standAt - p.lag) / 0.6, 0, 1)) * (1 - smooth(THREE.MathUtils.clamp((t - sitAt - p.lag) / 0.6, 0, 1)));           // 0 seated … 1 standing
      const c = smooth(THREE.MathUtils.clamp((t - cheerAt - p.lag) / 0.25, 0, 1)) * (1 - smooth(THREE.MathUtils.clamp((t - Math.min(sitAt, cheerEnd) - p.lag) / 0.4, 0, 1)));
      const w = t * 1.3 + p.ph, hop = c ? Math.abs(Math.sin(t * 5 + p.ph)) * 0.5 * c : 0;
      J.hips.position.y = (seatedHip / p.sc) * (1 - k) + p.hip * k + hop + (k < 1 ? 0 : Math.sin(w) * 0.03);
      const th = -Math.PI / 2 * (1 - k);
      J.hipL.rotation.x = th; J.hipR.rotation.x = th; J.kneeL.rotation.x = -th; J.kneeR.rotation.x = -th;
      // arms: on the lap when sitting, relaxed when standing, both up when shouting
      const aSit = 1 - k;
      J.shoulderL.rotation.x = -0.45 * aSit; J.shoulderR.rotation.x = -0.45 * aSit; J.elbowL.rotation.x = -1.0 * aSit; J.elbowR.rotation.x = -1.0 * aSit;
      J.shoulderL.rotation.z = 0.1 + c * (2.7 - 0.1) + Math.sin(w * 1.1) * 0.03; J.shoulderR.rotation.z = -0.1 - c * (2.7 - 0.1) - Math.sin(w * 1.1) * 0.03;
      let hy = Math.sin(w * 0.6) * 0.15;
      if (p.fid) hy = Math.sin(w * 0.45 + 1) * 0.55;
      if (lookAt && !c) { const dx = lookAt[0] - p.root.position.x, dz = lookAt[1] - p.root.position.z; let a = Math.atan2(dx, dz) - p.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); hy = THREE.MathUtils.clamp(a, -0.9, 0.9) * 0.85; }
      J.head.rotation.y = hy; J.head.rotation.x = c * -0.25;
    });
  };
  g.userData.tick(0);
  return g;
}

/** the cabbage soup pot of the town hall: big steel pot on a trestle table, empty, green drips running down, ladle on the floor */
export function soupPot({ r = 2.6 } = {}) {
  const g = new THREE.Group(), steel = M(0xaab2bd, 0.3, { metalness: 0.8, surface: 'metal' });
  g.add(mesh(rbox(r * 3.2, 0.4, r * 2, 0.1), WOOD(0x8a5a2e, 2), 0, 2.2, 0));
  for (const x of [-r * 1.4, r * 1.4]) for (const z of [-r * 0.8, r * 0.8]) g.add(mesh(rbox(0.4, 2.2, 0.4, 0.06), WOOD(0x6a4220, 2), x, 1.1, z));
  g.add(mesh(new THREE.CylinderGeometry(r, r * 0.92, r * 1.3, 28, 1, true), steel, 0, 2.4 + r * 0.65, 0));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.1, 28), steel, 0, 2.45, 0));
  g.add(mesh(new THREE.TorusGeometry(r, 0.14, 8, 28), steel, 0, 2.4 + r * 1.3, 0).rotateX(Math.PI / 2));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.06, 28), M(0xb6dc7a, 0.4), 0, 2.58, 0));            // a green film of soup left at the bottom
  for (const a of [0.4, 2.6]) { const h = mesh(new THREE.TorusGeometry(0.5, 0.1, 6, 12, Math.PI), steel, Math.cos(a) * r, 2.4 + r * 1.0, Math.sin(a) * r); h.rotation.y = -a; g.add(h); }
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.28 + (i % 3) * 0.06, 0.3, 0.04, 12), M(0xb6dc7a, 0.35), 3.6 + i * 1.1, 0.03, 1.6 + Math.sin(i * 2.1) * 1.2));   // drops leading away
  const L = mesh(new THREE.CylinderGeometry(0.1, 0.1, 3, 8), steel, -3.5, 0.15, 3.2); L.rotation.z = Math.PI / 2; L.rotation.y = 0.5; g.add(L);
  g.add(mesh(new THREE.SphereGeometry(0.55, 12, 8), steel, -4.9, 0.3, 2.7));
  return shadowed(g);
}
