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

export function skyIsland({ seed = 21, tick = [] } = {}) {
  const g = new THREE.Group(), R = rng(seed), { a, b } = ISLAND;
  g.add(islandRock({ a, b, depth: 340, seed: 5 }));
  g.add(town({ seed: 8, tick }));
  const st = stadium({ tick }); g.add(st); g.userData.plots = st.userData.plots;
  // an endless sheet of soft stratus far below (no void under the island)
  const sheet = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#9cc4f0'; x.fillRect(0, 0, 512, 512); for (let k = 0; k < 260; k++) { const px = Math.random() * 512, py = Math.random() * 512, r = 20 + Math.random() * 60, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(px - r, py - r, 2 * r, 2 * r); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(5200, 48), new THREE.MeshBasicMaterial({ map: sheet, fog: true })); floor.rotation.x = -Math.PI / 2; floor.position.y = -470; g.add(floor);
  // heavenly clouds: a dense sea below, big towers round the horizon, banks hugging the rock
  for (let i = 0; i < 90; i++) { const an = R() * 6.28, d = 0.1 + R() * 2.6; place(g, cumulus({ size: 60 + R() * 80, seed: 100 + i, flat: R() < 0.35 ? 1 : 0 }), Math.cos(an) * a * d, -440 + R() * 90, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 22; i++) { const an = (i / 22) * 6.28 + R() * 0.2, d = 1.55 + R() * 1.1; place(g, cumulus({ size: 90 + R() * 90, seed: 300 + i }), Math.cos(an) * a * d, -300 + R() * 240, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 22; i++) { const an = (i / 22) * 6.28 + R() * 0.2, d = 1.12 + R() * 0.2; place(g, cumulus({ size: 60 + R() * 50, seed: 500 + i }), Math.cos(an) * a * d, -320 + R() * 130, Math.sin(an) * b * d, R() * 6); }
  for (let i = 0; i < 5; i++) { const f = P.birdFlock({ count: 11, radius: 40 + i * 9, speed: 0.06 + i * 0.012, seed: i + 3 }); place(g, f, (R() - 0.5) * 500, 90 + R() * 80, (R() - 0.5) * 400); }
  for (let i = 0; i < 14; i++) { const an = R() * 6.28, d = 0.3 + R() * 0.9, bl = floatBall(2 + R() * 1.8, i, { amp: 1.6 + R() * 2, speed: 0.3 + R() * 0.4 }); place(g, bl, Math.cos(an) * a * d, 90 + R() * 140, Math.sin(an) * b * d, R() * 6); tick.push(bl); }
  return g;
}
