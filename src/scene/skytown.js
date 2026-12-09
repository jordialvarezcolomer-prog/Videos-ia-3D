/**
 * SKY TOWN – the city of the Sky League island (v5): an unmistakable urban fabric round the stadium.
 * 34-stud cells on a street grid (asphalt with lane dashes, sidewalks), mid-rise blocks with windows (5 heights × 3 facades),
 * clusters of houses with terracotta roofs, parks with trees, a front plaza kept clear for the referee, cars driving the streets.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { towerMat } from './skycity.js';
import { ISLAND, inStadium } from './skyleague_layout.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export function town({ seed = 8, tick = [] } = {}) {
  const g = new THREE.Group(), R = rng(seed), { a, b, cell } = ISLAND, o = new THREE.Object3D();
  // asphalt with lane dashes centred on the cell edges (repeat counts are odd, see ISLAND)
  const asphalt = cv(128, 128, (x, w, h) => {
    x.fillStyle = '#55545a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    x.fillStyle = '#f2e9b8'; for (let k = 0; k < 4; k++) { x.fillRect(k * 32 + 6, 0, 16, 3); x.fillRect(0, k * 32 + 6, 3, 16); x.fillRect(w - 3, k * 32 + 6, 3, 16); x.fillRect(k * 32 + 6, h - 3, 16, 3); }
  });
  asphalt.repeat.set(2 * a / cell, 2 * b / cell);
  const road = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.scale.set(a * 0.985, b * 0.985, 1); road.position.y = -0.3; road.receiveShadow = true; g.add(road);
  // the outer park ring
  const lawn = cv(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#4fb35c' : '#5cc268'; x.fillRect(i * 32, 0, 33, h); } }); lawn.repeat.set(30, 26);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96, 1), new THREE.MeshStandardMaterial({ map: lawn, roughness: 0.95 })); ring.rotation.x = -Math.PI / 2; ring.scale.set(a * 0.985, b * 0.985, 1); ring.position.y = -0.05; ring.receiveShadow = true; g.add(ring);
  // the front plaza: cream paving, a ring inlay, planters (the referee's stage)
  const plazaTex = cv(256, 256, (x, w, h) => { x.fillStyle = '#efe6d0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(150,130,100,0.35)'; x.lineWidth = 2; for (let k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, h); x.moveTo(0, k * 32); x.lineTo(w, k * 32); x.stroke(); } });
  plazaTex.repeat.set(6, 6.5);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(160, 170), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.9 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.12, 238); plaza.receiveShadow = true; g.add(plaza);
  const inlay = new THREE.Mesh(new THREE.RingGeometry(27, 31, 48), new THREE.MeshStandardMaterial({ color: 0x2c7a48, roughness: 0.9 })); inlay.rotation.x = -Math.PI / 2; inlay.position.set(0, 0.16, 238); g.add(inlay);
  // lay out the cells
  const cells = [], span = Math.ceil(a / cell) + 1;
  for (let j = -span; j <= span; j++) for (let i = -span; i <= span; i++) {
    const x = i * cell, z = j * cell, e = (x / a) ** 2 + (z / b) ** 2;
    if (e > 0.78 ** 2) continue;                                   // leave the park ring
    if (inStadium(x, z, 52)) continue;                              // stadium + its plaza ring + a street
    if (Math.abs(x) < 78 && z > 150) continue;                      // the front plaza (the referee's)
    if (i === 0 || j === 0) { if (R() < 0.7) continue; }            // two avenues cross the town
    cells.push({ x, z, k: R(), e });
  }
  const walk = new THREE.InstancedMesh(new THREE.BoxGeometry(cell - 8, 0.5, cell - 8), new THREE.MeshStandardMaterial({ color: 0xe6dfcd, roughness: 0.9 }), cells.length), park = new THREE.InstancedMesh(new THREE.BoxGeometry(cell - 8, 0.5, cell - 8), new THREE.MeshStandardMaterial({ color: 0x5cbb62, roughness: 0.95 }), cells.length);
  let nw = 0, np = 0;
  const heights = [10, 14, 18, 23, 28], facades = [['#efe4cc', '#5f86a8', '#ffd88a'], ['#e3d3c0', '#6a8fb0', '#ffe9b0'], ['#f1e8dc', '#7c9ab4', '#ffd070'], ['#cfd6e4', '#4d6f9a', '#ffe08a']];
  const towers = heights.map((h) => facades.map((f) => { const geo = new THREE.BoxGeometry(22, h, 22), uv = geo.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 3, uv.getY(q) * Math.round(h / 5)); return { m: new THREE.InstancedMesh(geo, towerMat(f), cells.length), n: 0, h }; }));
  const roofGeo = new THREE.BoxGeometry(23, 1, 23), roofs = new THREE.InstancedMesh(roofGeo, toonMat(0x8a8f9a, 0.8), cells.length); let nr = 0;
  const houseGeo = new THREE.BoxGeometry(7.5, 5, 8.5), roofP = new THREE.ConeGeometry(6.4, 3.6, 4); roofP.rotateY(Math.PI / 4); roofP.scale(1, 1, 1.12);
  const houses = new THREE.InstancedMesh(houseGeo, toonMat(0xffffff, 0.85, { surface: 'plaster' }), cells.length * 4), hroof = new THREE.InstancedMesh(roofP, toonMat(0xc4573a, 0.8), cells.length * 4); let nh = 0;
  const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 3, 6), crownG = new THREE.IcosahedronGeometry(2.3, 1), trunks = new THREE.InstancedMesh(trunkG, toonMat(0x8a5a36, 0.9), 1600), crowns = new THREE.InstancedMesh(crownG, toonMat(0xffffff, 0.8), 1600); let nt = 0;
  const tree = (x, z, s = 1) => { if (nt >= 1600) return; o.position.set(x, 1.5 * s, z); o.rotation.set(0, 0, 0); o.scale.setScalar(s); o.updateMatrix(); trunks.setMatrixAt(nt, o.matrix); o.position.y = 4.4 * s; o.updateMatrix(); crowns.setMatrixAt(nt, o.matrix); crowns.setColorAt(nt, new THREE.Color([0x3fae55, 0x56c46a, 0x2f9a52, 0x6fcf6e][Math.floor(R() * 4)])); nt++; };
  // football pitches: the whole precinct is fields (turf stripes, lines, goals, a little stand)
  const pitchTex = cv(256, 170, (x, w, h) => { for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#2e8b57' : '#3cb371'; x.fillRect(i * w / 10, 0, w / 10 + 1, h); } x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(8, 8, w - 16, h - 16); x.beginPath(); x.moveTo(w / 2, 8); x.lineTo(w / 2, h - 8); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 22, 0, 7); x.stroke(); x.strokeRect(8, h / 2 - 34, 36, 68); x.strokeRect(w - 44, h / 2 - 34, 36, 68); x.strokeRect(8, h / 2 - 16, 14, 32); x.strokeRect(w - 22, h / 2 - 16, 14, 32); });
  const pitches = new THREE.InstancedMesh(new THREE.PlaneGeometry(25, 16.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.92 }), cells.length); let npi = 0;
  const goalGeo = (() => { const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z); return mergeGeometries([bx(0.25, 2.2, 0.25, 0, 1.1, -2.6), bx(0.25, 2.2, 0.25, 0, 1.1, 2.6), bx(0.25, 0.25, 5.4, 0, 2.2, 0), bx(1.6, 0.12, 5.2, -0.8, 0.06, 0)]); })();
  const goals = new THREE.InstancedMesh(goalGeo, toonMat(0xffffff, 0.4), cells.length * 2), standGeo = new THREE.BoxGeometry(22, 1.6, 2.2), stands = new THREE.InstancedMesh(standGeo, toonMat(0xcfd3dc, 0.85), cells.length), flagsPole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 5), toonMat(0xffffff, 0.5), cells.length * 2); let ng = 0, nst = 0, nfp = 0;
  const pastel = [0xf3e3c3, 0xf2c9b0, 0xd8e6f0, 0xf4d8e0, 0xe8efc8, 0xffe9a8];
  for (const c of cells) {
    const outer = c.e > 0.5 ? 1 : 0;
    o.scale.set(1, 1, 1); o.rotation.set(0, 0, 0);
    if (c.k < 0.07) {                                     // park
      o.position.set(c.x, 0.3, c.z); o.updateMatrix(); park.setMatrixAt(np++, o.matrix);
      for (let q = 0; q < 7; q++) tree(c.x + (R() - 0.5) * (cell - 12), c.z + (R() - 0.5) * (cell - 12), 0.9 + R() * 0.8);
      continue;
    }
    o.position.set(c.x, 0.3, c.z); o.updateMatrix(); walk.setMatrixAt(nw++, o.matrix);
    if (c.k >= 0.3) {                                     // a football pitch (the precinct is all fields)
      const yaw = R() < 0.5 ? 0 : Math.PI / 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
      o.position.set(c.x, 0.58, c.z); o.rotation.set(0, yaw, 0); o.updateMatrix(); pitches.setMatrixAt(npi++, o.matrix);
      for (const sgn of [-1, 1]) { o.position.set(c.x + cy * sgn * 12.3, 0.55, c.z - sy * sgn * 12.3); o.rotation.set(0, yaw + (sgn > 0 ? Math.PI : 0), 0); o.updateMatrix(); goals.setMatrixAt(ng++, o.matrix); }
      o.position.set(c.x - sy * 10.6, 1.35, c.z - cy * 10.6); o.rotation.set(0, yaw, 0); o.updateMatrix(); stands.setMatrixAt(nst++, o.matrix);
      for (const sgn of [-1, 1]) { o.position.set(c.x + cy * sgn * 12 + sy * 9.5, 4, c.z - sy * sgn * 12 + cy * 9.5); o.rotation.set(0, 0, 0); o.updateMatrix(); flagsPole.setMatrixAt(nfp++, o.matrix); }
    } else if (c.k < 0.15) {                              // houses
      for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { const yaw = (R() < 0.5 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.1; o.position.set(c.x + dx, 3, c.z + dz); o.rotation.set(0, yaw, 0); o.updateMatrix(); houses.setMatrixAt(nh, o.matrix); houses.setColorAt(nh, new THREE.Color(pastel[Math.floor(R() * pastel.length)])); o.position.y = 5 + 1.8; o.updateMatrix(); hroof.setMatrixAt(nh, o.matrix); nh++; }
      tree(c.x, c.z, 1);
    } else {                                              // clubhouse towers, taller near the stadium
      const hi = Math.min(4, Math.max(0, Math.floor((1 - c.e) * 4.2 + R() * 2 - 1))), f = Math.floor(R() * 4), T = towers[hi][f];
      o.position.set(c.x, T.h / 2 + 0.5, c.z); o.rotation.set(0, (Math.floor(R() * 4)) * Math.PI / 2, 0); o.updateMatrix(); T.m.setMatrixAt(T.n++, o.matrix);
      o.position.y = T.h + 1; o.rotation.set(0, 0, 0); o.updateMatrix(); roofs.setMatrixAt(nr++, o.matrix);
    }
  }
  // trees along the park ring
  for (let q = 0; q < 300; q++) { const th = R() * 6.283, r = 0.88 + R() * 0.09; tree(Math.cos(th) * a * r, Math.sin(th) * b * r, 0.9 + R() * 0.9); }
  // trees along the plaza
  for (const s of [-1, 1]) for (let q = 0; q < 6; q++) tree(s * 84, 160 + q * 18, 1.1);
  const fin = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; g.add(m); };
  fin(walk, nw); fin(park, np); fin(pitches, npi); fin(goals, ng); fin(stands, nst); fin(flagsPole, nfp); fin(roofs, nr); fin(houses, nh); fin(hroof, nh); fin(trunks, nt); fin(crowns, nt); towers.flat().forEach((t) => fin(t.m, t.n));
  // cars on the avenues and ring
  const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 2, 2.4), toonMat(0xffffff, 0.5, { surface: 'plastic' }), 110), lanes = [];
  for (let q = 0; q < 110; q++) { const alongX = q % 2 === 0, line = (Math.floor(R() * 9) - 4) * cell + (R() < 0.5 ? -3 : 3) + (alongX ? 0 : 0), dir = R() < 0.5 ? 1 : -1; lanes.push({ alongX, line: alongX ? line + cell / 2 : line + cell / 2, dir, ph: R() * 600, sp: 10 + R() * 8 }); cars.setColorAt(q, new THREE.Color([0xe23b3b, 0xf2c21a, 0x2c62d0, 0xffffff, 0x1f9e57, 0x222222][q % 6])); }
  const lim = (v) => { const L = 330; return ((v + L) % (2 * L) + 2 * L) % (2 * L) - L; };
  const upd = (t) => { for (let q = 0; q < 110; q++) { const l = lanes[q], p = lim(l.ph + l.dir * l.sp * t); let x = l.alongX ? p : l.line, z = l.alongX ? l.line : p; if (inStadium(x, z, 40) || (x / a) ** 2 + (z / b) ** 2 > 0.8 ** 2) { o.position.set(0, -200, 0); } else o.position.set(x, 1.4, z); o.rotation.set(0, l.alongX ? (l.dir > 0 ? 0 : Math.PI) : (l.dir > 0 ? -Math.PI / 2 : Math.PI / 2), 0); o.scale.set(1, 1, 1); o.updateMatrix(); cars.setMatrixAt(q, o.matrix); } cars.instanceMatrix.needsUpdate = true; };
  upd(0); cars.frustumCulled = false; g.add(cars); tick.push({ userData: { tick: upd } });
  // pedestrians (simple blocks) strolling the sidewalks and the plaza: they only matter in the wide shots
  const NP = 190, pb = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 2.0, 0.8), toonMat(0xffffff, 0.8, { surface: 'fabric' }), NP), ph = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 0.8, 0.8), toonMat(0xf2c59b, 0.7), NP), walkers = [];
  for (let q = 0; q < NP; q++) {
    const plazaWalker = q < 50, alongX = R() < 0.5, k = Math.floor(R() * 13) - 6, side = R() < 0.5 ? -12 : 12;
    walkers.push({ plazaWalker, alongX, line: plazaWalker ? 0 : k * cell + side, ph: R() * 700, sp: 1.6 + R() * 1.2, dir: R() < 0.5 ? 1 : -1, cx: (R() < 0.5 ? -1 : 1) * (52 + R() * 24), cz: 200 + R() * 80, rr: 4 + R() * 10 });
    pb.setColorAt(q, new THREE.Color([0xe23b3b, 0x2c62d0, 0xf2c21a, 0x1f9e57, 0xffffff, 0xf08a24, 0x7ec8ff][q % 7])); ph.setColorAt(q, new THREE.Color([0xf2c59b, 0xe0a878, 0xb07a4a, 0x8a5a36][q % 4]));
  }
  const updP = (t) => {
    for (let q = 0; q < NP; q++) {
      const w = walkers[q]; let x, z, yaw;
      if (w.plazaWalker) { const an = w.ph + w.dir * w.sp * t / w.rr * 3; x = w.cx + Math.cos(an) * w.rr; z = w.cz + Math.sin(an) * w.rr * 0.8; yaw = -an + (w.dir > 0 ? 0 : Math.PI); }
      else { const L = 320, p = ((w.ph + w.dir * w.sp * t + L) % (2 * L) + 2 * L) % (2 * L) - L; x = w.alongX ? p : w.line; z = w.alongX ? w.line : p; yaw = w.alongX ? (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (w.dir > 0 ? 0 : Math.PI); }
      const hide = !w.plazaWalker && (inStadium(x, z, 30) || (x / a) ** 2 + (z / b) ** 2 > 0.78 ** 2), bob = Math.abs(Math.sin(t * 6 + w.ph)) * 0.25;
      o.position.set(hide ? 0 : x, hide ? -300 : 1.7 + bob, hide ? 0 : z); o.rotation.set(0, yaw, 0); o.scale.set(1, 1, 1); o.updateMatrix(); pb.setMatrixAt(q, o.matrix); o.position.y += 1.4; o.updateMatrix(); ph.setMatrixAt(q, o.matrix);
    }
    pb.instanceMatrix.needsUpdate = ph.instanceMatrix.needsUpdate = true;
  };
  updP(0); pb.frustumCulled = ph.frustumCulled = false; g.add(pb, ph); tick.push({ userData: { tick: updP } });
  return g;
}
