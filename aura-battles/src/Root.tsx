import React from "react";
import { Composition } from "remotion";
import { AuraBattles } from "./AuraBattles";
import { DURATION, FPS } from "./timeline";
export const Root: React.FC = () => <Composition id="AuraBattles" component={AuraBattles} width={1080} height={1920} fps={FPS} durationInFrames={DURATION} />;
