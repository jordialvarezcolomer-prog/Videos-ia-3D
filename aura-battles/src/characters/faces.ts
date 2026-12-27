import * as THREE from "three";
export type Expr = "idle" | "blink" | "smug" | "happy" | "shock" | "panic" | "sad" | "strain" | "dead" | "laugh" | "wink" | "angry";
export const EXPRS: Expr[] = ["idle", "blink", "smug", "happy", "shock", "panic", "sad", "strain", "dead", "laugh", "wink", "angry"];
export type FaceStyle = { brow: string; browW?: number; glasses?: string; wrinkles?: string; stache?: string; lash?: boolean; noMouth?: boolean; blush?: string; iris?: string; eyeY?: number; beard?: string; lip?: string };
const S = 512;
export const canvasTexture = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => {
  const k = Math.max(1, Math.min(1024 / Math.min(w, h), 2048 / Math.max(w, h))), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);   // drawn as vectors at 1024 px or more
  const x = c.getContext("2d")!; x.scale(c.width / w, c.height / h); f(x);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; return t;
};
export const drawFace = (x: CanvasRenderingContext2D, st: FaceStyle, e: Expr) => {
  const ey = st.eyeY ?? 235, ex = 104, C = S / 2; x.lineCap = "round"; x.lineJoin = "round";
  const el = (cx: number, cy: number, rx: number, ry: number, fill: string) => { x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
  const line = (pts: number[][], w: number, col: string) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); if (pts.length === 3) x.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else pts.slice(1).forEach((p) => x.lineTo(p[0], p[1])); x.stroke(); };
  if (st.beard) { x.fillStyle = st.beard; x.beginPath(); x.roundRect(40, 330, 432, 170, 70); x.fill(); }
  if (st.blush) for (const s of [-1, 1]) { const g = x.createRadialGradient(C + s * 160, ey + 88, 4, C + s * 160, ey + 88, 52); g.addColorStop(0, st.blush); g.addColorStop(1, "rgba(255,120,110,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  if (st.wrinkles) { for (const s of [-1, 1]) { line([[C + s * 178, ey + 52], [C + s * 150, ey + 66], [C + s * 122, ey + 58]], 6, st.wrinkles); line([[C + s * 98, ey + 92], [C + s * 118, ey + 130], [C + s * 108, ey + 164]], 6, st.wrinkles); } line([[C - 60, 92], [C, 82], [C + 60, 92]], 6, st.wrinkles); }
  const ink = "#1d1418", eye = (s: number, mode: string) => {
    const cx = C + s * ex;
    if (mode === "arc") return line([[cx - 36, ey + 10], [cx, ey - 36], [cx + 36, ey + 10]], 15, ink);
    if (mode === "shut") return line([[cx - 36, ey - 2], [cx, ey + 20], [cx + 36, ey - 2]], 15, ink);
    if (mode === "squint") { line([[cx - s * 34, ey - 24], [cx + s * 26, ey], [cx - s * 34, ey + 24]].map((p) => p), 15, ink); return; }
    if (mode === "big" || mode === "tiny") { el(cx, ey, 50, 56, "#fff"); x.strokeStyle = ink; x.lineWidth = 7; x.stroke(); const r = mode === "tiny" ? 13 : 22; el(cx, ey + 2, r, r, ink); el(cx - 6, ey - 6, 6, 6, "#fff"); return; }
    el(cx, ey, 38, 46, ink); if (st.iris) el(cx, ey + 6, 27, 32, st.iris), el(cx, ey + 2, 18, 22, ink);
    el(cx - 12, ey - 17, 13, 14, "#fff"); el(cx + 13, ey + 18, 7, 7, "rgba(255,255,255,.85)");
    if (st.lash) line([[cx + s * 30, ey - 34], [cx + s * 54, ey - 50]], 9, ink);
    if (mode === "half" || mode === "dead") { const cut = mode === "dead" ? ey - 4 : ey - 14; x.save(); x.globalCompositeOperation = "destination-out"; x.fillRect(cx - 60, ey - 60, 120, cut - (ey - 60)); x.restore(); line([[cx - 44, cut], [cx + 44, cut]], 13, ink); }
  };
  const B = st.browW ?? 17, brow = (s: number, inY: number, outY: number) => line([[C + s * 62, ey - 84 + inY], [C + s * 106, ey - 98 + (inY + outY) / 2 - 6], [C + s * 150, ey - 84 + outY]], B, st.brow);
  const by = ey + 140, m = !st.noMouth, lip = st.lip ?? "#3a1a1c";
  const open = (w: number, h: number, teeth = true) => { const q = new Path2D(); q.moveTo(C - w, by - 16); q.quadraticCurveTo(C, by - 6, C + w, by - 16); q.quadraticCurveTo(C + w * 0.8, by + h, C, by + h); q.quadraticCurveTo(C - w * 0.8, by + h, C - w, by - 16); q.closePath(); x.fillStyle = "#5a1620"; x.fill(q); x.save(); x.clip(q); if (teeth) { x.fillStyle = "#fff"; x.fillRect(C - w, by - 22, w * 2, 28); } el(C, by + h, w * 0.55, h * 0.42, "#e8657a"); x.restore(); x.strokeStyle = "#4a1420"; x.lineWidth = 9; x.lineJoin = "round"; x.stroke(q); };
  switch (e) {
    case "idle": eye(-1, ""); eye(1, ""); brow(-1, 0, 4); brow(1, 0, 4); m && line([[C - 40, by - 4], [C, by + 24], [C + 40, by - 4]], 12, lip); break;
    case "blink": eye(-1, "shut"); eye(1, "shut"); brow(-1, 6, 10); brow(1, 6, 10); m && line([[C - 40, by - 4], [C, by + 24], [C + 40, by - 4]], 12, lip); break;
    case "smug": eye(-1, "half"); eye(1, "half"); brow(-1, 16, 0); brow(1, -24, -14); m && line([[C - 44, by + 8], [C + 20, by + 26], [C + 62, by - 20]], 13, lip); break;
    case "happy": eye(-1, ""); eye(1, ""); brow(-1, -10, -4); brow(1, -10, -4); m && open(58, 52); break;
    case "laugh": eye(-1, "arc"); eye(1, "arc"); brow(-1, -16, -4); brow(1, -16, -4); m && open(74, 76); break;
    case "shock": eye(-1, "big"); eye(1, "big"); brow(-1, -34, -22); brow(1, -34, -22); if (m) { el(C, by + 16, 32, 44, "#5a1620"); el(C, by + 40, 18, 14, "#e8657a"); } break;
    case "panic": eye(-1, "tiny"); eye(1, "tiny"); brow(-1, -40, 2); brow(1, -40, 2); if (m) { x.strokeStyle = lip; x.lineWidth = 9; x.fillStyle = "#fff"; x.beginPath(); x.roundRect(C - 72, by - 12, 144, 50, 18); x.fill(); x.stroke(); for (let i = -2; i <= 2; i++) line([[C + i * 25, by - 10], [C + i * 25, by + 36]], 5, lip); line([[C - 72, by + 13], [C + 72, by + 13]], 5, lip); } for (const [a, b] of [[430, 120], [70, 160]]) el(a, b, 13, 20, "#8fd8ff"); break;
    case "sad": eye(-1, ""); eye(1, ""); brow(-1, -26, 12); brow(1, -26, 12); m && line([[C - 46, by + 26], [C, by - 14], [C + 46, by + 26]], 13, lip); el(C + 132, ey + 72, 12, 20, "#8fd8ff"); break;
    case "strain": eye(-1, "squint"); eye(1, "squint"); brow(-1, 26, -8); brow(1, 26, -8); if (m) { x.strokeStyle = lip; x.lineWidth = 9; x.fillStyle = "#fff"; x.beginPath(); x.roundRect(C - 62, by - 12, 124, 42, 16); x.fill(); x.stroke(); for (let i = -1; i <= 1; i++) line([[C + i * 31, by - 10], [C + i * 31, by + 28]], 5, lip); } break;
    case "dead": eye(-1, "dead"); eye(1, "dead"); brow(-1, 18, 14); brow(1, 18, 14); m && line([[C - 46, by + 6], [C + 46, by + 6]], 13, lip); break;
    case "wink": eye(-1, ""); eye(1, "arc"); brow(-1, -14, -6); brow(1, 6, 8); m && line([[C - 52, by - 6], [C + 6, by + 40], [C + 60, by - 18]], 14, lip); break;
    case "angry": eye(-1, ""); eye(1, ""); brow(-1, 30, -12); brow(1, 30, -12); m && line([[C - 40, by + 16], [C, by], [C + 40, by + 16]], 13, lip); break;
  }
  if (st.stache) { x.fillStyle = st.stache; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(C, by - 48); x.quadraticCurveTo(C + s * 70, by - 62, C + s * 108, by - 8); x.quadraticCurveTo(C + s * 54, by - 6, C, by - 16); x.fill(); } }
  if (st.glasses) { x.strokeStyle = st.glasses; x.lineWidth = 11; for (const s of [-1, 1]) { x.beginPath(); x.roundRect(C + s * ex - 64, ey - 62, 128, 124, 56); x.stroke(); } line([[C - 40, ey - 6], [C, ey - 22], [C + 40, ey - 6]], 11, st.glasses); }
};
export const faceSet = (st: FaceStyle) => Object.fromEntries(EXPRS.map((e) => [e, canvasTexture(S, S, (x) => drawFace(x, st, e))])) as unknown as Record<Expr, THREE.Texture>;
