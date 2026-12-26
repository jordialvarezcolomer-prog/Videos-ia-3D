import React from "react";
import { Html5Audio, Sequence, staticFile } from "remotion";
import cues from "./cues.json";
import duck from "./duck.json";
/** Narration, music and effects. Music and effects step back while the narrator talks (duck.json). Everything is placed by scripts/synth.py */
const level = (kind: string, f: number) => (kind === "voice" ? 1 : (kind === "music" ? duck.music : kind === "dance" ? duck.dance : duck.fx)[Math.min(Math.max(0, f), duck.fx.length - 1)]);
export const Soundtrack: React.FC = () => <>{cues.map((c, i) => <Sequence key={i} from={c.from} layout="none" name={c.file}><Html5Audio src={staticFile(c.file)} volume={(f) => c.gain * level(c.kind, c.from + f)} loopVolumeCurveBehavior="extend" /></Sequence>)}</>;
