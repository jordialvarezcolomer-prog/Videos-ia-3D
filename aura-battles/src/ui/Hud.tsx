import React, { useEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { T } from "../timeline";
import { portrait } from "../scenes/arena";
import { STYLES } from "../characters/cast";
import { clamp, hit, inCubic, outBack, outCubic, ramp, rng } from "../lib/math";
import { fmt, meterAt, type Side } from "./meters";
/**
 * Safe area for TikTok / Reels at 1080×1920: nothing above y 150, right of x 1020 (x 930 below y 800) or below y 1440.
 */
const INK = "#1c1236", stroke = (w: number, c = INK): React.CSSProperties => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: "stroke fill" });
const Face: React.FC<{ id: string; e: string; size: number }> = ({ id, e, size }) => { const r = useRef<HTMLCanvasElement>(null); useEffect(() => { const x = r.current!.getContext("2d")!; x.clearRect(0, 0, 200, 200); portrait(x, id, 100, 106, 172, e); }, [id, e]); return <canvas ref={r} width={200} height={200} style={{ width: size, height: size, display: "block" }} />; };
const Bar: React.FC<{ s: Side; right?: boolean; f: number; since: number; dead?: boolean }> = ({ s, right, f, since, dead }) => {
  const full = s.pct >= 1, pct = clamp(s.pct), jit = s.bad ? Math.sin(f * 2.4) * 5 * hit(since, 0, 14) : 0, flash = s.bad && Math.floor(f / 4) % 2, W = 366;
  const fill = s.bad ? "#ff2f3f" : full ? "linear-gradient(90deg,#ffd23d,#fff3b0,#ffb02e,#ffd23d)" : pct > 0.66 ? "linear-gradient(90deg,#a24dff,#ff5fd2)" : pct > 0.33 ? "linear-gradient(90deg,#3f8bff,#a24dff)" : "linear-gradient(90deg,#35dcff,#3f8bff)";
  return (
    <div style={{ position: "absolute", top: 168, [right ? "right" : "left"]: 56, width: 470, height: 190, transform: `translateX(${jit}px)` }}>
      <div style={{ position: "absolute", [right ? "right" : "left"]: 0, top: 0, width: 128, height: 128, borderRadius: 30, background: STYLES[s.id].bg, border: `8px solid ${full ? "#ffd23d" : "#fff"}`, boxShadow: `0 0 0 6px ${INK}, 0 10px 0 ${INK}`, overflow: "hidden", filter: dead ? "grayscale(1) brightness(.8)" : undefined, boxSizing: "border-box" }}><Face id={s.id} e={s.bad || dead ? "sad" : full ? "smug" : "idle"} size={112} /></div>
      <div style={{ position: "absolute", [right ? "right" : "left"]: 146, top: -2, fontFamily: "Lilita", fontSize: 40, color: "#fff", whiteSpace: "nowrap", ...stroke(9) }}>{s.name}</div>
      <div style={{ position: "absolute", [right ? "right" : "left"]: 112, top: 46, width: W, height: 54, borderRadius: 18, background: flash ? "#6d0f1f" : "#2b2150", border: "6px solid #fff", boxShadow: `0 0 0 6px ${INK}, 0 8px 0 ${INK}`, overflow: "hidden", boxSizing: "border-box" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, [right ? "right" : "left"]: 0, width: `${s.bad ? 100 : pct * 100}%`, background: fill, backgroundSize: "200% 100%", backgroundPosition: `${(f * 6) % 200}% 0`, opacity: s.bad ? (flash ? 1 : 0.35) : 1 }}><div style={{ position: "absolute", left: 0, right: 0, top: 5, height: 10, background: "rgba(255,255,255,.45)" }} /></div>
        {[1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", left: `${i * 25}%`, top: 0, bottom: 0, width: 4, background: "rgba(28,18,54,.35)" }} />)}
      </div>
      <div style={{ position: "absolute", [right ? "right" : "left"]: 146, top: 104, fontFamily: "Bungee", fontSize: s.val === Infinity ? 118 : 42, lineHeight: s.val === Infinity ? 0.62 : 1.1, color: s.val < 0 ? "#ff5a62" : full ? "#ffd23d" : "#fff", whiteSpace: "nowrap", ...stroke(11) }}>{fmt(s.val)}{s.val === Infinity ? "" : <span style={{ fontSize: 24 }}> AURA</span>}</div>
    </div>
  );
};
/** flames licking off a full bar, and glass flying when it bursts */
const Burst: React.FC<{ f: number; at: number; right: boolean }> = ({ f, at, right }) => { const u = (f - at) / 26; if (u < 0) return null; const cx = right ? 1080 - 56 - 295 : 56 + 295; return (
  <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    {Array.from({ length: 13 }, (_, i) => { const r = rng(i + 4 + Math.floor(f / 2) * 31), h = 34 + r() * 52, x = cx - 175 + i * 29; return <path key={i} d={`M${x - 17} 216 Q${x - 12} ${216 - h * 0.6} ${x + (r() - 0.5) * 16} ${212 - h} Q${x + 14} ${216 - h * 0.5} ${x + 17} 216Z`} fill={i % 2 ? "#ffd23d" : "#ff8a2b"} opacity={0.95} />; })}
    {u < 1 ? Array.from({ length: 26 }, (_, i) => { const r = rng(i * 9 + 2), a = r() * 6.28, d = outCubic(u) * (90 + r() * 260), x = cx + (r() - 0.5) * 320 + Math.cos(a) * d, y = 240 + Math.sin(a) * d * 0.8 + u * u * 260, s = (14 + r() * 26) * (1 - u); return <polygon key={i} points={`${x},${y - s} ${x + s},${y + s * 0.6} ${x - s * 0.8},${y + s}`} fill={i % 3 ? "#e9fbff" : "#ffe27a"} stroke={INK} strokeWidth={3} transform={`rotate(${u * 500 * (r() - 0.5)} ${x} ${y})`} />; }) : null}
  </svg>); };
const Slam: React.FC<{ f: number; at: number; end: number; text: string; color: string; y?: number; size?: number; rot?: number; sub?: string }> = ({ f, at, end, text, color, y = 1240, size = 120, rot = -4, sub }) => { if (f < at || f >= end) return null; const k = 1 + 1.5 * (1 - outCubic((f - at) / 5)), o = clamp((f - at + 1) / 3) * (1 - ramp(f, end - 6, end)); return (
  <div style={{ position: "absolute", left: 40, width: 1000, top: y, textAlign: "center", transform: `rotate(${rot}deg) scale(${k}) translateX(${Math.sin(f * 2.7) * 9 * hit(f, at, 5)}px)`, opacity: o }}><div style={{ fontFamily: "Bungee", fontSize: size, lineHeight: 0.98, color, ...stroke(30) }}>{text}</div>{sub ? <div style={{ fontFamily: "Lilita", fontSize: 58, color: "#fff", marginTop: 8, ...stroke(16) }}>{sub}</div> : null}</div>); };
const VsCard: React.FC<{ f: number; at: number; end: number; a: string; b: string; tag: string }> = ({ f, at, end, a, b, tag }) => {
  if (f < at - 1 || f >= end) return null; const u = outBack(clamp((f - at) / 8), 1.3), x = ramp(f, end - 6, end, inCubic), card = (id: string, s: number) => (
    <div style={{ position: "absolute", top: s < 0 ? 760 : 860, [s < 0 ? "left" : "right"]: 60, width: 440, height: 470, transform: `translateX(${s * ((1 - u) * 760 + x * 900)}px) rotate(${s * 4}deg)`, borderRadius: 56, background: STYLES[id].bg, border: "14px solid #fff", boxShadow: `0 0 0 10px ${INK}, 0 22px 0 6px ${INK}`, boxSizing: "border-box", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(115deg,rgba(255,255,255,.13) 0 34px,transparent 34px 78px)" }} /><div style={{ position: "absolute", left: 56, top: 14 }}><Face id={id} e={s < 0 ? "smug" : id === "granny" ? "happy" : "idle"} size={300} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 104, background: INK, color: "#fff", fontFamily: "Lilita", fontSize: STYLES[id].name.length > 12 ? 44 : 54, display: "flex", alignItems: "center", justifyContent: "center" }}>{STYLES[id].name}</div></div>);
  return <>{card(a, -1)}{card(b, 1)}<div style={{ position: "absolute", left: 0, right: 0, top: 960, textAlign: "center", fontFamily: "Bungee", fontSize: 190, color: "#ffd23d", ...stroke(36), transform: `scale(${(2.6 - 1.6 * outCubic((f - at - 4) / 6)) * (1 - x)})`, opacity: f > at + 3 ? 1 : 0 }}>VS</div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", transform: `translateY(${-(1 - u) * 300}px) scale(${1 - x})` }}><div style={{ fontFamily: "Bungee", fontSize: 58, color: INK, background: "#ffd23d", padding: "6px 40px 10px", borderRadius: 24, border: "8px solid #fff", boxShadow: `0 0 0 8px ${INK}` }}>{tag}</div></div></>;
};
export const Hud: React.FC = () => {
  const f = useCurrentFrame(), m = meterAt(f), { hook: H, r1: A, r2: B, semi: S, final: G } = T, cr = S.crack + 1;
  const inn = m ? outBack(clamp((f - m.from) / 9), 1.2) * (1 - ramp(f, m.to - 7, m.to, inCubic)) : 0, white = Math.max(0.85 * hit(f, G.dance, 2.2) * +(f < G.dance + 14), 0.8 * hit(f, A.dance + 8 * A.beat, 2) * +(f < A.dance + 120), 0.7 * hit(f, G.freeze, 2.2) * +(f < G.freeze + 14), f >= cr && f < cr + 3 ? 0.8 : 0), red = f > B.slam && f < B.launch + 10 ? 0.34 * (0.5 + 0.5 * Math.sin(f * 0.55)) : 0;
  return (
    <AbsoluteFill>
      {f >= cr && f < S.crack + 20 ? <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, transparent 26%, rgba(28,18,54,.78) 74%)" }}><svg width={1080} height={1920}>{Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 6.283, r = rng(i + Math.floor(f / 3) * 50), q = 560 + r() * 170, w = 0.022 + r() * 0.03; return <polygon key={i} fill="#fff" opacity={0.92} points={`${540 + Math.cos(a) * q},${920 + Math.sin(a) * q} ${540 + Math.cos(a - w) * 1500},${920 + Math.sin(a - w) * 1500} ${540 + Math.cos(a + w) * 1500},${920 + Math.sin(a + w) * 1500}`} />; })}</svg></AbsoluteFill> : null}
      {red ? <AbsoluteFill style={{ boxShadow: `inset 0 0 260px 60px rgba(255,20,40,${red})` }} /> : null}
      {m ? <AbsoluteFill style={{ transform: `translateY(${-(1 - inn) * 420}px)` }}>{m.burst && f >= m.burst ? <Burst f={f} at={m.burst} right /> : null}<Bar s={m.L} f={f} since={f - (m.flash ?? 0)} dead={!!m.burst && f > m.burst} /><Bar s={m.R} right f={f} since={f} /><div style={{ position: "absolute", left: 0, right: 0, top: 192, textAlign: "center", fontFamily: "Bungee", fontSize: 54, color: "#ffd23d", ...stroke(14) }}>VS</div></AbsoluteFill> : null}
      <Slam f={f} at={H.drop + 6} end={H.launch - 4} text="AURA: GONE" color="#ff5a62" size={104} y={1270} />
      <VsCard f={f} at={A.lock + 4} end={A.flex + 3} a="buff" b="dog" tag="ROUND 1" /><VsCard f={f} at={B.lock + 3} end={B.strut + 3} a="hero" b="pigeon" tag="ROUND 2" /><VsCard f={f} at={S.lock + 2} end={S.cash + 3} a="rich" b="cop" tag="SEMIFINAL" /><VsCard f={f} at={G.lock + 3} end={G.laugh + 4} a="rich" b="granny" tag="GRAND FINALE" />
      <Slam f={f} at={A.dance + 8 * A.beat + 4} end={A.end + 6} text="MOGGED" color="#ffd23d" size={176} />
      <Slam f={f} at={B.slam + 15} end={B.pigeon + 2} text="…" color="#fff" size={150} rot={0} />
      <Slam f={f} at={B.getup + 6} end={B.launch - 2} text="NEGATIVE AURA" color={Math.floor(f / 4) % 2 ? "#ff2f3f" : "#fff"} size={150} y={1190} />
      <Slam f={f} at={S.dance + 11 * S.beat} end={S.cop + 2} text="98% AURA" color="#d59bff" size={140} />
      <Slam f={f} at={cr} end={S.crack + 30} text="CRACK!" color="#fff" size={210} rot={-9} y={1180} />
      <Slam f={f} at={S.forfeit + 6} end={S.end - 2} text="FORFEIT" color="#ff5a62" size={150} />
      <Slam f={f} at={G.freeze + 3} end={G.throne - 6} text="∞ AURA" color="#ffd23d" size={184} rot={-3} y={1200} sub="TOWN CHAMPION" />
      {white > 0.02 ? <AbsoluteFill style={{ background: "#fff", opacity: white }} /> : null}
    </AbsoluteFill>
  );
};
