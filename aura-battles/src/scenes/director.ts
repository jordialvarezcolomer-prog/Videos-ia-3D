import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { T, beatAt } from "../timeline";
import { clamp, hit, inCubic, keys, lerp, outBack, outCubic, ramp, smooth, wobble } from "../lib/math";
import { mix, mirror, type Pose, type V3 } from "../choreography/engine";
import { champDance, cringeDance, dogDance, go, grannyDance, robotDance, twerkDance, TWERK_YAW, idle, P, REST, walk } from "../choreography/dances";
import { makeBuff, makeCop, makeDog, makeGranny, makeHero, makeRich, makeShades, makeVictim, makeWalker, Pigeon } from "../characters/cast";
import { mat, mesh, rbox, type BlockCharacter } from "../characters/rig";
import type { Expr } from "../characters/faces";
import { Arena, FLOOR } from "./arena";
import { Crowd } from "./crowd";
import { Fx, type Pop } from "./fx";
import { makeTown } from "./town";

const { hook: H, r1: A, r2: B, semi: S, final: G } = T;
const GOLD = new THREE.Color("#ffb52e"), VIOLET = new THREE.Color("#a24dff"), CYAN = new THREE.Color("#35dcff"), RED = new THREE.Color("#ff2f3f"), LIME = new THREE.Color("#7dff6a");
const g$ = "#8dff5a", r$ = "#ff4b52", y$ = "#ffd23d";
const POPS: Pop[] = [
  { f: H.drop - 8, text: "-99,999", color: r$, x: 0, y: 3.5, s: 0.62, life: 34 },
  ...[1, 2, 3, 4, 5].map((b) => ({ life: 18, f: H.twerk + b * H.twerkBeat, text: ["-100", "-500", "-2,000", "-9,000", "-20,000"][b - 1], color: r$, x: b % 2 ? 0.5 : -0.6, y: b % 2 ? 1.15 : 2.5, s: 0.32 })),
  { f: A.flex + 28, text: "+500", color: y$, x: -1.3, y: 1.0, s: 0.52 }, { f: A.flex + 56, text: "+800", color: y$, x: 1.25, y: 1.0, s: 0.5 }, { f: A.flex + 84, text: "+1,200", color: y$, x: -1.15, y: 1.75, s: 0.46 },
  ...[1, 2, 3, 4, 5].map((b) => ({ life: 22, f: A.dance + b * A.beat, text: "+1,000", color: g$, x: b % 2 ? 0.7 : -0.86, y: 1.5 + (b % 3) * 0.4, s: 0.35 })),
  { f: A.dance + 8 * A.beat, text: "+50,000", color: y$, x: 0, y: 3.3, s: 0.7, life: 48 },
  { f: B.cringe + 30, text: "-10", color: r$, x: 0.66, y: 2.6, s: 0.38 }, { f: B.cringe + 52, text: "-250", color: r$, x: -0.42, y: 2.2, s: 0.38 }, { f: B.slam, text: "-9,999", color: r$, x: 0, y: 2.6, s: 0.8, life: 30 },
  { f: S.cash + 14, text: "+2,000", color: y$, x: 0.72, y: 1.5, s: 0.46 }, ...[2, 4, 6, 8, 10].map((b) => ({ f: S.dance + b * S.beat, text: b > 7 ? "+9,000" : "+5,000", color: b > 7 ? y$ : "#d59bff", x: b % 4 ? 0.84 : -0.84, y: 1.6 + (b % 3) * 0.4, s: 0.35 })),
  { f: S.crack + 22, text: "-5,000", color: r$, x: 0.8, y: 0.9, s: 0.4 },
  { f: G.laughed + 3, text: "+5,000", color: y$, x: -2.75, y: 1.75, z: 0.2, s: 0.46 },
  ...[1, 3, 5, 8, 10, 11.6].map((b, i) => ({ f: Math.round(G.dance + b * G.beat), text: ["+100", "+500", "+1K", "+10K", "+1M", "+1B"][i], color: i > 2 ? y$ : g$, x: i % 2 ? -0.84 : 0.66, y: 1.4 + (i % 3) * 0.4, s: 0.36 + i * 0.01 })),
];
/** where the launched ones disappear with a twinkle */
const STAR: V3 = [5, 38, -36];
type Cam = { f: number; a: V3; b?: V3; t: V3; u?: V3; fov?: number; fov2?: number; e?: (x: number) => number; punch?: number; roll?: number };
const aerialA: V3 = [5, 74, 44], aerialT: V3 = [0, 0, -1];
const wheelCam = (f: number, lock: number): Cam[] => [{ f, a: [2.6, 3.6, 9.4], b: [0.7, 4.6, 6.8], t: [0, 5.2, -6], u: [0, 5.5, -6.2], fov: 48, fov2: 44, e: outCubic }, { f: lock, a: [0, 5.3, 4.6], b: [0, 5.5, 3.8], t: [0, 5.95, -6.4], fov: 46, fov2: 42, e: outBack }];
/** the edit: one entry per shot. The view holds the dancer in the central safe area (HUD above, captions / buttons below and right) */
export const CAMS: Cam[] = [
  { f: 0, a: aerialA, b: [0.6, 3.1, 10.6], t: aerialT, u: [0, 1.95, 0], fov: 46, fov2: 42, e: (x) => 1 - (1 - x) ** 3.4 },
  { f: H.twerk + H.twerkBeat, a: [-1.0, 1.0, 6.9], b: [-0.3, 1.3, 6.3], t: [0, 1.6, 0], fov: 42, punch: 1.3 },
  { f: H.drop - 8, a: [0.7, 2.2, 8.0], b: [0.35, 2.3, 7.0], t: [0, 2.3, 0], fov: 42 },
  { f: H.launch - 10, a: [-1.7, 1.0, 10.4], b: [-1.7, 1.2, 12], t: [0, 1.9, 0], u: [0, 5.2, 0], fov: 46, fov2: 52, e: (x) => x ** 3 },
  { f: H.launch + 12, a: [0, 2.2, 13.5], b: [0, 6.6, 11.6], t: [0, 9, -1], u: [0, 10.9, -2.4], fov: 50, fov2: 44, e: outCubic },
  ...wheelCam(A.wheel, A.lock),
  { f: A.flex, a: [-1.5, 1.15, 12], b: [-0.7, 1.3, 11.2], t: [0, 2.5, 0], fov: 42, punch: 1 }, { f: A.flex + 3 * A.flexBeat, a: [2.4, 1.3, 10.4], b: [1.4, 1.4, 10.2], t: [0, 2.6, 0], fov: 43, punch: 1 }, { f: A.flex + 6 * A.flexBeat, a: [-0.8, 2.6, 9.8], b: [-0.4, 2.6, 8.8], t: [0, 2.9, 0], fov: 42, punch: 1 },
  { f: A.dogIn, a: [3.6, 1.3, 8.0], b: [1.2, 1.7, 8.6], t: [1.4, 1.4, 0], u: [0, 1.75, 0], fov: 40 },
  { f: A.dance, a: [0, 1.7, 9.0], b: [-0.7, 1.6, 8.4], t: [0, 1.95, 0], fov: 41, punch: 1 }, { f: A.dance + 4 * A.beat, a: [-2.6, 1.1, 7.6], b: [-1.5, 1.15, 7.4], t: [0, 2.0, 0], fov: 42, punch: 1 },
  { f: A.dance + 6 * A.beat, a: [-2.4, 2.8, 5.6], b: [-2.8, 2.8, 4.9], t: [-4.3, 3.3, -1.4], fov: 42 }, { f: A.dance + 7 * A.beat, a: [0.5, 2.3, 5.6], b: [0.1, 2.35, 4.9], t: [0, 2.6, 0], fov: 42, punch: 1 },
  { f: A.dance + 8 * A.beat, a: [1.6, 1.0, 9.6], b: [0.2, 1.4, 10.4], t: [0, 2.05, 0], fov: 42, punch: 1 },
  { f: A.collapse, a: [-1.7, 3.0, 8.8], b: [-2.0, 4.0, 7.4], t: [-3.9, 2.4, -1.2], u: [-3.8, 1.2, -0.4], fov: 48 },
  ...wheelCam(B.wheel, B.lock),
  { f: B.strut, a: [2.2, 1.0, 9.2], b: [0.2, 1.4, 9.2], t: [-1.6, 2.3, 0], u: [0, 2.4, 0], fov: 42 },
  { f: B.cringe, a: [0, 1.9, 9.6], b: [0, 1.9, 8.9], t: [0, 2.1, 0], fov: 42 }, { f: B.cringe + 36, a: [0.5, 3.1, 6.2], b: [0.3, 3.1, 5.6], t: [0, 3.4, 0], fov: 42 },
  { f: B.flip, a: [4.0, 1.5, 10.0], b: [2.8, 1.5, 9.4], t: [0, 2.5, 0], u: [0, 1.9, 0.2], fov: 46 },
  { f: B.pigeon, a: [3.1, 1.45, 2.7], b: [3.4, 1.45, 2.0], t: [4.3, 1.62, -1.3], fov: 40, fov2: 36 },
  { f: B.getup, a: [-0.6, 1.8, 8.2], b: [-0.3, 2.4, 8.0], t: [0, 1.7, 0.2], u: [0, 2.7, 0], fov: 42 },
  { f: B.launch - 10, a: [2.0, 1.1, 10.4], b: [2.0, 1.2, 12], t: [0, 2.0, 0], u: [0, 5.2, 0], fov: 46, fov2: 52, e: (x) => x ** 3 }, { f: B.launch + 12, a: [0.5, 1.2, 12.5], b: [0.5, 1.2, 12.8], t: [0, 11, -4], u: [0, 17, -12], fov: 50, e: outCubic },
  ...wheelCam(S.wheel, S.lock),
  { f: S.cash, a: [-1.4, 0.95, 8.4], b: [-0.5, 1.1, 7.7], t: [0, 2.5, 0], fov: 44 },
  { f: S.dance, a: [0, 1.6, 9.6], b: [0.8, 1.5, 9.0], t: [0, 2.5, 0], fov: 42, punch: 1.2 }, { f: S.dance + 3 * S.beat, a: [3.4, 0.95, 8.2], b: [2.2, 1.0, 8.3], t: [0, 2.55, 0], fov: 43, punch: 1.2 },
  { f: S.dance + 6 * S.beat, a: [-0.6, 1.7, 9.5], b: [0, 1.6, 9.1], t: [0, 2.5, 0], fov: 42, punch: 1.2 }, { f: S.dance + 9 * S.beat, a: [-2.4, 0.9, 7.8], b: [-1.2, 1.0, 7.8], t: [0, 2.65, 0], fov: 43, punch: 1.2 },
  { f: S.cop, a: [2.4, 1.3, 9.0], b: [0.8, 1.5, 9.2], t: [1.6, 2.4, 0], u: [0, 2.5, 0], fov: 42 },
  { f: S.copy, a: [0, 1.6, 9.2], b: [0, 1.7, 8.8], t: [0, 2.5, 0], fov: 43 }, { f: S.crack - 3, a: [2.2, 2.2, 7.6], b: [2.1, 2.2, 7.2], t: [0.3, 2.35, 0], fov: 42 },
  { f: S.forfeit, a: [2.4, 1.5, 8.8], b: [3.0, 1.5, 8.8], t: [0.9, 2.2, 0], u: [2.7, 2.1, -0.4], fov: 42 },
  ...wheelCam(G.wheel, G.lock),
  { f: G.laugh, a: [0.9, 2.0, 7.0], b: [0.4, 2.0, 6.2], t: [0, 1.95, 0], fov: 41 }, { f: G.laughed, a: [-1.4, 2.2, 6.2], b: [-1.7, 2.3, 5.4], t: [-3.6, 2.5, -1.2], fov: 42 },
  { f: G.toss, a: [0.2, 1.2, 9.2], b: [0, 1.45, 6.6], t: [0, 2.3, 0], u: [0, 2.1, 0], fov: 46, fov2: 38, e: smooth },
  { f: G.dance, a: [0, 1.5, 9.0], b: [0.5, 1.4, 8.4], t: [0, 1.85, 0], fov: 42, punch: 1.5 }, { f: G.dance + 4 * G.beat, a: [-2.8, 0.95, 7.4], b: [-1.8, 1.0, 7.3], t: [0, 1.9, 0], fov: 43, punch: 1.5 },
  { f: G.dance + 7 * G.beat, a: [-2.6, 2.7, 5.4], b: [-3.0, 2.7, 4.7], t: [-4.3, 3.0, -1.4], fov: 42 },
  { f: G.dance + 8 * G.beat, a: [0, 1.7, 10.4], b: [0, 1.6, 9.8], t: [0, 2.1, 0], fov: 42, punch: 1.5 }, { f: G.dance + 11 * G.beat, a: [2.8, 1.0, 8.8], b: [1.6, 1.0, 8.6], t: [0, 2.1, 0], fov: 43, punch: 1.5 },
  { f: G.dance + 14 * G.beat, a: [-0.4, 1.0, 9.0], b: [0.2, 1.6, 8.2], t: [0, 2.0, 0], fov: 44 },
  { f: G.freeze, a: [0.6, 1.5, 9.2], b: [0.4, 1.7, 8.0], t: [0.25, 2.05, 0], fov: 42, fov2: 41, e: outCubic },
  { f: G.bow, a: [0.3, 2.4, 10.6], b: [0, 2.2, 9.8], t: [-0.1, 1.85, 0], fov: 45 },
  { f: G.throne, a: [1.8, 2.2, 8.6], b: [0.5, 2.6, 6.4], t: [0, 2.55, 0], u: [0, 2.75, 0], fov: 42, fov2: 40, e: smooth },
  { f: G.rise, a: [0.5, 2.6, 6.4], b: aerialA, t: [0, 2.75, 0], u: aerialT, fov: 40, fov2: 46, e: (x) => x * x * (2.2 * x - 1.2 + (1 - (2.2 - 1.2))) },
];
/** frames where the picture whips: directional blur peaks here */
const WHIPS: [number, number, number][] = [[0, 26, 0.5], [A.wheel - 4, 8, 1], [B.wheel - 4, 8, 1], [S.wheel - 4, 8, 1], [G.wheel - 4, 8, 1], [A.flex - 4, 7, 0.8], [B.strut - 4, 7, 0.8], [S.cash - 4, 7, 0.8], [G.laugh - 4, 7, 0.8], [G.rise, 30, 0.45]];
export const blurAt = (f: number) => Math.max(0, ...WHIPS.map(([a, n, k]) => (f < a || f > a + n ? 0 : Math.sin(((f - a) / n) * Math.PI) * k)));
const SHAKES: [number, number, number][] = [[H.launch, 0.28, 5], [A.lock, 0.12, 3], [A.dance + 8 * A.beat, 0.3, 5], [A.collapse + 22, 0.22, 4], [B.lock, 0.12, 3], [B.slam, 0.42, 4], [B.launch, 0.32, 5], [S.lock, 0.12, 3], [S.cash + 6, 0.16, 4], [G.lock, 0.16, 4], [G.dance, 0.4, 6], [G.freeze, 0.34, 6]];

const blinkOr = (f: number, e: Expr, s = 0): Expr => ((f + s) % 97 < 4 ? "blink" : e);
export class Director {
  scene = new THREE.Group(); camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.1, 600); sun = new THREE.DirectionalLight(0xffcf94, 2.7); arena = new Arena(); crowd = new Crowd(); fx = new Fx(POPS);
  victim = makeVictim(); buff = makeBuff(); dog = makeDog(); hero = makeHero(); rich = makeRich(); cop = makeCop(); granny = makeGranny(); pigeon = new Pigeon(); walker = makeWalker(); dogShades = makeShades(1.05); gShades = makeShades(1.02); throne = new THREE.Group(); flag = new THREE.Group(); star: THREE.Mesh; env?: THREE.Texture;
  constructor() {
    const s = this.scene, hemi = new THREE.HemisphereLight(0xb4d2ff, 0xd9a57c, 0.95); s.add(makeTown(), this.arena.group, this.crowd.group, this.fx.group, hemi, this.sun, this.sun.target);
    this.sun.position.set(9, 17, 13); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 1; c.far = 60; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 4;
    for (const a of this.actors()) s.add(a.root); s.add(this.pigeon.root, this.walker, this.throne);
    this.dog.head.add(this.dogShades); this.granny.head.add(this.gShades);
    // white flag for the officer
    this.flag.add(mesh(rbox(0.06, 1.1, 0.06, 0.02), mat(0xb98a5a), 0, 0.4, 0), mesh(rbox(0.62, 0.42, 0.03, 0.01), mat(0xffffff), 0.34, 0.72, 0)); this.cop.limbs[0].end.add(this.flag);
    // hover throne: velvet, gold and a glowing cushion of air
    const v = mat(0x6a2bd0, { rough: 0.6 }), au = mat(0xf2b63a, { metal: 0.65, rough: 0.28 }), gl = mat(0x331a55, { emissive: 0x3ee6ff, glow: 2.6 }), t = this.throne;
    t.add(mesh(rbox(2.5, 0.42, 1.6, 0.2), au, 0, 0, -0.12), mesh(rbox(1.7, 0.34, 1.4, 0.14), v, 0, 0.32, 0.15), mesh(rbox(1.9, 2.5, 0.42, 0.2), au, 0, 1.5, -0.72), mesh(rbox(1.55, 2.1, 0.3, 0.16), v, 0, 1.5, -0.56));
    for (const q of [-1, 1]) { t.add(mesh(rbox(0.4, 0.62, 1.5, 0.16), au, q * 1.05, 0.62, 0.1), mesh(rbox(0.46, 0.16, 1.4, 0.07), v, q * 1.05, 0.98, 0.1), mesh(new THREE.SphereGeometry(0.27, 20, 14), au, q * 0.82, 2.92, -0.72), mesh(rbox(0.34, 0.24, 1.9, 0.1), mat(0x2a2438), q * 1.45, -0.05, 0.1), mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 20).rotateX(Math.PI / 2), gl, q * 1.45, -0.05, 1.06, false)); }
    for (let i = -1; i <= 1; i++) t.add(mesh(new THREE.ConeGeometry(0.17, 0.5, 4), au, i * 0.36, 2.98 + (i ? 0 : 0.14), -0.72)); const ring = mesh(new THREE.TorusGeometry(1.0, 0.09, 10, 48).rotateX(Math.PI / 2), gl, 0, -0.26, 0.1, false); t.add(ring);
    this.star = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2), fog: false, toneMapped: false })); s.add(this.star);
  }
  actors() { return [this.victim, this.buff, this.dog, this.hero, this.rich, this.cop, this.granny]; }
  init(gl: THREE.WebGLRenderer, scene: THREE.Scene) { const p = new THREE.PMREMGenerator(gl); this.env = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = this.env; scene.environmentIntensity = 0.26; scene.fog = new THREE.FogExp2(0xd6dcf0, 0.0048); }
  private put(c: BlockCharacter, pose: Pose, face: Expr, x: number, y: number, z: number, ry = 0, o: { rx?: number; cy?: number; grey?: number } = {}) {
    c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); c.apply(pose); c.setFace(face);
    const rx = o.rx ?? 0, m = 1.75; c.body.rotation.x = rx; c.body.position.set(0, (o.cy ?? m) - m * Math.cos(rx), -m * Math.sin(rx)); c.grey(o.grey ?? 0);
  }
  /** thrown by the trapdoor at frame L */
  private launched(c: BlockCharacter, f: number, L: number, from: Pose, face: Expr, grey = 0) {
    const t = (f - L) / 30, k = clamp(t / 1.07); if (t > 1.07) return void (c.root.visible = false);
    const dip = f < L ? -0.55 * inCubic((f - L + 6) / 6) : 0, y = t < 0 ? dip : STAR[1] * k ** 1.2;
    this.put(c, t < 0 ? go(from, P.shock, (f - L + 9) / 5) : mix(P.airX, P.tuck, 0.5 + 0.5 * Math.sin(t * 14)), face, STAR[0] * k * k, FLOOR + y, STAR[2] * k * k, t > 0 ? t * 5 : 0, { rx: t > 0 ? -t * 9 : 0, grey });
  }
  update(f: number) {
    const { beat, dancing } = beatAt(f), X = 4.3, Z = -1.4, PY = 0.29; for (const a of this.actors()) a.root.visible = false; this.pigeon.root.visible = this.walker.visible = this.throne.visible = this.star.visible = this.flag.visible = this.dogShades.visible = this.gShades.visible = false;
    let aura = 0, col = CYAN.clone(), col2 = VIOLET.clone(), ax = 0, az = 0, ar = 1, beams = 0, bolts = 0, bow = 0, hype = 0.12, spin = 0, spinning = 0; const down = 1 - Math.abs(Math.sin(beat * Math.PI));
    const starAt = (L: number) => { const u = (f - L - 32) / 14; if (u > 0 && u < 1) { this.star.visible = true; this.star.position.set(...STAR); const s = Math.sin(u * Math.PI); this.star.scale.set(s * 0.7, s * 5, 0.2); this.star.rotation.z = u * 1.5; } };
    if (f < H.end) {
      const gr = ramp(f, H.drop - 6, H.drop + 8); hype = f > H.launch ? 1 : 0.35; col = f > H.drop - 6 ? RED.clone() : CYAN.clone(); aura = 0.35 * (1 - gr) + 0.02;
      const tw = (f - H.twerk) / H.twerkBeat; if (tw > -0.8 && f < H.drop - 8) { const u = smooth(clamp((tw + 0.8) / 0.8)); this.put(this.victim, mix(idle(f * 2), twerkDance(Math.max(0, tw)), u), blinkOr(f, tw > 4.8 ? "wink" : "smug"), 0, FLOOR, 0, TWERK_YAW * u); hype = 0.55; } else if (f < H.launch - 9) this.put(this.victim, f < H.drop - 8 ? idle(f * 2) : go(twerkDance(6), P.shock, (f - H.drop + 8) / 7), f < H.drop - 8 ? "happy" : f < H.drop + 8 ? "shock" : "sad", 0, FLOOR, 0, TWERK_YAW * (1 - smooth(clamp((f - H.drop + 8) / 6))) * +(f >= H.drop - 8), { grey: gr }); else this.launched(this.victim, f, H.launch, P.shock, "panic", 1); starAt(H.launch);
      if (f > H.drop + 8 && f < H.launch - 9) this.put(this.victim, go(P.shock, { ...idle(f), s: [0.32, 0, 0], h: [0.42, 0, 0] }, (f - H.drop - 8) / 9), "sad", 0, FLOOR, 0, 0, { grey: 1 });
    } else if (f < A.end + 39) {
      // ── ROUND 1
      if (f < A.lock + 26) { spin = Arena.spin(f, A.wheel, A.lock, 1, 8, 3); spinning = 1 - ramp(f, A.lock - 14, A.lock); hype = f > A.lock ? 0.9 : 0.3; }
      else spin = 0;
      const bt = (i: number) => A.dance + i * A.beat, rb = Math.max(0, (f - A.flex) / A.flexBeat);
      if (f >= A.flex - 2 && f < A.dogIn) { this.put(this.buff, robotDance(rb), rb > 7 ? "strain" : blinkOr(f, Math.floor(rb) % 4 === 3 ? "strain" : "angry"), 0, FLOOR, 0, 0); aura = 0.5; col = GOLD.clone(); col2 = new THREE.Color("#ff7a2e"); ar = 1.25; hype = 0.45; this.put(this.dog, P.fours, blinkOr(f, "idle"), X, PY, Z + 0.4, -0.6); }
      else { const sh = f > bt(5); if (f < A.collapse) this.put(this.buff, sh ? go(P.arms, P.shock, (f - bt(6)) / 8) : P.arms, sh ? "shock" : blinkOr(f, "smug"), -X, PY, Z, 0.45);
        else { const u = f - A.collapse, k = clamp(u / 14); this.put(this.buff, u < 14 ? go(P.shock, P.kneel, k, 0.6) : mix(P.kneel, { ...REST, hl: [0.95, 0.9, 0.5], hr: [-0.95, 0.9, 0.5] }, ramp(f, A.collapse + 14, A.collapse + 22)), u < 14 ? "shock" : "sad", -X, PY, Z + ramp(f, A.collapse + 14, A.collapse + 22) * 0.6, 0.55, u > 14 ? { rx: inCubic((u - 14) / 8) * 1.52, cy: lerp(1.75, 0.5, inCubic((u - 14) / 8)), grey: ramp(f, A.collapse + 10, A.collapse + 26) } : {}); } }
      if (f >= A.dogIn && f < A.dance) { const u = ramp(f, A.dogIn, A.dogIn + 22), up = (f - A.dogIn - 23) / 13, tro = Math.sin(f * 1.1) * (1 - ramp(f, A.dogIn + 18, A.dogIn + 23)), q: Pose = { ...P.fours, fl: [0.24, Math.max(0, tro) * 0.14, -0.6 + tro * 0.22], fr: [-0.24, Math.max(0, -tro) * 0.14, -0.6 - tro * 0.22], hl: [0.32, 0.98, 1.0 - tro * 0.2], hr: [-0.32, 0.98, 1.0 + tro * 0.2] }; this.put(this.dog, up > 0 ? go(q, dogDance(0), up, 1.3) : q, "idle", lerp(X, 0, u), lerp(PY, FLOOR, smooth(u * 2 - 0.6)) + Math.sin(clamp(u * 2 - 0.6) * Math.PI) * 0.35, lerp(Z, 0, u), up > 0 ? lerp(-1.2, 0, smooth(up * 1.6)) : -1.25); }
      if (f >= A.dance) { const b = Math.min((f - A.dance) / A.beat, 11.99), sd = ramp(f, bt(7), bt(8), inCubic); this.put(this.dog, dogDance(b), b > 8 ? "smug" : blinkOr(f, "idle", 40), 0, FLOOR, 0); const p = clamp(b / 8); aura = 0.2 + 0.8 * p; col = CYAN.clone().lerp(p < 0.75 ? VIOLET : GOLD, p < 0.75 ? p : (p - 0.75) * 4); col2 = p >= 1 ? new THREE.Color("#ff6ad5") : CYAN.clone(); hype = 0.35 + 0.65 * p; if (f >= bt(7)) { this.dogShades.visible = true; this.dogShades.position.set(0, lerp(4.4, 0.9, sd) + 0.1 * hit(f, bt(8), 3), 0.55); this.dogShades.rotation.z = (1 - sd) * 2.4; } }
      const ears = this.dog.head.children.filter((c) => c.name === "ear"); ears.forEach((e) => (e.rotation.z = e.userData.s * (0.12 + 0.5 * Math.abs(Math.sin((beat - 0.18) * Math.PI)) * (dancing === "dog" ? 1 : 0.2)))); this.dog.pelvis.children.find((c) => c.name === "tail")!.rotation.y = Math.sin(f * 0.9) * 0.6;
    } else if (f < B.end) {
      // ── ROUND 2
      if (f < B.strut) { spin = Arena.spin(f, B.wheel, B.lock, 0, 2, 2); spinning = 1 - ramp(f, B.lock - 12, B.lock); hype = f > B.lock ? 0.9 : 0.3; } else spin = Math.PI / 2;
      const pg = this.pigeon; pg.root.visible = true; pg.root.position.set(X, PY, Z); pg.root.rotation.y = -0.5; const tilt = outBack(clamp((f - B.pigeon - 16) / 7), 2) - outBack(clamp((f - B.getup) / 7)) * 1, pk = Math.max(0, Math.sin(f * 0.21)) ** 12; pg.head.rotation.set(f > B.pigeon && f < B.getup ? 0.02 : pk * 0.25 - ramp(f, B.launch, B.launch + 8) * (1 - ramp(f, B.launch + 52, B.launch + 58)) * 0.7, 0, tilt * 0.62); pg.root.rotation.y = f >= B.pigeon && f < B.getup ? -0.32 : -0.5; pg.lids.forEach((l) => (l.position.y = 0.33 - ((f + 11) % 61 < 4 ? 0.1 : 0)));
      const h = this.hero;
      if (f >= B.strut - 2 && f < B.cringe) { const u = ramp(f, B.strut, B.cringe - 10, (x) => x), e = ramp(f, B.cringe - 14, B.cringe - 4); this.put(h, mix(walk((f - B.strut) * 0.5, { swagger: 0.2, stride: 0.5 }), P.arms, e), "smug", lerp(-4.4, 0, u), lerp(0, FLOOR, smooth((u - 0.34) * 9)), lerp(-1.0, 0, u), lerp(1.25, 0, e)); hype = 0.4; aura = 0.28; }
      else if (f < B.flip && f >= B.cringe) { const b = (f - B.cringe) / 15; this.put(h, mix(P.arms, cringeDance(b), ramp(f, B.cringe, B.cringe + 5)), b < 2.4 ? "strain" : "idle", 0, FLOOR, 0); hype = 0.02; aura = 0.12 * (1 - b / 5); }
      else if (f >= B.flip && f < B.pigeon) { const c = clamp((f - B.flip) / 9), t = (f - B.flip - 10) / (B.slam - B.flip - 10); if (t < 0) this.put(h, go(cringeDance(4.8), P.crouch, c, 0.4), "smug", 0, FLOOR, 0); else { const u = clamp(t), sq = hit(f, B.slam, 3); this.put(h, u < 0.55 ? mix(P.crouch, P.tuck, clamp(u * 5)) : go(P.tuck, { ...P.airX, fl: [0.42, 0, 0], fr: [-0.42, 0, 0] }, (u - 0.55) * 4), u < 0.5 ? "happy" : "panic", 0, FLOOR, 0.2 * u, 0, { rx: -4.76 * (u < 1 ? smooth(u) * 0.35 + u * 0.65 : 1), cy: lerp(1.5, 0.36, u) + Math.sin(u * Math.PI) * 2.3 + sq * 0.0 + (t > 1 ? Math.abs(Math.sin((f - B.slam) * 0.55)) * 0.22 * hit(f, B.slam, 3) : 0) }); } hype = 0.05; }
      else if (f >= B.pigeon && f < B.launch - 9) { const u = ramp(f, B.getup + 5, B.getup + 20); this.put(h, u <= 0 ? { ...P.airX, fl: [0.42, 0, 0], fr: [-0.42, 0, 0] } : mix({ ...P.airX, fl: [0.42, 0, 0], fr: [-0.42, 0, 0] }, idle(f), u), u < 0.4 ? "sad" : "panic", 0, FLOOR, 0.2, 0, { rx: lerp(1.52, 0, u), cy: lerp(0.36, 1.75, u) }); hype = 0.05; }
      else if (f >= B.launch - 9) { this.launched(h, f, B.launch, idle(f), "panic"); hype = 0.9; starAt(B.launch); }
      if (f > B.slam) { col = RED.clone(); col2 = new THREE.Color("#ff7a2e"); } if (f > B.getup && f < B.launch) aura = 0.4;
    } else if (f < S.end) {
      // ── SEMIFINAL
      if (f < S.cash) { spin = Arena.spin(f, S.wheel, S.lock, 2, 4, 2); spinning = 1 - ramp(f, S.lock - 12, S.lock); hype = f > S.lock ? 0.9 : 0.3; } else spin = Math.PI;
      const r = this.rich, c = this.cop, ft = f < S.crack + 2 ? f : f < S.crack + 20 ? S.crack + 2 : f - 18;
      if (f >= S.cash - 2 && f < S.dance) { const u = f - S.cash; this.put(r, u < 5 ? go(idle(0), P.windUp, u / 5) : go(P.windUp, P.throwUp, (u - 5) / 7, 1.6), "laugh", 0, FLOOR, 0); bolts = u > 5 ? 1 : 0; aura = ramp(f, S.cash + 5, S.cash + 14); col = VIOLET.clone(); hype = 0.7; }
      else if (f >= S.dance && f < S.cop) { const b = (f - S.dance) / S.beat; this.put(r, mix(P.throwUp, champDance(b), clamp(b * 4)), b > 8 ? "happy" : "smug", 0, FLOOR, 0, b < 6 ? -0.45 * Math.cos((Math.floor(b / 3) % 2) * Math.PI) * smooth(b * 2) : 0); aura = 0.9; col = VIOLET.clone(); col2 = b > 6 ? new THREE.Color("#ff5fd2") : CYAN.clone(); bolts = 0.55 + 0.45 * hit(f, S.dance + Math.floor(b) * S.beat, 4); hype = 0.6 + 0.35 * clamp(b / 10); }
      else if (f >= S.cop) this.put(r, f > S.crack + 20 ? { ...P.belly, s: [0.3 - 0.3 * Math.abs(Math.sin(f * 0.5)), 0, 0] } : P.arms, f > S.crack + 20 ? "laugh" : blinkOr(f, "smug"), -X, PY, Z, 0.45);
      const co = f >= S.cop; if (f >= S.cash - 2 && !co) this.put(c, idle(f), S.dance + 60 < f ? "shock" : blinkOr(f, "idle", 20), X, PY, Z, -0.45);
      if (co && f < S.copy) { const u = ramp(f, S.cop, S.copy - 8, (x) => x), e = ramp(f, S.copy - 11, S.copy - 2); this.put(c, mix(walk((f - S.cop) * 0.46), P.arms, e * 0.0), "angry", lerp(X, 0, u), lerp(PY, FLOOR, smooth((u - 0.3) * 6)), lerp(Z, 0, u), lerp(-1.25, 0, e)); hype = 0.3; }
      else if (co && f < S.crack) { const b = (f - S.copy) / 17, p = champDance(b); this.put(c, mix(idle(0), mix(p, REST, 0.28), clamp(b * 3)), b < 1.4 ? "strain" : "happy", 0, FLOOR, 0, 0.2); hype = 0.3; }
      else if (co && f < S.forfeit) { const tr = f < S.crack + 20 ? 0 : Math.sin(f * 3) * 0.02, p = go(champDance(2.4), P.back, (ft - S.crack + 2) / 3, 0.5); this.put(c, { ...p, s: [p.s[0], p.s[1] + tr, p.s[2]] }, "panic", 0, FLOOR, 0, 0); hype = 0.08; }
      else if (co) { const u = ramp(f, S.forfeit, S.end, (x) => x), w = walk((f - S.forfeit) * 0.3, { stride: 0.2 }); this.flag.visible = true; this.flag.rotation.z = Math.sin(f * 0.5) * 0.4; this.put(c, { ...P.back, r: [0.2, 0, 0], fl: w.fl, fr: w.fr, hl: [0.95, 1.5, 0.35], h: [-0.55, -0.3, 0.1] }, "sad", lerp(0, 3.4, u), u > 0.72 ? 0 : FLOOR, lerp(0, -0.4, u), 1.1, {}); hype = 0.2; }
    } else {
      // ── GRAND FINALE
      if (f < G.laugh) { spin = Arena.spin(f, G.wheel, G.lock, 4, 6, 3); spinning = 1 - ramp(f, G.lock - 18, G.lock); hype = f > G.lock ? 1 : 0.3; } else spin = Math.PI * 1.5;
      const r = this.rich, n = this.granny, w = this.walker, bt = (i: number) => G.dance + i * G.beat, b = (f - G.dance) / G.beat;
      if (f >= G.laugh - 2 && f < G.bow) { const ha = Math.abs(Math.sin(f * 0.55)); this.put(r, f < G.toss ? { ...P.point, hl: [0.75, 0.75, 1.0], s: [-0.1 - ha * 0.1, 0.25, 0] } : f < bt(4) ? P.arms : go(P.arms, P.shock, (f - bt(4)) / 7), f < G.toss ? "laugh" : f < bt(1) ? "smug" : f < bt(4) ? "idle" : f < bt(12) ? "shock" : "panic", -X, PY, Z, 0.5); }
      if (f >= G.laugh - 2 && f < G.toss) { this.put(n, { ...P.walker, h: [-0.14, 0, Math.sin(f * 0.3) * 0.05] }, blinkOr(f, f > G.laugh + 16 ? "dead" : "idle"), 0, FLOOR, -0.25, 0); w.visible = true; w.position.set(0, FLOOR, 0.42); w.rotation.set(0, Math.PI, 0); w.scale.setScalar(0.9); hype = 0.25; }
      else if (f >= G.toss && f < G.dance) { const u = (f - G.toss) / 36, d = grannyDance(0).pose; this.put(n, u < 0.3 ? go(P.walker, P.windUp, u / 0.22, 0.6) : u < 0.62 ? go(P.windUp, P.throwUp, (u - 0.3) / 0.18, 1.6) : go(P.throwUp, d, (u - 0.62) / 0.36, 0.8), u > 0.3 ? "smug" : "dead", 0, FLOOR, 0); aura = u * 0.5; col = GOLD.clone(); hype = 0.25 + u * 0.3; }
      if (f >= G.toss && f < G.throne) { const u = clamp((f - G.toss - 11) / 25), k = ramp(f, G.toss, G.toss + 11); w.visible = f < G.throne; w.scale.setScalar(0.9); const bo = f > G.dance ? Math.abs(Math.sin((f - G.dance) * 0.4)) * 0.3 * hit(f, G.dance, 4) : 0; w.position.set(lerp(0, 1.32, u), FLOOR + (u < 1 ? k * 0.1 + 14.5 * u * (1 - u) + u * 0.62 : 0.62 + bo), lerp(0.42, 1.25, u)); w.rotation.set(0, Math.PI + u * 6.9, u * (Math.PI * 4 + Math.PI / 2)); if (u >= 1) w.rotation.set(0, Math.PI + 6.9, Math.PI / 2 + bo * 0.4); }
      if (f >= G.dance && f < G.bow) { const d = grannyDance(b), p = clamp(b / 14), fz = b >= 17; this.put(n, d.pose, fz ? "dead" : b < 4 ? "smug" : b < 8 ? "dead" : "happy", 0, FLOOR, 0, d.yaw); aura = 0.5 + 0.5 * p; col = GOLD.clone(); col2 = VIOLET.clone(); beams = b < 8 ? 0 : fz ? 1 : 0.35 + 0.4 * ramp(b, 8, 14); beams *= fz ? 1 : 0.75 + 0.25 * hit((b % 1) * 12, 0, 4); hype = 0.55 + 0.45 * p; bolts = b > 14 && b < 17 ? 0.8 : 0; ar = 1.05; if (b > 8) ax = d.pose.p[0]; }
      if (f >= G.bow && f < G.throne) { const u = clamp((f - G.bow - 11) / 9); this.put(n, P.arms, "dead", 0.95, FLOOR, 0, -0.25); bow = outBack(u, 1.1); this.put(r, mix(P.shock, { ...P.bow, r: [0.5, 0, 0], s: [0.95, 0, 0], h: [0.1, 0, 0] }, u), "sad", -1.35, FLOOR, -0.1, 0.35); ax = 0.95; aura = 1; beams = 0.8; col = GOLD.clone(); hype = 0; }
      if (f >= G.throne) { const t = f - G.throne, y = 0.82 + Math.sin(f * 0.13) * 0.1; bow = 1 - ramp(f, G.throne + 6, G.throne + 18); hype = 1 - bow; this.throne.visible = true; this.throne.position.set(0, FLOOR + y, 0); this.throne.rotation.y = lerp(-0.5, 0, outCubic(t / 26)); this.put(n, P.sit, f >= G.wink ? "wink" : "smug", 0, FLOOR + y - 0.12, 0.1, this.throne.rotation.y); this.gShades.visible = true; const d = ramp(f, G.throne + 6, G.throne + 16, inCubic), sl = ramp(f, G.wink - 5, G.wink); this.gShades.position.set(0, lerp(3.4, 0.74, d) + sl * 0.33, 0.57 + sl * 0.04); this.gShades.rotation.x = -sl * 0.35; aura = 0.8; beams = 0.45 * (1 - ramp(f, G.rise, G.rise + 12)); col = GOLD.clone(); this.put(r, P.bow, "sad", -X, PY, Z, 1.1); }
      if (f >= G.rise + 22) { this.throne.visible = false; n.root.visible = false; r.root.visible = false; this.put(this.victim, idle(f * 2), "happy", 0, FLOOR, 0); aura = 0.3; col = CYAN.clone(); }
    }
    const pulse = dancing ? down : 0.3; this.arena.update(f, { spin, spinning, aura: aura > 0.05 ? col : CYAN, pulse, launches: [H.launch, B.launch] });
    this.crowd.update(f >= S.crack + 2 && f < S.crack + 20 ? 0 : beat, hype, bow);
    this.cam(f, beat, dancing);
    this.fx.update(f, this.camera, { aura, color: col, color2: col2, x: ax, y: FLOOR, z: az, r: ar, beams, bolts, cash: f >= S.wheel && f < G.wheel ? [S.cash + 9, S.dance + 4 * S.beat, S.dance + 8 * S.beat] : [], confetti: [A.dance + 8 * A.beat, G.freeze, G.throne + 8].filter((x) => f < x + 88), dust: [[H.launch, 0, FLOOR, 0], [A.collapse + 22, -X, 0.2, Z + 1], [B.slam, 0, FLOOR, 0.4], [B.launch, 0, FLOOR, 0], [G.dance, 1.32, FLOOR, 1.25], [G.freeze, 0, FLOOR, 0]] });
  }
  cam(f: number, beat: number, dancing: string) {
    let i = 0; while (i + 1 < CAMS.length && f >= CAMS[i + 1].f) i++; const c = CAMS[i], end = CAMS[i + 1]?.f ?? T.duration, u = (c.e ?? ((x: number) => x))(clamp((f - c.f) / (end - c.f))), L = (a: V3, b: V3 | undefined, k: number) => lerp(a[k], (b ?? a)[k], u), cam = this.camera;
    const pos = [0, 1, 2].map((k) => L(c.a, c.b, k)), tg = [0, 1, 2].map((k) => L(c.t, c.u, k)); let sh = 0; for (const [a, k, h] of SHAKES) sh += k * hit(f, a, h) * (f - a < 40 ? 1 : 0);
    const n = Math.floor(beat), since = (beat - n) * 13, pk = dancing && c.punch ? c.punch * hit(since, 0, 3.2) * (n % 2 ? 0.55 : 1) : 0; if (pk) sh += pk * 0.018;
    cam.position.set(pos[0] + (wobble(f * 0.9, 1) * sh + wobble(f * 0.03, 4) * 0.05), pos[1] + (wobble(f * 1.1, 2) * sh + wobble(f * 0.035, 7) * 0.04), pos[2]);
    cam.up.set(0, 1, 0); cam.lookAt(tg[0], tg[1] + wobble(f * 1.2, 5) * sh * 0.5, tg[2]); cam.rotateZ(wobble(f, 9) * sh * 0.06 + (c.roll ?? 0)); cam.fov = lerp(c.fov ?? 42, c.fov2 ?? c.fov ?? 42, u) - pk * 3.4; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}
void mirror; void LIME;
