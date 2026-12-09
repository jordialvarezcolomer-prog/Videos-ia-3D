import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, playerSpec, keeperSpec } from '../src/library/kits.js';
import { THEMES } from '../src/brain/themes.js';
import { ENV_SPOTS } from '../src/brain/compiler.js';
import { hookLayout } from '../src/scene/skyleague_layout.js';
import { RECIPES } from '../src/library/recipes.js';

test('every national team has real colours, a kit with numbers and a keeper kit that differs', () => {
  assert.equal(Object.keys(TEAMS).length, 7);
  for (const [id, T] of Object.entries(TEAMS)) {
    const p = playerSpec(id, 9), k = keeperSpec(id);
    assert.equal(p.kit.number, 9); assert.equal(p.colors.shirt, T.shirt); assert.notEqual(k.colors.shirt, T.shirt, id + ': the keeper must not wear the outfield shirt');
    assert.ok(T.flag.length >= 2 && T.nick);
  }
});

test('sky themes point at registered environments with spots, and every role is a valid spec', () => {
  for (const [id, t] of Object.entries(THEMES)) {
    if (!id.startsWith('sky') || id === 'sky') continue;
    assert.ok(ENV_SPOTS[t.environment], id + ': ENV_SPOTS for ' + t.environment);
    for (const r of Object.values(t.roles)) assert.ok(r.colors && r.colors.shirt != null);
  }
});

test('the hook city has 32 pitches, all distinct and in the sky', () => {
  const L = hookLayout(); assert.equal(L.length, 32);
  const near = L.some((a, i) => L.some((b, j) => i < j && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 30));
  assert.equal(near, false, 'no two pitches closer than 30 studs');
});

test('sky recipes only use verbs that exist', () => {
  for (const id of ['ballFallsOffEdge', 'ballComesBack', 'keeperSleeps', 'penaltyDuel', 'teamCelebrate']) assert.ok(RECIPES[id], id);
});
