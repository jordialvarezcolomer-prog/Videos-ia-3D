/**
 * BRAIN COMPILER – idea → beat sheet → scene script (Director format).
 * ---------------------------------------------------------------------------
 *  parseIdea(text, opts)  free text (es/en/ca) → BEAT SHEET (editable JSON)
 *  compile(sheet)         beat sheet → scene script that follows STYLE exactly
 *  validate(scene)        library-faithfulness + style checks (errors / warnings)
 *  ideaToScene(text)      the three in one
 *
 * BEAT SHEET (write it by hand for full control – every field optional except beats):
 * {
 *   title, theme: 'football'|'farm'|'city'|'school'|'home'|'fantasy'|'sky'|'meadow',
 *   cast: { key: { role, name? } },               // role → outfit (themes.js)
 *   beats: [{
 *     who: castKey, to?: castKey|'camera',        // speaker, who they talk to
 *     say: 'caption text, *emphasis* auto',       // narration line (captions + lip flap)
 *     emotion: <expressions.js id>,               // face + body accent
 *     actions: [<lexicon action id>],             // kick, run, walk, jump, wave, plant…
 *     place?: <theme place / spot>, everyone?: bool,  // where a move goes, who moves
 *   }]
 * }
 * Everything the compiler emits is a library id (clips, expressions, micro-expressions,
 * environments, props, shot types, framings, easing presets) – validate() proves it.
 */
import { STYLE } from './style.js';
import { THEMES, detectTheme, roleSpec, detectRole } from './themes.js';
import { norm, detectEmotion, detectActions, isPlural, isFirstPerson, ACTION_WORDS, EMOTION_WORDS, EMOTION_BODY, LISTENER_REACTION } from './lexicon.js';
import { Captions } from '../fx/Captions.js';

/** spot coordinates of each environment (mirrors scene/environments.js `spots`; kept in sync by tests) */
export const ENV_SPOTS = {
  soccerField: { center: [0, 0], kickoff: [0, 0], left: [-3.5, 1], right: [3.5, 0], penaltyR: [19, 0], penaltyL: [-19, 0], goalR: [27, 0], goalL: [-27, 0], keeperR: [28.6, 0], keeperL: [-28.6, 0], wingL: [-8, 8], wingR: [8, 8], bench: [-6, 14] },
  ...Object.fromEntries(['skyBrazil', 'skyJapan', 'skyItaly', 'skyEngland', 'skyArgentina', 'skyNetherlands', 'skyEgypt', 'skyFinal'].map((k) => [k, { center: [0, 0], kickoff: [0, 0], left: [-3.5, 1], right: [3.5, 0], penaltyR: [19, 0], penaltyL: [-19, 0], goalR: [27, 0], goalL: [-27, 0], keeperR: [28.6, 0], keeperL: [-28.6, 0], wingL: [-8, 8], wingR: [8, 8], bench: [-6, 14], edge: [0, 21], edgeR: [29, 20], stand: [0, -22] }])),
  skyLeague: { center: [0, 0], tower: [0, -150] },
  farm: { center: [0, 0], left: [-3.5, 0.5], right: [3.5, 0], field: [2, -7.5], path: [-6, -2], barnDoor: [-18, -22], tractor: [15, -9], hay: [-9, -8], fence: [10, -3.5] },
  city: { walkStart: [11, 20], walkEnd: [11, -10], sidewalkR: [11, 4], sidewalkL: [-11, 4], roadCenter: [0, 0], plaza: [0, -84] },
  classroom: { front: [0, -8], board: [0, -10] },
  livingRoom: { sofa: [0.6, -8.7], sofaR: [2.5, -8.7], rug: [0, 3], door: [12, 8] },
  treeVillage: {},
  skyIslands: {},
  meadow: { center: [0, 0], left: [-3.5, 0.5], right: [3.5, 0], back: [0, -12], treeL: [-12, -14], farL: [-20, -20], farR: [18, -16] },
  studio: { center: [0, 0], left: [-4, 0], right: [4, 0], back: [0, -8], front: [0, 6] },
};
/** where a "run"/"walk" goes when the idea names no place (relative offsets from the stage, away from camera) */
const DEFAULT_TRAVEL = { run: [[-9, -12], [-4, -14]], walk: [[-4, -6], [1, -7]] };
const SPEED = { walk: 4.8, run: 14 };

const r2 = (v) => Math.round(v * 100) / 100;
const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

// ════════════════════════════════════ PARSE ════════════════════════════════════
export function parseIdea(text, { theme, title } = {}) {
  const th = theme || detectTheme(text);
  const T = THEMES[th];
  // sentences (keep their punctuation), dialogue lines in quotes/dashes become their own beats
  const sentences = text.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*["»”]?/g)?.map((s) => s.trim()).filter((s) => s.length > 1) || [text];
  // cast: 'a' is always the narrator/protagonist (theme default unless the idea says "soy <rol>"),
  // then the roles the idea mentions, completed with the theme's default cast
  const roles = [];
  const mine = /\b(soy|i am|i'm|sóc|soc)\b/i.test(sentences[0]) ? detectRole(sentences[0]) : null;
  roles.push(mine && roleSpec(th, mine) ? mine : T.cast[0]);
  for (const s of sentences) { const r = detectRole(s); if (r && !roles.includes(r) && roleSpec(th, r)) roles.push(r); }
  for (const r of T.cast) if (roles.length < 2 && !roles.includes(r)) roles.push(r);
  const cast = {};
  const keys = roles.slice(0, 3).map((r, i) => { const k = (i === 0 ? 'a' : i === 1 ? 'b' : 'c'); cast[k] = { role: r }; return k; });
  // proper names: capitalised words that are not common sentence starters; the first names the narrator
  const STOP = new Set(['hoy', 'el', 'la', 'los', 'las', 'un', 'una', 'al', 'mi', 'mis', 'yo', 'pero', 'y', 'de', 'en', 'que', 'qué', 'cuando', 'luego', 'entonces', 'después', 'despues', 'ayer', 'mañana', 'manana', 'todos', 'nadie', 'nosotros', 'the', 'a', 'an', 'my', 'we', 'i', 'then', 'today', 'one', 'but', 'and', 'when', 'avui', 'ahir', 'els', 'les', 'llavors', 'aquí', 'aqui', 'ahí', 'ahi', 'allí', 'alli', 'este', 'esta', 'eso', 'esto', 'había', 'habia', 'era', 'fue', 'por', 'para', 'con', 'sin', 'no', 'si', 'sí', 'oh', 'wow', 'gol', 'gracias', 'hola', 'adiós', 'adios', 'vamos']);
  const vocab = [...Object.values(EMOTION_WORDS).flat(), ...ACTION_WORDS.flatMap((x) => x.stems), ...T.keywords].filter((w) => w.length >= 4);
  const looksLikeName = (w) => { const n = norm(w); return !STOP.has(w.toLowerCase()) && !/(mos|aba|aban|ron|ndo|ste|ia)$/.test(n) && !vocab.some((v) => n.startsWith(v)); };
  const names = [...new Set((text.match(/[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}/g) || []).filter(looksLikeName))];
  names.slice(0, keys.length).forEach((n, i) => { cast[keys[i]].name = n; });

  let lastSpeaker = 'a';
  const beats = sentences.map((s, i) => {
    const role = detectRole(s);
    const named = Object.entries(cast).find(([, c]) => c.name && s.includes(c.name));
    const quoted = /^["«“\-—]/.test(s);
    let who = 'a';
    if (quoted) who = i === 0 ? 'a' : (lastSpeaker === 'a' ? 'b' : 'a');
    else if (named) who = named[0];                      // a proper name beats a role word
    else if (role) who = Object.entries(cast).find(([, c]) => c.role === role)?.[0] || 'a';
    lastSpeaker = who;
    const acts = detectActions(s, th).map((a) => a.id);
    const talks = quoted || (who === 'a' && (isFirstPerson(s) || i === 0)) || who === 'a';
    const n = norm(s);
    const place = Object.keys(T.places || {}).find((p) => n.includes(p));
    return { who, say: s.replace(/^["«“\-—]\s*|["»”]$/g, ''), emotion: detectEmotion(s), actions: acts, ...(talks ? {} : { talk: false }), ...(place ? { place } : {}), ...(isPlural(s) ? { everyone: true } : {}) };
  });
  return { title: title || sentences[0].slice(0, 60), theme: th, cast, beats };
}

// ═══════════════════════════════════ COMPILE ═══════════════════════════════════
const ACTION = Object.fromEntries(ACTION_WORDS.map((a) => [a.id, a]));
const STEMS = [...Object.values(EMOTION_WORDS).flat(), ...ACTION_WORDS.flatMap((a) => a.stems)].filter((s) => s.length >= 4 && !s.includes(' '));

/** caption emphasis (*word): emotional/action vocabulary, long words, exclamations – at most ~40 % of words */
export function emphasize(say) {
  const words = say.replace(/\*/g, '').split(/\s+/).filter(Boolean);
  let budget = Math.max(1, Math.round(words.length * 0.4));
  return words.map((w) => {
    const n = norm(w).replace(/[^a-z0-9ñ]/g, '');
    const hot = STEMS.some((s) => n.startsWith(s)) || n.length >= STYLE.captions.emphasisMinLength || /!$/.test(w);
    if (hot && budget > 0) { budget--; return '*' + w; }
    return w;
  }).join(' ');
}

export function compile(sheet) {
  const theme = THEMES[sheet.theme] ? sheet.theme : 'meadow';
  const T = THEMES[theme], P = STYLE.pacing, CAM = STYLE.camera, F = STYLE.framing;
  const spots = ENV_SPOTS[T.environment] || {};
  const spotXZ = (p) => (Array.isArray(p) ? p : spots[p] || spots[T.places?.[p]] || null);

  // ── cast & staging: side by side, each cheated 3/4 toward the camera (+Z) and the partner
  const castKeys = Object.keys(sheet.cast || {}).length ? Object.keys(sheet.cast) : ['a', 'b'];
  const castDef = sheet.cast || { a: { role: T.cast[0] }, b: { role: T.cast[1] } };
  const stagePts = [T.stage.a, T.stage.b, [T.stage.a[0] - 3, T.stage.a[1] + 2.5]];
  const pos = {}, cast = {};
  const cheat = (k, at) => { // heading: toward a point 60 % of the way to the partner, 5 studs toward camera
    const other = castKeys.find((o) => o !== k);
    const p = other ? pos[other] : [at[0], at[1] + 5];
    const c = [at[0] + (p[0] - at[0]) * 0.6, at[1] + (p[1] - at[1]) * 0.6 + 5];
    return [r2(c[0]), 0, r2(c[1])];
  };
  let si = 0;
  castKeys.forEach((k) => { const rs = T.roleSpots?.[castDef[k]?.role]; pos[k] = rs ? rs.slice() : (stagePts[si++] || [si * 3, 0]); });
  castKeys.forEach((k, i) => {
    const def = castDef[k] || {};
    const spec = roleSpec(theme, def.role) || roleSpec(theme, T.cast[i % T.cast.length]);
    const c = cheat(k, pos[k]);
    const h = Math.atan2(c[0] - pos[k][0], c[2] - pos[k][1]);
    cast[k] = { spec: { ...spec, name: def.name || spec.name, id: k }, at: [pos[k][0], pos[k][1], r2(h)], ...(i === 1 && /joy|happy/.test(sheet.beats?.[0]?.emotion || '') ? { idle: 'idleBouncy' } : {}) };
  });

  const actions = [], shots = [], captions = [];
  const A = (t, ...rest) => actions.push([r2(Math.max(0, t)), ...rest]);
  const props = JSON.parse(JSON.stringify(T.props || {}));
  let t = P.startAt, pushCount = 0, shotCount = 0, revSide = 1;

  /** shot helpers – character shots use RELATIVE azimuth so the face is always readable */
  const shot = (start, spec) => {
    if (spec.type === 'push' && typeof spec.subject === 'string' && shotCount % 6 === 5) spec = { ...spec, type: 'pull', push: -0.16 };
    shots.push({ t: r2(start), trim: CAM.trim, ...spec }); shotCount++; if (spec.type === 'push' || spec.type === 'dutchPush') pushCount++;
  };
  const pushAmt = (k) => r2(CAM.push[0] + (CAM.push[1] - CAM.push[0]) * k);
  const pairAz = () => { // world azimuth ⟂ to the line between the first two cast members, camera side (+Z)
    const [p, q] = [pos[castKeys[0]], pos[castKeys[1]] || [pos[castKeys[0]][0] + 3, pos[castKeys[0]][1]]];
    let n = [-(q[1] - p[1]), q[0] - p[0]]; if (n[1] < 0) n = [-n[0], -n[1]];
    return r2(Math.atan2(n[0], n[1]));
  };
  const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const heading = {}; // last commanded facing per cast member (cheat or faceTo)
  castKeys.forEach((k) => { heading[k] = cast[k].at[2]; });
  /** relative azimuth that puts the camera on the side the character is LOOKING (toward `other`): 3/4 face, never the back of the head */
  const azToward = (k, other, base = 0.3) => {
    if (!other || !pos[other]) return r2(base);
    const aL = Math.atan2(pos[other][0] - pos[k][0], pos[other][1] - pos[k][1]);
    const rel = wrap(aL - heading[k]);
    return r2(Math.max(-CAM.faceAz, Math.min(CAM.faceAz, rel * 0.6)));
  };
  const pairDist = () => (castKeys.length < 2 ? 0 : Math.hypot(pos[castKeys[0]][0] - pos[castKeys[1]][0], pos[castKeys[0]][1] - pos[castKeys[1]][1]));
  /** fill [a,b) with shots of ≤ shotMax alternating speaker / listener / two-shot (shot–reverse-shot) */
  const coverage = (a, b, speaker, listener, emotion) => {
    let s = a;
    const prev = shots[shots.length - 1];
    let n = prev && prev.subject === speaker && prev.framing === F.dialogue ? 2 : 0; // never the same shot twice in a row
    while (b - s > 0.05) {
      let d = Math.min(b - s, n === 0 ? STYLE.pacing.shotMax : STYLE.pacing.shotMean + 0.3);
      if (b - (s + d) < STYLE.pacing.shotMin) d = b - s; // never leave a sliver
      const kind = n % 3;
      if (kind === 0 || (kind === 2 && pairDist() > 9)) shot(s, { type: emotion === 'sad' ? 'pull' : 'push', subject: speaker, framing: kind === 2 ? 'full' : emotion === 'sad' ? F.emotional : F.dialogue, az: azToward(speaker, listener), relative: true, el: emotion === 'sad' ? CAM.el.high : CAM.el.neutral, push: emotion === 'sad' ? -0.18 : pushAmt(0.4) });
      else if (kind === 1 && listener) shot(s, { type: 'push', subject: listener, framing: F.listen, az: azToward(listener, speaker), relative: true, el: CAM.el.neutral, push: pushAmt(0.2) });
      else shot(s, { type: shotCount % 7 === 3 ? 'pull' : 'push', between: castKeys.slice(0, 2), framing: 'full', az: pairAz(), el: 0.06, push: shotCount % 7 === 3 ? -0.15 : pushAmt(0.3) });
      s += d; n++; revSide = -revSide;
    }
  };

  const beats = sheet.beats || [];
  beats.forEach((b, i) => {
    const speaker = castDef[b.who] ? b.who : castKeys[0];
    const listener = castKeys.find((k) => k !== speaker) || null;
    const emotion = b.emotion || 'neutral';
    const acts = (b.actions || []).map((id) => ACTION[id]).filter(Boolean);
    const move = acts.find((x) => x.move), play = acts.find((x) => x.play), over = acts.find((x) => x.overlay && x !== play);
    const talks = b.talk !== false;
    const say = b.say ? emphasize(b.say) : '';
    const caps = say ? Captions.fromText(say, t, P.wordsPerSecond) : [];
    captions.push(...caps);
    const speechEnd = caps.length ? caps[caps.length - 1].t + 0.45 : t + 0.6;
    let end = Math.max(speechEnd, t + P.minBeat);
    // a speaker addresses the camera (narrator, as in the references) on the first beat or when the listener is far
    const far = listener && Math.hypot(pos[speaker][0] - pos[listener][0], pos[speaker][1] - pos[listener][1]) > 7.5;
    const lookTarget = !talks ? null : (b.to === 'camera' || i === 0 || far) ? 'camera' : (b.to && castDef[b.to] ? b.to : listener);

    // ── performance: face leads the line by 2 frames; only a speaking character flaps the jaw
    A(t - 0.07, speaker, 'express', emotion);
    A(t, speaker, 'lookAt', lookTarget); // null = look ahead: the body is cheated to camera, so the face reads
    if (caps.length && talks) A(t + 0.03, speaker, 'talk', r2(speechEnd - t - 0.3), emotion === 'shock' || emotion === 'fear' ? 1.3 : 1);
    if (listener && talks) {
      A(t + 0.12, listener, 'lookAt', speaker);
      const re = LISTENER_REACTION[emotion] || LISTENER_REACTION.neutral;
      const rt = t + Math.min(0.9, (speechEnd - t) * 0.45);
      if (re.micro) A(rt, listener, 'micro', re.micro);
      if (re.expr) A(rt + 0.1, listener, 'express', re.expr, 0.8);
      if (re.overlay) A(rt + 0.2, listener, 'overlay', re.overlay);
    }
    const body = play || (!over && !move ? EMOTION_BODY[emotion] : null);
    let kind = ['shock', 'surprise', 'fear'].includes(emotion) ? 'reaction' : emotion === 'sad' ? 'sad' : emotion === 'joy' ? 'joy' : 'dialogue';
    const isKick = play?.special === 'kick' && !!props.ball;
    const isWork = !!play && ['plant', 'dig'].includes(play.play);

    // ── actions, in story order: 1) travel  2) full-body action  3) gesture
    let travel = null, kick = null, cursor = t + 0.2;
    const moveStyle = move?.move || (isWork && spotXZ(b.place) ? 'walk' : null);
    if (moveStyle) {
      const movers = b.everyone && !isKick ? castKeys : [speaker];
      let dest = spotXZ(b.place);
      if (isKick) { // approach run toward the goal, stopping ~10 studs short so the kick reads in front of it
        const g = T.ballTarget, p = pos[speaker], dx = g[0] - p[0], dz = (g[2] ?? g[1]) - p[1], L = Math.hypot(dx, dz), run = Math.max(0, Math.min(7, L - 10));
        dest = [p[0] + (dx / L) * run, p[1] + (dz / L) * run];
      }
      let longest = 0;
      movers.forEach((k, j) => {
        const base = dest ? [dest[0] + (j - (movers.length - 1) / 2) * 2.4, dest[1] + j * 0.8] : [pos[k][0] + DEFAULT_TRAVEL[moveStyle][j % 2][0], pos[k][1] + DEFAULT_TRAVEL[moveStyle][j % 2][1]];
        const d = Math.hypot(base[0] - pos[k][0], base[1] - pos[k][1]);
        const dur = d / SPEED[moveStyle] + (moveStyle === 'run' ? 0.9 : 0.7);
        A(cursor + j * 0.15, k, 'lookAt', null);
        A(cursor + j * 0.15, k, 'moveTo', [[r2(base[0]), r2(base[1])]], { style: moveStyle });
        if (moveStyle === 'run' && emotion === 'fear') A(cursor + j * 0.15, k, 'overlay', 'panicArms', { hold: r2(dur * 0.8) });
        longest = Math.max(longest, dur + j * 0.15);
        travel = travel || { mover: k, from: pos[k].slice(), to: base, start: cursor, dur };
        pos[k] = base;
      });
      const arrive = cursor + longest;
      if (!isKick) movers.forEach((k) => { const c = cheat(k, pos[k]); heading[k] = Math.atan2(c[0] - pos[k][0], c[2] - pos[k][1]); A(arrive + 0.05, k, 'faceTo', c); if (listener) A(arrive + 0.1, k, 'lookAt', castKeys.find((o) => o !== k)); });
      end = Math.max(end, arrive + 0.5);
      cursor = arrive + 0.1;
      kind = 'travel';
    }
    if (isKick) {
      const goal = T.ballTarget || [32, 0, 0];
      const p = pos[speaker], g = [goal[0], goal[2] ?? goal[1]];
      const dx = g[0] - p[0], dz = g[1] - p[1], L = Math.hypot(dx, dz);
      const ball = [r2(p[0] + (dx / L) * 1.35), r2(p[1] + (dz / L) * 1.35)]; // at the end of the swing arc (leg 2 studs × sin 1.15 rad ≈ 1.6)
      const t0 = cursor - 0.2;
      A(t0, speaker, 'lookAt', null);
      A(t0, speaker, 'faceTo', [goal[0], 0, g[1]]);
      A(travel ? travel.start : t0, null, 'propSet', 'ball', ball);
      const tk = t0 + (travel ? 0.28 : 0.45), contact = tk + 0.3, flight = 0.8, land = contact + flight; // after a run-up the kick flows straight out of the deceleration
      A(tk, speaker, 'play', 'kick');
      A(contact, null, 'propThrow', 'ball', [goal[0], g[1]], { duration: flight, height: 2.2, bounces: 1, roll: 0.6 });
      const keeper = castKeys.find((k) => k !== speaker && castDef[k]?.role === 'keeper');
      if (keeper) { // the keeper reads the shot late: dive (jump) after contact, then the goal lands → sad
        A(contact + 0.12, keeper, 'express', 'shock'); A(contact + 0.1, keeper, 'lookAt', [goal[0], 1.5, g[1]]);
        A(contact + 0.18, keeper, 'play', 'jump');
        A(land + 0.4, keeper, 'express', 'sad'); A(land + 0.5, keeper, 'play', 'reactSad');
      }
      for (const k of castKeys) if (k !== keeper) { A(land + 0.15, k, 'lookAt', null); A(land + 0.15, k, 'faceTo', cheat(k, pos[k])); A(land + 0.2, k, 'express', 'joy'); }
      A(land + 0.25, speaker, 'overlay', 'cheer');
      const mate = castKeys.find((k) => k !== speaker && k !== keeper);
      if (mate) A(land + 0.35, mate, 'play', 'jump');
      kick = { t0, tk, contact, land, goal: [g[0] - 3, 0, g[1]] };
      end = Math.max(end, land + 1.6);
      kind = 'kick';
    } else if (body?.play) {
      const who = b.everyone && (isWork || body.play === 'jump') ? castKeys : [speaker];
      const start = cursor - 0.2 + (body.play.startsWith('react') ? 0 : 0.15);
      who.forEach((k, j) => A(start + j * 0.12, k, 'play', body.play));
      const clipDur = CLIPS[body.play]?.duration || 1;
      if (CLIPS[body.play]?.loop) { end = Math.max(end, start + 2.2); who.forEach((k) => A(end, k, 'play', 'idle')); }
      else end = Math.max(end, start + clipDur + 0.2);
      if (isWork) kind = 'work';
    }
    const ov = over?.overlay || (!play && !move ? body?.overlay : null);
    if (ov && kind !== 'kick') A(t + 0.2, speaker, 'overlay', ov, ov === 'talkGesture' ? { hold: r2(Math.max(0.5, speechEnd - t - 1)) } : {});
    if (over?.look === 'up') A(t + 0.1, speaker, 'lookAt', [pos[speaker][0] - 4, 30, pos[speaker][1] + 30]);
    end = Math.min(end, t + P.maxBeat + (travel ? travel.dur : 0) + (kick ? 2.5 : 0));
    const next = end + P.beatTail;

    // ── camera grammar for this beat
    if (i === 0) {
      const est = Math.min(1.5, (next - t) * 0.45);
      shot(t - P.startAt, { type: theme === 'fantasy' ? 'crane' : 'push', between: castKeys.slice(0, 2), framing: F.establish, az: T.establishAz ?? pairAz(), el: 0.12, push: 0.28, ...(theme === 'fantasy' ? { rise: -0.12 } : {}) });
      coverage(t - P.startAt + est, next, speaker, listener, emotion);
    } else if (kind === 'reaction') {
      shot(t, { type: 'crashZoom', subject: speaker, framing: F.reaction, az: 0, relative: true, el: CAM.el.low * 0.5, push: CAM.crashZoom.push, duration: CAM.crashZoom.duration });
      const rest = t + CAM.crashZoom.duration;
      if (next - rest > 0.05) shot(rest, { type: 'dutchPush', subject: speaker, framing: F.dialogue, az: azToward(speaker, lookTarget && lookTarget !== 'camera' ? listener : null, 0), relative: true, el: CAM.el.low, push: pushAmt(0.3), roll: r2(0.18 * revSide) });
      revSide = -revSide;
    } else if (kind === 'travel' || kind === 'kick' || kind === 'work') {
      let s0 = t;
      if (travel) {
        const dir = [travel.to[0] - travel.from[0], travel.to[1] - travel.from[1]];
        // camera AHEAD of the mover → faces visible; for a run-up to a kick, 3/4 side-on instead (camera-side +Z)
        // so the ball does not fly into the lens
        const ahead = Math.atan2(dir[0], dir[1]);
        const az = r2(kind === 'kick' ? [ahead + 0.9, ahead - 0.9].sort((p, q) => Math.cos(q) - Math.cos(p))[0] : ahead);
        shot(t, { type: 'follow', subject: travel.mover, framing: kind === 'kick' ? 'wide' : F.travel, az, el: 0.08 });
        s0 = travel.start + travel.dur;
        if (kind === 'travel' && next - s0 > STYLE.pacing.shotMin) shot(s0, { type: 'pull', between: castKeys.slice(0, 2), framing: 'full', az: pairAz(), el: 0.08, push: -0.18 });
      }
      if (kind === 'kick') {
        if (!travel || kick.t0 - s0 > -0.05) shot(Math.max(s0, kick.t0), { type: 'push', subject: speaker, framing: F.action, az: 0.9, relative: true, el: 0.05, push: pushAmt(0.3) });
        shot(kick.contact + 0.12, { type: 'push', subject: kick.goal, framing: 'wide', az: 0.7, el: 0.1, push: pushAmt(0.6), dist: 20 });
        if (next - (kick.land + 0.3) > STYLE.pacing.shotMin) shot(kick.land + 0.3, { type: 'push', subject: speaker, framing: F.dialogue, az: 0, relative: true, el: CAM.el.low, push: pushAmt(0.5) });
      } else if (kind === 'work') {
        shot(s0, { type: 'push', subject: speaker, framing: F.action, az: 0.8, relative: true, el: 0.06, push: pushAmt(0.4) }); // 3/4 profile: the hands' work reads
        if (next - s0 > STYLE.pacing.shotMax) coverage(s0 + STYLE.pacing.shotMean + 0.4, next, speaker, listener, emotion);
      }
    } else if (kind === 'joy' && next - t > 2.2) {
      shot(t, { type: 'push', subject: speaker, framing: F.dialogue, az: azToward(speaker, lookTarget && lookTarget !== 'camera' ? listener : null, 0), relative: true, el: CAM.el.neutral, push: pushAmt(0.6) });
      shot(t + 1.3, { type: 'orbit', between: castKeys.slice(0, 2), framing: 'full', az: pairAz(), el: 0.06, orbit: 0.3 * revSide });
      revSide = -revSide;
    } else coverage(t, next, speaker, listener, emotion);

    t = next;
  });

  const duration = r2(t + P.sceneTail);
  const scene = {
    id: 'idea_' + norm(sheet.title || 'idea').replace(/[^a-z0-9]+/g, '_').slice(0, 40),
    title: sheet.title || 'Idea', environment: T.environment, lighting: sheet.lighting || T.lighting, duration,
    description: `Generated by the brain from a ${theme} idea – ${beats.length} beats, ${shots.length} shots.`,
    captionStyle: 'pop1', cast, actions, shots: shots.map((s) => ({ ...s })), captions: captions.map((c) => ({ t: r2(c.t), w: c.w, ...(c.emph ? { emph: true } : {}) })),
    fx: T.particles ? [T.particles] : [], props,
    brain: { theme, sheet },
  };
  return scene;
}

// ═══════════════════════════════════ VALIDATE ═══════════════════════════════════
import { CLIPS } from '../library/motions.js';
import { EXPRESSIONS, MICRO } from '../library/expressions.js';
import { SHOT_TYPES, FRAMING } from '../camera/CameraRig.js';

import { ENVIRONMENTS } from '../scene/environments.js';
import * as PROPS from '../scene/props.js';
// validate() accepts everything the library builds (the source of truth), not a hand-kept copy
const ENVIRONMENT_IDS = Object.keys(ENVIRONMENTS);
const PROP_IDS = Object.keys(PROPS).filter((k) => typeof PROPS[k] === 'function' && k !== 'rbox' && k !== 'grassField');
const VERBS = ['moveTo', 'play', 'overlay', 'stopOverlay', 'express', 'talk', 'lookAt', 'faceTo', 'setPosition', 'micro', 'blink', 'float', 'land', 'lie', 'hold', 'drop', 'ride', 'unride', 'show', 'hide'];
const SCENE_VERBS = ['fx', 'propSet', 'propThrow', 'propPath', 'propShow', 'lighting'];

export function validate(scene) {
  const errors = [], warnings = [];
  if (!ENVIRONMENT_IDS.includes(scene.environment)) errors.push(`environment "${scene.environment}" is not in the library`);
  for (const [k, d] of Object.entries(scene.props || {})) if (!PROP_IDS.includes(d.type)) errors.push(`prop ${k}: "${d.type}" is not in the library`);
  for (const a of scene.actions) {
    const [t, who, verb, x] = a;
    if (who === null) { if (!SCENE_VERBS.includes(verb)) errors.push(`t=${t}: unknown scene verb ${verb}`); continue; }
    if (!scene.cast[who]) errors.push(`t=${t}: unknown cast member ${who}`);
    if (!VERBS.includes(verb)) errors.push(`t=${t}: unknown verb ${verb}`);
    if ((verb === 'play' || verb === 'overlay') && !CLIPS[x]) errors.push(`t=${t}: clip "${x}" is not in the motion library`);
    if (verb === 'express' && !EXPRESSIONS[x]) errors.push(`t=${t}: expression "${x}" is not in the library`);
    if (verb === 'micro' && !MICRO[x]) errors.push(`t=${t}: micro-expression "${x}" is not in the library`);
  }
  const sh = scene.shots;
  sh.forEach((s, i) => {
    if (!SHOT_TYPES[s.type]) errors.push(`shot ${i}: type "${s.type}" unknown`);
    if (!FRAMING[s.framing]) errors.push(`shot ${i}: framing "${s.framing}" unknown`);
    const d = s.duration ?? ((sh[i + 1]?.t ?? scene.duration) - s.t);
    if (d < STYLE.pacing.shotMin - 0.05) warnings.push(`shot ${i} at ${s.t}s lasts ${d.toFixed(2)}s (< ${STYLE.pacing.shotMin})`);
    if (d > STYLE.pacing.shotMax + 0.6) warnings.push(`shot ${i} at ${s.t}s lasts ${d.toFixed(2)}s (> ${STYLE.pacing.shotMax})`);
    if (typeof s.subject === 'string' && scene.cast[s.subject] && s.relative && Math.abs(s.az) > 1.0) warnings.push(`shot ${i}: |az| ${s.az} may hide the face`);
  });
  const pushes = sh.filter((s) => s.type === 'push' || s.type === 'dutchPush' || s.type === 'crashZoom').length / Math.max(1, sh.length);
  if (pushes < 0.5) warnings.push(`push-in share ${(pushes * 100).toFixed(0)} % (references ≈ 70 %)`);
  if (!scene.captions.length) warnings.push('no captions (the references caption every spoken word)');
  const mean = scene.duration / Math.max(1, sh.length);
  if (mean > STYLE.pacing.shotMean * 1.6) warnings.push(`mean shot ${mean.toFixed(2)}s (references 1.8 s)`);
  return { ok: errors.length === 0, errors, warnings, stats: { shots: sh.length, meanShot: +mean.toFixed(2), pushShare: +pushes.toFixed(2), beats: scene.brain?.sheet?.beats?.length } };
}

export function ideaToScene(text, opts = {}) {
  const sheet = parseIdea(text, opts);
  const scene = compile(sheet);
  return { sheet, scene, report: validate(scene) };
}
