/**
 * The shape of the sleeping giant in world studs: the height of his skin (and trousers) at (x, z) and where his face is.
 * Computed from the real posed mesh, so houses, villagers and cameras sit exactly on him (browser and node alike).
 */
import * as THREE from 'three';
import { realGiant, GIANT_SCALE, GIANT_BACK } from './props_giant.js';
import { GIANT } from '../assets/giant_data.js';

/** rest-frame point of the model (y up, z front) → world, lying on his back */
export const onGiant = (x, y, z) => [x * GIANT_SCALE, (GIANT_BACK + z) * GIANT_SCALE, -y * GIANT_SCALE];

/** the two ways he rests: asleep on his back, or sitting up (in the river); `lap` keeps only what is below his waist */
export const POSES = { lie: {}, sit: { sit: 1, lel: -0.35, rel: -0.35, lsz: 0.3, rsz: 0.3, lsx: 0.25, rsx: 0.25 } };
const CELL = 2, X0 = -160, Z0 = -200, NX = 161, NZ = 201;
const grids = {};
function build(pose) {
  const lap = pose === 'sit', g = realGiant({ keys: [[-5, POSES[pose]]] }), H = new Float32Array(NX * NZ).fill(-Infinity), v = new THREE.Vector3();
  g.userData.tick(0.9); g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isSkinnedMesh || o.geometry.attributes.position.count > 100000) return;      // not the hair
    o.skeleton.update();
    const pos = o.geometry.attributes.position, idx = o.geometry.index.array, W = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); W.set([v.x, v.y, v.z], i * 3); }
    const rest = o.geometry.attributes.position, hip = 0.9;
    for (let t = 0; t < idx.length; t += 3) {   // rasterise the triangle's top into the grid
      if (lap && (rest.getY(idx[t]) > hip || Math.abs(rest.getX(idx[t])) > 3)) continue;
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ax = W[a], az = W[a + 2], bx = W[b], bz = W[b + 2], cx = W[c], cz = W[c + 2];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - X0) / CELL)), i1 = Math.min(NX - 1, Math.ceil((Math.max(ax, bx, cx) - X0) / CELL));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(az, bz, cz) - Z0) / CELL));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const x = X0 + i * CELL, z = Z0 + j * CELL, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, s = 1 - u - w;
        if (u < -0.02 || w < -0.02 || s < -0.02) continue;
        const y = u * W[a + 1] + w * W[b + 1] + s * W[c + 1], k = i * NZ + j;
        if (y > H[k]) H[k] = y;
      }
    }
  });
  return H;
}

/** height of the top of him at world (x, z), or −Infinity beside him */
export function bodyTop(x, z, pose = 'lie') {
  const grid = (grids[pose] ||= build(pose));
  const fx = (x - X0) / CELL, fz = (z - Z0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return -Infinity;
  const q = [grid[i * NZ + j], grid[(i + 1) * NZ + j], grid[i * NZ + j + 1], grid[(i + 1) * NZ + j + 1]];
  if (q.some((y) => y === -Infinity)) return Math.max(...q);
  const u = fx - i, w = fz - j;
  return (q[0] * (1 - u) + q[1] * u) * (1 - w) + (q[2] * (1 - u) + q[3] * u) * w;
}

const HEAD_REST = new THREE.Vector3(...GIANT.joints.find((j) => j.name === 'head').pos), posed = {};
/** world position of a point of his face given in the model's rest frame (the head turns and is drawn bigger) */
export function headPoint(x, y, z, pose = 'lie') {
  const g = (posed[pose] ||= (() => { const q = realGiant({ keys: [[-5, POSES[pose]]] }); q.userData.tick(0.9); q.updateMatrixWorld(true); return q; })());
  return g.userData.bones.head.localToWorld(new THREE.Vector3(x, y, z).sub(HEAD_REST)).toArray();
}
