/**
 * HOGWARTS ENVIRONMENTS – "In this town, called Hogwarts."
 * ---------------------------------------------------------------------------
 *  hogGrounds   the castle on its crag across the black lake (covered bridge), the Forbidden Forest on the left (mist, glowing eyes),
 *               Hagrid's hut, hills and clouds. Castle at z = −260; the shore (where people stand) is z > −100. Lighting chosen by the scene.
 *  hogPitch     the Quidditch pitch (6 hoops, 6 stands full of fans) with the castle on the horizon
 *  hogHall      the Great Hall (configure: standAt, cheerAt, cheerEnd, burstAt) – long axis z, high table at z = −92
 *  hogStairs    the stairwell with swinging flights and talking portraits;   hogDungeon  Snape's potions dungeon
 *  hogStation   Platform 9¾: glass-and-iron roof, brick barrier, luggage; the track is at x = +24 (the train goes along z)
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { buildForest } from './hogforest.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };

function skyAndHills(g, seed, { far = 640, hills = 14, clouds = 18, color = [0x4f8a50, 0x477a48] } = {}) {
  const R = rng(seed);
  for (let i = 0; i < hills; i++) { const a = (i / hills) * 6.283 + R() * 0.3, d = far + R() * 90; place(g, P.hill({ radius: 120 + R() * 90, height: 40 + R() * 60, color: color[i % 2], seed: seed + i }), Math.cos(a) * d, -1, Math.sin(a) * d - 100, R() * 6); }
  for (let i = 0; i < clouds; i++) { const a = (i / clouds) * 6.283 + R(), d = 200 + R() * 360; place(g, P.cloud({ size: 14 + R() * 12, seed: seed + 60 + i }), Math.cos(a) * d, 90 + R() * 90, Math.sin(a) * d - 100, R() * 6); }
}
function ground(g, size = 2400, rep = 420, col = 0x5f9a48) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), M(col, 0.95, { surface: 'grass', repeat: rep })); m.rotation.x = -Math.PI / 2; m.position.y = -0.3; m.receiveShadow = true; g.add(m); return m; }

/** instanced dark pines: trunk + three cone tiers */
function pineForest(g, { count = 300, x = [-400, -140], z = [-260, 120], seed = 3, tint = 0x16341f, scale = [0.9, 1.9], keepOut = [] } = {}) {
  const R = rng(seed), tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.85, 7, 7), M(0x2a1c12, 0.95, { surface: 'bark', repeat: 1 }), count);
  const tiers = [[5.8, 7.4, 6.5], [4.6, 6.4, 11.0], [3.2, 5.4, 15.0]].map(([r, h, y]) => new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 9), M(tint, 0.9, { surface: 'foliage', repeat: 2, flatShading: true }), count));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(); let n = 0;
  for (let i = 0; i < count * 3 && n < count; i++) {
    const px = x[0] + R() * (x[1] - x[0]), pz = z[0] + R() * (z[1] - z[0]); if (keepOut.some(([cx, cz, r]) => Math.hypot(px - cx, pz - cz) < r)) continue;
    const sc = scale[0] + R() * (scale[1] - scale[0]); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28); tr.setMatrixAt(n, m4.compose(p.set(px, 3.5 * sc, pz), q, s3.set(sc, sc, sc)));
    tiers.forEach((t, k) => { const [, h, y] = [[5.8, 7.4, 6.5], [4.6, 6.4, 11.0], [3.2, 5.4, 15.0]][k]; t.setMatrixAt(n, m4.compose(p.set(px, (y + 0.4) * sc, pz), q, s3.set(sc, sc, sc))); t.setColorAt(n, col.set(tint).offsetHSL((R() - 0.5) * 0.04, 0, (R() - 0.5) * 0.04)); });
    n++;
  }
  [tr, ...tiers].forEach((m) => { m.count = n; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); });
}
function glowingEyes(g, { n = 26, x = [-300, -150], z = [-200, 40], seed = 8 } = {}) {
  const R = rng(seed), cols = [0xffd23a, 0x6aff8a, 0xff4a2a, 0xffd23a], geo = new THREE.SphereGeometry(0.7, 8, 6), mats = cols.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const pairs = [];
  for (let i = 0; i < n; i++) { const px = x[0] + R() * (x[1] - x[0]), pz = z[0] + R() * (z[1] - z[0]), y = 1.1 + R() * 3.2, m = mats[i % 4], a = R() * 6.28, gap = 0.5 + R() * 0.5; for (const sx of [-1, 1]) { const e = new THREE.Mesh(geo, m); e.position.set(px + Math.cos(a) * sx * gap, y, pz - Math.sin(a) * sx * gap); e.scale.set(1, 0.55 + R() * 0.4, 0.5); g.add(e); } pairs.push(0); }
}
function mist(g, { n = 36, area = [-420, -300, 0, 160], y = 4, seed = 4, op = 0.28, size = 90 } = {}) {
  const R = rng(seed), tex = (() => { const c = hiCanvas(128); const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(190,215,230,0.9)'); gr.addColorStop(1, 'rgba(190,215,230,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })();
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: op * (0.5 + R() * 0.5), depthWrite: false, color: 0xa8c4d4 })); s.position.set(area[0] + R() * (area[1] - area[0]), y + R() * 6, area[2] + R() * (area[3] - area[2])); s.scale.set(size * (0.7 + R() * 0.9), size * 0.3, 1); g.add(s); }
}
export const HOG = { castleZ: -245 };

export const HOG_ENVIRONMENTS = {
  hogGrounds() {
    const g = new THREE.Group(); ground(g); skyAndHills(g, 41);
    const lake = P.lakeWater({ w: 1500, d: 440 }); lake.position.set(0, 0, -300); g.add(lake);
    place(g, P.castle({}), 0, 0, HOG.castleZ, 0, 1.35);
    { // the gatehouse where the covered bridge lands on the shore
      const gt = new THREE.Group(); gt.position.set(-10.8, 0, -86); g.add(gt);
      const st = M(0x8a867c, 0.9, { surface: 'stone', repeat: 4 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 36, 20), st); body.position.y = 18; body.castShadow = body.receiveShadow = true; gt.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 17, 20), M(0x2f3a55, 0.7, { surface: 'stone', repeat: 3, flatShading: true })); roof.position.y = 44.5; roof.castShadow = true; gt.add(roof);
      const arch = new THREE.Mesh(new THREE.BoxGeometry(6, 9, 4), M(0x120f0c, 0.9)); arch.position.set(0, 4.5, 9.5); gt.add(arch);
      for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3), new THREE.MeshBasicMaterial({ color: 0xffc66a, toneMapped: false })); const a = 0.6 + i * 1.1; w.position.set(Math.cos(a) * 9.12, 14 + (i % 2) * 8, Math.sin(a) * 9.12); w.rotation.y = -a + Math.PI / 2; gt.add(w); }
    }
    // the far shore under the castle, a path from the bridge, hills of the grounds
    const path = new THREE.Mesh(new THREE.PlaneGeometry(14, 260), M(0x6e6a60, 0.95, { surface: 'stone', repeat: 30 })); path.rotation.x = -Math.PI / 2; path.position.set(0, -0.1, -10); path.receiveShadow = true; g.add(path);
    // the Forbidden Forest (left), the hut, scattered trees on the right
    pineForest(g, { count: 360, x: [-520, -150], z: [-230, 160], seed: 5, keepOut: [[-110, -40, 30]] });
    pineForest(g, { count: 120, x: [150, 480], z: [-200, 100], seed: 9, tint: 0x1f4a28 });
    place(g, P.hagridHut({ s: 1.0 }), -105, 0, -42, 0.5);
    glowingEyes(g, { n: 36, x: [-270, -170], z: [-50, 50] });
    { const dg = new THREE.Mesh(new THREE.PlaneGeometry(420, 460), new THREE.MeshStandardMaterial({ color: 0x0b1a10, roughness: 1 })); dg.rotation.x = -Math.PI / 2; dg.position.set(-340, -0.05, -20); dg.receiveShadow = true; g.add(dg); }
    mist(g, { n: 40, area: [-460, -130, -220, 160], y: 3, size: 100 });
    mist(g, { n: 10, area: [-300, 300, -230, -170], y: 2.5, size: 120, op: 0.07 });
    for (let i = 0; i < 20; i++) { const R = rng(i + 90); place(g, P.tree({ height: 12 + R() * 5, crown: 4.5, seed: 100 + i }), -80 + R() * 200, 0, 30 + R() * 90, R() * 6); }
    const spots = { shore: [0, -60], hut: [-90, -20], bridge: [-8, -115], forest: [-170, 20], tower: [20, -120] };
    const env = { group: g, lighting: 'hogDusk', lens: 'epic', ground: 0, far: 1800, spots, cameraBounds: { x: [-480, 480], z: [-330, 400] } };
    env.configure = (o = {}) => { if (o.night) { const ov = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ color: 0x050a10, transparent: true, opacity: 0.78, depthWrite: false })); ov.rotation.x = -Math.PI / 2; ov.position.y = -0.12; g.add(ov); } };
    return env;
  },
  hogForest() {
    const g = new THREE.Group(); g.add(buildForest());
    return { group: g, lighting: 'hogForest', lens: 'epic', ground: 0, far: 700, spots: { path: [0, 40] }, cameraBounds: { x: [-60, 60], z: [-200, 70] } };
  },
  hogPitch() {
    const g = new THREE.Group(); ground(g, 3000, 520, 0x4f8c44); skyAndHills(g, 51, { far: 760 });
    place(g, P.castle({}), 120, 0, -640, 0, 1.4);
    const R = rng(9); for (let i = 0; i < 60; i++) place(g, P.tree({ height: 14 + R() * 8, crown: 5, seed: 200 + i }), -420 + R() * 840, 0, -330 - R() * 180, R() * 6);
    const env = { group: g, lighting: 'hogDusk', lens: 'epic', ground: 0, far: 2000, spots: { center: [0, 0] }, cameraBounds: { x: [-420, 420], z: [-420, 420] } };
    env.configure = (o = {}) => { const pitch = P.quidditchPitch({ crowdAt: o.crowdAt ?? Infinity, crowdEnd: o.crowdEnd ?? Infinity }); g.add(pitch); };
    return env;
  },
  hogHall() {
    const g = new THREE.Group(); const env = { group: g, lighting: 'hogHall', lens: 'epic', ground: 0, far: 600, spots: { aisle: [0, 20], dais: [0, -72], door: [0, 80] }, cameraBounds: { x: [-38, 38], z: [-88, 88] } };
    env.configure = (o = {}) => { const h = P.greatHall({ standAt: o.standAt ?? Infinity, cheerAt: o.cheerAt ?? Infinity, cheerEnd: o.cheerEnd ?? Infinity, burstAt: o.burstAt ?? Infinity }); g.add(h); env.hall = h; };
    return env;
  },
  hogStairs() {
    const g = new THREE.Group(); g.add(P.grandStairs({}));
    return { group: g, lighting: 'hogHall', lens: 'epic', ground: 0, far: 500, spots: { floor: [0, 0] }, cameraBounds: { x: [-32, 32], z: [-32, 32] } };
  },
  hogDungeon() {
    const g = new THREE.Group(); g.add(P.dungeon({}));
    return { group: g, lighting: 'hogDungeon', lens: 'epic', ground: 0, far: 400, spots: { center: [0, 4], desk: [0, -14] }, cameraBounds: { x: [-28, 28], z: [-24, 24] } };
  },
  hogStation() {
    const g = new THREE.Group(); const R = rng(7);
    const base = new THREE.Mesh(new THREE.PlaneGeometry(400, 600), M(0x5a5650, 0.9, { surface: 'concrete', repeat: 40 })); base.rotation.x = -Math.PI / 2; base.position.y = -0.2; base.receiveShadow = true; g.add(base);
    place(g, P.platform9({ len: 190 }), 0, 0, 0);
    // track bed at x = +24: ballast, sleepers, two rails
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(9, 600), M(0x4a4640, 0.95, { surface: 'soil', repeat: 40 })); bed.rotation.x = -Math.PI / 2; bed.position.set(24, 0.05, 0); g.add(bed);
    for (let i = 0; i < 200; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(8, 0.35, 0.9), M(0x3a2a1a, 0.9, { surface: 'wood' })); sl.position.set(24, 0.25, -300 + i * 3); sl.castShadow = sl.receiveShadow = true; g.add(sl); }
    for (const dx of [-2.4, 2.4]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 600), M(0x9aa2ac, 0.35, { metalness: 0.9, surface: 'metal' })); r.position.set(24 + dx, 0.55, 0); g.add(r); }
    // the far side: brick wall with arches and a second platform
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2, 40, 400), M(0x7a4a3a, 0.9, { surface: 'brick', repeat: 20 })); wall.position.set(70, 20, 0); wall.castShadow = wall.receiveShadow = true; g.add(wall);
    for (let i = 0; i < 12; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(2.4, 18, 8), M(0x120e0a, 0.9)); a.position.set(68.8, 9, -150 + i * 28); g.add(a); }
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshBasicMaterial({ color: 0x9fb8d8, toneMapped: false, side: THREE.DoubleSide })); sky.rotation.x = Math.PI / 2; sky.position.y = 160; g.add(sky);
    return { group: g, lighting: 'hogStation', lens: 'epic', ground: 0, far: 800, spots: { platform: [0, 0], barrier: [0, 84], track: [24, 0] }, cameraBounds: { x: [-12, 60], z: [-95, 95] }, heightAt: (x) => (Math.abs(x) <= 13 ? 1.6 : 0) };
  },
};
