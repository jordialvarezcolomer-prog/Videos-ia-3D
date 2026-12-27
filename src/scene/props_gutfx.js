/**
 * Moving things inside Gorm: gutLungs (bellows that fill on `keys` [[t, 0..1]]), gutHeart (beats; faster after `fastAt`),
 * soupFall (the golden waterfall from his throat between `from` and `to`), noseAlarm (red beacons + shake after `at`).
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { bodyTop } from './giant_shape.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const mesh = (g, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const smooth = (x) => x * x * (3 - 2 * x);

export function gutLungs({ keys = [[0, 0.3]] } = {}) {
  const g = new THREE.Group(), skin = new THREE.MeshPhysicalMaterial({ color: 0xf08a9a, roughness: 0.38, clearcoat: 0.6 }), rope = M(0xd8c090, 0.8), wood = M(0x8a5a30, 0.8);
  const sacs = [-1, 1].map((s) => {
    const sac = new THREE.Group(); sac.position.set(s * 27, 21, 0); g.add(sac);
    const geo = new THREE.SphereGeometry(14, 56, 40), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.x, v.z), k = 1 + Math.sin(a * 9) * 0.035 + Math.sin(v.y * 0.7) * 0.03; p.setXYZ(i, v.x * k, v.y * 1.18, v.z * k); } geo.computeVertexNormals();
    const body = mesh(sac, geo, skin);
    for (let k = -2; k <= 2; k++) { const y = k * 5.6, r = 14.4 * Math.sqrt(Math.max(0.1, 1 - (y / 16.6) ** 2)); const band = mesh(body, new THREE.TorusGeometry(r, 0.35, 8, 56).rotateX(Math.PI / 2), rope, 0, y, 0); band.castShadow = false; }
    mesh(g, new THREE.CylinderGeometry(2.4, 3.4, 6, 18), wood, s * 27, 3, 0);
    mesh(g, new THREE.CylinderGeometry(1.4, 1.4, 16, 12), M(0xc46070, 0.4), s * 14, 37, 0).rotation.z = s * 1.1;
    return sac;
  });
  mesh(g, new THREE.CylinderGeometry(2.6, 2.6, 18, 16), M(0xc46070, 0.4), 0, 46, 0);
  const K = [...keys].sort((a, b) => a[0] - b[0]);
  const val = (t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) return K[i][1] + (K[i + 1][1] - K[i][1]) * smooth((t - K[i][0]) / (K[i + 1][0] - K[i][0])); return K[K.length - 1][1]; };
  g.userData.tick = (t) => { const f = val(t), s = 0.62 + f * 0.72; sacs.forEach((q, i) => { q.scale.set(s, 0.8 + f * 0.42, s); q.rotation.z = Math.sin(t * 17 + i) * 0.01 * f * f; }); };
  g.userData.tick(0);
  return g;
}

export function gutHeart({ fastAt = 1e9 } = {}) {
  const g = new THREE.Group(), red = new THREE.MeshPhysicalMaterial({ color: 0xc92636, roughness: 0.82, clearcoat: 0, emissive: 0x4a0008, emissiveIntensity: 0.35 }), heart = new THREE.Group(); heart.position.y = 20; g.add(heart);
  const s = new THREE.Shape(); s.moveTo(0, -11); s.bezierCurveTo(-4, -7, -13, -2, -13, 5); s.bezierCurveTo(-13, 12, -3, 14, 0, 7); s.bezierCurveTo(3, 14, 13, 12, 13, 5); s.bezierCurveTo(13, -2, 4, -7, 0, -11);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelThickness: 5, bevelSize: 3.4, bevelSegments: 12, curveSegments: 40 }); geo.center(); mesh(heart, geo, red);
  const vein = M(0xa01c34, 0.6), R = rng(9);
  for (const [x0, y0] of [[-7, 9], [7, 9], [0, 5], [-10, 3], [9, 2]]) { let x = x0, y = y0; const pts = []; for (let i = 0; i < 6; i++) { pts.push(new THREE.Vector3(x, y, 7.05 - i * 0.04)); x += -x0 * 0.09 + (R() - 0.5) * 2.4; y -= 1.7; } mesh(heart, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.24, 8), vein); }
  for (const [x, rz] of [[-6, 0.5], [6, -0.5]]) mesh(heart, new THREE.CylinderGeometry(2, 2.4, 12, 18), M(0xa8303c, 0.4), x, 14, 0).rotation.z = rz;
  g.userData.tick = (t) => { const f = t > fastAt ? 2.4 : 1.1, u = (t * f) % 1, k = Math.max(0, Math.sin(u * 18) * Math.exp(-u * 7)) + Math.max(0, Math.sin((u - 0.3) * 18) * Math.exp(-(u - 0.3) * 8)) * (u > 0.3 ? 0.6 : 0); heart.scale.setScalar(1 + k * 0.14); };
  g.userData.tick(0);
  return g;
}

export function soupFall({ from = 0, to = 1e9, height = 38, seed = 4 } = {}) {
  const g = new THREE.Group(), R = rng(seed), N = 520;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf8a828, roughness: 0.15, emissive: 0x8a4400, emissiveIntensity: 0.3 }), N); drops.frustumCulled = false; g.add(drops);
  const bits = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0xf0701c, roughness: 0.5 }), 14); bits.frustumCulled = false; g.add(bits);
  const D = Array.from({ length: N }, () => [(R() - 0.5) * 7, R(), (R() - 0.5) * 2.4, 0.6 + R() * 1.1]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  const place = (t, x, ph, z) => { const u = ((t * 0.9 + ph) % 1); return v.set(x * (0.7 + u * 0.8), height * (1 - u * u), z + u * 16); };
  g.userData.tick = (t) => {
    D.forEach(([x, ph, z, k], i) => { const u = (t * 0.9 + ph) % 1, on = t > from + u * 0.9 && t < to + u * 0.9; place(t, x, ph, z); drops.setMatrixAt(i, m4.compose(v, q.identity(), s.set(k, k * 1.7, k).multiplyScalar(on ? 1 : 0))); });
    for (let i = 0; i < 14; i++) { const [x, ph, z] = D[i * 7]; const u = (t * 0.9 + ph) % 1, on = t > from + u * 0.9 && t < to + u * 0.9; place(t, x, ph, z + 1.5); bits.setMatrixAt(i, m4.compose(v, q.setFromEuler(e.set(u * 9 + i, u * 5, i)), s.setScalar(on ? 1 : 0))); }
    drops.instanceMatrix.needsUpdate = bits.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0);
  return g;
}

export function noseAlarm({ at = 1e9 } = {}) {
  const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: 0x5a1010, toneMapped: false }), L = new THREE.PointLight(0xff2a1a, 0, 80, 1.6); L.position.set(0, 16, -4); g.add(L);
  for (const x of [-20, 20]) { mesh(g, new THREE.SphereGeometry(1.6, 16, 12), lamp, x, 16, -14); mesh(g, new THREE.CylinderGeometry(1.9, 1.9, 0.8, 16), M(0x444a55, 0.4), x, 14.4, -14); }
  g.userData.tick = (t) => { const on = t > at, k = on ? Math.max(0, Math.sin((t - at) * 14)) : 0; lamp.color.setRGB(0.35 + k * 2.4, 0.04, 0.02); L.intensity = k * 900; };
  g.userData.tick(0);
  return g;
}

/** the forty grandmas' scarf while they knit it: a long striped strip along +x that grows from `from` to `to` */
export function knitStrip({ len = 90, w = 16, from = 0, to = 1 } = {}) {
  const g = new THREE.Group(), cols = [0xd8473a, 0xf2c14a, 0x3a7bd0], n = Math.ceil(len / 3), parts = [];
  for (let i = 0; i < n; i++) { const m = mesh(g, new THREE.BoxGeometry(3.05, 1.1, w), M(cols[i % 3], 0.95, { surface: 'fabric' }), i * 3, 0.7 + Math.sin(i * 0.9) * 0.25, Math.sin(i * 0.35) * 2.5); parts.push(m); for (const sz of [-1, 1]) { const t = mesh(m, new THREE.CylinderGeometry(0.22, 0.22, 3.05, 8).rotateZ(Math.PI / 2), M(cols[(i + 1) % 3], 0.95), 0, 0.5, sz * w * 0.32); t.castShadow = false; } }
  g.userData.tick = (t) => { const k = 0.35 + 0.65 * Math.min(1, Math.max(0, (t - from) / Math.max(0.01, to - from))); parts.forEach((p, i) => { p.visible = i < n * k; }); };
  g.userData.tick(0);
  return g;
}

/** floppy empty flour sacks, a few knocked over, with a dusting of the last flour */
export function emptySacks({ n = 7, spread = 6, seed = 5 } = {}) {
  const g = new THREE.Group(), R = rng(seed), cloth = M(0xe2d2a8, 0.95, { surface: 'fabric' });
  for (let i = 0; i < n; i++) { const s = mesh(g, new THREE.SphereGeometry(1.2, 18, 12), cloth, (R() - 0.5) * spread * 2, 0.45, (R() - 0.5) * spread); s.scale.set(1.1, 0.34 + R() * 0.2, 0.85); s.rotation.y = R() * 3; const top = mesh(g, new THREE.ConeGeometry(0.55, 0.9, 10), cloth, s.position.x + 1.2, 0.5, s.position.z); top.rotation.z = -1.5; }
  const flour = mesh(g, new THREE.CircleGeometry(spread * 0.7, 24).rotateX(-Math.PI / 2), M(0xfaf6ea, 0.9), 0, 0.42, 0); flour.scale.z = 0.5; flour.castShadow = false;
  return g;
}

const soft = (() => { let t; return () => { if (t) return t; const c = hiCanvas(64); const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();

/** the blast of a giant sneeze: expanding rings of air and a cone of soft cloud, from the origin toward local +z, at `at` */
export function sneezeBoom({ at = 1e9, size = 60, seed = 6 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const rings = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false })); g.add(m); return m; });
  const puffs = Array.from({ length: 90 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), transparent: true, depthWrite: false, color: 0xf4faff })); g.add(s); return { s, a: R() * 6.28, r: Math.sqrt(R()), v: 0.6 + R() * 0.8, d: R() * 0.3, k: 0.5 + R() }; });
  g.userData.tick = (t) => {
    rings.forEach((m, i) => { const u = (t - at - i * 0.13) / 0.8, on = u > 0 && u < 1; m.visible = on; if (!on) return; const e = 1 - (1 - u) * (1 - u); m.position.z = e * size * 1.1; m.scale.setScalar(size * (0.12 + e * 0.62)); m.material.opacity = 0.55 * (1 - u); });
    for (const p of puffs) { const u = (t - at - p.d) / 1.3, on = u > 0 && u < 1; p.s.visible = on; if (!on) continue; const e = 1 - (1 - u) ** 3, rad = p.r * e * size * 0.55; p.s.position.set(Math.cos(p.a) * rad, Math.sin(p.a) * rad, e * size * 1.7 * p.v); p.s.scale.setScalar(size * 0.09 * p.k * (0.4 + e * 1.6)); p.s.material.opacity = 0.6 * (1 - u) * Math.min(1, u * 8); }
  };
  g.userData.tick(0);
  return g;
}

/** a little campfire with its warm light */
export function campfire({ s = 1 } = {}) {
  const g = new THREE.Group(), wood = M(0x6b4326, 0.9);
  for (let i = 0; i < 5; i++) mesh(g, new THREE.CylinderGeometry(0.22, 0.26, 2.6, 8), wood, 0, 0.35, 0).rotation.set(Math.PI / 2 - 0.25, (i / 5) * Math.PI * 2, 0, 'YXZ');
  const flames = [0xff6a10, 0xffa020, 0xffd860].map((c, i) => mesh(g, new THREE.ConeGeometry(0.9 - i * 0.25, 2.4 - i * 0.4, 10), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0.92 }), 0, 1.4 - i * 0.1, 0));
  const L = new THREE.PointLight(0xff9a40, 70, 30, 1.6); L.position.y = 3; g.add(L);
  g.userData.tick = (t) => { flames.forEach((f, i) => { const k = 1 + Math.sin(t * (11 + i * 4) + i) * 0.14 + Math.sin(t * 23 + i * 2) * 0.07; f.scale.set(1, k, 1); }); L.intensity = 70 * (1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 29) * 0.06); };
  g.userData.tick(0);
  g.scale.setScalar(s);
  return g;
}

/** what a giant sneeze leaves behind: glistening drops raining down over `area` around the prop, then small splats drying on him */
export function mucusRain({ at = 1e9, area = [40, 40], height = 50, n = 130, seed = 8, pose = 'sit', center = [0, 0] } = {}) {
  const g = new THREE.Group(), R = rng(seed), goo = new THREE.MeshPhysicalMaterial({ color: 0xaac850, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82 });
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), goo, n), splats = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), goo, n);
  drops.frustumCulled = splats.frustumCulled = false; g.add(drops, splats);
  const D = Array.from({ length: n }, () => [(R() - 0.5) * area[0], (R() - 0.5) * area[1], R() * 0.55, 0.45 + R() * 0.8, 0.75 + R() * 0.5, R() * 6.28]);
  let ground = null;                                     // where each drop lands: on his skin (computed once, in world space)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  g.userData.tick = (t) => {
    if (t >= at && !ground) ground = D.map(([x, z]) => { const y = bodyTop(center[0] + x, center[1] + z, pose); return y > 1 ? y : 0.6; });
    D.forEach(([x, z, dl, k, sp, ph], i) => { const u = (t - at - dl) / (0.9 / sp), fall = u > 0 && u < 1, hit = u >= 1, gy = (ground ? ground[i] : 0) - g.position.y;
      drops.setMatrixAt(i, m4.compose(v.set(x, gy + height * (1 - u * u), z), q.identity(), s.set(k * 0.8, k * 1.7, k * 0.8).multiplyScalar(fall ? 1 : 0)));
      const grow = hit && i % 3 === 0 ? Math.min(1, (u - 1) * 6) * Math.max(0.35, 1 - (u - 1) * 0.12) : 0;
      splats.setMatrixAt(i, m4.compose(v.set(x, gy + 0.05, z), q.setFromAxisAngle(up, ph), s.set(k * 1.5 * grow, k * 0.45 * grow, k * 0.9 * grow))); });
    drops.instanceMatrix.needsUpdate = splats.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0);
  return g;
}

/** a decorated fir with a star; bulbs twinkle */
export function xmasTree({ h = 22, seed = 3 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  mesh(g, new THREE.CylinderGeometry(h * 0.04, h * 0.05, h * 0.16, 10), M(0x6b4326, 0.9), 0, h * 0.08, 0);
  for (let i = 0; i < 4; i++) mesh(g, new THREE.ConeGeometry(h * (0.3 - i * 0.055), h * 0.34, 18), M(i % 2 ? 0x1f6b35 : 0x26803e, 0.8), 0, h * (0.28 + i * 0.17), 0);
  const cols = [0xff4a4a, 0xffd23f, 0x4fd1ff, 0xff8be0, 0xffffff], bulbs = [];
  for (let i = 0; i < 70; i++) { const u = R(), y = h * (0.14 + u * 0.76), rad = h * 0.3 * (1 - u * 0.86), a = R() * 6.28; const b = mesh(g, new THREE.SphereGeometry(h * 0.02, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % 5], toneMapped: false }), Math.cos(a) * rad, y, Math.sin(a) * rad); b.castShadow = false; bulbs.push(b); }
  const star = mesh(g, new THREE.OctahedronGeometry(h * 0.07), new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false }), 0, h * 0.98, 0); star.scale.z = 0.4;
  const L = new THREE.PointLight(0xffc870, 140, h * 2.4, 1.6); L.position.y = h * 0.6; g.add(L);
  g.userData.tick = (t) => { bulbs.forEach((b, i) => b.scale.setScalar(1 + Math.max(0, Math.sin(t * 4 + i * 1.7)) * 0.5)); star.rotation.y = t * 1.2; };
  g.userData.tick(0);
  return g;
}

/** giant barber's shears that snip (for keeping his eyebrows tidy) */
export function shears({ s = 1, speed = 2.2, phase = 0 } = {}) {
  const g = new THREE.Group(), steel = M(0xd5d9e0, 0.25, { metalness: 0.8 }), grip = M(0xd8473a, 0.6);
  const halves = [-1, 1].map((k) => { const h = new THREE.Group(); g.add(h); mesh(h, new THREE.ConeGeometry(0.32, 4.6, 4).rotateX(Math.PI / 2), steel, 0, 0, 2.4).scale.y = 0.35; mesh(h, new THREE.BoxGeometry(0.34, 0.2, 2.4), steel, k * 0.35, 0, -1.1); mesh(h, new THREE.TorusGeometry(0.62, 0.2, 8, 20).rotateX(Math.PI / 2), grip, k * 0.55, 0, -2.7); return { h, k }; });
  g.userData.tick = (t) => { const o = 0.05 + 0.32 * Math.abs(Math.sin(t * speed * Math.PI + phase)); halves.forEach(({ h, k }) => { h.rotation.y = k * o; }); };
  g.userData.tick(0);
  g.scale.setScalar(s);
  return g;
}
