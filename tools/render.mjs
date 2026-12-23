// Deterministic offline render of a scene to PNG frames + MP4 (H.264, 30 fps, 576×1024).
// usage: node tools/render.mjs <sceneId | path/to/scene.json> [--legacy] [--fps 30] [--from 0] [--to <dur>] [--out renders]
//        a .json argument is a scene produced by the brain (tools/idea.mjs)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const sceneArg = args[0] || 'meadowAlarm';
const sceneData = sceneArg.endsWith('.json') ? JSON.parse(readFileSync(resolve(sceneArg), 'utf8')) : null;
const scene = sceneData ? sceneData.id : sceneArg;
const legacy = args.includes('--legacy'), SS = +(process.env.SS || opt('ss', 1));   // SS=2: render at 2x and downscale (smooth edges)
const fps = +opt('fps', 30);
const out = resolve(opt('out', 'renders'));
const tag = scene + (legacy ? '_legacy' : '');
const frameDir = `${out}/${tag}_frames`;
rmSync(frameDir, { recursive: true, force: true });
mkdirSync(frameDir, { recursive: true });

// GL=mesa (under xvfb-run): Mesa's llvmpipe is about twice as fast as SwiftShader on heavy sets
const mesa = process.env.GL === 'mesa';
const browser = await chromium.launch(mesa ? { headless: false, args: ['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist', '--disable-background-networking', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] } : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 1100 } });
page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', (e) => console.error('[pageerror]', e.message));
await page.goto('file://' + resolve('dist/index.html') + '?render=1' + (SS > 1 ? '&ss=' + SS : '') + (sceneData ? '' : '&scene=' + scene));
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
const dur = sceneData ? await page.evaluate(([d, l]) => window.loadSceneData(d, l), [sceneData, legacy]) : await page.evaluate(([s, l]) => window.loadScene(s, l), [scene, legacy]);
const from = +opt('from', 0), to = +opt('to', dur);
const n = Math.round((to - from) * fps);
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  const t = from + i / fps;
  const png = await page.evaluate((tt) => {
    window.renderAt(tt);
    const gl = document.getElementById('gl'), ov = document.getElementById('ov');
    const c = window.__cap || (window.__cap = Object.assign(document.createElement('canvas'), { width: gl.width, height: gl.height }));
    const x = c.getContext('2d'); x.drawImage(gl, 0, 0); x.drawImage(ov, 0, 0);
    return c.toDataURL('image/png').split(',')[1];
  }, t);
  writeFileSync(`${frameDir}/${String(i).padStart(5, '0')}.png`, Buffer.from(png, 'base64'));
  if (i % 30 === 0) process.stdout.write(`\r${tag}: frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close();
const mp4 = `${out}/${tag}.mp4`;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', `${frameDir}/%05d.png`, ...(SS > 1 ? ['-vf', 'scale=1080:1920:flags=lanczos,unsharp=5:5:0.7:3:3:0.0'] : []), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
console.log(`\n${mp4}`);
