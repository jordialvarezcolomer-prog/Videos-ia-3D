import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mat, rbox } from "../characters/rig";
import { canvasTexture } from "../characters/faces";
import { rng } from "../lib/math";
/** collects static geometry per material and merges it: a whole town in a few draw calls */
export class Static {
  bag = new Map<THREE.Material, THREE.BufferGeometry[]>(); stack = [new THREE.Matrix4()];
  at(x: number, y: number, z: number, ry: number, f: () => void, s = 1) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).scale(new THREE.Vector3(s, s, s)))); f(); this.stack.pop(); }
  add(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const c = (g.index ? g.toNonIndexed() : g.clone()); for (const k of Object.keys(c.attributes)) if (!["position", "normal", "uv"].includes(k)) c.deleteAttribute(k); c.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.stack[this.stack.length - 1])); if (!this.bag.has(m)) this.bag.set(m, []); this.bag.get(m)!.push(c); }
  build(cast = true) { const g = new THREE.Group(); for (const [m, l] of this.bag) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = cast; o.receiveShadow = true; g.add(o); } return g; }
}
const SHOPS = [["BAKERY", 0xe8542f], ["NOODLES", 0x1fa39a], ["ARCADE", 0x8a4bd8], ["BARBER", 0x2f63c9], ["PIZZA", 0xf2a516], ["KICKS", 0xe23f7d], ["BOOKS", 0x54a83e], ["RECORDS", 0x5a6fd6], ["FLOWERS", 0xe86a9a], ["CAFE", 0xa8562a], ["TOYS", 0xf2c230], ["GYM", 0xd83a3a], ["TACOS", 0x2f9a62], ["CINEMA", 0x7a33a8]] as const;
export const makeTown = () => {
  const g = new THREE.Group(), S = new Static(), far = new Static(), R = rng(404), M = (c: number, r = 0.6) => mat(c, { rough: r, metal: 0 });
  const paveT = canvasTexture(1024, 1024, (x) => { x.fillStyle = "#a98a68"; x.fillRect(0, 0, 1024, 1024); const r = rng(6); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const o = (j % 2) * 64, v = r(); x.fillStyle = `hsl(${32 + v * 8},${38 + v * 14}%,${58 + v * 9}%)`; for (const q of [0, 1024]) { x.beginPath(); x.roundRect(i * 128 + o + 5 - (i === 7 && o ? q : 0), j * 128 + 5, 118, 118, 16); x.fill(); } } }); paveT.wrapS = paveT.wrapT = THREE.RepeatWrapping; paveT.repeat.set(9, 9);
  const plaza = new THREE.Mesh(new THREE.RingGeometry(1.3, 17.5, 96, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.75 })); plaza.receiveShadow = true; g.add(plaza);
  const road = new THREE.Mesh(new THREE.RingGeometry(17.5, 23, 96, 1).rotateX(-Math.PI / 2), M(0x5d6a86, 0.85)); road.position.y = -0.06; road.receiveShadow = true; g.add(road);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; S.add(new THREE.BoxGeometry(0.22, 0.02, 1.5), M(0xf6d36a), Math.sin(a) * 20.2, -0.04, Math.cos(a) * 20.2, 0, a + Math.PI / 2); }
  const grass = new THREE.Mesh(new THREE.RingGeometry(23, 170, 64, 1).rotateX(-Math.PI / 2), M(0x79b84a, 0.95)); grass.position.y = -0.08; grass.receiveShadow = true; g.add(grass);
  const curb = new THREE.Mesh(new THREE.TorusGeometry(17.5, 0.16, 8, 120).rotateX(Math.PI / 2), M(0xf4ead8)); g.add(curb);
  // shops: two storeys, awning, sign, flower boxes, all facing the arena
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fdcf2, roughness: 0.12, metalness: 0.2, emissive: 0xffd9a0, emissiveIntensity: 0.18 }), cream = M(0xfff4e2), walls = [0xf7dfc2, 0xf3c9b2, 0xcfe6de, 0xf6e7b8, 0xd9d3f0, 0xf4d4dc];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283 + 0.14, [name, c] = SHOPS[i % SHOPS.length], w = 6.1, h = 6.2 + R() * 3.4, col = M(c), wall = M(walls[Math.floor(R() * walls.length)]);
    S.at(Math.sin(a) * 27, 0, Math.cos(a) * 27, a + Math.PI, () => {
      S.add(rbox(w, h, 5, 0.22, 2), wall, 0, h / 2, 0); S.add(rbox(w + 0.5, 0.5, 5.5, 0.16, 2), col, 0, h, 0); S.add(rbox(w * 0.5, 0.9, 2, 0.2, 2), cream, -w * 0.1, h + 0.6, 0);
      S.add(rbox(w * 0.92, 2.7, 0.16, 0.06, 1), cream, 0, 1.5, 2.5); S.add(rbox(w * 0.5, 2.0, 0.1, 0.04, 1), glass, -w * 0.17, 1.6, 2.6); S.add(rbox(1.15, 2.3, 0.12, 0.05, 1), col, w * 0.28, 1.25, 2.6); S.add(rbox(0.75, 1.1, 0.06, 0.03, 1), glass, w * 0.28, 1.6, 2.68);
      for (let k = 0; k < 8; k++) S.add(rbox(w / 8 + 0.01, 0.12, 1.5, 0.03, 1), k % 2 ? cream : col, -w / 2 + (k + 0.5) * (w / 8), 3.05, 3.1, 0.38);
      const floors = h > 8 ? 2 : 1; for (let q = 0; q < floors; q++) for (const x of [-1.8, 0, 1.8]) { const y = 5.05 + q * 2.2; if (y > h - 0.9) continue; S.add(rbox(1.15, 1.35, 0.14, 0.05, 1), cream, x, y, 2.5); S.add(rbox(0.9, 1.1, 0.1, 0.03, 1), glass, x, y, 2.57); S.add(rbox(1.2, 0.22, 0.4, 0.07, 1), col, x, y - 0.75, 2.7); for (let b = 0; b < 3; b++) S.add(new THREE.IcosahedronGeometry(0.17, 0), M([0xff6f91, 0xffd34d, 0xffffff][b]), x - 0.35 + b * 0.35, y - 0.58, 2.76); }
    });
    const t = canvasTexture(512, 112, (x) => { x.fillStyle = "#" + c.toString(16).padStart(6, "0"); x.beginPath(); x.roundRect(2, 2, 508, 108, 30); x.fill(); x.strokeStyle = "#fff4e2"; x.lineWidth = 7; x.stroke(); x.fillStyle = "#fff9ee"; x.font = "68px Lilita"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(name, 256, 60); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.0), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); s.position.set(Math.sin(a) * 24.36, 3.95, Math.cos(a) * 24.36); s.rotation.y = a + Math.PI; g.add(s);
  }
  // lamps and trees on the plaza's rim, bulbs strung between the lamps
  const bulb = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb84d, emissiveIntensity: 2.6 }), iron = M(0x2c3350, 0.4), greens = [0x4f9e3b, 0x6cb544, 0x3d8a45, 0x8cc152], trunk = M(0x8a5a36);
  const tree = (q: Static, s: number, detail = 1) => { const c = M(greens[Math.floor(R() * 4)], 0.8); q.add(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 1.5 * s, 7), trunk, 0, 0.75 * s, 0); for (const [x, y, z, r] of [[0, 2.3, 0, 1.15], [0.6, 1.9, 0.3, 0.75], [-0.55, 2.0, -0.3, 0.8], [0.1, 3.0, 0.1, 0.75]]) q.add(new THREE.IcosahedronGeometry(r * s, detail), c, x * s, y * s, z * s, R(), R() * 3); };
  const L = 14, pts: THREE.Vector3[] = [];
  for (let i = 0; i < L; i++) { const a = (i / L) * 6.283 + 0.224, x = Math.sin(a) * 16.8, z = Math.cos(a) * 16.8; S.add(new THREE.CylinderGeometry(0.09, 0.15, 5.4, 8), iron, x, 2.7, z); S.add(rbox(0.52, 0.66, 0.52, 0.12, 2), bulb, x, 5.6, z); S.add(rbox(0.68, 0.14, 0.68, 0.05, 1), iron, x, 6.0, z); pts.push(new THREE.Vector3(x, 5.9, z)); if (i % 2) S.at(Math.sin(a + 0.22) * 16.6, 0, Math.cos(a + 0.22) * 16.6, 0, () => tree(S, 1.1)); }
  const cols = [0xffd36b, 0xff7fae, 0x7fe3ff, 0xb79bff].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.7 }));
  for (let i = 0; i < L; i++) { const a = pts[i], b = pts[(i + 1) % L]; for (let k = 1; k < 9; k++) { const u = k / 9; S.add(new THREE.IcosahedronGeometry(0.13, 1), cols[k % 4], a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 0.9, a.z + (b.z - a.z) * u); } }
  // wooded hills and faceted mountains
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + R() * 0.2, d = 58 + R() * 22, r = 15 + R() * 9; far.add(new THREE.IcosahedronGeometry(r, 2), M([0x7fbd4c, 0x6fb049, 0x90c85a][i % 3], 0.95), Math.sin(a) * d, -r * 0.45, Math.cos(a) * d, R(), R()); }
  for (let i = 0; i < 230; i++) { const a = R() * 6.283, d = 33 + R() * 22; far.at(Math.sin(a) * d, 0, Math.cos(a) * d, 0, () => tree(far, 1.2 + R() * 1.1, 0)); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283 + R() * 0.2, d = 120 + R() * 18, h = 34 + R() * 26; const m = new THREE.ConeGeometry(20 + R() * 12, h, 7, 4), p = m.attributes.position; for (let k = 0; k < p.count; k++) { const n = Math.sin(p.getX(k) * 0.9 + p.getZ(k) * 1.3 + i); p.setX(k, p.getX(k) * (1 + n * 0.12)); p.setY(k, p.getY(k) + n * 1.2); } const n = m.toNonIndexed(); n.computeVertexNormals(); far.add(n, M([0x8fa3d6, 0x9db0df, 0x8296cc][i % 3], 0.95), Math.sin(a) * d, h / 2 - 4, Math.cos(a) * d); }
  g.add(S.build(), far.build(false));
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.55, fog: false }), C = new Static();
  for (let i = 0; i < 18; i++) { const a = R() * 6.283, d = 85 + R() * 45; C.at(Math.sin(a) * d, 38 + R() * 26, Math.cos(a) * d, R() * 6, () => { for (let k = 0; k < 5; k++) C.add(new THREE.IcosahedronGeometry(3.4 + R() * 2.6, 2), cloudM, (k - 2) * 4, R() * 1.6, R() * 2, 0, 0, 0, 1, 0.72, 1); }); }
  g.add(C.build(false));
  const sky = new THREE.SphereGeometry(300, 32, 20), sp = sky.attributes.position, sc: number[] = [], A = new THREE.Color(0xffd9b0), B = new THREE.Color(0x9ad4f5), D = new THREE.Color(0x3f8fe0), c = new THREE.Color();
  for (let i = 0; i < sp.count; i++) { const y = sp.getY(i) / 300; if (y < 0.16) c.lerpColors(A, B, Math.max(0, y) / 0.16); else c.lerpColors(B, D, Math.min(1, (y - 0.16) / 0.55)); sc.push(c.r, c.g, c.b); }
  sky.setAttribute("color", new THREE.Float32BufferAttribute(sc, 3)); g.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false })));
  return g;
};
