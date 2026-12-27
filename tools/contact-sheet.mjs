#!/usr/bin/env node
// Visual check of a scene: one frame in the MIDDLE of every shot (+ first/last frame), tiled into a
// single JPEG. This is the "fotograma por fotograma" review step of the brain workflow.
//   node tools/contact-sheet.mjs <sceneId | scene.json> [--out renders] [--cols 6] [--times 1,2.5]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const arg = args[0];
const data = arg.endsWith('.json') ? JSON.parse(readFileSync(resolve(arg), 'utf8')) : null;
const out = resolve(opt('out', 'renders')); mkdirSync(out, { recursive: true });
const cols = +opt('cols', 6);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 1100 } });
page.on('pageerror', (e) => console.error('[pageerror]', e.message));
await page.goto('file://' + resolve('dist/index.html') + '?render=1&w=576&h=1024&dpr=1');
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
const dur = data ? await page.evaluate((d) => window.loadSceneData(d, false), data) : await page.evaluate((s) => window.loadScene(s, false), arg);
const shots = await page.evaluate(() => window.director.shots.map((s) => s.t));
const fixes = await page.evaluate(() => window.director.shots.filter((s) => s.fix).map((s) => `${s.t}s ${s.type}: giro ${s.fix.az.toFixed(2)}, altura ${s.fix.el}, distancia ×${s.fix.step}${s.fix.change?.track ? ', acompaña' : ''}${s.fix.change?.subject ? ', solo ' + s.subject : ''} (fallo ${s.fix.before} → ${s.fix.after})`));
if (fixes.length) console.log('planos corregidos para que se vea la cara:\n   ' + fixes.join('\n   '));
let times = opt('times') ? opt('times').split(',').map(Number) : shots.map((t, i) => (t + (shots[i + 1] ?? dur)) / 2);
times = [...new Set([0.05, ...times, dur - 0.05].map((t) => +t.toFixed(2)))].sort((a, b) => a - b);

const W = +opt('w', 192), H = Math.round(W * 16 / 9);
const sheet = await page.evaluate(async ([ts, cols, W, H]) => {
  const rows = Math.ceil(ts.length / cols);
  const c = Object.assign(document.createElement('canvas'), { width: cols * W, height: rows * (H + 18) });
  const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height);
  ts.forEach((t, i) => {
    window.renderAt(t);
    const gl = document.getElementById('gl'), ov = document.getElementById('ov');
    const cx = (i % cols) * W, cy = Math.floor(i / cols) * (H + 18);
    x.drawImage(gl, cx, cy, W, H); x.drawImage(ov, cx, cy, W, H);
    x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(t.toFixed(2) + ' s', cx + 4, cy + H + 13);
  });
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}, [times, cols, W, H]);
const file = `${out}/${data ? data.id : arg}_sheet.jpg`;
writeFileSync(file, Buffer.from(sheet, 'base64'));
console.log('contact sheet →', file, `(${times.length} frames)`);
await browser.close();
