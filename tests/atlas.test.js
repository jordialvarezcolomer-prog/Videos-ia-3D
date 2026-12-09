// The visual atlas and the recipes must stay faithful to the library: every recipe only uses
// existing verbs/clips/expressions/props/shots, and the atlas catalog covers every library id.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { RECIPES } from '../src/library/recipes.js';
import { CLIPS } from '../src/library/motions.js';
import { EXPRESSIONS, MICRO } from '../src/library/expressions.js';
import { CHARACTERS } from '../src/library/characters.js';
import { SHOT_TYPES, FRAMING } from '../src/camera/CameraRig.js';
import { SURFACES } from '../src/scene/textures.js';

const CAST_VERBS = ['moveTo', 'play', 'overlay', 'stopOverlay', 'express', 'talk', 'lookAt', 'faceTo', 'setPosition', 'micro', 'blink', 'float', 'land', 'lie', 'hold', 'drop', 'ride', 'unride', 'show', 'hide'];
const SCENE_VERBS = ['fx', 'propSet', 'propThrow', 'propPath', 'propShow', 'lighting'];
const propNames = [...['src/scene/props.js', 'src/scene/props_league.js'].map((f) => readFileSync(f, 'utf8')).join('\n').matchAll(/export function (\w+)\(/g)].map((m) => m[1]);

test('recipes only use library assets and stay inside their duration', () => {
  for (const [id, R] of Object.entries(RECIPES)) {
    assert.ok(R.desc && R.when && R.duration > 0 && Array.isArray(R.shots) && R.shots.length, `${id}: incomplete`);
    for (const [t, who, verb, ...args] of R.actions) {
      assert.ok(t >= 0 && t <= R.duration, `${id}: action at ${t}s outside 0…${R.duration}`);
      if (who === null) { assert.ok(SCENE_VERBS.includes(verb), `${id}: scene verb ${verb}`); continue; }
      assert.ok(R.cast.includes(who), `${id}: slot ${who} not in cast`);
      assert.ok(CAST_VERBS.includes(verb), `${id}: verb ${verb}`);
      if (verb === 'play' || verb === 'overlay' || verb === 'stopOverlay') assert.ok(CLIPS[args[0]], `${id}: clip ${args[0]}`);
      if (verb === 'play' && args[1]?.next) assert.ok(CLIPS[args[1].next], `${id}: next clip ${args[1].next}`);
      if (verb === 'overlay') assert.equal(CLIPS[args[0]].category, 'gesture', `${id}: overlay of non-gesture ${args[0]}`);
      if (verb === 'express') assert.ok(EXPRESSIONS[args[0]], `${id}: expression ${args[0]}`);
      if (verb === 'micro') assert.ok(MICRO[args[0]], `${id}: micro ${args[0]}`);
    }
    for (const s of R.shots) {
      assert.ok(SHOT_TYPES[s.type], `${id}: shot type ${s.type}`);
      assert.ok(FRAMING[s.framing], `${id}: framing ${s.framing}`);
      assert.ok(s.t >= 0 && s.t < R.duration, `${id}: shot at ${s.t}`);
    }
    for (const p of Object.values(R.props || {})) assert.ok(propNames.includes(p.type), `${id}: prop ${p.type}`);
    // the kick rule: a kick is always followed by the ball 0.30 s later
    const kick = R.actions.find((a) => a[2] === 'play' && a[3] === 'kick');
    if (kick) assert.ok(R.actions.some((a) => a[2] === 'propThrow' && Math.abs(a[0] - kick[0] - 0.3) < 1e-6), `${id}: kick without propThrow at +0.30 s`);
  }
});

test('atlas catalog covers every library id (regenerate with node tools/atlas.mjs)', { skip: !existsSync('atlas/catalog.json') }, () => {
  const E = JSON.parse(readFileSync('atlas/catalog.json', 'utf8')).entries;
  const missing = [
    ...Object.keys(CLIPS).filter((k) => !E.motions?.[k]).map((k) => 'motion ' + k),
    ...Object.keys(EXPRESSIONS).filter((k) => !E.expressions?.[k]).map((k) => 'expression ' + k),
    ...Object.keys(MICRO).filter((k) => !E.micro?.[k]).map((k) => 'micro ' + k),
    ...Object.keys(CHARACTERS).filter((k) => !E.characters?.[k]).map((k) => 'character ' + k),
    ...propNames.filter((k) => k !== 'rbox' && !E.props?.[k]).map((k) => 'prop ' + k),
    ...Object.keys(SHOT_TYPES).filter((k) => !E.camera?.['shot:' + k]).map((k) => 'shot ' + k),
    ...SURFACES.filter((k) => !E.textures?.[k]).map((k) => 'texture ' + k),
    ...Object.keys(RECIPES).filter((k) => !E.recipes?.[k]).map((k) => 'recipe ' + k),
  ];
  assert.deepEqual(missing, [], 'atlas out of date: ' + missing.join(', '));
  for (const kind of Object.values(E)) for (const e of Object.values(kind)) assert.ok(existsSync(e.sheet), 'missing sheet ' + e.sheet);
});
