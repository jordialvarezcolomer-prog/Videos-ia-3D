import * as THREE from "three";
import { mat, mesh, rbox } from "../characters/rig";
import { canvasTexture, drawFace } from "../characters/faces";
import { STYLES } from "../characters/cast";
import { clamp, keys, outBack, outCubic, rng } from "../lib/math";
export const FLOOR = 0.42;
/** little 2D portrait used on the wheel, the VS card and the meters */
export const portrait = (x: CanvasRenderingContext2D, id: string, cx: number, cy: number, s: number, e: any = "idle") => {
  const S = STYLES[id]; x.save(); x.translate(cx - s / 2, cy - s / 2); x.scale(s / 512, s / 512);
  if (id === "pigeon") {
    x.fillStyle = "#3f8f80"; x.beginPath(); x.roundRect(150, 330, 212, 190, 70); x.fill(); x.fillStyle = S.skin; x.beginPath(); x.roundRect(106, 70, 300, 310, 120); x.fill();
    for (const q of [-1, 1]) { x.fillStyle = "#ff8a2b"; x.beginPath(); x.arc(256 + q * 78, 200, 50, 0, 7); x.fill(); x.fillStyle = "#0c0c12"; x.beginPath(); x.arc(256 + q * 70, 204, 24, 0, 7); x.fill(); x.fillStyle = "#55617c"; x.fillRect(256 + q * 78 - 56, 140, 112, 42); }
    x.fillStyle = "#3a3a44"; x.beginPath(); x.moveTo(216, 262); x.lineTo(296, 262); x.lineTo(256, 350); x.fill();
  } else {
    if (id === "dog") { x.fillStyle = "#5b5560"; x.beginPath(); x.roundRect(400, 70, 100, 280, 46); x.fill(); x.fillStyle = "#b9b2aa"; x.beginPath(); x.roundRect(12, 70, 100, 280, 46); x.fill(); }
    else { x.fillStyle = S.hair; x.beginPath(); x.roundRect(30, 6, 452, 330, 90); x.fill(); if (id === "granny") { x.beginPath(); x.arc(256, 6, 74, 0, 7); x.fill(); } }
    x.fillStyle = S.skin; x.beginPath(); x.roundRect(52, 66, 408, 420, 96); x.fill();
    if (id === "dog") { x.fillStyle = "#5b5560"; x.beginPath(); x.roundRect(290, 110, 150, 170, 60); x.fill(); x.fillStyle = "#f7f4ee"; x.beginPath(); x.roundRect(150, 280, 212, 180, 70); x.fill(); x.fillStyle = "#1d1820"; x.beginPath(); x.roundRect(212, 276, 88, 56, 24); x.fill(); }
    if (id === "buff") { x.fillStyle = "#e8542f"; x.fillRect(46, 96, 420, 54); }
    if (id === "cop") { x.fillStyle = "#1c2540"; x.beginPath(); x.roundRect(10, -10, 492, 130, 50); x.fill(); x.fillStyle = "#f5c33b"; x.beginPath(); x.arc(256, 56, 36, 0, 7); x.fill(); }
    const c = document.createElement("canvas"); c.width = c.height = 512; drawFace(c.getContext("2d")!, S.face, e); x.drawImage(c, 52, 60, 408, 408);
  }
  x.restore();
};
/** match-ups on the wheel; the four real rounds are 0, 2, 4 and 6 */
const WEDGES: [string, string][] = [["buff", "dog"], ["cop", "victim"], ["hero", "pigeon"], ["granny", "buff"], ["rich", "cop"], ["dog", "victim"], ["rich", "granny"], ["pigeon", "cop"]];
export class Arena {
  group = new THREE.Group(); neon: THREE.MeshStandardMaterial; ring2: THREE.MeshStandardMaterial; doors: THREE.Group[] = []; spring = new THREE.Group(); coil: THREE.Mesh; plate: THREE.Group; wheel = new THREE.Group(); wheelRoot = new THREE.Group(); pointer = new THREE.Group(); vs = new THREE.Group(); vsRing: THREE.Mesh; bulbs: THREE.MeshStandardMaterial[] = [];
  constructor() {
    const g = this.group, stone = mat(0xdcc4a0, { rough: 0.6 }), dark = mat(0x3a2f5c, { rough: 0.4 }), gold = mat(0xf2b63a, { metal: 0.55, rough: 0.32 });
    const lathe = (p: number[][], m: THREE.Material) => { const o = new THREE.Mesh(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), 96), m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    lathe([[3.05, 0], [3.05, 0.1], [2.98, 0.16], [2.8, 0.16]], stone); lathe([[2.8, 0.1], [2.8, 0.26], [2.74, 0.31], [2.62, 0.31]], dark);
    this.neon = new THREE.MeshStandardMaterial({ color: 0x33204a, emissive: 0x3ee6ff, emissiveIntensity: 2.4, roughness: 0.4 }); this.ring2 = this.neon.clone();
    lathe([[2.63, 0.3], [2.6, 0.38], [2.5, 0.4], [2.42, 0.4]], this.neon); lathe([[2.42, 0.36], [2.42, 0.42], [1.26, 0.42]], dark);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, o = mesh(rbox(0.1, 0.03, i % 6 ? 0.34 : 0.62, 0.012, 1), i % 6 ? gold : this.ring2, Math.sin(a) * 2.02, 0.425, Math.cos(a) * 2.02, false); o.rotation.y = a; g.add(o); }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.04, 10, 72).rotateX(Math.PI / 2), gold); lip.position.y = 0.425; lip.receiveShadow = true; g.add(lip);
    // well, two half-disc doors with a star inlay, and the spring underneath
    const well = new THREE.Mesh(new THREE.CylinderGeometry(1.27, 1.27, 2.4, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2148, side: THREE.BackSide, roughness: 0.7 })); well.position.y = -0.8; g.add(well);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(1.27, 40).rotateX(-Math.PI / 2), mat(0x1b1533)); bot.position.y = -1.95; g.add(bot);
    const star = canvasTexture(1024, 1024, (x) => { x.fillStyle = "#f6d9a2"; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512); x.fillStyle = "#f2b63a"; x.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 210 : 440, a = (i / 16) * 6.283; x.lineTo(Math.sin(a) * r, Math.cos(a) * r); } x.fill(); x.fillStyle = "#7a45d6"; x.beginPath(); x.arc(0, 0, 190, 0, 7); x.fill(); x.strokeStyle = "#fff4e2"; x.lineWidth = 16; x.stroke(); x.fillStyle = "#fff4e2"; x.font = "250px Bungee"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("A", 0, 16); });
    for (const s of [1, -1]) { const d = new THREE.Group(); d.position.set(s * 1.24, 0.42, 0); const sh = new THREE.Shape(); sh.absarc(0, 0, 1.23, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5, false); const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false, curveSegments: 40 }), uv = ge.attributes.uv, p = ge.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2.5 + 0.5, p.getY(i) / 2.5 + 0.5); const o = new THREE.Mesh(ge.rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: star, roughness: 0.42 })); o.position.set(-s * 1.24, -0.09, 0); o.castShadow = o.receiveShadow = true; d.add(o); d.userData.s = s; g.add(d); this.doors.push(d); }
    class Helix extends THREE.Curve<THREE.Vector3> { getPoint(t: number) { return new THREE.Vector3(Math.cos(t * 44) * 0.62, t, Math.sin(t * 44) * 0.62); } }
    this.coil = mesh(new THREE.TubeGeometry(new Helix(), 220, 0.075, 8), mat(0xe8542f, { metal: 0.4, rough: 0.3 })); this.plate = new THREE.Group(); this.plate.add(mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.16, 36), gold), mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 36), mat(0xe8542f), 0, 0.1, 0)); this.spring.add(this.coil, this.plate); this.spring.position.y = -1.9; g.add(this.spring);
    // challenger podiums left and right
    for (const s of [-1, 1]) { const o = mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.24, 40), dark, s * 4.3, 0.12, -1.4); g.add(o); g.add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 40), stone, s * 4.3, 0.26, -1.4)); const t = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 48).rotateX(Math.PI / 2), this.ring2); t.position.set(s * 4.3, 0.25, -1.4); g.add(t); }
    // the roulette
    const R = 3, W = this.wheelRoot; W.position.set(0, 5.5, -6.6); g.add(W); W.add(this.wheel);
    const tx = canvasTexture(1536, 1536, (x) => { x.translate(768, 768); WEDGES.forEach(([a, b], i) => { const m = (i / 8) * 6.283; x.save(); x.rotate(m); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 768, -Math.PI / 2 - Math.PI / 8, -Math.PI / 2 + Math.PI / 8); x.closePath(); x.fillStyle = ["#ff6b3d", "#ffc233", "#1fb5a8", "#ff4f8b", "#7a45d6", "#3f8bff", "#e23f7d", "#54b848"][i]; x.fill(); x.strokeStyle = "#fff6e6"; x.lineWidth = 12; x.stroke(); portrait(x, a, -112, -575, 200); portrait(x, b, 112, -575, 200, i % 2 ? "angry" : "idle"); x.fillStyle = "#fff"; x.strokeStyle = "#2a1c46"; x.lineWidth = 16; x.font = "88px Bungee"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.strokeText("VS", 0, -400); x.fillText("VS", 0, -400); x.restore(); }); });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.18 })); disc.position.z = 0.17; disc.receiveShadow = true; this.wheel.add(disc);
    const back = mesh(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.3, 64).rotateX(Math.PI / 2), dark); this.wheel.add(back); this.wheel.add(mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.3, 40).rotateX(Math.PI / 2), gold, 0, 0, 0.3)); this.wheel.add(mesh(new THREE.SphereGeometry(0.3, 20, 14), mat(0xe8542f), 0, 0, 0.44));
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283; this.wheel.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), gold, Math.sin(a) * 2.86, Math.cos(a) * 2.86, 0.28)); }
    W.add(mesh(new THREE.TorusGeometry(R + 0.2, 0.24, 14, 80), gold)); this.bulbs = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd36b, emissiveIntensity: 1 })); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; W.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), this.bulbs[i % 2], Math.sin(a) * (R + 0.2), Math.cos(a) * (R + 0.2), 0.24, false)); }
    for (const s of [-1, 1]) { const l = mesh(rbox(0.42, 6.4, 0.42, 0.12), dark, s * 2.3, -3.1, -0.5); l.rotation.z = s * 0.2; W.add(l); }
    const cone = mesh(new THREE.ConeGeometry(0.36, 0.95, 4), mat(0xffffff)); cone.rotation.x = Math.PI; cone.position.y = -0.3; this.pointer.add(cone); this.pointer.add(mesh(new THREE.SphereGeometry(0.24, 16, 12), mat(0xe8542f), 0, 0.2, 0)); this.pointer.position.set(0, R + 0.5, 0.46); W.add(this.pointer);
    // hologram scoreboard floating overhead
    const H = this.vs; H.position.set(0, 10.6, -2.5); g.add(H); const hm = (c: string, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const vt = canvasTexture(1024, 620, (x) => { x.textAlign = "center"; x.textBaseline = "middle"; x.font = "430px Bungee"; x.lineJoin = "round"; x.shadowColor = "#38e8ff"; x.shadowBlur = 46; x.strokeStyle = "#38e8ff"; x.lineWidth = 26; x.strokeText("VS", 512, 330); x.shadowBlur = 0; const gr = x.createLinearGradient(0, 120, 0, 520); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#ffe27a"); gr.addColorStop(1, "#ff5fa8"); x.fillStyle = gr; x.fillText("VS", 512, 330); });
    const vp = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.75), new THREE.MeshBasicMaterial({ map: vt, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); vp.name = "vs"; H.add(vp);
    this.vsRing = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.07, 8, 90).rotateX(Math.PI / 2), hm("#38e8ff")); H.add(this.vsRing); const r2 = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.03, 6, 90).rotateX(Math.PI / 2), hm("#ff5fd2")); r2.name = "r2"; H.add(r2);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.9 - i * 0.12, 0.16), hm(s < 0 ? "#38e8ff" : "#ff5fd2", 0.85)); b.position.set(s * 3.9, -0.9 + i * 0.42, 0); H.add(b); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 0.5, 5.6, 48, 1, true), hm("#38e8ff", 0.05)); beam.position.y = -4.4; H.add(beam);
  }
  /** wheel angle that puts wedge i under the pointer after `turns` spins */
  static spin(f: number, a: number, b: number, from: number, to: number, turns: number) { const u = clamp((f - a) / (b - a)), A = (from / 8) * 2 * Math.PI, B = (to / 8 + turns) * 2 * Math.PI; const e = 1 - (1 - u) ** 2.6; return u >= 1 ? B : A + (B - A) * (e + 0) ; }
  update(f: number, o: { spin: number; spinning: number; aura: THREE.Color; pulse: number; launches: number[] }) {
    this.neon.emissive.copy(o.aura); this.ring2.emissive.copy(o.aura); this.neon.emissiveIntensity = 1.5 + o.pulse * 1.8; this.ring2.emissiveIntensity = 1.1 + o.pulse * 1.4;
    this.wheel.rotation.z = o.spin; const k = ((o.spin / 6.283) * 8 + 0.5) % 1; this.pointer.rotation.z = o.spinning * 0.4 * Math.exp(-Math.abs(((k + 1) % 1)) * 4);
    this.bulbs.forEach((b, i) => (b.emissiveIntensity = (Math.floor(f / (o.spinning ? 3 : 8)) + i) % 2 ? 2.6 : 0.5));
    let open = 0, y = 0.35; for (const L of o.launches) if (f >= L - 9 && f < L + 60) { open = f < L + 34 ? outBack(clamp((f - (L - 9)) / 5), 1.2) : 1 - outCubic(clamp((f - L - 34) / 10)); y = keys(f, [[L - 9, 0.35], [L, 0.25], [L + 3, 2.95, outCubic], [L + 7, 2.2], [L + 11, 2.75], [L + 16, 2.45], [L + 32, 0.35]]); }
    this.doors.forEach((d) => (d.rotation.z = d.userData.s * open * 1.75)); this.coil.scale.y = Math.max(0.12, y); this.plate.position.y = y + 0.05; this.spring.visible = open > 0.02;
    const vs = this.vs; vs.rotation.y = Math.sin(f * 0.035) * 0.22; vs.position.y = 10.6 + Math.sin(f * 0.08) * 0.14; this.vsRing.rotation.y = f * 0.03; vs.getObjectByName("r2")!.rotation.set(0.12 * Math.sin(f * 0.05), f * -0.05, 0.1);
  }
}
void rng;
