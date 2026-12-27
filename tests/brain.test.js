// The brain must turn ANY idea into a scene that only uses library assets and follows the measured style.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ideaToScene, parseIdea, compile, validate, emphasize } from '../src/brain/compiler.js';
import { detectTheme, detectRole, THEMES } from '../src/brain/themes.js';
import { detectEmotion, detectActions } from '../src/brain/lexicon.js';
import { checkMoves, planMoves } from '../src/camera/moves.js';
import { STYLE } from '../src/brain/style.js';

const IDEAS = {
  football: 'Hoy jugamos la final del mundial. El portero estaba muy nervioso. Leo corrió hacia la portería y chutó el balón. ¡GOL! Ganamos la copa!',
  farm: 'Mi abuelo es granjero y tiene un tractor enorme. Un día plantamos semillas en el huerto. ¿Qué pasó? ¡Las gallinas se lo comieron todo!',
  city: 'I was walking down the street in the city. Suddenly a car stopped. I waved hello! My friend was sad again.',
  school: 'En clase el profe escribió un examen en la pizarra. Me puse muy nervioso. ¡Saqué un diez! Estaba tan feliz.',
  home: 'Mi abuela me espera en el sofá de casa. Te quiero mucho, abuela. Ella se rió muchísimo.',
  meadow: 'Fuimos de excursión al prado. De repente el suelo empezó a temblar!! Corrimos muy rápido.',
  unknown: 'Un astronauta encuentra un gato en la luna y bailan juntos.',
};

test('theme detection maps topics onto library worlds (unknown → meadow)', () => {
  assert.equal(detectTheme(IDEAS.football), 'football');
  assert.equal(detectTheme(IDEAS.farm), 'farm');
  assert.equal(detectTheme(IDEAS.city), 'city');
  assert.equal(detectTheme(IDEAS.school), 'school');
  assert.equal(detectTheme(IDEAS.home), 'home');
  assert.equal(detectTheme(IDEAS.unknown), 'meadow');
});

test('every idea compiles to a library-faithful scene (no unknown clip/expression/env/prop/shot)', () => {
  for (const [name, idea] of Object.entries(IDEAS)) {
    const { scene, report } = ideaToScene(idea);
    assert.ok(report.ok, `${name}: ${report.errors.join('; ')}`);
    assert.ok(scene.captions.length > 5, `${name}: captions`);
    assert.ok(scene.duration > 4 && scene.duration < 60, `${name}: duration ${scene.duration}`);
  }
});

test('camera grammar: five moves, 1.0–1.5 s per shot, never the same twice in a row, face rule', () => {
  for (const [name, idea] of Object.entries(IDEAS)) {
    const { scene, report } = ideaToScene(idea);
    assert.deepEqual(checkMoves(scene.shots, scene.duration), [], name);
    assert.ok(report.stats.meanShot >= 1 && report.stats.meanShot <= 1.5, `${name}: mean shot ${report.stats.meanShot}`);
    assert.ok(Object.keys(report.stats.moves).length >= 3, `${name}: only ${Object.keys(report.stats.moves)}`);
    for (const s of scene.shots) if (typeof s.subject === 'string' && s.relative) assert.ok(Math.abs(s.az) <= 1.0, `${name}: face hidden by az ${s.az}`);
    assert.deepEqual(planMoves(scene.shots, scene.duration).map((s) => [s.t, s.type]), scene.shots.map((s) => [s.t, s.type]), `${name}: the Director must film the plan as written`);
  }
});

test('football: a kick launches the ball after contact and the keeper stands in the goal', () => {
  const { scene } = ideaToScene(IDEAS.football);
  const kick = scene.actions.find((a) => a[2] === 'play' && a[3] === 'kick');
  const thr = scene.actions.find((a) => a[2] === 'propThrow');
  assert.ok(kick && thr, 'kick + ball throw');
  assert.ok(Math.abs(thr[0] - kick[0] - 0.3) < 0.02, 'ball leaves the foot at the clip contact frame (0.30 s)');
  const keeper = Object.values(scene.cast).find((c) => c.spec.id && scene.brain.sheet.cast[c.spec.id]?.role === 'keeper');
  assert.ok(keeper && keeper.at[0] > 27, 'keeper placed in the goal');
});

test('lexicon: short stems match whole words only; roles do not collide with places', () => {
  assert.equal(detectActions('Siempre estoy aquí', 'meadow').length, 0, '"si" must not match "siempre"');
  assert.deepEqual(detectActions('Sí, vale', 'meadow').map((a) => a.id), ['nod']);
  assert.notEqual(detectRole('corrió hacia la portería'), 'keeper');
  assert.equal(detectRole('el portero saltó'), 'keeper');
  assert.equal(detectEmotion('Estaba muy triste'), 'sad');
  assert.equal(detectEmotion('un tractor enorme.'), 'surprise', 'calm description is wonder, not shock');
  assert.equal(detectEmotion('¡Algo ENORME se movía!'), 'shock');
});

test('narration: the narrator talks; a described character acts without lip-flap', () => {
  const sheet = parseIdea(IDEAS.football);
  const keeperBeat = sheet.beats.find((b) => /portero/.test(b.say));
  assert.equal(keeperBeat.talk, false);
  const scene = compile(sheet);
  const tk = scene.actions.filter((a) => a[1] === keeperBeat.who && a[2] === 'talk');
  assert.equal(tk.length, 0);
});

test('captions: emphasis marks at most ~40 % of the words', () => {
  const e = emphasize('Hoy jugamos la final del mundial y ganamos la copa más increíble');
  const n = e.split(' ').length, k = e.split(' ').filter((w) => w.startsWith('*')).length;
  assert.ok(k >= 1 && k <= Math.ceil(n * 0.4) + 1);
});

test('a hand-written beat sheet compiles exactly as specified', () => {
  const sheet = { title: 'Cosecha', theme: 'farm', cast: { a: { role: 'farmer' }, b: { role: 'farmKid' } },
    beats: [{ who: 'a', say: 'Hoy toca cavar.', emotion: 'determined', actions: ['dig'] }, { who: 'b', say: '¡Qué cansado estoy!', emotion: 'sleepy', actions: [] }] };
  const scene = compile(sheet);
  assert.ok(validate(scene).ok);
  assert.ok(scene.actions.some((a) => a[1] === 'a' && a[2] === 'play' && a[3] === 'dig'));
  assert.ok(scene.actions.some((a) => a[1] === 'b' && a[2] === 'express' && a[3] === 'sleepy'));
  assert.ok(THEMES.farm.environment === scene.environment);
});
