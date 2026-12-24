import React, { forwardRef, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { Effect, ToneMappingMode, BlendFunction, EffectAttribute } from "postprocessing";
import { getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { blurAt, Director } from "./director";

/** radial speed blur for dives and whip cuts */
class SpeedBlurImpl extends Effect {
  constructor() { super("SpeedBlur", "uniform float k; void mainImage(const in vec4 i, const in vec2 uv, out vec4 o){ if(k<0.004){o=i;return;} vec2 d=(uv-vec2(.5,.52))*k*.34; vec4 s=vec4(0.); for(int n=0;n<14;n++){ s+=texture2D(inputBuffer, uv-d*(float(n)/13.-.35)); } o=s/14.; }", { attributes: EffectAttribute.CONVOLUTION, blendFunction: BlendFunction.NORMAL, uniforms: new Map([["k", new THREE.Uniform(0)]]) }); }
}
const SpeedBlur = forwardRef<SpeedBlurImpl, { k: number }>(({ k }, ref) => { const e = useMemo(() => new SpeedBlurImpl(), []); e.uniforms.get("k")!.value = k; return <primitive ref={ref} object={e} dispose={null} />; });

const World: React.FC = () => {
  const frame = useCurrentFrame(), { gl, scene, set } = useThree(), last = useRef(-1);
  const d = useMemo(() => { const d = new Director(); d.init(gl, scene); set({ camera: d.camera as any }); return d; }, []);
  useFrame(() => { if (last.current !== frame) { d.update(frame); last.current = frame; } }, -1);
  return <primitive object={d.scene} />;
};
export const Stage: React.FC = () => {
  const { width, height } = useVideoConfig(), f = useCurrentFrame();
  return (
    <ThreeCanvas width={width} height={height} dpr={(getInputProps() as { dpr?: number }).dpr ?? 1} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}>
      <World />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <SpeedBlur k={blurAt(f)} />
        <Bloom luminanceThreshold={1.15} luminanceSmoothing={0.3} intensity={0.5} mipmapBlur radius={0.62} levels={6} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <SMAA />
        <Vignette offset={0.32} darkness={0.42} />
      </EffectComposer>
    </ThreeCanvas>
  );
};
