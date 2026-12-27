/**
 * STAGE – renderer, sky, fog and lighting presets.
 * ---------------------------------------------------------------------------
 * Reference look (all three videos): bright, saturated, soft-shadowed toy
 * world rendered with a physically based renderer (Blender/Eevee-like):
 *   - strong warm key light (sun) with SOFT shadows, cool sky fill
 *   - sky gradient deep blue at top → warm haze near the sun (v1 glare)
 *   - aerial perspective: distant objects wash out towards the horizon colour
 *   - ACES filmic tone mapping, exposure slightly high, saturated materials
 * Vertical 9:16 output, 1080×1920 drawn at pixel ratio 2, 30 fps.
 *
 * SHARP PROFILE (core/quality.js, on by default): no haze in the first 180 units, ACES at a constant exposure of 1.05, no bloom,
 * 16× anisotropy on every texture, a 4096² shadow map fitted to what the camera sees, and 0.015 of dithering in skies and light shafts.
 * The numbers of the presets below keep the balance of each light; setLighting() translates them.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { QUALITY } from '../core/quality.js';

/** final film grade: a touch of contrast and saturation, warm highlights, cool shadows, soft vignette */
const GRADE = {
  uniforms: { tDiffuse: { value: null }, amount: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv;
    void main(){ vec4 t = texture2D(tDiffuse, vUv); vec3 c = t.rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.0 + 0.16 * amount);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.22 * amount);
      c += amount * (vec3(0.028, 0.010, -0.022) * smoothstep(0.45, 1.0, l) + vec3(-0.008, 0.0, 0.018) * (1.0 - smoothstep(0.0, 0.4, l)));
      vec2 q = vUv - 0.5; c *= 1.0 - amount * 0.22 * smoothstep(0.28, 0.82, dot(q, q) * 1.9);
      gl_FragColor = vec4(c, t.a); }`,
};

/**
 * Lighting preset fields:
 *   sun {color, intensity, pos}  key light (casts the only shadows; 2048² map, bias −0.0005)
 *   hemi {sky, ground, intensity} sky/ground bounce
 *   sky {top, mid, bottom, sunGlow, sunDir} gradient sky dome
 *   fog {color, near, far} linear, or {color, density} exponential (FogExp2: real aerial perspective)
 *   exposure, fill (camera-attached soft fill), rim (back light from behind the subject),
 *   env (intensity of the sky reflection map: glass, metal and every PBR surface), bloom
 */

export const LIGHTING = {
  sunny: {
    desc: 'Outdoor midday (v1 meadow, v3 city), cinematic: warm key sun #fff5e4, sky-blue/earth bounce, rim light, sky reflections, exponential sky-blue haze.',
    sun: { color: 0xfff4e0, intensity: 2.4, pos: [-50, 36, 44] },
    hemi: { sky: 0x87ceeb, ground: 0x4a5568, intensity: 0.85 },
    sky: { top: 0x2f86e8, mid: 0x9fd0ff, bottom: 0xe6f2ff, sunGlow: 0xfff2c8, sunDir: [-0.45, 0.35, -0.8] },
    fog: { color: 0xcbe5ff, density: 0.004 }, exposure: 1.1, fill: 0.55, rim: 1.0, env: 0.55,
  },
  brightDay: {
    desc: 'Cinematic exterior (high-budget Blender look): warm key sun with crisp 4K shadows, blue sky/brown bounce hemisphere, sky reflections (IBL), back rim light, exponential sky-blue haze for colossal depth.',
    sun: { color: 0xfff4e0, intensity: 2.4, pos: [-52, 38, 46] },
    hemi: { sky: 0x87ceeb, ground: 0x4a5568, intensity: 0.85 },
    sky: { top: 0x3b93f0, mid: 0xa9d8ff, bottom: 0xe6f2ff, sunGlow: 0xfff6d8, sunDir: [-0.45, 0.3, -0.85] },
    fog: { color: 0xcbe5ff, density: 0.004 }, exposure: 1.1, fill: 0.55, rim: 1.1, env: 0.55,
    bloom: { strength: 0.22, radius: 0.45, threshold: 2.2 },
  },
  memeNight: {
    desc: 'Meme Street at night: deep indigo sky with a pale moon, warm lamps, coloured neon, wet-looking asphalt glow, strong bloom.',
    sun: { color: 0x9db4ff, intensity: 0.9, pos: [-60, 70, 40] },
    hemi: { sky: 0x4a5aa8, ground: 0x2a2c44, intensity: 0.8 },
    sky: { top: 0x070d2e, mid: 0x1a2260, bottom: 0x4a2a6a, sunGlow: 0x8fa8ff, sunDir: [-0.5, 0.45, -0.7] },
    fog: { color: 0x1a1838, density: 0.0022 }, exposure: 1.1, fill: 0.5, rim: 0.7, env: 0.3,
    bloom: { strength: 0.62, radius: 0.6, threshold: 0.95 },
  },
  giantGold: {
    desc: 'The land of the sleeping giant: warm raking morning sun, very saturated blue sky fading to cream, aerial haze that grows with distance for scale.',
    sun: { color: 0xffd69a, intensity: 3.7, pos: [-52, 46, 56] },
    hemi: { sky: 0x8fc0ff, ground: 0xa88a48, intensity: 0.95 },
    sky: { top: 0x0a52c4, mid: 0x4d9cf0, bottom: 0xffe6bc, sunGlow: 0xfff0c0, sunDir: [-0.55, 0.35, 0.6] },
    fog: { color: 0xbcd2f6, density: 0.00042 }, exposure: 1.05, fill: 0.4, rim: 1.2, env: 0.5,
    bloom: { strength: 0.16, radius: 0.55, threshold: 2.3 },
  },
  giantWinter: {
    desc: 'The same land under snow: low pale-gold sun, deep blue shadows, crisp cold sky.',
    sun: { color: 0xffdcae, intensity: 2.7, pos: [-56, 34, 52] },
    hemi: { sky: 0xa8c8ff, ground: 0x8090b8, intensity: 0.72 },
    sky: { top: 0x2c62b8, mid: 0x7faae6, bottom: 0xf6e2d2, sunGlow: 0xfff0d8, sunDir: [-0.6, 0.25, 0.55] },
    fog: { color: 0xbccdee, density: 0.00055 }, exposure: 0.92, fill: 0.34, rim: 1.2, env: 0.4,
    bloom: { strength: 0.14, radius: 0.45, threshold: 2.6 },
  },
  giantDusk: {
    desc: 'Snowy evening: violet-blue sky, orange horizon, warm windows and lanterns glowing.',
    sun: { color: 0xffc295, intensity: 1.75, pos: [-70, 32, 40] },
    hemi: { sky: 0x8a9ae0, ground: 0x4a4a78, intensity: 1.15 },
    sky: { top: 0x101a58, mid: 0x4a4a9a, bottom: 0xff9a5a, sunGlow: 0xffc080, sunDir: [-0.7, 0.1, 0.4] },
    fog: { color: 0x6a6aa8, density: 0.0008 }, exposure: 1.05, fill: 0.35, rim: 1.1, env: 0.35,
    bloom: { strength: 0.45, radius: 0.6, threshold: 1.1 },
  },
  gutWarm: {
    desc: 'Inside the giant: warm coral half-light, lantern pools, soft red haze.',
    sun: { color: 0xffd2a8, intensity: 1.9, pos: [-30, 60, 40] },
    hemi: { sky: 0xffa890, ground: 0x5a2030, intensity: 1.15 },
    sky: { top: 0x2a0810, mid: 0x4a1420, bottom: 0x3a0e18, sunGlow: 0x5a2030, sunDir: [0, 1, 0] },
    fog: { color: 0x6a2230, density: 0.0042 }, exposure: 1.0, fill: 0.5, rim: 0.6, env: 0.3,
    bloom: { strength: 0.24, radius: 0.5, threshold: 1.75 },
  },
  ogreGold: {
    desc: 'Giant valley at golden morning: warm low sun with long crisp shadows, deep blue sky, warm bounce, light aerial haze for scale.',
    sun: { color: 0xffd8a0, intensity: 3.5, pos: [-62, 44, 46] },
    hemi: { sky: 0x86b8ff, ground: 0x8a7a3a, intensity: 0.78 },
    sky: { top: 0x1462d8, mid: 0x62a8f4, bottom: 0xffe2b4, sunGlow: 0xfff0c0, sunDir: [-0.65, 0.3, -0.7] },
    fog: { color: 0xc9d8ee, density: 0.00085 }, exposure: 1.02, fill: 0.34, rim: 1.35, env: 0.45,
    bloom: { strength: 0.18, radius: 0.55, threshold: 2.1 },
  },
  ogreWinter: {
    desc: 'Cold bright winter morning: pale blue sky, low soft sun, blue snow shadows.',
    sun: { color: 0xffe6c8, intensity: 2.2, pos: [-60, 36, 50] },
    hemi: { sky: 0xbcd8ff, ground: 0x8a98b0, intensity: 0.8 },
    sky: { top: 0x5f8fd0, mid: 0xb4cef0, bottom: 0xeaf1fb, sunGlow: 0xfff0d8, sunDir: [-0.7, 0.3, -0.6] },
    fog: { color: 0xd6e2f2, density: 0.0018 }, exposure: 0.92, fill: 0.45, rim: 1.0, env: 0.45,
    bloom: { strength: 0.14, radius: 0.45, threshold: 2.4 },
  },
  champDay: {
    desc: 'Championship day: high bright sun, crisp blue sky, long clean shadows, light haze, strong colour; stadium-poster look.',
    sun: { color: 0xfff1d8, intensity: 3.1, pos: [-70, 60, 55] },
    hemi: { sky: 0x8ccfff, ground: 0x6a8a4a, intensity: 1.0 },
    sky: { top: 0x2476e8, mid: 0x7fbfff, bottom: 0xdff0ff, sunGlow: 0xfff0c8, sunDir: [-0.6, 0.45, -0.6] },
    fog: { color: 0xd8ecff, density: 0.0011 }, exposure: 1.05, fill: 0.55, rim: 1.1, env: 0.65,
    bloom: { strength: 0.2, radius: 0.5, threshold: 1.9 },
  },
  memeDusk: {
    desc: 'Meme Street: late-afternoon gold, warm low sun with long soft shadows, saturated blue sky fading to peach, light haze, lamps and bulbs glowing (bloom).',
    sun: { color: 0xffd9a0, intensity: 3.0, pos: [-90, 46, 70] },
    hemi: { sky: 0x8cc8ff, ground: 0x6a8a4a, intensity: 0.95 },
    sky: { top: 0x2b78e0, mid: 0x8fc4ff, bottom: 0xffd9b0, sunGlow: 0xffe2b0, sunDir: [-0.75, 0.28, -0.6] },
    fog: { color: 0xf4d8b8, density: 0.0014 }, exposure: 1.02, fill: 0.55, rim: 1.2, env: 0.6,
    bloom: { strength: 0.3, radius: 0.5, threshold: 1.5 },
  },
  goldenCity: {
    desc: 'Golden hour over the field city: warm low sun #ffe4b5 (2.6) from a diagonal for long shadows, vivid sky/turf-green bounce hemisphere (#6ec6ff / #2d5a27, 0.9), sky-blue exponential haze (#bfe3ff, 0.0035), bloom on the floodlights.',
    sun: { color: 0xffe4b5, intensity: 2.6, pos: [-130, 62, 92] },
    hemi: { sky: 0x6ec6ff, ground: 0x2d5a27, intensity: 0.9 },
    sky: { top: 0x2f86e8, mid: 0x9fd0ff, bottom: 0xffe2b8, sunGlow: 0xffe9b8, sunDir: [-0.7, 0.3, -0.7] },
    fog: { color: 0xbfe3ff, density: 0.0035 }, exposure: 1.12, fill: 0.55, rim: 1.2, env: 0.6,
    bloom: { strength: 0.32, radius: 0.55, threshold: 1.9 },
  },
  cityDay: {
    desc: 'Sky City hook: brightDay with a thinner haze (density 0.0009) so a city 500 studs wide is still readable from far away.',
    sun: { color: 0xfff4e0, intensity: 2.5, pos: [-120, 140, 60] },
    hemi: { sky: 0x87ceeb, ground: 0x6a7480, intensity: 0.95 },
    sky: { top: 0x3b93f0, mid: 0xa9d8ff, bottom: 0xeaf4ff, sunGlow: 0xfff6d8, sunDir: [-0.45, 0.3, -0.85] },
    fog: { color: 0xd3e8ff, density: 0.0007 }, exposure: 1.1, fill: 0.6, rim: 1.1, env: 0.6,
    bloom: { strength: 0.25, radius: 0.5, threshold: 2.0 },
  },
  celestial: {
    desc: 'Heavenly hook (Sky League v4): crisp noon sun, deep saturated blue sky fading to white at the horizon, a whisper of haze (0.0006) so the whole floating island reads at once, soft bloom on the clouds.',
    sun: { color: 0xfff3dc, intensity: 2.8, pos: [-110, 160, 120] },
    hemi: { sky: 0x4aa8ff, ground: 0xe8f0ff, intensity: 1.05 },
    sky: { top: 0x0f62e0, mid: 0x4aa6ff, bottom: 0xc4e0ff, sunGlow: 0xfff8e0, sunDir: [-0.4, 0.5, -0.75] },
    fog: { color: 0xcfe6ff, density: 0.00011 }, exposure: 0.98, fill: 0.5, rim: 1.1, env: 0.7,
    bloom: { strength: 0.14, radius: 0.4, threshold: 2.2 },
  },
  overcast: {
    desc: 'Grey English afternoon (Sky League · England): soft cool key, silver sky, light haze; still readable and PBR-rich, never gloomy.',
    sun: { color: 0xe8eef8, intensity: 1.5, pos: [-40, 40, 40] },
    hemi: { sky: 0xb8c6d8, ground: 0x5a6470, intensity: 1.15 },
    sky: { top: 0x7e8ea4, mid: 0xaab8c8, bottom: 0xd2dae4, sunGlow: 0xe8eef8, sunDir: [-0.4, 0.4, -0.8] },
    fog: { color: 0xb9c4d2, density: 0.0045 }, exposure: 1.12, fill: 0.7, rim: 0.7, env: 0.5,
    bloom: { strength: 0.15, radius: 0.4, threshold: 2.2 },
  },
  hogDusk: {
    desc: 'Hogwarts at sunset: low orange sun behind the towers, violet-blue sky bounce, long cool shadows, warm haze over the lake; castle windows glow.',
    sun: { color: 0xffb070, intensity: 3.4, pos: [-120, 55, -80] },
    hemi: { sky: 0x7d86d8, ground: 0x4a3c44, intensity: 0.62 },
    sky: { top: 0x2a3f9a, mid: 0xc66f8a, bottom: 0xffb36b, sunGlow: 0xffd08a, sunDir: [-0.85, 0.22, -0.45] },
    fog: { color: 0xd89a86, density: 0.0014 }, exposure: 1.0, fill: 0.35, rim: 1.3, env: 0.32,
    bloom: { strength: 0.3, radius: 0.55, threshold: 1.9 },
  },
  hogNight: {
    desc: 'Dark Mark night: storm-blue moonlight from behind, deep indigo sky with a sickly green glow on the horizon, cold mist, windows still warm.',
    sun: { color: 0x8aa6ff, intensity: 0.9, pos: [90, 70, -90] },
    hemi: { sky: 0x2a3a78, ground: 0x10131f, intensity: 0.42 },
    sky: { top: 0x060a1c, mid: 0x14204a, bottom: 0x2c5a4a, sunGlow: 0x7fa0ff, sunDir: [0.5, 0.4, -0.7] },
    fog: { color: 0x1a2644, density: 0.0028 }, exposure: 1.1, fill: 0.35, rim: 1.3, env: 0.35,
    bloom: { strength: 0.42, radius: 0.6, threshold: 1.5 },
  },
  hogDawn: {
    desc: 'Hogwarts at dawn after the battle: pink-gold sun rising over the lake, soft mist, clean cool shadows.',
    sun: { color: 0xffd0a0, intensity: 2.8, pos: [90, 28, -110] },
    hemi: { sky: 0xb8c8ff, ground: 0x8a7a70, intensity: 1.05 },
    sky: { top: 0x5f86d8, mid: 0xf2a9a0, bottom: 0xffe0a8, sunGlow: 0xfff0c0, sunDir: [0.6, 0.18, -0.75] },
    fog: { color: 0xf0cdb8, density: 0.0016 }, exposure: 1.05, fill: 0.55, rim: 1.0, env: 0.6,
    bloom: { strength: 0.32, radius: 0.55, threshold: 1.9 },
  },
  hogHall: {
    desc: 'Great Hall: floating candles and torches (warm point lights in the set), cool moonlight from the tall windows, dark vaulted ceiling, deep contrast.',
    sun: { color: 0x9db8ff, intensity: 0.6, pos: [-40, 60, 30] },
    hemi: { sky: 0x4a5a9a, ground: 0x6a4a30, intensity: 0.85 },
    sky: { top: 0x0c1230, mid: 0x1a2650, bottom: 0x2a2f4a, sunGlow: 0x9db8ff, sunDir: [0, 1, 0] },
    fog: { color: 0x1a1612, near: 50, far: 380 }, exposure: 0.95, fill: 0.4, rim: 0.7, env: 0.2,
    bloom: { strength: 0.3, radius: 0.5, threshold: 2.0 },
  },
  hogForest: {
    desc: 'Forbidden Forest: cold blue moon from behind the trees, deep teal haze, a bright enough ambient so every layer reads, rim light on trunks.',
    sun: { color: 0xa8ccff, intensity: 2.8, pos: [30, 90, -80] },
    hemi: { sky: 0x3d5f8a, ground: 0x0e1a16, intensity: 0.9 },
    sky: { top: 0x070d1e, mid: 0x15294a, bottom: 0x2a4a5a, sunGlow: 0x9ec4ff, sunDir: [0.2, 0.7, -0.6] },
    fog: { color: 0x1c3140, density: 0.0062 }, exposure: 1.12, fill: 0.55, rim: 1.6, env: 0.35,
    bloom: { strength: 0.45, radius: 0.65, threshold: 1.35 },
  },
  hogDungeon: {
    desc: 'Snape\'s dungeon: cold stone, green cauldron glow and a few torches, almost no daylight.',
    sun: { color: 0x9ad0c0, intensity: 0.4, pos: [20, 50, 20] },
    hemi: { sky: 0x3a5a52, ground: 0x1c2420, intensity: 0.9 },
    sky: { top: 0x0a1210, mid: 0x142420, bottom: 0x1e2e2a, sunGlow: 0x9ad0c0, sunDir: [0, 1, 0] },
    fog: { color: 0x0f1a18, near: 30, far: 220 }, exposure: 1.2, fill: 0.45, rim: 0.8, env: 0.25,
    bloom: { strength: 0.36, radius: 0.5, threshold: 1.6 },
  },
  hogStation: {
    desc: 'Platform Nine and Three-Quarters: bright steamy morning through the glass roof, warm steam haze, red train.',
    sun: { color: 0xfff0d0, intensity: 2.6, pos: [-30, 70, 40] },
    hemi: { sky: 0xdfe8ff, ground: 0x8a7a66, intensity: 1.2 },
    sky: { top: 0x8fb0e0, mid: 0xcfd8e8, bottom: 0xf2ead8, sunGlow: 0xfff0d0, sunDir: [-0.4, 0.8, 0.3] },
    fog: { color: 0xc8d2de, density: 0.0016 }, exposure: 0.95, fill: 0.5, rim: 0.9, env: 0.4,
    bloom: { strength: 0.3, radius: 0.55, threshold: 1.9 },
  },
  goldenHour: {
    desc: 'Low warm sun, long shadows (v1 ancestors flashback).',
    sun: { color: 0xffc58a, intensity: 3.4, pos: [-60, 22, 20] },
    hemi: { sky: 0xffd7a8, ground: 0x8a6a3a, intensity: 0.9 },
    sky: { top: 0xe8923f, mid: 0xf4b877, bottom: 0xf6cf9c, sunGlow: 0xfff0c0, sunDir: [-0.9, 0.2, -0.3] },
    fog: { color: 0xeab98a, near: 70, far: 420 }, exposure: 0.96,
    bloom: { strength: 0.12, radius: 0.45, threshold: 2.2 },
  },
  warmInterior: {
    desc: 'Inside the giant tree (v2): warm amber bounce, green canopy light from above.',
    sun: { color: 0xffe2a8, intensity: 2.2, pos: [8, 60, 10] },
    hemi: { sky: 0xd8f0a0, ground: 0x8a5a2a, intensity: 1.4 },
    sky: { top: 0xcfe89a, mid: 0xe8d9a0, bottom: 0xb07a3a, sunGlow: 0xfff4c8, sunDir: [0, 1, 0] },
    fog: { color: 0xc9b47a, near: 30, far: 140 }, exposure: 1.1,
  },
  softIndoor: {
    desc: 'Classroom / living room (v3), cinematic: warm window key with real soft shadows, gentle sky bounce (no flat wash), back rim, soft reflections on wood and glass.',
    sun: { color: 0xfff1dc, intensity: 2.4, pos: [14, 30, 22] },
    hemi: { sky: 0xeaf4ff, ground: 0xc9a27a, intensity: 1.1 },
    sky: { top: 0xbfe6ff, mid: 0xdff2ff, bottom: 0xffffff, sunGlow: 0xffffff, sunDir: [0, 1, 0] },
    fog: { color: 0xf4f0e8, near: 60, far: 200 }, exposure: 1.12, fill: 0.6, rim: 0.55, env: 0.45,
  },
  jail: {
    desc: 'Petryk jail: cool dim concrete, one warm bulb and a window of daylight (the cell bulb is a PointLight in the prop).',
    sun: { color: 0xdfe8ff, intensity: 2.2, pos: [-12, 36, 24] },
    hemi: { sky: 0xc8d4e8, ground: 0x8a7a6a, intensity: 1.35 },
    sky: { top: 0x6a7c98, mid: 0x8a9ab4, bottom: 0xaab4c4, sunGlow: 0xdde8ff, sunDir: [0, 1, 0] },
    fog: { color: 0x8a94a6, near: 60, far: 260 }, exposure: 1.05, fill: 0.55, rim: 0.7, env: 0.4,
  },
  court: {
    desc: 'Petryk courtroom: warm window light from the sides, polished wood, chandeliers (PointLights in the prop).',
    sun: { color: 0xfff0d0, intensity: 2.6, pos: [-30, 40, 18] },
    hemi: { sky: 0xfff2dc, ground: 0xa88a64, intensity: 1.5 },
    sky: { top: 0x9ec8ff, mid: 0xcfe4ff, bottom: 0xf2ead8, sunGlow: 0xfff0d0, sunDir: [-0.5, 1, 0.3] },
    fog: { color: 0xe8dcc4, near: 90, far: 320 }, exposure: 1.08, fill: 0.6, rim: 0.5, env: 0.5,
  },
  cragDay: {
    desc: 'Dramatic afternoon over the crag: warm low gold sun breaking through towering clouds, blue-grey sky, haze in the valley, long cold shadows, strong bloom on the sun and lamps.',
    sun: { color: 0xffe0b0, intensity: 3.8, pos: [-140, 90, 110] },
    hemi: { sky: 0x8fb4e0, ground: 0x3a3a30, intensity: 0.7 },
    sky: { top: 0x2a5aa8, mid: 0x6f9ad0, bottom: 0xe8d4b8, sunGlow: 0xffe6b0, sunDir: [-0.6, 0.35, 0.7] },
    fog: { color: 0xa8bcd0, density: 0.0005 }, exposure: 1.0, fill: 0.45, rim: 1.3, env: 0.7,
    bloom: { strength: 0.3, radius: 0.6, threshold: 1.6 },
  },
  auroraNight: {
    desc: 'Lumengarde at night: green-teal auroras, a cold green moon key from the front, deep blue sky with a green glow on the horizon, mist (FogExp2), bloom on the lamps.',
    sun: { color: 0xd6f0ff, intensity: 2.6, pos: [-90, 100, 150] },
    hemi: { sky: 0x3a86a8, ground: 0x14202c, intensity: 0.8 },
    sky: { top: 0x040f26, mid: 0x0a4650, bottom: 0x2bbf98, sunGlow: 0x7fffd0, sunDir: [-0.4, 0.5, 0.8] },
    fog: { color: 0x113f4c, density: 0.0019 }, exposure: 1.15, fill: 0.35, rim: 1.2, env: 0.7,
    bloom: { strength: 0.3, radius: 0.6, threshold: 1.4 },
  },
  stadiumDusk: {
    desc: 'Race at sunset: low orange sun from the left, violet-blue sky fading to peach, warm haze, long shadows over the stands.',
    sun: { color: 0xffb36a, intensity: 3.0, pos: [-120, 46, 80] },
    hemi: { sky: 0x9ab4ff, ground: 0x6a4a3a, intensity: 0.95 },
    sky: { top: 0x2c3f93, mid: 0xe58a78, bottom: 0xffc98e, sunGlow: 0xffc27a, sunDir: [-0.85, 0.18, 0.5] },
    fog: { color: 0xf2b494, density: 0.0016 }, exposure: 1.05, fill: 0.55, rim: 1.4, env: 0.55,
    bloom: { strength: 0.22, radius: 0.5, threshold: 1.9 },
  },
  candleHall: {
    desc: 'Great hall by candle- and star-light: warm amber key, soft violet-blue fill from the starry ceiling, light haze.',
    sun: { color: 0xffd9a0, intensity: 1.7, pos: [-14, 40, 30] },
    hemi: { sky: 0xb7b9ff, ground: 0x8a6244, intensity: 1.35 },
    sky: { top: 0x0b1030, mid: 0x1a2250, bottom: 0x2a2a58, sunGlow: 0xffd9a0, sunDir: [0, 1, 0] },
    fog: { color: 0x2a2640, near: 80, far: 360 }, exposure: 1.2, fill: 0.7, rim: 0.7, env: 0.5,
    bloom: { strength: 0.3, radius: 0.55, threshold: 1.5 },
  },
  mistForest: {
    desc: 'Fog forest at night: cold cyan moon through thick layered mist, deep green shadows, dense exponential haze.',
    sun: { color: 0xb8ecff, intensity: 3.0, pos: [-40, 70, 50] },
    hemi: { sky: 0x4f8fa0, ground: 0x11221c, intensity: 0.8 },
    sky: { top: 0x06142a, mid: 0x123a46, bottom: 0x3a7f7a, sunGlow: 0xa8e6ff, sunDir: [-0.4, 0.6, 0.6] },
    fog: { color: 0x2a5258, density: 0.0062 }, exposure: 1.15, fill: 0.55, rim: 1.1, env: 0.6,
    bloom: { strength: 0.3, radius: 0.55, threshold: 1.4 },
  },
  duelNight: {
    desc: 'The night the stars go out: blue-violet moon key, cold sky with bright stars, a hint of rim light for the duellists; light effects carry the colour.',
    sun: { color: 0xa9b9ff, intensity: 2.0, pos: [-50, 80, 70] },
    hemi: { sky: 0x4a5aa8, ground: 0x15112a, intensity: 1.0 },
    sky: { top: 0x02040f, mid: 0x0b1030, bottom: 0x1f2a66, sunGlow: 0x7a8aff, sunDir: [-0.3, 0.5, 0.8] },
    fog: { color: 0x151c4a, density: 0.0032 }, exposure: 1.2, fill: 0.6, rim: 1.3, env: 0.6,
    bloom: { strength: 0.28, radius: 0.55, threshold: 1.5 },
  },
  relitDawn: {
    desc: 'The stars are back and a new dawn glows: warm gold key, rose-teal sky, soft haze.',
    sun: { color: 0xffd9a8, intensity: 2.8, pos: [-80, 50, 110] },
    hemi: { sky: 0x9fd8ff, ground: 0x6a5a4a, intensity: 1.0 },
    sky: { top: 0x2a4fa8, mid: 0xf0a888, bottom: 0xffd9a0, sunGlow: 0xfff0c0, sunDir: [-0.6, 0.2, 0.7] },
    fog: { color: 0xf0c9a8, density: 0.0004 }, exposure: 1.05, fill: 0.5, rim: 1.2, env: 0.6,
    bloom: { strength: 0.25, radius: 0.5, threshold: 1.7 },
  },
  heaven: {
    desc: 'Heavenly town above the clouds: low golden-pink sun, peach/blue sky, warm haze, strong bloom (halos, gold rims and god rays glow).',
    sun: { color: 0xffe2b0, intensity: 2.3, pos: [-70, 52, 84] },
    hemi: { sky: 0xfff0e2, ground: 0xe0c8b0, intensity: 0.8 },
    sky: { top: 0x4f86dc, mid: 0xffc4a0, bottom: 0xffe9d0, sunGlow: 0xfff0c0, sunDir: [-0.35, 0.28, -0.88] },
    fog: { color: 0xf3d3c0, density: 0.0013 }, exposure: 0.95, fill: 0.5, rim: 1.0, env: 0.5,
    bloom: { strength: 0.38, radius: 0.6, threshold: 1.7 },
  },
  hiveDay: {
    desc: 'Inside the giant tree by day (hive reference): amber-gold haze, sun shafts from the skylight, saturated greens and warm wood.',
    sun: { color: 0xffe0a0, intensity: 2.2, pos: [6, 200, 10] },
    hemi: { sky: 0xffd47a, ground: 0xb86a20, intensity: 1.25 },
    sky: { top: 0xfff2d0, mid: 0xf0d79a, bottom: 0xb88a3a, sunGlow: 0xfff4c8, sunDir: [0, 1, 0] },
    fog: { color: 0xe6a850, density: 0.003 }, exposure: 1.05, fill: 0.7, rim: 0.6, env: 0.5,
    bloom: { strength: 0.3, radius: 0.6, threshold: 1.5 },
  },
  hiveNight: {
    desc: 'Inside the giant tree at night: deep blue-violet air, glowing mushrooms and lantern, fireflies, stars through the skylight.',
    sun: { color: 0x6a7ad8, intensity: 0.5, pos: [6, 200, 10] },
    hemi: { sky: 0x6a5a98, ground: 0x3a2a24, intensity: 0.95 },
    sky: { top: 0x0a1440, mid: 0x1a1a5a, bottom: 0x2a1a4a, sunGlow: 0x4a5ad8, sunDir: [0, 1, 0] },
    fog: { color: 0x1a1640, density: 0.0022 }, exposure: 1.05, fill: 0.35, rim: 0.3, env: 0.25,
    bloom: { strength: 0.4, radius: 0.7, threshold: 1.25 },
  },
  nightGlow: {
    desc: 'Glowing-mushroom street (v2 night shots): dark teal ambience, emissive props carry the light.',
    sun: { color: 0x8fb8ff, intensity: 1.0, pos: [-10, 40, 20] },
    hemi: { sky: 0x3a5a8a, ground: 0x22343a, intensity: 1.25 },
    sky: { top: 0x0b1a3a, mid: 0x163a5a, bottom: 0x2a6a6a, sunGlow: 0x5fb0ff, sunDir: [0, 0.5, -1] },
    fog: { color: 0x163a4a, near: 20, far: 120 }, exposure: 1.25, fill: 0.9,
    bloom: { strength: 0.5, radius: 0.5, threshold: 1.0 },
  },
  storm: {
    desc: 'Ominous night: something blocks the moon. Cold low key, deep blue-violet sky, dense fog; faces still readable through the camera fill.',
    sun: { color: 0x8a9ad8, intensity: 0.7, pos: [20, 60, -30] },
    hemi: { sky: 0x1c2246, ground: 0x0e1218, intensity: 0.55 },
    sky: { top: 0x05060f, mid: 0x14183a, bottom: 0x2a2450, sunGlow: 0x4a3a8a, sunDir: [0, 0.6, -1] },
    fog: { color: 0x14162e, near: 18, far: 95 }, exposure: 1.15, fill: 0.85,
    bloom: { strength: 0.35, radius: 0.5, threshold: 1.0 },
  },
};

const skyVert = /* glsl */`
varying vec3 vDir;
void main(){ vDir = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition);
  vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); gl_Position = p.xyww; }`;
const skyFrag = /* glsl */`
uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 glow; uniform vec3 sunDir; uniform float noise;
varying vec3 vDir;
void main(){
  float h = vDir.y;
  vec3 c = mix(mid, top, smoothstep(0.05, 0.75, h));
  c = mix(bottom, c, smoothstep(-0.15, 0.12, h));
  float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
  c += glow * (pow(s, 12.0) * 0.55 + pow(s, 400.0) * 1.2);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if (noise > 0.0) {   // breaks the 8-bit steps of the gradient (banding); scaled by the colour when the picture is still linear HDR
    float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) - 0.5;
    gl_FragColor.rgb += n * noise * max(gl_FragColor.rgb, vec3(0.02)) * 1.6;
  }
}`;

/** light shafts: ±0.75 % of their own light, so soft cones do not show rings */
const DITHER = /* glsl */`#include <dithering_fragment>
  gl_FragColor.rgb *= 1.0 + ${QUALITY.noise.toFixed(3)} * 4.0 * (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) - 0.5);`;

export class Stage {
  constructor(canvas, { width = 576, height = 1024, pixelRatio = 1, shadows = true } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 800);
    this.width = width; this.height = height; this.pr = pixelRatio;

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 4;
    const sc = this.sun.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 200;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    this.scene.add(this.hemi);
    // camera-attached soft fill (no shadows): keeps faces readable in close-ups,
    // like the bounce/fill of the reference renders. Intensity set per lighting preset.
    this.fill = new THREE.DirectionalLight(0xffffff, 0.6);
    this.fill.position.set(0.4, 0.6, 1);
    this.camera.add(this.fill); this.camera.add(this.fill.target); this.fill.target.position.set(0, 0, -1);
    // rim / back light: comes from behind the subject towards the lens (third point of the 3-point setup)
    this.rim = new THREE.DirectionalLight(0xfff2dc, 0);
    this.rim.position.set(-0.6, 0.9, -1.2);
    this.camera.add(this.rim); this.camera.add(this.rim.target); this.rim.target.position.set(0, 0, 0.5);
    this.scene.add(this.camera);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, noise: { value: 0 } },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog(0xffffff, 50, 300);
  }

  /**
   * Sharpness pass, once per loaded scene: every texture of the set gets 16× anisotropy and trilinear mipmaps (no shimmer, no blur at
   * grazing angles), and see-through additive materials (light shafts, halos) get the dithering of the skies.
   */
  sharpen(root) {
    if (QUALITY.classic) return 0;
    const seen = new Set(), mats = new Set();
    const tex = (t) => {
      if (!t?.isTexture || seen.has(t) || t.isRenderTargetTexture || t.isDataTexture || t.isCubeTexture || t.isVideoTexture) return;
      seen.add(t);
      if (t.anisotropy === QUALITY.anisotropy && t.minFilter === THREE.LinearMipmapLinearFilter && t.magFilter === THREE.LinearFilter) return;
      t.anisotropy = QUALITY.anisotropy; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      if (t.image) t.needsUpdate = true;
    };
    root.traverse((o) => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) mats.add(m); if (o.customDepthMaterial) mats.add(o.customDepthMaterial); });
    for (const m of mats) {
      for (const k in m) tex(m[k]);
      if (m.uniforms) for (const k in m.uniforms) tex(m.uniforms[k]?.value);
      if (m.transparent && m.blending === THREE.AdditiveBlending && !m.isShaderMaterial && !m.userData.dithered) {
        m.userData.dithered = true; const inner = m.onBeforeCompile, key = m.customProgramCacheKey;
        m.onBeforeCompile = function (sh, r) { inner?.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', DITHER); };
        m.customProgramCacheKey = function () { return key.call(this) + '|dither'; };
        m.needsUpdate = true;
      }
    }
    return seen.size;
  }

  /** big sets ask for a wider, finer shadow map: env returns `shadow: { size, map }` (default ±40, 2048²). */
  setShadow({ size = 40, map = 2048, far = 200, dist = 1 } = {}) {
    const sh = this.sun.shadow, c = sh.camera;
    c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.far = far; c.updateProjectionMatrix();
    if (sh.mapSize.x !== map) { sh.mapSize.set(map, map); sh.map?.dispose(); sh.map = null; }
    this.shadowDist = dist;
  }

  setLighting(name) {
    const L = typeof name === 'string' ? LIGHTING[name] : name;
    if (!L) throw new Error(`Unknown lighting "${name}"`);
    this.lighting = L;
    // sharp profile: the exposure is always 1.05 and each preset's own exposure moves into its lights, so its balance does not change
    const sharp = !QUALITY.classic, k = sharp ? L.exposure / QUALITY.exposure : 1;
    this.sun.color.set(L.sun.color); this.sun.intensity = L.sun.intensity * k;
    this._sunOffset = new THREE.Vector3(...L.sun.pos);
    this.hemi.color.set(L.hemi.sky); this.hemi.groundColor.set(L.hemi.ground); this.hemi.intensity = L.hemi.intensity * k;
    const u = this.skyMat.uniforms;
    u.top.value.set(L.sky.top); u.mid.value.set(L.sky.mid); u.bottom.value.set(L.sky.bottom); u.glow.value.set(L.sky.sunGlow); u.sunDir.value.set(...L.sky.sunDir);
    u.noise.value = sharp ? QUALITY.noise : 0;
    if (k !== 1) for (const c of [u.top, u.mid, u.bottom, u.glow]) c.value.multiplyScalar(k);
    if (sharp) {   // pure colours up to 180 units; the haze only closes the horizon (vast sets keep their own longer horizon)
      const f = QUALITY.fog;
      this.scene.fog = new THREE.Fog(L.fog.color, Math.max(f.near, L.fog.near || 0), Math.max(f.far, L.fog.far || 0, L.fog.density ? 1.6 / L.fog.density : 0));
      this.scene.fog.color.multiplyScalar(k);
    } else if (L.fog.density) this.scene.fog = new THREE.FogExp2(L.fog.color, L.fog.density);
    else { this.scene.fog = new THREE.Fog(L.fog.color, L.fog.near, L.fog.far); }
    this.renderer.toneMappingExposure = sharp ? QUALITY.exposure : L.exposure;
    this.fill.intensity = (L.fill ?? 0.7) * k;
    this.rim.intensity = (L.rim ?? 0) * k;
    this.rim.color.set(L.sun.color);
    this._setEnvironment(L);
    this._setBloom(L.bloom);
  }

  /**
   * Image-based lighting from this preset's own sky: glass and metal reflect the sky, and every PBR
   * surface gets a soft directional ambient (instead of a flat ambient light).
   */
  _setEnvironment(L) {
    if (this._envRT) { this._envRT.dispose(); this._envRT = null; }
    if (!L.env) { this.scene.environment = null; return; }
    const sc = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, uniforms: THREE.UniformsUtils.clone(this.skyMat.uniforms) }));
    for (const k of Object.keys(this.skyMat.uniforms)) dome.material.uniforms[k].value.copy?.(this.skyMat.uniforms[k].value);
    dome.material.uniforms.noise.value = 0;
    sc.add(dome);
    // ground half: the bounce colour, so reflections of the lower hemisphere are not sky
    const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 32), new THREE.MeshBasicMaterial({ color: L.hemi.ground }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -2; sc.add(ground);
    this._envRT = this.pmrem.fromScene(sc, 0.02, 0.1, 300);
    this.scene.environment = this._envRT.texture;
    this.scene.environmentIntensity = L.env;
    dome.geometry.dispose(); dome.material.dispose(); ground.geometry.dispose(); ground.material.dispose();
  }

  /**
   * Soft glow of the reference renders (Eevee bloom): bright sky, sun haze and emissive bits bleed a little.
   * bloom = { strength, radius, threshold } per lighting preset; absent = plain render (no post-processing).
   * The composer keeps MSAA (samples 4) and a stencil buffer (the eyelid clip uses it).
   */
  _setBloom(b) {
    if (!b) { this.composer = null; return; }
    if (!this._composer) {
      const rt = new THREE.WebGLRenderTarget(this.width * this.pr, this.height * this.pr, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true });
      this._composer = new EffectComposer(this.renderer, rt);
      this._composer.addPass(new RenderPass(this.scene, this.camera));
      this._bloom = new UnrealBloomPass(new THREE.Vector2(this.width * this.pr, this.height * this.pr), 0.3, 0.6, 0.9);
      this._composer.addPass(this._bloom);
      this._composer.addPass(new OutputPass());
    }
    this._bloom.enabled = QUALITY.classic;   // sharp profile: no glow over the picture; the composer stays for ambient occlusion and the grade
    this._bloom.strength = b.strength; this._bloom.radius = b.radius ?? 0.6; this._bloom.threshold = b.threshold ?? 0.9;
    this.composer = this._composer;
  }

  /** env `post: { ao, grade }`: ground-truth ambient occlusion (computed at half resolution) and the film grade. */
  setPost(post) {
    const c = this._composer;
    if (!c) return;
    if (post?.ao && !this._ao) {
      const w = Math.round((this.width * this.pr) / 2), h = Math.round((this.height * this.pr) / 2);
      this._ao = new GTAOPass(this.scene, this.camera, w, h);
      this._ao.setSize = () => {};
      // sprites, steam, air streaks and other see-through effects must stay out of the AO normal pass (they would print as black quads)
      const ao = this._ao; ao._overrideVisibility = () => ao.scene.traverse((o) => { if (o.visible && (o.isPoints || o.isLine || o.isSprite || (o.isMesh && o.material?.transparent))) { o.visible = false; ao._visibilityCache.push(o); } });
      c.insertPass(this._ao, 1);
    }
    if (post?.grade && !this._grade) { this._grade = new ShaderPass(GRADE); c.addPass(this._grade); }
    if (this._grade) this._grade.enabled = !!post?.grade;
    if (this._ao) {
      this._ao.enabled = !!post?.ao;
      if (post?.ao) { this._ao.updateGtaoMaterial({ radius: post.ao, distanceExponent: 1.6, thickness: 4, scale: 1.25, samples: 12 }); this._ao.blendIntensity = 0.92; this._ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 }); }
    }
  }

  /** wide sets: the shadow frustum follows the framing (tight on close-ups, wide on aerials). */
  autoShadow(dist) {
    const size = Math.min(380, Math.max(32, dist * 0.62));
    this.setShadow({ size, map: 2048, far: size * 8 + 200, dist: Math.max(1.2, size / 34) });
    this.sun.shadow.normalBias = 0.03 + size * 0.0016;
  }

  /**
   * Sharp profile: a 4096² map fitted to the part of the set the camera sees. The box is the bounding sphere of the view between the lens
   * and 2.5× the distance of the subject; its size is fixed for the whole shot and it moves in whole texels, so shadow edges never crawl.
   */
  fitShadow(aim, key) {
    const cam = this.camera, sh = this.sun.shadow, c = sh.camera, map = Math.min(QUALITY.shadowMap, this.renderer.capabilities.maxTextureSize);
    const D = Math.max(cam.position.distanceTo(aim) * (key === this._shadowKey ? 0 : 2.5), 0);
    if (key !== this._shadowKey) { this._shadowKey = key; this._shadowDepth = Math.min(1500, Math.max(60, D)); }
    const depth = this._shadowDepth, t = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), k2 = t * t * (1 + cam.aspect * cam.aspect);
    // smallest sphere around the view pyramid: apex and far corners on its surface (or centred on the far plane for very wide lenses)
    const mid = Math.min(depth, (depth * (1 + k2)) / 2), r = Math.ceil(Math.max(mid, Math.hypot(depth - mid, depth * Math.sqrt(k2))) * 1.02);
    const centre = cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(mid).add(cam.position);
    const L = this._sunOffset.clone().normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(L, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
    const texel = (2 * r) / map, p = centre.clone().applyQuaternion(q.clone().invert());
    p.x = Math.round(p.x / texel) * texel; p.y = Math.round(p.y / texel) * texel; centre.copy(p.applyQuaternion(q));
    const back = r + Math.max(120, r);                                  // tall things outside the picture still throw their shadow into it
    this.sun.target.position.copy(centre); this.sun.position.copy(centre).addScaledVector(L, back);
    c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = back + r * 1.2; c.updateProjectionMatrix();
    sh.bias = -0.0002; sh.normalBias = 0.02 + texel * 1.5; sh.radius = 2.5;
    if (sh.mapSize.x !== map) { sh.mapSize.set(map, map); sh.map?.dispose(); sh.map = null; }
  }

  /** keep the shadow frustum centred on the action (tight frustum = crisp soft shadows) */
  focusShadows(center) {
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).addScaledVector(this._sunOffset, this.shadowDist || 1);
  }

  /**
   * Line-of-sight cleanup (what a real crew does: move the lamp post out of the shot).
   * Set dressing tagged userData.occluder (trees, lamp posts) is hidden for this frame when it
   * sits between the camera and the subject, or right in front of the lens.
   */
  clearLineOfSight(aim, key = null) {
    // sharp profile (key = shot number): decided once per shot, so nothing appears or vanishes while the camera moves,
    // and never in general views: a wide shot shows exactly the set of the close ones
    if (key !== null) {
      if (key !== this._losKey || !this._occ) { this._losKey = key; if (this._occ) for (const e of this._occ) e.o.visible = true; } else return;
      if (aim && this.camera.position.distanceTo(aim) > 45) return;
    }
    if (!this._occ) { this._occ = []; this.scene.traverse((o) => { if (o.userData.occluder) this._occ.push({ o, box: new THREE.Box3() }); }); }
    if (!this._occ.length || !aim) return;
    const cam = this.camera.position, d = aim.clone().sub(cam), len = d.length();
    if (len < 1e-3) return;
    d.divideScalar(len);
    const right = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
    const half = len * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.camera.aspect * 0.55;
    const targets = [aim, aim.clone().addScaledVector(right, half), aim.clone().addScaledVector(right, -half), aim.clone().add(new THREE.Vector3(0, -half, 0))];
    const ray = new THREE.Ray(), hit = new THREE.Vector3();
    for (const e of this._occ) {
      e.o.visible = true;
      e.box.setFromObject(e.o).expandByScalar(0.15);
      if (e.box.distanceToPoint(cam) < 2.2) { e.o.visible = false; continue; } // filling the lens
      for (const p of targets) {
        const dir = p.clone().sub(cam), L = dir.length(); ray.set(cam, dir.normalize());
        if (ray.intersectBox(e.box, hit) && hit.distanceTo(cam) < L - 1.2) { e.o.visible = false; break; }
      }
    }
  }

  render() {
    this.sky.position.copy(this.camera.position);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
