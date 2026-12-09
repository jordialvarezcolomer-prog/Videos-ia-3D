/**
 * SKY FIELDS – the ground of the Sky League island (v8): the WHOLE island outside the stadium is football pitches.
 * No roads, no buildings, no cars: big regulation-looking pitches (124 × 78 studs) tiled edge to edge over mown turf,
 * one giant pitch at the front (the referee's, centre circle at z = 238) and tiny players who run about in the fields.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { ISLAND, inStadium, racetrack } from './skyleague_layout.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** a pitch texture: mown stripes + every marking (touchlines, halfway, circle, boxes, arcs, spots) */
function pitchTexture(stripes = 14) {
  return cv(1024, 640, (x, w, h) => {
    for (let i = 0; i < stripes; i++) { x.fillStyle = i % 2 ? '#2f8c4f' : '#3aa65e'; x.fillRect(i * w / stripes, 0, w / stripes + 1, h); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
    x.strokeStyle = '#f6f6f0'; x.fillStyle = '#f6f6f0'; x.lineWidth = 7; const m = 18;
    x.strokeRect(m, m, w - 2 * m, h - 2 * m);
    x.beginPath(); x.moveTo(w / 2, m); x.lineTo(w / 2, h - m); x.stroke();
    x.beginPath(); x.arc(w / 2, h / 2, 86, 0, 7); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 9, 0, 7); x.fill();
    for (const s of [0, 1]) {
      const px = s ? w - m : m, d = s ? -1 : 1;
      x.strokeRect(s ? w - m - 165 : m, h / 2 - 190, 165, 380); x.strokeRect(s ? w - m - 55 : m, h / 2 - 85, 55, 170);
      x.beginPath(); x.arc(px + d * 110, h / 2, 9, 0, 7); x.fill(); x.beginPath(); x.arc(px + d * 110, h / 2, 86, d > 0 ? -0.93 : Math.PI - 0.93, d > 0 ? 0.93 : Math.PI + 0.93); x.stroke();
      for (const cy of [m, h - m]) { x.beginPath(); x.arc(px, cy, 16, 0, 7); x.stroke(); }
    }
  });
}

export function town({ seed = 8, tick = [] } = {}) {
  const g = new THREE.Group(), R = rng(seed), { a, b } = ISLAND, o = new THREE.Object3D();
  const PW = 124, PH = 78, GX = 128, GZ = 82;                         // pitch size and grid step (a 4-stud gap of turf)
  // mown turf under everything: the island ellipse with the stadium's plaza ring cut out
  const turfTex = cv(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#2a7f49' : '#339a58'; x.fillRect(i * 32, 0, 33, h); } });
  turfTex.repeat.set(a / 16, 1);
  const shape = new THREE.Shape(); for (let i = 0; i <= 128; i++) { const th = i / 128 * Math.PI * 2, px = Math.cos(th) * a * 0.995, pz = Math.sin(th) * b * 0.995; i ? shape.lineTo(px, -pz) : shape.moveTo(px, -pz); }
  const hole = new THREE.Path(); racetrack(23, 240).forEach((p, i) => (i ? hole.lineTo(p.x, -p.z) : hole.moveTo(p.x, -p.z))); shape.holes.push(hole);
  const geo = new THREE.ShapeGeometry(shape); { const pos = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 16 / 8, pos.getY(i) / 16 / 8); }
  const turf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.95 })); turf.rotation.x = -Math.PI / 2; turf.position.y = -0.05; turf.receiveShadow = true; g.add(turf);
  turfTex.repeat.set(1, 1);

  // which pitches: the giant front one first, then a grid of regulation ones
  const GIANT = { x: 0, z: 238, w: 232, h: 146 };                    // centre circle on the referee
  const pitches = [{ ...GIANT, giant: true }];
  const ox = -Math.floor(a / GX) * GX, oz = -Math.floor(b / GZ) * GZ + 0.5 * GZ;
  for (let z = oz; z < b; z += GZ) for (let x = ox; x < a; x += GX) {
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [x + sx * PW / 2, z + sz * PH / 2]);
    if (corners.some(([cx, cz]) => (cx / a) ** 2 + (cz / b) ** 2 > 0.94 ** 2)) continue;       // stay on the island
    if (corners.some(([cx, cz]) => inStadium(cx, cz, 26)) || inStadium(x, z, 26)) continue;     // not on the stadium
    if (Math.abs(x - GIANT.x) < (GIANT.w + PW) / 2 + 2 && Math.abs(z - GIANT.z) < (GIANT.h + PH) / 2 + 2) continue;
    pitches.push({ x, z, w: PW, h: PH });
  }
  const tex = pitchTex(), N = pitches.length;
  function pitchTex() { return pitchTexture(14); }
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, N); pm.receiveShadow = true;
  const goalGeo = (() => { const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z); return mergeGeometries([bx(0.3, 2.5, 0.3, 0, 1.25, -3.6), bx(0.3, 2.5, 0.3, 0, 1.25, 3.6), bx(0.3, 0.3, 7.5, 0, 2.5, 0), bx(2.2, 0.15, 7.2, -1.1, 0.07, 0), bx(0.12, 2.4, 7.0, -2.2, 1.2, 0)]); })();
  const goals = new THREE.InstancedMesh(goalGeo, toonMat(0xffffff, 0.4), N * 2); let ng = 0;
  pitches.forEach((p, i) => {
    o.position.set(p.x, 0.15, p.z); o.rotation.set(0, 0, 0); o.scale.set(p.w, 1, p.h); o.updateMatrix(); pm.setMatrixAt(i, o.matrix);
    for (const s of [-1, 1]) { o.position.set(p.x + s * (p.w / 2 - 18 * (p.w / 1024) * 1) * 1, 0.15, p.z); o.position.x = p.x + s * (p.w / 2 - 0.018 * p.w); o.rotation.set(0, s > 0 ? Math.PI : 0, 0); o.scale.setScalar(p.giant ? 1.9 : 1.2); o.updateMatrix(); goals.setMatrixAt(ng++, o.matrix); }
  });
  pm.instanceMatrix.needsUpdate = true; goals.count = ng; goals.instanceMatrix.needsUpdate = true; goals.castShadow = true; g.add(pm, goals);

  // tiny players running about (two teams per pitch), only readable in the wide shots
  const PER = 8, NPL = (N - 1) * PER + 22, body = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 2.6, 1.0), toonMat(0xffffff, 0.8, { surface: 'fabric' }), NPL), head = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), toonMat(0xf2c59b, 0.7), NPL), pl = [];
  const kits = [0xe23b3b, 0x2c62d0, 0xf2c21a, 0xffffff, 0x1f9e57, 0xf08a24, 0x7ec8ff, 0x222222];
  pitches.forEach((p, i) => { const n = p.giant ? 22 : PER; for (let k = 0; k < n; k++) { pl.push({ p, hx: (R() - 0.5) * p.w * 0.8, hz: (R() - 0.5) * p.h * 0.8, ax: 6 + R() * 16, az: 4 + R() * 10, ph: R() * 6.283, sp: 0.5 + R() * 0.7 }); body.setColorAt(pl.length - 1, new THREE.Color(kits[(i * 3 + (k % 2) * 3 + (k % 5)) % kits.length])); head.setColorAt(pl.length - 1, new THREE.Color([0xf2c59b, 0xe0a878, 0xb07a4a, 0x8a5a36][k % 4])); } });
  const updP = (t) => {
    for (let q = 0; q < pl.length; q++) {
      const w = pl[q], gx = Math.sin(t * w.sp + w.ph), gz = Math.cos(t * w.sp * 0.8 + w.ph * 1.3), bob = Math.abs(Math.sin(t * 7 + w.ph)) * 0.35;
      o.position.set(w.p.x + w.hx + gx * w.ax, 1.6 + bob, w.p.z + w.hz + gz * w.az); o.rotation.set(0, Math.atan2(Math.cos(t * w.sp + w.ph) * w.sp * w.ax, -Math.sin(t * w.sp * 0.8 + w.ph * 1.3) * w.sp * 0.8 * w.az), 0); o.scale.set(1, 1, 1); o.updateMatrix(); body.setMatrixAt(q, o.matrix);
      o.position.y += 2.0; o.updateMatrix(); head.setMatrixAt(q, o.matrix);
    }
    body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
  };
  updP(0); body.frustumCulled = head.frustumCulled = false; body.count = head.count = pl.length; g.add(body, head); tick.push({ userData: { tick: updP } });
  g.userData.pitches = pitches;
  return g;
}
