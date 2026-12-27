import * as THREE from "three";
/** 16× anisotropy and trilinear mipmaps on every texture of the scene */
export function sharpen(root: THREE.Object3D) {
  const seen = new Set<THREE.Texture>();
  root.traverse((o) => { const m = (o as THREE.Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) for (const v of Object.values(q)) if (v instanceof THREE.Texture && !v.isRenderTargetTexture && !(v instanceof THREE.CubeTexture)) seen.add(v); });
  for (const t of seen) { t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; if (t.image) t.needsUpdate = true; }
}
