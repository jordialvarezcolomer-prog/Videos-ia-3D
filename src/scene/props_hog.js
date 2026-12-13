/**
 * HOGWARTS PROPS (1/2) – the castle, the Quidditch pitch, brooms and balls, candles, people, owl, hat, portraits, hut…
 * ---------------------------------------------------------------------------
 * Same rules as props.js (Group out, options in, studs, toonMat surfaces, deterministic); re-exported from props.js.
 * Everything faces +Z and stands on y = 0; `tick(t)` (local scene seconds) animates the live ones.
 *
 *  castle          Hogwarts on its rock: keep, Great Hall wing, nine towers with slate cones, walls, covered bridge, ~700 lit windows,
 *                  the Gryffindor banner, the clock tower;  quidditchPitch  oval turf, six hoops, three stands with crowds, banners
 *  broom           polished handle, twig tail, gold band (faces +Z);  quaffle, bludger, goldenSnitch (wings flap)
 *  floatingCandles instanced candles drifting in the air with flame glows;  instancedPeople  seated/standing/cheering students
 *  wand            dark wooden wand (tip along −Y, for the hand slot) with a glowing tip (`glowAt`/`glowEnd` times, colour)
 *  owl / letter    snowy owl with flapping wings (carries the letter);  sortingHat, stool
 *  portrait        gilded frame with a painted wizard whose pose changes (whispers, looks around)
 *  hagridHut       round stone hut, thatch, chimney smoke, pumpkins, fence;  cauldron  bubbling potion;  potionShelf
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { applySurface } from './textures.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const GLOW = (hex = 0xffd27a) => cv(64, 64, (x, W, H) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); const c = new THREE.Color(hex), r = (c.r * 255) | 0, gg = (c.g * 255) | 0, b = (c.b * 255) | 0; g.addColorStop(0, `rgba(255,255,255,1)`); g.addColorStop(0.18, `rgba(${r},${gg},${b},0.85)`); g.addColorStop(1, `rgba(${r},${gg},${b},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H); });
const glowSprite = (hex, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW(hex), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); return s; };
const SLATE = () => M(0x2f3a55, 0.7, { surface: 'stone', repeat: 3, flatShading: true });
const STONE = (c = 0x8d8a84, rep = 4) => M(c, 0.9, { surface: 'stone', repeat: rep });
const WARM = () => new THREE.MeshBasicMaterial({ color: 0xffc66a, toneMapped: false });

// ───────────────────────────── the castle ─────────────────────────────
export function castle({ seed = 4, rock = true } = {}) {
  const g = new THREE.Group(), R = rng(seed), stone = STONE(0x8e8a82, 5), stoneD = STONE(0x6f6c68, 4), slate = SLATE();
  const win = []; // [x,y,z,ry, w, h]
  const base = 34;
  if (rock) { // the crag: a rugged tapering cliff with strata, darker at the waterline, lighter and warmer at the top
    const geo = new THREE.CylinderGeometry(0.8, 1.12, base + 14, 64, 18, true), p = geo.attributes.position, v = new THREE.Vector3(), cols = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), y = v.y / (base + 14) + 0.5;
      const n = Math.sin(a * 5 + y * 9) * 0.07 + Math.sin(a * 11 - y * 6) * 0.04 + Math.sin(a * 23 + y * 17) * 0.02 + Math.sin(y * 40) * 0.012;
      v.x *= 1 + n; v.z *= 1 + n; v.y += Math.sin(a * 7 + y * 3) * 1.2; p.setXYZ(i, v.x, v.y, v.z);
      c.setHSL(0.08, 0.2, 0.07 + y * 0.12 + (Math.sin(y * 38 + a * 3) > 0.6 ? 0.04 : 0) + (Math.sin(a * 13 + y * 5) > 0.7 ? 0.03 : 0)); cols.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0, flatShading: true }); applySurface(rm, 'stone', 8); const r = new THREE.Mesh(geo, rm); r.scale.set(118, 1, 58); r.position.y = (base + 14) / 2 - 14; r.castShadow = r.receiveShadow = true; g.add(r);
    const top = new THREE.Mesh(new THREE.CircleGeometry(1, 64), M(0x4f6a3a, 0.95, { surface: 'grass', repeat: 20 })); top.rotation.x = -Math.PI / 2; top.scale.set(94, 46, 1); top.position.y = base + 0.05; top.receiveShadow = true; g.add(top);
  }
  const tower = (x, z, r, h, roofH, opts = {}) => {
    const t = new THREE.Group(); t.position.set(x, base, z); g.add(t);
    const col = opts.stone ?? stone;
    t.add(mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 20), col, 0, h / 2, 0));
    t.add(mesh(new THREE.CylinderGeometry(r * 1.22, r * 1.12, 2.2, 20), stoneD, 0, h + 0.4, 0));         // corbel ring
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; t.add(mesh(rbox(1.6, 1.8, 1.4, 0.15), stoneD, Math.cos(a) * r * 1.2, h + 2.0, Math.sin(a) * r * 1.2)).rotation.y = -a; }
    const cone = mesh(new THREE.ConeGeometry(r * 1.28, roofH, 20), opts.roof ?? slate, 0, h + 1.4 + roofH / 2, 0); t.add(cone);
    t.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), M(0x333333, 0.5), 0, h + roofH + 3.4, 0));
    const fl = mesh(new THREE.PlaneGeometry(3.4, 1.9), new THREE.MeshStandardMaterial({ color: opts.flag ?? 0x9b1c1c, side: THREE.DoubleSide, roughness: 0.8 }), 1.8, h + roofH + 4.4, 0); t.add(fl);
    const rows = Math.max(2, Math.floor(h / 9));
    for (let k = 0; k < rows; k++) for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + k * 0.7 + R() * 0.4; if (R() < 0.25) continue; win.push([x + Math.cos(a) * (r + 0.05), base + 6 + k * (h - 8) / rows, z + Math.sin(a) * (r + 0.05), Math.atan2(Math.cos(a), Math.sin(a)), 1.0, 2.2]); }
    return t;
  };
  const wall = (x, z, w, h, d, ry = 0, col = stone) => { const wg = new THREE.Group(); wg.position.set(x, base, z); wg.rotation.y = ry; g.add(wg); wg.add(mesh(rbox(w, h, d, 0.3), col, 0, h / 2, 0)); for (let i = 0; i < Math.floor(w / 3); i++) wg.add(mesh(rbox(1.7, 1.6, d * 1.05, 0.1), stoneD, -w / 2 + 1.5 + i * 3, h + 0.8, 0)); return wg; };
  // central keep and the Great Hall wing
  const keep = wall(0, 0, 44, 46, 30); keep.add(mesh(new THREE.ConeGeometry(34, 22, 4), slate, 0, 46 + 11, 0)).rotation.y = Math.PI / 4;
  const hall = wall(-52, 8, 64, 28, 22); hall.add(mesh(new THREE.CylinderGeometry(15.5, 15.5, 64, 4, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(0), slate, 0, 28, 0)).scale.set(1, 0.5, 1);
  hall.add(mesh(new THREE.BoxGeometry(64.6, 2.2, 22.6), stoneD, 0, 28.6, 0));
  const wing = wall(46, 6, 52, 34, 22);
  wing.add(mesh(new THREE.CylinderGeometry(0.01, 16, 18, 4), slate, 0, 34 + 9, 0)).rotation.y = Math.PI / 4;
  for (let i = 0; i < 7; i++) { const x = -52 - 28 + i * 9.4; win.push([x, base + 14, 8 + 11.05, 0, 3.2, 12]); }                      // tall Great Hall windows
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { win.push([-20 + i * 8, base + 10 + k * 12, 15.1, 0, 1.4, 2.8]); win.push([30 + i * 8, base + 8 + k * 10, 17.1, 0, 1.4, 2.8]); }
  // towers (name, x, z, r, h, roofH)
  tower(-12, -26, 7.5, 74, 26, { flag: 0x2b2b2b });                  // Astronomy
  tower(24, 22, 8.5, 62, 24, { flag: 0x9b1c1c });                    // Gryffindor tower (banner)
  tower(-74, -14, 6.5, 46, 20, { flag: 0x1f6a3a });
  tower(76, -10, 7, 52, 22, { flag: 0x2a4f9b });
  tower(-30, 26, 5.5, 40, 18, { flag: 0xe0b432 });
  tower(66, 30, 5, 34, 16);
  tower(8, -4, 9.5, 58, 28, { flag: 0xc9a24a });                     // keep tower
  tower(-92, 18, 5.5, 34, 15);
  const clock = tower(44, -22, 6.4, 56, 18, {}); const face = new THREE.Mesh(new THREE.CircleGeometry(4.2, 28), new THREE.MeshBasicMaterial({ map: cv(256, 256, (x, W) => { x.fillStyle = '#f4ecd0'; x.fillRect(0, 0, W, W); x.strokeStyle = '#3a2a14'; x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 118, 0, 6.28); x.stroke(); x.lineWidth = 8; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); x.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.stroke(); } x.lineWidth = 11; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 56); x.stroke(); x.beginPath(); x.moveTo(128, 128); x.lineTo(184, 150); x.stroke(); }) })); face.position.set(0, 46, 6.55); clock.add(face);
  // curtain wall, gate arch, covered bridge
  wall(-26, 46, 74, 18, 4); wall(48, 46, 54, 18, 4);
  const gate = new THREE.Group(); gate.position.set(11, base, 46); g.add(gate);
  gate.add(mesh(rbox(20, 30, 10, 0.3), stone, 0, 15, 0)); gate.add(mesh(new THREE.CylinderGeometry(5.5, 5.5, 10.2, 22, 1, false, 0, Math.PI).rotateX(Math.PI / 2), M(0x120f0c, 0.9), 0, 10, 0)); gate.add(mesh(rbox(11, 10, 10.2, 0.1), M(0x120f0c, 0.9), 0, 5, 0));
  gate.add(mesh(new THREE.ConeGeometry(12, 12, 4), slate, 0, 36, 0)).rotation.y = Math.PI / 4;
  const br = new THREE.Group(); br.position.set(-8, base - 2, 73); g.add(br);
  const wd = M(0x4a3a2a, 0.85, { surface: 'wood' });
  br.add(mesh(rbox(10, 2.2, 76, 0.3), wd, 0, 1.2, 0)); br.add(mesh(new THREE.CylinderGeometry(7, 7, 76, 4, 1, false, Math.PI / 4, Math.PI / 2).rotateX(Math.PI / 2), slate, 0, 9, 0)).scale.set(1.0, 0.6, 1);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) br.add(mesh(rbox(0.8, 9, 0.8, 0.1), wd, sx * 4.6, 6, -34 + i * 13.6)); for (const sx of [-1, 1]) br.add(mesh(rbox(0.6, 0.6, 76, 0.1), wd, sx * 4.6, 10.4, 0));
  for (let i = 0; i < 4; i++) { br.add(mesh(rbox(6, 44, 6, 0.4), stone, 0, -22, -28 + i * 19)); br.add(mesh(rbox(8, 2, 8, 0.3), stoneD, 0, -1.4, -28 + i * 19)); }
  // windows (instanced, glowing)
  const wm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), WARM(), win.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), sc = new THREE.Vector3();
  win.forEach(([x, y, z, ry, w, h], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); wm.setMatrixAt(i, m4.compose(pp.set(x, y, z), q, sc.set(w, h, 1))); wm.setColorAt(i, new THREE.Color().setHSL(0.1, 0.9, 0.5 + R() * 0.12)); });
  g.add(wm);
  g.userData.size = { w: 200, h: 140 };
  g.userData.towers = { gryffindor: [24, base + 62, 22] };
  return shadowed(g);
}

// ───────────────────────────── Quidditch pitch ─────────────────────────────
export function quidditchPitch({ w = 300, d = 170, seed = 5, crowdAt = Infinity, crowdEnd = Infinity } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const tex = cv(1024, 600, (x, W, H) => { for (let i = 0; i < 20; i++) { x.fillStyle = i % 2 ? '#2f8a3e' : '#3a9a4a'; x.fillRect((i * W) / 20, 0, W / 20 + 1, H); } for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(20,60,20,${0.02 + R() * 0.05})`; x.beginPath(); x.ellipse(R() * W, R() * H, 4 + R() * 30, 2 + R() * 12, R() * 3, 0, 6.28); x.fill(); } x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 5; x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - 14, H / 2 - 14, 0, 0, 6.28); x.stroke(); x.beginPath(); x.moveTo(W / 2, 14); x.lineTo(W / 2, H - 14); x.stroke(); x.beginPath(); x.arc(W / 2, H / 2, 46, 0, 6.28); x.stroke(); });
  const turf = new THREE.Mesh(new THREE.CircleGeometry(0.5, 72), M(0xffffff, 0.92, { map: tex, surface: 'turf', repeat: 18 })); turf.scale.set(w, d, 1); turf.rotation.x = -Math.PI / 2; turf.position.y = 0.05; turf.receiveShadow = true; g.add(turf);
  // hoops: three at each end (x = ±w/2·0.86)
  const gold = M(0xe6b422, 0.25, { metalness: 0.9, surface: 'none' });
  for (const sx of [-1, 1]) for (const [dz, h] of [[-26, 28], [0, 38], [26, 28]]) {
    const hx = sx * w * 0.43; g.add(mesh(new THREE.CylinderGeometry(0.5, 0.7, h, 12), gold, hx, h / 2, dz));
    const ring = mesh(new THREE.TorusGeometry(4.4, 0.42, 10, 40), gold, hx, h + 4.4, dz); ring.rotation.y = Math.PI / 2; g.add(ring);
    g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 4.6, 8), gold, hx, h + 2.0, dz));
  }
  // stands: three along each long side + one behind each end, stepped seats with a roof and house pennants
  const stands = [];
  const stand = (cx, cz, len, ry, col, rows = 8) => {
    const s = new THREE.Group(); s.position.set(cx, 0, cz); s.rotation.y = ry; g.add(s);
    for (let i = 0; i < rows; i++) s.add(mesh(rbox(len, 2.2 + i * 2.2, 3.2, 0.12), M(0x7a5a38, 0.85, { surface: 'wood', repeat: 3 }), 0, (2.2 + i * 2.2) / 2, -i * 3.2));
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) s.add(mesh(rbox(1.1, 42 + rows * 2.2 * 0.4, 1.1, 0.1), M(0x5a3f26, 0.85, { surface: 'wood' }), sx * (len / 2 - 0.6), (42 + rows * 0.9) / 2, -k * (rows * 3.2) / 2 - 1));
    const roof = mesh(rbox(len + 4, 1.0, rows * 3.2 + 8, 0.2), M(col, 0.7), 0, 40 + rows * 2.2 * 0.4, -rows * 1.6 + 1); roof.rotation.x = 0.1; s.add(roof);
    for (let i = 0; i < 5; i++) { const pole = mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 6), M(0xdddddd, 0.4), -len / 2 + 6 + i * (len - 12) / 4, 44 + rows * 0.9 + 3, 0); s.add(pole); const fl = mesh(new THREE.PlaneGeometry(4.2, 2.4), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.7 }), -len / 2 + 6 + i * (len - 12) / 4 + 2.2, 44 + rows * 0.9 + 5.5, 0); s.add(fl); }
    stands.push({ cx, cz, len, ry, rows, col });
  };
  const sd = d * 0.5 + 14;
  stand(-90, -sd, 90, 0, 0xa81c1c); stand(0, -sd - 2, 90, 0, 0xc9a24a); stand(90, -sd, 90, 0, 0xa81c1c);
  stand(-90, sd, 90, Math.PI, 0x1f6a3a); stand(0, sd + 2, 90, Math.PI, 0xb8c0c8); stand(90, sd, 90, Math.PI, 0x1f6a3a);
  // the crowd (instanced): red/gold on one side, green/silver on the other, cheering
  const spots = [];
  stands.forEach((s, si) => { const side = s.cz < 0 ? 0 : 1; for (let r = 0; r < s.rows; r++) for (let c = 0; c < Math.floor(s.len / 2.1); c++) { const lx = -s.len / 2 + 1.2 + c * 2.1 + (R() - 0.5) * 0.3, lz = -r * 3.2 + 0.1; const cx = s.cx + Math.cos(s.ry) * lx + Math.sin(s.ry) * lz, cz = s.cz - Math.sin(s.ry) * lx + Math.cos(s.ry) * lz; spots.push([cx, 2.2 + r * 2.2 + 0.9, cz, s.ry, side, R() * 6.28]); } });
  const n = spots.length, torso = new THREE.InstancedMesh(rbox(1.3, 1.6, 0.9, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.8 }), n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 10, 8), M(0xf0c8a0, 0.6, { surface: 'none' }), n), arms = new THREE.InstancedMesh(rbox(0.32, 1.3, 0.32, 0.1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), n * 2);
  const palR = [0xa81c1c, 0xe0b432, 0xffffff, 0xa81c1c], palG = [0x1f6a3a, 0xb8c0c8, 0xffffff, 0x1f6a3a], col = new THREE.Color();
  spots.forEach((s, i) => { const pal = s[4] ? palG : palR, c = pal[Math.floor(R() * pal.length)]; torso.setColorAt(i, col.set(c)); arms.setColorAt(i * 2, col.set(c)); arms.setColorAt(i * 2 + 1, col.set(c)); head.setColorAt(i, col.set([0xf0c8a0, 0xd9a273, 0xa8693c, 0xf6d2b0][Math.floor(R() * 4)])); });
  [torso, head, arms].forEach((m) => { m.frustumCulled = false; m.castShadow = false; g.add(m); });
  const q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4();
  const upd = (t) => {
    const cheer = t >= crowdAt && t < crowdEnd;
    spots.forEach(([x, y, z, ry, side, ph], i) => {
      const hop = cheer ? Math.abs(Math.sin(t * 6 + ph)) * 0.45 : Math.sin(t * 1.3 + ph) * 0.04, up = cheer ? 1 : 0;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry + Math.PI * (side ? 0 : 1) + Math.PI); // face the pitch
      torso.setMatrixAt(i, m4.compose(p.set(x, y + hop, z), q, one));
      head.setMatrixAt(i, m4.compose(p.set(x, y + hop + 1.35, z), q, one));
      for (const sx of [-1, 1]) { e.set(up ? -2.6 + Math.sin(t * 9 + ph + sx) * 0.4 : -0.1, 0, sx * (up ? 0.35 : 0.08)); const qq = new THREE.Quaternion().setFromEuler(e).premultiply(q); const off = new THREE.Vector3(sx * 0.82, 0.55, 0).applyQuaternion(q); arms.setMatrixAt(i * 2 + (sx > 0 ? 1 : 0), m4.compose(p.set(x + off.x, y + hop + off.y, z + off.z), qq, one)); }
    });
    [torso, head, arms].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
  g.userData.tick = upd; upd(0);
  g.userData.size = { w, d };
  return g;
}

// ───────────────────────────── brooms and balls ─────────────────────────────
export function broom({ s = 1, gold = true } = {}) {
  const g = new THREE.Group(), wood = M(0x6b3a1a, 0.4, { surface: 'wood' }), tw = M(0xc9a24a, 0.85, { surface: 'fabric' });
  const handle = mesh(new THREE.CylinderGeometry(0.1, 0.14, 8.4, 14), wood); handle.rotation.x = Math.PI / 2; g.add(handle);
  const tail = new THREE.Group(); tail.position.z = -4.3; g.add(tail);
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283, r = 0.16 + (i % 3) * 0.08; const tw1 = mesh(new THREE.CylinderGeometry(0.02, 0.05, 2.3, 4), tw, Math.cos(a) * r, Math.sin(a) * r, -1.15); tw1.rotation.x = Math.PI / 2 + Math.cos(a) * 0.08; tw1.rotation.z = Math.sin(a) * 0.08; tail.add(tw1); }
  const band = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.35, 14), M(gold ? 0xe6b422 : 0x333333, 0.3, { metalness: 0.85, surface: 'none' }), 0, 0, -4.1); band.rotation.x = Math.PI / 2; g.add(band);
  const tip = mesh(new THREE.SphereGeometry(0.15, 10, 8), wood, 0, 0, 4.2); g.add(tip);
  g.scale.setScalar(s); return shadowed(g);
}
export function quaffle({ r = 0.9 } = {}) { const g = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(r, 24, 18), M(0xa8221c, 0.45, { surface: 'plastic' }), 0, r, 0); g.add(b); const sm = M(0x6a1410, 0.5); for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(r * 1.001, 0.04, 6, 36), sm, 0, r, 0); t.rotation.set(i * 1.05, i * 0.7, 0); g.add(t); } g.userData.spin = b; g.userData.radius = r; return shadowed(g); }
export function bludger({ r = 0.95 } = {}) { const g = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(r, 24, 18), M(0x1d1f26, 0.3, { metalness: 0.85, surface: 'metal' }), 0, r, 0); g.add(b); for (let i = 0; i < 18; i++) { const a = i * 2.4, bb = Math.acos(1 - 2 * (i + 0.5) / 18); const rv = mesh(new THREE.SphereGeometry(0.1, 6, 5), M(0x555a66, 0.3, { metalness: 0.9, surface: 'none' }), Math.sin(bb) * Math.cos(a) * r, r + Math.cos(bb) * r, Math.sin(bb) * Math.sin(a) * r); g.add(rv); } g.userData.spin = b; g.userData.radius = r; return shadowed(g); }
export function goldenSnitch({ r = 0.55 } = {}) {
  const g = new THREE.Group(), gold = M(0xf0c020, 0.2, { metalness: 0.95, surface: 'none', emissive: 0x6a4a00, emissiveIntensity: 0.55 });
  g.add(mesh(new THREE.SphereGeometry(r, 22, 16), gold, 0, r, 0));
  const wings = [-1, 1].map((sx) => { const w = new THREE.Group(); w.position.set(sx * r * 0.9, r, 0); g.add(w); const wm = new THREE.MeshStandardMaterial({ color: 0xf6e8a0, emissive: 0xffe9a0, emissiveIntensity: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.85, roughness: 0.4 }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), wm); pl.position.x = sx * 0.9; w.add(pl); const pl2 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), wm); pl2.position.set(sx * 0.65, 0, -0.35); pl2.rotation.y = 0.2; w.add(pl2); return w; });
  const gl = glowSprite(0xffdf70, 3.6); gl.position.y = r; g.add(gl);
  g.userData.radius = r; g.userData.tick = (t) => { const f = Math.sin(t * 70); wings[0].rotation.z = f * 0.7; wings[1].rotation.z = -f * 0.7; gl.scale.setScalar(3.4 + Math.sin(t * 9) * 0.5); };
  g.userData.tick(0); return g;
}

// ───────────────────────────── candles ─────────────────────────────
/** instanced floating candles with flickering flame glows (Points). area = [x0,y0,z0,x1,y1,z1] */
export function floatingCandles({ count = 160, area = [-30, 18, -60, 30, 30, 60], seed = 3, hex = 0xffb84a } = {}) {
  const g = new THREE.Group(), R = rng(seed), data = [];
  for (let i = 0; i < count; i++) data.push([area[0] + R() * (area[3] - area[0]), area[1] + R() * (area[4] - area[1]), area[2] + R() * (area[5] - area[2]), R() * 6.28, 0.6 + R() * 0.8, 0.8 + R() * 0.5]);
  const wax = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.24, 1.7, 8), M(0xf4ecd2, 0.7, { surface: 'none' }), count), flame = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a0, toneMapped: false }), count);
  const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const glow = new THREE.Points(pts, new THREE.PointsMaterial({ map: GLOW(hex), size: 3.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.75 }));
  glow.frustumCulled = false; wax.frustumCulled = flame.frustumCulled = false; g.add(wax, flame, glow);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  g.userData.tick = (t) => {
    const arr = pts.attributes.position.array;
    data.forEach(([x, y, z, ph, sp, fl], i) => { const yy = y + Math.sin(t * 0.7 * sp + ph) * 0.9; wax.setMatrixAt(i, m4.compose(p.set(x, yy, z), q, s)); const f = 1 + Math.sin(t * 17 * fl + ph * 3) * 0.18 + Math.sin(t * 29 + ph) * 0.1; flame.setMatrixAt(i, m4.compose(p.set(x, yy + 1.15, z), q, s.set(0.8, 1.6 * f, 0.8))); s.set(1, 1, 1); arr[i * 3] = x; arr[i * 3 + 1] = yy + 1.25; arr[i * 3 + 2] = z; });
    wax.instanceMatrix.needsUpdate = flame.instanceMatrix.needsUpdate = true; pts.attributes.position.needsUpdate = true;
  };
  g.userData.tick(0); return g;
}

// ───────────────────────────── instanced people ─────────────────────────────
/** spots: [[x, y, z, ry, hexRobe, hexHair]] ; people sit (y as given), stand up at `standAt` (rise `rise`), cheer between cheerAt and cheerEnd */
export function instancedPeople({ spots = [], standAt = Infinity, cheerAt = Infinity, cheerEnd = Infinity, rise = 1.1, seed = 4 } = {}) {
  const g = new THREE.Group(), R = rng(seed), n = spots.length;
  const torso = new THREE.InstancedMesh(rbox(1.5, 1.9, 1.0, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.8 }), n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 12, 10), M(0xf0c8a0, 0.6, { surface: 'none' }), n), hair = new THREE.InstancedMesh(new THREE.SphereGeometry(0.66, 10, 8, 0, 6.283, 0, 1.7), new THREE.MeshStandardMaterial({ roughness: 0.85 }), n), arms = new THREE.InstancedMesh(rbox(0.38, 1.5, 0.38, 0.12), new THREE.MeshStandardMaterial({ roughness: 0.8 }), n * 2), legs = new THREE.InstancedMesh(rbox(1.3, 1.4, 0.5, 0.1), new THREE.MeshStandardMaterial({ roughness: 0.9, color: 0x222428 }), n);
  const col = new THREE.Color(), skins = [0xf0c8a0, 0xd9a273, 0xa8693c, 0xf6d2b0, 0x7a4a2a];
  spots.forEach(([x, y, z, ry, c, h], i) => { torso.setColorAt(i, col.set(c)); arms.setColorAt(i * 2, col.set(c)); arms.setColorAt(i * 2 + 1, col.set(c)); head.setColorAt(i, col.set(skins[Math.floor(R() * skins.length)])); hair.setColorAt(i, col.set(h)); });
  [torso, head, hair, arms, legs].forEach((m) => { m.frustumCulled = false; g.add(m); });
  const ph = spots.map(() => R() * 6.28), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  g.userData.tick = (t) => {
    const stand = smooth(clamp01((t - standAt) / rise)), cheer = t >= cheerAt && t < cheerEnd;
    spots.forEach(([x, y, z, ry], i) => {
      const k = stand * 1.0, hop = (cheer ? Math.abs(Math.sin(t * 6 + ph[i])) * 0.5 : Math.sin(t * 1.4 + ph[i]) * 0.04) * (k > 0.5 ? 1 : 0.4), yy = y + k * 1.3 + hop;
      q.setFromAxisAngle(up, ry);
      torso.setMatrixAt(i, m4.compose(p.set(x, yy, z), q, one)); head.setMatrixAt(i, m4.compose(p.set(x, yy + 1.5, z), q, one)); hair.setMatrixAt(i, m4.compose(p.set(x, yy + 1.58, z), q, one));
      legs.setMatrixAt(i, m4.compose(p.set(x, yy - 1.2 + (1 - k) * 0.0, z), q, one));
      for (const sx of [-1, 1]) { e.set(cheer ? -2.7 + Math.sin(t * 9 + ph[i] + sx) * 0.4 : -0.15, 0, sx * (cheer ? 0.3 : 0.06)); const qq = new THREE.Quaternion().setFromEuler(e).premultiply(q); const off = new THREE.Vector3(sx * 1.0, 0.65, 0).applyQuaternion(q); arms.setMatrixAt(i * 2 + (sx > 0 ? 1 : 0), m4.compose(p.set(x + off.x, yy + off.y, z + off.z), qq, one)); }
    });
    [torso, head, hair, arms, legs].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
  g.userData.tick(0); return g;
}

// ───────────────────────────── wand, owl, letter, hat ─────────────────────────────
/** a wand for the hand slot: grip at the origin, shaft along −Y; the tip glows at the times in `glow` ([[t0, t1], …]) */
export function wand({ len = 2.1, tip = 0xffffff, glow = [] } = {}) {
  const g = new THREE.Group(), wood = M(0x3a2414, 0.4, { surface: 'wood' });
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.11, len, 8), wood, 0, -len / 2 + 0.25, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.45, 8), M(0x20140a, 0.5), 0, 0.02, 0));
  g.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), M(0xc9a24a, 0.3, { metalness: 0.8, surface: 'none' }), 0, 0.28, 0));
  const gl = glowSprite(tip, 1.8); gl.position.y = -len + 0.25; g.add(gl); const core = mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: tip, toneMapped: false }), 0, -len + 0.25, 0); g.add(core);
  g.userData.tick = (t) => { const on = glow.some(([a, b]) => t >= a && t <= b); const k = on ? 1 + 0.25 * Math.sin(t * 40) : 0.0; gl.visible = on; core.scale.setScalar(on ? 1.6 : 1); gl.scale.setScalar(on ? 1.9 + Math.sin(t * 33) * 0.3 : 1.8); };
  g.userData.tick(0); return g;
}
export function owl({ s = 1 } = {}) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); rig.scale.setScalar(s);
  const W = M(0xf6f4ee, 0.85, { surface: 'fabric' }), G = M(0xc8c4b8, 0.85, { surface: 'fabric' }), Y = M(0xf2c230, 0.4), K = M(0x16120f, 0.3);
  const body = mesh(new THREE.SphereGeometry(1, 18, 14), W, 0, 0, 0); body.scale.set(0.9, 0.85, 1.5); rig.add(body);
  const head = mesh(new THREE.SphereGeometry(0.8, 18, 14), W, 0, 0.35, 1.45); rig.add(head);
  for (const sx of [-1, 1]) { rig.add(mesh(new THREE.SphereGeometry(0.28, 12, 10), Y, sx * 0.34, 0.5, 2.05)); rig.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), K, sx * 0.34, 0.5, 2.28)); const tuft = mesh(new THREE.ConeGeometry(0.16, 0.4, 5), G, sx * 0.5, 1.1, 1.3); rig.add(tuft); }
  const beak = mesh(new THREE.ConeGeometry(0.17, 0.4, 6), M(0x2a2420, 0.4), 0, 0.22, 2.3); beak.rotation.x = Math.PI / 2; rig.add(beak);
  const tail = mesh(rbox(0.9, 0.12, 1.5, 0.05), G, 0, -0.1, -1.7); tail.rotation.x = 0.15; rig.add(tail);
  const wings = [-1, 1].map((sx) => { const w = new THREE.Group(); w.position.set(sx * 0.7, 0.35, 0.1); rig.add(w); for (let i = 0; i < 6; i++) { const f = mesh(rbox(1.0 + i * 0.15, 0.08, 0.7 - i * 0.04, 0.03), i % 2 ? W : G, sx * (0.55 + i * 0.52), -i * 0.02, -0.1 - i * 0.18); w.add(f); } return w; });
  g.userData.tick = (t) => { const f = Math.sin(t * 9); wings[0].rotation.z = f * 0.75; wings[1].rotation.z = -f * 0.75; rig.position.y = Math.sin(t * 9 + 1.5) * 0.3; };
  g.userData.tick(0); return shadowed(g);
}
export function letter({ w = 2.4 } = {}) {
  const g = new THREE.Group();
  const t = cv(512, 340, (x, W, H) => { x.fillStyle = '#f2e6c4'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c8b27a'; x.lineWidth = 6; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = '#134a2a'; x.font = 'italic 34px Georgia, serif'; x.textAlign = 'center'; x.fillText('Mr H. Potter', W / 2, 130); x.fillText('The Cupboard under the Stairs', W / 2, 180); x.fillText('4 Privet Drive', W / 2, 230); });
  g.add(mesh(rbox(w, w * 0.66, 0.06, 0.02), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })));
  const seal = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 18), M(0xa81c1c, 0.4), 0, -w * 0.18, 0.04); seal.rotation.x = Math.PI / 2; g.add(seal);
  g.userData.tick = (tt) => { g.rotation.z = Math.sin(tt * 6) * 0.12; };
  return shadowed(g);
}
export function sortingHat({ s = 1, talkAt = Infinity, talkEnd = Infinity } = {}) {
  const g = new THREE.Group(), leather = M(0x6a4a2a, 0.9, { surface: 'fabric', repeat: 2 });
  const pts = [[2.6, 0], [2.5, 0.25], [2.0, 0.4], [1.8, 0.9], [1.45, 1.8], [1.1, 2.7], [0.78, 3.6], [0.5, 4.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const hat = mesh(new THREE.LatheGeometry(pts, 26), leather, 0, 0, 0); g.add(hat);
  const brim = mesh(new THREE.TorusGeometry(2.5, 0.22, 8, 36), M(0x543a1e, 0.9, { surface: 'fabric' }), 0, 0.12, 0); brim.rotation.x = Math.PI / 2; brim.scale.set(1, 1, 0.8); g.add(brim);
  const tip = new THREE.Group(); tip.position.set(0, 4.1, 0); g.add(tip); const tm = mesh(new THREE.ConeGeometry(0.62, 2.2, 14), leather, 0.55, 0.9, 0); tm.rotation.z = -0.8; tip.add(tm);
  const patches = [[0.9, 1.6, 0.9], [-1.0, 2.2, -0.4], [0.3, 0.9, -1.8], [-0.4, 3.0, 0.5]];
  patches.forEach(([x, y, z], i) => { const p = mesh(rbox(0.7, 0.55, 0.12, 0.04), M([0x7a5a34, 0x5a3e22][i % 2], 0.95, { surface: 'fabric' }), x, y, z); p.lookAt(x * 3, y, z * 3); g.add(p); });
  const face = (open) => cv(256, 256, (x, W, H) => { x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, W, H); x.strokeStyle = '#2a1c0e'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(30, 80); x.quadraticCurveTo(70, 56, 110, 82); x.stroke(); x.beginPath(); x.moveTo(146, 82); x.quadraticCurveTo(186, 56, 226, 80); x.stroke(); x.lineWidth = 9; x.beginPath(); x.moveTo(60, 100); x.quadraticCurveTo(90, 118, 120, 100); x.stroke(); x.beginPath(); x.moveTo(136, 100); x.quadraticCurveTo(166, 118, 196, 100); x.stroke(); if (open) { x.fillStyle = '#1c0e06'; x.beginPath(); x.ellipse(128, 190, 52, 40, 0, 0, 6.28); x.fill(); x.fillStyle = '#6a2a1c'; x.beginPath(); x.ellipse(128, 206, 34, 16, 0, 0, 6.28); x.fill(); } else { x.strokeStyle = '#2a1c0e'; x.lineWidth = 12; x.beginPath(); x.moveTo(60, 180); x.quadraticCurveTo(128, 214, 196, 180); x.stroke(); } });
  const fm = new THREE.MeshBasicMaterial({ map: face(false), transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }); const fclosed = fm.map, fopen = face(true);
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), fm); fp.position.set(0, 1.75, 1.42); fp.rotation.x = -0.22; g.add(fp);
  g.userData.tick = (t) => { const talk = t >= talkAt && t < talkEnd && Math.sin(t * 13) > -0.2; fm.map = talk ? fopen : fclosed; fm.needsUpdate = false; tip.rotation.z = Math.sin(t * 3) * 0.12 + (t >= talkAt && t < talkEnd ? Math.sin(t * 13) * 0.1 : 0); };
  g.scale.setScalar(s); return shadowed(g);
}
export function stool() { const g = new THREE.Group(), w = M(0x6a4326, 0.8, { surface: 'wood' }); g.add(mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.35, 20), w, 0, 2.7, 0)); for (let i = 0; i < 3; i++) { const a = i * 2.094; const l = mesh(new THREE.CylinderGeometry(0.2, 0.28, 2.7, 8), w, Math.cos(a) * 1.3, 1.35, Math.sin(a) * 1.3); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); g.add(l); } return shadowed(g); }

// ───────────────────────────── portraits ─────────────────────────────
export function portrait({ w = 6, h = 8, seed = 1, who = 0 } = {}) {
  const g = new THREE.Group(), R = rng(seed + who * 13);
  const PAL = [{ robe: '#6a1c1c', hat: '#2a1a3a', hair: '#d8d4cc', skin: '#e8c8a0' }, { robe: '#1c3a6a', hat: '#1a2a4a', hair: '#8a5a2a', skin: '#d8b088' }, { robe: '#2a5a3a', hat: null, hair: '#2a1a12', skin: '#f0d0b0' }, { robe: '#5a3a1c', hat: '#3a2a14', hair: '#a8a8a8', skin: '#c89868' }][(who + seed) % 4];
  const paint = (pose) => cv(256, Math.round(256 * h / w), (x, W, H) => {
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a3a2a'); bg.addColorStop(1, '#1a2418'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(${30 + i * 8},${50 + i * 10},${30 + i * 5},0.6)`; x.beginPath(); x.moveTo(0, H * (0.55 + i * 0.05)); x.quadraticCurveTo(W * 0.5, H * (0.4 + i * 0.04 + R() * 0.05), W, H * (0.58 + i * 0.05)); x.lineTo(W, H); x.lineTo(0, H); x.fill(); }
    const cx = W / 2 + (pose === 1 ? 14 : pose === 2 ? -10 : 0), top = H * 0.2;
    x.fillStyle = PAL.robe; x.beginPath(); x.moveTo(cx - 80, H); x.quadraticCurveTo(cx - 76, H * 0.62, cx - 30, H * 0.58); x.lineTo(cx + 30, H * 0.58); x.quadraticCurveTo(cx + 76, H * 0.62, cx + 80, H); x.fill();
    x.fillStyle = PAL.hair; x.beginPath(); x.ellipse(cx, top + 62, 46, 54, 0, 0, 6.28); x.fill();
    x.fillStyle = PAL.skin; x.beginPath(); x.ellipse(cx, top + 66, 36, 44, pose === 1 ? 0.16 : 0, 0, 6.28); x.fill();
    if (PAL.hat) { x.fillStyle = PAL.hat; x.beginPath(); x.moveTo(cx - 58, top + 30); x.lineTo(cx + 6, top - 52); x.lineTo(cx + 58, top + 30); x.closePath(); x.fill(); x.fillRect(cx - 62, top + 26, 124, 10); }
    x.fillStyle = '#fff'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(cx + sx * 15, top + 62, 8, pose === 3 ? 1.5 : 6, 0, 0, 6.28); x.fill(); } x.fillStyle = '#1a1a1a'; for (const sx of [-1, 1]) { x.beginPath(); x.arc(cx + sx * 15 + (pose === 1 ? 5 : pose === 2 ? -5 : 0), top + 62, 3.4, 0, 6.28); x.fill(); }
    x.strokeStyle = '#6a3a2a'; x.lineWidth = 3; x.beginPath(); x.arc(cx + (pose === 1 ? 6 : 0), top + 84, 9, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    if (pose === 1) { x.fillStyle = PAL.skin; x.beginPath(); x.ellipse(cx + 50, top + 82, 14, 20, 0.5, 0, 6.28); x.fill(); }
  });
  const frames = [paint(0), paint(1), paint(2), paint(3)];
  const gold = M(0xc9a24a, 0.35, { metalness: 0.8, surface: 'none' });
  g.add(mesh(rbox(w + 1.4, h + 1.4, 0.5, 0.2), gold, 0, h / 2, 0)); g.add(mesh(rbox(w + 0.6, h + 0.6, 0.55, 0.1), M(0x3a2410, 0.6, { surface: 'wood' }), 0, h / 2, 0.02));
  for (let i = 0; i < 4; i++) { const k = (i % 2 ? -1 : 1); g.add(mesh(new THREE.SphereGeometry(0.4, 10, 8), gold, k * (w / 2 + 0.6), (i < 2 ? h + 0.4 : 0.1), 0.3)); }
  const pm = new THREE.MeshBasicMaterial({ map: frames[0], toneMapped: false, color: 0xcccccc }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); pl.position.set(0, h / 2, 0.32); g.add(pl);
  g.userData.tick = (t) => { const ph = t * 0.55 + who * 0.9 + seed; const u = (ph % 3 + 3) % 3; pm.map = u < 1.0 ? frames[0] : u < 1.6 ? frames[1] : u < 2.1 ? frames[2] : u < 2.3 ? frames[3] : frames[0]; };
  g.userData.tick(0); return shadowed(g, true, false);
}

// ───────────────────────────── Hagrid's hut, cauldron, potions ─────────────────────────────
export function hagridHut({ s = 1, seed = 6 } = {}) {
  const g = new THREE.Group(), R = rng(seed), body = new THREE.Group(); g.add(body); body.scale.setScalar(s);
  body.add(mesh(new THREE.CylinderGeometry(9.5, 10.2, 8, 24), STONE(0x8a8272, 3), 0, 4, 0));
  const thatch = mesh(new THREE.ConeGeometry(12.5, 11, 24), M(0xb89a52, 0.95, { surface: 'bark', repeat: 6 }), 0, 13.4, 0); body.add(thatch);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283, st = mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.4, 4), M(0xd8b866, 0.9, { surface: 'none' }), Math.cos(a) * 12.0, 8.1, Math.sin(a) * 12.0); st.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); body.add(st); }
  body.add(mesh(rbox(3.6, 5.8, 0.6, 0.15), M(0x4a2c14, 0.7, { surface: 'wood' }), 0, 2.9, 10.0)); body.add(mesh(new THREE.TorusGeometry(1.8, 0.28, 8, 20, Math.PI), M(0x3a2410, 0.7, { surface: 'wood' }), 0, 5.8, 10.1));
  for (const sx of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.4, 16).rotateX(Math.PI / 2), M(0xffc66a, 0.4, { surface: 'none', emissive: 0xffa040, emissiveIntensity: 0.9 }), sx * 5.6, 5.0, 9.4); body.add(w); body.add(mesh(new THREE.TorusGeometry(1.15, 0.2, 8, 18), M(0x4a2c14, 0.7), sx * 5.6, 5.0, 9.5)); }
  const ch = mesh(rbox(2.4, 9, 2.4, 0.2), STONE(0x7a7466, 2), 6.0, 15, -3.5); body.add(ch);
  const sm = []; for (let i = 0; i < 18; i++) { const m = mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd, transparent: true, opacity: 0.45, depthWrite: false, roughness: 1 })); m.castShadow = false; body.add(m); sm.push(m); }
  // pumpkins + fence
  for (let i = 0; i < 9; i++) { const a = 0.6 + i * 0.42, r = 16 + R() * 7; const pk = mesh(new THREE.SphereGeometry(1.5 + R() * 1.4, 14, 10), M(0xe2801c, 0.6, { surface: 'none' }), Math.cos(a) * r + 6, 1.3, Math.sin(a) * r * 0.8 + 10); pk.scale.y = 0.78; body.add(pk); body.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 6), M(0x3f6a2a, 0.8), pk.position.x, 2.5, pk.position.z)); }
  for (let i = 0; i < 12; i++) { body.add(mesh(rbox(0.5, 3.2, 0.5, 0.1), M(0x6a4a2a, 0.85, { surface: 'wood' }), -13 + i * 2.4, 1.6, 17)); }
  body.add(mesh(rbox(29, 0.3, 0.3, 0.05), M(0x6a4a2a, 0.85, { surface: 'wood' }), 1, 2.6, 17));
  g.userData.tick = (t) => { sm.forEach((m, i) => { const u = ((t * 0.18 + i / 18) % 1), a = 1 + u * 4.2; m.position.set(6.0 + Math.sin(t * 0.6 + i) * 0.9 * u * 3, 19.5 + u * 22, -3.5 + Math.cos(t * 0.5 + i * 1.7) * u * 2); m.scale.setScalar(a); m.material.opacity = 0.5 * (1 - u) * Math.min(1, u * 8); }); };
  g.userData.tick(0); return shadowed(g);
}
export function cauldron({ s = 1, color = 0x5fe05a } = {}) {
  const g = new THREE.Group(), iron = M(0x1c1f24, 0.45, { metalness: 0.8, surface: 'metal' });
  const pts = [[0.01, 0], [1.1, 0.05], [2.2, 0.8], [2.7, 2.0], [2.5, 3.2], [2.7, 3.5]].map(([r, y]) => new THREE.Vector2(r, y));
  g.add(mesh(new THREE.LatheGeometry(pts, 24), iron, 0, 0.6, 0)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.add(mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.9, 6), iron, Math.cos(a) * 1.6, 0.3, Math.sin(a) * 1.6)); }
  const liq = mesh(new THREE.CircleGeometry(2.4, 28), new THREE.MeshBasicMaterial({ color, toneMapped: false }), 0, 3.85, 0); liq.rotation.x = -Math.PI / 2; g.add(liq);
  const bub = []; for (let i = 0; i < 12; i++) { const b = mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xc8ffc0, toneMapped: false, transparent: true, opacity: 0.8 })); b.castShadow = false; g.add(b); bub.push(b); }
  const gl = glowSprite(color, 9); gl.position.y = 4.6; g.add(gl); const lt = new THREE.PointLight(color, 70, 30, 1.8); lt.position.y = 5; g.add(lt);
  g.userData.tick = (t) => { bub.forEach((b, i) => { const u = ((t * 0.7 + i / 12 * 3) % 1); b.position.set(Math.cos(i * 2.3) * 1.5 * (0.4 + (i % 3) * 0.3), 3.9 + u * 1.4, Math.sin(i * 1.9) * 1.5 * (0.4 + (i % 3) * 0.3)); b.scale.setScalar(0.5 + (1 - u) * 0.9 * (0.6 + (i % 3) * 0.3)); b.material.opacity = 0.9 * (1 - u * u); }); lt.intensity = 60 + Math.sin(t * 4.1) * 14; gl.material.opacity = 0.75 + Math.sin(t * 3.3) * 0.15; };
  g.userData.tick(0); g.scale.setScalar(s); return g;
}
export function potionShelf({ w = 16, rows = 4, seed = 2 } = {}) {
  const g = new THREE.Group(), R = rng(seed), wood = M(0x4a2e18, 0.8, { surface: 'wood' });
  g.add(mesh(rbox(w, rows * 2.6 + 0.6, 1.8, 0.1), wood, 0, (rows * 2.6 + 0.6) / 2, -0.4));
  const cols = [0x5fe05a, 0xb040e0, 0xff7a30, 0x40c0ff, 0xff4a6a, 0xf0e050];
  for (let r = 0; r < rows; r++) { g.add(mesh(rbox(w - 0.4, 0.2, 1.7, 0.05), M(0x6a4326, 0.8, { surface: 'wood' }), 0, 0.5 + r * 2.6, 0.1)); for (let i = 0; i < Math.floor(w / 1.3); i++) { const c = cols[Math.floor(R() * cols.length)], h = 1.0 + R() * 0.9; const jar = mesh(new THREE.CylinderGeometry(0.4, 0.45, h, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }), -w / 2 + 1.1 + i * 1.3, 0.6 + r * 2.6 + h / 2, 0.15); g.add(jar); g.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.25, 8), M(0x6a4a2a, 0.8), jar.position.x, jar.position.y + h / 2 + 0.1, 0.15)); } }
  return shadowed(g);
}
