import tl from "./timeline.json";
/** Single source of truth for every cut and beat (frames @30fps). scripts/synth.py reads the same JSON. */
export const T = tl;
export const FPS = tl.fps;
export const DURATION = tl.duration;
/** Dances: BPM = 1800 / beat, so every beat falls on a whole frame. */
export const DANCES = [
  { id: "twerk", start: tl.hook.twerk, beat: tl.hook.twerkBeat, beats: tl.hook.twerkBeats },
  { id: "robot", start: tl.r1.flex, beat: tl.r1.flexBeat, beats: tl.r1.flexBeats },
  { id: "dog", start: tl.r1.dance, beat: tl.r1.beat, beats: tl.r1.beats },
  { id: "cringe", start: tl.r2.cringe, beat: 15, beats: 4.8 },
  { id: "champ", start: tl.semi.dance, beat: tl.semi.beat, beats: tl.semi.beats },
  { id: "granny", start: tl.final.dance, beat: tl.final.beat, beats: tl.final.beats },
] as const;
/** Frames per beat of whatever is playing at frame f, and the phase in beats. */
export const beatAt = (f: number) => {
  const d = DANCES.find((d) => f >= d.start && f < d.start + d.beat * d.beats);
  return d ? { beat: (f - d.start) / d.beat, dancing: d.id as string } : { beat: f / 15, dancing: "" };
};
