import { T } from "../timeline";
import { clamp, keys, lerp, outCubic } from "../lib/math";
const { r1: A, r2: B, semi: S, final: G } = T;
export type Side = { id: string; name: string; val: number; pct: number; label?: string; bad?: boolean };
export type Meter = { from: number; to: number; L: Side; R: Side; burst?: number; flash?: number };
/** what the two aura bars say at frame f (null = hidden) */
export const meterAt = (f: number): Meter | null => {
  if (f >= A.lock + 12 && f < A.collapse + 34) {
    const b = (f - A.dance) / A.beat, bL = keys(f, [[A.flex + 24, 0], [A.flex + 32, 500], [A.flex + 54, 500], [A.flex + 62, 1300], [A.flex + 82, 1300], [A.flex + 92, 2500]]), steps = clamp(Math.floor(b), 0, 7), sm = clamp((b % 1) * 3), v = b <= 0 ? 0 : b < 8 ? (steps - 1 + sm) * 1000 : lerp(7000, 50000, outCubic((b - 8) * 1.4));
    return { from: A.lock + 12, to: A.collapse + 34, L: { id: "buff", name: "BIG BRICK", val: bL, pct: (bL / 2500) * 0.4 }, R: { id: "dog", name: "STRAY DOG", val: Math.max(0, v), pct: b <= 0 ? 0 : b < 8 ? clamp(v / 7600) : 1, label: b >= 8 ? "MOGGED" : undefined }, burst: A.dance + 8 * A.beat };
  }
  if (f >= B.lock + 12 && f < B.launch + 40) {
    const v = keys(f, [[B.strut + 8, 0], [B.strut + 26, 1000], [B.cringe + 28, 1000], [B.cringe + 34, 990], [B.cringe + 52, 990], [B.cringe + 58, 740], [B.slam, 740], [B.slam + 14, -9999, outCubic]]);
    return { from: B.lock + 12, to: B.launch + 40, L: { id: "hero", name: "ME", val: v, pct: clamp(v / 4000), bad: f > B.slam, label: f > B.slam + 14 ? "NEGATIVE AURA" : undefined }, R: { id: "pigeon", name: "A PIGEON", val: keys(f, [[B.pigeon + 18, 0], [B.pigeon + 30, 100000, outCubic]]), pct: keys(f, [[B.pigeon + 18, 0], [B.pigeon + 26, 0.9, outCubic]]) }, flash: B.slam };
  }
  if (f >= S.lock + 12 && f < S.end - 8) {
    const b = (f - S.dance) / S.beat, p = keys(f, [[S.cash + 12, 0], [S.cash + 26, 0.2], [S.dance, 0.2], [S.dance + 12 * S.beat, 0.98]]), cv = keys(f, [[S.copy + 8, 0], [S.copy + 24, 300], [S.crack + 20, 300], [S.crack + 32, -4700, outCubic]]); void b;
    return { from: S.lock + 12, to: S.end - 8, L: { id: "rich", name: "BILLIONAIRE", val: p * 40000, pct: p }, R: { id: "cop", name: "OFFICER DAN", val: cv, pct: clamp(cv / 4000), bad: cv < 0, label: f > S.forfeit ? "FORFEIT" : undefined } };
  }
  if (f >= G.lock + 14 && f < G.throne + 22) {
    const b = (f - G.dance) / G.beat, v = b <= 0 ? 0 : f >= G.dance + 13.6 * G.beat ? NaN : 10 ** keys(b, [[0, 1], [1, 2], [3, 2.7], [5, 3], [7.8, 3.2], [8.2, 4], [9.8, 4.5], [10.2, 6], [11.3, 7], [11.8, 9], [13.6, 9.9]]), inf = f >= G.freeze;
    return { from: G.lock + 14, to: G.throne + 22, L: { id: "rich", name: "BILLIONAIRE", val: 40000 + keys(f, [[G.laughed + 3, 0], [G.laughed + 12, 5000]]), pct: b > 6 ? keys(f, [[G.dance + 6 * G.beat, 0.98], [G.freeze, 0.05]]) : 0.98 }, R: { id: "granny", name: "GRANDMA", val: inf ? Infinity : v, pct: clamp(b / 13), label: inf ? "TOWN CHAMPION" : undefined }, burst: G.freeze };
  }
  return null;
};
export const fmt = (v: number) => (Number.isNaN(v) ? "ERROR" : v === Infinity ? "∞" : Math.abs(v) >= 1e9 ? (v / 1e9).toFixed(1) + "B" : Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + "M" : (v > 0 ? "+" : "") + Math.round(v).toLocaleString("en-US"));
