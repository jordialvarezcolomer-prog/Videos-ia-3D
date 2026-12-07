/**
 * LEXICON – words (Spanish, English, Catalan) → library names.
 * ---------------------------------------------------------------------------
 * The brain never outputs a motion/expression that is not in the library: this
 * file is the only bridge between free text and library ids. Stems are matched
 * on accent-free lowercase text, as whole-word prefixes ("corr" matches
 * "corrimos", "correr", "corre"). Add words here to teach the brain.
 */

export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** emotion id (library/expressions.js) ← stems */
export const EMOTION_WORDS = {
  joy: ['feliz', 'alegr', 'content', 'genial', 'increibl', 'celebr', 'ganam', 'gana', 'victori', 'gol', 'golazo', 'hurra', 'yay', 'happy', 'joy', 'win', 'won', 'awesome', 'amazing', 'guanyem', 'felic'],
  happy: ['hola', 'hey', 'buen', 'bonit', 'gracias', 'graci', 'hello', 'nice', 'good', 'great', 'bon', 'bona'],
  sad: ['trist', 'llor', 'perdim', 'perdi', 'perd', 'solo', 'nadie', 'sad', 'cry', 'lost', 'lose', 'alone', 'nobody', 'plor', 'ningu', 'sol'],
  surprise: ['sorpres', 'repente', 'wow', 'guau', 'what', 'suddenly', 'mira', 'look', 'que?', 'oh', 'vaja', 'ostres'],
  shock: ['terremot', 'enorm', 'gigant', 'huge', 'giant', 'omg', 'dios', 'monstru', 'explot', 'boom', 'imposibl', 'impossible', 'tembl', 'shak'],
  angry: ['enfad', 'furios', 'rabia', 'odio', 'trampa', 'tramp', 'angry', 'mad', 'hate', 'cheat', 'enfadat', 'injust', 'robo'],
  fear: ['miedo', 'asust', 'nervios', 'ansios', 'nervous', 'anxious', 'temblaba', 'terror', 'peligr', 'socorr', 'scared', 'afraid', 'fear', 'danger', 'help', 'perill', 'auxili'],
  confused: ['confund', 'raro', 'extran', 'porque', 'why', 'weird', 'strange', 'hmm', 'huh', 'estrany', 'pregunt'],
  disgust: ['asco', 'puaj', 'gross', 'ew', 'apest', 'fastig'],
  smug: ['obvio', 'facil', 'easy', 'mejor', 'best', 'claro', 'superior'],
  determined: ['vamos', 'entren', 'lograr', 'intent', 'practic', 'prepar', 'listo', 'ready', 'try', 'train', 'let', 'som', 'anem', 'decid'],
  sleepy: ['sueno', 'cansad', 'dormir', 'dorm', 'tired', 'sleep', 'bostez', 'cansat', 'son'],
  love: ['amor', 'quiero', 'cariño', 'carino', 'adoro', 'corazon', 'love', 'darling', 'estim', 'bebe'],
};

/**
 * action → what the library does with it.
 *  play: full-body clip (blends out by itself)   overlay: masked gesture on top of the idle
 *  move: 'walk' | 'run' (procedural gait to a place)   special: handled by the compiler (kick → ball)
 */
export const ACTION_WORDS = [
  { id: 'kick', stems: ['chut', 'pate', 'dispar', 'tira', 'tiro', 'tire', 'xut', 'xuta', 'kick', 'shoot', 'shot'], play: 'kick', special: 'kick', themes: ['football'] },
  { id: 'plant', stems: ['plant', 'sembr', 'semill', 'sembra', 'seed', 'sow', 'llavor'], play: 'plant' },
  { id: 'dig', stems: ['cava', 'cavo', 'cavar', 'cavam', 'arar', 'labr', 'azad', 'dig', 'hoe', 'plough', 'plow', 'cava'], play: 'dig' },
  { id: 'run', stems: ['corr', 'huir', 'huim', 'escap', 'run', 'ran', 'flee', 'rapid', 'corre', 'fugi'], move: 'run' },
  { id: 'walk', stems: ['camin', 'pase', 'fuim', 'vamos a', 'walk', 'went', 'go to', 'cami', 'anar'], move: 'walk' },
  { id: 'jump', stems: ['salt', 'brinc', 'jump', 'hop', 'bota', 'botar'], play: 'jump' },
  { id: 'fall', stems: ['caer', 'cayo', 'cayer', 'caim', 'cae', 'tropez', 'fall', 'fell', 'trip', 'caure'], play: 'fallSit' },
  { id: 'sit', stems: ['sentarse', 'sentamos', 'sentaron', 'sentar', 'sento', 'sienta', 'sit', 'sitt', 'sat', 'seure', 'assegu'], play: 'sitGround' },
  { id: 'laugh', stems: ['rie', 'rio', 'reir', 'risa', 'jaja', 'haha', 'lol', 'laugh', 'gracios', 'funny', 'riure'], play: 'reactLaugh' },
  { id: 'scream', stems: ['grit', 'chill', 'scream', 'shout', 'aaa', 'crid'], play: 'reactShock' },
  { id: 'cry', stems: ['llor', 'cry', 'plor'], play: 'reactSad' },
  { id: 'turn', stems: ['gira', 'giro', 'girar', 'volte', 'vuelta', 'turn', 'gira'], play: 'turnAround' },
  { id: 'search', stems: ['busc', 'donde', 'search', 'where', 'alrededor', 'around', 'on es'], play: 'lookAround' },
  { id: 'wave', stems: ['salud', 'hola', 'adios', 'hello', 'hi', 'bye', 'wave', 'adeu'], overlay: 'wave' },
  { id: 'pointUp', stems: ['cielo', 'arriba', 'sky', 'up', 'encima', 'cel', 'amunt'], overlay: 'pointUp', look: 'up' },
  { id: 'point', stems: ['senal', 'alli', 'ahi', 'there', 'point', 'aquell', 'alla'], overlay: 'point' },
  { id: 'cheer', stems: ['celebr', 'ganam', 'victori', 'hurra', 'yay', 'win', 'won', 'campeon', 'champion', 'guanyem', 'gol', 'golazo', 'goal'], overlay: 'cheer' },
  { id: 'clap', stems: ['aplaud', 'bravo', 'clap', 'aplaudi', 'picar de mans'], overlay: 'clap' },
  { id: 'shrug', stems: ['no se', 'quien sabe', 'whatever', 'dunno', 'no ho se', 'igual da'], overlay: 'shrug' },
  { id: 'think', stems: ['pens', 'think', 'idea', 'pregunt', 'wonder', 'rumi'], overlay: 'headScratch' },
  { id: 'facepalm', stems: ['otra vez', 'again', 'ugh', 'en serio', 'seriously', 'un altre cop'], overlay: 'facepalm' },
  { id: 'cross', stems: ['cruz', 'no pienso', 'refuse', 'me niego', 'enfad'], overlay: 'armsCross' },
  { id: 'nod', stems: ['si', 'vale', 'de acuerdo', 'yes', 'ok', 'okay', 'sure', 'dacord'], overlay: 'nod' },
  { id: 'shake', stems: ['nunca', 'never', 'nope', 'mai', 'jamas'], overlay: 'headShake' },
  { id: 'panic', stems: ['panico', 'panic', 'socorr', 'help', 'auxili'], overlay: 'panicArms' },
  { id: 'explain', stems: ['explic', 'dijo', 'conto', 'said', 'told', 'explain', 'dir', 'va dir'], overlay: 'talkGesture' },
];

/** default body language when a beat has an emotion but no explicit action */
export const EMOTION_BODY = {
  joy: { overlay: 'cheer' }, happy: { overlay: 'talkGesture' }, neutral: { overlay: 'talkGesture' },
  sad: { play: 'reactSad' }, surprise: { play: 'reactShock' }, shock: { play: 'reactShock' },
  angry: { overlay: 'armsCross' }, fear: { overlay: 'panicArms' }, confused: { overlay: 'headScratch' },
  disgust: { overlay: 'headShake' }, smug: { overlay: 'armsCross' }, determined: { overlay: 'nod' },
  sleepy: null, love: null,
};

/** how the LISTENER reacts to the speaker's emotion (micro = library MICRO, expr = expression) */
export const LISTENER_REACTION = {
  joy: { expr: 'happy', overlay: 'nod' }, happy: { expr: 'happy' }, sad: { expr: 'sad', micro: 'wince' },
  surprise: { micro: 'browFlash', expr: 'surprise' }, shock: { expr: 'shock' }, angry: { micro: 'gulp', expr: 'fear' },
  fear: { expr: 'fear' }, confused: { expr: 'confused' }, disgust: { micro: 'wince' }, smug: { expr: 'confused', micro: 'smirkTwitch' },
  determined: { expr: 'determined', overlay: 'nod' }, sleepy: { micro: 'doubleTake' }, love: { expr: 'love' }, neutral: { micro: 'browFlash' },
};

/** plural first person → everybody moves together ("corrimos", "we ran", "vam córrer") */
export const PLURAL = ['nosotr', 'todos', 'we', 'everyone', 'all of us', 'juntos', 'together', 'tots', 'nosaltres', 'imos', 'amos', 'emos'];

/** stems of ≤3 letters (si, up, ok, gol…) match whole words only; longer stems match word prefixes */
const has = (text, stem) => {
  const t = ' ' + text.replace(/[^a-z0-9ñ?!' ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const esc = stem.replace(/[?]/g, '\\?');
  if (stem.includes(' ')) return t.includes(' ' + stem);
  return stem.length <= 3 ? new RegExp(`\\s${esc}[\\s?!]`).test(t) : new RegExp(`\\s${esc}`).test(t);
};

export function detectEmotion(raw) {
  const t = norm(raw); let best = null, score = 0;
  for (const [e, stems] of Object.entries(EMOTION_WORDS)) {
    const s = stems.reduce((a, st) => a + (has(t, st) ? 1 : 0), 0) + (e === 'shock' && /!{2,}|[A-Z]{4,}/.test(raw) ? 1 : 0);
    if (s > score) { score = s; best = e; }
  }
  // a calm description ("un tractor enorme.") is wonder, not shock: shock needs an exclamation
  if (best === 'shock' && !/!/.test(raw)) best = 'surprise';
  if (!best && /!/.test(raw)) best = 'surprise';
  if (!best && /\?/.test(raw)) best = 'confused';
  return best || 'neutral';
}

export function detectActions(raw, theme) {
  const t = norm(raw); const out = [];
  for (const a of ACTION_WORDS) {
    if (a.themes && !a.themes.includes(theme)) continue;
    if (a.stems.some((st) => has(t, st))) out.push(a);
  }
  // up to one travel (run/walk) + one full-body clip + one gesture per beat, in story order
  const move = out.find((a) => a.move);
  const play = out.find((a) => a.play);
  const overlay = out.find((a) => a.overlay && a !== play);
  return [move, play, overlay].filter(Boolean);
}

/** first person (the narrator speaks) – yo/I/me/mi/we/nosotros/… or first-person plural verbs */
const FIRST = ['yo', 'me', 'mi', 'mis', 'conmigo', 'nosotr', 'i', "i'm", 'my', 'we', 'our', 'us', 'jo', 'em', 'meu', 'meva', 'nosaltres', 'som'];
export const isFirstPerson = (raw) => { const t = norm(raw); return FIRST.some((w) => has(t, w)) || /\w{2,}(amos|imos|emos)\b/.test(t); };

export const isPlural = (raw) => {
  const t = norm(raw);
  // verb endings (-amos/-imos/-emos) only count on words of 5+ letters ("corrimos", not "mos")
  return PLURAL.some((p) => (/^(imos|amos|emos)$/.test(p) ? new RegExp(`\\w{2,}${p}\\b`).test(t) : has(t, p)));
};
