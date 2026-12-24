import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Pose, V3 } from "../choreography/engine";

const geoCache = new Map<string, THREE.BufferGeometry>();
export const rbox = (w: number, h: number, d: number, r = 0.1, seg = 4) => {
  const k = [w, h, d, r, seg].join();
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)));
  return geoCache.get(k)!;
};
const matCache = new Map<string, THREE.MeshStandardMaterial>();
export const mat = (color: number, o: { rough?: number; metal?: number; emissive?: number; glow?: number } = {}) => {
  const k = color + JSON.stringify(o);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.45, metalness: o.metal ?? 0.1, emissive: o.emissive ?? 0, emissiveIntensity: o.glow ?? (o.emissive ? 1 : 0) }));
  return matCache.get(k)!;
};
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o;
};
export type Build = {
  skin: number; shirt: number; sleeve?: number; forearm?: number; pants: number; shin?: number; shoe: number; sole?: number; hand?: number;
  torso?: V3; arm?: number; armW?: number; leg?: number; legW?: number; head?: V3; hip?: number; pelvisH?: number; scale?: number; shoulder?: number;
};
const Y = new THREE.Vector3(0, 1, 0);
/**
 * Rigid hierarchy: root > pelvis > torso > head / upperArm > foreArm, pelvis > thigh > shin > foot.
 * Limbs are two-bone IK, expressed as plain joint rotations. No skinning.
 */
export class BlockCharacter {
  root = new THREE.Group(); body = new THREE.Group(); pelvis = new THREE.Group(); torso = new THREE.Group(); head = new THREE.Group();
  limbs: { up: THREE.Group; lo: THREE.Group; end: THREE.Group; a: number; b: number; side: number }[] = [];
  legs: { up: THREE.Group; lo: THREE.Group; end: THREE.Group; a: number; b: number; side: number }[] = [];
  B: Required<Build>; ankle = 0.17; restY: number; face: THREE.Mesh; faces: Record<string, THREE.Texture> = {};
  mats = new Set<THREE.MeshStandardMaterial>();
  constructor(b: Build) {
    const B = (this.B = { sleeve: b.shirt, forearm: b.sleeve ?? b.shirt, shin: b.pants, sole: 0xf4f1ea, hand: b.skin, torso: [1.12, 1.12, 0.62], arm: 0.52, armW: 0.36, leg: 0.6, legW: 0.45, head: [0.98, 0.94, 0.92], hip: 0.27, pelvisH: 0.4, scale: 1, shoulder: 0.74, ...b } as Required<Build>);
    this.root.add(this.body); this.body.add(this.pelvis); this.pelvis.add(this.torso); this.torso.add(this.head);
    this.restY = this.ankle + B.leg * 2 * 0.995;
    const [tw, th, td] = B.torso;
    this.pelvis.add(mesh(rbox(tw * 0.88, B.pelvisH, td * 0.94, 0.14), mat(B.pants), 0, 0.12, 0));
    this.torso.position.y = 0.3;
    this.torso.add(mesh(rbox(tw, th, td, 0.17, 5), mat(B.shirt), 0, th / 2 - 0.03, 0));
    this.head.position.set(0, th - 0.02, 0);
    this.head.add(mesh(rbox(0.34, 0.22, 0.32, 0.08), mat(B.skin), 0, 0.02, 0));
    const [hw, hh, hd] = B.head;
    this.head.add(mesh(rbox(hw, hh, hd, 0.2, 6), mat(B.skin), 0, 0.1 + hh / 2, 0));
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(hw * 0.86, hw * 0.86), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.face.position.set(0, 0.1 + hh * 0.48, hd / 2 + 0.006); this.face.receiveShadow = true; this.head.add(this.face);
    for (const side of [1, -1]) {
      const up = new THREE.Group(), lo = new THREE.Group(), end = new THREE.Group(), a = B.arm, w = B.armW;
      up.position.set(side * B.shoulder * (tw / 1.12), th * 0.82, 0); this.torso.add(up); up.add(lo); lo.position.y = -a; lo.add(end); end.position.y = -a;
      up.add(mesh(rbox(w, a + w * 0.72, w * 1.02, w * 0.36), mat(B.sleeve), 0, -a / 2 + 0.02, 0));
      lo.add(mesh(rbox(w * 0.9, a + w * 0.45, w * 0.92, w * 0.33), mat(B.forearm), 0, -a / 2 + 0.06, 0));
      end.add(mesh(rbox(w * 0.84, w * 0.86, w * 0.86, w * 0.3), mat(B.hand), 0, -0.06, 0));
      this.limbs.push({ up, lo, end, a, b: a, side });
      const u2 = new THREE.Group(), l2 = new THREE.Group(), e2 = new THREE.Group(), L = B.leg, W = B.legW;
      u2.position.set(side * B.hip * (tw / 1.12), 0, 0); this.pelvis.add(u2); u2.add(l2); l2.position.y = -L; l2.add(e2); e2.position.y = -L;
      u2.add(mesh(rbox(W, L + W * 0.55, W * 1.04, W * 0.32), mat(B.pants), 0, -L / 2, 0));
      l2.add(mesh(rbox(W * 0.93, L + W * 0.3, W * 0.96, W * 0.28), mat(B.shin), 0, -L / 2 + 0.05, 0));
      e2.add(mesh(rbox(W * 1.0, 0.24, 0.74, 0.1), mat(B.shoe), 0, -0.02, 0.12));
      e2.add(mesh(rbox(W * 1.04, 0.08, 0.78, 0.035), mat(B.sole), 0, -0.13, 0.12));
      this.legs.push({ up: u2, lo: l2, end: e2, a: L, b: L, side });
    }
    this.root.scale.setScalar(B.scale);
  }
  /** give this character its own copies of the shared materials, so it can turn grey, etc. */
  own() {
    const map = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    this.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return; const src = m.material as THREE.MeshStandardMaterial; if (!map.has(src)) { const c = src.clone(); c.userData.base = c.color.clone(); map.set(src, c); this.mats.add(c); } m.material = map.get(src)!; });
    return this;
  }
  grey(k: number) { for (const m of this.mats) { const b = m.userData.base as THREE.Color, l = b.r * 0.3 + b.g * 0.55 + b.b * 0.15; m.color.setRGB(b.r + (l * 0.8 + 0.05 - b.r) * k, b.g + (l * 0.8 + 0.05 - b.g) * k, b.b + (l * 0.85 + 0.06 - b.b) * k); } }
  setFace(name: string) { const m = this.face.material as THREE.MeshStandardMaterial, t = this.faces[name] ?? this.faces.idle; if (m.map !== t) { m.map = t; m.needsUpdate = !m.userData.had; m.userData.had = true; } }
  private solve(l: { up: THREE.Group; lo: THREE.Group; end: THREE.Group; a: number; b: number }, target: THREE.Vector3, pole: THREE.Vector3) {
    // everything in the space of the limb's parent joint (pelvis or torso)
    const d = target.clone().sub(l.up.position), max = (l.a + l.b) * 0.998, len = Math.min(max, Math.max(Math.abs(l.a - l.b) + 0.12, d.length()));
    d.normalize();
    const px = pole.clone().addScaledVector(d, -pole.dot(d)); if (px.lengthSq() < 1e-6) px.set(0, 0, 1); px.normalize();
    const cos = (l.a * l.a + len * len - l.b * l.b) / (2 * l.a * len), A = Math.acos(Math.min(1, Math.max(-1, cos)));
    const k = d.clone().multiplyScalar(Math.cos(A) * l.a).addScaledVector(px, Math.sin(A) * l.a);
    const basis = (dir: THREE.Vector3) => { const y = dir.clone().normalize().negate(), x = new THREE.Vector3().crossVectors(y, px).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    // hinge axis is shared by both bones: pure elbow / knee bend
    const hinge = new THREE.Vector3().crossVectors(d.clone().negate(), px).normalize();
    const q = (dir: THREE.Vector3) => { const y = dir.clone().normalize().negate(), z = new THREE.Vector3().crossVectors(hinge, y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hinge, y, z)); };
    void basis;
    const qu = q(k), ql = q(d.clone().multiplyScalar(len).sub(k));
    l.up.quaternion.copy(qu); l.lo.quaternion.copy(qu.clone().invert().multiply(ql));
    return ql;
  }
  apply(P: Pose) {
    const B = this.B;
    this.pelvis.position.set(P.p[0], Math.max(0.28, this.restY + P.p[1]), P.p[2]);
    this.pelvis.rotation.set(P.r[0], P.r[1], P.r[2], "YXZ"); this.torso.rotation.set(P.s[0], P.s[1], P.s[2], "YXZ"); this.head.rotation.set(P.h[0], P.h[1], P.h[2], "YXZ");
    this.pelvis.updateMatrix();
    const inv = this.pelvis.matrix.clone().invert(), qi = this.pelvis.quaternion.clone().invert(), kx = B.torso[0] / 1.12;
    this.legs.forEach((l) => {
      const f = l.side > 0 ? P.fl : P.fr, t = l.side > 0 ? P.tl : P.tr, k = l.side > 0 ? P.kl : P.kr;
      // the toe or heel may not dig in: lift the ankle by what the pitch needs
      const lift = Math.max(0, Math.sin(t[0]) * 0.5, -Math.sin(t[0]) * 0.24);
      const tg = new THREE.Vector3(f[0] * kx, this.ankle + Math.max(0, f[1]) + lift, f[2]).applyMatrix4(inv);
      const ql = this.solve(l, tg, new THREE.Vector3(...k).applyQuaternion(qi));
      const want = qi.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(t[0], t[1], t[2], "YXZ")));
      l.end.quaternion.copy(ql.clone().invert().multiply(want));
    });
    const s = (B.arm * 2) / 1.04;
    this.limbs.forEach((l) => {
      const h = l.side > 0 ? P.hl : P.hr, e = l.side > 0 ? P.el : P.er, std = new THREE.Vector3(l.side * 0.74, 0.92, 0);
      const t = new THREE.Vector3(...h).sub(std).multiplyScalar(s).add(l.up.position), r = B.armW * 0.52, [tw, th, td] = B.torso, [hw, hh, hd] = B.head;
      // hands slide over the chest and face instead of going through them: in front of the body, z is at least its surface (eased in from the sides)
      const over = (d: number) => { const u = Math.min(1, Math.max(0, d / 0.22)); return u * u * (3 - 2 * u); };
      if (t.z > -0.05) { const k = over(tw / 2 + r + 0.16 - Math.abs(t.x)) * over(t.y + r + 0.2) * over(th + r + 0.05 - t.y); t.z = Math.max(t.z, (td / 2 + r) * k); }
      this.head.updateMatrix(); const q = t.clone().applyMatrix4(this.head.matrix.clone().invert());
      if (q.z > -0.05) { const k = over(hw / 2 + r + 0.16 - Math.abs(q.x)) * over(q.y - 0.1 + r + 0.16) * over(hh + 0.1 + r + 0.1 - q.y), z = (hd / 2 + r) * k; if (z > q.z) { q.z = z; t.copy(q.applyMatrix4(this.head.matrix)); } }
      this.solve(l, t, new THREE.Vector3(...e));
    });
  }
}
void Y;
