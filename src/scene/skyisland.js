/**
 * SKY ISLAND (v5) – the Sky League hook: ONE floating island among heavenly clouds.
 *   skyrock.js     deep craggy brown underside (strata, stalactites, roots, boulders, crystals, waterfalls) + 3D cumulus
 *   skystadium.js  the racetrack stadium in the middle: facade, stands full of fans with faces, masts, the 32 pitches in
 *                  an 8 × 4 grid separated by grass-topped walls, each with its giant national flag
 *   skytown.js     the city round it: streets, blocks with windows, houses, parks, cars, the referee's front plaza
 * Front (the open edge, "out") faces +z; the referee waits on the plaza at z ≈ 235.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { rng } from '../core/spring.js';
import { floatBall } from './skycity.js';
import { ISLAND } from './skyleague_layout.js';
import { islandRock, cumulus } from './skyrock.js';
import { stadium } from './skystadium.js';
import { town } from './skytown.js';

const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };

export function skyIsland({ seed = 21, tick = [], cfg = { ballsFrom: Infinity } } = {}) {
  const g = new THREE.Group(), R = rng(seed), { a, b } = ISLAND;
  g.add(islandRock({ a, b, depth: 340, seed: 5 }));
  g.add(town({ seed: 8, tick }));
  const st = stadium({ tick }); g.add(st); g.userData.plots = st.userData.plots;
  // an endless sheet of soft stratus far below (no void under the island)
  const sheet = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 512); for (let k = 0; k < 80; k++) { const px = Math.random() * 512, py = Math.random() * 512, r = 30 + Math.random() * 80, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(244,249,255,0.3)'); gr.addColorStop(1, 'rgba(244,249,255,0)'); x.fillStyle = gr; x.fillRect(px - r, py - r, 2 * r, 2 * r); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(5200, 48), new THREE.MeshBasicMaterial({ map: sheet, fog: true, transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = -470; g.add(floor);
  // far below, very far: the ground, glimpsed through the gaps of the cloud sheet
  const land = (() => { // a CITY seen from very high up: street grid, blocks, parks, a river, lit windows
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#6d6f78'; x.fillRect(0, 0, 1024, 1024);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pal = ['#d9cdb4', '#c9b79a', '#b8bcc6', '#c97b5a', '#e6dccb', '#9aa2b4', '#d8b48a', '#8f96a6'];
    for (let by = 0; by < 1024; by += 64) for (let bx = 0; bx < 1024; bx += 64) {
      const w = 64, big = r() < 0.12;
      if (r() < 0.1) { x.fillStyle = '#4f9a52'; x.fillRect(bx + 5, by + 5, w - 10, w - 10); for (let k = 0; k < 14; k++) { x.fillStyle = '#2f7a3c'; x.beginPath(); x.arc(bx + 10 + r() * 44, by + 10 + r() * 44, 4 + r() * 3, 0, 7); x.fill(); } continue; }
      for (let q = 0; q < 4; q++) { const ix = bx + 6 + (q % 2) * 28, iy = by + 6 + (q >> 1) * 28; x.fillStyle = pal[Math.floor(r() * pal.length)]; x.fillRect(ix, iy, 24, 24); x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(ix + 24, iy + 3, 3, 24); x.fillRect(ix + 3, iy + 24, 24, 3); if (big) { x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(ix + 7, iy + 7, 10, 10); } if (r() < 0.35) { x.fillStyle = '#ffd98a'; x.fillRect(ix + 4 + r() * 12, iy + 4 + r() * 12, 3, 3); } }
    }
    x.strokeStyle = 'rgba(255,230,150,0.55)'; x.lineWidth = 2; for (let k = 0; k < 1024; k += 64) { x.beginPath(); x.moveTo(k + 32, 0); x.lineTo(k + 32, 1024); x.moveTo(0, k + 32); x.lineTo(1024, k + 32); x.stroke(); }
    x.strokeStyle = '#3c78b8'; x.lineWidth = 34; x.lineCap = 'round'; x.beginPath(); x.moveTo(-20, 700); x.bezierCurveTo(250, 560, 420, 880, 700, 640); x.bezierCurveTo(850, 520, 950, 640, 1050, 560); x.stroke(); x.strokeStyle = '#6aa9e0'; x.lineWidth = 22; x.stroke();
    x.fillStyle = '#e8dcc0'; x.fillRect(0, 300, 1024, 18); x.fillStyle = '#d9d2c0'; x.fillRect(380, 0, 18, 1024);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(9000, 48), new THREE.MeshBasicMaterial({ map: land, color: 0xdcebff, fog: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1900; g.add(ground);
  // balls that have been kicked out: they tumble down for ever (looping), all round and far beyond the rim
  const NB = 260, ballTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#16181f'; for (let k = 0; k < 9; k++) { x.beginPath(); const px = (k % 5) * 26 + (k > 4 ? 13 : 0), py = k > 4 ? 44 : 18; for (let q = 0; q < 5; q++) { const an = q * 1.2566 + 0.3; x[q ? 'lineTo' : 'moveTo'](px + Math.cos(an) * 9, py + Math.sin(an) * 9); } x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.5 }), NB), bo = new THREE.Object3D(), fb = [];
  for (let i = 0; i < NB; i++) { const front = i < 130, an = front ? Math.PI / 2 + (R() - 0.5) * 1.8 : R() * 6.283, d = front ? 1.01 + R() * 0.35 : 1.02 + R() * R() * 1.6; fb.push({ x: Math.cos(an) * a * d, z: Math.sin(an) * b * d, sp: 80 + R() * 70, dl: R() * 1.8, ph: 0, r: 4 + R() * 6, sx: (R() - 0.5) * 3, sy: (R() - 0.5) * 3, ox: (R() - 0.5) * 8, oz: (R() - 0.5) * 8 }); }
  const updB = (t) => { for (let i = 0; i < NB; i++) { const f = fb[i], tau = t - cfg.ballsFrom - f.dl; if (tau < 0) { bo.position.set(0, -9000, 0); bo.scale.setScalar(0.001); bo.updateMatrix(); balls.setMatrixAt(i, bo.matrix); continue; } const y = 25 - ((f.sp * tau) % 1500); bo.position.set(f.x + Math.sin(t * 0.7 + f.ph) * f.ox, y, f.z + Math.cos(t * 0.6 + f.ph) * f.oz); bo.rotation.set(tau * f.sx, tau * f.sy, 0); bo.scale.setScalar(f.r); bo.updateMatrix(); balls.setMatrixAt(i, bo.matrix); } balls.instanceMatrix.needsUpdate = true; };
  updB(0); balls.frustumCulled = false; g.add(balls); tick.push({ userData: { tick: updB } });
  // heavenly clouds: a dense sea below, big towers round the horizon, banks hugging the rock
  for (let i = 0; i < 48; i++) { const an = R() * 6.28, d = 0.1 + R() * 2.8; place(g, cumulus({ size: 60 + R() * 80, seed: 100 + i, flat: R() < 0.35 ? 1 : 0 }), Math.cos(an) * a * d, -440 + R() * 90, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 22; i++) { const an = (i / 22) * 6.28 + R() * 0.2, d = 1.55 + R() * 1.1; place(g, cumulus({ size: 90 + R() * 90, seed: 300 + i }), Math.cos(an) * a * d, -300 + R() * 240, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 22; i++) { const an = (i / 22) * 6.28 + R() * 0.2, d = 1.12 + R() * 0.2; place(g, cumulus({ size: 60 + R() * 50, seed: 500 + i }), Math.cos(an) * a * d, -320 + R() * 130, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 5; i++) { const f = P.birdFlock({ count: 11, radius: 40 + i * 9, speed: 0.06 + i * 0.012, seed: i + 3 }); place(g, f, (R() - 0.5) * 500, 90 + R() * 80, (R() - 0.5) * 400); }
  for (let i = 0; i < 14; i++) { const an = R() * 6.28, d = 0.3 + R() * 0.9, bl = floatBall(2 + R() * 1.8, i, { amp: 1.6 + R() * 2, speed: 0.3 + R() * 0.4 }); place(g, bl, Math.cos(an) * a * d, 90 + R() * 140, Math.sin(an) * b * d, R() * 6); tick.push(bl); }
  return g;
}
