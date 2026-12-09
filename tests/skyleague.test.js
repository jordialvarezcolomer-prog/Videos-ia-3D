import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, playerSpec, keeperSpec } from '../src/library/kits.js';
import { THEMES } from '../src/brain/themes.js';
import { ENV_SPOTS } from '../src/brain/compiler.js';
import { fieldCityLayout, FIELD } from '../src/scene/skyleague_layout.js';
import { RECIPES } from '../src/library/recipes.js';

test('every national team has real colours, a kit with numbers and a keeper kit that differs', () => {
  assert.equal(Object.keys(TEAMS).length, 11);   // 7 country districts + the guest stars' teams (Spain, France, Portugal, Norway)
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

test('the hook is a city made only of football fields: dozens of roofs, none overlapping, terraces that connect', () => {
  const { cells, mega } = fieldCityLayout(); assert.ok(cells.length >= 40, 'dozens of fields');
  for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
    const a = cells[i], b = cells[j], dx = Math.abs(a.x - b.x), dz = Math.abs(a.z - b.z);
    assert.ok(dx > FIELD.pod[0] + 4 || dz > FIELD.pod[1] + 4, `podiums ${i} and ${j} overlap`);
    if (Math.abs(a.ix - b.ix) + Math.abs(a.iz - b.iz) === 1) assert.ok(Math.abs(a.h - b.h) <= 16, 'neighbouring roofs differ by ≤ 16 studs (walkways must be walkable)');
  }
  for (const c of cells) assert.ok(Math.hypot(c.x - mega.x, c.z - mega.z) > mega.r + 40, 'nothing inside the colossal stadium');
});

test('iconic players wear their surname and number on the back, everybody else the country', () => {
  assert.equal(playerSpec('argentina', 10).kit.name, 'MESSI');
  assert.equal(playerSpec('france', 9).kit.name, 'MBAPPÉ');
  assert.equal(playerSpec('norway', 9).kit.name, 'HAALAND');
  assert.equal(playerSpec('japan', 11).kit.name, 'JAPAN');
  for (const [t, n] of [['spain', 19], ['spain', 8], ['portugal', 7], ['england', 5], ['brazil', 7]]) assert.ok(playerSpec(t, n).kit.name.length > 3);
});

test('sky recipes only use verbs that exist', () => {
  for (const id of ['ballFallsOffEdge', 'ballComesBack', 'keeperSleeps', 'penaltyDuel', 'teamCelebrate']) assert.ok(RECIPES[id], id);
});
