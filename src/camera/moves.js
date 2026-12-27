/**
 * BALANCED CAMERA – the only five moves of the project (user's rules, 2026-12-27).
 * ---------------------------------------------------------------------------
 *   dollyIn   slow dolly-in: the camera travels along its own −Z; the subject stays centred and whole
 *   pullOut   slow pull-out: +Z and a little +Y, uncovers the surroundings
 *   truck     lateral travelling: camera.x and target.x slide together (profile or 3/4 action)
 *   pedestal  the camera rises (or sinks) looking 15–20° up: monumental height
 *   follow    travels at the speed of the subject
 *
 * Every shot is ONE physical move of the PerspectiveCamera at constant speed. The lens never changes (no zoom, digital or optical),
 * there is no handheld noise and no roll, and the picture changes between 5 % and 12 % from the first frame to the last.
 * Shots last 1.0–1.5 s and two neighbours never share the same move. Pure maths, no three.js: tests and tools import it as is.
 */
export const MOVES = {
  dollyIn:  { desc: 'Slow dolly-in: travels along the lens axis, subject centred and whole.' },
  pullOut:  { desc: 'Slow pull-out: back and slightly up, uncovers the surroundings.' },
  truck:    { desc: 'Lateral travelling: camera and target slide together (profile / 3/4 action).' },
  pedestal: { desc: 'Rises or sinks looking 15–20° up: monumental height.' },
  follow:   { desc: 'Travels at the speed of the subject.' },
};
export const MOVE_RANGE = [0.05, 0.12], SHOT_RANGE = [1.0, 1.5], PITCH = [15, 20];
const CYCLE = ['dollyIn', 'truck', 'pullOut', 'pedestal'];
/** older scripts name moves that no longer exist: null = take the next one of the cycle */
const LEGACY = { push: null, static: null, crashZoom: 'dollyIn', dutchPush: 'dollyIn', pull: 'pullOut', orbit: 'truck', whip: 'truck', crane: 'pedestal' };

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const mix = (a, b, u) => add(a, sub(b, a), u);
const rad = (d) => (d * Math.PI) / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** share of the picture that changes in a shot: constant speed (6.5 % per second), always inside 5–12 % */
export const moveAmount = (dur) => clamp(0.065 * dur, MOVE_RANGE[0] + 0.004, MOVE_RANGE[1] - 0.004);

/**
 * How much the picture changes between two states, measured on the subject (state a's target): size (dolly), and slide as a
 * fraction of the picture width / height (truck, pedestal). `total` is the largest of the three.
 */
export function pictureChange(a, b, fov, aspect = 9 / 16) {
  const da = len(sub(a.pos, a.target)), db = len(sub(b.pos, b.target)), H = 2 * da * Math.tan(rad(fov) / 2), W = H * aspect, t = sub(b.target, a.target);
  const size = 1 - Math.min(da, db) / Math.max(da, db), lateral = Math.hypot(t[0], t[2]) / W, vertical = Math.abs(t[1]) / H;
  return { size, lateral, vertical, total: Math.max(size, lateral, vertical) };
}

/**
 * The two ends of a move around an authored composition {pos, target}.
 * dollyIn ENDS on the composition and pullOut STARTS on it, so the subject is never larger than it was framed.
 * @param side ±1: direction of the truck / pedestal
 */
export function buildMove(type, { pos, target, fov = 40, aspect = 9 / 16, amount = 0.08, minY = -Infinity, side = 1, bounds = null }) {
  const off = sub(pos, target), d = len(off) || 1, dir = off.map((v) => v / d), H = 2 * d * Math.tan(rad(fov) / 2), W = H * aspect;
  const far = d / (1 - amount);
  let from, to;
  if (type === 'pullOut') {
    const up = Math.asin(clamp(dir[1], -1, 1)), lift = Math.min(up + rad(1.6), rad(88)), flat = Math.hypot(dir[0], dir[2]) || 1;
    const d2 = [dir[0] / flat * Math.cos(lift), Math.sin(lift), dir[2] / flat * Math.cos(lift)];
    from = { pos, target }; to = { pos: add(target, d2, far), target };
  } else if (type === 'truck') {
    const flat = Math.hypot(dir[0], dir[2]) || 1, right = [dir[2] / flat, 0, -dir[0] / flat], s = (W * amount * side) / 2;
    from = { pos: add(pos, right, -s), target: add(target, right, -s) }; to = { pos: add(pos, right, s), target: add(target, right, s) };
  } else if (type === 'pedestal') {
    const flat = Math.hypot(dir[0], dir[2]), up = Math.asin(clamp(dir[1], -1, 1)), s = H * amount;
    let p0 = pos, t0 = target;
    if (up < rad(35)) {      // looking up 17° from as low as the floor allows; a top view keeps its own angle
      const flatD = d * Math.cos(rad(17)), k = flat ? flatD / (flat * d) : 1, x = target[0] + off[0] * k, z = target[2] + off[2] * k;
      const y = Math.max(minY, target[1] - d * Math.sin(rad(17)));
      p0 = [x, y, z];
      const need = Math.max(target[1] - H * 0.40, minY - 0.6), down = Math.atan2(y - need, flatD);              // the subject's feet stay in the picture
      const pitch = Math.min(rad(17), rad(fov) / 2 - Math.max(0, down) - rad(0.5));
      t0 = [target[0], y + flatD * Math.tan(Math.max(pitch, Math.atan2(target[1] - y, flatD))), target[2]];
    }
    const base = s * (side > 0 ? 0 : 1);
    from = { pos: add(p0, [0, base, 0]), target: add(t0, [0, base, 0]) }; to = { pos: add(p0, [0, s - base, 0]), target: add(t0, [0, s - base, 0]) };
  } else { from = { pos: add(target, dir, far), target }; to = { pos, target }; }
  // the floor and the walls of the set limit the whole move, not single frames: speed stays constant
  const fit = (st) => { const p = st.pos.slice(); p[1] = Math.max(minY, p[1]); if (bounds?.x) p[0] = clamp(p[0], ...bounds.x); if (bounds?.z) p[2] = clamp(p[2], ...bounds.z); return { pos: p, target: st.target }; };
  return { from: fit(from), to: fit(to) };
}

/** A move that really changes the picture 5–12 %: when a wall eats the travel, the next move of the list is tried. */
export function safeMove(type, spec) {
  const order = [type, ...['truck', 'dollyIn', 'pullOut', 'pedestal'].filter((t) => t !== type && t !== spec.avoid)];
  let best = null;
  for (const t of type === 'follow' ? ['dollyIn'] : order) for (const side of [spec.side || 1, -(spec.side || 1)]) {
    const m = buildMove(t, { ...spec, side }), c = pictureChange(m.from, m.to, spec.fov, spec.aspect).total;
    if (c >= MOVE_RANGE[0] - 1e-6 && c <= MOVE_RANGE[1] + 0.002) return { ...m, type: type === 'follow' ? type : t, change: c };
    if (!best || Math.abs(c - 0.08) < Math.abs(best.change - 0.08)) best = { ...m, type: t, change: c };
  }
  return best;
}

/**
 * Rewrites a shot list for the catalogue: maps old names, splits long takes into 1.0–1.5 s shots (each with its own move, angle and
 * distance, so the cut reads as a cut) and never repeats a move. Authored cut times are kept: they are locked to the voice.
 * `retime: true` (scripts written by the brain) may also move cuts, so that every shot lasts 1.0–1.5 s.
 */
export function planMoves(shots, duration, { retime = false } = {}) {
  let list = shots.map((s) => ({ ...s })).sort((a, b) => a.t - b.t);
  const r2 = (x) => Math.round(x * 100) / 100, endOf = (i) => list[i + 1]?.t ?? duration;
  if (retime) for (let i = 0; i < list.length; i++) {
    let d = endOf(i) - list[i].t;
    if (d < SHOT_RANGE[0] - 1e-6 && list.length > 1) {          // too short to be a shot: its neighbour takes the time
      if (i + 1 < list.length) { list[i + 1].t = list[i].t; list.splice(i, 1); i = Math.max(-1, i - 2); } else { list.splice(i, 1); i = Math.max(-1, i - 2); }
      continue;
    }
    if (d > SHOT_RANGE[1] + 1e-6 && d < 2 * SHOT_RANGE[0] - 1e-6 && i + 1 < list.length) list[i + 1].t = r2(list[i].t + SHOT_RANGE[1]);
  }
  const out = []; let last = null, c = 0, side = 1;
  const nextOf = (avoid) => { for (let k = 0; k < 4; k++) { const t = CYCLE[c++ % 4]; if (t !== avoid) return t; } return 'truck'; };
  list.forEach((s, i) => {
    const d = endOf(i) - s.t; let n = Math.max(1, Math.ceil(d / SHOT_RANGE[1] - 1e-6)); while (n > 1 && d / n < SHOT_RANGE[0] - 1e-6) n--;
    for (let k = 0; k < n; k++) {
      const want = s.type in MOVES ? s.type : LEGACY[s.type], follows = s.type === 'follow';
      let type = follows && last !== 'follow' ? 'follow' : k === 0 && want && want !== last && !follows ? want : nextOf(last);
      const p = { ...s, t: k ? r2(s.t + (d * k) / n) : s.t, type, side, part: [k, n] };
      delete p.duration; delete p.trim; delete p.push; delete p.rise; delete p.orbit; delete p.fovTo; delete p.ease; delete p.roll;
      if (follows) p.track = true;                                // the subject is moving: every piece travels with it
      if (k % 2) { p.step = 0.8; if (s.az !== undefined || s.framing) p.az = (s.az || 0) + ((s.az || 0) > 0.3 ? -0.45 : 0.45); }   // the cut inside a long take: closer and from another side
      out.push(p); last = type; side = -side;
    }
  });
  return out;
}

/** every broken rule of a planned shot list (validate() and the tests use it) */
export function checkMoves(shots, duration) {
  const bad = [];
  shots.forEach((s, i) => {
    const d = (shots[i + 1]?.t ?? duration) - s.t;
    if (!(s.type in MOVES)) bad.push(`shot ${i}: "${s.type}" is not one of the five moves`);
    if (i && shots[i - 1].type === s.type) bad.push(`shot ${i}: "${s.type}" twice in a row`);
    if (d < SHOT_RANGE[0] - 0.02 || d > SHOT_RANGE[1] + 0.02) bad.push(`shot ${i} at ${s.t}s lasts ${d.toFixed(2)}s (rule: 1.0–1.5)`);
  });
  return bad;
}
export { mix as mixPoints };
