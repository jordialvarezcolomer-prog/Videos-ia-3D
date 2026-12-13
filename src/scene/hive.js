/**
 * HIVE ENVIRONMENT – hiveTree: the giant hollow tree where a whole civilisation lives (reference video v2, first 10 s).
 *   · a bark trunk (R=56) with a skylight at the top (y≈150) crossed by a web of rope bridges and ladders;
 *   · a SPIRAL terrace (8 turns, mossy ledge + rope railing) with ~550 instanced houses (mushrooms, cottages, acorns, towers);
 *   · the stained-glass acorn lantern hanging from the skylight on bamboo cables, a wooden street (the "ground") with big houses;
 *   · cyan light ribbons, hanging strings with bulbs, fireflies, petals, a dragonfly and a beetle.
 *   configure({ night:true }) switches to the night look (dark blue, glowing mushrooms, stars at the skylight).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const R_TRUNK = 72, H_TOP = 150, TURNS = 8, Y0 = 14, PITCH = (H_TOP - 14 - 16) / TURNS;
const cv = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };

/** instanced copy of a template group (every mesh becomes an InstancedMesh). tint parts take the per-instance colour */
function instance(template, mats, cols, parent, glow) {
  template.updateMatrixWorld(true);
  const out = [];
  template.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, mats.length);
    const m = new THREE.Matrix4();
    mats.forEach((mm, i) => { m.multiplyMatrices(mm, o.matrix); im.setMatrixAt(i, m); if (o.userData.tint) im.setColorAt(i, cols[i % cols.length]); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    parent.add(im); out.push(im);
    if (o.userData.glow) glow.push(o.material);
  });
}
const mk = (geo, mat, x = 0, y = 0, z = 0, tint = false, glow = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.updateMatrix(); m.userData.tint = tint; m.userData.glow = glow; return m; };

/** house archetypes, ~4 studs tall, door facing +Z */
function archetypes(glowMats) {
  const wall = (c) => M(c, 0.7);
  const dots = cv(128, 64, (x, W, H) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc((i * 37) % W, 8 + ((i * 23) % (H - 16)), 5 + (i % 3) * 2, 0, 7); x.fill(); } });
  const stripes = cv(64, 64, (x, W, H) => { x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; for (let i = 0; i < 8; i += 2) x.fillRect(i * 8, 0, 8, H); }, [1, 1]);
  const capMat = (map, e = 0) => new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: map });
  const doorM = M(0x5a3a22, 0.8);
  const T = [];
  // 1 · mushroom house
  { const g = new THREE.Group(); const cm = capMat(dots); glowMats.push(cm);
    g.add(mk(new THREE.CylinderGeometry(0.85, 0.95, 1.7, 14), wall(0xf6ecd6), 0, 0.85));
    g.add(mk(new THREE.SphereGeometry(1.7, 18, 10, 0, 6.2832, 0, 1.45), cm, 0, 1.7, 0, true, true));
    g.add(mk(new THREE.BoxGeometry(0.6, 1.0, 0.1), doorM, 0, 0.5, 0.9));
    g.add(mk(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10).rotateX(1.5708), M(0xffe9a0, 0.4, { emissive: 0xffd060, emissiveIntensity: 0.6 }), 0, 1.15, 0.93));
    T.push(g); }
  // 2 · cottage with a pitched roof
  { const g = new THREE.Group(); const rm = capMat(stripes); glowMats.push(rm);
    g.add(mk(new THREE.BoxGeometry(2.0, 1.7, 1.8), wall(0xdfe8c8), 0, 0.85));
    const roof = new THREE.ConeGeometry(1.75, 1.3, 4); roof.rotateY(Math.PI / 4); g.add(mk(roof, rm, 0, 2.3, 0, true, true));
    g.add(mk(new THREE.BoxGeometry(0.55, 0.95, 0.1), M(0xc8312f, 0.7), 0, 0.48, 0.92));
    g.add(mk(new THREE.CircleGeometry(0.28, 12), M(0xffe9a0, 0.4, { emissive: 0xffd060, emissiveIntensity: 0.8 }), -0.6, 1.1, 0.91));
    T.push(g); }
  // 3 · acorn house (scaled cap)
  { const g = new THREE.Group(); const am = capMat(stripes); glowMats.push(am);
    g.add(mk(new THREE.SphereGeometry(1.15, 14, 10).scale(1, 1.15, 1), wall(0xf2dcb0), 0, 1.2));
    g.add(mk(new THREE.SphereGeometry(1.35, 16, 8, 0, 6.2832, 0, 1.25), am, 0, 1.75, 0, true, true));
    g.add(mk(new THREE.BoxGeometry(0.5, 0.85, 0.1), doorM, 0, 0.45, 1.08));
    T.push(g); }
  // 4 · little tower with a pointed hat
  { const g = new THREE.Group(); const cm = capMat(stripes); glowMats.push(cm);
    g.add(mk(new THREE.CylinderGeometry(0.8, 0.9, 2.3, 12), wall(0xf4efe2), 0, 1.15));
    g.add(mk(new THREE.ConeGeometry(1.1, 1.8, 12), cm, 0, 3.15, 0, true, true));
    g.add(mk(new THREE.SphereGeometry(0.22, 8, 6), M(0xffd24a, 0.4, { emissive: 0xffd24a, emissiveIntensity: 0.5 }), 0, 4.15));
    g.add(mk(new THREE.BoxGeometry(0.5, 0.9, 0.1), M(0xc8312f, 0.7), 0, 0.46, 0.86));
    g.add(mk(new THREE.CircleGeometry(0.22, 10), M(0xffe9a0, 0.4, { emissive: 0xffd060, emissiveIntensity: 0.8 }), 0, 1.7, 0.86));
    T.push(g); }
  return T;
}

function barkTexture() {
  const r = rng(3);
  return cv(512, 1024, (x, W, H) => {
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5a6a2a'); gr.addColorStop(0.5, '#8a5a2c'); gr.addColorStop(1, '#6a4020'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 110; i++) { x.fillStyle = i % 3 ? 'rgba(50,25,8,0.35)' : 'rgba(190,130,70,0.22)'; x.fillRect(r() * W, 0, 3 + r() * 9, H); }
    for (let i = 0; i < 70; i++) { const px = r() * W, py = r() * H, rr = 20 + r() * 60, g2 = x.createRadialGradient(px, py, 0, px, py, rr); g2.addColorStop(0, 'rgba(70,130,40,0.55)'); g2.addColorStop(1, 'rgba(70,130,40,0)'); x.fillStyle = g2; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  }, [8, 2]);
}
function glassTexture() {
  const r = rng(11), pts = Array.from({ length: 34 }, () => [r(), r()]);
  return cv(512, 512, (x, W, H) => {
    const img = x.createImageData(W, H);
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
      let d1 = 9, d2 = 9, id = 0;
      for (let k = 0; k < pts.length; k++) { for (const o of [-1, 0, 1]) { const dx = pts[k][0] + o - i / W, dy = pts[k][1] - j / H, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d; } }
      const edge = Math.sqrt(d2) - Math.sqrt(d1), p = (j * W + i) * 4, h = (id * 53) % 100 / 100;
      const line = edge < 0.012;
      img.data[p] = line ? 70 : 255; img.data[p + 1] = line ? 36 : 150 + h * 85; img.data[p + 2] = line ? 10 : 20 + h * 50; img.data[p + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }, [2, 1]);
}

export const HIVE_ENVIRONMENTS = {
  hiveTree() {
    const g = new THREE.Group(), R = rng(5), glowMats = [], night = { on: false }, live = [];
    // ── trunk wall ──
    const bt = barkTexture();
    const wallM = new THREE.MeshStandardMaterial({ map: bt, side: THREE.BackSide, roughness: 0.95, color: 0xffffff });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(R_TRUNK, R_TRUNK, H_TOP + 40, 72, 1, true), wallM); trunk.position.y = (H_TOP + 40) / 2 - 20; trunk.receiveShadow = true; trunk.userData.shell = true; g.add(trunk);
    // ── skylight: bark ceiling with a hole, bright sky behind, web of bridges across ──
    const ceil = new THREE.Mesh(new THREE.RingGeometry(30, R_TRUNK + 2, 64), new THREE.MeshStandardMaterial({ map: bt, side: THREE.DoubleSide, roughness: 0.95 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H_TOP + 2; ceil.userData.shell = true; g.add(ceil);
    const sky = new THREE.Mesh(new THREE.CircleGeometry(90, 48), new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false, fog: false })); sky.rotation.x = Math.PI / 2; sky.position.y = H_TOP + 30; sky.userData.shell = true; g.add(sky);
    const starTex = cv(512, 512, (x, W, H) => { const r = rng(2); x.fillStyle = '#071433'; x.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; x.beginPath(); x.arc(r() * W, r() * H, r() * 1.8 + 0.3, 0, 7); x.fill(); } });
    const plank = cv(64, 64, (x, W, H) => { x.fillStyle = '#d9a35a'; x.fillRect(0, 0, W, H); x.fillStyle = '#7a4a1e'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 8, W, 2); });
    const plankM = new THREE.MeshStandardMaterial({ map: plank, roughness: 0.8 });
    const strip = (len, w, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.4, w), plankM); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; strip(30, 2.4, Math.cos(a) * 15, H_TOP + 0.8, Math.sin(a) * 15, -a); }
    for (const rr of [12, 21, 30]) for (let k = 0; k < 6; k++) { const a = (k + 0.5) * Math.PI / 3; strip(rr * 1.0, 1.4, Math.cos(a) * rr * 0.866, H_TOP + 0.9, Math.sin(a) * rr * 0.866, -a - Math.PI / 2); }
    // ── bark moss + the spiral terrace ──
    const rN = R_TRUNK - 1.2, rW = 9, STEPS = TURNS * 96;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= STEPS; i++) {
      const u = i / 96, a = u * Math.PI * 2, y = Y0 + u * PITCH;
      for (const [rr, yy] of [[rN - rW, y + 0.4], [rN, y]]) { pos.push(Math.cos(a) * rr, yy, Math.sin(a) * rr); uv.push(i / 8, rr === rN ? 1 : 0); }
      if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const ledgeGeo = new THREE.BufferGeometry(); ledgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ledgeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ledgeGeo.setIndex(idx); ledgeGeo.computeVertexNormals();
    const grass = cv(128, 128, (x, W, H) => { x.fillStyle = '#5cc03a'; x.fillRect(0, 0, W, H); const r = rng(9); for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? '#3f9a2a' : '#86d84a'; x.fillRect(r() * W, r() * H, 3, 3 + r() * 5); } }, [1, 1]);
    const ledge = new THREE.Mesh(ledgeGeo, new THREE.MeshStandardMaterial({ map: grass, side: THREE.DoubleSide, roughness: 0.9 })); ledge.receiveShadow = true; g.add(ledge);
    // thick underside (bark) so the ledge has volume: a second strip below
    const under = ledge.clone(); under.position.y = -1.4; under.material = new THREE.MeshStandardMaterial({ color: 0x5a3a1a, side: THREE.DoubleSide, roughness: 1 }); g.add(under);
    // railing: posts + rope along the outer edge of the ledge
    const postM = M(0xb06a2a, 0.7), ropeM = M(0xf2e6c4, 0.8);
    const NP = TURNS * 60, posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.14, 1.4, 6), postM, NP), ropes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 0.1), ropeM, NP), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
    const edgeAt = (u, rr) => { const a = u * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * rr, Y0 + u * PITCH, Math.sin(a) * rr); };
    for (let i = 0; i < NP; i++) {
      const u = (i / NP) * TURNS, p = edgeAt(u, rN - rW + 0.6); mm.compose(new THREE.Vector3(p.x, p.y + 1.1, p.z), q.identity(), sc); posts.setMatrixAt(i, mm);
      const p2 = edgeAt(u + TURNS / NP, rN - rW + 0.6), c = p.clone().add(p2).multiplyScalar(0.5), len = p.distanceTo(p2);
      q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), p2.clone().sub(p).normalize()); mm.compose(new THREE.Vector3(c.x, c.y + 1.55, c.z), q, new THREE.Vector3(len, 1, 1)); ropes.setMatrixAt(i, mm);
    }
    g.add(posts, ropes);
    // ── houses on the spiral ──
    const T = archetypes(glowMats), per = [[], [], [], []], cols = [[], [], [], []];
    const caps = [0xd94a8c, 0xe0352f, 0x6a5adf, 0x3fa7ff, 0xf2a13a, 0x5fcf8a, 0xb070ff, 0xffd24a, 0x18c6b8].map((c) => new THREE.Color(c));
    const NH = TURNS * 84;
    for (let i = 0; i < NH; i++) {
      const u = (i / NH) * TURNS + R() * 0.004, a = u * Math.PI * 2, rr = rN - rW * (0.3 + R() * 0.35), y = Y0 + u * PITCH + 0.35, k = Math.floor(R() * 4), s = 1.5 + R() * 0.7;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a - Math.PI / 2 + (R() - 0.5) * 0.4), new THREE.Vector3(s, s, s));
      per[k].push(m); cols[k].push(caps[Math.floor(R() * caps.length)]);
    }
    T.forEach((t, k) => instance(t, per[k], cols[k], g, glowMats));
    // ── the ground street (wooden planks) + railing posts; big houses are placed by the episode (props) ──
    const planks = cv(512, 512, (x, W, H) => { x.fillStyle = '#e0a45a'; x.fillRect(0, 0, W, H); const r = rng(4); for (let i = 0; i < 11; i++) { x.fillStyle = `rgba(${90 + r() * 40},${50 + r() * 20},20,${0.22 + r() * 0.18})`; x.fillRect(0, i * 46, W, 3); } for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(120,70,25,0.12)'; x.fillRect(0, r() * H, W, 1 + r() * 2); } }, [7, 7]);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R_TRUNK + 2, 64), new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    // ── the lantern: stained-glass acorn hanging from the skylight ──
    const lan = new THREE.Group(); lan.position.y = 98; lan.scale.setScalar(0.8); g.add(lan);
    const gl = glassTexture(), glM = new THREE.MeshStandardMaterial({ map: gl, emissiveMap: gl, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3 });
    const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = (t - 0.5) * Math.PI; prof.push(new THREE.Vector2(Math.max(0.02, Math.cos(a) * 9.5 * (t < 0.5 ? 1 : 1 - (t - 0.5) * 0.9)), Math.sin(a) * 12.5 - (t > 0.5 ? (t - 0.5) * 6 : 0))); }
    lan.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 36), glM));
    const bars = M(0x7a4a1e, 0.6); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const b = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.28, 6, 28, Math.PI), bars); b.rotation.y = a; b.scale.set(0.95, 1.2, 1); lan.add(b); }
    const capL = new THREE.Mesh(new THREE.ConeGeometry(11.5, 5, 28, 1, true), M(0x2a9a98, 0.7, { side: THREE.DoubleSide })); capL.position.y = 13.6; lan.add(capL);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.6, 8, 32), M(0x3ab8b0, 0.6)); rim.rotation.x = Math.PI / 2; rim.position.y = 11.2; lan.add(rim);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe6a0).multiplyScalar(1.4), toneMapped: false })); bulb.position.y = 17.4; lan.add(bulb);
    const bal = new THREE.Mesh(new THREE.TorusGeometry(12.5, 0.5, 8, 40), M(0xb06a2a, 0.7)); bal.rotation.x = Math.PI / 2; bal.position.y = -1.5; lan.add(bal);
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 6), M(0xb06a2a, 0.7)); p.position.set(Math.cos(a) * 12.5, -0.7, Math.sin(a) * 12.5); lan.add(p); }
    const lanLight = new THREE.PointLight(0xffc860, 420, 150, 1.5); lanLight.position.y = 0; lan.add(lanLight);
    // bamboo cables from the skylight hub to the lantern, plus its lamp cord
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3, top = new THREE.Vector3(Math.cos(a) * 28, H_TOP + 0.5, Math.sin(a) * 28), bot = new THREE.Vector3(Math.cos(a) * 3, 114, Math.sin(a) * 3), d = top.clone().sub(bot);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, d.length(), 6), M(0x8a8a3a, 0.7)); b.position.copy(top.clone().add(bot).multiplyScalar(0.5)); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(b); }
    // ── ribbons of light + hanging strings with bulbs ──
    const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9ee8ff).multiplyScalar(1.6), transparent: true, opacity: 0.85, toneMapped: false });
    for (const [bx, bz, h] of [[-16, -14, 100], [18, -6, 118], [3, 30, 92]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, h, 8), beamM); b.position.set(bx, H_TOP - h / 2 - 4, bz); g.add(b); const rg = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.2, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); rg.position.set(bx, H_TOP - h - 4, bz); g.add(rg); }
    const strM = new THREE.MeshBasicMaterial({ color: 0xf6f0d8, transparent: true, opacity: 0.55 });
    for (let k = 0; k < 70; k++) { const a = R() * 6.28, rr = 8 + R() * 56, h = 30 + R() * 100, b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 4), strM); b.position.set(Math.cos(a) * rr, H_TOP - h / 2, Math.sin(a) * rr); g.add(b);
      const bu = new THREE.Mesh(new THREE.SphereGeometry(0.5 + R() * 0.4, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color([0xff7ac8, 0x7ae0ff, 0xffd24a, 0xa890ff][k % 4]).multiplyScalar(1.5), toneMapped: false })); bu.position.set(b.position.x, H_TOP - h, b.position.z); g.add(bu); }
    // ── fireflies & petals ──
    const mkPoints = (n, col, size, spread) => { const pa = new Float32Array(n * 3), base = new Float32Array(n * 3), r = rng(n); for (let i = 0; i < n; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * (R_TRUNK - 6); base[i * 3] = Math.cos(a) * rr; base[i * 3 + 1] = 4 + r() * (H_TOP - 8); base[i * 3 + 2] = Math.sin(a) * rr; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pa, 3));
      const c = cv(32, 32, (x) => { const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); });
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size, map: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })); pts.frustumCulled = false;
      const upd = (t) => { for (let i = 0; i < n; i++) { pa[i * 3] = base[i * 3] + Math.sin(t * 0.4 + i) * spread; pa[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.3 + i * 1.7) * spread * 1.4 - ((t * 0.6 * (i % 3)) % 1) * 0; pa[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.35 + i * 0.7) * spread; } geo.attributes.position.needsUpdate = true; };
      upd(0); g.add(pts); live.push(upd); return pts; };
    const flies = mkPoints(420, 0xfff0a0, 0.9, 2.5), petals = mkPoints(120, 0xff9ad0, 2.4, 3);
    // ── a dragonfly and a ladybird circling the lantern ──
    const bugs = [];
    const dragon = new THREE.Group(); { const bm = M(0x1ea890, 0.4); dragon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.12, 5.5, 8).rotateX(Math.PI / 2), bm)); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), M(0x2a6ac8, 0.4)); hd.position.z = 3; dragon.add(hd);
      const wingM = new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }); for (const s of [-1, 1]) for (const z of [0.6, 1.8]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), wingM); w.position.set(s * 2.4, 0.1, z); w.rotation.x = Math.PI / 2; dragon.add(w); } }
    const lady = new THREE.Group(); { lady.add(new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8).scale(1, 0.65, 1.2), M(0xd8281f, 0.4))); const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), M(0x14120f, 0.6)); h2.position.z = 1.4; lady.add(h2); for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), M(0x14120f, 0.6)); d.position.set(Math.cos(k * 1.1) * 0.7, 0.8, Math.sin(k * 1.1) * 0.8); lady.add(d); } }
    g.add(dragon, lady); bugs.push(dragon, lady);
    live.push((t) => { dragon.position.set(Math.cos(t * 0.5 + 1) * 24, 104 + Math.sin(t * 1.1) * 3, Math.sin(t * 0.5 + 1) * 24); dragon.rotation.y = -(t * 0.5 + 1) + Math.PI; lady.position.set(Math.cos(t * 0.7 + 3) * 17, 88 + Math.sin(t * 2) * 1.5, Math.sin(t * 0.7 + 3) * 17); lady.rotation.y = -(t * 0.7 + 3) + Math.PI; });
    const result = {
      group: g, lighting: 'hiveDay', lens: 'epic', ground: 0, spots: { street: [0, 20] }, cameraBounds: { x: [-68, 68], z: [-68, 68] },
      update: (t) => { live.forEach((f) => f(t)); },
      configure: (p) => {
        night.on = !!p.night;
        const gl2 = night.on ? 1.0 : 0.0;
        glowMats.forEach((m) => { m.emissiveIntensity = night.on ? 0.4 : 0.0; });
        glM.emissiveIntensity = night.on ? 0.9 : 0.55; lanLight.intensity = night.on ? 900 : 420;
        sky.material.map = night.on ? starTex : null; sky.material.color.set(night.on ? 0xffffff : 0xfff6dc); sky.material.needsUpdate = true;
        flies.material.opacity = night.on ? 1 : 0.5; petals.visible = !night.on;
        wallM.color.set(night.on ? 0x5a5a9a : 0xffffff); ceil.material.color.set(night.on ? 0x4a4a8a : 0xffffff); under.material.color.set(night.on ? 0x2a2040 : 0x5a3a1a); ledge.material.color.set(night.on ? 0x6a8aa0 : 0xffffff);
      },
    };
    return result;
  },
};

/** a big "street" house from the archetypes (hero scale), colour tint in `color` */
export function hiveHouse({ kind = 0, size = 3.4, color = 0xd94a8c } = {}) {
  const gm = [], T = archetypes(gm), g = T[kind % 4].clone(true);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.userData.tint) { o.material = o.material.clone(); o.material.color.set(color); } } });
  g.scale.setScalar(size); return g;
}

/** wooden balcony with a rope railing (the foreground of the first shot): disc of planks, posts and rope */
export function hiveBalcony({ r = 11 } = {}) {
  const g = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ map: cv(256, 256, (x, W, H) => { x.fillStyle = '#e8a64e'; x.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(110,60,20,0.35)'; x.fillRect(i * 32, 0, 2, H); } }, [2, 2]), roughness: 0.8 });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.8, 40), pm); deck.position.y = -0.4; deck.receiveShadow = true; g.add(deck);
  const wood = M(0xb06a2a, 0.7), rope = M(0xf4ead0, 0.8);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.95) continue; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 8), wood); post.position.set(Math.cos(a) * (r - 0.6), 1.8, Math.sin(a) * (r - 0.6)); post.castShadow = true; g.add(post);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), wood); ball.position.set(post.position.x, 3.8, post.position.z); g.add(ball);
    const a2 = (k + 1) / 24 * Math.PI * 2, x1 = Math.cos(a) * (r - 0.6), z1 = Math.sin(a) * (r - 0.6), x2 = Math.cos(a2) * (r - 0.6), z2 = Math.sin(a2) * (r - 0.6);
    const len = Math.hypot(x2 - x1, z2 - z1), rp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 6), rope); rp.position.set((x1 + x2) / 2, 3.0 - 0.2, (z1 + z2) / 2); rp.rotation.z = Math.PI / 2; rp.rotation.y = -Math.atan2(z2 - z1, x2 - x1); g.add(rp); }
  return g;
}
