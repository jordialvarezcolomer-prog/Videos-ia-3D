import React from "react";
import { Html5Audio, Sequence, staticFile } from "remotion";
import cues from "./cues.json";
/** music and effects only: the narration is recorded separately. Every cue comes from scripts/synth.py */
export const Soundtrack: React.FC = () => <>{cues.map((c, i) => <Sequence key={i} from={c.from} layout="none" name={c.file}><Html5Audio src={staticFile(c.file)} volume={c.gain} /></Sequence>)}</>;
