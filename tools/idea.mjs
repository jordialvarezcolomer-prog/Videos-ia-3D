#!/usr/bin/env node
// THE BRAIN, from the command line.
//
//   node tools/idea.mjs "Hoy jugamos la final. Leo chutó el balón. ¡GOL!"      idea in any language
//   node tools/idea.mjs ideas/final.beats.json                               hand-edited beat sheet
//   options: --theme football|farm|city|school|home|fantasy|sky|meadow   force the world
//            --title "…"   --render (MP4 via tools/render.mjs)   --sheet (contact sheet of key frames)
//
// Writes ideas/<slug>.beats.json (editable), ideas/<slug>.scene.json (Director script) and prints the
// validation report. Nothing outside the library can come out of it: validate() rejects it.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseIdea, compile, validate } from '../src/brain/compiler.js';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const input = args.find((a, i) => !a.startsWith('--') && !(i > 0 && ['--theme', '--title'].includes(args[i - 1])));
if (!input) { console.error('usage: node tools/idea.mjs "<idea>" | <file.beats.json> [--theme x] [--title t] [--render] [--sheet]'); process.exit(1); }

const sheet = input.endsWith('.json') && existsSync(input)
  ? JSON.parse(readFileSync(input, 'utf8'))
  : parseIdea(input, { theme: opt('theme'), title: opt('title') });
const scene = compile(sheet);
const report = validate(scene);

const slug = scene.id.replace(/^idea_/, '') || 'idea';
mkdirSync('ideas', { recursive: true });
const beatsFile = `ideas/${slug}.beats.json`, sceneFile = `ideas/${slug}.scene.json`;
if (!input.endsWith('.json')) writeFileSync(beatsFile, JSON.stringify(sheet, null, 2));
writeFileSync(sceneFile, JSON.stringify(scene, null, 1));

console.log(`🧠 ${sheet.title}`);
console.log(`   tema ${sheet.theme} → escenario ${scene.environment} (${scene.lighting}) · ${scene.duration}s`);
console.log(`   reparto: ${Object.entries(sheet.cast).map(([k, c]) => `${k}=${c.role}${c.name ? ' "' + c.name + '"' : ''}`).join(', ')}`);
sheet.beats.forEach((b, i) => console.log(`   ${String(i + 1).padStart(2)} [${b.who}] ${b.emotion.padEnd(10)} ${(b.actions || []).join('+').padEnd(14)} ${b.say}`));
console.log(`   planos ${report.stats.shots} · media ${report.stats.meanShot}s (regla 1.0–1.5) · ${Object.entries(report.stats.moves).map(([k, n]) => `${n} ${k}`).join(', ')}`);
for (const e of report.errors) console.log('   ✖', e);
for (const w of report.warnings) console.log('   ⚠', w);
if (report.ok && !report.warnings.length) console.log('   ✔ fiel a la biblioteca y al estilo');
console.log(`   → ${!input.endsWith('.json') ? beatsFile + ' (edítalo y vuelve a compilar), ' : ''}${sceneFile}`);
if (!report.ok) process.exit(2);

if (args.includes('--render') || args.includes('--sheet')) {
  if (!existsSync('dist/index.html')) execFileSync('node', ['tools/build.mjs'], { stdio: 'inherit' });
}
if (args.includes('--render')) execFileSync('node', ['tools/render.mjs', sceneFile], { stdio: 'inherit' });
if (args.includes('--sheet')) execFileSync('node', ['tools/contact-sheet.mjs', sceneFile], { stdio: 'inherit' });
