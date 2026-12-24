import * as THREE from "three";
import { rbox } from "../characters/rig";
import { canvasTexture, drawFace } from "../characters/faces";
import { rng, lerp } from "../lib/math";
/** ~230 instanced townsfolk around the arena; they bob on the beat, jump when it gets good, and bow to the champion. */
export class Crowd {
  group = new THREE.Group(); n: number; parts: Record<string, THREE.InstancedMesh> = {}; who: { x: number; z: number; yaw: number; s: number; ph: number; k: number; up: number }[] = [];
  constructor() {
    const R = rng(77);
    for (let row = 0; row < 5; row++) { const r = 8.6 + row * 1.5, c = Math.floor((r * 6.283) / 1.42); for (let i = 0; i < c; i++) { const a = ((i + (row % 2) * 0.5) / c) * 6.283 + (R() - 0.5) * 0.06; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.5) continue; if (R() < 0.05) continue; this.who.push({ x: Math.sin(a) * (r + (R() - 0.5) * 0.4), z: Math.cos(a) * (r + (R() - 0.5) * 0.4), yaw: a + Math.PI + (R() - 0.5) * 0.3, s: 0.62 + R() * 0.2, ph: R(), k: 0.5 + R() * 0.6, up: R() }); } }
    const n = (this.n = this.who.length), M = () => new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 });
    const add = (k: string, g: THREE.BufferGeometry, m: THREE.Material, c = n) => { const o = new THREE.InstancedMesh(g, m, c); o.castShadow = k === "torso" || k === "head"; o.receiveShadow = true; o.frustumCulled = false; this.parts[k] = o; this.group.add(o); };
    add("leg", rbox(0.44, 1.3, 0.46, 0.12, 2), M(), n * 2); add("torso", rbox(1.1, 1.1, 0.62, 0.17, 3), M()); add("arm", rbox(0.36, 1.2, 0.38, 0.13, 2), M(), n * 2); add("head", rbox(0.94, 0.9, 0.9, 0.2, 3), M()); add("hair", rbox(1.02, 0.4, 1.0, 0.14, 2), M());
    const f = canvasTexture(256, 256, (x) => { x.scale(0.5, 0.5); drawFace(x, { brow: "#3a2416", browW: 15 }, "happy"); });
    add("face", new THREE.PlaneGeometry(0.82, 0.82), new THREE.MeshStandardMaterial({ map: f, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    const shirts = [0xe8542f, 0xf2a516, 0x1fa39a, 0x5a6fd6, 0xe23f7d, 0x8a4bd8, 0x54a83e, 0xf4efe6, 0x2f63c9], pants = [0x2d3a5e, 0x4c4a5a, 0x6a4a36, 0x35506e], skins = [0xf6d2b0, 0xf0bd94, 0xc98a5e, 0x8f5a38, 0xe0a878], hairs = [0x2a1b14, 0x6b3d22, 0xd9a441, 0x17151c, 0xa8482a, 0xe5e2ea], c = new THREE.Color(), P = (a: number[]) => c.set(a[Math.floor(R() * a.length)]);
    for (let i = 0; i < n; i++) { P(shirts); this.parts.torso.setColorAt(i, c); this.parts.arm.setColorAt(i * 2, c); this.parts.arm.setColorAt(i * 2 + 1, c); P(pants); this.parts.leg.setColorAt(i * 2, c); this.parts.leg.setColorAt(i * 2 + 1, c); P(skins); this.parts.head.setColorAt(i, c); P(hairs); this.parts.hair.setColorAt(i, c); }
  }
  private m = new THREE.Matrix4(); private b = new THREE.Matrix4(); private t = new THREE.Matrix4(); private e = new THREE.Euler();
  /** beat: phase in beats · hype 0..1 · bow 0..1 */
  update(beat: number, hype: number, bow: number) {
    const { m, b, t, e } = this, L = (p: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0, rz = 0, from = t) => { m.makeRotationFromEuler(e.set(rx, 0, rz)); m.setPosition(x, y, z); p.setMatrixAt(i, m.premultiply(from)); };
    this.who.forEach((w, i) => {
      const s = Math.abs(Math.sin((beat + w.ph * 0.12) * Math.PI)), jump = s * lerp(0.07, 0.75, hype) * w.k * (1 - bow);
      b.makeRotationY(w.yaw).scale(new THREE.Vector3(w.s, w.s, w.s)).setPosition(w.x, jump, w.z);
      const sq = 0; void sq;
      for (const q of [-1, 1]) L(this.parts.leg, i * 2 + (q > 0 ? 1 : 0), q * 0.27, 0.65, 0, 0, 0, b);
      t.makeRotationX(bow * (0.95 + w.ph * 0.25)); t.setPosition(0, 1.25, 0); t.premultiply(b);
      L(this.parts.torso, i, 0, 0.55, 0); const tilt = Math.sin((beat * 0.5 + w.ph) * 6.283) * 0.1 * (1 - bow);
      L(this.parts.head, i, 0, 1.6, 0, bow * 0.3, tilt); L(this.parts.hair, i, 0, 2.05, -0.03, bow * 0.3, tilt); L(this.parts.face, i, 0, 1.6, 0.456, bow * 0.3, tilt);
      const raise = w.up < 0.25 + hype * 0.7 ? hype * (1 - bow) : 0;
      for (const q of [-1, 1]) { const a = raise * (2.6 + Math.sin(beat * 6.283 + w.ph * 6) * 0.3), ln = 0.5; L(this.parts.arm, i * 2 + (q > 0 ? 1 : 0), q * (0.74 + Math.sin(a) * ln), 0.95 - Math.cos(a) * ln, 0, 0, q * a); }
    });
    for (const k in this.parts) this.parts[k].instanceMatrix.needsUpdate = true;
  }
}
