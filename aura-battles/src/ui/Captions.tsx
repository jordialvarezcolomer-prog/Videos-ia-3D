import React from "react";
import { useCurrentFrame } from "remotion";
import align from "../../assets/align.json";
import { clamp, outBack } from "../lib/math";
/** one lowercase word at a time, on the exact frame it is spoken (brain/STYLE.md, section 8) */
const W = align.words.map((w, i, a) => { const n = a[i + 1]; return { text: w.w.toLowerCase().replace(/[^a-z'0-9]/g, ""), from: Math.round(w.t * 30), to: Math.round(n ? (n.t - w.end > 0.45 ? w.end + 0.2 : n.t) * 30 : w.end * 30 + 4) }; });
export const Captions: React.FC = () => { const f = useCurrentFrame(), w = W.find((w) => f >= w.from && f < Math.max(w.to, w.from + 2)); if (!w) return null; const k = 0.86 + 0.14 * outBack(clamp((f - w.from + 1) / 5), 1.6); return (
  <div style={{ position: "absolute", left: 60, width: 960, top: 1365, textAlign: "center", fontFamily: "Baloo", fontWeight: 800, fontSize: 118, lineHeight: 1, color: "#F4EE1C", WebkitTextStroke: "22px #000", paintOrder: "stroke fill", filter: "drop-shadow(5px 7px 0 #000)", transform: `scale(${k})` }}>{w.text}</div>); };
