// Deterministic offline render of a scene to PNG frames + MP4 (H.264, 30 fps, 1080×1920).
// Final quality by default: drawn at 1080×1920 with pixel ratio 2 (2160×3840), lossless PNG frames, Lanczos reduction, CRF 14 capped at 20 Mb/s.
// --draft: 540×960 at pixel ratio 1, for checking motion quickly.
// usage: node tools/render.mjs <sceneId | path/to/scene.json> [--draft] [--legacy] [--dpr 2] [--crf 14] [--fps 30] [--from 0] [--to <dur>] [--out renders]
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
const legacy = args.includes('--legacy'), draft = args.includes('--draft');
// "In this town" (classic profile) keeps the size it was made at
const classic = sceneData?.quality === 'classic' || /^itt_/.test(scene);
const W = draft ? 540 : classic ? 576 : 1080, H = draft ? 960 : classic ? 1024 : 1920, dpr = +(process.env.SS || opt('dpr', opt('ss', draft ? 1 : 2))), crf = opt('crf', draft ? '20' : classic ? '18' : '14');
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
await page.goto('file://' + resolve('dist/index.html') + `?render=1&w=${W}&h=${H}&dpr=${dpr}` + (sceneData ? '' : '&scene=' + scene));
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
// yuv420p + BT.709 tags: phones show the colours as they were drawn. CRF sets the quality; 20 Mb/s is its ceiling (x264 cannot obey both as targets)
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', `${frameDir}/%05d.png`,
  '-vf', `${dpr > 1 ? `scale=${W}:${H}:flags=lanczos+accurate_rnd+full_chroma_int,unsharp=3:3:0.35:3:3:0.0,` : ''}scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
  '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'slow', '-crf', String(crf), ...(draft ? [] : ['-maxrate', '20M', '-bufsize', '40M', '-aq-mode', '3']), '-pix_fmt', 'yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', mp4]);
console.log(`\n${mp4}`);
