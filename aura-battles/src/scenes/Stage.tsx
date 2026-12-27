import React, { forwardRef, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { Effect, ToneMappingMode, BlendFunction } from "postprocessing";
import { getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { Director } from "./director";

/** ±0.75 % of static noise after tone mapping: skies and glows never show the steps of 8 bits */
class DitherImpl extends Effect {
  constructor() { super("Dither", "void mainImage(const in vec4 i, const in vec2 uv, out vec4 o){ float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5; o=vec4(i.rgb+n*.015*max(i.rgb,vec3(.02))*1.6,i.a); }", { blendFunction: BlendFunction.NORMAL }); }
}
const Dither = forwardRef<DitherImpl>((_, ref) => { const e = useMemo(() => new DitherImpl(), []); return <primitive ref={ref} object={e} dispose={null} />; });

const World: React.FC = () => {
  const frame = useCurrentFrame(), { gl, scene, set } = useThree(), last = useRef(-1);
  const d = useMemo(() => { const d = new Director(); d.init(gl, scene); set({ camera: d.camera as any }); return d; }, []);
  useFrame(() => { if (last.current !== frame) { d.update(frame); last.current = frame; } }, -1);
  return <primitive object={d.scene} />;
};
export const Stage: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} dpr={(getInputProps() as { dpr?: number }).dpr ?? 2} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}>
      <World />
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.32} darkness={0.3} />
        <Dither />
      </EffectComposer>
    </ThreeCanvas>
  );
};
