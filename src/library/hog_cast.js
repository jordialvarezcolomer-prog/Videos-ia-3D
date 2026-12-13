/**
 * HOGWARTS CAST – block-toy wizards.
 *   HARRY (robes, round glasses, lightning scar, messy black hair, Gryffindor scarf; HARRY_QUID = the scarlet Seeker's uniform, no. 7)
 *   RON (ginger), HERMIONE (bushy brown hair), HAGRID (huge, black beard and wild hair; cast `scale` 1.55), DUMBLEDORE (long white hair and beard,
 *   purple robe and hat, half-moon glasses), SNAPE (long black hair, black robes), VOLDEMORT (bald, pale, black robe),
 *   gryffPlayer(i) / slythPlayer(i): the two Quidditch teams in scarlet and green (numbers + names on the back).
 */
import { variant } from './characters.js';

const SKIN = [0xf2c59b, 0xe0a878, 0xc68a5a, 0xf6d2b0, 0xa8693c];
const ROBE = 0x15151c;
const base = (id, o = {}) => variant('noah', { id, name: id, hair: 'messy', accessories: [], ...o, colors: { skin: 0xf2c59b, hair: 0x14100c, shirt: ROBE, sleeve: ROBE, inner: undefined, belt: undefined, buckle: undefined, pants: 0x222226, shoes: 0x111111, ...(o.colors || {}) } });

export const HARRY = base('harry', { hair: 'messy', accessories: ['glasses', { type: 'scar' }, { type: 'robe', color: ROBE, trim: 0x9b1c1c }, { type: 'houseScarf', color: 0x9b1c1c, stripe: 0xe0b432 }], colors: { hair: 0x0d0a08 } });
export const HARRY_QUID = base('harryQuid', { hair: 'messy', accessories: ['glasses', { type: 'scar' }], colors: { hair: 0x0d0a08, shirt: 0xa81c1c, sleeve: 0xa81c1c, pants: 0x5a1010, shoes: 0x3a1a10 }, kit: { number: 7, chest: 7, name: 'POTTER', numColor: '#f2c230', numOutline: '#3a0a0a', trim: 0xe0b432 } });
export const RON = base('ron', { hair: 'messy', accessories: [{ type: 'robe', color: ROBE, trim: 0x9b1c1c }, { type: 'houseScarf', color: 0x9b1c1c, stripe: 0xe0b432 }], colors: { hair: 0xb4501c, skin: 0xf6d2b0 } });
export const HERMIONE = base('hermione', { hair: 'bushy', accessories: [{ type: 'robe', color: ROBE, trim: 0x9b1c1c }, { type: 'houseScarf', color: 0x9b1c1c, stripe: 0xe0b432 }], colors: { hair: 0x6a4222, skin: 0xf0c8a0 } });
export const HAGRID = base('hagrid', { hair: 'messy', accessories: [{ type: 'beard', color: 0x1c1410, len: 2.4 }, { type: 'robe', color: 0x4a2e18, trim: 0x2a1a0c }], colors: { hair: 0x1c1410, shirt: 0x4a2e18, sleeve: 0x4a2e18, pants: 0x2a1c10, skin: 0xe0a878 }, proportions: { torso: [2.5, 2.1, 1.3], arm: [1.1, 2.1, 1.1], leg: [1.1, 2.1, 1.1], head: [1.4, 1.3, 1.3] } });
export const DUMBLEDORE = base('dumbledore', { hair: 'long', accessories: ['glasses', { type: 'beard', color: 0xe8e8ec, len: 3.3 }, { type: 'wizardHat', color: 0x3a1f66, band: 0xc9a24a }, { type: 'robe', color: 0x4a2a7a, trim: 0xc9a24a }], colors: { hair: 0xe8e8ec, skin: 0xf0d0b0, shirt: 0x4a2a7a, sleeve: 0x4a2a7a } });
export const SNAPE = base('snape', { hair: 'long', accessories: [{ type: 'robe', color: 0x0c0c10, trim: 0x15151c }], colors: { hair: 0x0a0808, skin: 0xdcc8b0, shirt: 0x0c0c10, sleeve: 0x0c0c10, pants: 0x0c0c10 } });
export const VOLDEMORT = base('voldemort', { hair: 'none', accessories: [{ type: 'robe', color: 0x0a0a0e, trim: 0x1a1a22 }], colors: { skin: 0xd6dac8, hair: 0x000000, shirt: 0x0a0a0e, sleeve: 0x0a0a0e, pants: 0x0a0a0e } });
const HAIRS = [0x14100c, 0x6a4a22, 0xc9a24a, 0xa23c1e, 0x2a1a10];
export const gryffPlayer = (i = 0) => variant('noah', { id: 'gryff' + i, name: 'G' + i, hair: ['messy', 'short', 'spiky'][i % 3], accessories: [], colors: { skin: SKIN[i % 5], hair: HAIRS[i % 5], shirt: 0xa81c1c, sleeve: 0xa81c1c, inner: undefined, belt: undefined, buckle: undefined, pants: 0x5a1010, shoes: 0x3a1a10 }, kit: { number: [1, 2, 3, 4, 5, 6, 8][i % 7], chest: [1, 2, 3, 4, 5, 6, 8][i % 7], numColor: '#f2c230', numOutline: '#3a0a0a', trim: 0xe0b432 } });
export const slythPlayer = (i = 0) => variant('noah', { id: 'slyth' + i, name: 'S' + i, hair: ['short', 'spiky', 'messy'][i % 3], accessories: [], colors: { skin: SKIN[(i + 2) % 5], hair: HAIRS[(i + 1) % 5], shirt: 0x1f6a3a, sleeve: 0x1f6a3a, inner: undefined, belt: undefined, buckle: undefined, pants: 0x12301c, shoes: 0x101010 }, kit: { number: [1, 2, 3, 4, 5, 6, 7][i % 7], chest: [1, 2, 3, 4, 5, 6, 7][i % 7], numColor: '#d8dde2', numOutline: '#0a2a14', trim: 0xd8dde2 } });
