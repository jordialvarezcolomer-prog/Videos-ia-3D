/**
 * STAGE – renderer, sky, fog and lighting presets.
 * ---------------------------------------------------------------------------
 * Reference look (all three videos): bright, saturated, soft-shadowed toy
 * world rendered with a physically based renderer (Blender/Eevee-like):
 *   - strong warm key light (sun) with SOFT shadows, cool sky fill
 *   - sky gradient deep blue at top → warm haze near the sun (v1 glare)
 *   - aerial perspective: distant objects wash out towards the horizon colour
 *   - ACES filmic tone mapping, exposure slightly high, saturated materials
 * Vertical 9:16 output (576×1024 in the references, 30 fps).
 */
import * as THREE from 'three';

export const LIGHTING = {
  sunny: {
    desc: 'Outdoor midday (v1 meadow, v3 city). Warm sun from upper-left, blue sky fill.',
    sun: { color: 0xfff1d6, intensity: 3.2, pos: [-30, 55, 35] },
    hemi: { sky: 0xbfe0ff, ground: 0x7aa05a, intensity: 1.25 },
    sky: { top: 0x2f86e8, mid: 0x9fd0ff, bottom: 0xffe9c4, sunGlow: 0xfff2c8, sunDir: [-0.45, 0.35, -0.8] },
    fog: { color: 0xcfe6ff, near: 60, far: 260 }, exposure: 1.05,
  },
  goldenHour: {
    desc: 'Low warm sun, long shadows (v1 ancestors flashback).',
    sun: { color: 0xffc58a, intensity: 3.4, pos: [-60, 22, 20] },
    hemi: { sky: 0xffd7a8, ground: 0x8a6a3a, intensity: 0.9 },
    sky: { top: 0xf0a85a, mid: 0xf8cf8e, bottom: 0xffe7b8, sunGlow: 0xfff0c0, sunDir: [-0.9, 0.2, -0.3] },
    fog: { color: 0xf3d2a0, near: 40, far: 200 }, exposure: 1.0,
  },
  warmInterior: {
    desc: 'Inside the giant tree (v2): warm amber bounce, green canopy light from above.',
    sun: { color: 0xffe2a8, intensity: 2.2, pos: [8, 60, 10] },
    hemi: { sky: 0xd8f0a0, ground: 0x8a5a2a, intensity: 1.4 },
    sky: { top: 0xcfe89a, mid: 0xe8d9a0, bottom: 0xb07a3a, sunGlow: 0xfff4c8, sunDir: [0, 1, 0] },
    fog: { color: 0xc9b47a, near: 30, far: 140 }, exposure: 1.1,
  },
  softIndoor: {
    desc: 'Classroom / living room (v3): soft, almost shadowless, bright pastel.',
    sun: { color: 0xffffff, intensity: 1.6, pos: [10, 30, 20] },
    hemi: { sky: 0xffffff, ground: 0xe8dcc8, intensity: 2.0 },
    sky: { top: 0xbfe6ff, mid: 0xdff2ff, bottom: 0xffffff, sunGlow: 0xffffff, sunDir: [0, 1, 0] },
    fog: { color: 0xf4f0e8, near: 60, far: 200 }, exposure: 1.05,
  },
  nightGlow: {
    desc: 'Glowing-mushroom street (v2 night shots): dark teal ambience, emissive props carry the light.',
    sun: { color: 0x8fb8ff, intensity: 0.6, pos: [-10, 40, 20] },
    hemi: { sky: 0x2a4a7a, ground: 0x1a2a2a, intensity: 0.8 },
    sky: { top: 0x0b1a3a, mid: 0x163a5a, bottom: 0x2a6a6a, sunGlow: 0x5fb0ff, sunDir: [0, 0.5, -1] },
    fog: { color: 0x163a4a, near: 20, far: 120 }, exposure: 1.2,
  },
  storm: {
    desc: 'Ominous night: something blocks the moon. Cold low key, deep blue-violet sky, dense fog; faces still readable through the camera fill.',
    sun: { color: 0x8a9ad8, intensity: 0.7, pos: [20, 60, -30] },
    hemi: { sky: 0x1c2246, ground: 0x0e1218, intensity: 0.55 },
    sky: { top: 0x05060f, mid: 0x14183a, bottom: 0x2a2450, sunGlow: 0x4a3a8a, sunDir: [0, 0.6, -1] },
    fog: { color: 0x14162e, near: 18, far: 95 }, exposure: 1.15, fill: 0.85,
  },
};

const skyVert = /* glsl */`
varying vec3 vDir;
void main(){ vDir = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition);
  vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); gl_Position = p.xyww; }`;
const skyFrag = /* glsl */`
uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 glow; uniform vec3 sunDir;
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
}`;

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
    this.width = width; this.height = height;

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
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
    this.scene.add(this.camera);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() } },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog(0xffffff, 50, 300);
  }

  setLighting(name) {
    const L = typeof name === 'string' ? LIGHTING[name] : name;
    if (!L) throw new Error(`Unknown lighting "${name}"`);
    this.lighting = L;
    this.sun.color.set(L.sun.color); this.sun.intensity = L.sun.intensity;
    this._sunOffset = new THREE.Vector3(...L.sun.pos);
    this.hemi.color.set(L.hemi.sky); this.hemi.groundColor.set(L.hemi.ground); this.hemi.intensity = L.hemi.intensity;
    const u = this.skyMat.uniforms;
    u.top.value.set(L.sky.top); u.mid.value.set(L.sky.mid); u.bottom.value.set(L.sky.bottom); u.glow.value.set(L.sky.sunGlow); u.sunDir.value.set(...L.sky.sunDir);
    this.scene.fog.color.set(L.fog.color); this.scene.fog.near = L.fog.near; this.scene.fog.far = L.fog.far;
    this.renderer.toneMappingExposure = L.exposure;
    this.fill.intensity = L.fill ?? 0.7;
  }

  /** keep the shadow frustum centred on the action (tight frustum = crisp soft shadows) */
  focusShadows(center) {
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).add(this._sunOffset);
  }

  render() {
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
  }
}
