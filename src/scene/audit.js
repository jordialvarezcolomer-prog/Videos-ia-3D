/**
 * GEOMETRY AUDIT – automatic check of a set (run it after touching an environment or a prop).
 * ---------------------------------------------------------------------------
 *  - overlaps : two solid set pieces whose bounding boxes interpenetrate (clipping), sampled at
 *               several times so bobbing/floating pieces are checked along their motion
 *  - ropes    : rope samples that pass inside a solid piece (a rope through a building)
 *  - floating : interior furniture whose lowest point is not on the floor (|min y − ground| > tol)
 *  - zfight   : coplanar flat surfaces sharing area (same height within 0.005)
 * Ground planes, grass, roads, clouds, crowds and anything larger than `maxSize` are ignored.
 */
import * as THREE from 'three';

const flat = (b) => b.max.y - b.min.y < 0.06;
const size = (b) => b.getSize(new THREE.Vector3());
const meshBoxes = (o) => { const out = []; o.traverse((m) => { if ((m.isMesh || m.isInstancedMesh) && m.visible && !m.userData.hollow) { const b = new THREE.Box3().setFromObject(m, true); if (!b.isEmpty() && size(b).length() > 0.05) out.push(b.expandByScalar(-0.1)); } }); return out; };

export function auditEnvironment(env, { times = [0, 3.1, 7.7], maxSize = 160, interior = null, tol = 0.03 } = {}) {
  const pieces = env.group.children.filter((o) => o.visible && !o.isLight && !o.userData.groundCover && !o.userData.shell); // grass and room/trunk shells contain everything
  const kind = (o) => {
    let ropeLike = false, cloud = false; o.traverse((m) => { if (m.geometry?.type === 'TubeGeometry' && o.isMesh) ropeLike = true; if (m.material?.vertexColors && !o.userData.occluder) cloud = true; });
    if (o.isPoints) return 'fx';
    if (ropeLike) return 'rope';
    if (cloud) return 'cloud';
    return 'solid';
  };
  const report = { overlaps: [], ropes: [], floating: [], zfight: [] };
  const seen = new Set();
  const label = (o, i) => `${i}:${o.name || o.type}@${o.position.toArray().map((v) => v.toFixed(1)).join(',')}`;
  for (const t of times) {
    env.update?.(t);
    env.group.updateMatrixWorld(true);
    const solids = [], ropes = [], flats = [];
    pieces.forEach((o, i) => {
      const k = kind(o); if (k === 'fx' || k === 'cloud') return;
      const b = new THREE.Box3().setFromObject(o, true); if (b.isEmpty()) return;
      const s = size(b);
      if (k === 'rope') { ropes.push([o, i]); return; }
      if (flat(b)) { if (Math.max(s.x, s.z) < maxSize) flats.push([o, i, b]); return; }
      if (Math.max(s.x, s.z) > maxSize || s.y < 0.3 || o.userData.terrain) return; // terrain (hills) may merge
      if (o.userData.crowd) return;
      solids.push([o, i, b.clone().expandByScalar(-0.15)]); // 0.15 of grace: touching is fine, interpenetrating is not
    });
    for (let a = 0; a < solids.length; a++) for (let b = a + 1; b < solids.length; b++) {
      const [oa, ia, ba] = solids[a], [ob, ib, bb] = solids[b];
      if (!ba.intersectsBox(bb)) continue;
      const key = ia + '|' + ib; if (seen.has(key)) continue;
      // group boxes touch → compare the real parts (precise per-mesh boxes, 0.1 of grace)
      const ma = meshBoxes(oa), mb = meshBoxes(ob); let depth = 0;
      for (const x of ma) for (const y of mb) if (x.intersectsBox(y)) { const v = size(x.clone().intersect(y)); depth = Math.max(depth, Math.min(v.x, v.y, v.z)); }
      if (depth <= 0.12) continue; // resting contact (a house standing on a platform) is not clipping
      seen.add(key);
      report.overlaps.push({ a: label(oa, ia), b: label(ob, ib), t, depth: +depth.toFixed(2) });
    }
    const mb = new Map();
    for (const [r, ir] of ropes) {
      const pos = r.geometry.attributes.position, p = new THREE.Vector3(), p0 = new THREE.Vector3().fromBufferAttribute(pos, 0).applyMatrix4(r.matrixWorld), p1 = new THREE.Vector3().fromBufferAttribute(pos, pos.count - 1).applyMatrix4(r.matrixWorld);
      for (let k = 0; k < pos.count; k += 12) {
        p.fromBufferAttribute(pos, k).applyMatrix4(r.matrixWorld);
        if (p.distanceTo(p0) < 2.2 || p.distanceTo(p1) < 1.2) continue; // the knots at its own stake and ring
        const hit = solids.find(([o, , b]) => o !== r.userData.attachedTo && b.containsPoint(p) && (mb.get(o) || mb.set(o, meshBoxes(o)).get(o)).some((x) => x.containsPoint(p)));
        if (hit) { const key = 'r' + ir + '|' + hit[1]; if (!seen.has(key)) { seen.add(key); report.ropes.push({ rope: ir, through: label(hit[0], hit[1]), at: p.toArray().map((v) => +v.toFixed(1)), t }); } break; }
      }
    }
    for (let a = 0; a < flats.length; a++) for (let b = a + 1; b < flats.length; b++) {
      const [oa, ia, ba] = flats[a], [ob, ib, bb] = flats[b];
      if (Math.abs(ba.max.y - bb.max.y) > 0.005) continue;
      const i2 = ba.clone(); i2.min.y = bb.min.y = Math.min(ba.min.y, bb.min.y);
      if (!ba.intersectsBox(bb)) continue;
      const key = 'z' + ia + '|' + ib; if (seen.has(key)) continue; seen.add(key);
      report.zfight.push({ a: label(oa, ia), b: label(ob, ib), y: +ba.max.y.toFixed(3) });
    }
  }
  if (interior !== null) pieces.forEach((o, i) => {
    const b = new THREE.Box3().setFromObject(o, true); if (b.isEmpty() || flat(b)) return;
    if (o.position.y > interior + 0.5) return; // wall-hung (frames, boards, clocks)
    if (Math.abs(b.min.y - interior) > tol) report.floating.push({ piece: label(o, i), minY: +b.min.y.toFixed(3) });
  });
  return report;
}
