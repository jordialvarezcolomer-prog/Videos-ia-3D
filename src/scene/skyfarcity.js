/**
 * SKY FAR CITY – the metropolis far below the clouds, seen only in the look-down shot (visible between cityFrom and cityTo).
 * 3D: a street grid of blocks, mid-rise buildings, a dense downtown of skyscrapers (up to ~600 tall), parks and a river,
 * on a single ground plane; fog and the cloud sheet make it a distant, hazy but unmistakable city.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { rng } from '../core/spring.js';
import { towerMat } from './skycity.js';

const CELL = 200, N = 9;                                   // 18 × 18 blocks, 3600 studs across
const FAC = [['#8d98ad', '#1f3a66', '#ffe9b0'], ['#6f7c93', '#18305a', '#ffd88a'], ['#a89a85', '#2a4a72', '#ffe9b0'], ['#566379', '#12264a', '#ffd070'], ['#94806c', '#27425f', '#ffe9b0']];
const HS = [40, 70, 110, 170, 260, 380, 560];
const riverZ = (x) => 380 * Math.sin(x / 900) + 120;

export function farCity({ center = [0, -1900, 2650], cfg = { cityFrom: Infinity, cityTo: Infinity } } = {}) {
  const g = new THREE.Group(), R = rng(77);
  g.position.set(...center);
  // blocks
  const blocks = [];
  for (let j = -N; j < N; j++) for (let i = -N; i < N; i++) {
    const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, d = Math.hypot(x, z * 1.1) / 1000, k = R();
    const river = Math.abs(z - riverZ(x)) < 150;
    blocks.push({ x, z, d, k, river, park: !river && k < 0.07 + 0.08 * Math.min(1, d) });
  }
  // ground: asphalt, parks, river (one texture, no repeat)
  const S = 2048, c = hiCanvas(S); const x = c.getContext('2d'), u = S / (2 * N * CELL);
  x.fillStyle = '#3a3d46'; x.fillRect(0, 0, S, S);
  x.strokeStyle = 'rgba(255,225,140,0.35)'; x.lineWidth = 1.5; for (let k = -N; k <= N; k++) { const p = (k * CELL + N * CELL) * u; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, S); x.moveTo(0, p); x.lineTo(S, p); x.stroke(); }
  for (const b of blocks) { const px = (b.x - CELL / 2 + N * CELL) * u, pz = (b.z - CELL / 2 + N * CELL) * u, w = (CELL - 30) * u; if (b.park) { x.fillStyle = '#3f8f4a'; x.fillRect(px + 15 * u, pz + 15 * u, w, w); for (let q = 0; q < 24; q++) { x.fillStyle = '#2d7a3c'; x.beginPath(); x.arc(px + (15 + R() * (CELL - 30)) * u, pz + (15 + R() * (CELL - 30)) * u, 3 + R() * 3, 0, 7); x.fill(); } } else if (!b.river) { x.fillStyle = '#555963'; x.fillRect(px + 15 * u, pz + 15 * u, w, w); } }
  x.strokeStyle = '#2f6fae'; x.lineWidth = 230 * u; x.lineCap = 'round'; x.beginPath(); for (let X = -N * CELL; X <= N * CELL; X += 60) { const p = (X + N * CELL) * u, q = (riverZ(X) + N * CELL) * u; X === -N * CELL ? x.moveTo(p, q) : x.lineTo(p, q); } x.stroke();
  x.strokeStyle = '#5fa3dc'; x.lineWidth = 170 * u; x.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2 * N * CELL, 2 * N * CELL), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, fog: true })); ground.rotation.x = -Math.PI / 2; g.add(ground);
  const outer = new THREE.Mesh(new THREE.CircleGeometry(9000, 48), new THREE.MeshStandardMaterial({ color: 0x7f9672, roughness: 1, fog: true })); outer.rotation.x = -Math.PI / 2; outer.position.y = -10; g.add(outer);   // countryside round the city, melting into the haze
  // buildings: 4 per block, heights by distance from the downtown core
  const classes = HS.map((h) => FAC.map((f) => { const geo = new THREE.BoxGeometry(76, h, 76), uv = geo.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 3, uv.getY(q) * Math.max(1, Math.round(h / 60))); return { m: new THREE.InstancedMesh(geo, towerMat(f), blocks.length * 4), n: 0, h }; }));
  const o = new THREE.Object3D();
  for (const b of blocks) {
    if (b.park || b.river) continue;
    for (const [dx, dz] of [[-46, -46], [46, -46], [-46, 46], [46, 46]]) {
      const core = Math.exp(-((b.d / 0.55) ** 2)), r = R(), hi = Math.min(HS.length - 1, Math.floor(core * 6.2 * (0.35 + r) + r * 1.8));
      const T = classes[hi][Math.floor(R() * FAC.length)], j = (R() - 0.5) * 6;
      o.position.set(b.x + dx + j, T.h / 2, b.z + dz + j); o.rotation.set(0, 0, 0); o.scale.set(0.8 + R() * 0.25, 1, 0.8 + R() * 0.25); o.updateMatrix(); T.m.setMatrixAt(T.n++, o.matrix);
    }
  }
  for (const cl of classes.flat()) { cl.m.count = cl.n; cl.m.instanceMatrix.needsUpdate = true; cl.m.frustumCulled = false; g.add(cl.m); }
  // the tallest towers get a lit crown and an antenna, so the skyline reads
  const crown = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe9b0, emissiveIntensity: 1.2, fog: true });
  for (let q = 0; q < 14; q++) { const a = R() * 6.283, d = R() * 350, h = 560 + 80 * R(); const ant = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 90, 6), crown); ant.position.set(Math.cos(a) * d - 46, h + 45, Math.sin(a) * d - 46); g.add(ant); }
  g.visible = false;
  g.userData.tick = (t) => { g.visible = t >= cfg.cityFrom && t < cfg.cityTo; };
  return g;
}
