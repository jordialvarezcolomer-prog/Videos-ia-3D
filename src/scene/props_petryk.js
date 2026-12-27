/**
 * PETRYK PROPS – a town where everybody has the same name.
 * ---------------------------------------------------------------------------
 * Same rules as props.js (Group out, options in, sizes in studs, toonMat surfaces); re-exported from props.js.
 *
 *  rabbit      blocky hare (faces +Z) with a PETRYK collar tag; ears and nose twitch (size = scale)
 *  cabbage     one round cabbage;  cabbageLeaf  one big veined leaf (held up to call the rabbit)
 *  cabbageField  garden of cabbages; `vanishAt` (seconds, local time) makes them disappear one by one
 *  testPaper   school test with a NAME, a grade and a red mark;  nameSign  a wooden sign / plaque
 *  jailBars    steel bars (width x height);  jailCell  brick cell with cot, bucket, window and bulb (open front at +Z)
 *  policeCar   car with a flashing light bar;  crowd  instanced mini-people (hop, wave, can all turn to face a point)
 *  soupBowl, cabbageSoupPot (the soup nobody gets any more)
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { Character } from '../rig/Character.js';
import { petrykSpec } from '../library/petryk_cast.js';

const M = (c, r = 0.75, e = {}) => toonMat(c, r, e);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shadowed = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const smooth = (x) => x * x * (3 - 2 * x);

/** A detailed blocky hare facing +Z (size 1 ≈ dog-sized). Fur tufts, buck teeth, pink inner ears, claws, fluffy tail, PETRYK collar tag.
 *  Alive: breathing, ear twitches, nose wiggle, head tilt, tail wiggle, paws shuffle and a hind-foot thump; while it is in the air (a hop
 *  along a propPath) the legs tuck and stretch like a real hop. */
export function rabbit({ size = 1, color = 0xd8cfc2, belly = 0xfdf9f1, ear = 0xf0a6b4, tag = 'PETRYK', patch = 0x9a8a78 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(size);
  const C = M(color, 0.85, { surface: 'fabric' }), W = M(belly, 0.85, { surface: 'fabric' }), PINK = M(ear, 0.6), DARK = M(0x16120f, 0.15), D2 = M(patch, 0.85, { surface: 'fabric' });
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 18, 14), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
  // torso (rounded, haunches as big spheres), belly + back patch, chest ruff
  body.add(mesh(rbox(1.5, 1.4, 2.0, 0.6), C, 0, 1.2, -0.1));
  body.add(mesh(rbox(1.0, 0.9, 1.2, 0.4), W, 0, 0.95, 0.45));
  body.add(ball(0.55, D2, 0.2, 1.85, -0.5, 1.2, 0.5, 1.5));
  body.add(ball(0.5, W, 0, 1.45, 1.1, 1.2, 1, 0.8));
  for (let i = 0; i < 7; i++) { const t = mesh(new THREE.ConeGeometry(0.13, 0.42, 5), W, (i - 3) * 0.17, 1.38 + (i % 2) * 0.1, 1.38); t.rotation.x = Math.PI * 0.72; body.add(t); }  // chest ruff
  for (const s of [-1, 1]) body.add(ball(0.62, C, s * 0.7, 1.0, -0.55, 0.75, 1.05, 1.15));                  // haunches
  const tail = new THREE.Group(); tail.position.set(0, 1.2, -1.25); body.add(tail);
  tail.add(ball(0.46, W, 0, 0, -0.1)); for (let i = 0; i < 6; i++) { const a = i * 1.05; tail.add(ball(0.2, W, Math.cos(a) * 0.32, Math.sin(a * 1.3) * 0.25, -0.2 - (i % 2) * 0.1)); }
  // legs: hip pivots so they can swing/tuck
  const legs = {};
  for (const s of [-1, 1]) {
    const hind = new THREE.Group(); hind.position.set(s * 0.8, 1.0, -0.65); body.add(hind);
    hind.add(mesh(rbox(0.5, 0.95, 1.15, 0.22), C, 0, -0.5, 0.1));
    const foot = new THREE.Group(); foot.position.set(0, -0.95, 0.1); hind.add(foot);
    foot.add(mesh(rbox(0.6, 0.26, 1.15, 0.12), W, 0, 0.12, 0.4));
    for (let k = -1; k <= 1; k++) foot.add(mesh(rbox(0.1, 0.1, 0.26, 0.04), D2, k * 0.2, 0.1, 1.0));          // claws
    legs['h' + s] = { hind, foot };
    const front = new THREE.Group(); front.position.set(s * 0.38, 1.1, 0.95); body.add(front);
    front.add(mesh(rbox(0.34, 0.9, 0.34, 0.13), C, 0, -0.45, 0));
    front.add(mesh(rbox(0.4, 0.2, 0.55, 0.09), W, 0, -0.92, 0.1));
    for (let k = -1; k <= 1; k += 2) front.add(mesh(rbox(0.06, 0.06, 0.16, 0.02), D2, k * 0.09, -0.95, 0.42));
    legs['f' + s] = front;
  }
  // head
  const head = new THREE.Group(); head.position.set(0, 2.15, 1.0); body.add(head);
  head.add(mesh(rbox(1.25, 1.1, 1.15, 0.48), C, 0, 0, 0));
  head.add(mesh(rbox(0.86, 0.5, 0.5, 0.22), W, 0, -0.27, 0.48));                                                // muzzle
  for (const s of [-1, 1]) head.add(ball(0.3, W, s * 0.34, -0.22, 0.5));                                        // cheeks
  const nose = mesh(rbox(0.24, 0.17, 0.14, 0.06), M(0xf07a92, 0.35), 0, -0.04, 0.76); head.add(nose);
  head.add(mesh(rbox(0.04, 0.28, 0.05, 0.02), DARK, 0, -0.28, 0.72));
  for (const s of [-1, 1]) head.add(mesh(rbox(0.22, 0.05, 0.05, 0.02), DARK, s * 0.12, -0.46, 0.7));            // smile
  for (const s of [-1, 1]) head.add(mesh(rbox(0.13, 0.2, 0.05, 0.03), M(0xffffff, 0.3), s * 0.06, -0.55, 0.7));  // buck teeth
  for (const s of [-1, 1]) {
    head.add(ball(0.26, W, s * 0.4, 0.17, 0.5, 1, 1.1, 0.5));                                                    // eye patch
    const eye = mesh(new THREE.SphereGeometry(0.2, 18, 14), DARK, s * 0.4, 0.17, 0.57); eye.scale.z = 0.5; head.add(eye);
    head.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.35, 0.25, 0.65));
    head.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.45, 0.1, 0.65));
    head.add(mesh(rbox(0.3, 0.09, 0.1, 0.04), D2, s * 0.4, 0.44, 0.55));                                         // brow
    for (const k of [-1, 0, 1]) { const w = mesh(new THREE.CylinderGeometry(0.012, 0.006, 0.95, 5), M(0xffffff, 0.5), s * 0.72, -0.2 + k * 0.1, 0.6); w.rotation.z = Math.PI / 2 + s * k * 0.14; head.add(w); }
    for (let i = 0; i < 4; i++) { const t = mesh(new THREE.ConeGeometry(0.1, 0.3, 5), C, s * (0.55 + i * 0.03), -0.05 - i * 0.14, 0.2); t.rotation.z = -s * 1.2; head.add(t); }  // cheek tufts
  }
  for (let i = 0; i < 3; i++) { const t = mesh(new THREE.ConeGeometry(0.12, 0.36, 5), C, (i - 1) * 0.2, 0.62, 0.22); t.rotation.x = -0.5; head.add(t); }   // forehead tuft
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.set(s * 0.33, 0.5, -0.05); head.add(e);
    e.add(mesh(rbox(0.38, 1.95, 0.2, 0.12), C, 0, 0.98, 0));
    e.add(mesh(rbox(0.22, 1.65, 0.06, 0.03), PINK, 0, 0.95, 0.1));
    e.add(mesh(rbox(0.38, 0.35, 0.2, 0.12), D2, 0, 1.85, 0));                                                    // darker ear tips
    e.rotation.set(-0.15, 0, s * 0.12); e.userData.s = s; return e;
  });
  // collar + name tag
  body.add(mesh(rbox(1.14, 0.22, 1.1, 0.08), M(0xe94b3c, 0.5), 0, 1.78, 0.78));
  const plate = cv(256, 96, (x, w, h) => { x.fillStyle = '#ffd93b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a5a00'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#2b1b00'; x.font = '900 52px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tag, w / 2, h / 2 + 3); });
  const tg = new THREE.Group(); tg.position.set(0, 1.42, 1.37); body.add(tg); tg.rotation.x = -0.18;
  tg.add(mesh(new THREE.PlaneGeometry(0.95, 0.36), new THREE.MeshStandardMaterial({ map: plate, roughness: 0.45, metalness: 0.2 }), 0, 0, 0));
  g.userData.tick = (t) => {
    g.userData.y0 ??= g.position.y; const air = g.position.y - g.userData.y0 > 0.25 * size;                                                                              // mid-hop (propPath): legs tuck / reach
    const tw = Math.max(0, Math.sin(t * 2.3)) ** 6, thump = Math.max(0, Math.sin(t * 1.7)) ** 12, shuffle = Math.sin(t * 5.1);
    ears.forEach((e) => { e.rotation.z = e.userData.s * (0.12 + tw * 0.28) + Math.sin(t * 1.1 + e.userData.s) * 0.03; e.rotation.x = -0.15 + tw * 0.1 + (air ? 0.35 : 0); });
    nose.scale.setScalar(1 + Math.sin(t * 9) * 0.18);
    body.scale.set(size * (1 + Math.sin(t * 2.6) * 0.012), size * (1 + Math.sin(t * 2.6 + 1.2) * 0.02), size);
    head.rotation.z = Math.sin(t * 0.9) * 0.05; head.rotation.y = Math.sin(t * 0.6) * 0.18; tail.rotation.z = Math.sin(t * 7) * 0.35; tail.scale.setScalar(1 + thump * 0.15);
    for (const s of [-1, 1]) {
      const h = legs['h' + s], f = legs['f' + s];
      h.hind.rotation.x = air ? -0.9 : -0.1 * shuffle * s + thump * 0.3;        // hind legs: reach back in the air, shuffle on the ground
      h.foot.rotation.x = air ? 0.9 : thump * -0.5;
      f.rotation.x = air ? 0.9 : 0.12 * Math.sin(t * 5.1 + (s > 0 ? 0 : 1.6));  // front paws pat in turns
    }
  };
  return shadowed(g);
}

/** One round cabbage (r ≈ 1.1): layered frilly leaves around a pale heart. */
export function cabbage({ r = 1.1, color = 0x6fc24a, heart = 0xcfe8a0, seed = 1 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const core = mesh(new THREE.SphereGeometry(r * 0.78, 22, 16), M(heart, 0.7, { surface: 'fabric' }), 0, r * 0.8, 0); core.scale.y = 0.92; g.add(core);
  for (let ring = 0; ring < 3; ring++) {
    const n = 5 + ring, rr = r * (0.55 + ring * 0.2), tilt = 0.25 + ring * 0.38;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.6 + R() * 0.2;
      const lf = mesh(new THREE.SphereGeometry(r * 0.72, 16, 12), M(new THREE.Color(color).offsetHSL((R() - 0.5) * 0.02, 0, 0.05 - ring * 0.04 + R() * 0.03).getHex(), 0.65, { surface: 'fabric' }));
      lf.scale.set(1.0, 0.42, 0.22 + ring * 0.03); lf.position.set(Math.cos(a) * rr * 0.85, r * (0.62 - ring * 0.12), Math.sin(a) * rr * 0.85);
      lf.rotation.set(0, -a + Math.PI / 2, 0); lf.rotateX(-tilt); lf.rotateZ(0.0); g.add(lf);
    }
  }
  return shadowed(g);
}

/** A big veined leaf lying in the XY plane facing +Z (curled a little). w×h in studs. */
export function cabbageLeaf({ w = 2.8, h = 3.6, color = '#66b83d' } = {}) {
  const tex = cv(256, 320, (x, W, H) => {
    x.clearRect(0, 0, W, H);
    const path = () => { x.beginPath(); x.moveTo(W / 2, H * 0.98); x.bezierCurveTo(W * 0.02, H * 0.78, -W * 0.05, H * 0.28, W * 0.5, H * 0.02); x.bezierCurveTo(W * 1.05, H * 0.28, W * 0.98, H * 0.78, W / 2, H * 0.98); x.closePath(); };
    path(); const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9ad865'); gr.addColorStop(1, color); x.fillStyle = gr; x.fill();
    x.save(); path(); x.clip(); x.strokeStyle = 'rgba(235,250,200,0.9)'; x.lineCap = 'round';
    x.lineWidth = 10; x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, H * 0.05); x.stroke();
    x.lineWidth = 4;
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const y = H * (0.9 - i * 0.1); x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + s * W * 0.2, y - H * 0.06, W / 2 + s * W * 0.46, y - H * (0.12 + i * 0.004)); x.stroke(); }
    x.restore(); path(); x.lineWidth = 6; x.strokeStyle = '#3f8f2a'; x.stroke();
  });
  const geo = new THREE.PlaneGeometry(w, h, 14, 18), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (x * x) * 0.13 - (y / h) * (y / h) * 0.25 + Math.sin(x * 3.2 + y * 1.4) * 0.05); }
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  const g = new THREE.Group(); const l = mesh(geo, m, 0, h / 2, 0); g.add(l);
  g.add(mesh(rbox(0.22, 0.8, 0.2, 0.08), M(0xcfe8a0, 0.6), 0, -0.1, 0));                              // stalk to hold it by
  return shadowed(g);
}

/** Garden of cabbages in rows (x by z). `vanishAt`: local time when they start disappearing, one by one over `vanishSpan` s. */
export function cabbageField({ rows = 6, cols = 8, gap = 3.0, vanishAt = Infinity, vanishSpan = 1.6, seed = 3, empty = false } = {}) {
  const g = new THREE.Group(), R = rng(seed), items = [];
  const soil = mesh(rbox(cols * gap + 2, 0.5, rows * gap + 2, 0.2), M(0x7a4f2e, 0.95, { surface: 'stone' }), 0, 0.15, 0); g.add(soil);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c - (cols - 1) / 2) * gap, z = (r - (rows - 1) / 2) * gap;
    g.add(mesh(rbox(gap * 0.7, 0.35, gap * 0.7, 0.15), M(0x6b4326, 0.95, { surface: 'stone' }), x, 0.45, z));       // soil mound (stays)
    if (empty) { const hole = mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.1, 14), M(0x3c2412, 0.95), x, 0.64, z); g.add(hole); continue; }
    const cb = cabbage({ r: 0.95 + R() * 0.3, seed: 10 + r * 10 + c }); cb.position.set(x, 0.55, z); cb.rotation.y = R() * 6; g.add(cb);
    items.push({ cb, t: R() * vanishSpan, s: cb.scale.x });
  }
  g.userData.tick = (t) => {
    for (const it of items) { const k = THREE.MathUtils.clamp((t - vanishAt - it.t) / 0.28, 0, 1); it.cb.visible = k < 1; const e = 1 - smooth(k); it.cb.scale.setScalar(Math.max(1e-3, it.s * e)); it.cb.position.y = 0.55 + (1 - e) * 1.2; }
  };
  return shadowed(g);
}

/** a school test sheet: NAME at the top, a grade, a red mark (faces +Z, standing up like a poster) */
export function testPaper({ name = 'PETRYK', grade = 'A', w = 3.4, h = 4.4, gradeColor = '#16a34a', title = 'MATH TEST', flat = false } = {}) {
  const tex = cv(340, 440, (x, W, H) => {
    x.fillStyle = '#fdfcf6'; x.fillRect(0, 0, W, H); x.strokeStyle = '#9fc4e8'; x.lineWidth = 1.5;
    for (let y = 150; y < H - 20; y += 26) { x.beginPath(); x.moveTo(20, y); x.lineTo(W - 20, y); x.stroke(); }
    x.strokeStyle = '#e8a0a0'; x.beginPath(); x.moveTo(52, 0); x.lineTo(52, H); x.stroke();
    x.fillStyle = '#1b2a4a'; x.font = '900 28px "Arial Black", Impact, sans-serif'; x.textAlign = 'left'; x.fillText(title, 24, 40);
    x.font = '600 20px Arial, sans-serif'; x.fillText('Name:', 24, 84);
    x.fillStyle = '#1d4ed8'; x.font = 'italic 900 44px "Arial Black", Impact, sans-serif'; x.fillText(name, 24, 128, W - 48);
    x.strokeStyle = '#1d4ed8'; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 138); x.lineTo(24 + Math.min(W - 48, x.measureText(name).width), 138); x.stroke();
    x.fillStyle = '#334155'; x.font = '600 22px Arial, sans-serif'; for (let i = 0; i < 5; i++) x.fillText(`${i + 1}.  ${7 + i * 3} × ${2 + i} = ____`, 66, 190 + i * 40);
    x.save(); x.translate(W - 86, H - 96); x.rotate(-0.22); x.strokeStyle = gradeColor; x.fillStyle = gradeColor; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 66, 0, 7); x.stroke();
    x.font = '900 110px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(grade, 0, 6); x.restore();
  });
  const g = new THREE.Group();
  g.add(mesh(rbox(w, h, 0.08, 0.03), M(0xfdfcf6, 0.9), 0, h / 2, 0));
  g.add(mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, h / 2, 0.045));
  shadowed(g, true, false);
  if (flat) { const o = new THREE.Group(); g.rotation.x = -Math.PI / 2; g.position.set(0, 0.05, h / 2); o.add(g); return o; }   // lies on a desk, its top edge toward −Z
  return g;
}

/** wooden plank sign with text (faces +Z) on a post */
export function nameSign({ text = 'PETRYK', w = 5, h = 1.6, color = '#f1d9a0', ink = '#3a2410', post = true } = {}) {
  const g = new THREE.Group();
  const tex = cv(512, Math.round(512 * h / w), (x, W, H) => { x.fillStyle = color; x.fillRect(0, 0, W, H); x.strokeStyle = '#8a5a2a'; x.lineWidth = 12; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = ink; x.font = `900 ${H * 0.55}px "Arial Black", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 4, W - 50); });
  g.add(mesh(rbox(w, h, 0.25, 0.08), M(0x8a5a2a, 0.8, { surface: 'wood' }), 0, h / 2 + (post ? 2.2 : 0), 0));
  g.add(mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), 0, h / 2 + (post ? 2.2 : 0), 0.14));
  if (post) for (const s of [-1, 1]) g.add(mesh(rbox(0.3, 3.4, 0.3, 0.06), M(0x6b4326, 0.85, { surface: 'wood' }), s * (w / 2 - 0.5), 0.9, 0));   // driven 0.8 into the ground
  g.userData.sign = post ? 'posts' : 'wall';   // audit.js checks that it touches something
  return shadowed(g);
}

/** jail bars: vertical steel bars with rails (width × height), faces +Z */
export function jailBars({ w = 14, h = 9, n = 0, color = 0x2c3038 } = {}) {
  const g = new THREE.Group(), steel = M(color, 0.35, { metalness: 0.75 });
  const count = n || Math.round(w / 1.1);
  for (let i = 0; i <= count; i++) g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, h, 10), steel, -w / 2 + (i / count) * w, h / 2, 0));
  for (const y of [0.35, h * 0.45, h - 0.2]) g.add(mesh(rbox(w + 0.5, 0.4, 0.45, 0.1), steel, 0, y, 0));
  for (const s of [-1, 1]) g.add(mesh(rbox(0.5, h, 0.5, 0.1), steel, s * (w / 2 + 0.25), h / 2, 0));
  return shadowed(g);
}

/** A cell: three brick walls, concrete floor, cot, bucket, barred window, bulb. Open front at +Z with the bars. */
export function jailCell({ w = 15, d = 13, h = 10, bars = true, lamp = true } = {}) {
  const g = new THREE.Group();
  const brick = M(0xb9a58f, 0.9, { surface: 'brick', repeat: 3 }), floorM = M(0x8d8d92, 0.85, { surface: 'stone', repeat: 3 });
  g.add(mesh(rbox(w + 3, 0.6, d + 3, 0.1), floorM, 0, -0.3, 0.5));
  g.add(mesh(rbox(w + 1.6, h, 0.9, 0.1), brick, 0, h / 2, -d / 2 - 0.45));
  for (const s of [-1, 1]) g.add(mesh(rbox(0.9, h, d + 1, 0.1), brick, s * (w / 2 + 0.45), h / 2, 0));
  // barred window (back wall) with daylight panel
  g.add(mesh(rbox(3.6, 3.0, 0.2, 0.05), new THREE.MeshBasicMaterial({ color: 0xbfe3ff, toneMapped: false }), 3.2, 6.6, -d / 2 + 0.02));
  g.add(mesh(rbox(4.0, 0.3, 0.4, 0.05), M(0x2c3038, 0.4), 3.2, 8.2, -d / 2 + 0.2)); g.add(mesh(rbox(4.0, 0.3, 0.4, 0.05), M(0x2c3038, 0.4), 3.2, 5.0, -d / 2 + 0.2));
  for (let i = -1; i <= 1; i++) g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.4, 8), M(0x2c3038, 0.4), 3.2 + i * 1.1, 6.6, -d / 2 + 0.2));
  // cot with blanket and pillow, bucket, a cabbage-soup stain nobody cleaned
  const cx = -w / 2 + 3.4;
  g.add(mesh(rbox(5.2, 0.5, 8.4, 0.15), M(0x4a4f5c, 0.5, { metalness: 0.5 }), cx, 1.7, -d / 2 + 5.2));
  for (const [x, z] of [[-2.3, -3.9], [2.3, -3.9], [-2.3, 3.9], [2.3, 3.9]]) g.add(mesh(rbox(0.4, 1.6, 0.4, 0.08), M(0x4a4f5c, 0.5, { metalness: 0.5 }), cx + x, 0.85, -d / 2 + 5.2 + z));
  g.add(mesh(rbox(4.7, 0.5, 6.4, 0.2), M(0x8a8fa8, 0.9, { surface: 'fabric' }), cx, 2.15, -d / 2 + 6.3));
  g.add(mesh(rbox(3.4, 0.55, 1.8, 0.25), M(0xf4f1ea, 0.9, { surface: 'fabric' }), cx, 2.5, -d / 2 + 2.2));
  const bk = mesh(new THREE.CylinderGeometry(0.9, 0.7, 1.4, 16), M(0x9aa0aa, 0.35, { metalness: 0.7 }), w / 2 - 2.0, 0.7, -d / 2 + 1.8); g.add(bk);
  // tally marks on the wall: one per day in jail
  const tally = cv(256, 128, (x, W, H) => { x.strokeStyle = '#2a2420'; x.lineWidth = 5; x.lineCap = 'round'; for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(30 + i * 62 + k * 10, 30); x.lineTo(30 + i * 62 + k * 10, 90); x.stroke(); } for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(24 + i * 62, 82); x.lineTo(78 + i * 62, 36); x.stroke(); } });
  g.add(mesh(new THREE.PlaneGeometry(4.5, 2.2), new THREE.MeshBasicMaterial({ map: tally, transparent: true, opacity: 0.55, toneMapped: false }), -2.2, 6.3, -d / 2 + 0.02));
  if (lamp) {
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), M(0x222222, 0.5), 0, h - 0.8, -d / 4));
    g.add(mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false }), 0, h - 1.7, -d / 4));
    const L = new THREE.PointLight(0xffe2a0, 220, 40, 1.6); L.position.set(0, h - 2.2, -d / 4 + 1); g.add(L);
  }
  if (bars) { const b = jailBars({ w, h: h - 0.2 }); b.position.set(0, 0, d / 2); g.add(b); g.userData.bars = b; }
  return shadowed(g);
}

/** a police car: white and navy, flashing red/blue bar */
export function policeCar({ seed = 1 } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(4.2, 1.5, 8.6, 0.55), M(0xf3f6fb, 0.3), 0, 1.35, 0));
  g.add(mesh(rbox(4.24, 0.6, 8.64, 0.3), M(0x1d3f8a, 0.35), 0, 1.0, 0));
  g.add(mesh(rbox(3.4, 1.35, 4.4, 0.45), M(0x1d3f8a, 0.25), 0, 2.55, -0.4));
  g.add(mesh(rbox(3.0, 0.7, 3.8, 0.25), M(0x9fd0ff, 0.12, { metalness: 0.3 }), 0, 2.7, -0.4));
  for (const x of [-1.9, 1.9]) for (const z of [-2.7, 2.7]) { const w = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.6, 18), M(0x22252c, 0.6), x, 0.8, z); w.rotation.z = Math.PI / 2; g.add(w); }
  const red = new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false }), blue = new THREE.MeshBasicMaterial({ color: 0x2a6bff, toneMapped: false });
  const lr = mesh(rbox(1.3, 0.55, 0.9, 0.2), red, -0.75, 3.55, -0.4), lb = mesh(rbox(1.3, 0.55, 0.9, 0.2), blue, 0.75, 3.55, -0.4); g.add(lr, lb);
  const glowR = new THREE.PointLight(0xff2a2a, 0, 26, 1.8), glowB = new THREE.PointLight(0x2a6bff, 0, 26, 1.8); glowR.position.set(-1.6, 4.2, -0.4); glowB.position.set(1.6, 4.2, -0.4); g.add(glowR, glowB);
  const text = cv(256, 64, (x, W, H) => { x.fillStyle = '#1d3f8a'; x.font = '900 46px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICE', W / 2, H / 2); x.fillStyle = 'rgba(0,0,0,0)'; });
  for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: text, transparent: true, toneMapped: false }), s * 2.13, 1.9, 0.2); p.rotation.y = s * Math.PI / 2; g.add(p); }
  g.userData.tick = (t) => { const on = Math.floor(t * 6) % 2 === 0; red.color.setHex(on ? 0xff2a2a : 0x5a1010); blue.color.setHex(on ? 0x103060 : 0x2a6bff); glowR.intensity = on ? 160 : 0; glowB.intensity = on ? 0 : 160; };
  return shadowed(g);
}

/** a bowl of (non-existent) cabbage soup with steam */
export function soupBowl({ soup = 0xb6dc7a, empty = false } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.9, 0.55, 0.7, 20), M(0xf1ece0, 0.4), 0, 0.35, 0));
  if (!empty) g.add(mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.05, 20), M(soup, 0.35), 0, 0.64, 0));
  return shadowed(g);
}

/** Crowd of REAL characters (the same R6 blocks, faces and PETRYK shirts as the cast), cloned from a dozen templates.
 *  mode: 'idle' (sway, some wave), 'cheer' (arms up, hopping), 'run' (full gait; move the prop with propPath).
 *  `turnAt` (local seconds): everybody swings round to face `face` over ~0.45 s; `from`: initial yaw (default: away from `face`).
 *  area = [x0,z0,x1,z1] rectangle, or `ring:[r0,r1]` around the prop origin. `spacing` = minimum distance between people. */
export function crowd({ count = 40, area = [-10, -10, 10, 10], ring = null, seed = 7, face = [0, 0], turnAt = Infinity, from = null, mode = 'idle', speed = 1, clear = [], spacing = 3.6, templates = 12, wave = 0.25, facing = null, plain = false } = {}) {
  const R = rng(seed), spots = [], yaw = [];
  const faceYaw = (x, z) => Math.atan2(face[0] - x, face[1] - z);
  let guard = 0;
  while (spots.length < count && guard++ < count * 60) {
    let x, z;
    if (ring) { const a = R() * 6.2832, r = ring[0] + Math.sqrt(R()) * (ring[1] - ring[0]); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    else { x = area[0] + R() * (area[2] - area[0]); z = area[1] + R() * (area[3] - area[1]); }
    if (clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr)) continue;
    if (spots.some((s) => (s[0] - x) ** 2 + (s[1] - z) ** 2 < spacing * spacing)) continue;
    spots.push([x, z]); yaw.push(facing ?? faceYaw(x, z));
  }
  const roles = ['mom', 'dad', 'kid', 'grandma', 'mailman', 'kid', 'kid', 'mom', 'dad', 'kid', 'kid', 'grandma'];
  const tpl = Array.from({ length: templates }, (_, i) => new Character(petrykSpec(roles[i % roles.length], i + 20, plain)).root);
  const g = new THREE.Group(), people = [];
  spots.forEach(([x, z], i) => {
    const root = tpl[Math.floor(R() * tpl.length)].clone(true), J = {};
    root.traverse((o) => { if (o.name) J[o.name] = o; });
    const sc = 0.92 + R() * 0.16; root.scale.setScalar(sc); root.position.set(x, 0, z); g.add(root);
    people.push({ root, J, ph: R() * 6.28, sc, up: R() < wave, y0: from == null ? yaw[i] + Math.PI : from, y1: yaw[i], hip: J.hips?.position.y ?? 2 });
  });
  g.userData.spots = spots;
  g.userData.tick = (t) => {
    people.forEach((p, i) => {
      const { J } = p, k = turnAt < Infinity ? smooth(THREE.MathUtils.clamp((t - turnAt - ((i * 0.37) % 1) * 0.35) / 0.45, 0, 1)) : (from == null ? 1 : 0);
      p.root.rotation.y = p.y0 + (((p.y1 - p.y0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
      const w = t * speed + p.ph;
      if (mode === 'run') {
        const sw = Math.sin(w * 11);
        J.hips.position.y = p.hip + Math.abs(sw) * 0.35 - 0.1;
        J.hipL.rotation.x = sw * 0.95; J.hipR.rotation.x = -sw * 0.95; J.kneeL.rotation.x = Math.max(0, -sw) * 1.5; J.kneeR.rotation.x = Math.max(0, sw) * 1.5;
        J.shoulderL.rotation.x = -sw * 0.9; J.shoulderR.rotation.x = sw * 0.9; J.elbowL.rotation.x = 0.9; J.elbowR.rotation.x = 0.9;
      } else if (mode === 'point') {   // after the turn everybody points (right arm out, straight) at the target
        J.hips.position.y = p.hip + Math.sin(w * 1.6) * 0.04; J.hipL.rotation.x = 0; J.hipR.rotation.x = 0;
        J.shoulderR.rotation.x = -1.65 * k; J.shoulderR.rotation.z = -0.1 - 0.08 * k; J.elbowR.rotation.x = 0; J.shoulderL.rotation.z = 0.1 + Math.sin(w * 1.3) * 0.04;
        J.head.rotation.y = 0;
      } else {
        const up = mode === 'cheer' || p.up;
        J.hips.position.y = p.hip + (mode === 'cheer' ? Math.abs(Math.sin(w * 4)) * 0.5 : Math.sin(w * 1.6) * 0.04);
        J.hipL.rotation.x = 0; J.hipR.rotation.x = 0;
        J.shoulderL.rotation.z = up ? 2.7 + Math.sin(w * 6) * 0.25 : 0.1 + Math.sin(w * 1.3) * 0.04; J.shoulderR.rotation.z = up ? -2.7 - Math.sin(w * 6 + 1) * 0.25 : -0.1 - Math.sin(w * 1.3) * 0.04;
        J.head.rotation.y = Math.sin(w * 0.7) * 0.25;
      }
    });
  };
  g.userData.tick(0);
  return g;
}

/** classroom back wall (the stock classroom is open at +Z): cream wall, teal stripe, two windows; faces −Z */
export function classWall({ w = 40, h = 16 } = {}) {
  const tex = cv(1024, 410, (x, W, H) => { x.fillStyle = '#faf1d8'; x.fillRect(0, 0, W, H); x.fillStyle = '#7fd8d0'; x.fillRect(0, H * 0.8, W, H * 0.2); for (const wx of [0.2, 0.8]) { x.fillStyle = '#bfe3ff'; x.fillRect(W * wx - 110, 50, 220, 190); x.strokeStyle = '#ffffff'; x.lineWidth = 12; x.strokeRect(W * wx - 110, 50, 220, 190); x.beginPath(); x.moveTo(W * wx, 50); x.lineTo(W * wx, 240); x.moveTo(W * wx - 110, 145); x.lineTo(W * wx + 110, 145); x.stroke(); } });
  const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); p.position.y = h / 2; p.rotation.y = Math.PI; p.receiveShadow = true; g.add(p); return g;
}
