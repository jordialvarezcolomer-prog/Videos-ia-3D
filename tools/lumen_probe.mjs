// quick look at an environment from explicit cameras:  node tools/lumen_probe.mjs <env> "x,y,z>tx,ty,tz" ["…"] [--t 3] [--light name] [--out file.jpg]
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), env = a[0], cams = a.filter((x, i) => i > 0 && x.includes('>'));
const opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const t = +opt('t', 2), out = opt('out', 'renders/probe.jpg'), fov = +opt('fov', 0), light = opt('light', undefined), props = opt('props', null), castJ = opt('cast', null), actJ = opt('actions', null);
const P = (s) => s.split(',').map(Number);
const scene = { id: 'probe', title: 'probe', environment: env, lighting: light, cast: castJ ? JSON.parse(castJ) : {}, props: props ? JSON.parse(props) : {}, ropes: [], actions: actJ ? JSON.parse(actJ) : [], shots: [{ t: 0, type: 'static', framing: 'wide', from: { pos: [0, 5, 20], target: [0, 5, 0] }, to: { pos: [0, 5, 20], target: [0, 5, 0] } }], captions: [], lines: [], fx: [], duration: 12, captionStyle: 'pop1' };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 1100 } });
page.on('pageerror', (e) => console.error('[pageerror]', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
await page.goto('file://' + resolve('dist/index.html') + '?render=1&w=576&h=1024&dpr=1');
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
scene.shots = cams.map((c, i) => { const [p, q] = c.split('>'); const pp = p.split('@'); return { t: i * 1, type: 'static', framing: 'wide', ease: 'camera', ...(pp[1] ? { fov: +pp[1] } : {}), from: { pos: P(pp[0]), target: P(q) }, to: { pos: P(pp[0]), target: P(q) } }; });
scene.shots.forEach((s, i) => { s.t = i * 1; }); scene.duration = Math.max(12, cams.length + 2);
const t0 = Date.now();
await page.evaluate((d) => window.loadSceneData(d, false), scene);
console.log('load', ((Date.now() - t0) / 1000).toFixed(1), 's');
const W = 288, H = 512, cols = Math.min(4, cams.length), rows = Math.ceil(cams.length / cols);
const jpg = await page.evaluate(async ([n, t, W, H, cols, rows]) => {
  const c = Object.assign(document.createElement('canvas'), { width: cols * W, height: rows * H }), x = c.getContext('2d');
  for (let i = 0; i < n; i++) { window.renderAt(i + 0.5 + t * 0); const gl = document.getElementById('gl'); x.drawImage(gl, (i % cols) * W, Math.floor(i / cols) * H, W, H); }
  return c.toDataURL('image/jpeg', 0.88).split(',')[1];
}, [cams.length, t, W, H, cols, rows]);
(await import('node:fs')).mkdirSync('renders',{recursive:true}); writeFileSync(out, Buffer.from(jpg, 'base64')); console.log('→', out, ((Date.now() - t0) / 1000).toFixed(1), 's');
await browser.close();
