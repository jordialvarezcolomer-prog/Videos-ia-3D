import React, { useEffect, useState } from "react";
import { AbsoluteFill, staticFile, useDelayRender } from "remotion";
import { Stage } from "./scenes/Stage";
import { Hud } from "./ui/Hud";
import { Captions } from "./ui/Captions";
import { Soundtrack } from "./audio/Soundtrack";
const useFonts = () => { const { delayRender, continueRender } = useDelayRender(); const [h] = useState(() => delayRender("fonts")), [ok, set] = useState(false); useEffect(() => { Promise.all([["Lilita", "lilita.woff2"], ["Bungee", "bungee.woff2"], ["Baloo", "baloo.woff2"]].map(async ([n, f]) => { const face = new FontFace(n, `url(${staticFile(f)})`); await face.load(); document.fonts.add(face); })).then(() => { set(true); continueRender(h); }); }, []); return ok; };
export const AuraBattles: React.FC = () => { const ok = useFonts(); return <AbsoluteFill style={{ background: "#9ad4f5" }}>{ok ? <><Stage /><Hud /><Captions /></> : null}<Soundtrack /></AbsoluteFill>; };
