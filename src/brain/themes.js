/**
 * THEMES – any topic is mapped onto the library's sets, outfits and props.
 * ---------------------------------------------------------------------------
 * A theme never changes the STYLE (blocky R6 toys, saturated palette, toy-PBR
 * light, camera grammar); it only chooses WHERE (environment + lighting), WHO
 * (role outfits built with variant()) and WITH WHAT (props, places).
 * Unknown topics fall back to the closest theme by keyword score, then to
 * 'meadow' – the references' default world.
 *
 * To add a topic: add an entry with keywords (es/en/ca, accent-free stems),
 * an environment from scene/environments.js, roles and places.
 */
import { CHARACTERS, variant } from '../library/characters.js';
import { TEAMS, playerSpec, keeperSpec, REFEREE, fanSpec } from '../library/kits.js';

const C = (base, id, name, colors, extra = {}) => ({ ...variant(base, { id, name, colors, ...extra }) });

/** role outfits shared by several themes */
const COMMON_ROLES = {
  kid: CHARACTERS.leo, friend: CHARACTERS.pip, hero: CHARACTERS.noah, sadKid: CHARACTERS.milo,
  grandma: CHARACTERS.granny, teacher: CHARACTERS.teacher, elder: CHARACTERS.elder, bee: CHARACTERS.buzz,
  mom: C('granny', 'mom', 'Mamá', { hair: 0x5a3220, shirt: 0x34bfae, sleeve: 0x34bfae, inner: 0xffffff, pants: 0x2d63c8 }, { hair: 'bun', accessories: [] }),
  dad: C('teacher', 'dad', 'Papá', { hair: 0x3a2618, shirt: 0x2d63c8, sleeve: 0x2d63c8, inner: 0xf3efe6, pants: 0x34384a }, { accessories: [] }),
};

/** role keywords (es/en/ca stems) → role id */
export const ROLE_WORDS = {
  grandma: ['abuela', 'grandma', 'granny', 'avia', 'iaia'], grandpa: ['abuelo', 'grandpa', 'iaio', 'avi'], teacher: ['profe', 'maestr', 'teacher', 'mestre'],
  elder: ['ancian', 'viejo', 'sabio', 'elder', 'vell'], mom: ['mama', 'madre', 'mom', 'mother', 'mare'], dad: ['papa', 'padre', 'dad', 'father', 'pare'],
  friend: ['amig', 'friend', 'compa', 'colega'], kid: ['nino', 'chico', 'kid', 'boy', 'nen', 'noi'], sadKid: ['hermano', 'brother', 'germa'],
  keeper: ['portero', 'portera', 'arquer', 'guardamet', 'goalkeeper', 'keeper'], coach: ['entrenador', 'coach', 'mister'], referee: ['arbitr', 'referee', 'arbit'],
  striker: ['delanter', 'jugador', 'futbolist', 'striker', 'player', 'jugad'],
  farmer: ['granjer', 'agricult', 'campesin', 'farmer', 'pages', 'pagès'], farmKid: ['nieto', 'grandson', 'net'],
};

export const THEMES = {
  football: {
    keywords: ['futbol', 'balon', 'pelota', 'gol', 'porter', 'arbitr', 'estadio', 'partido', 'liga', 'mundial', 'equipo', 'entrenador', 'penalti', 'soccer', 'football', 'goal', 'ball', 'match', 'stadium', 'team', 'pilota', 'camp de futbol', 'xut', 'chut', 'champions', 'messi', 'cancha'],
    environment: 'soccerField', lighting: 'sunny', particles: null,
    stage: { a: [17, 3.5], b: [13.5, 5] },          // near the right penalty area, goal behind-right
    establishAz: -0.35,                        // goal + stands behind the pair
    roles: {
      striker: C('noah', 'striker', 'Leo', { shirt: 0xe94b3c, sleeve: 0xe94b3c, inner: 0xffffff, pants: 0xffffff, pantsLower: 0xe94b3c, shoes: 0x23262e }, { accessories: [] }),
      teammate: C('pip', 'teammate', 'Pip', { shirt: 0xe94b3c, sleeve: 0xe94b3c, inner: 0xffffff, pants: 0xffffff, pantsLower: 0xe94b3c, shoes: 0x23262e }, { accessories: [] }),
      keeper: C('milo', 'keeper', 'Max', { shirt: 0x3fae5a, sleeve: 0x3fae5a, inner: 0x2f8a46, pants: 0x23262e, pantsLower: 0x3fae5a, shoes: 0x23262e, gloves: 0xf3c623 }),
      coach: C('teacher', 'coach', 'Míster', { shirt: 0x283a7a, sleeve: 0x283a7a, inner: 0xffffff, pants: 0x283a7a, shoes: 0xf2f2f2 }, { accessories: [] }),
      referee: C('teacher', 'referee', 'Árbitro', { shirt: 0x1f1a1c, sleeve: 0x1f1a1c, inner: 0xf3c623, pants: 0x1f1a1c, shoes: 0x1f1a1c }, { accessories: [] }),
    },
    cast: ['striker', 'teammate'],
    props: { ball: { type: 'soccerBall', at: [18.8, 2.4] } },
    places: { goal: 'goalR', porteria: 'goalR', arco: 'goalR', area: 'penaltyR', centro: 'center', banquillo: 'bench', bench: 'bench', grada: 'bench' },
    target: 'goalR', ballTarget: [32, 0, 3.4],
    roleSpots: { keeper: [28.4, 0.4] },          // the keeper stands in the goal, facing the field
  },
  farm: {
    keywords: ['granja', 'agricult', 'campo', 'cosecha', 'huerto', 'tractor', 'vaca', 'gallina', 'semilla', 'cultiv', 'granjer', 'farm', 'crop', 'harvest', 'barn', 'seed', 'plant', 'granero', 'pages', 'hort', 'collita', 'trigo', 'maiz', 'lechuga', 'tomate'],
    environment: 'farm', lighting: 'sunny', particles: ['leaves', { center: [0, 6, -6], area: [40, 10, 30], count: 60 }],
    stage: { a: [-2.8, -3], b: [2.8, -2.2] },
    establishAz: 0.55,                         // camera from +X: barn and corn in the background
    roles: {
      farmer: C('teacher', 'farmer', 'Tomás', { hair: 0xe6c05a, shirt: 0xc8392f, sleeve: 0xc8392f, inner: 0x2d63c8, pants: 0x2d63c8, shoes: 0x5a3a1e, belt: 0x2d63c8 }, { hair: 'cap', accessories: [] }),
      farmKid: C('leo', 'farmKid', 'Nico', { shirt: 0x3fae5a, sleeve: 0x3fae5a, cuff: 0x3fae5a, inner: 0xf3efe6, pants: 0x93582c, shoes: 0x4a2d16 }),
      grandpa: C('elder', 'grandpa', 'Abuelo', { shirt: 0x93582c, sleeve: 0xf3efe6, inner: 0xf3efe6, pants: 0x34384a, belt: 0x5a3a1e, buckle: 0xd9b24a }, { accessories: ['glasses'] }),
    },
    cast: ['farmKid', 'farmer'],
    props: {},
    places: { granero: 'barnDoor', barn: 'barnDoor', tractor: 'tractor', huerto: 'field', campo: 'field', field: 'field', cultivo: 'field', valla: 'fence', fence: 'fence', paja: 'hay', hay: 'hay', camino: 'path' },
  },
  city: {
    keywords: ['ciudad', 'calle', 'coche', 'edificio', 'tienda', 'semaforo', 'city', 'street', 'car', 'building', 'shop', 'ciutat', 'carrer', 'urban'],
    environment: 'city', lighting: 'sunny', stage: { a: [9.2, 4], b: [12.8, 3.4] },
    roles: {}, cast: ['kid', 'sadKid'], props: {},
    places: { calle: 'roadCenter', street: 'roadCenter', plaza: 'plaza', acera: 'sidewalkR' },
  },
  school: {
    keywords: ['escuela', 'colegio', 'clase', 'profe', 'examen', 'pizarra', 'deberes', 'school', 'class', 'teacher', 'exam', 'homework', 'escola', 'classe', 'mestre'],
    // front of the class, centred on the x≈−5 aisle so the camera looks between the desk columns, board behind
    environment: 'classroom', lighting: 'softIndoor', stage: { a: [-6.2, -8.4], b: [-2.6, -9.3] },
    roles: {}, cast: ['kid', 'teacher'], props: {}, places: {},
  },
  home: {
    keywords: ['casa', 'sofa', 'abuela', 'salon', 'familia', 'mama', 'papa', 'home', 'house', 'family', 'grandma', 'living', 'llar', 'iaia'],
    environment: 'livingRoom', lighting: 'softIndoor', stage: { a: [-3, 2], b: [3, 1.4] },
    roles: {}, cast: ['kid', 'grandma'], props: {}, places: { sofa: 'sofa', puerta: 'door', door: 'door', alfombra: 'rug' },
  },
  fantasy: {
    keywords: ['arbol gigante', 'aldea', 'insecto', 'hada', 'magia', 'seta', 'bosque magico', 'village', 'insect', 'fairy', 'magic', 'mushroom', 'poble', 'bolet', 'abeja', 'bee', 'luciernaga'],
    environment: 'treeVillage', lighting: 'warmInterior', particles: ['fireflies', { center: [0, 6, 0], radius: 16, count: 120 }],
    stage: { a: [-2.6, 3], b: [2.6, 3.4] }, roles: {}, cast: ['elder', 'bee'], props: {}, places: {},
  },
  sky: {
    keywords: ['isla flotante', 'cielo', 'nubes', 'volar', 'gigante de piedra', 'sky', 'floating', 'cloud', 'fly', 'cel', 'nuvol', 'islas'],
    environment: 'skyIslands', lighting: 'sunny', particles: ['leaves', { center: [0, 7, 0], area: [30, 12, 30], count: 80 }],
    stage: { a: [-2.5, 2], b: [2.5, 1.5] }, roles: {}, cast: ['hero', 'friend'], props: {}, places: {},
  },
  meadow: {
    keywords: ['prado', 'pradera', 'hierba', 'flores', 'excursion', 'naturaleza', 'meadow', 'grass', 'nature', 'picnic', 'prat', 'bosque', 'forest', 'arbol'],
    environment: 'meadow', lighting: 'sunny', particles: ['leaves', { center: [0, 7, 0], area: [40, 14, 30], count: 100 }],
    stage: { a: [-2.5, 0.5], b: [2.5, 0] }, roles: {}, cast: ['hero', 'friend'], props: {},
    places: { arbol: 'treeL', tree: 'treeL', lejos: 'farL' },
  },
};

// ─────────────── Sky League: football between the clouds, one themed pitch per country ───────────────
// Every country is a theme: pitch environment, national kits (library/kits.js), ball and places.
const SKY_BASE = { lighting: 'brightDay', particles: null, stage: { a: [17, 3.5], b: [13.5, 5] }, establishAz: -0.35, cast: ['striker', 'teammate'], target: 'goalR', ballTarget: [32, 0, 3.4], roleSpots: { keeper: [28.4, 0.4] },
  props: { ball: { type: 'soccerBall', at: [18.8, 2.4] } },
  places: { goal: 'goalR', porteria: 'goalR', area: 'penaltyR', centro: 'center', banquillo: 'bench', borde: 'edge', edge: 'edge', grada: 'stand' } };
const skyCountry = (id, words, env, lighting) => ({
  ...SKY_BASE, keywords: words, environment: env, ...(lighting ? { lighting } : {}),
  roles: { striker: playerSpec(id, 9), teammate: playerSpec(id, 10), keeper: keeperSpec(id), coach: C('teacher', id + '_coach', 'Míster', { shirt: TEAMS[id].shirt, sleeve: TEAMS[id].shirt, pants: 0x2b2f3a }, { accessories: [] }), referee: REFEREE, fan: fanSpec(id) },
});
THEMES.skyLeague = { ...skyCountry('brazil', ['liga entre nubes', 'sky league', 'liga de las nubes', 'campos flotantes', 'floating pitch', 'league between the clouds'], 'skyBrazil'), environment: 'skyLeague', stage: { a: [0, 0], b: [3, 0] } };
THEMES.skyBrazil = skyCountry('brazil', ['brasil', 'brazil', 'samba', 'capoeira', 'selecao', 'rio'], 'skyBrazil');
THEMES.skyJapan = skyCountry('japan', ['japon', 'japan', 'sakura', 'samurai', 'torii', 'tokio', 'tokyo'], 'skyJapan');
THEMES.skyItaly = skyCountry('italy', ['italia', 'italy', 'azzurri', 'coliseo', 'colosseum', 'pasta', 'roma'], 'skyItaly');
THEMES.skyEngland = skyCountry('england', ['inglaterra', 'england', 'lluvia inglesa', 'umbrella', 'paraguas', 'londres', 'london', 'three lions'], 'skyEngland', 'overcast');
THEMES.skyArgentina = skyCountry('argentina', ['argentina', 'asado', 'parrilla', 'albiceleste', 'buenos aires'], 'skyArgentina');
THEMES.skyNetherlands = skyCountry('netherlands', ['holanda', 'paises bajos', 'netherlands', 'molino', 'windmill', 'oranje', 'tulip'], 'skyNetherlands');
THEMES.skyEgypt = skyCountry('egypt', ['egipto', 'egypt', 'piramide', 'pyramid', 'momia', 'mummy', 'faraon', 'pharaoh'], 'skyEgypt', 'goldenHour');
THEMES.skyFinal = { ...skyCountry('brazil', ['final del mundo', 'sky league final', 'gran final', 'balon de oro', 'golden ball'], 'skyFinal', 'goldenHour'),
  roles: { ...skyCountry('brazil', [], 'skyFinal').roles, jstriker: playerSpec('japan', 11), jkeeper: keeperSpec('japan'), jteammate: playerSpec('japan', 7) }, props: { ball: { type: 'goldenBall', at: [18.8, 2.4] } } };

import { norm } from './lexicon.js';
export function detectTheme(text) {
  const t = ' ' + norm(text).replace(/[^a-z0-9ñ ]+/g, ' ') + ' ';
  let best = 'meadow', score = 0;
  for (const [id, th] of Object.entries(THEMES)) {
    const s = th.keywords.reduce((a, k) => a + (t.includes(' ' + k) ? (k.includes(' ') ? 2 : 1) : 0), 0);
    if (s > score) { score = s; best = id; }
  }
  return best;
}

/** role spec for a role id in a theme (theme roles first, then common roles) */
export function roleSpec(theme, role) {
  return THEMES[theme]?.roles?.[role] || COMMON_ROLES[role] || THEMES.football.roles[role] || THEMES.farm.roles[role] || null;
}

export function detectRole(text) {
  const t = ' ' + norm(text) + ' ';
  let best = null, at = Infinity; // the EARLIEST role mentioned in the sentence is its subject
  for (const [role, stems] of Object.entries(ROLE_WORDS)) for (const s of stems) { const i = t.indexOf(' ' + s); if (i >= 0 && i < at) { at = i; best = role; } }
  return best;
}
