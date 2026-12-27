// Geometry audit of library sets: clipping between set pieces, ropes through buildings,
// furniture not resting on the floor, z-fighting.   node tools/audit.mjs [envName ...]
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const INTERIOR = { classroom: 0, livingRoom: 0 };
const names = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message));
await p.goto('file://' + resolve('dist/index.html') + '?render=1&w=540&h=960&dpr=1');
await p.waitForFunction(() => window.ready === true);
const list = names.length ? names : await p.evaluate(() => window.ENV_NAMES);
let bad = 0;
for (const n of list) {
  const r = await p.evaluate(([n, interior]) => window.auditEnvironment(window.buildEnvironment(n), { interior }), [n, INTERIOR[n] ?? null]);
  const c = r.overlaps.length + r.ropes.length + r.floating.length + r.zfight.length + r.signs.length + r.cuts.length; bad += c;
  console.log(`\n${n}: ${r.overlaps.length} overlaps, ${r.ropes.length} ropes through solids, ${r.floating.length} floating, ${r.zfight.length} z-fight, ${r.signs.length} loose signs, ${r.cuts.length} open rims`);
  for (const k of ['overlaps', 'ropes', 'floating', 'zfight', 'signs', 'cuts']) for (const x of r[k]) console.log('  ' + k + ' ' + JSON.stringify(x));
}
await b.close();
process.exit(bad ? 1 : 0);
