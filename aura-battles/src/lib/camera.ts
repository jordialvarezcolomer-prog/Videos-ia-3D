import type { V3 } from "../choreography/engine";
/**
 * Balanced camera (same rules as ../../../src/camera/moves.js): one physical move per shot at constant speed, 5–12 % of the picture,
 * fixed lens, no shake, no zoom. Five moves that never repeat back to back; shots of 1.0–1.5 s.
 */
export type Move = "dollyIn" | "pullOut" | "truck" | "pedestal" | "follow";
export type Shot = { f: number; end: number; move: Move; a: V3; b: V3; t: V3; u: V3; fov: number };
/** an authored composition: camera a→b, target t→u from frame f on */
export type Cam = { f: number; a: V3; b?: V3; t: V3; u?: V3; fov?: number; fov2?: number; follow?: boolean };
const CYCLE: Move[] = ["dollyIn", "truck", "pullOut", "pedestal"], FPS = 30, rad = Math.PI / 180;
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => add(a, b, -1), len = (a: V3) => Math.hypot(...a), mix = (a: V3, b: V3, u: number) => add(a, sub(b, a), u);
export const amountOf = (frames: number) => Math.min(0.116, Math.max(0.054, (0.065 * frames) / FPS));

export function move(kind: Move, pos: V3, target: V3, fov: number, amount: number, side: number, minY = 0.5, aspect = 9 / 16): [V3, V3, V3, V3] {
  const off = sub(pos, target), d = len(off), dir = off.map((v) => v / d) as V3, H = 2 * d * Math.tan((fov * rad) / 2), flat = Math.hypot(dir[0], dir[2]) || 1, far = d / (1 - amount), up = (p: V3): V3 => [p[0], Math.max(minY, p[1]), p[2]];
  if (kind === "pullOut") { const l = Math.min(Math.asin(dir[1]) + 1.6 * rad, 1.5), q: V3 = [(dir[0] / flat) * Math.cos(l), Math.sin(l), (dir[2] / flat) * Math.cos(l)]; return [up(pos), up(add(target, q, far)), target, target]; }
  if (kind === "truck") { const r: V3 = [dir[2] / flat, 0, -dir[0] / flat], s = (H * aspect * amount * side) / 2; return [up(add(pos, r, -s)), up(add(pos, r, s)), add(target, r, -s), add(target, r, s)]; }
  if (kind === "pedestal") {
    const s = H * amount, fd = d * Math.cos(17 * rad), y = Math.max(minY, target[1] - d * Math.sin(17 * rad)), high = Math.asin(dir[1]) > 35 * rad;
    const p: V3 = high ? pos : [target[0] + (dir[0] / flat) * fd, y, target[2] + (dir[2] / flat) * fd], down = Math.max(0, Math.atan2(y - Math.max(0, target[1] - H * 0.4), fd));
    const t: V3 = high ? target : [target[0], y + fd * Math.tan(Math.max(Math.min(17 * rad, (fov * rad) / 2 - down - 0.01), Math.atan2(target[1] - y, fd))), target[2]], l: V3 = [0, s, 0];
    return side > 0 ? [p, add(p, l), t, add(t, l)] : [add(p, l), p, add(t, l), t];
  }
  return [up(add(target, dir, far)), up(pos), target, target];
}
const MIN = FPS, MAX = 1.5 * FPS, NEAR = 12;
/** cut points 1.0–1.5 s apart that stay as close as possible to the authored ones (they follow the voice) */
export function cutTimes(cams: Cam[], total: number): number[] {
  const gain = (f: number) => { let d = NEAR; for (const c of cams) d = Math.min(d, Math.abs(c.f - f)); return NEAR - d; };
  const best = new Float64Array(total + 1).fill(-Infinity), from = new Int32Array(total + 1).fill(-1); best[0] = 0;
  for (let f = MIN; f <= total; f++) for (let d = MIN; d <= MAX && d <= f; d++) { const v = best[f - d] + (f < total ? gain(f) : 0); if (v > best[f]) { best[f] = v; from[f] = f - d; } }
  const out: number[] = []; for (let f = from[total]; f >= 0; f = from[f]) out.unshift(f);
  return out;
}
/** authored compositions → shots of 1.0–1.5 s, each one with the next move of the cycle */
export function plan(cams: Cam[], total: number): Shot[] {
  const out: Shot[] = [], cuts = cutTimes(cams, total); let c = 0, side = 1, lastCam = -1, k = 0;
  cuts.forEach((f, n) => {
    const e = cuts[n + 1] ?? total; let at = 0, most = -1;                                     // the composition that fills most of this shot
    cams.forEach((s, i) => { const o = Math.min(e, cams[i + 1]?.f ?? total) - Math.max(f, s.f); if (o > most) { most = o; at = i; } });
    const s = cams[at], end = cams[at + 1]?.f ?? total, b = s.b ?? s.a, u = s.u ?? s.t, fov = ((s.fov ?? 42) + (s.fov2 ?? s.fov ?? 42)) / 2, q = Math.min(0.95, Math.max(0.05, ((f + e) / 2 - s.f) / (end - s.f)));
    const t = mix(s.t, u, q); let p = mix(s.a, b, q); k = at === lastCam ? k + 1 : 0; lastCam = at;
    if (k % 2 && len(sub(b, s.a)) < 0.3 * len(sub(p, t))) { const o = sub(p, t), g = (o[0] > 0 ? -1 : 1) * 0.42; p = add(t, [o[0] * Math.cos(g) + o[2] * Math.sin(g), o[1], o[2] * Math.cos(g) - o[0] * Math.sin(g)], 0.9); }   // the cut inside a long take changes side
    const m = CYCLE[c++ % 4], [a1, b1, t1, u1] = move(m, p, t, fov, amountOf(e - f), side);
    out.push({ f, end: e, move: m, a: a1, b: b1, t: t1, u: u1, fov }); side = -side;
  });
  return out;
}
