/**
 * LUMEN CAST – the people of the Lumengarde academy (all original). Each apprentice wears a long robe in the house colour
 * (robe accessory) and a scarf; racers wear flight jackets and goggles; the headmistress and the shadow have their own look.
 *  MIRA   (house Alba, amber)   protagonist, goggles pushed up on a messy auburn mop
 *  TOBI   (house Marea, teal)   friend, round glasses, backpack
 *  VEYRA  headmistress          silver bun, violet-and-gold robe
 *  UMBRA  the shadow keeper     tall, pale-grey skin, black robe with violet trim
 *  KESH, BRYN, OLA              rival racers (Marea, Cometa, Abeto)
 */
import { variant } from './characters.js';
import { HOUSES } from '../scene/lumen_common.js';

const SKIN = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c, 0x7a4a2a];
const HAIR = [0x2b1b10, 0x4a2f1a, 0x7a5230, 0xc9a24a, 0x16110d, 0xa23c1e, 0x8a8a90];

export const MIRA = variant('noah', {
  id: 'mira', name: 'Mira', hair: 'messy',
  colors: { skin: 0xf2c59b, hair: 0xa8461f, shirt: 0xd9890f, sleeve: 0xd9890f, inner: 0xfff0c4, belt: 0x5a3a1e, buckle: 0xe0b040, pants: 0x3a3f66, shoes: 0x4a2d16 },
  accessories: [{ type: 'robe', color: 0xe09a14, trim: 0xfff0c4 }, { type: 'wizHat', color: 0xe8a018, band: 0x7a2f1a }, 'specs'],
});
export const TOBI = variant('leo', {
  id: 'tobi', name: 'Tobi', hair: 'spiky',
  colors: { skin: 0xc68a5a, hair: 0x16110d, shirt: 0x14a3a8, sleeve: 0x14a3a8, inner: 0xd8f6f4, pants: 0x2d3a5a, shoes: 0xf2f2f2 },
  accessories: [{ type: 'robe', color: 0x13979c, trim: 0xd8f6f4 }, { type: 'wizHat', color: 0x127f86, band: 0xf0e6c8 }, 'backpack'],
});
export const VEYRA = variant('elder', {
  id: 'veyra', name: 'Maestro Orvan', hair: 'long',
  colors: { skin: 0xf0cfb0, hair: 0xf2f2f6, shirt: 0x4a3a98, sleeve: 0x4a3a98, inner: 0xffffff, pants: 0x2a2450, shoes: 0x2a2450 },
  accessories: [{ type: 'robe', color: 0x4a3a98, trim: 0xe0b040 }, { type: 'wizHat', color: 0x3a2a7a, band: 0xe0b040 }, { type: 'beard', color: 0xf4f4f8 }],
});
export const UMBRA = variant('elder', {
  id: 'umbra', name: 'Umbra', hair: 'none',
  colors: { skin: 0xaeb4c8, hair: 0x111118, shirt: 0x0d0d16, sleeve: 0x0d0d16, inner: 0x2a1850, belt: 0x6a3ad0, buckle: 0x9a6bff, pants: 0x0d0d16, shoes: 0x08080e },
  accessories: [{ type: 'robe', color: 0x0d0d16, trim: 0x7a4ae0 }, { type: 'wizHat', color: 0x0b0b14, band: 0x6a3ad0 }, { type: 'beard', color: 0x2a2a38 }],
});
const racer = (id, name, house, i, hair) => variant('pip', {
  id, name, hair,
  colors: { skin: SKIN[i], hair: HAIR[(i * 3 + 2) % HAIR.length], shirt: HOUSES[house].color, sleeve: HOUSES[house].dark, inner: HOUSES[house].light, belt: 0x2a1a0a, buckle: 0xd9b24a, pants: 0x2a2f44, shoes: 0x3a2614 },
  accessories: [{ type: 'robe', color: HOUSES[house].color, trim: HOUSES[house].light }, 'goggles', { type: 'wizHat', color: HOUSES[house].dark, band: HOUSES[house].light }],
});
export const KESH = racer('kesh', 'Kesh', 'marea', 3, 'spiky');
export const BRYN = racer('bryn', 'Bryn', 'cometa', 1, 'short');
export const OLA = racer('ola', 'Ola', 'abeto', 4, 'bun');
export const MIRA_RACER = variant(MIRA, { id: 'mira_r', accessories: [{ type: 'robe', color: 0xe09a14, trim: 0xfff0c4 }, { type: 'wizHat', color: 0xe8a018, band: 0x7a2f1a }, 'specs'] });

/** a student of any house, varied (used for the hall and the stands' front rows) */
export function studentSpec(house = 'alba', i = 0) {
  const H = HOUSES[house];
  return variant(['milo', 'leo', 'noah', 'pip', 'granny', 'teacher'][i % 6], {
    id: 'st_' + house + i, hair: ['short', 'bun', 'messy', 'spiky', 'short', 'bun'][i % 6],
    colors: { skin: SKIN[i % SKIN.length], hair: HAIR[(i * 3 + 1) % HAIR.length], shirt: H.color, sleeve: H.color, inner: H.light, pants: 0x2a2f44, shoes: 0x2a1a0a },
    accessories: [{ type: 'robe', color: H.color, trim: H.light }, { type: 'wizHat', color: H.dark, band: H.light }, ...(i % 3 === 0 ? [{ type: 'scarf', color: H.light }] : [])],
  });
}

/** a broom rider of any house (robe, house-coloured pointed hat, goggles) */
export function riderSpec(house = 'alba', i = 0) {
  const H = HOUSES[house];
  return variant('pip', {
    id: 'rid_' + house + i, hair: ['spiky', 'short', 'bun', 'messy'][i % 4],
    colors: { skin: SKIN[(i * 2 + 1) % SKIN.length], hair: HAIR[(i * 3 + 2) % HAIR.length], shirt: H.color, sleeve: H.dark, inner: H.light, belt: 0x2a1a0a, buckle: 0xd9b24a, pants: 0x2a2f44, shoes: 0x3a2614 },
    accessories: [{ type: 'robe', color: H.color, trim: H.light }, 'goggles', { type: 'wizHat', color: H.dark, band: H.light }],
  });
}
