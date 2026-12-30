#!/usr/bin/env node
/**
 * VISUAL ATLAS – renders the whole library as labelled contact sheets so an AI (or a person)
 * can SEE every asset before combining them:
 *   motions (frame by frame, per category) · procedural gait · expressions · micro-expressions ·
 *   characters & theme roles · props · environments (views + top-down map of named spots) ·
 *   camera (framings, angles, every shot type over time) · textures · palette & lighting ·
 *   recipes (proven combinations).
 * Output: atlas/*.jpg + atlas/catalog.json (id → sheet/row/description) + atlas/README.md + atlas/index.html
 *   node tools/atlas.mjs [--only motions,props] [--out atlas]
 * Everything is generated from the library code itself, so the atlas can never drift from it.
 */
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { CLIPS, MOTION_CATEGORIES, PROCEDURAL_MOTIONS } from '../src/library/motions.js';
import { EXPRESSIONS, MICRO } from '../src/library/expressions.js';
import { CHARACTERS } from '../src/library/characters.js';
import { RECIPES } from '../src/library/recipes.js';
import { THEMES, roleSpec } from '../src/brain/themes.js';
import { STYLE } from '../src/brain/style.js';
import { FRAMING, ANGLES, SHOT_TYPES } from '../src/camera/CameraRig.js';
import { LIGHTING } from '../src/scene/Stage.js';
import { SURFACES } from '../src/scene/textures.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const OUT = resolve(opt('out', 'atlas')); mkdirSync(OUT, { recursive: true });
const ONLY = opt('only') ? opt('only').split(',') : null;
const r2 = (v) => Math.round(v * 100) / 100;
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

// ───────────────────────────── descriptions parsed from the source ─────────────────────────────
const propSrc = readFileSync('src/scene/props.js', 'utf8') + '\n' + readFileSync('src/scene/props_league.js', 'utf8');
const PROP_NAMES = [...propSrc.matchAll(/export function (\w+)\(/g)].map((m) => m[1]);
const propDesc = (n) => { const m = propSrc.match(new RegExp('/\\*\\*([^*]|\\*(?!/))*\\*/\\s*export function ' + n + '\\(')); return m ? m[0].replace(/\/\*\*|\*\/|export function.*|\n\s*\*/g, ' ').replace(/\s+/g, ' ').trim() : ''; };
const PROP_OPTS = { // shrink the set-sized props so they fit one cell (defaults are documented in props.js)
  grassField: { width: 10, depth: 10, count: 2500, flowers: 40 }, road: { length: 24 }, sidewalk: { length: 24 }, stands: { length: 18, rows: 4 },
  crops: { rows: 3, length: 10 }, colosseum: { radius: 12, arc: 1.2, tiers: 2, h: 4 }, pyramid: { w: 10, h: 7 }, skySlab: { w: 16, d: 12, depth: 9 }, banner: { w: 8, h: 2, text: 'BRAZIL', colors: ['#0a8f3c', '#ffd51a'] }, windmill: { h: 9 }, flag: { size: 3, pole: 5 }, rainCloud: { size: 2.4, fall: 6 }, tulips: { length: 4, rows: 2 }, palm: { height: 7 }, sakura: { height: 6, crown: 3 }, torii: { w: 6, h: 5 }, scoreboard: { home: 'BRA', away: 'JPN' }, trophy: { s: 0.8 }, parrilla: { w: 3.5 }, hammock: { w: 5 }, fence: { length: 10 }, floatingIsland: { radius: 6, depth: 7, trees: 2 }, ropeBridge: { length: 12 },
};
const ENV_THEME = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [t.environment, k]));
const ENVS = ['studio', 'meadow', 'skyIslands', 'city', 'classroom', 'livingRoom', 'treeVillage', 'soccerField', 'farm', 'floatTown', 'skyLeague', 'skyBrazil', 'skyJapan', 'skyItaly', 'skyEngland', 'skyArgentina', 'skyNetherlands', 'skyEgypt', 'skyFinal'];

let sid = 0;
const scene = (o) => ({ id: 'atlas_' + sid++, title: 'atlas', description: '', duration: 12, environment: 'studio', captions: [], inspect: true, ...o });
const solo = (preset = 'leo', extra = {}) => ({ a: { preset, at: [0, 0], heading: 0, ...extra } });
const catalog = { generated: new Date().toISOString().slice(0, 10), how: 'Each entry points to the sheet (atlas/<sheet>.jpg) and the row/cell where the asset is drawn.', entries: {} };
const note = (kind, id, sheet, where, info) => { catalog.entries[kind] ??= {}; catalog.entries[kind][id] = { sheet: `atlas/${sheet}.jpg`, ...where, ...info }; };

const SHEETS = [];
const ALL = [];
const add = (group, s) => { ALL.push(s); if (!ONLY || ONLY.includes(group)) SHEETS.push({ group, ...s }); };

// ───────────────────────────── 1. MOTIONS (per category) ─────────────────────────────
const FULL = [0, 96, 576, 832];     // full-body crop of the 576×1024 frame
const usage = (c) => (c.category === 'gesture' ? 'overlay' : 'play');
for (const cat of MOTION_CATEGORIES) {
  const rows = [];
  for (const [id, c] of Object.entries(CLIPS).filter(([, c]) => c.category === cat)) {
    const t0 = 0.4, verb = usage(c), dur = c.duration;
    const side = cat === 'locomotion' || cat === 'action';
    const props = id === 'kick' ? { ball: { type: 'soccerBall', at: [0, 1.35] } } : undefined;
    const actions = [[t0, 'a', verb, id], [0, 'a', 'lookAt', side ? null : 'camera']];
    if (id === 'kick') actions.push([t0 + 0.3, null, 'propThrow', 'ball', [0, 22], { duration: 0.8, height: 2.2 }]);
    if (id === 'sit' || id === 'hang') actions.push([0, 'a', 'express', 'happy']);
    const sc = scene({ cast: solo('leo'), props, actions, shots: [{ t: 0, type: 'static', subject: [0, 0, id === 'jumpForward' ? 1.75 : 0], framing: 'full', az: side ? 1.25 : 0.55, el: 0.06, handheld: 0, dist: id === 'jumpForward' ? 19 : 14, offset: [0, id.startsWith('jump') ? 1 : 0, 0] }] });
    const ts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => t0 + k * dur);
    rows.push({ label: id, sub: `${verb}('${id}') · ${dur}s${c.loop ? ' · loop' : ''}\n${c.description || ''}`, frames: ts.map((t) => ({ scene: sc, t: t + 0.001, tag: `+${r2(t - t0)}s` })) });
    note('motions', id, `motions_${cat}`, { row: rows.length }, { category: cat, verb, duration: dur, loop: !!c.loop, desc: c.description || '' });
  }
  if (cat === 'locomotion') {
    const gait = (style, cycle, speed) => {
      const T = 3, travel = cycle * speed; // static camera cut at T, aimed at the middle of the cycle's travel
      const sc = scene({ cast: { a: { preset: 'leo', at: [0, -40], heading: 0 } }, actions: [[0.1, 'a', 'moveTo', [[0, 60]], { style }]], shots: [{ t: 0, type: 'static', subject: [0, 0, -40], framing: 'full' }, { t: T - 0.02, type: 'static', subject: 'a', framing: 'full', az: 1.5, el: 0.04, handheld: 0, offset: [0, 0, travel / 2], dist: Math.max(16, travel * 3) }], duration: 8 });
      return { label: style, sub: `moveTo(points,{style:'${style}'}) · procedural (anim/Gait.js)\n${PROCEDURAL_MOTIONS[style]}`, frames: [0, 1, 2, 3, 4, 5].map((k) => ({ scene: sc, t: T + (k * cycle) / 6, tag: `${Math.round((k / 6) * 100)}% ciclo` })) };
    };
    rows.push(gait('walk', 0.92, 4.8), gait('run', 0.64, 14), gait('sneak', 1.2, 2.5));
    const stop = scene({ cast: { a: { preset: 'leo', at: [0, -10], heading: 0 } }, actions: [[0.1, 'a', 'moveTo', [[0, 0]], { style: 'run' }]], shots: [{ t: 0, type: 'static', subject: [0, 0, -1], framing: 'full', az: 1.45, el: 0.05, handheld: 0, dist: 20 }] });
    rows.push({ label: 'stop', sub: `automatic on arrival\n${PROCEDURAL_MOTIONS.stop}`, frames: [0.6, 0.85, 1.05, 1.25, 1.5, 1.9].map((t) => ({ scene: stop, t, tag: `${t}s` })) });
    const turn = scene({ cast: { a: { preset: 'leo', at: [-6, -8], heading: 0 } }, actions: [[0.1, 'a', 'moveTo', [[-6, 0], [6, 0]], { style: 'run' }]], shots: [{ t: 0, type: 'static', subject: [0, 0, -3], framing: 'wide', az: 0.3, el: 0.5, handheld: 0, dist: 30 }] });
    rows.push({ label: 'turn', sub: `automatic in a path corner\n${PROCEDURAL_MOTIONS.turn}`, frames: [0.5, 0.75, 0.95, 1.1, 1.3, 1.6].map((t) => ({ scene: turn, t, tag: `${t}s` })) });
    const look = scene({ cast: solo('leo'), actions: [[0, 'a', 'lookAt', 'camera'], [0.6, 'a', 'lookAt', [9, 4.5, 3]]], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'medium', az: 0.3, el: 0.04, handheld: 0 }] });
    rows.push({ label: 'lookAt', sub: `lookAt(target) · eyes → head → spine\n${PROCEDURAL_MOTIONS.turnHead}`, frames: [0.55, 0.62, 0.7, 0.8, 0.95, 1.3].map((t) => ({ scene: look, t, tag: `+${r2(t - 0.6)}s` })) });
    for (const p of ['walk', 'run', 'sneak', 'stop', 'turn']) note('motions', p, 'motions_locomotion', {}, { category: 'procedural', verb: p === 'stop' || p === 'turn' ? 'automatic' : `moveTo style '${p}'`, desc: PROCEDURAL_MOTIONS[p] });
    note('motions', 'lookAt', 'motions_locomotion', {}, { category: 'procedural', verb: 'lookAt', desc: PROCEDURAL_MOTIONS.turnHead });
  }
  add('motions', { file: `motions_${cat}`, title: `MOVIMIENTOS · ${cat}`, legend: 'Cada fila = un clip. 6 fotogramas repartidos en su duración (tiempo relativo al inicio). Gestos = overlay (solo brazos+cabeza) sobre el cuerpo.', crop: FULL, cell: [150, 217], rows });
}

// ───────────────────────────── 2. EXPRESSIONS & MICRO ─────────────────────────────
const FACE = [48, 150, 480, 600];
{
  const ids = Object.keys(EXPRESSIONS), rows = [];
  for (let i = 0; i < ids.length; i += 7) rows.push({ label: i ? '' : 'express(id)', sub: i ? '' : 'Cara de cada expresión a 1.2 s (ya asentada).', frames: ids.slice(i, i + 7).map((id) => ({ scene: scene({ cast: solo('leo'), actions: [[0.05, 'a', 'express', id], [0, 'a', 'lookAt', 'camera']], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'close', az: 0.28, el: 0.03, handheld: 0 }] }), t: 1.2, tag: id })) });
  ids.forEach((id, i) => note('expressions', id, 'expressions', { row: Math.floor(i / 7) + 1, col: (i % 7) + 1 }, { desc: EXPRESSIONS[id].desc || '' }));
  // same expressions on a second face type (granny: glasses + bun) for the most used ones
  const main = ['happy', 'joy', 'sad', 'surprise', 'angry', 'love', 'fear'];
  rows.push({ label: 'granny', sub: 'Las más usadas en otro personaje (gafas, moño).', frames: main.map((id) => ({ scene: scene({ cast: solo('granny'), actions: [[0.05, 'a', 'express', id], [0, 'a', 'lookAt', 'camera']], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'close', az: 0.28, el: 0.03, handheld: 0 }] }), t: 1.2, tag: id })) });
  add('expressions', { file: 'expressions', title: 'EXPRESIONES', legend: 'express(nombre, intensidad 0–1). Se combinan con talk(dur) sin perder la sonrisa.', crop: FACE, cell: [180, 225], rows });

  const mrows = Object.entries(MICRO).map(([id, m]) => {
    const sc = scene({ cast: solo('leo'), actions: [[0.05, 'a', 'express', 'neutral'], [0, 'a', 'lookAt', 'camera'], [0.8, 'a', 'micro', id]], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'close', az: 0.28, el: 0.03, handheld: 0 }] });
    note('micro', id, 'micro', { row: Object.keys(MICRO).indexOf(id) + 1 }, { duration: m.dur, desc: m.desc });
    return { label: id, sub: `micro('${id}') · ${m.dur}s\n${m.desc}`, frames: [0.75, 0.85, 0.92, 1.0, 1.1, 1.3].map((t) => ({ scene: sc, t, tag: `+${r2(t - 0.8)}s` })) };
  });
  const talk = scene({ cast: solo('leo'), actions: [[0.05, 'a', 'express', 'happy'], [0, 'a', 'lookAt', 'camera'], [0.5, 'a', 'talk', 3]], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'close', az: 0.28, el: 0.03, handheld: 0 }] });
  mrows.push({ label: 'talk', sub: 'talk(dur, energía) · sílabas 4.5–6 Hz, mantiene la expresión', frames: [0.9, 1.0, 1.1, 1.2, 1.3, 1.4].map((t) => ({ scene: talk, t, tag: `${t}s` })) });
  const blink = scene({ cast: solo('leo'), actions: [[0, 'a', 'lookAt', 'camera'], [0.8, 'a', 'blink']], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'close', az: 0.28, el: 0.03, handheld: 0 }] });
  mrows.push({ label: 'blink', sub: 'blink() · también automático (aleatorio y en giros rápidos de cabeza)', frames: [0.78, 0.82, 0.86, 0.9, 0.96, 1.05].map((t) => ({ scene: blink, t, tag: `+${r2(t - 0.8)}s` })) });
  add('expressions', { file: 'micro', title: 'MICROEXPRESIONES · HABLAR · PARPADEO', legend: 'Capas breves (≤0.4 s) sobre la emoción actual.', crop: FACE, cell: [160, 200], rows: mrows });
}

// ───────────────────────────── 3. CHARACTERS & ROLES ─────────────────────────────
{
  const all = Object.values(CHARACTERS).map((c) => ({ id: c.id, label: `${c.id} · ${c.name}`, cast: { a: { preset: c.id, at: [0, 0], heading: 0 } }, info: { kind: 'preset', ref: c.ref } }));
  const seen = new Set(all.map((c) => c.id));
  for (const [th, T] of Object.entries(THEMES)) for (const [role, spec] of Object.entries(T.roles || {})) {
    if (seen.has(spec.id)) continue; seen.add(spec.id);
    all.push({ id: spec.id, label: `${role} (${th})`, cast: { a: { spec, at: [0, 0], heading: 0 } }, info: { kind: 'role', theme: th, role } });
  }
  for (const role of ['mom', 'dad']) { const spec = roleSpec('home', role); if (spec && !seen.has(spec.id)) { seen.add(spec.id); all.push({ id: spec.id, label: `${role} (común)`, cast: { a: { spec, at: [0, 0], heading: 0 } }, info: { kind: 'role', role } }); } }
  const rows = [];
  for (let i = 0; i < all.length; i += 8) rows.push({ label: i ? '' : 'personajes', sub: i ? '' : 'Presets (src/library/characters.js) y roles de tema (variant()).', frames: all.slice(i, i + 8).map((c) => ({ scene: scene({ cast: c.cast, actions: [[0, 'a', 'lookAt', 'camera'], [0.05, 'a', 'express', 'happy', 0.5]], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'full', az: 0.45, el: 0.05, handheld: 0 }] }), t: 0.8, tag: c.label })) });
  all.forEach((c, i) => note('characters', c.id, 'characters', { row: Math.floor(i / 8) + 1, col: (i % 8) + 1 }, { label: c.label, ...c.info }));
  add('characters', { file: 'characters', title: 'PERSONAJES Y ROLES', legend: 'R6 de bloques: torso 2×2×1, extremidades 1×2×1, cabeza ≈1.25. Un color dominante por personaje.', crop: FULL, cell: [150, 217], rows });
}

// ───────────────────────────── 4. PROPS (framed from their bounding box) ─────────────────────────────
const SQUARE = [0, 224, 576, 576];
add('props', { file: 'props', title: 'PROPS', legend: 'Cada prop en el estudio (cuadrícula = 1 stud por celda de suelo ×4). Uso: script.props = { clave: { type, at:[x,z], ry, opts } }.', crop: SQUARE, cell: [190, 190], probe: 'props', rows: [] });
const propList = PROP_NAMES.filter((n) => n !== 'rbox');

// ───────────────────────────── 5. ENVIRONMENTS (views + map) ─────────────────────────────
add('environments', { file: 'environments', title: 'ESCENARIOS', legend: 'Por escenario: plano de establecimiento (azimut del tema), plano medio del centro, contraplano y mapa cenital con las marcas (spots) que acepta moveTo / at.', crop: [0, 0, 576, 1024], cell: [180, 320], probe: 'envs', rows: [] });

// ───────────────────────────── 6. CAMERA ─────────────────────────────
{
  const pair = { a: { preset: 'leo', at: [-1.7, 0], heading: 0.5 }, b: { preset: 'pip', at: [1.7, 0.3], heading: -0.5 } };
  const base = [[0, 'a', 'lookAt', 'b'], [0, 'b', 'lookAt', 'a'], [0, 'a', 'express', 'happy'], [0.2, 'a', 'talk', 3]];
  const fr = Object.keys(FRAMING).map((f) => ({ scene: scene({ environment: 'meadow', cast: pair, actions: base, shots: [{ t: 0, type: 'static', subject: 'a', framing: f, az: 0.35, el: 0.03, handheld: 0 }] }), t: 0.8, tag: f }));
  const an = Object.entries(ANGLES).map(([k, el]) => ({ scene: scene({ environment: 'meadow', cast: pair, actions: base, shots: [{ t: 0, type: 'static', subject: 'a', framing: 'full', az: 0.35, el, handheld: 0 }] }), t: 0.8, tag: `${k} (el ${el})` }));
  const rows = [
    { label: 'framing', sub: 'shot.framing: altura de cuadro cubierta (FRAMING)', frames: fr },
    { label: 'angle (el)', sub: 'shot.el en radianes (ANGLES)', frames: an },
  ];
  Object.keys(FRAMING).forEach((f, i) => note('camera', 'framing:' + f, 'camera', { row: 1, col: i + 1 }, { desc: FRAMING[f].desc }));
  Object.keys(ANGLES).forEach((a, i) => note('camera', 'angle:' + a, 'camera', { row: 2, col: i + 1 }, { el: ANGLES[a] }));
  for (const [type, T] of Object.entries(SHOT_TYPES)) {
    const dur = 1.4;
    const acts = type === 'follow' ? [...base.slice(2), [0.1, 'a', 'moveTo', [[-1.7, 30]], { style: 'walk' }]] : base;
    const sc = scene({ inspect: false, environment: 'meadow', cast: pair, actions: acts, shots: [{ t: 0, type, subject: 'a', framing: type === 'follow' ? 'full' : 'medium', az: type === 'follow' ? 0.9 : 0.35, el: 0.03, duration: dur }, { t: dur, type: 'static', subject: 'a', framing: 'medium' }] });
    rows.push({ label: type, sub: `shot.type '${type}' · ${T.desc || ''}`, frames: [0.02, 0.25, 0.5, 0.75, 0.98].map((k) => ({ scene: sc, t: k * dur, tag: `${Math.round(k * 100)}%` })) });
    note('camera', 'shot:' + type, 'camera', { row: rows.length }, { desc: T.desc || '' });
  }
  add('camera', { file: 'camera', title: 'CÁMARA', legend: `Gramática medida: plano medio ${STYLE.pacing.shotMean}s (${STYLE.pacing.shotMin}–${STYLE.pacing.shotMax}), un solo movimiento lineal por plano (5–12 % del encuadre), nunca el mismo dos veces seguidas. az = azimut (0 = de frente), |az| ≤ ${STYLE.camera.faceAz} para leer la cara.`, crop: [0, 0, 576, 1024], cell: [126, 224], rows });
}

// ───────────────────────────── 7. TEXTURES ─────────────────────────────
{
  const COL = { plastic: 0xe94b3c, fabric: 0x2d63c8, knit: 0x5a3a1e, wood: 0xb07a46, stone: 0xa89070, grass: 0x5cbf3a, turf: 0x3fae5a, soil: 0x7a5236, asphalt: 0x4a4d55, bark: 0x7a4a26, metal: 0xc8ccd4 };
  const frames = SURFACES.map((k) => ({ scene: scene({ props: { s: { type: 'swatch', at: [0, 0], opts: { surface: k, color: COL[k] ?? 0xd8d2c8 } } }, shots: [{ t: 0, type: 'static', subject: [0, 0, 0], framing: 'full', az: 0.5, el: 0.32, handheld: 0, offset: [0, -1.3, 0], dist: 7.5 }] }), t: 0.3, tag: k }));
  const rows = [];
  for (let i = 0; i < frames.length; i += 6) rows.push({ label: i ? '' : 'surface', sub: i ? '' : "toonMat(color, rough, {surface}) — relieve y rugosidad, nunca cambia el color base", frames: frames.slice(i, i + 6) });
  SURFACES.forEach((k, i) => note('textures', k, 'textures', { row: Math.floor(i / 6) + 1, col: (i % 6) + 1 }, {}));
  add('textures', { file: 'textures', title: 'TEXTURAS (PBR procedural)', legend: STYLE.textures, crop: SQUARE, cell: [190, 190], rows });
}

// ───────────────────────────── 8. PALETTE, CAPTIONS & LIGHTING ─────────────────────────────
{
  const sw = (cols) => cols.map((c) => ({ paint: hex(c), tag: hex(c) }));
  const lights = Object.keys(LIGHTING).map((l) => ({ scene: scene({ environment: 'meadow', lighting: l, cast: solo('leo'), actions: [[0, 'a', 'lookAt', 'camera'], [0, 'a', 'express', 'happy']], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'cowboy', az: 0.45, el: 0.03, handheld: 0 }] }), t: 0.6, tag: l }));
  Object.keys(LIGHTING).forEach((l) => note('lighting', l, 'palette', { row: 4 }, { desc: LIGHTING[l].desc || '' }));
  const capSc = scene({ environment: 'meadow', cast: solo('leo'), actions: [[0, 'a', 'lookAt', 'camera'], [0, 'a', 'express', 'surprise'], [0, 'a', 'talk', 2]], captions: [{ t: 0, w: 'normal', end: 0.9 }, { t: 1, w: 'INCREÍBLE!', emph: true, end: 2.4 }], shots: [{ t: 0, type: 'static', subject: 'a', framing: 'medium', az: 0.3, el: 0.03, handheld: 0 }] });
  add('palette', {
    file: 'palette', title: 'PALETA · SUBTÍTULOS · ILUMINACIÓN', legend: STYLE.palette.rule, crop: [0, 0, 576, 1024], cell: [126, 224], overlay: true, rows: [
      { label: 'primarios', sub: 'STYLE.palette.primaries — un tono dominante por personaje', frames: sw(STYLE.palette.primaries) },
      { label: 'neutros + piel', sub: 'neutrals · characters.skin', frames: sw([...STYLE.palette.neutrals, ...STYLE.characters.skin]) },
      { label: 'subtítulos', sub: `relleno ${STYLE.captions.fill}, contorno negro, palabra a palabra con pop ${STYLE.captions.pop}`, frames: [0.15, 0.5, 1.05, 1.2, 1.8].map((t) => ({ scene: capSc, t, tag: `${t}s` })) },
      { label: 'lighting', sub: 'scene.lighting (Stage.LIGHTING)', frames: lights },
    ],
  });
}

// ───────────────────────────── 9. RECIPES ─────────────────────────────
{
  const ENV = { runUpKick: 'soccerField', plantSeed: 'farm' };
  const rows = Object.entries(RECIPES).map(([id, R], i) => {
    const two = R.cast.includes('b');
    const cast = two ? { a: { preset: 'leo', at: [0, 0], heading: 0.6 }, b: { preset: 'pip', at: [3.4, 0.4], heading: -0.6 } } : { a: { preset: 'leo', at: [0, 0], heading: 0 } };
    const t0 = 0.3, acts = R.actions.map(([t, ...rest]) => [t + t0, ...rest]);
    const shots = R.shots.map((sh, k) => ({ ...sh, t: k ? sh.t + t0 : 0 }));
    const sc = scene({ environment: ENV[id] || 'meadow', cast, props: R.props, actions: acts, shots, duration: R.duration + 1 });
    note('recipes', id, 'recipes', { row: i + 1 }, { desc: R.desc, when: R.when, duration: R.duration, actions: R.actions, shots: R.shots, props: R.props, notes: R.notes || '' });
    return { label: id, sub: `${R.desc}\nCuándo: ${R.when}`, frames: [0.05, 0.2, 0.4, 0.6, 0.8, 1].map((k) => ({ scene: sc, t: t0 + k * R.duration, tag: `+${r2(k * R.duration)}s` })) };
  });
  add('recipes', { file: 'recipes', title: 'RECETAS · combinaciones probadas', legend: 'Fragmentos de guion listos (src/library/recipes.js): clip + expresión + mirada + prop + plano. Tiempos relativos al inicio del beat.', crop: [0, 0, 576, 1024], cell: [126, 224], rows });
}

// ───────────────────────────── page-side renderer ─────────────────────────────
const PAGE = () => {
  window.atlasSheet = (S) => {
    const V = director.stage.camera.position.constructor;
    const [cw, ch] = S.cell, [sx, sy, sw, sh] = S.crop, LW = 210, TH = 54, TAG = 18, GAP = 8;
    const ncol = Math.max(...S.rows.map((r) => r.frames.length));
    const W = LW + ncol * (cw + 4), H = TH + S.rows.length * (ch + TAG + GAP) + 6;
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
    x.fillStyle = '#14171f'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffe14a'; x.font = 'bold 20px sans-serif'; x.fillText(S.title, 10, 24);
    x.fillStyle = '#aab3c2'; x.font = '12px sans-serif'; x.fillText(S.legend.slice(0, Math.floor(W / 6.2)), 10, 44);
    const wrap = (txt, X, Y, maxW, lh, maxLines) => {
      let n = 0;
      for (const para of txt.split('\n')) {
        let line = '';
        for (const w of para.split(' ')) { const tst = line ? line + ' ' + w : w; if (x.measureText(tst).width > maxW && line) { x.fillText(line, X, Y + n * lh); n++; line = w; if (n >= maxLines) return; } else line = tst; }
        if (line) { x.fillText(line, X, Y + n * lh); n++; } if (n >= maxLines) return;
      }
    };
    let cur = null;
    S.rows.forEach((r, i) => {
      const y0 = TH + i * (ch + TAG + GAP);
      x.fillStyle = '#ffe14a'; x.font = 'bold 15px monospace'; x.fillText(r.label, 10, y0 + 16);
      x.fillStyle = '#c8d0dc'; x.font = '11px sans-serif'; wrap(r.sub || '', 10, y0 + 34, LW - 18, 14, Math.floor((ch - 20) / 14));
      r.frames.forEach((f, j) => {
        const X = LW + j * (cw + 4);
        if (f.paint) { x.fillStyle = f.paint; x.fillRect(X, y0, cw, ch); }
        else {
          if (f.scene.id !== cur) { window.loadSceneData(f.scene, false); cur = f.scene.id; }
          window.renderAt(f.t);
          const gl = document.getElementById('gl'), ov = document.getElementById('ov'), k = gl.width / 576, ko = ov.width / 576;
          x.drawImage(gl, sx * k, sy * k, sw * k, sh * k, X, y0, cw, ch);
          if (S.overlay) x.drawImage(ov, sx * ko, sy * ko, sw * ko, sh * ko, X, y0, cw, ch);
          for (const m of f.marks || []) {
            const v = new V(...m.p).project(director.stage.camera);
            const px = X + (((v.x + 1) / 2) * 576 - sx) / sw * cw, py = y0 + (((1 - v.y) / 2) * 1024 - sy) / sh * ch;
            if (px < X || px > X + cw || py < y0 || py > y0 + ch) continue;
            x.fillStyle = '#ff3b6b'; x.beginPath(); x.arc(px, py, 3.5, 0, 7); x.fill();
            x.font = 'bold 10px sans-serif'; x.lineWidth = 3; x.strokeStyle = '#000'; x.strokeText(m.text, px + 5, py + 3); x.fillStyle = '#fff'; x.fillText(m.text, px + 5, py + 3);
          }
        }
        x.fillStyle = '#e6ebf2'; x.font = '11px sans-serif'; x.fillText(String(f.tag).slice(0, Math.floor(cw / 6)), X + 2, y0 + ch + 13);
      });
    });
    return c.toDataURL('image/jpeg', 0.86).split(',')[1];
  };
  // world-space bounds of a loaded prop
  window.propBounds = (scene) => {
    window.loadSceneData(scene, false); window.renderAt(0.05);
    const o = director.props.p; o.updateMatrixWorld(true);
    const V = director.stage.camera.position.constructor, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    o.traverse((m) => {
      if (!m.isMesh || !m.geometry) return;
      if (m.isInstancedMesh) m.computeBoundingBox(); else m.geometry.computeBoundingBox();
      const b = m.isInstancedMesh ? m.boundingBox : m.geometry.boundingBox; if (!b) return;
      for (let k = 0; k < 8; k++) { const v = new V(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld); ['x', 'y', 'z'].forEach((a, i) => { mn[i] = Math.min(mn[i], v[a]); mx[i] = Math.max(mx[i], v[a]); }); }
    });
    return { mn, mx };
  };
  window.envSpots = (scene) => { window.loadSceneData(scene, false); return { spots: director.env.spots, ground: director.env.ground || 0 }; };
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function newPage() {
  const page = await browser.newPage({ viewport: { width: 1000, height: 1100 } });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto('file://' + resolve('dist/index.html') + '?render=1&w=576&h=1024&dpr=1');
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  await page.evaluate(PAGE);
  return page;
}

for (const S of SHEETS) {
  let page = await newPage();
  if (S.probe === 'props') {
    const frames = [];
    for (const n of propList) {
      const opts = PROP_OPTS[n] || {};
      let b; try { b = await page.evaluate((s) => window.propBounds(s), scene({ props: { p: { type: n, at: [0, 0], opts } }, shots: [{ t: 0, type: 'static', subject: [0, 0, 0], framing: 'full' }] })); } catch (e) { console.error('PROP FAIL', n, e.message.split('\n')[0]); throw e; }
      const size = b.mx.map((v, i) => v - b.mn[i]), cen = b.mx.map((v, i) => (v + b.mn[i]) / 2);
      const R = 0.5 * Math.hypot(...size), d = Math.max(4, (R * 1.08) / (Math.tan((20 * Math.PI) / 180) * 0.5625));
      const sc = scene({ props: { p: { type: n, at: [0, 0], opts } }, shots: [{ t: 0, type: 'static', subject: [cen[0], 0, cen[2]], offset: [0, cen[1] - 2.5, 0], framing: 'full', az: 0.6, el: 0.28, handheld: 0, dist: d }] });
      frames.push({ scene: sc, t: 0.3, tag: n });
      note('props', n, 'props', { row: Math.floor(frames.length - 1) / 6 + 1 | 0, col: ((frames.length - 1) % 6) + 1 }, { size: size.map(r2), opts: Object.keys(opts).length ? { atlasOpts: opts } : undefined, desc: propDesc(n) });
    }
    for (let i = 0; i < frames.length; i += 6) S.rows.push({ label: i ? '' : 'props', sub: i ? '' : 'Encuadrados por su caja; tamaño real en catalog.json.', frames: frames.slice(i, i + 6) });
  }
  if (S.probe === 'envs') {
    for (const env of ENVS) {
      const { spots, ground } = await page.evaluate((s) => window.envSpots(s), scene({ environment: env, shots: [{ t: 0, type: 'static', subject: [0, 0, 0] }] }));
      const th = ENV_THEME[env], T = th ? THEMES[th] : null;
      const pts = Object.values(spots); const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const ex = Math.max(...xs) - Math.min(...xs) + 10, ez = Math.max(...zs) - Math.min(...zs) + 10;
      const t20 = Math.tan((20 * Math.PI) / 180), dMap = Math.min(200, Math.max(ez / 2 / t20, ex / 2 / (t20 * 0.5625)));
      const marks = Object.entries(spots).map(([k, p]) => ({ p: [p[0], ground + 0.05, p[1]], text: k }));
      const st = T?.stage ? { a: { preset: 'leo', at: T.stage.a, heading: 0.5 }, b: { preset: 'pip', at: T.stage.b, heading: -0.5 } } : { a: { preset: 'leo', at: spots.center ? [spots.center[0] - 1.7, spots.center[1]] : Object.values(spots)[0].slice(0, 2), heading: 0.5 }, b: { preset: 'pip', at: spots.center ? [spots.center[0] + 1.7, spots.center[1]] : [Object.values(spots)[0][0] + 3.4, Object.values(spots)[0][1]], heading: -0.5 } };
      const mid = [(st.a.at[0] + st.b.at[0]) / 2, 0, (st.a.at[1] + st.b.at[1]) / 2];
      const mk = (shot) => scene({ environment: env, cast: st, actions: [[0, 'a', 'lookAt', 'b'], [0, 'b', 'lookAt', 'a']], shots: [{ t: 0, type: 'static', handheld: 0, ...shot }] });
      const az0 = T?.establishAz ?? 0;
      S.rows.push({
        label: env, sub: `tema: ${th || '—'} · luz ${T?.lighting || '(propia)'}\nspots: ${Object.keys(spots).join(', ')}${T?.stage ? `\nstage a=[${T.stage.a}] b=[${T.stage.b}]` : ''}`,
        frames: [
          { scene: mk({ subject: mid, framing: 'extremeWide', az: az0, el: 0.1 }), t: 0.3, tag: `establish az ${az0}` },
          { scene: mk({ between: ['a', 'b'], framing: 'wide', az: az0 + 0.4, el: 0.05 }), t: 0.3, tag: 'pareja (stage)' },
          { scene: mk({ subject: mid, framing: 'wide', az: az0 + Math.PI, el: 0.1 }), t: 0.3, tag: 'contraplano (az+π)' },
          { scene: mk({ subject: [cx, -2, cz], framing: 'extremeWide', az: 0, el: 1.45, dist: dMap, fov: 40 }), t: 0.3, tag: 'mapa (+x → der, +z ↓)', marks },
        ],
      });
      note('environments', env, 'environments', { row: S.rows.length }, { theme: th || null, spots, stage: T?.stage || null, establishAz: az0 });
    }
  }
  const b64 = await page.evaluate((s) => window.atlasSheet(s), S);
  writeFileSync(`${OUT}/${S.file}.jpg`, Buffer.from(b64, 'base64'));
  console.log(`atlas/${S.file}.jpg  (${S.rows.length} filas)`);
  await page.close();
}
await browser.close();

// ───────────────────────────── catalog + guides ─────────────────────────────
// --only redraws some sheets and keeps the rest of the catalog as it was (it still describes the sheets on disk)
const OLD = ONLY && existsSync(`${OUT}/catalog.json`) ? JSON.parse(readFileSync(`${OUT}/catalog.json`, 'utf8')) : null;
if (OLD) {
  const drawn = new Set(SHEETS.map((s) => `atlas/${s.file}.jpg`));
  const fresh = Object.entries(catalog.entries).filter(([, e]) => Object.values(e).some((x) => drawn.has(x.sheet)));
  catalog.entries = { ...OLD.entries, ...Object.fromEntries(fresh) };
}
if (!ONLY || OLD) {
  writeFileSync(`${OUT}/catalog.json`, JSON.stringify(catalog, null, 1));
  const files = ALL.map((s) => s.file);
  const md = [
    '# Atlas visual de la biblioteca',
    '',
    '> Generado por `node tools/atlas.mjs` a partir del código (no editar a mano). Fecha: ' + catalog.generated + '.',
    '',
    'El atlas existe para que la IA **vea** cada recurso antes de combinarlo. Antes de escribir o corregir un guion de beats:',
    '',
    '1. Abre (Read) la hoja de la categoría que vas a usar: es una imagen con fotogramas etiquetados con el **id exacto**.',
    '2. Busca el id en `atlas/catalog.json` → hoja, fila/columna, duración, verbo correcto (`play` / `overlay` / `moveTo`) y descripción.',
    '3. Para combinaciones usa primero una **receta** (`src/library/recipes.js`, hoja `recipes.jpg`): son fragmentos ya verificados.',
    '4. Para colocar personajes mira el **mapa** del escenario (`environments.jpg`, 4.ª columna): los puntos rosas son los `spots`.',
    '',
    '## Hojas',
    '',
    ...files.map((f) => `- [\`${f}.jpg\`](${f}.jpg) — ${ALL.find((s) => s.file === f).title}`),
    '',
    '## Cómo leer cada hoja',
    '',
    '- **motions_*.jpg**: una fila por clip, 6 fotogramas de 0 % a 100 % de su duración. La etiqueta inferior es el tiempo desde el inicio del clip. Los gestos son `overlay` (brazos y cabeza) y se suman a cualquier cuerpo (idle, walk, run). El resto se reproduce con `play`.',
    '- **expressions.jpg / micro.jpg**: la cara asentada; las micro muestran su curva en el tiempo.',
    '- **characters.jpg**: presets y roles de tema; el id es el de `cast.preset` o del rol.',
    '- **props.jpg**: cada prop encuadrado por su caja; el tamaño real (studs) está en el catálogo.',
    '- **environments.jpg**: establecimiento con el `establishAz` del tema, plano de pareja en `stage`, contraplano y mapa cenital con spots (+x a la derecha, +z hacia abajo de la imagen = hacia la cámara de az 0).',
    '- **camera.jpg**: framings, ángulos y cada tipo de plano a 0/25/50/75/100 % de su duración.',
    '- **textures.jpg / palette.jpg**: materiales, colores, subtítulos y presets de luz.',
    '- **recipes.jpg**: combinaciones completas, fotograma a fotograma.',
    '',
    '## Reglas de combinación (resumen)',
    '',
    '- Un solo `play` a la vez (cuerpo entero); los `overlay` se apilan encima y se cortan con `stopOverlay`.',
    '- `moveTo` cancela el `play` en curso; un `play` no-loop detiene la locomoción (desacelera).',
    '- Las expresiones son independientes del cuerpo: `express` + `talk` + `micro` en cualquier momento.',
    '- `kick` siempre con `propThrow` del balón a +0.30 s (contacto del pie).',
    '- La mirada (`lookAt`) arrastra ojos → cabeza → torso; úsala antes de un `faceTo` para que el giro se lea natural.',
    '- `crashZoom` dura 0.7 s y **siempre** se corta a otro plano (dutchPush en la misma cara): si se deja correr acaba dentro del personaje (ver camera.jpg).',
    '- `whip` y `truck` sacan al sujeto de cuadro al final: córtalos antes del 75 %.',
    '- Con hierba alta (meadow, farm) evita `wormsEye` y `lowHero` en planos abiertos: la hierba tapa la cara. Usa `el` ≥ −0.15.',
    '- Un brazo levantado (wave, cheer, pointUp) sale de un `cowboy`/`medium`: usa `full` o deja que el push empiece en `full`.',
    '- Nunca pongas una cámara `follow` delante de alguien que corre: usa un plano fijo amplio que le deje cruzar el cuadro.',
    '',
    '## Recetas',
    '',
    ...Object.entries(RECIPES).flatMap(([id, R]) => [`### ${id}`, '', `${R.desc} **Cuándo:** ${R.when} Duración ${R.duration} s.${R.notes ? ' _' + R.notes + '_' : ''}`, '', '```json', JSON.stringify({ actions: R.actions, shots: R.shots, ...(R.props ? { props: R.props } : {}) }), '```', '']),
    '## Índice por id',
    '',
    ...Object.entries(catalog.entries).flatMap(([kind, ents]) => [`### ${kind}`, '', '| id | hoja | posición | nota |', '|---|---|---|---|', ...Object.entries(ents).map(([id, e]) => `| \`${id}\` | ${e.sheet.replace('atlas/', '')} | ${e.row ? 'fila ' + e.row : ''}${e.col ? ', col ' + e.col : ''} | ${String(e.desc || e.label || e.verb || '').replace(/\|/g, '/').slice(0, 110)} |`), '']),
  ].join('\n');
  writeFileSync(`${OUT}/README.md`, md);
  const html = `<!doctype html><meta charset="utf-8"><title>Atlas visual · Videos-ia-3D</title><style>body{background:#0e1117;color:#dde3ec;font:15px system-ui;margin:0;padding:24px}h1{color:#ffe14a}nav a{color:#7fd6ff;margin-right:14px}section{margin:28px 0}img{max-width:100%;border:1px solid #2a3242}</style><h1>Atlas visual de la biblioteca</h1><p>Generado desde el código con <code>node tools/atlas.mjs</code>. Índice legible por IA en <code>catalog.json</code> y <code>README.md</code>.</p><nav>${files.map((f) => `<a href="#${f}">${f}</a>`).join('')}</nav>${files.map((f) => `<section id="${f}"><h2>${ALL.find((s) => s.file === f).title}</h2><img src="${f}.jpg" loading="lazy"></section>`).join('')}`;
  writeFileSync(`${OUT}/index.html`, html);
  console.log('atlas/catalog.json, atlas/README.md, atlas/index.html');
}
