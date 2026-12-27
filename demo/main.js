/**
 * Demo / test bench.
 *  - scene picker, play/pause, scrub (deterministic re-simulation)
 *  - PRO vs LEGACY motion model toggle
 *  - motion-graph inspector: value / velocity / acceleration of any channel,
 *    recorded at the 120 Hz simulation rate, with jerk statistics
 *  - easing preset viewer (curve + velocity)
 * URL params: ?scene=meadowAlarm&legacy=1&render=1 (render = headless capture mode)
 */
import { Director, SIM_HZ, SCENES, CHANNELS, Easing, ideaToScene, compile, validate, auditEnvironment, buildEnvironment, ENVIRONMENTS } from '../src/index.js';
import { giantReady } from '../src/scene/props_giant.js';

const qs = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const canvas = $('#gl'), overlay = $('#ov');
// final picture: 1080×1920 at pixel ratio 2 (2160×3840, reduced by ffmpeg). The live page draws 576×1024 at the same ratio so it plays smoothly.
const render = qs.has('render'), director = new Director({ canvas, overlay, width: +qs.get('w') || (render ? 1080 : 576), height: +qs.get('h') || (render ? 1920 : 1024), pixelRatio: +(qs.get('dpr') || qs.get('ss')) || 2 });
window.director = director;
window.auditEnvironment = auditEnvironment; window.buildEnvironment = buildEnvironment; window.ENV_NAMES = Object.keys(ENVIRONMENTS); // tools/audit.mjs

// ─────────────── recorder for the graph inspector ───────────────
const rec = {
  who: null, ch: 'shoulderR.rz', data: [],
  reset() { this.data = []; },
  sample(d) {
    const a = d.anim[this.who] || Object.values(d.anim)[0];
    if (!a) return;
    if (this.ch.startsWith('face.')) this.data.push([d.time, a.face.values?.[this.ch.slice(5)] ?? 0]);
    else if (this.ch === 'root.speed') this.data.push([d.time, a.loco.speed.x]);
    else this.data.push([d.time, a.last[this.ch]]);
    if (this.data.length > SIM_HZ * 40) this.data.shift();
  },
};
director.recorders.push(rec);

let playing = !qs.has('render');
let sceneId = SCENES[qs.get('scene')] ? qs.get('scene') : 'meadowAlarm';
let legacy = qs.get('legacy') === '1';

function load(id) {
  sceneId = id;
  director.load(SCENES[id], { legacy });
  if ($('#scrub')) $('#scrub').max = SCENES[id].duration;
  rec.who = Object.keys(director.anim)[0];
  $('#who').innerHTML = Object.keys(director.anim).map((k) => `<option>${k}</option>`).join('');
  $('#scrub').max = SCENES[id].duration;
  $('#desc').textContent = SCENES[id].description;
  rec.reset();
}

if (!qs.has('render')) {
  $('#scene').innerHTML = Object.values(SCENES).map((s) => `<option value="${s.id}">${s.title}</option>`).join('');
  $('#scene').value = sceneId;
  $('#scene').onchange = (e) => { load(e.target.value); playing = true; };
  $('#legacy').checked = legacy;
  $('#legacy').onchange = (e) => { legacy = e.target.checked; const t = director.time; load(sceneId); director.seek(t); };
  $('#play').onclick = () => { playing = !playing; $('#play').textContent = playing ? '❚❚' : '▶'; };
  $('#restart').onclick = () => { load(sceneId); playing = true; };
  $('#scrub').oninput = (e) => { playing = false; $('#play').textContent = '▶'; director.seek(+e.target.value); };
  $('#ch').innerHTML = [...CHANNELS, 'root.speed', 'face.mouthOpen', 'face.smile', 'face.browRaiseL', 'face.eyeOpenL', 'face.lookX'].map((c) => `<option>${c}</option>`).join('');
  $('#ch').value = rec.ch;
  $('#ch').onchange = (e) => { rec.ch = e.target.value; const t = director.time; load(sceneId); director.seek(t); };
  $('#who').onchange = (e) => { rec.who = e.target.value; const t = director.time; load(sceneId); rec.who = e.target.value; director.seek(t); };
  $('#ease').innerHTML = Object.keys(Easing.PRESETS).map((k) => `<option>${k}</option>`).join('');
  $('#ease').onchange = drawEase;
  drawEase();
}
if (!render || qs.has('scene')) load(sceneId);   // a capture page starts empty: the textures are painted for the profile of its own scene

// ─────────────── graph drawing ───────────────
function drawGraph() {
  const c = $('#graph'); if (!c) return;
  const x = c.getContext('2d'), W = c.width, H = c.height;
  x.fillStyle = '#10141c'; x.fillRect(0, 0, W, H);
  const d = rec.data.filter((p) => p[0] > director.time - 6);
  if (d.length < 4) return;
  const dt = 1 / SIM_HZ;
  const v = d.map((p, i) => (i ? (p[1] - d[i - 1][1]) / dt : 0));
  const a = v.map((p, i) => (i > 1 ? (p - v[i - 1]) / dt : 0));
  const t0 = d[0][0], t1 = director.time;
  const lane = (vals, top, h, color, label) => {
    let mn = Math.min(...vals), mx = Math.max(...vals);
    if (mx - mn < 1e-3) { mx += 0.5; mn -= 0.5; }
    x.strokeStyle = '#2a3242'; x.beginPath(); x.moveTo(0, top + h); x.lineTo(W, top + h); x.stroke();
    x.strokeStyle = color; x.lineWidth = 1.5; x.beginPath();
    vals.forEach((y, i) => { const px = ((d[i][0] - t0) / (t1 - t0 || 1)) * W, py = top + h - ((y - mn) / (mx - mn)) * (h - 6) - 3; i ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.stroke();
    x.fillStyle = color; x.font = '11px monospace'; x.fillText(`${label}  [${mn.toFixed(2)} … ${mx.toFixed(2)}]`, 6, top + 12);
  };
  const h = H / 3;
  lane(d.map((p) => p[1]), 0, h, '#7fd6ff', 'value');
  lane(v, h, h, '#9cf07a', 'velocity /s');
  lane(a, 2 * h, h, '#ffb35c', 'acceleration /s²');
  const jerk = a.slice(3).map((p, i) => Math.abs(p - a[i + 2]) / dt);
  const jmax = Math.max(...jerk), jmed = jerk.slice().sort((p, q) => p - q)[Math.floor(jerk.length / 2)];
  $('#stats').textContent = `max |jerk| ${jmax.toFixed(0)}  ·  median ${jmed.toFixed(1)}  ·  ${legacy ? 'LEGACY' : 'PRO'} model`;
}

function drawEase() {
  const c = $('#easeCv'); if (!c) return;
  const x = c.getContext('2d'), W = c.width, H = c.height;
  const [f, desc] = Easing.PRESETS[$('#ease').value];
  x.fillStyle = '#10141c'; x.fillRect(0, 0, W, H);
  const pad = 16, gw = W - 2 * pad, gh = H - 2 * pad - 14;
  x.strokeStyle = '#2a3242'; x.strokeRect(pad, pad, gw, gh);
  const plot = (fn, color, scale = 1) => {
    x.strokeStyle = color; x.lineWidth = 2; x.beginPath();
    for (let i = 0; i <= 100; i++) { const t = i / 100, y = fn(t) * scale; const px = pad + t * gw, py = pad + gh - y * gh * 0.8 - gh * 0.1; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.stroke();
  };
  plot(f, '#7fd6ff');
  plot((t) => Easing.derivative(f, t), '#9cf07a', 0.33);
  x.fillStyle = '#c8d0dc'; x.font = '11px sans-serif'; x.fillText(desc.slice(0, 70), pad, H - 6);
}

// ─────────────── main loop ───────────────
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing) {
    director.step(dt);
    if (director.time >= director.script.duration) { load(sceneId); }
  }
  director.render();
  $('#scrub') && ($('#scrub').value = director.time);
  $('#time') && ($('#time').textContent = director.time.toFixed(2) + ' s');
  drawGraph();
  requestAnimationFrame(frame);
}

if (qs.has('render')) {
  // headless capture API: frames at an exact fps, no wall-clock involvement
  window.renderAt = (t) => { director.seek(t); director.render(); return director.time; };
  window.loadScene = (id, lg) => { legacy = !!lg; load(id); director.render(); return SCENES[id].duration; };
  // brain output (scene JSON from tools/idea.mjs) – registered like any library scene
  window.loadSceneData = (scene, lg) => { SCENES[scene.id] = scene; legacy = !!lg; load(scene.id); director.render(); return scene.duration; };
  giantReady.then(() => { window.ready = true; });
} else requestAnimationFrame(frame);

// ─────────────── brain: idea → scene, live in the page ───────────────
if (!qs.has('render') && $('#ideaGo')) {
  $('#ideaGo').onclick = () => {
    const text = $('#idea').value.trim();
    if (!text) return;
    let res;
    try { res = $('#idea').value.trim().startsWith('{') ? (() => { const sheet = JSON.parse(text); const scene = compile(sheet); return { sheet, scene, report: validate(scene) }; })() : ideaToScene(text); }
    catch (e) { $('#ideaOut').textContent = 'Error: ' + e.message; return; }
    const { scene, report, sheet } = res;
    SCENES[scene.id] = scene;
    if (![...$('#scene').options].some((o) => o.value === scene.id)) $('#scene').insertAdjacentHTML('beforeend', `<option value="${scene.id}">🧠 ${scene.title}</option>`);
    $('#scene').value = scene.id;
    load(scene.id); playing = true;
    $('#ideaOut').textContent = `tema: ${sheet.theme} · escenario: ${scene.environment} · ${report.stats.beats} beats · ${report.stats.shots} planos (media ${report.stats.meanShot}s: ${Object.entries(report.stats.moves).map(([k, n]) => `${n} ${k}`).join(', ')})` + (report.errors.length ? '\n✖ ' + report.errors.join('\n✖ ') : '') + (report.warnings.length ? '\n⚠ ' + report.warnings.join('\n⚠ ') : '\n✔ fiel a la biblioteca y al estilo');
    $('#ideaSheet').value = JSON.stringify(sheet, null, 1);
  };
  $('#sheetGo').onclick = () => { $('#idea').value = $('#ideaSheet').value; $('#ideaGo').onclick(); };
}
