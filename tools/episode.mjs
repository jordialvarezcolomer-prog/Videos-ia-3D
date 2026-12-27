#!/usr/bin/env node
// Multi-set episode synced to a recorded voice.
//   node tools/episode.mjs <episodes/<name>/episode.mjs> [--sheet] [--render] [--only A_town,C_town] [--jobs 3]
// The episode module exports SEGMENTS/buildScenes() (one library scene per set, local clocks), AUDIO and DURATION.
//   (default) writes episodes/<name>/build/<segment>.json
//   --sheet   one frame per voice line (0.45 s after the cut) → renders/<episode>_<segment>_sheet.jpg
//   --draft   with --render: quick 540×960 version
//   --render  renders every segment with tools/render.mjs, joins them and muxes the voice → renders/<episode>.mp4
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const epFile = resolve(args[0]);
const EP = await import(pathToFileURL(epFile));
const name = basename(dirname(epFile));
const only = opt('only') ? opt('only').split(',') : null;
const jobs = +opt('jobs', 3);
const buildDir = resolve(dirname(epFile), 'build'); mkdirSync(buildDir, { recursive: true });
const out = resolve('renders'); mkdirSync(out, { recursive: true });

const { validate } = await import(pathToFileURL(resolve('src/brain/compiler.js')));
const scenes = EP.buildScenes();
for (const s of scenes) {
  const v = validate(s); // same library check as the brain: every id must exist
  if (!v.ok) { console.error(s.id, v.errors); process.exit(1); }
  writeFileSync(`${buildDir}/${s.id}.json`, JSON.stringify(s, null, 1));
}
const todo = scenes.filter((s) => !only || only.some((o) => s.id.includes(o)));
console.log(`${scenes.length} segments, ${scenes.reduce((a, s) => a + s.duration, 0).toFixed(2)} s → ${buildDir}`);

async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

if (args.includes('--sheet')) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await pool(todo, jobs, async (s) => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1100 } });
    page.on('pageerror', (e) => console.error(`[${s.id}]`, e.message));
    await page.goto('file://' + resolve('dist/index.html') + '?render=1&w=576&h=1024&dpr=1');
    await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
    await page.evaluate((d) => window.loadSceneData(d, false), s);
    const stepN = +opt('step', 0), from = +opt('from', 0), to = +opt('to', 1e9);
    const marks = stepN ? Array.from({ length: Math.floor((Math.min(s.duration, to) - from) / stepN) }, (_, i) => ({ label: 'T', t: from + i * stepN + 0.02 })) : s.lines.map((l, i) => ({ label: 'L' + l.line, t: Math.min(l.t + 0.45, (s.lines[i + 1]?.t ?? s.duration) - 0.05) }));
    const W = stepN ? 162 : 216, H = stepN ? 288 : 384, cols = Math.min(stepN ? 10 : 6, marks.length);
    const jpg = await page.evaluate(async ([ms, cols, W, H]) => {
      const rows = Math.ceil(ms.length / cols);
      const c = Object.assign(document.createElement('canvas'), { width: cols * W, height: rows * (H + 18) });
      const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height);
      ms.forEach((m, i) => {
        window.renderAt(m.t);
        const gl = document.getElementById('gl'), ov = document.getElementById('ov');
        const cx = (i % cols) * W, cy = Math.floor(i / cols) * (H + 18);
        x.drawImage(gl, cx, cy, W, H); x.drawImage(ov, cx, cy, W, H);
        x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.fillText(`${m.label}  ${m.t.toFixed(2)} s`, cx + 4, cy + H + 14);
      });
      return c.toDataURL('image/jpeg', 0.85).split(',')[1];
    }, [marks, cols, W, H]);
    const f = `${out}/${name}_${s.id}_sheet.jpg`; writeFileSync(f, Buffer.from(jpg, 'base64')); console.log('sheet →', f);
    await page.close();
  });
  await browser.close();
}

/**
 * Final soundtrack: the voice (cleaned: rumble high-pass, gentle compression, −16 LUFS, peaks ≤ −1.5 dBTP, gain 1.0)
 * over the background track:
 *   · EP.MUSIC_FILE (the user's fixed song): looped from 0 s, trimmed dead on the last frame (no fade-out) and
 *     gained so its integrated loudness sits --music-db below the voice (default −18 dB). Never re-synthesised.
 *   · otherwise the episode's synthesised score (tools/audio/score.py).
 * --duck adds a gentle sidechain dip under speech (off by default: the track must stay present).
 */
function lufs(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = [...(r.stderr || '').matchAll(/^\s+I:\s+(-?[\d.]+) LUFS/gm)].pop();
  return m ? +m[1] : -16;
}
function mixAudio() {
  const dir = `${out}/${name}_parts`; mkdirSync(dir, { recursive: true });
  const voice = `${dir}/voice_master.wav`;
  if (!EP.AUDIO && EP.MUSIC_FILE) { // music-only episode (no narration): loop the fixed song, trim to the last frame, fade the last 2.5 s
    const dur = scenes.reduce((a, s) => a + s.duration, 0), mixed = `${dir}/mix.wav`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-stream_loop', '-1', '-i', EP.MUSIC_FILE, '-t', dur.toFixed(4), '-af', `loudnorm=I=-15:TP=-1.5:LRA=11,afade=t=in:d=0.4,afade=t=out:st=${(dur - 2.5).toFixed(3)}:d=2.5`, '-ar', '48000', '-ac', '2', mixed]);
    return mixed;
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', EP.AUDIO, '-af', 'highpass=f=75,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', '-ac', '2', voice]);
  if (!EP.MUSIC && !EP.MUSIC_FILE) return voice;
  const mixed = `${dir}/mix.wav`, db = +opt('music-db', -18), duck = args.includes('--duck');
  const dur = scenes.reduce((a, s) => a + s.duration, 0); // video length: the soundtrack ends exactly on its last frame
  let input, prep;
  if (EP.MUSIC_FILE) {
    const gain = (lufs(voice) + db) - lufs(EP.MUSIC_FILE); // dB to land the track at voice + db LUFS
    console.log(`music → ${EP.MUSIC_FILE}  gain ${gain.toFixed(1)} dB (${db} dB under the voice), looped, cut at ${dur.toFixed(3)} s`);
    input = ['-stream_loop', '-1', '-i', EP.MUSIC_FILE];
    prep = `[1:a]aresample=48000,volume=${gain.toFixed(2)}dB,atrim=duration=${dur.toFixed(4)},asetpts=PTS-STARTPTS[m]`;
  } else {
    const cues = `${dir}/music_cues.json`, music = `${dir}/music.wav`;
    writeFileSync(cues, JSON.stringify(EP.MUSIC));
    execFileSync('python3', ['tools/audio/score.py', cues, music], { stdio: 'inherit' });
    input = ['-i', music];
    prep = `[1:a]loudnorm=I=${-16 + db}:TP=-9:LRA=11[m]`;
  }
  const chain = duck
    ? `${prep};[0:a]apad=whole_dur=${dur.toFixed(4)},asplit[v][key];[m][key]sidechaincompress=threshold=0.05:ratio=2:attack=40:release=500[md];[v][md]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]`
    : `${prep};[0:a]apad=whole_dur=${dur.toFixed(4)}[v];[v][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', voice, ...input, '-filter_complex', chain, '-map', '[a]', '-ar', '48000', '-t', dur.toFixed(4), mixed]);
  return mixed;
}

if (args.includes('--mix-only')) { // re-mux the existing video with a fresh soundtrack (no re-render)
  const mp4 = `${out}/${name}.mp4`, silent = `${out}/${name}_parts/joined.mp4`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', mixAudio(), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', mp4]);
  console.log('episode →', mp4);
}

if (args.includes('--render')) {
  await pool(todo, jobs, (s) => new Promise((ok, ko) => {
    const p = spawn('node', ['tools/render.mjs', `${buildDir}/${s.id}.json`, '--out', `${out}/${name}_parts`, ...(args.includes('--draft') ? ['--draft'] : [])], { stdio: ['ignore', 'ignore', 'inherit'] });
    p.on('exit', (c) => (c ? ko(new Error(s.id + ' failed')) : (console.log('rendered', s.id), ok())));
  }));
  const list = `${out}/${name}_parts/list.txt`;
  writeFileSync(list, scenes.map((s) => `file '${out}/${name}_parts/${s.id}.mp4'`).join('\n') + '\n');
  const silent = `${out}/${name}_parts/joined.mp4`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);
  const mp4 = `${out}/${name}.mp4`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', mixAudio(), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', mp4]);
  console.log('episode →', mp4);
}
