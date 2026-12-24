/**
 * OGRE PROPS – "The Ogre's Cold" (original story and design).
 *  gorm        the giant: mottled moss-green skin, big round nose (turns red), small round ears, two little tusks, a sapling with two
 *              leaves on his bald head, brown tunic, stitched leather vest, belt, boots. Posed by `keys` = [[t, {param: value}]]
 *              (smooth interpolation, params keep their last value) – see DEF for the parameters. About 36 studs tall.
 *  windmill    stone tower mill; sails turn following `speed` keys [[t, radPerSecond]]
 *  bakeryRoof  a roof that flies off at `at`;  giantPie, barrels, flourSacks, breadPile
 *  soupPot     the fountain turned into a cauldron: vegetables drop in at `drops` times, steam rises; cheese at `cheeseAt`
 *  sneezeGust  a burst of white air streaks + leaves from a point at `at` toward +z
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 32, 24).scale(sx, sy, sz);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const speckle = (base, dots, n, rmin, rmax, seed) => cv(512, 512, (x, W, H) => { const R = rng(seed); x.fillStyle = base; x.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { x.fillStyle = dots[Math.floor(R() * dots.length)]; x.beginPath(); x.ellipse(R() * W, R() * H, rmin + R() * (rmax - rmin), (rmin + R() * (rmax - rmin)) * 0.8, R() * 3, 0, 7); x.fill(); } });
const weave = (base, a, b, seed) => cv(256, 256, (x, W, H) => { const R = rng(seed); x.fillStyle = base; x.fillRect(0, 0, W, H); for (let i = 0; i < H; i += 4) { x.fillStyle = R() < 0.5 ? a : b; x.globalAlpha = 0.35; x.fillRect(0, i, W, 2); } for (let i = 0; i < W; i += 4) { x.fillStyle = R() < 0.5 ? a : b; x.fillRect(i, 0, 2, H); } x.globalAlpha = 1; });
const std = (map, rough = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness: rough, bumpMap: map, bumpScale: 1.2, ...extra });

/** pose parameters and their defaults */
const DEF = {
  x: 0, z: 0, yaw: 0, y: 0, lie: 0, curl: 0, snore: 0, sit: 0, lean: 0, breathe: 1, headX: 0, headY: 0, headZ: 0,
  lsx: 0, lsz: 0.18, lel: -0.15, rsx: 0, rsz: -0.18, rel: -0.15,      // shoulders (pitch, spread) and elbows
  mouth: 0, smile: 1, eyes: 1, brow: 0, red: 0, twitch: 0, sail: 0, scarf: 0, sick: 0, step: 0,
};

export function gorm({ keys = [], s = 1 } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skinTex = speckle('#7da648', ['rgba(92,128,48,.55)', 'rgba(160,190,88,.45)', 'rgba(70,104,42,.35)', 'rgba(190,205,110,.3)'], 900, 3, 17, 11);
  const warts = rng(77);
  const skin = std(skinTex, 0.62, { bumpScale: 2.4 }), noseMat = std(speckle('#ffffff', ['rgba(220,225,200,.5)'], 300, 3, 10, 4), 0.5);
  const skinCol = new THREE.Color(0x7da648), redCol = new THREE.Color(0xe0524a);
  noseMat.color.copy(skinCol);
  const tunic = std(weave('#9a6a3e', '#b98a58', '#6e4626', 3), 0.92), vest = std(speckle('#5e3a1f', ['rgba(40,22,10,.45)', 'rgba(130,86,48,.4)'], 1400, 2, 9, 8), 0.55);
  const pants = std(weave('#6b5538', '#8a7350', '#463620', 9), 0.95), leather = std(speckle('#3f2a18', ['rgba(20,12,6,.5)', 'rgba(110,76,44,.35)'], 900, 2, 8, 21), 0.5);
  const thread = M(0xe6c58c, 0.8), dark = M(0x1c130d, 0.5), white = M(0xfdfbf2, 0.3), gold = M(0xd9a93c, 0.3, { metalness: 0.75 }), tooth = M(0xf4edd2, 0.35), leafM = M(0x57b83a, 0.6), stemM = M(0x7a5a30, 0.8);
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const o = mesh(geo, mat, x, y, z); p.add(o); return o; };
  const grp = (p, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };

  const hips = grp(body, 0, 12, 0);
  const freckle = M(0x688c34, 0.7);
  // legs
  const legs = [-1, 1].map((sx) => {
    const hip = grp(hips, sx * 3.4, 0, 0); add(hip, new THREE.CapsuleGeometry(2.6, 3.4, 8, 20), pants, 0, -2.6, 0);
    const knee = grp(hip, 0, -5.4, 0); add(knee, new THREE.CapsuleGeometry(2.25, 2.6, 8, 20), pants, 0, -2.0, 0);
    add(knee, new THREE.CylinderGeometry(2.55, 2.45, 3.2, 24), leather, 0, -4.4, 0); add(knee, new THREE.TorusGeometry(2.55, 0.28, 10, 28), vest, 0, -2.9, 0).rotation.x = Math.PI / 2;
    add(knee, ball(2.7, 1, 0.62, 1.35), leather, 0, -5.55, 0.9); add(knee, rbox(5.2, 0.6, 7.4, 0.28), dark, 0, -6.6, 0.95);
    return { hip, knee };
  });
  const torso = grp(hips);
  add(torso, ball(7.2, 1, 0.86, 0.9), tunic, 0, 3.4, 0.2);                    // belly
  add(torso, ball(6.9, 1.08, 0.92, 0.82), tunic, 0, 8.6, -0.1);               // chest
  add(torso, new THREE.CylinderGeometry(6.6, 7.7, 4.2, 32, 1, true), std(tunic.map, 0.92, { side: THREE.DoubleSide }), 0, -0.2, 0); // tunic skirt
  // vest: open leather waistcoat (two sides + back) with stitched edges
  const open = 1.15;
  const vestGeo = new THREE.SphereGeometry(7.35, 40, 28, Math.PI / 2 + open / 2, Math.PI * 2 - open, 0.42, 1.75); vestGeo.scale(1.08, 1.02, 0.92);
  add(torso, vestGeo, std(vest.map, 0.55, { side: THREE.DoubleSide }), 0, 6.3, 0);
  for (const sx of [-1, 1]) for (let i = 0; i < 13; i++) { const th = 0.62 + i * 0.11, ph = Math.PI / 2 + sx * (open / 2 + 0.07), r = 7.5; const st = add(torso, rbox(0.16, 0.5, 0.16, 0.06), thread, -r * Math.cos(ph) * Math.sin(th) * 1.08, 6.3 + r * Math.cos(th) * 1.02, r * Math.sin(ph) * Math.sin(th) * 0.92); st.rotation.z = sx * 0.5; }
  add(torso, new THREE.TorusGeometry(7.05, 0.75, 12, 48), leather, 0, 1.7, 0.2).rotation.x = Math.PI / 2;    // belt
  add(torso, rbox(2.6, 2.1, 0.7, 0.25), gold, 0, 1.7, 7.15); add(torso, rbox(1.3, 0.95, 0.8, 0.12), leather, 0, 1.7, 7.2);
  for (const [x, y] of [[-2.4, 10.4], [-2.0, 9.0]]) add(torso, ball(0.34), dark, x * 0.2, y, 6.0);       // tunic buttons
  add(torso, new THREE.TorusGeometry(3.2, 0.55, 10, 32), vest, 0, 13.0, 0.3).rotation.x = Math.PI / 2;  // collar
  // arms
  const arms = [-1, 1].map((sx) => {
    const sh = grp(torso, sx * 7.6, 10.8, 0); add(sh, ball(2.6), tunic);
    add(sh, new THREE.CapsuleGeometry(2.15, 3.2, 8, 20), tunic, 0, -2.6, 0);
    const el = grp(sh, 0, -5.6, 0); add(el, new THREE.TorusGeometry(2.0, 0.42, 10, 24), vest, 0, 0.2, 0).rotation.x = Math.PI / 2;
    add(el, new THREE.CapsuleGeometry(1.85, 3.0, 8, 20), skin, 0, -2.4, 0);
    add(el, new THREE.CylinderGeometry(2.0, 1.95, 1.3, 20), leather, 0, -3.6, 0);
    const hand = grp(el, 0, -5.8, 0); add(hand, ball(2.2, 1, 1.05, 0.85), skin);
    for (let f = 0; f < 3; f++) add(hand, new THREE.CapsuleGeometry(0.62, 0.9, 6, 12), skin, (f - 1) * 1.25, -2.0, 0.25);
    add(hand, new THREE.CapsuleGeometry(0.62, 0.7, 6, 12), skin, -sx * 2.0, -0.6, 0.6).rotation.z = -sx * 0.8;
    return { sh, el, hand };
  });
  // head
  const neck = grp(torso, 0, 13.0, 0.4); const head = grp(neck, 0, 5.2, 0.6);
  add(head, ball(5.6, 1.08, 0.98, 0.96), skin);
  add(head, ball(4.7, 1.22, 0.7, 0.95), skin, 0, -2.3, 0.5);                  // wide jaw
  for (const sx of [-1, 1]) add(head, ball(2.15, 1.05, 0.95, 0.85), skin, sx * 3.5, -1.3, 3.7);     // cheeks
  for (const sx of [-1, 1]) { const e = add(head, ball(1.6, 0.55, 1, 0.9), skin, sx * 6.05, 0.3, -0.2); e.rotation.z = -sx * 0.18; add(head, ball(0.85, 0.4, 1, 0.9), M(0x5f8436, 0.7), sx * 6.75, 0.3, 0.15); }
  const eyes = [-1, 1].map((sx) => {
    const g = grp(head, sx * 2.15, 1.35, 4.75); add(g, ball(1.2), white);
    const iris = grp(g, 0, 0, 1.05); add(iris, ball(0.6, 1, 1, 0.45), M(0x6a4420, 0.3)); add(iris, ball(0.34, 1, 1, 0.45), dark, 0, 0, 0.2); add(iris, ball(0.13), white, -0.18, 0.22, 0.38);
    const lid = add(g, new THREE.SphereGeometry(1.3, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), skin); const low = add(g, new THREE.SphereGeometry(1.28, 28, 18, 0, Math.PI * 2, Math.PI * 0.68, Math.PI * 0.32), skin);
    const lash = add(g, new THREE.TorusGeometry(1.02, 0.13, 8, 24, Math.PI * 0.75).rotateZ(Math.PI * 1.125), dark, 0, 0.15, 0.95);
    return { g, iris, lid, low, lash };
  });
  const brows = [-1, 1].map((sx) => add(head, new THREE.CapsuleGeometry(0.46, 1.9, 6, 12).rotateZ(Math.PI / 2), M(0x4a5a28, 0.85), sx * 2.3, 3.2, 5.0));
  const nose = grp(head, 0, -0.25, 5.6); add(nose, ball(1.75, 1.05, 0.95, 0.95), noseMat, 0, 0, 0.35); for (const sx of [-1, 1]) { add(nose, ball(0.85), noseMat, sx * 1.35, -0.35, 0); add(nose, ball(0.34, 1, 0.7, 0.6), dark, sx * 0.7, -1.3, 1.05); }
  const mouth = grp(head, 0, -3.15, 5.05);
  const hole = add(mouth, ball(1.0, 1, 1, 0.45), M(0x3a1612, 0.8), 0, 0, -0.1), tongue = add(mouth, ball(0.6, 1.3, 0.6, 0.5), M(0xd0605a, 0.6), 0, -0.3, 0.15);
  const smileArc = add(mouth, new THREE.TorusGeometry(2.3, 0.2, 8, 32, Math.PI * 0.72).rotateZ(Math.PI * 1.14), M(0x46662a, 0.7), 0, 1.9, 0.18);
  const tusks = [-1, 1].map((sx) => add(mouth, new THREE.ConeGeometry(0.36, 1.1, 12), tooth, sx * 1.75, 0.15, 0.3));
  for (let i = 0; i < 34; i++) { const th = 0.25 + warts() * 1.0, ph = warts() * 6.28, r = 5.55; const yy = r * Math.cos(th) * 0.98, zz = r * Math.sin(th) * Math.sin(ph) * 0.96; if (zz > 2.5 && yy < 4) continue; add(head, ball(0.1 + warts() * 0.17), freckle, r * Math.sin(th) * Math.cos(ph) * 1.08, yy, zz); }
  // sapling on the head
  const sprout = grp(head, 0.4, 5.3, 0); add(sprout, new THREE.CylinderGeometry(0.16, 0.24, 2.4, 8), stemM, 0, 1.1, 0);
  for (const sx of [-1, 1]) { const lf = add(sprout, ball(1.1, 1.3, 0.22, 0.75), leafM, sx * 1.25, 2.35 + sx * 0.2, 0); lf.rotation.z = sx * 0.38; }
  // worn by the sick ogre: the windmill sail and the knitted scarf
  const sail = grp(torso); const sailM = std(weave('#efe6cf', '#fffaf0', '#c9bb98', 14), 0.95, { side: THREE.DoubleSide });
  const sg = new THREE.SphereGeometry(8.3, 36, 20, Math.PI / 2 + 0.5, Math.PI * 2 - 1.0, 0.45, 2.0); sg.scale(1.14, 1.0, 1.0); add(sail, sg, sailM, 0, 6.0, -0.2);
  for (const a of [-1.9, -0.9, 0.9, 1.9]) add(sail, new THREE.TorusGeometry(8.35, 0.2, 6, 40, 2.0).rotateZ(Math.PI / 2 - 1.0).rotateY(Math.PI / 2), stemM, 0, 6.0, -0.2).rotation.y = a + Math.PI;
  const scarf = grp(neck, 0, 0.6, 0.2);
  [[0xd8473a, 0], [0xf2c14a, 1.0], [0x3a7bd0, 2.0]].forEach(([c, dy]) => add(scarf, new THREE.TorusGeometry(5.2 - dy * 0.18, 0.95, 14, 48), std(weave('#' + new THREE.Color(c).getHexString(), '#ffffff', '#000000', 30 + dy), 0.95), 0, dy * 0.95, 0).rotation.x = Math.PI / 2);
  const tail = add(scarf, rbox(2.6, 9, 0.8, 0.35), std(weave('#d8473a', '#ffffff', '#000000', 33), 0.95), 3.4, -4.0, 6.2); tail.rotation.z = 0.15;

  const K = [...keys].sort((a, b) => a[0] - b[0]);
  const tracks = {};
  for (const k of Object.keys(DEF)) { const tr = [[-99, DEF[k]]]; for (const [t, o] of K) if (o[k] !== undefined) tr.push([t, o[k]]); tracks[k] = tr; }
  const val = (k, t) => { const tr = tracks[k]; let i = 0; while (i + 1 < tr.length && tr[i + 1][0] <= t) i++; if (i + 1 >= tr.length) return tr[i][1]; const [t0, a] = tr[i], [t1, b] = tr[i + 1]; const from = Math.max(t0, t1 - Math.min(1.1, t1 - t0)); return a + (b - a) * smooth(clamp01((t - from) / Math.max(1e-3, t1 - from))); };
  root.userData.tick = (t) => {
    const P = {}; for (const k in DEF) P[k] = val(k, t);
    const br = Math.sin(t * (1.6 - P.snore * 0.2)) * P.breathe * (1 + P.snore * 1.4);
    body.position.set(P.x, P.y, P.z); body.rotation.set(0, P.yaw, P.lie * Math.PI / 2, 'YXZ');
    hips.position.y = 12 - P.sit * 7.4 + Math.abs(Math.sin(P.step * Math.PI)) * 0.5;
    legs.forEach((l, i) => { const sw = Math.sin(P.step * Math.PI + i * Math.PI); l.hip.rotation.x = -P.sit * 1.5 + sw * 0.35 - P.curl * (i ? 0.55 : 0.3); l.knee.rotation.x = P.sit * 0.9 + Math.max(0, -sw) * 0.5 + P.curl * (i ? 1.0 : 0.6); l.hip.rotation.z = (i ? 1 : -1) * P.sit * 0.22; });
    torso.rotation.x = P.lean + br * 0.012; torso.scale.set(1 + br * 0.012, 1 + br * 0.008, 1 + br * 0.018); torso.rotation.z = Math.sin(P.step * Math.PI) * 0.05 + Math.sin(t * 9) * 0.008 * P.sick;
    neck.rotation.set(P.headX - br * 0.01, P.headY + Math.sin(t * 0.7) * 0.04, P.headZ);
    const A = [[P.lsx, -P.lsz, P.lel], [P.rsx, -P.rsz, P.rel]];
    arms.forEach((a, i) => { const [x, z, e] = A[i]; a.sh.rotation.set(x + br * 0.015, 0, z + (i ? 1 : -1) * br * 0.01); a.el.rotation.x = e; });
    const blink = ((t + 0.6) % 3.3) < 0.13 ? 0 : 1, open = P.eyes * blink;
    eyes.forEach((e) => { e.lid.rotation.x = -Math.PI * 0.42 + (1 - Math.min(1, open)) * Math.PI * 0.94; e.g.scale.setScalar(1 + Math.max(0, open - 1) * 0.35); e.iris.position.x = Math.sin(t * 0.9) * 0.08; e.lash.visible = open < 0.12; e.iris.visible = open > 0.22; });
    brows.forEach((b, i) => { const sx = i ? 1 : -1; b.rotation.z = sx * P.brow * 0.42; b.position.y = 3.2 + Math.abs(P.brow) * 0.25 + Math.max(0, P.eyes - 1) * 0.9; });
    const mo = Math.max(0, P.mouth);
    hole.scale.set(1.3 + mo * 1.2, 0.02 + mo * 1.9, 1); hole.position.y = -mo * 0.7; hole.visible = mo > 0.04; tongue.visible = mo > 0.35; tongue.position.y = -mo * 1.9;
    smileArc.visible = mo < 0.25; smileArc.scale.set(1, P.smile, 1); smileArc.position.y = 1.9 * P.smile;
    tusks.forEach((q) => { q.position.y = 0.15 - mo * 2.1; });
    noseMat.color.copy(skinCol).lerp(redCol, clamp01(P.red)); noseMat.map = P.red > 0.5 ? null : noseMat.map;
    const tw = P.twitch * Math.sin(t * 38); nose.rotation.z = tw * 0.12; nose.position.x = tw * 0.22; nose.scale.setScalar(1 + P.red * 0.07 + Math.abs(tw) * 0.05);
    sprout.rotation.z = Math.sin(t * 2.1) * 0.07 - P.lean * 0.5; sprout.rotation.x = -P.mouth * 0.5;
    sail.visible = P.sail > 0.5; scarf.visible = P.scarf > 0.5;
  };
  root.scale.setScalar(s); root.userData.tick(0);
  return root;
}

// ───────────────────────────── windmill ─────────────────────────────
export function ogreMill({ h = 26, speed = [[0, 0.8]] } = {}) {
  const g = new THREE.Group();
  const stone = std(speckle('#cdbfa2', ['rgba(120,105,80,.4)', 'rgba(235,225,200,.5)'], 700, 5, 18, 41), 0.9);
  g.add(mesh(new THREE.CylinderGeometry(4.6, 6.8, h, 24), stone, 0, h / 2, 0));
  g.add(mesh(new THREE.ConeGeometry(6.2, 6.5, 24), M(0xa8442c, 0.7, { surface: 'stone' }), 0, h + 3.2, 0));
  g.add(mesh(rbox(3, 5, 0.6, 0.2), M(0x6b4326, 0.8, { surface: 'wood' }), 0, 2.6, 6.5));
  for (const y of [h * 0.42, h * 0.68]) g.add(mesh(new THREE.CircleGeometry(1.2, 20), M(0x2a3a55, 0.3), 0, y, 6.8 - (y / h) * 2.2 + 0.05));
  const hub = new THREE.Group(); hub.position.set(0, h - 2.5, 6.4); g.add(hub);
  hub.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 2, 16).rotateX(Math.PI / 2), M(0x5a3a20, 0.7), 0, 0, 0));
  const cloth = M(0xf2ead2, 0.9, { surface: 'fabric', side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; hub.add(arm); arm.add(mesh(rbox(0.6, 17, 0.5, 0.15), M(0x6b4326, 0.8, { surface: 'wood' }), 0, 8.5, 0.9)); arm.add(mesh(new THREE.PlaneGeometry(3.8, 12), cloth, 2.1, 10, 0.95)); for (let k = 0; k < 7; k++) arm.add(mesh(rbox(4.0, 0.22, 0.2, 0.05), M(0x6b4326, 0.8), 2.1, 4.2 + k * 1.95, 1.05)); }
  const sp = [...speed].sort((a, b) => a[0] - b[0]);
  g.userData.tick = (t) => { let a = 0, pt = 0, v = sp[0][1]; for (const [k, s] of sp) { if (k >= t) break; if (k > pt) { a += v * (k - pt); pt = k; } v = s; } a += v * Math.max(0, t - pt); hub.rotation.z = -a; };
  g.userData.tick(0);
  return g;
}

export function bakeryRoof({ w = 12, d = 10, at = 1e9 } = {}) {
  const g = new THREE.Group(), r = new THREE.Group(); g.add(r);
  const roof = mesh(new THREE.CylinderGeometry(0.02, w * 0.78, 5, 4, 1), M(0xc4452f, 0.7, { surface: 'stone', flatShading: true }), 0, 2.5, 0); roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; r.add(roof);
  r.add(mesh(rbox(1.4, 3, 1.4, 0.15), M(0x9a5a44, 0.85, { surface: 'brick' }), 2.5, 3.4, -1));
  g.userData.tick = (t) => { const u = Math.max(0, t - at); r.position.set(u * 9, u * 26 - u * u * 7, -u * 12); r.rotation.set(u * 2.4, u * 1.6, u * 3.1); };
  g.userData.tick(0);
  return g;
}

export function giantPie({ r = 5, balloons = false } = {}) {
  const g = new THREE.Group(), crust = std(speckle('#d99a4a', ['rgba(150,90,30,.45)', 'rgba(250,200,120,.5)'], 500, 4, 14, 51), 0.7);
  g.add(mesh(new THREE.CylinderGeometry(r, r * 0.8, 1.8, 40), crust, 0, 0.9, 0));
  g.add(mesh(new THREE.TorusGeometry(r, 0.55, 12, 48).rotateX(Math.PI / 2), crust, 0, 1.85, 0));
  g.add(mesh(new THREE.CylinderGeometry(r - 0.3, r - 0.3, 0.2, 40), M(0x9b2a3a, 0.35), 0, 1.75, 0));
  for (let i = -3; i <= 3; i++) for (const a of [0.7, -0.7]) { const len = 2 * Math.sqrt(r * r - (i * r / 4) ** 2); const s = mesh(rbox(len, 0.3, 0.55, 0.12), crust, 0, 2.0 + (a > 0 ? 0.08 : 0), 0); s.rotation.y = a; s.position.set(Math.sin(a) * (i * r / 4), s.position.y, Math.cos(a) * (i * r / 4)); g.add(s); }
  if (balloons) { // the town floats it up to him
    const cols = [0xe23b3b, 0x2f6fc0, 0xf2c14a, 0x3a9a4a, 0x9a4fc0, 0xf08030], string = M(0x6b5030, 0.9);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28, rad = r * (i % 2 ? 1.02 : 0.9), x = Math.cos(a) * rad, z = Math.sin(a) * rad, top = new THREE.Vector3(x * 1.45, 6.2 + (i % 3) * 1.1, z * 1.45), foot = new THREE.Vector3(x, 1.6, z);
      const line = mesh(new THREE.CylinderGeometry(0.035, 0.035, top.distanceTo(foot), 5), string); line.position.copy(top).lerp(foot, 0.5); line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize()); g.add(line);
      g.add(mesh(ball(1.05, 1, 1.22, 1), M(cols[i % 6], 0.28, { surface: 'plastic' }), top.x, top.y + 1.1, top.z)); }
  }
  return g;
}

export function barrels({ n = 24, spread = 9, seed = 3 } = {}) {
  const g = new THREE.Group(), R = rng(seed), wood = M(0x9a6234, 0.75, { surface: 'wood' }), hoop = M(0x3a3a42, 0.4, { metalness: 0.7 });
  for (let i = 0; i < n; i++) { const b = new THREE.Group(); b.position.set((R() - 0.5) * spread * 2, 1.4 + (i % 5 === 4 ? 2.6 : 0), (R() - 0.5) * spread); b.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.7, 16), wood)); b.add(mesh(new THREE.CylinderGeometry(1.18, 1.18, 1.2, 16), wood)); for (const y of [-1, 0, 1]) b.add(mesh(new THREE.TorusGeometry(y ? 1.04 : 1.2, 0.09, 6, 24).rotateX(Math.PI / 2), hoop, 0, y * 1.0, 0)); g.add(b); }
  return g;
}

function loaf(R) { const l = new THREE.Group(), c = M(0xd9933f, 0.65, { surface: 'fabric' }); l.add(mesh(ball(0.8, 1.6, 0.8, 1), c)); for (let i = -1; i <= 1; i++) { const s = mesh(rbox(0.16, 0.12, 1.2, 0.05), M(0xf4d08a, 0.7), i * 0.55, 0.62, 0); s.rotation.y = 0.5; l.add(s); } l.rotation.y = R() * 6.28; return l; }
export function breadPile({ n = 70, seed = 9 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  for (let i = 0; i < n; i++) { const u = i / n, rad = (1 - u) * 7 * Math.sqrt(R()), a = R() * 6.28, l = loaf(R); l.position.set(Math.cos(a) * rad, 0.6 + u * 6 * (0.6 + R() * 0.4), Math.sin(a) * rad); g.add(l); }
  return g;
}

export function ogreBroth({ r = 9, drops = [], cheeseAt = 1e9, seed = 5 } = {}) {
  const g = new THREE.Group(), R = rng(seed), iron = M(0x34343c, 0.35, { metalness: 0.65 });
  g.add(mesh(new THREE.CylinderGeometry(r, r * 0.82, r * 0.75, 40, 1, true), M(0x34343c, 0.35, { metalness: 0.65, side: THREE.DoubleSide }), 0, r * 0.45, 0));
  g.add(mesh(new THREE.TorusGeometry(r, 0.55, 12, 48).rotateX(Math.PI / 2), iron, 0, r * 0.83, 0));
  const soup = mesh(new THREE.CircleGeometry(r - 0.3, 40).rotateX(-Math.PI / 2), M(0xe8952a, 0.55, { emissive: 0x6a3000, emissiveIntensity: 0.28 }), 0, r * 0.72, 0); g.add(soup);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28; const fl = mesh(new THREE.ConeGeometry(0.7, 2.2, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb020 : 0xff6a10, toneMapped: false }), Math.cos(a) * (r * 0.72), 1.0, Math.sin(a) * (r * 0.72)); g.add(fl); fl.userData.fl = i; }
  const veg = drops.map((t, i) => { const v = new THREE.Group(); if (i % 2) { v.add(mesh(ball(1.3), M(0xd9a9c8, 0.55))); v.add(mesh(new THREE.ConeGeometry(0.3, 1, 8), M(0x7ab83a, 0.7), 0, 1.6, 0)); } else { const c = mesh(new THREE.ConeGeometry(0.85, 3.6, 12), M(0xf0801c, 0.55)); c.rotation.x = Math.PI; v.add(c); for (let k = -1; k <= 1; k++) { const lf = mesh(new THREE.ConeGeometry(0.3, 1.4, 6), M(0x3fae3a, 0.7), k * 0.35, 2.3, 0); lf.rotation.z = k * -0.4; v.add(lf); } } g.add(v); return { v, t, x: (R() - 0.5) * r * 1.2, z: (R() - 0.5) * r * 1.2 }; });
  const cheese = new THREE.Group(); cheese.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.8, 3).rotateY(Math.PI / 3), M(0xffd23f, 0.45))); cheese.scale.setScalar(1.6); for (let i = 0; i < 6; i++) cheese.add(mesh(ball(0.32), M(0xd9a420, 0.5), (R() - 0.5) * 2, 0.92, (R() - 0.5) * 2));
  const face = new THREE.Group(); face.position.set(0, 0.1, 1.4); cheese.add(face);
  for (const sx of [-0.6, 0.6]) { face.add(mesh(ball(0.4, 1, 1.15, 0.6), M(0xffffff, 0.3), sx, 0.25, 0)); face.add(mesh(ball(0.19), M(0x1a120a, 0.3), sx, 0.2, 0.27)); face.add(mesh(rbox(0.75, 0.14, 0.2, 0.05), M(0x6a4a10, 0.6), sx, 0.82, 0.1)); }
  face.add(mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 20, Math.PI), M(0x6a3a10, 0.5), 0, -0.55, 0.05));
  cheese.add(mesh(new THREE.ConeGeometry(1.5, 1.6, 4), M(0xf4f1e6, 0.6), 0, 1.7, 0));
  g.add(cheese);
  const puff = document.createElement('canvas'); puff.width = puff.height = 64; { const x = puff.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
  const steamTex = new THREE.CanvasTexture(puff);
  const steam = []; for (let i = 0; i < 26; i++) { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0.3, depthWrite: false })); g.add(p); steam.push({ p, a: R() * 6.28, d: R() * r * 0.7, ph: R() }); }
  g.userData.tick = (t) => {
    for (const q of veg) { const u = (t - q.t) / 0.55; q.v.visible = u >= 0; if (u < 1) q.v.position.set(q.x, r * 0.75 + (1 - u * u) * 18, q.z); else q.v.position.set(q.x, r * 0.72 + Math.sin(t * 3 + q.x) * 0.25, q.z); q.v.rotation.set(u < 1 ? u * 3 : 0.3, q.x, u < 1 ? u * 2 : 1.3); }
    const c = (t - cheeseAt) / 0.7; cheese.visible = c >= 0; cheese.position.set(0, c < 1 ? r * 0.75 + 2.2 + (1 - c * c) * 20 : r * 0.75 + 2.2 + Math.sin(t * 2.4) * 0.3, r * 0.3); cheese.rotation.y = c < 1 ? (1 - c) * 9 : Math.sin(t * 1.6) * 0.25;
    for (const s of steam) { const u = (t * 0.25 + s.ph) % 1; s.p.position.set(Math.cos(s.a) * s.d + Math.sin(t + s.a) * u * 2, r * 0.8 + u * 14, Math.sin(s.a) * s.d); s.p.scale.setScalar(2 + u * 5); s.p.material.opacity = 0.34 * Math.sin(Math.PI * u); }
    g.children.forEach((o) => { if (o.userData.fl !== undefined) o.scale.y = 0.8 + 0.35 * Math.sin(t * 14 + o.userData.fl * 2.1); });
  };
  g.userData.tick(0);
  return g;
}

export function sneezeGust({ at = 1, n = 110, spread = 26, seed = 12, leaf = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const air = new THREE.InstancedMesh(ball(0.5, 0.24, 0.24, 3.6), new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.4, depthWrite: false }), n), leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.0, 0.6), new THREE.MeshStandardMaterial({ color: 0xc98a34, side: THREE.DoubleSide }), 70);
  const A = Array.from({ length: n }, () => [(R() - 0.5), (R() - 0.5), 0.5 + R(), R() * 0.25]), B = Array.from({ length: 70 }, () => [(R() - 0.5), R(), 0.4 + R(), R() * 6.28]);
  g.add(air); g.add(leaves); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(leaf, leaf, leaf), sc = new THREE.Vector3();
  g.userData.tick = (t) => {
    g.visible = t >= at && t < at + 1.8;
    A.forEach(([x, y, sp, dl], i) => { const u = Math.max(0, t - at - dl), k = u > 0 && u < 1.1 ? 1 - u / 1.1 : 0; v.set(x * spread * u * 1.3, y * spread * 0.6 * u - u * u * 3, sp * u * 62); m4.compose(v, q.identity(), sc.setScalar(k * 1.3)); air.setMatrixAt(i, m4); });
    B.forEach(([x, y, sp, ph], i) => { const u = Math.max(0, t - at); v.set(x * spread * u * 1.4, -y * 14 * u + Math.sin(u * 7 + ph) * 1.5, sp * u * 34); q.setFromEuler(e.set(u * 7 + ph, u * 5, ph)); m4.compose(v, q, u > 0 ? one : sc.setScalar(0)); leaves.setMatrixAt(i, m4); });
    air.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0);
  return g;
}

/** the knitted scarf alone, sneezed away at `at` */
export function flyingScarf({ at = 1e9 } = {}) {
  const g = new THREE.Group(), r = new THREE.Group(); g.add(r);
  [[0xd8473a, 0], [0xf2c14a, 1], [0x3a7bd0, 2]].forEach(([c, i]) => r.add(mesh(new THREE.TorusGeometry(5.2 - i * 0.18, 0.95, 14, 48).rotateX(Math.PI / 2), M(c, 0.95, { surface: 'fabric' }), 0, i * 0.95, 0)));
  g.userData.tick = (t) => { const u = Math.max(0, t - at); r.visible = t >= at; r.position.set(u * 30, u * 18 - u * u * 4, u * 6); r.rotation.set(u * 2, u * 3, u * 1.4); };
  g.userData.tick(0);
  return g;
}

/** floating "Z"s rising from a sleeper's head */
export function sleepZs({ n = 4, s = 1, until = 1e9 } = {}) {
  const g = new THREE.Group();
  const tex = cv(128, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.font = '900 104px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 16; x.strokeStyle = '#1c3560'; x.strokeText('Z', 64, 68); x.fillStyle = '#ffffff'; x.fillText('Z', 64, 68); });
  const zs = Array.from({ length: n }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); g.add(sp); return sp; });
  g.userData.tick = (t) => { g.visible = t < until; zs.forEach((sp, i) => { const u = ((t * 0.32 + i / n) % 1); sp.position.set(Math.sin(u * 5 + i) * 1.6 - u * 5, u * 13, u * 2); sp.scale.setScalar((1.2 + u * 3.6) * s); sp.material.opacity = Math.sin(Math.PI * u); }); };
  g.userData.tick(0);
  return g;
}
export function hotBottles({ n = 40, spread = 9, seed = 8 } = {}) {
  const g = new THREE.Group(), R = rng(seed), red = M(0xd8333a, 0.35, { surface: 'plastic' }), blue = M(0x2f6fd0, 0.35, { surface: 'plastic' }), cap = M(0xf2e9da, 0.4);
  for (let i = 0; i < n; i++) { const b = new THREE.Group(), m = i % 3 === 2 ? blue : red; b.add(mesh(rbox(1.9, 2.5, 0.85, 0.42), m, 0, 0, 0)); b.add(mesh(new THREE.CylinderGeometry(0.3, 0.45, 0.7, 12), m, 0, 1.5, 0)); b.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 12), cap, 0, 1.95, 0)); for (let k = -1; k <= 1; k++) b.add(mesh(rbox(1.3, 0.13, 0.12, 0.05), cap, 0, k * 0.55, 0.45)); const u = i / n; b.position.set((R() - 0.5) * spread * 2 * (1 - u * 0.6), 0.9 + u * 4.5, (R() - 0.5) * spread * (1 - u * 0.6)); b.rotation.set((R() - 0.5) * 1.2, R() * 6.28, (R() - 0.5) * 1.4); g.add(b); }
  return g;
}

/** giant wooden ladle (bowl at the origin, handle toward −x), full of soup */
export function ladle() {
  const g = new THREE.Group(), wood = M(0xa06c38, 0.7, { surface: 'wood' });
  g.add(mesh(new THREE.SphereGeometry(2.6, 28, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xa06c38, 0.7, { surface: 'wood', side: THREE.DoubleSide }), 0, 0, 0));
  g.add(mesh(new THREE.CircleGeometry(2.45, 28).rotateX(-Math.PI / 2), M(0xf09a28, 0.25, { emissive: 0x5a2800, emissiveIntensity: 0.4 }), 0, -0.15, 0));
  g.add(mesh(new THREE.TorusGeometry(2.6, 0.22, 10, 36).rotateX(Math.PI / 2), wood, 0, 0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.55, 14, 12).rotateZ(Math.PI / 2), wood, -9.4, 0.6, 0));
  return g;
}
export function yarnBalls({ n = 14, spread = 8, seed = 6 } = {}) {
  const g = new THREE.Group(), R = rng(seed), cols = [0xd8473a, 0xf2c14a, 0x3a7bd0];
  for (let i = 0; i < n; i++) { const b = new THREE.Group(), r = 0.8 + R() * 0.7, c = M(cols[i % 3], 0.95, { surface: 'fabric' }); b.add(mesh(ball(r), c)); for (let k = 0; k < 5; k++) { const t = mesh(new THREE.TorusGeometry(r * 1.02, 0.07, 6, 28), c); t.rotation.set(R() * 3, R() * 3, 0); b.add(t); } b.position.set((R() - 0.5) * spread * 2, r, (R() - 0.5) * spread); g.add(b); }
  return g;
}
