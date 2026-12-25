import * as THREE from "three";
import { BlockCharacter, mat, mesh, rbox } from "./rig";
import { canvasTexture, faceSet, type FaceStyle } from "./faces";
import { rng } from "../lib/math";

const HEAD0 = 0.1;                                   // underside of the skull, head space
export const STYLES: Record<string, { face: FaceStyle; skin: string; hair: string; bg: string; name: string }> = {
  victim: { name: "RANDOM GUY", skin: "#f0bd94", hair: "#6b3d22", bg: "#6b7a99", face: { brow: "#5a3018" } },
  buff: { name: "BIG BRICK", skin: "#c98a5e", hair: "#1c1a22", bg: "#e8542f", face: { brow: "#1c1512", browW: 24, beard: "rgba(28,21,18,.28)" } },
  dog: { name: "STRAY DOG", skin: "#d9d4cc", hair: "#5b5560", bg: "#26b1a6", face: { brow: "#4a4450", noMouth: true, browW: 15, eyeY: 190 } },
  hero: { name: "ME", skin: "#f4c9a2", hair: "#3a2416", bg: "#f2a516", face: { brow: "#3a2416", blush: "rgba(255,130,110,.45)" } },
  pigeon: { name: "A PIGEON", skin: "#8d9bb4", hair: "#3f7f78", bg: "#5a6fd6", face: { brow: "#000" } },
  rich: { name: "BILLIONAIRE", skin: "#f3cba6", hair: "#e9e4f5", bg: "#7a33e0", face: { brow: "#b9b2cc", iris: "#7a4bff" } },
  cop: { name: "OFFICER DAN", skin: "#8f5a38", hair: "#20283f", bg: "#2b62d9", face: { brow: "#22150d", stache: "#22150d", browW: 20 } },
  granny: { name: "GRANDMA", skin: "#f6d3b8", hair: "#f4f1f6", bg: "#e23f7d", face: { brow: "#c9c2cc", glasses: "#d9a02c", wrinkles: "rgba(170,95,70,.5)", blush: "rgba(255,110,120,.4)", lip: "#b3243f" } },
};
const tag = (w: number, h: number, f: (x: CanvasRenderingContext2D, W: number, H: number) => void, x: number, y: number, z: number, glow = 0) => {
  const t = canvasTexture(256, Math.round((256 * h) / w), (c) => f(c, 256, Math.round((256 * h) / w)));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, emissive: glow ? 0xffffff : 0, emissiveMap: glow ? t : null, emissiveIntensity: glow }));
  m.position.set(x, y, z); m.receiveShadow = true; return m;
};
/** chunky locks: a cap plus overlapping rounded tufts */
const tufts = (c: BlockCharacter, color: number, o: { n?: number; h?: number; seed?: number; back?: number; front?: number; messy?: number } = {}) => {
  const [w, h, d] = c.B.head, R = rng(o.seed ?? 1), g = c.head, M = mat(color, { rough: 0.55 }), top = HEAD0 + h;
  g.add(mesh(rbox(w * 1.07, 0.24, d * 1.07, 0.11), M, 0, top - 0.04, -0.015));
  g.add(mesh(rbox(w * 1.07, h * (o.back ?? 0.62), 0.2, 0.09), M, 0, top - (h * (o.back ?? 0.62)) / 2 + 0.02, -d / 2 + 0.05));
  for (const s of [-1, 1]) g.add(mesh(rbox(0.14, 0.34, d * 0.62, 0.06), M, s * (w / 2 + 0.01), top - 0.2, -0.13));
  const n = o.n ?? 5; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const m = mesh(rbox(w / n + 0.1, 0.2 + (o.h ?? 0.08), d / 3 + 0.12, 0.09), M, ((i + 0.5) / n - 0.5) * w * 0.98, top + 0.07 + R() * 0.05, (j / 2 - 0.5) * d * 0.72 + (j === 2 ? 0.07 : 0)); m.rotation.set((R() - 0.5) * (o.messy ?? 0.4), (R() - 0.5) * 0.7, (R() - 0.5) * (o.messy ?? 0.4)); if (j === 2) m.position.y -= (o.front ?? 0.05) + R() * 0.05; g.add(m); }
};
const collar = (c: BlockCharacter, color: number) => c.torso.add(mesh(rbox(0.62, 0.16, 0.56, 0.07), mat(color), 0, c.B.torso[1] - 0.05, 0));
const front = (c: BlockCharacter) => c.B.torso[2] / 2 + 0.008;

export const makeVictim = () => { const c = new BlockCharacter({ skin: 0xf0bd94, shirt: 0xe9b23b, forearm: 0xf0bd94, pants: 0x4c6a9c, shoe: 0xd9d9df }); tufts(c, 0x6b3d22, { seed: 3 }); collar(c, 0xc98f20); for (const q of [-1, 1]) c.pelvis.add(mesh(rbox(0.34, 0.3, 0.12, 0.05), mat(0x3a5484), q * 0.24, -0.04, -c.B.torso[2] / 2 + 0.01)); c.faces = faceSet(STYLES.victim.face); return c.own(); };
export const makeBuff = () => {
  const c = new BlockCharacter({ skin: 0xc98a5e, shirt: 0xc98a5e, sleeve: 0xc98a5e, pants: 0x23232c, shin: 0xc98a5e, shoe: 0xe8542f, torso: [1.72, 1.32, 0.86], arm: 0.62, armW: 0.56, leg: 0.62, legW: 0.54, head: [0.86, 0.84, 0.82], shoulder: 0.78, hip: 0.25, scale: 1.12 });
  const T = c.torso, red = mat(0xe8542f), f = front(c);
  // stringer vest, pecs, belt, wrist bands, sweat band, flat top
  T.add(mesh(rbox(1.5, 0.62, 0.9, 0.16), red, 0, 0.28, 0)); for (const s of [-1, 1]) { T.add(mesh(rbox(0.17, 0.86, 0.93, 0.07), red, s * 0.42, 0.88, 0)); T.add(mesh(rbox(0.66, 0.42, 0.2, 0.1), mat(0xc98a5e), s * 0.36, 0.86, f - 0.09)); }
  T.add(tag(0.8, 0.4, (x, W, H) => { x.fillStyle = "#fff"; x.font = "150px Bungee"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("GYM", W / 2, H / 2 + 8, W - 10); }, 0, 0.3, 0.462));
  c.pelvis.add(mesh(rbox(1.6, 0.16, 0.86, 0.05), mat(0xd9a02c, { metal: 0.5, rough: 0.35 }), 0, 0.28, 0));
  c.limbs.forEach((l) => l.lo.add(mesh(rbox(0.56, 0.17, 0.57, 0.06), mat(0xffffff), 0, -0.5, 0)));
  const H = c.B.head; c.head.add(mesh(rbox(H[0] * 1.06, 0.15, H[2] * 1.06, 0.06), red, 0, HEAD0 + H[1] * 0.83, 0)); c.head.add(mesh(rbox(H[0] * 1.03, 0.36, H[2] * 1.03, 0.09), mat(0x1c1a22, { rough: 0.6 }), 0, HEAD0 + H[1] + 0.13, 0));
  c.faces = faceSet(STYLES.buff.face); return c.own();
};
export const makeDog = () => {
  const fur = 0xd9d4cc, dark = 0x5b5560, white = 0xf7f4ee;
  const c = new BlockCharacter({ skin: fur, shirt: fur, pants: fur, shoe: white, sole: white, hand: white, torso: [0.92, 1.0, 0.6], arm: 0.5, armW: 0.33, leg: 0.55, legW: 0.4, head: [1.12, 0.96, 0.9], hip: 0.24, shoulder: 0.7, scale: 0.86 });
  c.torso.add(mesh(rbox(0.6, 0.78, 0.12, 0.06), mat(white), 0, 0.46, 0.27));
  c.torso.add(mesh(rbox(0.78, 0.15, 0.68, 0.06), mat(0x26b1a6), 0, 0.95, 0)); c.torso.add(mesh(rbox(0.2, 0.22, 0.07, 0.03), mat(0xf5c33b, { metal: 0.6, rough: 0.3 }), 0, 0.82, 0.36));
  const h = c.head; h.add(mesh(rbox(0.52, 0.36, 0.34, 0.12), mat(white), 0, HEAD0 + 0.24, 0.52)); h.add(mesh(rbox(0.24, 0.15, 0.13, 0.06), mat(0x1d1820, { rough: 0.25 }), 0, HEAD0 + 0.38, 0.68));
  h.add(tag(0.36, 0.2, (x, W, H) => { x.strokeStyle = "#2a2028"; x.lineWidth = 15; x.lineCap = "round"; x.beginPath(); x.moveTo(W * 0.12, H * 0.35); x.quadraticCurveTo(W * 0.3, H * 0.85, W / 2, H * 0.3); x.quadraticCurveTo(W * 0.7, H * 0.85, W * 0.88, H * 0.35); x.stroke(); }, 0, HEAD0 + 0.19, 0.695));
  // one dark ear and eye patch, one torn light ear, scruffy tufts
  h.add(mesh(rbox(0.44, 0.5, 0.06, 0.03), mat(dark), 0.31, HEAD0 + 0.68, 0.428));
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.name = "ear"; e.userData.s = s; e.position.set(s * 0.56, HEAD0 + 0.86, 0); e.add(mesh(rbox(0.2, 0.54, 0.44, 0.09), mat(s > 0 ? dark : 0xb9b2aa), s * 0.06, -0.22, 0)); h.add(e); }
  const R = rng(5); for (let i = 0; i < 7; i++) { const m = mesh(rbox(0.24, 0.2, 0.3, 0.08), mat(i % 3 ? fur : dark), (R() - 0.5) * 0.7, HEAD0 + 0.98, (R() - 0.5) * 0.5); m.rotation.set(R() - 0.5, R() * 3, R() - 0.5); h.add(m); }
  const tail = new THREE.Group(); tail.name = "tail"; tail.position.set(0, 0.2, -0.28); let y = 0; for (let i = 0; i < 4; i++) { tail.add(mesh(rbox(0.21 - i * 0.012, 0.26, 0.21 - i * 0.012, 0.09), mat(i === 3 ? white : fur), 0, y, -0.12 - Math.sin(i * 0.6) * 0.16)); y += 0.18; } c.pelvis.add(tail);
  c.faces = faceSet(STYLES.dog.face); c.face.position.z += 0.02; c.face.renderOrder = 2; h.add(c.face);
  return c.own();
};
export const makeHero = () => {
  const c = new BlockCharacter({ skin: 0xf4c9a2, shirt: 0xf2a516, pants: 0x2d3a5e, shoe: 0xffffff, sole: 0xe8542f });
  tufts(c, 0x3a2416, { seed: 9, h: 0.14, messy: 0.9 }); collar(c, 0xffffff);
  const f = front(c); c.torso.add(mesh(rbox(0.36, 1.02, 0.05, 0.02), mat(0xffffff), 0, 0.54, f - 0.01)); for (const s of [-1, 1]) c.torso.add(mesh(rbox(0.09, 1.02, 0.07, 0.03), mat(0x1f2940), s * 0.2, 0.54, f));
  c.limbs.forEach((l) => l.up.add(mesh(rbox(0.385, 0.13, 0.39, 0.05), mat(0xffffff), 0, -0.36, 0)));
  c.faces = faceSet(STYLES.hero.face); return c.own();
};
export const makeRich = () => {
  const c = new BlockCharacter({ skin: 0xf3cba6, shirt: 0x4b3a78, pants: 0x3a2e5e, shoe: 0xe9e4f5, sole: 0x9a4dff, forearm: 0x5d4a92 });
  tufts(c, 0xe9e4f5, { n: 4, seed: 12, messy: 0.12, h: 0.16, front: -0.06 });
  const neon = mat(0x2a1050, { emissive: 0x9a4dff, glow: 2.4 }), gold = mat(0xf0bd3f, { metal: 0.75, rough: 0.28 }), f = front(c);
  c.torso.add(mesh(rbox(0.4, 0.4, 0.06, 0.03), gold, 0, 0.7, f)); c.torso.add(mesh(rbox(0.26, 0.26, 0.08, 0.12), neon, 0, 0.7, f + 0.015, false));
  for (const s of [-1, 1]) { const a = mesh(rbox(0.055, 0.72, 0.05, 0.02), neon, s * 0.37, 0.44, f, false); a.rotation.z = s * 0.25; c.torso.add(a); c.torso.add(mesh(rbox(0.42, 0.14, 0.72, 0.06), mat(0x6f5aa8), s * 0.42, 1.06, 0)); }
  c.limbs.forEach((l) => { l.lo.add(mesh(rbox(0.36, 0.08, 0.37, 0.03), neon, 0, -0.2, 0, false)); l.lo.add(mesh(rbox(0.36, 0.1, 0.37, 0.03), gold, 0, -0.42, 0)); }); c.legs.forEach((l) => l.lo.add(mesh(rbox(0.46, 0.07, 0.47, 0.03), neon, 0, -0.3, 0, false)));
  c.torso.add(mesh(rbox(0.9, 0.3, 0.76, 0.12), mat(0x6f5aa8), 0, 1.0, -0.06));
  c.faces = faceSet(STYLES.rich.face); return c.own();
};
export const makeCop = () => {
  const c = new BlockCharacter({ skin: 0x8f5a38, shirt: 0x2f63c9, forearm: 0x8f5a38, pants: 0x1c2540, shoe: 0x15151c, sole: 0x2b2b34, torso: [1.24, 1.1, 0.78] });
  const f = front(c), navy = mat(0x1c2540), gold = mat(0xf5c33b, { metal: 0.7, rough: 0.3 }), [w, h, d] = c.B.head;
  collar(c, 0x1c2540); c.torso.add(mesh(rbox(0.17, 0.72, 0.06, 0.03), navy, 0, 0.66, f)); c.torso.add(mesh(rbox(0.24, 0.27, 0.07, 0.05), gold, 0.36, 0.78, f)); c.torso.add(mesh(rbox(0.28, 0.18, 0.05, 0.02), mat(0x264f9f), -0.36, 0.74, f));
  c.pelvis.add(mesh(rbox(1.18, 0.17, 0.82, 0.05), mat(0x15151c), 0, 0.25, 0)); c.pelvis.add(mesh(rbox(0.24, 0.18, 0.06, 0.03), gold, 0, 0.25, 0.41));
  c.head.add(mesh(rbox(w * 1.06, 0.2, d * 1.06, 0.08), navy, 0, HEAD0 + h + 0.0, 0)); c.head.add(mesh(rbox(w * 1.26, 0.22, d * 1.22, 0.1), navy, 0, HEAD0 + h + 0.18, 0)); c.head.add(mesh(rbox(w * 0.94, 0.07, 0.36, 0.03), mat(0x101018, { rough: 0.2 }), 0, HEAD0 + h - 0.08, d / 2 + 0.12)); c.head.add(mesh(rbox(0.24, 0.24, 0.07, 0.04), gold, 0, HEAD0 + h + 0.13, d * 0.61));
  c.faces = faceSet(STYLES.cop.face); return c.own();
};
export const makeGranny = () => {
  const teal = 0x1fa39a, c = new BlockCharacter({ skin: 0xf6d3b8, shirt: teal, pants: 0xe23f7d, shin: 0xf6d3b8, shoe: 0xffffff, sole: 0xe23f7d, torso: [1.06, 0.98, 0.64], arm: 0.48, armW: 0.34, leg: 0.52, legW: 0.41, head: [1.08, 0.98, 0.98], scale: 0.84 });
  const H = mat(0xf4f1f6, { rough: 0.6 }), h = c.head, [w, hh, d] = c.B.head, R = rng(21), f = front(c);
  h.add(mesh(rbox(w * 1.08, 0.3, d * 1.08, 0.13), H, 0, HEAD0 + hh, -0.02)); h.add(mesh(rbox(w * 1.08, 0.72, 0.26, 0.11), H, 0, HEAD0 + hh - 0.3, -d / 2 + 0.02));
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, m = mesh(rbox(0.29, 0.27, 0.29, 0.12), H, Math.sin(a) * w * 0.47, HEAD0 + hh + 0.06 + R() * 0.07, Math.cos(a) * d * 0.45); m.rotation.set(R(), R() * 3, R()); h.add(m); }
  h.add(mesh(rbox(0.52, 0.42, 0.5, 0.2), H, 0, HEAD0 + hh + 0.34, -0.12)); const stick = mesh(rbox(0.9, 0.06, 0.06, 0.02), mat(0xe23f7d), 0, HEAD0 + hh + 0.34, -0.12); stick.rotation.z = 0.4; h.add(stick);
  for (const s of [-1, 1]) { h.add(mesh(rbox(0.1, 0.12, 0.1, 0.05), mat(0xfff6ea, { rough: 0.15 }), s * (w / 2 + 0.03), HEAD0 + 0.26, 0.05)); c.torso.add(mesh(rbox(0.16, 0.9, 0.05, 0.02), mat(0xf5c33b), s * 0.13, 0.45, f)); }
  c.torso.add(mesh(rbox(0.6, 0.14, 0.56, 0.06), mat(0xfff6ea), 0, 0.93, 0)); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; c.torso.add(mesh(new THREE.SphereGeometry(0.052, 12, 8), mat(0xfff6ea, { rough: 0.15 }), Math.sin(a) * 0.33, 0.9 - Math.cos(a) * 0.17, 0.33)); }
  c.legs.forEach((l) => l.lo.add(mesh(rbox(0.43, 0.2, 0.44, 0.07), mat(0xffffff), 0, -0.4, 0)));
  c.faces = faceSet(STYLES.granny.face); return c.own();
};
/** pixel shades: chunky voxels, one per dark cell */
export const makeShades = (s = 1) => {
  const g = new THREE.Group(), rows = ["XXXXXXXXXXXXXX", ".XWXXX..XWXXX.", ".XXWXX..XXWXX.", "..XXX....XXX.."], u = 0.072 * s, box = new THREE.BoxGeometry(u, u, 0.09);
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") g.add(mesh(box, mat(ch === "W" ? 0xffffff : 0x0c0c12, { rough: 0.55 }), (i - 6.5) * u, -j * u, 0)); }));
  return g;
};
export const makeWalker = () => {
  const g = new THREE.Group(), al = mat(0xc9ced8, { metal: 0.8, rough: 0.25 }), rub = mat(0x2a2a33), T = (x: number, y: number, z: number, w: number, h: number, d: number) => g.add(mesh(rbox(w, h, d, 0.035), al, x, y, z));
  for (const s of [-1, 1]) { for (const z of [-0.26, 0.26]) { T(s * 0.58, 0.75, z, 0.08, 1.4, 0.08); g.add(mesh(rbox(0.13, 0.13, 0.13, 0.05), rub, s * 0.58, 0.07, z)); } T(s * 0.58, 1.44, 0, 0.08, 0.08, 0.6); g.add(mesh(rbox(0.13, 0.13, 0.36, 0.05), rub, s * 0.58, 1.46, -0.08)); T(s * 0.58, 0.6, 0, 0.06, 0.06, 0.5); }
  T(0, 1.2, 0.26, 1.16, 0.08, 0.08); T(0, 0.8, 0.26, 1.16, 0.07, 0.07);
  for (const s of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(0.13, 16, 12), mat(0xd6ea3c, { rough: 0.8 }), s * 0.58, 0.11, -0.26); g.add(b); }
  return g;
};
export class Pigeon {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group(); lids: THREE.Mesh[] = [];
  constructor() {
    const grey = mat(0x8d9bb4), dark = mat(0x55617c), neck = mat(0x3f8f80, { metal: 0.45, rough: 0.3 }), or = mat(0xf07f4a);
    this.root.add(this.body, this.head);
    const b = mesh(rbox(0.78, 0.74, 1.12, 0.3, 6), grey, 0, 0.72, 0); b.rotation.x = -0.35; this.body.add(b);
    for (const s of [-1, 1]) { const w = mesh(rbox(0.14, 0.5, 0.95, 0.07), dark, s * 0.42, 0.76, -0.1); w.rotation.x = -0.35; this.body.add(w); this.body.add(mesh(rbox(0.09, 0.4, 0.09, 0.04), or, s * 0.17, 0.2, 0.05)); this.body.add(mesh(rbox(0.2, 0.06, 0.32, 0.025), or, s * 0.17, 0.03, 0.12)); }
    const t = mesh(rbox(0.46, 0.1, 0.6, 0.04), dark, 0, 0.52, -0.72); t.rotation.x = 0.2; this.body.add(t);
    this.body.add(mesh(rbox(0.48, 0.5, 0.46, 0.2), neck, 0, 1.12, 0.3));
    this.head.position.set(0, 1.35, 0.34); this.head.add(mesh(rbox(0.54, 0.52, 0.52, 0.2, 6), grey, 0, 0.16, 0));
    const bk = mesh(rbox(0.15, 0.11, 0.26, 0.04), mat(0x3a3a44), 0, 0.09, 0.34); this.head.add(bk); this.head.add(mesh(rbox(0.17, 0.08, 0.1, 0.035), mat(0xf4f1ea), 0, 0.16, 0.27));
    for (const s of [-1, 1]) { this.head.add(mesh(new THREE.SphereGeometry(0.115, 20, 14), mat(0xff8a2b, { rough: 0.25 }), s * 0.165, 0.24, 0.2)); this.head.add(mesh(new THREE.SphereGeometry(0.062, 16, 12), mat(0x0c0c12, { rough: 0.1 }), s * 0.175, 0.235, 0.275)); const lid = mesh(rbox(0.27, 0.1, 0.2, 0.04), dark, s * 0.17, 0.33, 0.23); this.head.add(lid); this.lids.push(lid); }
  }
}
