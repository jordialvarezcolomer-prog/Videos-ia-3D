/**
 * SKY CITY KIT – shared materials and the floating ball used by the field city (fieldcity.js) and the sets.
 *   towerMat   window-grid facade material shared by every podium (one canvas per palette entry, not per building)
 *   floatBall  a ball that hovers, bobs and turns (balls never rest in the sky)
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import * as P from './props.js';
import { rng } from '../core/spring.js';

const matCache = new Map();
/** window-grid material shared by every tower of one palette entry */
export function towerMat([base, glass, lit = '#ffe9b0']) {
  const key = base + glass + lit; if (matCache.has(key)) return matCache.get(key);
  const c = hiCanvas(64, 128); const x = c.getContext('2d'), R = rng(base.length * 31 + glass.charCodeAt(2));
  x.fillStyle = base; x.fillRect(0, 0, 64, 128);
  for (let r = 0; r < 11; r++) for (let k = 0; k < 4; k++) {
    const on = R() < 0.18; x.fillStyle = on ? lit : glass; x.fillRect(5 + k * 15, 6 + r * 11.2, 11, 7.4);
    x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(5 + k * 15, 6 + r * 11.2, 11, 1.6);       // sky glint on the pane
  }
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 123, 64, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.25, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 });
  matCache.set(key, m); return m;
}
/** a ball that floats: bobs, drifts a little and turns slowly (a ball never rests in the sky) */
export function floatBall(r = 1.2, seed = 1, { amp = 0.9, speed = 0.5, gold = false } = {}) {
  const b = gold ? P.goldenBall({ r }) : P.soccerBall({ r }), R = rng(seed * 13 + 5), ph = R() * 6.28, sp = speed * (0.7 + R() * 0.6), axis = [R() - 0.5, R(), R() - 0.5];
  const g = new THREE.Group(); g.add(b); b.position.y = 0;
  g.userData.tick = (t) => { g.position.y = (g.userData.y0 ?? (g.userData.y0 = g.position.y)) + Math.sin(t * sp + ph) * amp; g.position.x += Math.cos(t * sp * 0.7 + ph) * 0.002 * amp; b.rotation.set(t * 0.25 * axis[0], t * 0.35 * (axis[1] + 0.3), t * 0.2 * axis[2]); };
  return g;
}
