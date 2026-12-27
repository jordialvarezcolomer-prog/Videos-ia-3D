/**
 * HEAVEN PROPS – the town above the clouds ("Legends" episode). Same rules as props.js (Group out, options in, studs, toonMat).
 *
 *  basketball   orange ball with black seams;  djDeck  two glowing turntables on a table (faces +Z)
 *  wheelchair   (faces +Z, seat top y=1.3: seat a character with idle:'sit' and lift 0.8)
 *  legendStage  round marble stage with a gold rim, a name plaque (name + years) and a column of light
 *  godRay       additive cone of light;   heavenArch  tall gold arch with a plaque
 *  column       white marble column with gold capital;   cosmosGate  a black hole / star portal (Hawking)
 *  angelCrowd   crowd of REAL characters with halos (and wings), idle / cheer / sway
 *  cloudSheet   endless soft cloud floor far below the town
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat, Character } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { angelSpec } from '../library/legends_cast.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const GOLD = () => M(0xf2c14e, 0.25, { metalness: 0.9, surface: 'metal' });
const MARBLE = (r = 0.3) => M(0xf7f3ea, r);
const smooth = (x) => x * x * (3 - 2 * x);

export function basketball({ r = 0.9 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(r, 28, 20), M(0xe8731f, 0.55), 0, r, 0));
  const seam = M(0x1a1410, 0.6);
  for (const rot of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 2, 0]]) { const t = mesh(new THREE.TorusGeometry(r * 1.004, 0.035 * r / 0.9, 6, 40), seam, 0, r, 0); t.rotation.set(...rot); g.add(t); }
  return shadowed(g);
}

export function djDeck({ w = 5.2 } = {}) {
  const g = new THREE.Group(), discs = [];
  g.add(mesh(rbox(w, 1.8, 2.2, 0.12), M(0x1a1b26, 0.4), 0, 0.9, 0));
  g.add(mesh(rbox(w + 0.3, 0.16, 2.4, 0.06), M(0x2a2d3c, 0.35, { metalness: 0.5 }), 0, 1.84, 0));
  const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x66e0ff).multiplyScalar(2.2), toneMapped: false });
  g.add(mesh(rbox(w * 0.98, 0.12, 0.1, 0.03), neon, 0, 1.2, 1.12));
  for (const s of [-1, 1]) {
    const d = mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.12, 36), M(0x0c0c12, 0.3, { metalness: 0.4 }), s * 1.45, 1.98, 0);
    d.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 20), M(0xf2c14e, 0.3, { metalness: 0.7 }), 0, 0.01, 0));
    d.add(mesh(new THREE.BoxGeometry(0.05, 0.14, 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0.02, 0.38));
    g.add(d); discs.push(d);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 6, 36), neon); ring.rotation.x = Math.PI / 2; ring.position.set(s * 1.45, 1.93, 0); g.add(ring);
  }
  g.add(mesh(rbox(0.9, 0.22, 1.2, 0.05), M(0x30334a, 0.4), 0, 1.98, 0));
  g.userData.tick = (t) => { discs.forEach((d, i) => { d.rotation.y = t * (i ? 3.2 : -3.2); }); };
  return shadowed(g);
}

export function wheelchair() {
  const g = new THREE.Group(), steel = M(0x8b929e, 0.3, { metalness: 0.8 }), black = M(0x16171d, 0.5), seatM = M(0x20222c, 0.7, { surface: 'fabric' });
  for (const s of [-1, 1]) {
    const w = mesh(new THREE.TorusGeometry(1.15, 0.1, 8, 36), black, s * 1.45, 1.15, -0.35); w.rotation.y = Math.PI / 2; g.add(w);
    const rim = mesh(new THREE.TorusGeometry(0.98, 0.04, 6, 30), steel, s * 1.55, 1.15, -0.35); rim.rotation.y = Math.PI / 2; g.add(rim);
    const hub = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12), steel, s * 1.45, 1.15, -0.35); hub.rotation.z = Math.PI / 2; g.add(hub);
    g.add(mesh(rbox(0.14, 0.14, 2.4, 0.04), steel, s * 1.2, 1.05, 0.5));                          // side frame
    g.add(mesh(rbox(0.16, 0.12, 1.6, 0.04), seatM, s * 1.1, 1.8, 0.0));                             // armrest
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), steel, s * 1.1, 1.4, -0.3));
    const c = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 14), black, s * 1.0, 0.3, 1.9); c.rotation.z = Math.PI / 2; g.add(c);
    g.add(mesh(rbox(0.12, 0.7, 0.12, 0.03), steel, s * 1.0, 0.65, 1.9));
    g.add(mesh(rbox(0.9, 0.12, 0.8, 0.05), steel, s * 0.55, 0.8, 2.05));                           // footplate
  }
  g.add(mesh(rbox(2.5, 0.28, 2.3, 0.1), seatM, 0, 1.16, 0.2));
  g.add(mesh(rbox(2.4, 1.9, 0.26, 0.1), seatM, 0, 2.2, -0.9));                                      // backrest
  for (const s of [-1, 1]) g.add(mesh(rbox(0.1, 1.4, 0.1, 0.03), steel, s * 1.1, 2.35, -1.05));
  g.add(mesh(rbox(0.4, 0.2, 0.5, 0.06), M(0x2a2d3c, 0.4), 1.15, 1.95, 0.6));                        // joystick box
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), M(0xc8312f, 0.5), 1.15, 2.25, 0.62));
  return shadowed(g);
}

/** additive cone of light (a "god ray") from y=0 up to h, radius r at the top; fades towards the top */
export function godRay({ h = 60, r = 7, color = 0xfff1c0, opacity = 0.07 } = {}) {
  const geo = new THREE.CylinderGeometry(r, r * 0.55, h, 28, 1, true), pos = geo.attributes.position, col = [];
  const c = new THREE.Color(color);
  for (let i = 0; i < pos.count; i++) { const k = (pos.getY(i) + h / 2) / h; const a = (1 - k) * 0.4 + 0.6 * (1 - k) * (1 - k); col.push(c.r * a, c.g * a, c.b * a); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  m.position.y = h / 2; m.castShadow = false; m.receiveShadow = false;
  const g = new THREE.Group(); g.add(m); g.userData.tick = (t) => { m.rotation.y = t * 0.05; m.material.opacity = opacity * (0.9 + Math.sin(t * 0.8) * 0.1); };
  return g;
}

export function column({ h = 14, r = 0.9 } = {}) {
  const g = new THREE.Group(), mm = MARBLE(0.35);
  g.add(mesh(rbox(r * 3, 0.7, r * 3, 0.1), mm, 0, 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.85, r, h - 2, 20), mm, 0, h / 2, 0));
  g.add(mesh(rbox(r * 2.8, 0.5, r * 2.8, 0.1), GOLD(), 0, h - 0.8, 0));
  g.add(mesh(rbox(r * 3.2, 0.5, r * 3.2, 0.1), mm, 0, h - 0.3, 0));
  return shadowed(g);
}

/** big arch over the street entrance, with a plaque */
export function heavenArch({ w = 34, h = 26, text = 'NOBODY IS EVER FORGOTTEN' } = {}) {
  const g = new THREE.Group(), gold = GOLD();
  for (const s of [-1, 1]) { const c = column({ h: h - 4, r: 1.3 }); c.position.x = s * w / 2; g.add(c); }
  const arc = new THREE.Mesh(new THREE.TorusGeometry(w / 2, 1.0, 12, 48, Math.PI), gold); arc.position.set(0, h - 4, 0); arc.castShadow = true; g.add(arc);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(w / 2 - 1.6, 0.35, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe9a8).multiplyScalar(2.2), toneMapped: false })); inner.position.set(0, h - 4, 0.1); g.add(inner);
  const tex = cv(1024, 160, (x, W, H) => { x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d8a93a'; x.lineWidth = 12; x.strokeRect(8, 8, W - 16, H - 16); x.fillStyle = '#5a3d10'; x.font = '900 82px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 4, W - 70); });
  g.add(mesh(rbox(18, 2.8, 0.5, 0.1), M(0xfbf6e8, 0.5), 0, h - 4 + w / 2 - 6, 0));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 2.75), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); pl.position.set(0, h - 4 + w / 2 - 6, 0.27); g.add(pl);
  return shadowed(g);
}

/** round marble stage (top at y = 0.5), gold rim, plaque in front (name + years), glowing ring and a pillar of light */
export function legendStage({ r = 7.5, name = 'LEGEND', years = '', ray = true, accent = 0xffd54a } = {}) {
  const g = new THREE.Group(), gold = GOLD();
  g.add(mesh(new THREE.CylinderGeometry(r, r * 1.06, 0.5, 48), MARBLE(0.22), 0, 0.25, 0));
  g.add(mesh(new THREE.TorusGeometry(r, 0.18, 10, 64).rotateX(Math.PI / 2), gold, 0, 0.5, 0));
  const glow = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.07, 6, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).multiplyScalar(2.2), toneMapped: false })); glow.position.y = 0.53; g.add(glow);
  const disc = mesh(new THREE.CircleGeometry(r * 0.76, 48).rotateX(-Math.PI / 2), M(accent, 0.4, { emissive: accent, emissiveIntensity: 0.12 }), 0, 0.505, 0); disc.receiveShadow = true; g.add(disc);
  const tex = cv(768, 224, (x, W, H) => {
    x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d8a93a'; x.lineWidth = 12; x.strokeRect(8, 8, W - 16, H - 16);
    x.fillStyle = '#4a320c'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 78px "Arial Black", Impact, sans-serif'; x.fillText(name, W / 2, years ? 90 : H / 2, W - 60);
    if (years) { x.font = '700 54px "Arial Black", Impact, sans-serif'; x.fillStyle = '#9a6d12'; x.fillText(years, W / 2, 168, W - 60); }
  });
  const plaque = new THREE.Group(); plaque.position.set(0, 0.55, r * 0.9); plaque.rotation.x = -0.35; g.add(plaque);
  plaque.add(mesh(rbox(6.2, 1.9, 0.3, 0.1), MARBLE(0.4), 0, 0.95, 0));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.72), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); pl.position.set(0, 0.95, 0.17); plaque.add(pl);
  if (ray) { const rg = godRay({ h: 90, r: r * 0.45, opacity: 0.05 }); rg.position.y = 0.5; g.add(rg); g.userData.rays = rg; }
  return shadowed(g, true, true);
}

/** a black hole in a ring of stars (a portal at the end of the street): faces +Z */
export function cosmosGate({ r = 24, seed = 3 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const sp = cv(512, 512, (x, W, H) => {
    const gr = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2); gr.addColorStop(0, '#000'); gr.addColorStop(0.45, '#0a0626'); gr.addColorStop(1, '#241660'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 520; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * W * 0.48; x.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.65})`; x.beginPath(); x.arc(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d, R() * 2.2 + 0.4, 0, 6.283); x.fill(); }
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshBasicMaterial({ map: sp, toneMapped: false, fog: false })); g.add(disc);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(r * 0.2, 48), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })); hole.position.z = 0.1; g.add(hole);
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r * (0.24 + i * 0.075), 0.35 + i * 0.1, 8, 72), new THREE.MeshBasicMaterial({ color: new THREE.Color([0xffd27a, 0xff9a3c, 0xff6a3c, 0xa86bff][i]).multiplyScalar(1.8), transparent: true, opacity: 0.75 - i * 0.12, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }));
    t.position.z = 0.2 + i * 0.02; t.scale.y = 0.78; rings.push(t); g.add(t);
  }
  const frame = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.9, 12, 72), GOLD()); frame.position.z = 0.1; g.add(frame);
  g.userData.tick = (t) => { rings.forEach((q, i) => { q.rotation.z = t * (0.35 - i * 0.07) * (i % 2 ? -1 : 1); q.scale.y = 0.78 + Math.sin(t * 0.6 + i) * 0.03; }); };
  return g;
}

/** Crowd of REAL characters with halos: all turn towards `face`; mode 'idle' (sway, some wave) | 'cheer' (arms up) | 'sad' (head down, hands together) */
export function angelCrowd({ count = 24, area = [-10, -10, 10, 10], ring = null, seed = 7, face = [0, 0], mode = 'idle', clear = [], spacing = 3.8, templates = 12, wave = 0.12, y = 0, lookDown = 0 } = {}) {
  const R = rng(seed), spots = [];
  let guard = 0;
  while (spots.length < count && guard++ < count * 80) {
    let x, z;
    if (ring) { const a = R() * 6.2832, rr = ring[0] + Math.sqrt(R()) * (ring[1] - ring[0]); x = Math.cos(a) * rr; z = Math.sin(a) * rr; }
    else { x = area[0] + R() * (area[2] - area[0]); z = area[1] + R() * (area[3] - area[1]); }
    if (clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr)) continue;
    if (spots.some((s) => (s[0] - x) ** 2 + (s[1] - z) ** 2 < spacing * spacing)) continue;
    spots.push([x, z]);
  }
  const tpl = Array.from({ length: templates }, (_, i) => new Character(angelSpec(i + 3)).root);
  const g = new THREE.Group(), people = [];
  spots.forEach(([x, z], i) => {
    const root = tpl[Math.floor(R() * tpl.length)].clone(true), J = {};
    root.traverse((o) => { if (o.name) J[o.name] = o; });
    const sc = 0.92 + R() * 0.16; root.scale.setScalar(sc); root.position.set(x, y, z);
    root.rotation.y = Math.atan2(face[0] - x, face[1] - z) + (R() - 0.5) * 0.3; g.add(root);
    people.push({ root, J, ph: R() * 6.28, up: R() < wave, hip: J.hips?.position.y ?? 2 });
  });
  g.userData.spots = spots;
  g.userData.tick = (t) => {
    people.forEach((p) => {
      const { J } = p, w = t + p.ph;
      J.hipL.rotation.x = 0; J.hipR.rotation.x = 0;
      if (mode === 'sad') {
        J.hips.position.y = p.hip + Math.sin(w * 1.2) * 0.03; J.head.rotation.x = 0.35 + lookDown; J.head.rotation.y = Math.sin(w * 0.4) * 0.12;
        J.shoulderL.rotation.z = 0.1; J.shoulderR.rotation.z = -0.1;
      } else {
        const up = mode === 'cheer' || p.up;
        J.hips.position.y = p.hip + (mode === 'cheer' ? Math.abs(Math.sin(w * 3.4)) * 0.45 : Math.sin(w * 1.4) * 0.04);
        J.shoulderL.rotation.z = up ? 2.7 + Math.sin(w * 5) * 0.25 : 0.1 + Math.sin(w * 1.1) * 0.04; J.shoulderR.rotation.z = up ? -2.7 - Math.sin(w * 5 + 1) * 0.25 : -0.1 - Math.sin(w * 1.1) * 0.04;
        J.head.rotation.y = Math.sin(w * 0.6) * 0.22; J.head.rotation.x = lookDown * smooth(0.5);
      }
    });
  };
  g.userData.tick(0);
  return g;
}

/** an endless soft cloud floor far below (no void): big canvas texture of white blobs on a pale blue-pink base */
export function cloudSheet({ y = -14, size = 6000, seed = 4 } = {}) {
  const R = rng(seed);
  const tex = cv(1024, 1024, (x, W, H) => {
    x.fillStyle = '#f6e6dc'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 340; k++) { const px = R() * W, py = R() * H, rr = 24 + R() * 90, gr = x.createRadialGradient(px, py, 0, px, py, rr); const a = 0.2 + R() * 0.5; gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    for (let k = 0; k < 120; k++) { const px = R() * W, py = R() * H, rr = 30 + R() * 70, gr = x.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, 'rgba(255,170,150,0.16)'); gr.addColorStop(1, 'rgba(255,170,150,0)'); x.fillStyle = gr; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(size / 520, size / 520);
  const m = new THREE.Mesh(new THREE.CircleGeometry(size / 2, 48), new THREE.MeshBasicMaterial({ map: tex, fog: true }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}

/** five golden championship rings in a ring, turning slowly and bobbing (Kobe's five titles) */
export function championRings({ r = 3.2 } = {}) {
  const g = new THREE.Group(), gold = GOLD(), rings = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, o = new THREE.Group(); o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    o.add(mesh(new THREE.TorusGeometry(0.85, 0.2, 10, 28), gold, 0, 0, 0));
    o.add(mesh(new THREE.OctahedronGeometry(0.36), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfdb927).multiplyScalar(2.2), toneMapped: false }), 0, 0.95, 0));
    o.rotation.y = -a + Math.PI / 2; g.add(o); rings.push(o);
  }
  g.userData.tick = (t) => { g.rotation.y = t * 0.7; rings.forEach((o, i) => { o.position.y = Math.sin(t * 1.4 + i * 1.3) * 0.35; }); };
  return shadowed(g);
}
