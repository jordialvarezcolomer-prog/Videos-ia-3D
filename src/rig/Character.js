/**
 * BLOCK CHARACTER (R6+ rig) – real 3D geometry with functional joints.
 * ---------------------------------------------------------------------------
 * Reference characters are Roblox-R6-style: head, torso, 2 arms, 2 legs, each
 * a single rigid bevelled block (no elbows/knees). We keep that silhouette but
 * split limbs at the elbow/knee (hidden seam) so arcs, follow-through and
 * contact poses look organic. Set `segmented:false` for strict R6.
 *
 * Units: studs (1 stud ≈ 0.28 m). Character height ≈ 5.2 studs.
 * Facing: +Z. Character LEFT = +X.
 *
 * HIERARCHY                               CHANNELS (pose keys)
 *   root ............................... root.px root.py root.pz root.ry
 *    └ hips  (waist pivot) ............. hips.py hips.rx hips.ry hips.rz
 *       ├ spine (waist pivot) .......... spine.rx spine.ry spine.rz spine.sy (squash/stretch)
 *       │  ├ neck → head ............... head.rx head.ry head.rz
 *       │  ├ shoulderL → elbowL ........ shoulderL.rx/.ry/.rz  elbowL.rx
 *       │  └ shoulderR → elbowR ........ (R side is mirrored: same numbers = mirrored pose)
 *       ├ hipL → kneeL ................. hipL.rx/.ry/.rz  kneeL.rx
 *       └ hipR → kneeR
 *
 * Sign conventions (author-friendly, mirrored for R):
 *   *.rx  negative = forward (shoulder raise forward / leg kick forward / head nod down is +)
 *   shoulder.rz  positive = raise sideways (abduction)
 *   elbow.rx / knee.rx  positive = bend
 */
import * as THREE from 'three';
import { applySurface } from '../scene/textures.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Face } from './Face.js';
import { SecondOrder } from '../core/spring.js';

export const CHANNELS = [
  'root.px', 'root.py', 'root.pz', 'root.ry',
  'hips.py', 'hips.rx', 'hips.ry', 'hips.rz',
  'spine.rx', 'spine.ry', 'spine.rz', 'spine.sy',
  'head.rx', 'head.ry', 'head.rz',
  'shoulderL.rx', 'shoulderL.ry', 'shoulderL.rz', 'elbowL.rx',
  'shoulderR.rx', 'shoulderR.ry', 'shoulderR.rz', 'elbowR.rx',
  'hipL.rx', 'hipL.ry', 'hipL.rz', 'kneeL.rx',
  'hipR.rx', 'hipR.ry', 'hipR.rz', 'kneeR.rx',
];
export const REST_POSE = Object.fromEntries(CHANNELS.map((c) => [c, c.endsWith('.sy') ? 1 : 0]));

/** Body-part groups – used for masks, overlap delays and per-group transition times. */
export const CHANNEL_GROUP = (c) =>
  c.startsWith('root') ? 'root' : c.startsWith('hips') || c.startsWith('spine') ? 'core'
    : c.startsWith('head') ? 'head' : c.startsWith('shoulder') || c.startsWith('elbow') ? 'arms' : 'legs';

const geoCache = new Map();
function rbox(w, h, d, r = 0.12) {
  const k = [w, h, d, r].join();
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)));
  return geoCache.get(k);
}
const matCache = new Map();
/**
 * Shared toy-PBR material. extra.surface picks a procedural surface (see scene/textures.js);
 * default 'plastic' = the subtle micro-variation every toy part has. extra.repeat tiles it.
 */
export function toonMat(color, rough = 0.62, extra = {}) {
  const { surface: kind = 'plastic', repeat = 1, ...rest } = extra;
  const k = color + '|' + rough + '|' + kind + '|' + repeat + JSON.stringify(rest);
  if (!matCache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...rest });
    if (kind !== 'none') applySurface(m, kind, repeat);
    matCache.set(k, m);
  }
  return matCache.get(k);
}
const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** canvas for a kit decal: optional stripes + number */
function kitTexture({ stripes, number, chestText = null, numColor = '#ffffff', numOutline = null, name = null, w = 256, h = 256, back = false }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), k = w / 128;
  if (stripes) { const n = stripes.n || 6; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? stripes.b : stripes.a; x.fillRect(i * w / n, 0, w / n + 1, h); } }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const text = (str, y, size, maxW, outlineW) => {   // sports lettering: heavy, outlined, fitted to the shirt, never mirrored
    let f = size; x.font = `900 ${f}px "Arial Black", Impact, sans-serif`;
    const mw = x.measureText(str).width; if (mw > maxW) { f *= maxW / mw; x.font = `900 ${f}px "Arial Black", Impact, sans-serif`; }
    if (numOutline) { x.lineWidth = outlineW * (f / size); x.strokeStyle = numOutline; x.strokeText(str, w / 2, y); }
    x.fillStyle = numColor; x.fillText(str, w / 2, y);
  };
  if (chestText) text(chestText, h * 0.34, 30 * k, w * 0.86, 4 * k);   // name printed across the chest (e.g. "PETRYK")
  if (back && name) text(name, h * 0.2, 17 * k, w * 0.9, 5 * k);
  if (number != null) text(String(number), back ? (name ? h * 0.56 : h * 0.52) : h * 0.3, (back ? (name ? 66 : 74) : 40) * k, w * 0.8, (back ? 9 : 5) * k);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Character {
  /** @param {object} spec  see characters/presets.js */
  constructor(spec) {
    this.spec = spec;
    const P = Object.assign({ head: [1.25, 1.2, 1.2], torso: [2, 2, 1], arm: [0.95, 2, 0.95], leg: [0.98, 2, 0.98], segmented: true }, spec.proportions);
    this.P = P;
    const C = spec.colors;
    const skin = toonMat(C.skin, 0.55);
    this.skinMat = skin;
    this.root = new THREE.Group(); this.root.name = spec.id;
    this.joints = {};
    const J = (name, parent, x, y, z) => { const o = new THREE.Group(); o.name = name; o.position.set(x, y, z); parent.add(o); this.joints[name] = o; return o; };

    const legH = P.leg[1], torsoH = P.torso[1], tw = P.torso[0], td = P.torso[2];
    this.hipHeight = legH;
    const hips = J('hips', this.root, 0, legH, 0);
    const spine = J('spine', hips, 0, 0, 0);
    this.torsoMesh = new THREE.Group(); spine.add(this.torsoMesh);
    this.torsoMesh.add(mesh(rbox(tw, torsoH, td, 0.14), toonMat(C.shirt, 0.62, { surface: 'fabric' }), 0, torsoH / 2, 0));
    if (C.inner) this.torsoMesh.add(mesh(rbox(tw * 0.34, torsoH * 0.96, 0.05, 0.02), toonMat(C.inner, 0.62, { surface: 'fabric' }), 0, torsoH / 2, td / 2 + 0.005));
    if (C.belt) this.torsoMesh.add(mesh(rbox(tw * 1.01, 0.18, td * 1.02, 0.05), toonMat(C.belt, 0.5, { surface: 'knit' }), 0, 0.12, 0));
    if (C.buckle) this.torsoMesh.add(mesh(rbox(0.22, 0.16, 0.06, 0.02), toonMat(C.buckle, 0.3, { metalness: 0.6, surface: 'metal' }), 0, 0.12, td / 2 + 0.03));

    // national / club kit: vertical stripes, collar trim, shirt numbers on the back and chest (spec.kit)
    if (spec.kit && typeof document !== 'undefined') this._buildKit(spec.kit, C, tw, torsoH, td);

    // head
    const neck = J('neck', spine, 0, torsoH, 0);
    const head = J('head', neck, 0, 0.02, 0);
    const [hw, hh, hd] = P.head;
    head.add(mesh(rbox(hw, hh, hd, spec.headRound ?? 0.2), skin, 0, hh / 2, 0));
    this.headHeight = hh;
    this.face = new Face(this._faceAnchor(head, hh), { zFront: hd / 2, skinMaterial: skin, style: spec.face?.style || 'classic', eyeSpacing: spec.face?.eyeSpacing ?? 0.23, eyeSize: spec.face?.eyeSize ?? 0.12, browColor: C.hair ?? 0x3a2618 });

    // limbs
    const limb = (side, isArm) => {
      const s = side === 'L' ? 1 : -1;
      const [w, h, d] = isArm ? P.arm : P.leg;
      const px = isArm ? s * (tw / 2 + w / 2 + 0.02) : s * (tw / 4 + 0.0);
      const py = isArm ? torsoH - w * 0.42 : 0;
      const top = J((isArm ? 'shoulder' : 'hip') + side, isArm ? spine : hips, px, py, 0);
      const upperLen = P.segmented ? h * 0.5 : h;
      const yOff = isArm ? w * 0.42 : 0;
      const colUpper = isArm ? C.sleeve ?? C.shirt : C.pants;
      top.add(mesh(rbox(w, upperLen + yOff + 0.05, d, 0.14), toonMat(colUpper, 0.62, { surface: colUpper === C.skin ? 'plastic' : 'fabric' }), 0, -(upperLen + yOff) / 2 + yOff, 0));
      const mid = J((isArm ? 'elbow' : 'knee') + side, top, 0, -upperLen, 0);
      if (P.segmented) {
        const lowerLen = h - upperLen;
        if (isArm) {
          const cuffCol = C.cuff ?? C.sleeve ?? C.shirt;
          const handLen = C.gloves ? lowerLen * 0.5 : lowerLen * 0.42;
          mid.add(mesh(rbox(w * 0.98, lowerLen - handLen + 0.12, d * 0.98, 0.13), toonMat(cuffCol, 0.62, { surface: cuffCol === C.skin ? 'plastic' : 'fabric' }), 0, -(lowerLen - handLen) / 2 + 0.04, 0));
          mid.add(mesh(rbox(w * 0.96, handLen + 0.06, d * 0.96, 0.14), C.gloves ? toonMat(C.gloves) : skin, 0, -(lowerLen - handLen) - handLen / 2 + 0.02, 0));
        } else {
          const shoeLen = 0.42;
          mid.add(mesh(rbox(w * 0.98, lowerLen - shoeLen + 0.12, d * 0.98, 0.13), toonMat(C.pantsLower ?? C.pants, 0.62, { surface: 'fabric' }), 0, -(lowerLen - shoeLen) / 2 + 0.04, 0));
          mid.add(mesh(rbox(w * 1.02, shoeLen, d * 1.12, 0.12), toonMat(C.shoes, 0.5), 0, -(lowerLen - shoeLen) - shoeLen / 2 + 0.02, 0.05));
        }
      }
      return top;
    };
    for (const side of ['L', 'R']) { limb(side, true); limb(side, false); }
    if (spec.headOnly) { this.torsoMesh.visible = false; for (const n of ['shoulderL', 'shoulderR', 'hipL', 'hipR']) this.joints[n].visible = false; neck.add(mesh(new THREE.CylinderGeometry(0.34, 0.4, 3.2, 14), skin, 0, -1.55, 0)); }   // a singing head in a toilet: only the head (and its neck joint) exists

    // squash/stretch container is the spine; volume preserving in apply()
    this.secondary = [];
    this._buildHair(head, spec.hair, C, hw, hh, hd);
    for (const a of spec.accessories || []) this._buildAccessory(a, head, spine, C, { hw, hh, hd, tw, torsoH, td });

    this.pose = { ...REST_POSE };
    this.root.traverse((o) => { if (o.isMesh && o.parent !== this.face?.group && !o.geometry?.type?.includes('Shape')) { o.castShadow = true; } });
    this._prevWorld = new Map();
  }

  /** Kit decals: planes just in front of / behind the torso. kit = { stripes:{a,b,n}, trim, number, numColor, numOutline } */
  _buildKit(kit, C, tw, torsoH, td) {
    const decal = (opts, z, ry, tex) => {
      const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(tw * 0.97, torsoH * 0.97), m);
      p.position.set(0, torsoH / 2, z); p.rotation.y = ry; p.receiveShadow = true; this.torsoMesh.add(p);
    };
    const eps = 0.012;
    if (kit.stripes) { // stripes wrap the whole shirt: front + back + both sides in one go
      decal(kit, td / 2 + eps, 0, kitTexture({ stripes: kit.stripes, number: kit.chest ?? null, numColor: kit.numColor, numOutline: kit.numOutline }));
      decal(kit, -td / 2 - eps, Math.PI, kitTexture({ stripes: kit.stripes, number: kit.number, name: kit.name, numColor: kit.numColor, numOutline: kit.numOutline, back: true }));
    } else {
      if (kit.chestText) decal(kit, td / 2 + eps, 0, kitTexture({ chestText: kit.chestText, numColor: kit.numColor, numOutline: kit.numOutline }));
      else if (kit.chest != null) decal(kit, td / 2 + eps, 0, kitTexture({ number: kit.chest, numColor: kit.numColor, numOutline: kit.numOutline }));
      if (kit.number != null) decal(kit, -td / 2 - eps, Math.PI, kitTexture({ number: kit.number, name: kit.name, numColor: kit.numColor, numOutline: kit.numOutline, back: true }));
    }
    if (kit.trim) { // collar band + hem
      const tm = toonMat(kit.trim, 0.6, { surface: 'fabric' });
      this.torsoMesh.add(mesh(rbox(tw * 1.02, 0.2, td * 1.03, 0.06), tm, 0, torsoH - 0.1, 0));
      this.torsoMesh.add(mesh(rbox(tw * 1.02, 0.14, td * 1.03, 0.05), tm, 0, 0.07, 0));
    }
  }

  _faceAnchor(head, hh) {
    const a = new THREE.Group();
    a.position.y = hh / 2 + (this.spec.face?.offsetY ?? 0);
    head.add(a);
    return a;
  }

  /** Hair styles. Tufts register as secondary-motion nodes (spring-driven). */
  _buildHair(head, style, C, hw, hh, hd) {
    if (!style || style === 'none') return;
    const mat = toonMat(C.hair, 0.7);
    const top = hh;
    const g = new THREE.Group(); head.add(g);
    const add = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, r = 0.08, springy = false) => {
      const pivot = new THREE.Group(); pivot.position.set(x, y, z);
      const m = mesh(rbox(w, h, d, r), mat, 0, 0, 0); m.rotation.set(rx, ry, rz);
      pivot.add(m); g.add(pivot);
      if (springy) this.secondary.push({ node: pivot, kind: 'tuft', dyn: new SecondOrder(1.8, 0.35, 0, [0, 0, 0]), amount: 0.9 });
      return pivot;
    };
    if (style === 'messy' || style === 'spiky') {
      add(hw * 1.06, 0.32, hd * 1.06, 0, top + 0.02, -0.02, 0, 0, 0, 0.12);
      add(hw * 1.06, hh * 0.55, 0.3, 0, top * 0.68, -hd / 2 - 0.02, 0, 0, 0, 0.1);
      const n = style === 'spiky' ? 7 : 6;
      for (let i = 0; i < n; i++) {
        const x = -hw * 0.42 + (i / (n - 1)) * hw * 0.84;
        const z = hd * 0.38 - (i % 2) * 0.25;
        add(0.34, style === 'spiky' ? 0.5 : 0.36, 0.42, x, top + 0.18 + (i % 3) * 0.04, z, -0.35 + (i % 2) * 0.2, 0, (i - n / 2) * 0.1, 0.09, true);
      }
      add(0.22, 0.42, hd * 0.9, -hw / 2 - 0.02, top * 0.78, -0.05, 0, 0, 0.05, 0.06);
      add(0.22, 0.42, hd * 0.9, hw / 2 + 0.02, top * 0.78, -0.05, 0, 0, -0.05, 0.06);
    } else if (style === 'short') {
      add(hw * 1.05, 0.28, hd * 1.05, 0, top + 0.02, -0.02, 0, 0, 0, 0.12);
      add(hw * 1.05, hh * 0.5, 0.26, 0, top * 0.7, -hd / 2 - 0.02, 0, 0, 0, 0.1);
      add(hw * 0.9, 0.2, 0.24, 0, top - 0.05, hd / 2 - 0.02, -0.2, 0, 0, 0.08, true);
    } else if (style === 'bun') {
      add(hw * 1.06, 0.3, hd * 1.06, 0, top + 0.0, -0.02, 0, 0, 0, 0.14);
      add(hw * 1.06, hh * 0.6, 0.28, 0, top * 0.65, -hd / 2 - 0.02, 0, 0, 0, 0.1);
      const bun = add(0.62, 0.5, 0.6, 0, top + 0.38, -0.1, 0, 0, 0, 0.24, true);
      bun.children[0].geometry = new THREE.SphereGeometry(0.33, 18, 14);
    } else if (style === 'long') {   // shoulder-length curtains (Snape, Dumbledore)
      add(hw * 1.08, 0.34, hd * 1.08, 0, top + 0.02, 0, 0, 0, 0, 0.14);
      add(hw * 1.1, hh * 0.9, 0.3, 0, top * 0.5, -hd / 2 - 0.05, 0, 0, 0, 0.1);
      for (const sx of [-1, 1]) { add(0.28, hh * 1.25, hd * 0.95, sx * (hw / 2 + 0.07), top * 0.32, -0.04, 0, 0, sx * 0.05, 0.1); add(0.3, 0.6, 0.4, sx * (hw / 2 + 0.09), -0.5, -0.1, 0, 0, sx * 0.12, 0.12, true); }
      add(hw * 1.0, 0.7, 0.34, 0, -0.35, -hd / 2 - 0.1, 0, 0, 0, 0.12, true);
      add(hw * 1.04, 0.3, 0.28, 0, top - 0.04, hd / 2 + 0.01, 0, 0, 0, 0.1);   // fringe
    } else if (style === 'bushy') {  // a big cloud of curls (Hermione)
      const ball = (r, x, y, z) => { const m = mesh(new THREE.SphereGeometry(r, 14, 10), mat, x, y, z); g.add(m); };
      ball(hw * 0.7, 0, top + 0.05, -0.08);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr = hw * 0.62 + (i % 2) * 0.1; ball(0.34 + (i % 3) * 0.04, Math.cos(a) * rr, top * (0.58 + (i % 3) * 0.12), Math.sin(a) * (hd * 0.5) - (Math.sin(a) < 0 ? 0.25 : -0.04)); }
      for (let i = 0; i < 6; i++) ball(0.3 + (i % 2) * 0.06, (i - 2.5) * 0.3, top * 0.35 - (i % 2) * 0.28, -hd / 2 - 0.22);
      add(hw * 1.02, 0.3, 0.32, 0, top - 0.04, hd / 2 + 0.02, 0, 0, 0, 0.1);
    } else if (style === 'slick') {  // flat, parted (Voldemort has none; used for formal wizards)
      add(hw * 1.06, 0.26, hd * 1.06, 0, top + 0.0, -0.02, 0, 0, 0, 0.12);
      add(hw * 1.06, hh * 0.55, 0.26, 0, top * 0.68, -hd / 2 - 0.02, 0, 0, 0, 0.1);
    } else if (style === 'cap') {
      add(hw * 1.08, 0.36, hd * 1.08, 0, top + 0.06, 0, 0, 0, 0, 0.16);
      add(hw * 0.95, 0.08, 0.55, 0, top - 0.06, hd / 2 + 0.22, 0.12, 0, 0, 0.04);
    }
  }

  _buildAccessory(a, head, spine, C, d) {
    const type = typeof a === 'string' ? a : a.type;
    const color = (typeof a === 'object' && a.color) || null;
    if (type === 'goggles') {
      const g = new THREE.Group(); g.position.set(0, d.hh * 0.98, d.hd / 2 - 0.05); g.rotation.x = -0.25; head.add(g);
      g.add(mesh(rbox(d.hw * 1.08, 0.14, d.hd * 1.08, 0.06), toonMat(0x2b2523), 0, 0, -d.hd / 2 + 0.05));
      for (const s of [-1, 1]) {
        const lens = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 24), toonMat(0x6a4a2a, 0.4, { metalness: 0.4 }), s * 0.26, 0.02, 0.06);
        lens.rotation.x = Math.PI / 2; g.add(lens);
        const glass = mesh(new THREE.CircleGeometry(0.15, 24), toonMat(color ?? 0x5fe0e6, 0.1, { emissive: 0x0a3036 }), s * 0.26, 0.02, 0.145);
        g.add(glass);
      }
    } else if (type === 'glasses') {
      const g = new THREE.Group(); g.position.set(0, d.hh / 2 + 0.06, d.hd / 2 + 0.03); head.add(g);
      const m = toonMat(color ?? 0x222222, 0.4);
      for (const s of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 28), m); ring.scale.y = 0.75; ring.position.x = s * 0.23; g.add(ring);
      }
      g.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), m, 0, 0.02, 0));
      this.face.o.eyeSize *= 0.85;
    } else if (type === 'backpack') {
      const pivot = new THREE.Group(); pivot.position.set(0, d.torsoH * 0.85, -d.td / 2); spine.add(pivot);
      pivot.add(mesh(rbox(d.tw * 0.75, d.torsoH * 0.75, 0.55, 0.14), toonMat(color ?? 0x6b4a2b), 0, -d.torsoH * 0.36, -0.28));
      this.secondary.push({ node: pivot, kind: 'pack', dyn: new SecondOrder(1.3, 0.55, 0, [0, 0, 0]), amount: 0.35 });
      for (const s of [-1, 1]) spine.add(mesh(rbox(0.16, d.torsoH * 0.9, 0.06, 0.03), toonMat(0x4a3220), s * d.tw * 0.28, d.torsoH * 0.52, d.td / 2 + 0.02));
    } else if (type === 'scarf') {
      const m = toonMat(color ?? 0xc8312f);
      spine.add(mesh(rbox(d.tw * 0.9, 0.3, d.td * 1.15, 0.12), m, 0, d.torsoH - 0.1, 0));
      const tail = new THREE.Group(); tail.position.set(d.tw * 0.25, d.torsoH - 0.2, d.td / 2 + 0.06); spine.add(tail);
      tail.add(mesh(rbox(0.3, 0.8, 0.08, 0.04), m, 0, -0.4, 0));
      this.secondary.push({ node: tail, kind: 'tuft', dyn: new SecondOrder(1.5, 0.3, 0, [0, 0, 0]), amount: 1.2 });
    } else if (type === 'beard') {   // long full beard + moustache, glued to the head (moves with it)
      const bm = toonMat(color ?? 0xdedad2, 0.85, { surface: 'fabric' }), len = a.len ?? 1.6;
      const bg = new THREE.Group(); head.add(bg);
      bg.add(mesh(rbox(d.hw * 0.98, len, 0.46, 0.2), bm, 0, 0.3 - len / 2, d.hd / 2 - 0.08));
      bg.add(mesh(rbox(d.hw * 0.7, len * 0.55, 0.3, 0.14), bm, 0, 0.1 - len * 0.78, d.hd / 2 - 0.12));
      bg.add(mesh(rbox(d.hw * 0.78, 0.2, 0.26, 0.09), bm, 0, d.hh * 0.27, d.hd / 2 + 0.09));
      for (const sx of [-1, 1]) bg.add(mesh(rbox(0.24, d.hh * 0.55, d.hd * 0.7, 0.1), bm, sx * (d.hw / 2 - 0.02), d.hh * 0.22, 0.02));
    } else if (type === 'wizardHat') {   // tall pointed hat with a floppy tip and a brim
      const hm = toonMat(color ?? 0x2b1d4a, 0.85, { surface: 'fabric' }), hg = new THREE.Group(); hg.position.set(0, d.hh - 0.05, 0); head.add(hg);
      hg.add(mesh(new THREE.CylinderGeometry(d.hw * 0.95, d.hw * 1.0, 0.09, 24), hm));
      const c1 = mesh(new THREE.CylinderGeometry(0.28, d.hw * 0.62, 1.2, 18), hm, 0, 0.62, 0); hg.add(c1);
      const tip = new THREE.Group(); tip.position.set(0, 1.2, 0); tip.rotation.z = -0.5; hg.add(tip); tip.add(mesh(new THREE.CylinderGeometry(0.02, 0.28, 0.75, 14), hm, 0, 0.36, 0));
      hg.add(mesh(new THREE.CylinderGeometry(d.hw * 0.64, d.hw * 0.64, 0.12, 18), toonMat(a.band ?? 0xc9a24a, 0.5), 0, 0.12, 0));
    } else if (type === 'scar') {    // the lightning-bolt scar on the forehead
      if (typeof document === 'undefined') return;
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      x.strokeStyle = '#b0231c'; x.fillStyle = '#d63a2a'; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); x.moveTo(40, 4); x.lineTo(22, 30); x.lineTo(36, 30); x.lineTo(18, 60); x.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, toneMapped: false }));
      m.position.set(0.1, d.hh * 0.9, d.hd / 2 + 0.012); head.add(m);
    } else if (type === 'houseScarf') {   // striped Hogwarts house scarf: colour + stripe
      const A = toonMat(a.color ?? 0x9b1c1c, 0.85, { surface: 'knit' }), B = toonMat(a.stripe ?? 0xe0b432, 0.85, { surface: 'knit' }), n = 6;
      for (let i = 0; i < n; i++) spine.add(mesh(rbox(d.tw * 0.96, 0.46 / n * 1.04, d.td * 1.2, 0.04), i % 2 ? B : A, 0, d.torsoH - 0.02 - i * 0.46 / n, 0));
      const tail = new THREE.Group(); tail.position.set(d.tw * 0.22, d.torsoH - 0.16, d.td / 2 + 0.1); spine.add(tail);
      for (let i = 0; i < 9; i++) tail.add(mesh(rbox(0.42, 0.14, 0.09, 0.03), i % 2 ? B : A, 0, -0.07 - i * 0.14, 0));
      this.secondary.push({ node: tail, kind: 'tuft', dyn: new SecondOrder(1.5, 0.3, 0, [0, 0, 0]), amount: 1.1 });
    } else if (type === 'robe') {   // judge's gown: black box around the torso that flows to the thighs, white jabot at the collar
      const rm = toonMat(color ?? 0x15151c, 0.8, { surface: 'fabric' });
      spine.add(mesh(rbox(d.tw * 1.16, d.torsoH + 1.5, d.td * 1.3, 0.2), rm, 0, (d.torsoH - 1.5) / 2, 0));
      for (const s of [-1, 1]) spine.add(mesh(rbox(0.34, d.torsoH * 0.7, 0.07, 0.03), toonMat(0xffffff, 0.7, { surface: 'fabric' }), s * 0.2, d.torsoH * 0.62, d.td * 0.65 + 0.03));
      spine.add(mesh(rbox(d.tw * 1.2, 0.22, d.td * 1.34, 0.08), toonMat(a.trim ?? 0xc9a24a, 0.5, { metalness: 0.3 }), 0, d.torsoH - 0.1, 0));
    } else if (type === 'wizHat') {   // tall soft pointed hat with a wide brim, a bent tip and a star buckle (colour/band/star options)
      const hm = toonMat(color ?? 0x3a2a7a, 0.85, { surface: 'fabric' }), g = new THREE.Group(); g.position.y = d.hh * 0.9; head.add(g);
      g.add(mesh(new THREE.CylinderGeometry(d.hw * 1.15, d.hw * 1.2, 0.12, 24), hm, 0, 0.06, 0));
      const c1 = mesh(new THREE.ConeGeometry(d.hw * 0.62, 1.5, 16), hm, 0, 0.9, 0); g.add(c1);
      const c2 = mesh(new THREE.ConeGeometry(d.hw * 0.3, 0.9, 12), hm, 0.18, 1.85, 0); c2.rotation.z = -0.5; g.add(c2);
      g.add(mesh(new THREE.CylinderGeometry(d.hw * 0.63, d.hw * 0.63, 0.22, 16), toonMat(a.band ?? 0xe0b040, 0.5, { metalness: 0.4 }), 0, 0.32, 0));
      const st = mesh(new THREE.OctahedronGeometry(0.15, 0), toonMat(0xfff0b0, 0.3, { emissive: 0x8a6a10 }), 0, 0.34, d.hw * 0.66); st.scale.set(1, 1, 0.4); g.add(st);
    } else if (type === 'beard') {   // long soft beard (colour option)
      const bm = toonMat(color ?? 0xe8e8ee, 0.9, { surface: 'fabric' }), g = new THREE.Group(); head.add(g);
      g.add(mesh(rbox(d.hw * 1.02, 0.5, 0.3, 0.12), bm, 0, 0.12, d.hd / 2 + 0.05));
      g.add(mesh(rbox(d.hw * 0.8, 1.1, 0.28, 0.14), bm, 0, -0.55, d.hd / 2 + 0.07)); g.add(mesh(rbox(d.hw * 0.4, 0.8, 0.24, 0.1), bm, 0, -1.3, d.hd / 2 + 0.09));
    } else if (type === 'specs') {   // square brass-rimmed spectacles with amber lenses and a bridge (colour option = lens)
      const g = new THREE.Group(); g.position.set(0, d.hh / 2 + 0.06, d.hd / 2 + 0.035); head.add(g);
      const fm = toonMat(0xc89a3a, 0.35, { metalness: 0.8 }), lm = new THREE.MeshStandardMaterial({ color: color ?? 0xffd68a, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.1, emissive: 0x3a2400 });
      for (const sx of [-1, 1]) { const x0 = sx * 0.25; g.add(mesh(rbox(0.36, 0.04, 0.04, 0.015), fm, x0, 0.17, 0)); g.add(mesh(rbox(0.36, 0.04, 0.04, 0.015), fm, x0, -0.15, 0)); g.add(mesh(rbox(0.04, 0.34, 0.04, 0.015), fm, x0 - 0.18, 0.01, 0)); g.add(mesh(rbox(0.04, 0.34, 0.04, 0.015), fm, x0 + 0.18, 0.01, 0)); const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.3), lm); gl.position.set(x0, 0.01, 0.005); g.add(gl); g.add(mesh(rbox(0.04, 0.04, d.hd * 0.7, 0.015), fm, sx * (d.hw / 2 + 0.03), 0.17, -d.hd * 0.34)); }
      g.add(mesh(rbox(0.14, 0.04, 0.04, 0.015), fm, 0, 0.15, 0));
      this.face.o.eyeSize *= 0.9;
    } else if (type === 'wig') {   // white curled judge's wig
      const wm = toonMat(0xf3f1ea, 0.9, { surface: 'fabric' }), g = new THREE.Group(); head.add(g);
      const ball = (r, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), wm); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ball(0.34, i * 0.38, d.hh + 0.08 + (j === 0 ? 0.08 : 0), j * 0.36);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { ball(0.27, s * (d.hw / 2 + 0.14), d.hh * 0.78 - k * 0.27, -0.12 - (k % 2) * 0.05); ball(0.24, s * (d.hw / 2 + 0.12), d.hh * 0.72 - k * 0.27, 0.22); }
      for (let i = -2; i <= 2; i++) for (let k = 0; k < 3; k++) ball(0.26, i * 0.3, d.hh * 0.85 - k * 0.3, -d.hd / 2 - 0.1);
    } else if (type === 'tie') {
      const tm = toonMat(color ?? 0xc8312f, 0.5, { surface: 'fabric' });
      spine.add(mesh(rbox(0.24, d.torsoH * 0.5, 0.05, 0.02), tm, 0, d.torsoH * 0.68, d.td / 2 + 0.03));
      spine.add(mesh(rbox(0.3, 0.26, 0.07, 0.03), tm, 0, d.torsoH - 0.18, d.td / 2 + 0.03));
    } else if (type === 'nameTag') {
      if (typeof document === 'undefined') return;
      const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d');
      x.fillStyle = '#fbfaf4'; x.fillRect(0, 0, 256, 80); x.strokeStyle = '#2b2b33'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 74);
      x.fillStyle = '#17171d'; x.font = '900 50px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(a.text || 'PETRYK', 128, 44, 236);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const robe = (this.spec.accessories || []).some((q) => (typeof q === 'string' ? q : q.type) === 'robe');
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(0, d.torsoH * (robe ? 0.6 : 0.33), robe ? d.td * 0.65 + 0.07 : d.td / 2 + 0.03); spine.add(m);
    } else if (type === 'halo') {   // golden angel ring floating above the head (emissive, so it blooms)
      const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(color ?? 0xffd54a).multiplyScalar(2.4), toneMapped: false });
      const r = Math.max(d.hw, d.hd) * 0.5 + 0.12;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.075, 10, 40), gm); ring.rotation.x = Math.PI / 2 - 0.12; ring.position.set(0, d.hh + 0.52, 0); head.add(ring);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(r, 0.2, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      glow.rotation.copy(ring.rotation); glow.position.copy(ring.position); head.add(glow);
    } else if (type === 'fedora') {   // black fedora with a white band (MJ)
      const g = new THREE.Group(); head.add(g);
      const hm = toonMat(color ?? 0x0c0c10, 0.6, { surface: 'fabric' });
      g.add(mesh(rbox(d.hw * 1.5, 0.1, d.hd * 1.5, 0.05), hm, 0, d.hh * 0.9, 0.05));
      g.add(mesh(rbox(d.hw * 1.04, 0.5, d.hd * 1.04, 0.14), hm, 0, d.hh + 0.12, 0));
      g.add(mesh(rbox(d.hw * 1.07, 0.14, d.hd * 1.07, 0.04), toonMat(0xf4f0e6, 0.5), 0, d.hh + 0.0, 0));
      g.rotation.x = -0.08;
    } else if (type === 'gloveR') {   // one sparkly white glove (right hand)
      const e = this.joints.elbowR; if (!e) return;
      e.add(mesh(rbox(0.98, 0.5, 0.98, 0.14), toonMat(0xffffff, 0.2, { emissive: 0x8a8aa0, metalness: 0.3 }), 0, -0.79, 0));
      e.add(mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 0.2, -0.95, 0.5));
    } else if (type === 'headphones') {
      const hm = toonMat(color ?? 0x1b1b22, 0.4);
      const band = new THREE.Mesh(new THREE.TorusGeometry(d.hw * 0.56, 0.07, 8, 28, Math.PI), hm); band.position.set(0, d.hh * 0.5, 0); head.add(band);
      for (const s of [-1, 1]) head.add(mesh(rbox(0.24, 0.62, 0.62, 0.1), hm, s * (d.hw / 2 + 0.1), d.hh * 0.5, 0));
    } else if (type === 'wings') {   // small white angel wings on the back
      const wm = toonMat(0xffffff, 0.7, { emissive: 0x555560 });
      for (const s of [-1, 1]) {
        const w = new THREE.Group(); w.position.set(s * 0.45, d.torsoH * 0.7, -d.td / 2 - 0.08); w.rotation.set(0, s * 0.35, s * -0.4); spine.add(w);
        for (let k = 0; k < 3; k++) w.add(mesh(rbox(0.28, 1.5 - k * 0.3, 0.1, 0.05), wm, s * (0.2 + k * 0.28), 0.8 - k * 0.25, 0));
      }
    } else if (type === 'gnomeHat') {   // tall pointed hat with a band (forest-village folk)
      const hm = toonMat(color ?? 0x7a4fd6, 0.6, { surface: 'fabric' });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(d.hw * 0.62, 1.7, 14), hm); cone.position.set(0, d.hh + 0.72, 0); cone.rotation.z = 0.08; cone.castShadow = true; head.add(cone);
      head.add(mesh(new THREE.CylinderGeometry(d.hw * 0.78, d.hw * 0.78, 0.1, 18), hm, 0, d.hh * 0.98, 0));
      head.add(mesh(new THREE.CylinderGeometry(d.hw * 0.56, d.hw * 0.58, 0.16, 16), toonMat(0xf2c14e, 0.5), 0, d.hh + 0.16, 0));
    } else if (type === 'sash') {
      const s = mesh(rbox(0.22, d.torsoH * 1.35, 0.05, 0.03), toonMat(color ?? 0x8b2a1d), 0, d.torsoH / 2, d.td / 2 + 0.02);
      s.rotation.z = 0.78; spine.add(s);
    }
  }

  /** Apply a pose object (subset of CHANNELS). R side mirrored. */
  applyPose(p) {
    const J = this.joints, g = (k) => (p[k] ?? REST_POSE[k]);
    this.root.position.set(g('root.px'), g('root.py'), g('root.pz'));
    this.root.rotation.y = g('root.ry');
    J.hips.position.y = this.hipHeight + g('hips.py');
    J.hips.rotation.set(g('hips.rx'), g('hips.ry'), g('hips.rz'), 'YXZ');
    J.spine.rotation.set(g('spine.rx'), g('spine.ry'), g('spine.rz'), 'YXZ');
    const sy = Math.max(0.6, Math.min(1.4, g('spine.sy')));
    J.spine.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); // volume preserving squash & stretch
    J.head.rotation.set(g('head.rx'), g('head.ry'), g('head.rz'), 'YXZ');
    for (const s of ['L', 'R']) {
      const m = s === 'L' ? 1 : -1;
      J['shoulder' + s].rotation.set(g(`shoulder${s}.rx`), m * g(`shoulder${s}.ry`), m * g(`shoulder${s}.rz`), 'XZY');
      J['elbow' + s].rotation.set(-g(`elbow${s}.rx`), 0, 0);
      J['hip' + s].rotation.set(g(`hip${s}.rx`), m * g(`hip${s}.ry`), m * g(`hip${s}.rz`), 'XZY');
      J['knee' + s].rotation.set(g(`knee${s}.rx`), 0, 0);
    }
    this.pose = p;
  }

  /**
   * Secondary motion: each registered node lags behind its own world-space
   * motion through a SecondOrder system and is rotated accordingly
   * (follow-through on hair tufts, scarves, backpacks).
   */
  updateSecondary(dt) {
    if (dt <= 0) return;
    const wp = new THREE.Vector3(), inv = new THREE.Quaternion(), local = new THREE.Vector3();
    for (const s of this.secondary) {
      s.node.parent.updateWorldMatrix(true, false);
      s.node.getWorldPosition(wp);
      const target = [wp.x, wp.y, wp.z];
      if (!s.init) { s.dyn.reset(target); s.init = true; }
      const y = s.dyn.update(dt, target);
      local.set(y[0] - wp.x, y[1] - wp.y, y[2] - wp.z); // lag vector in world space
      s.node.parent.getWorldQuaternion(inv).invert();
      local.applyQuaternion(inv);
      const k = s.amount * 2.2;
      s.node.rotation.x = THREE.MathUtils.clamp(local.z * k, -0.9, 0.9);
      s.node.rotation.z = THREE.MathUtils.clamp(-local.x * k, -0.9, 0.9);
    }
  }

  /** world position of the head (for look-at, camera framing) */
  headWorld(out = new THREE.Vector3()) {
    this.joints.head.updateWorldMatrix(true, false);
    return this.joints.head.localToWorld(out.set(0, this.headHeight * 0.5, 0));
  }
}
