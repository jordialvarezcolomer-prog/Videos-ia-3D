/**
 * QUALITY – the sharpness profile of every picture (user's technical rules, 2026-12-27).
 * ---------------------------------------------------------------------------
 * One place for the numbers; Stage, textures, props and the render tools read them from here.
 * `classic: true` restores the look that was measured before these rules: the Director switches it on for scenes that ask for it
 * (script.quality === 'classic') and for "In this town" (ids itt_*), a delivered video the user wants untouched.
 */
export const QUALITY = {
  classic: false,
  anisotropy: 16,
  minTexture: 1024, maxTexture: 2048,   // every painted canvas: short side ≥ 1024, long side ≤ 2048
  shadowMap: 4096,
  exposure: 1.05,
  fog: { near: 180, far: 450 },         // 0 % haze in the first 180 units
  noise: 0.015,                         // dithering of skies and light shafts
};

/** Canvas factor for a drawing authored at w×h. */
export const canvasScale = (w, h) => (QUALITY.classic ? 1 : Math.max(1, Math.min(QUALITY.minTexture / Math.min(w, h), QUALITY.maxTexture / Math.max(w, h))));

/**
 * A canvas for a texture drawn in w×h logical units but stored at 1024 px or more: shapes and lettering are vector drawings, so they
 * come out genuinely sharper, not enlarged. putImageData ignores transforms, so raw pixels are painted through a temporary canvas.
 */
export function hiCanvas(w, h = w) {
  const c = document.createElement('canvas'), k = canvasScale(w, h);
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  if (k === 1) return c;
  const x = c.getContext('2d');
  x.scale(c.width / w, c.height / h); x.imageSmoothingQuality = 'high';
  x.putImageData = (img, dx, dy) => { const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; t.getContext('2d').putImageData(img, 0, 0); x.drawImage(t, dx, dy); };
  const blur = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');   // blur is measured in device pixels
  Object.defineProperty(x, 'shadowBlur', { get: () => blur.get.call(x) / k, set: (v) => blur.set.call(x, v * k) });
  return c;
}
