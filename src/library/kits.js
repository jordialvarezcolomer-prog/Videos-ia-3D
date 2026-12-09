/**
 * KITS – national football teams for the Sky League (real colours, iconic shirt names).
 * ---------------------------------------------------------------------------
 * Every team has a home kit (shirt, shorts, socks), a goalkeeper kit and an identity (country, nickname, flag
 * colours). `playerSpec(team, n)` builds a character with the shirt name + number on the back and the number on the chest;
 * `keeperSpec(team)` the keeper. Iconic players (PLAYERS) wear their surname; everybody else wears the country's name.
 *
 *   brazil      Seleção            yellow shirt, green trim, blue shorts, white socks
 *   japan       Blue Samurai       blue shirt, white trim, blue shorts
 *   italy       Azzurri            azure shirt, white shorts, blue socks
 *   england     Three Lions        white shirt, navy shorts, red trim
 *   argentina   La Albiceleste     sky-blue / white vertical stripes, black shorts
 *   netherlands Oranje             orange shirt, orange shorts, black trim
 *   egypt       The Pharaohs       red shirt, white shorts, black socks
 */
import { variant, CHARACTERS } from './characters.js';

export const TEAMS = {
  brazil: {
    id: 'brazil', country: 'Brazil', nick: 'Seleção', flag: ['#009c3b', '#ffdf00', '#002776'],
    shirt: 0xffd51a, sleeve: 0xffd51a, trim: 0x0a8f3c, shorts: 0x1b4fb3, socks: 0xffffff, number: 0x0a8f3c, outline: null,
    keeper: { shirt: 0x1f9d4d, shorts: 0x14323f, socks: 0x14323f, gloves: 0xffe14a },
    skins: [0xe0a878, 0xb07a4a, 0x8a5a36, 0xf2c59b], hairs: [0x1f1a1c, 0x3a2618, 0x1f1a1c],
  },
  japan: {
    id: 'japan', country: 'Japan', nick: 'Blue Samurai', flag: ['#ffffff', '#bc002d', '#ffffff'],
    shirt: 0x1d4fd8, sleeve: 0x1d4fd8, trim: 0xffffff, shorts: 0x1d4fd8, socks: 0x1d4fd8, number: 0xffffff, outline: null,
    keeper: { shirt: 0xf2eee3, shorts: 0xf2eee3, socks: 0xf2eee3, gloves: 0xe94b3c },
    skins: [0xf6d2b0, 0xf0c8a0], hairs: [0x1f1a1c, 0x1f1a1c, 0x2b2220],
  },
  italy: {
    id: 'italy', country: 'Italy', nick: 'Azzurri', flag: ['#009246', '#ffffff', '#ce2b37'],
    shirt: 0x1a6ae0, sleeve: 0x1a6ae0, trim: 0xffffff, shorts: 0xffffff, socks: 0x1a6ae0, number: 0xffffff, outline: null,
    keeper: { shirt: 0x14181f, shorts: 0x14181f, socks: 0x14181f, gloves: 0xf3c623 },
    skins: [0xe8b88f, 0xf2c59b, 0xd9a273], hairs: [0x1f1a1c, 0x3a2618, 0x1f1a1c],
  },
  england: {
    id: 'england', country: 'England', nick: 'Three Lions', flag: ['#ffffff', '#cf142b', '#ffffff'],
    shirt: 0xf6f6f6, sleeve: 0xf6f6f6, trim: 0xcf142b, shorts: 0x14234d, socks: 0xf6f6f6, number: 0x14234d, outline: null,
    keeper: { shirt: 0xffa31a, shorts: 0x14234d, socks: 0xffa31a, gloves: 0x14234d },
    skins: [0xf6d2b0, 0xf2c59b, 0xb07a4a], hairs: [0xc9a15a, 0x8a5a36, 0x3a2618],
  },
  argentina: {
    id: 'argentina', country: 'Argentina', nick: 'La Albiceleste', flag: ['#74acdf', '#ffffff', '#74acdf'],
    shirt: 0x74c0f0, sleeve: 0x74c0f0, trim: 0x14181f, shorts: 0x14181f, socks: 0x14181f, number: 0x14181f, outline: null,
    stripes: { a: '#74c0f0', b: '#ffffff', n: 6 },
    keeper: { shirt: 0xe94b9a, shorts: 0x14181f, socks: 0xe94b9a, gloves: 0xffffff },
    skins: [0xf2c59b, 0xe0a878, 0xe8b88f], hairs: [0x3a2618, 0x1f1a1c, 0x6b3a22],
  },
  netherlands: {
    id: 'netherlands', country: 'Netherlands', nick: 'Oranje', flag: ['#ae1c28', '#ffffff', '#21468b'],
    shirt: 0xff7a14, sleeve: 0xff7a14, trim: 0x14181f, shorts: 0xff7a14, socks: 0xff7a14, number: 0x14181f, outline: null,
    keeper: { shirt: 0x14181f, shorts: 0x14181f, socks: 0x14181f, gloves: 0xff7a14 },
    skins: [0xf6d2b0, 0xf2c59b, 0xe0a878], hairs: [0xd9b14a, 0x8a5a36, 0xe6c05a],
    proportions: { torso: [2, 2.3, 1], leg: [0.98, 2.4, 0.98], arm: [0.95, 2.3, 0.95] }, // "tall players"
  },
  egypt: {
    id: 'egypt', country: 'Egypt', nick: 'The Pharaohs', flag: ['#ce1126', '#ffffff', '#000000'],
    shirt: 0xd8202e, sleeve: 0xd8202e, trim: 0xffffff, shorts: 0xffffff, socks: 0x14181f, number: 0xffffff, outline: null,
    keeper: { shirt: 0x14181f, shorts: 0x14181f, socks: 0x14181f, gloves: 0xd8202e },
    skins: [0xd9a273, 0xb07a4a, 0xe0a878], hairs: [0x1f1a1c, 0x1f1a1c, 0x2b2220],
  },
  spain: {
    id: 'spain', country: 'Spain', nick: 'La Roja', flag: ['#aa151b', '#f1bf00', '#aa151b'],
    shirt: 0xd8202e, sleeve: 0xd8202e, trim: 0xf1bf00, shorts: 0x14234d, socks: 0xd8202e, number: 0xf1bf00, outline: null,
    keeper: { shirt: 0x7bd36b, shorts: 0x14232d, socks: 0x7bd36b, gloves: 0xffffff },
    skins: [0xe8b88f, 0xf2c59b, 0xb07a4a], hairs: [0x1f1a1c, 0x3a2618, 0x1f1a1c],
  },
  france: {
    id: 'france', country: 'France', nick: 'Les Bleus', flag: ['#0055a4', '#ffffff', '#ef4135'],
    shirt: 0x1a3fa8, sleeve: 0x1a3fa8, trim: 0xef4135, shorts: 0xffffff, socks: 0xef4135, number: 0xffffff, outline: null,
    keeper: { shirt: 0xf3c623, shorts: 0x14181f, socks: 0xf3c623, gloves: 0x1a3fa8 },
    skins: [0x8a5a36, 0xb07a4a, 0xf2c59b], hairs: [0x1f1a1c, 0x2b2220, 0x1f1a1c],
  },
  portugal: {
    id: 'portugal', country: 'Portugal', nick: 'A Seleção', flag: ['#006600', '#ff0000', '#ffcc00'],
    shirt: 0xc8102e, sleeve: 0xc8102e, trim: 0x0a7a3a, shorts: 0x0a7a3a, socks: 0xc8102e, number: 0xffffff, outline: null,
    keeper: { shirt: 0x14181f, shorts: 0x14181f, socks: 0x14181f, gloves: 0xf3c623 },
    skins: [0xe8b88f, 0xf2c59b, 0xe0a878], hairs: [0x1f1a1c, 0x3a2618, 0x1f1a1c],
  },
  norway: {
    id: 'norway', country: 'Norway', nick: 'Landslaget', flag: ['#ba0c2f', '#ffffff', '#00205b'],
    shirt: 0xd8202e, sleeve: 0xd8202e, trim: 0x14234d, shorts: 0x14234d, socks: 0xd8202e, number: 0xffffff, outline: null,
    keeper: { shirt: 0x2fb8ff, shorts: 0x14181f, socks: 0x2fb8ff, gloves: 0xffffff },
    skins: [0xf6d2b0, 0xf2c59b], hairs: [0xd9b14a, 0xe6c05a, 0xc9a15a],
  },
};

/** Iconic players: "team:number" → shirt name (the rest of the squad wears the country's name on the back). */
export const PLAYERS = {
  'argentina:10': 'MESSI', 'spain:19': 'LAMINE', 'spain:8': 'PEDRI', 'portugal:7': 'RONALDO', 'france:9': 'MBAPPÉ',
  'england:5': 'BELLINGHAM', 'england:9': 'KANE', 'brazil:7': 'VINICIUS', 'brazil:10': 'NEYMAR', 'norway:9': 'HAALAND', 'egypt:11': 'SALAH',
};

const BASES = ['noah', 'pip', 'leo', 'milo'];
const HAIRSTYLES = ['messy', 'short', 'spiky', 'short'];

/** Outfield player of `team` with shirt `n` (n also picks skin tone / hair / base so teams look varied). */
export function playerSpec(team, n = 9, extra = {}) {
  const T = typeof team === 'string' ? TEAMS[team] : team;
  const i = n % 4;
  return variant(BASES[i], {
    id: `${T.id}_${n}`, name: `${T.country} #${n}`, hair: HAIRSTYLES[i], accessories: [], proportions: T.proportions,
    colors: {
      skin: T.skins[n % T.skins.length], hair: T.hairs[n % T.hairs.length], shirt: T.shirt, sleeve: T.sleeve, cuff: T.sleeve, inner: undefined,
      pants: T.shorts, pantsLower: T.socks, shoes: 0x1c1f26, belt: undefined, buckle: undefined,
    },
    kit: { stripes: T.stripes, trim: T.trim, number: n, chest: n, name: PLAYERS[`${T.id}:${n}`] || T.country.toUpperCase(), numColor: '#' + T.number.toString(16).padStart(6, '0'), numOutline: T.outline },
    ...extra,
  });
}

/** Goalkeeper kit (gloves, plain different colour). */
export function keeperSpec(team, n = 1, extra = {}) {
  const T = typeof team === 'string' ? TEAMS[team] : team, K = T.keeper;
  return variant('milo', {
    id: `${T.id}_keeper`, name: `${T.country} GK`, hair: 'short', accessories: [], proportions: T.proportions,
    colors: { skin: T.skins[0], hair: T.hairs[0], shirt: K.shirt, sleeve: K.shirt, cuff: K.shirt, inner: undefined, pants: K.shorts, pantsLower: K.socks, shoes: 0x1c1f26, gloves: K.gloves },
    kit: { trim: null, number: n, chest: n, numColor: '#ffffff', numOutline: '#14181f' },
    ...extra,
  });
}

/** The referee of the Sky League: floats badly. Classic black-and-white striped shirt. */
export const REFEREE = variant('teacher', { id: 'ref', name: 'The Referee', accessories: [], colors: { shirt: 0xffffff, sleeve: 0x16161a, inner: undefined, pants: 0x16161a, shoes: 0x16161a, cuff: 0xffffff }, kit: { stripes: { a: '#101014', b: '#ffffff', n: 10 }, trim: 0x101014, number: null } });

/** a fan in the team's colours */
export const fanSpec = (team, i = 0) => variant(CHARACTERS[BASES[i % 4]], { id: `${team}_fan${i}`, name: 'Fan', accessories: [], colors: { shirt: TEAMS[team].shirt, sleeve: TEAMS[team].sleeve, inner: undefined, pants: 0x34384a, skin: TEAMS[team].skins[i % TEAMS[team].skins.length] } });
