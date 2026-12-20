/**
 * LUMEN STADIUM – the "Estadio de los Aros" where the academy's glider race is held (original sport: sail-board gliders
 * threading luminous rings). An oval bowl of tiered stands full of cheering instanced spectators in the four house colours,
 * a striped turf infield with a four-crest centre circle, a sand lane, giant glowing rings on pylons, house banners, flag
 * masts, floodlight towers, a scoreboard, and (from the environment) the castle across the lake.
 *  A = 132, B = 82 (semi-axes of the track).  trackPoint(a, k) gives a point of the race line; RINGS lists the rings.
 */
import * as THREE from 'three';
import { M, Builder, rng, mesh, cv, hex, smooth, clamp01, HOUSES, HOUSE_IDS, crestTexture, drawEmblem, banner, glowSprite } from './lumen_common.js';

export const STADIUM = { A: 132, B: 82, rows: 13, row0: 12 };
/** the race line: a = angle (rad), height from a gentle wave */
export const trackPoint = (a, k = 1) => [Math.cos(a) * STADIUM.A * 0.78 * k, 14 + Math.sin(a * 2 + 0.6) * 8 + Math.sin(a * 3) * 3, Math.sin(a) * STADIUM.B * 0.74 * k];
export const RINGS = Array.from({ length: 8 }, (_, i) => { const a = 0.4 + i * (Math.PI * 2 / 8), p = trackPoint(a), q = trackPoint(a + 0.02); const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d); return { a, pos: p, dir: d.map((v) => v / L), r: i === 0 ? 11 : 9 }; });

function ovalStrip(rx0, rz0, y0, rx1, rz1, y1, seg = 120, uvs = [1, 1]) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(c * rx0, y0, s * rz0, c * rx1, y1, s * rz1); uv.push(i / seg * uvs[0], 0, i / seg * uvs[0], uvs[1]); }
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function turfTexture() {
  return cv(1024, 1024, (x, w, h) => {
    x.fillStyle = '#3c8b3e'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'; x.fillRect(0, i * h / 16, w, h / 16); }
    const R = rng(4); for (let k = 0; k < 9000; k++) { x.fillStyle = `rgba(${20 + R() * 40},${90 + R() * 70},${20 + R() * 30},0.35)`; x.fillRect(R() * w, R() * h, 1.5, 3 + R() * 5); }
    x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 7; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.43, h * 0.43, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.17, h * 0.17, 0, 0, 7); x.stroke();
    x.save(); x.translate(w / 2, h / 2); x.beginPath(); x.arc(0, 0, w * 0.17, 0, 7); x.clip();
    HOUSE_IDS.forEach((id, i) => { x.fillStyle = hex(HOUSES[id].color); x.globalAlpha = 0.75; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, w * 0.17, i * Math.PI / 2, (i + 1) * Math.PI / 2); x.fill(); x.globalAlpha = 1; drawEmblem(x, HOUSES[id].emblem, Math.cos((i + 0.5) * Math.PI / 2) * w * 0.085, Math.sin((i + 0.5) * Math.PI / 2) * w * 0.085, w * 0.04, hex(HOUSES[id].light), '#1a1308'); });
    x.restore(); x.lineWidth = 7; x.strokeStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.moveTo(w * 0.5, h * 0.07); x.lineTo(w * 0.5, h * 0.93); x.stroke();
  });
}

/** a glowing race ring on a pylon (front faces dir) */
export function raceRing({ r = 9, color = 0xffd56a, glow = 0xfff0b0, pylon = 0, gate = false, house = null } = {}) {
  const g = new THREE.Group(), gold = M(0xe0b040, 0.25, { metalness: 0.85 });
  const torus = mesh(new THREE.TorusGeometry(r, 0.7, 14, 56), gold); g.add(torus);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(r - 0.9, 0.22, 8, 56), new THREE.MeshBasicMaterial({ color: glow, toneMapped: false })); g.add(inner);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r - 1.1, 40), new THREE.MeshBasicMaterial({ color: house ? HOUSES[house].color : color, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(disc);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const s = mesh(new THREE.OctahedronGeometry(0.55, 0), gold, Math.cos(a) * (r + 0.1), Math.sin(a) * (r + 0.1), 0); s.scale.set(0.6, 1.4, 0.6); s.rotation.z = a; g.add(s); }
  const sp = glowSprite(glow, r * 3.2, 0.25); g.add(sp);
  if (pylon) { const col = mesh(new THREE.CylinderGeometry(0.55, 0.9, pylon, 10), M(0xd8d0c0, 0.8, { surface: 'stone' })); col.position.set(0, -pylon / 2 - r, 0); g.add(col); g.userData.pylon = col; }
  g.userData.tick = (t) => { inner.material.color.setScalar(1).multiply(new THREE.Color(glow)).multiplyScalar(0.85 + 0.15 * Math.sin(t * 5 + r)); sp.material.opacity = 0.22 + 0.06 * Math.sin(t * 3 + r); };
  return g;
}

/** a 4-wheel-less "sail board": glider with a house-coloured sail, glowing under-lamps and a wake; the rider stands on it */
export function glider({ house = 'alba', size = 1, bank = 0.18, seed = 1 } = {}) {
  const H = HOUSES[house], g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const wood = M(0x6a4528, 0.55, { surface: 'wood' }), brass = M(0xd9a93a, 0.3, { metalness: 0.8 });
  const board = mesh(new THREE.BoxGeometry(1.7, 0.28, 5.4), wood, 0, 0.14, 0); board.geometry.translate(0, 0, 0); inner.add(board);
  const nose = mesh(new THREE.ConeGeometry(0.85, 1.6, 4), wood, 0, 0.14, 3.4); nose.rotation.x = Math.PI / 2; nose.rotation.z = Math.PI / 4; nose.scale.set(1, 1, 0.16); inner.add(nose);
  inner.add(mesh(new THREE.BoxGeometry(1.74, 0.12, 5.45), M(H.color, 0.45), 0, 0.3, 0));
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 5.3), new THREE.MeshBasicMaterial({ color: H.light, toneMapped: false })); strip.position.set(0, 0.37, 0); inner.add(strip);
  // mast + curved sail
  inner.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 6, 6), brass, 0, 3.2, -1.7));
  const sg = new THREE.PlaneGeometry(4.2, 5.2, 8, 8); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, Math.sin((x / 4.2 + 0.5) * Math.PI) * 0.7 * (0.4 + (y / 5.2 + 0.5))); } sg.computeVertexNormals();
  const tex = cv(256, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, hex(H.light)); gr.addColorStop(0.25, hex(H.color)); gr.addColorStop(1, hex(H.dark)); x.fillStyle = gr; x.fillRect(0, 0, w, h); drawEmblem(x, H.emblem, w * 0.5, h * 0.5, 70, hex(H.light), hex(H.dark)); });
  const sail = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide })); sail.position.set(0, 3.6, -1.7); sail.rotation.y = Math.PI / 2; sail.castShadow = true; inner.add(sail);
  // lamps under the board + wake glow
  const lamps = glowSprite(H.light, 2.2, 0.6); lamps.position.set(0, -0.35, -0.2); inner.add(lamps);
  const wake = glowSprite(H.color, 2.6, 0.3); wake.position.set(0, 0.1, -3.4); inner.add(wake);
  const trail = []; for (let i = 0; i < 12; i++) { const s = glowSprite(H.light, 0.8 - i * 0.05, 0.5 - i * 0.04); s.position.set(0, 0.2, -3 - i * 0.7); inner.add(s); trail.push(s); }
  g.scale.setScalar(size);
  g.userData.radius = 1; g.userData.deck = 0.42 * size;
  g.userData.tick = (t) => { inner.rotation.z = Math.sin(t * 1.3 + seed) * bank; inner.rotation.x = Math.sin(t * 0.9 + seed * 2) * 0.05; inner.position.y = Math.sin(t * 2.1 + seed) * 0.12; trail.forEach((s, i) => { s.position.x = Math.sin(t * 6 - i * 0.6 + seed) * 0.18 * (i + 1) * 0.25; s.material.opacity = (0.5 - i * 0.04) * (0.8 + 0.2 * Math.sin(t * 9 + i)); }); lamps.material.opacity = 0.6 + 0.15 * Math.sin(t * 5 + seed); };
  return g;
}

/** instanced spectators: blocky wizards (robe body, box head with eyes, pointed hat with brim and band, two arms). `seated` puts the arms forward on the table.
 *  They sway; at cheerAt..cheerEnd they jump / raise both arms. */
export function lumenCrowd(seed, rowsData, { cheerAt = Infinity, cheerEnd = Infinity, baseCheer = 0.15, seated = false } = {}) {
  const R = rng(seed), n = rowsData.length;
  const bodyG = new THREE.BoxGeometry(1.15, seated ? 1.6 : 1.5, 0.75); bodyG.translate(0, seated ? 0.8 : 0.75, 0);
  const hem = new THREE.BoxGeometry(1.3, 0.35, 0.9); hem.translate(0, seated ? 0.15 : 0.1, 0);
  const armG = new THREE.BoxGeometry(0.4, 1.15, 0.4); armG.translate(0, -0.52, 0);
  const handG = new THREE.BoxGeometry(0.36, 0.36, 0.36); handG.translate(0, -1.2, 0);
  const headG = new THREE.BoxGeometry(0.95, 0.95, 0.95);
  const brimG = new THREE.CylinderGeometry(0.98, 1.02, 0.09, 14);
  const hatG = new THREE.ConeGeometry(0.58, 1.65, 10); hatG.translate(0, 0.85, 0);
  const bandG = new THREE.CylinderGeometry(0.6, 0.62, 0.2, 10);
  const eyeG = new THREE.BoxGeometry(0.13, 0.17, 0.05);
  const mat = (r) => new THREE.MeshStandardMaterial({ roughness: r });
  const bodies = new THREE.InstancedMesh(bodyG, mat(0.8), n), hems = new THREE.InstancedMesh(hem, mat(0.8), n), heads = new THREE.InstancedMesh(headG, mat(0.6), n), arms = new THREE.InstancedMesh(armG, mat(0.8), n * 2), hands = new THREE.InstancedMesh(handG, mat(0.6), n * 2);
  const brims = new THREE.InstancedMesh(brimG, mat(0.85), n), hats = new THREE.InstancedMesh(hatG, mat(0.85), n), bands = new THREE.InstancedMesh(bandG, new THREE.MeshStandardMaterial({ color: 0xe0b040, roughness: 0.4, metalness: 0.6 }), n), eyes = new THREE.InstancedMesh(eyeG, new THREE.MeshBasicMaterial({ color: 0x1a1410 }), n * 2);
  const all = [bodies, hems, heads, arms, hands, brims, hats, bands, eyes];
  all.forEach((m) => { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; });
  const SK = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c, 0x7a4a2a].map((c) => new THREE.Color(c)), col = new THREE.Color(), col2 = new THREE.Color(), d = new THREE.Object3D(), tmp = new THREE.Object3D();
  rowsData.forEach((p, i) => {
    const h = HOUSES[p.house]; col.set(h.color).multiplyScalar(0.8 + R() * 0.3); if (R() < 0.18) col.set(h.light).multiplyScalar(0.85);
    bodies.setColorAt(i, col); arms.setColorAt(i * 2, col); arms.setColorAt(i * 2 + 1, col); col2.copy(col).multiplyScalar(0.7); hems.setColorAt(i, col2);
    const sk = SK[Math.floor(R() * SK.length)]; heads.setColorAt(i, sk); hands.setColorAt(i * 2, sk); hands.setColorAt(i * 2 + 1, sk);
    col2.set(h.color).multiplyScalar(0.55 + R() * 0.3); hats.setColorAt(i, col2); brims.setColorAt(i, col2);
    p.ph = R() * 6.28; p.sp = 2.2 + R() * 2; p.js = R(); p.tilt = (R() - 0.5) * 0.25;
  });
  const g = new THREE.Group(); g.add(...all);
  g.userData.cfg = (o = {}) => { if (o.cheerAt !== undefined) cheerAt = o.cheerAt; if (o.cheerEnd !== undefined) cheerEnd = o.cheerEnd; };
  const put = (m, idx, parent, x, y, z, o = {}) => { tmp.position.set(x, y, z); tmp.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); tmp.matrix.premultiply(parent); m.setMatrixAt(idx, tmp.matrix); };
  g.userData.tick = (t) => {
    const ch = smooth(clamp01((t - cheerAt) / 0.5)) * (1 - smooth(clamp01((t - cheerEnd) / 0.8)));
    rowsData.forEach((p, i) => {
      const k = Math.max(ch, baseCheer * (0.5 + 0.5 * Math.sin(t * 0.7 + p.ph * 3))), jump = Math.abs(Math.sin(t * p.sp + p.ph)) * (seated ? 0.35 : 0.9) * ch * (0.5 + p.js * 0.5) + Math.sin(t * 1.3 + p.ph) * 0.04;
      d.position.set(p.x, p.y + jump, p.z); d.rotation.set(0, p.ry, Math.sin(t * 1.1 + p.ph) * 0.05); d.scale.setScalar(p.s); d.updateMatrix(); const M0 = d.matrix.clone();
      bodies.setMatrixAt(i, M0); put(hems, i, M0, 0, 0, 0);
      const hy = (seated ? 1.6 : 1.5) + 0.5, look = Math.sin(t * 0.5 + p.ph) * 0.5 + p.tilt;
      put(heads, i, M0, 0, hy, 0, { ry: look }); put(brims, i, M0, 0, hy + 0.5, 0, { ry: look, rz: p.tilt * 0.4 });
      put(hats, i, M0, 0, hy + 0.5, 0, { ry: look, rz: p.tilt * 0.4 }); put(bands, i, M0, 0, hy + 0.62, 0, { ry: look, rz: p.tilt * 0.4 });
      for (const s of [-1, 1]) { const ex = new THREE.Matrix4().makeRotationY(look); tmp.position.set(s * 0.22, hy + 0.05, 0.49); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); tmp.matrix.premultiply(ex).premultiply(M0); eyes.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), tmp.matrix); }
      for (const s of [0, 1]) {
        const sg = s ? 1 : -1, arm = new THREE.Matrix4();
        d.position.set(0, (seated ? 1.5 : 1.4), 0); d.position.x = sg * 0.78; d.rotation.set(0, 0, 0); d.updateMatrix(); arm.copy(M0).multiply(d.matrix);
        if (seated) { d.rotation.set(-1.25 - ch * 1.7 - k * 0.2, 0, sg * (0.05 + ch * 0.25), 'XYZ'); } else { d.rotation.set(0, 0, sg * (0.12 + k * 2.4 * 0.55 * (ch > 0.01 ? 1 : 0.1) + ch * 1.4)); }
        d.position.set(0, 0, 0); d.updateMatrix(); arm.multiply(d.matrix);
        arms.setMatrixAt(i * 2 + s, arm); hands.setMatrixAt(i * 2 + s, arm);
      }
    });
    all.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
  g.userData.tick(0);
  return g;
}

export function lumenStadium({ seed = 11, cheerAt = Infinity, cheerEnd = Infinity, rows = STADIUM.rows, fans = true, baseCheer = 0.25 } = {}) {
  const { A, B: Bz, row0 } = STADIUM, R = rng(seed), g = new THREE.Group(), B = new Builder();
  const stoneM = M(0xd9cfba, 0.9, { surface: 'stone', repeat: 1 }), stoneD = M(0xa89c86, 0.9, { surface: 'stone', repeat: 1 }), wood = M(0x7a5532, 0.6, { surface: 'wood' }), gold = M(0xe0b040, 0.3, { metalness: 0.85 });
  // infield + sand lane
  const turf = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshStandardMaterial({ map: turfTexture(), roughness: 0.95 })); turf.rotation.x = -Math.PI / 2; turf.scale.set(A * 0.92, Bz * 0.92, 1); turf.rotation.z = 0; turf.receiveShadow = true;
  const turfHolder = new THREE.Group(); turf.scale.set(A * 0.92, A * 0.92, 1); turfHolder.scale.set(1, 1, (Bz * 0.92) / (A * 0.92)); turfHolder.add(turf); turfHolder.position.y = 0.05; g.add(turfHolder);
  const sand = new THREE.Mesh(new THREE.CircleGeometry(1, 96), M(0xc9a36a, 1, { surface: 'soil', repeat: 1 })); sand.rotation.x = -Math.PI / 2; sand.scale.set(A * 1.07, A * 1.07 * (Bz * 1.07) / (A * 1.07), 1); sand.position.y = 0.02; const sh = new THREE.Group(); sh.scale.set(1, 1, Bz / A); sh.add(sand); g.add(sh);
  // stands: treads and risers
  const E = 1.06; let y = 0, rx = A * E, rz = Bz * E;
  B.add(ovalStrip(rx, rz, 0, rx, rz, 2.6, 160, [60, 0.4]), stoneD, {});
  for (let r = 0; r < rows; r++) {
    const rx1 = rx + 2.8, rz1 = rz + 2.8, y1 = y + 2.0;
    B.add(ovalStrip(rx, rz, y, rx, rz, y1, 160, [60, 0.3]), stoneD, {}); B.add(ovalStrip(rx, rz, y1, rx1, rz1, y1, 160, [60, 0.5]), stoneM, {});
    if (r % 3 === 0) B.add(ovalStrip(rx, rz, y1 + 0.02, rx + 0.4, rz + 0.4, y1 + 0.02, 160, [60, 0.1]), gold, {});
    rx = rx1; rz = rz1; y = y1;
  }
  B.add(ovalStrip(rx, rz, y, rx, rz, y + 6, 160, [60, 0.5]), stoneM, {});       // back wall
  B.add(ovalStrip(rx, rz, y + 6, rx + 3, rz + 3, y + 6, 160, [60, 0.3]), stoneD, {});
  // outer facade with arches
  const fx = rx + 3, fz = rz + 3; B.add(ovalStrip(fx, fz, -3, fx, fz, y + 6, 160, [60, 2]), stoneM, {});
  // pillars on the rim with pennants, house banners on the back wall
  const rim = new THREE.Group();
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, px = Math.cos(a) * (rx + 1.5), pz = Math.sin(a) * (rz + 1.5); B.add(new THREE.CylinderGeometry(0.5, 0.7, 12, 8), stoneM, { x: px, y: y + 6 + 6, z: pz }); const pole = new THREE.CylinderGeometry(0.1, 0.12, 22, 5); B.add(pole, gold, { x: px, y: y + 6 + 22, z: pz }); }
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2, house = HOUSE_IDS[i % 4]; const b = banner({ house, w: 3.4, h: 5.4, sway: 0.02, seed: i }); b.position.set(Math.cos(a) * (rx - 0.4), y + 5.9, Math.sin(a) * (rz - 0.4)); b.rotation.y = Math.atan2(-b.position.x, -b.position.z); rim.add(b); }
  // flag masts around the top with long pennants
  // floodlight towers
  for (const [ax, az] of [[0.62, 0.78], [-0.62, 0.78], [0.62, -0.78], [-0.62, -0.78]]) { const px = ax * (rx + 12), pz = az * (rz + 12); B.add(new THREE.CylinderGeometry(1.1, 1.8, 68, 10), M(0x6a6f7c, 0.5, { metalness: 0.7, surface: 'metal' }), { x: px, y: 34, z: pz }); const lamp = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 2), new THREE.MeshBasicMaterial({ color: 0xfff1cf, toneMapped: false })); lamp.position.set(px, 70, pz); lamp.lookAt(0, 20, 0); rim.add(lamp); const gs = glowSprite(0xffe9b8, 40, 0.7); gs.position.set(px, 70, pz); rim.add(gs); }
  // scoreboard-tower at one end: four house crests lit
  { const sb = new THREE.Group(); sb.position.set(-A - 14, 0, 0); sb.rotation.y = Math.PI / 2; B.add(new THREE.BoxGeometry(34, 4, 6), stoneD, { x: -A - 14, y: 22, z: 0 }); const bd = new THREE.Mesh(new THREE.BoxGeometry(32, 12, 1.4), new THREE.MeshStandardMaterial({ map: cv(512, 192, (x, w, h) => { x.fillStyle = '#10131f'; x.fillRect(0, 0, w, h); HOUSE_IDS.forEach((id, i) => { x.fillStyle = hex(HOUSES[id].color); x.fillRect(i * w / 4 + 8, 10, w / 4 - 16, h - 20); drawEmblem(x, HOUSES[id].emblem, i * w / 4 + w / 8, h * 0.5, 50, hex(HOUSES[id].light), '#10131f'); }); }), emissive: 0x555555, emissiveMap: null, roughness: 0.5 })); bd.position.set(-A - 14 + 3.3, 30, 0); bd.rotation.y = Math.PI / 2; rim.add(bd); }
  g.add(rim);
  // starting arch / crest above the winners' gate
  { const gate = new THREE.Group(); gate.position.set(A * 0.72, 0, -Bz * 1.0 + 8); }
  // rings
  const rings = new THREE.Group();
  RINGS.forEach((rg, i) => { const r = raceRing({ r: rg.r, pylon: rg.pos[1] - rg.r, house: HOUSE_IDS[i % 4] }); r.position.set(...rg.pos); r.lookAt(r.position.clone().add(new THREE.Vector3(...rg.dir))); rings.add(r); if (r.userData.pylon) { r.userData.pylon.position.set(0, 0, 0); } });
  // pylons need to stay vertical: rebuild as world-space columns instead of children
  rings.children.forEach((r, i) => { const rg = RINGS[i], p = r.userData.pylon; if (p) { r.remove(p); const h = rg.pos[1] - rg.r; B.add(new THREE.CylinderGeometry(0.6, 1.0, h, 10), stoneM, { x: rg.pos[0], y: h / 2, z: rg.pos[2] }); B.add(new THREE.CylinderGeometry(1.8, 2.2, 1.2, 10), stoneD, { x: rg.pos[0], y: 0.6, z: rg.pos[2] }); } });
  g.add(rings);
  B.build(g);
  // crowd rows
  const people = []; let yy = 0, rxx = A * E, rzz = Bz * E;
  for (let r = 0; r < rows; r++) { rxx += 1.4; rzz += 1.4; yy += 2.0; const circ = Math.PI * (3 * (rxx + rzz) - Math.sqrt((3 * rxx + rzz) * (rxx + 3 * rzz))), n = Math.floor(circ / 2.5);
    for (let i = 0; i < n; i++) { const a = (i + R() * 0.3) / n * Math.PI * 2, house = HOUSE_IDS[Math.floor(((a / (Math.PI * 2)) * 8 + r * 0.0) % 4 + 4) % 4]; people.push({ x: Math.cos(a) * rxx, y: yy, z: Math.sin(a) * rzz, ry: Math.atan2(-Math.cos(a) * rzz, -Math.sin(a) * rxx) * 0 + Math.atan2(-Math.cos(a) / rxx * 0 - Math.cos(a), -Math.sin(a)) * 0 + (Math.PI / 2 - a) * 0 + Math.atan2(-Math.cos(a) * 1, -Math.sin(a) * 1) + Math.PI / 2 * 0, s: 0.95 + R() * 0.2, house }); } }
  // each spectator faces the infield centre
  people.forEach((p) => { p.ry = Math.atan2(-p.x, -p.z); });
  if (fans) { const c = lumenCrowd(seed + 1, people, { cheerAt, cheerEnd, baseCheer }); g.add(c); g.userData.crowdTick = c.userData.tick; }
  g.userData.count = people.length;
  g.userData.tick = (t) => { g.userData.crowdTick?.(t); rings.children.forEach((r) => r.userData.tick?.(t)); rim.children.forEach((b) => b.userData.tick?.(t)); };
  return g;
}
