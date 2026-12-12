/**
 * LEGENDS CAST – the heavenly town ("In this town nobody is ever forgotten"). Everybody wears a golden halo.
 *  Each legend is recognisable by the outfit they are remembered in (a tribute: only well-known, public looks).
 *   kobe     Lakers #24 (purple, gold numbers), Gianna beside him with #2          jota   Liverpool red #20
 *   maradona Argentina sky-blue/white stripes #10, black shorts, curly hair          avicii black tee, headphones, DJ deck
 *   mj       black fedora + jacket, white shirt, ONE white glove, high-water pants + white socks, loafers
 *   hawking  seated in his wheelchair, glasses, dark jacket
 *  angelSpec(i)  the people of the town: white and pastel robes, halo, little wings.
 */
import { variant } from './characters.js';

const halo = { type: 'halo' };
const SKIN = { kobe: 0x8a5836, gianna: 0x96623e, jota: 0xf0c9a0, maradona: 0xdca070, avicii: 0xf5d6b4, mj: 0xa87048, hawking: 0xf3d8be };
const kitSh = (text, color = '#ffffff') => ({ chestText: text, numColor: color, numOutline: '#1b1630' });

export const KOBE = variant('leo', {
  id: 'kobe', name: 'Kobe Bryant', hair: 'short', accessories: [halo],
  colors: { skin: SKIN.kobe, hair: 0x14100d, shirt: 0x552583, sleeve: SKIN.kobe, cuff: SKIN.kobe, inner: undefined, pants: 0x552583, pantsLower: SKIN.kobe, shoes: 0xf2f2f2 },
  kit: { trim: 0xfdb927, number: 24, chest: 24, name: 'BRYANT', numColor: '#fdb927', numOutline: '#2a1245' },
  proportions: { leg: [0.98, 2.2, 0.98], torso: [2, 2.1, 1] },
});
export const GIANNA = variant('milo', {
  id: 'gianna', name: 'Gianna', hair: 'bun', accessories: [halo],
  colors: { skin: SKIN.gianna, hair: 0x14100d, shirt: 0x552583, sleeve: SKIN.gianna, cuff: SKIN.gianna, inner: undefined, pants: 0x552583, pantsLower: SKIN.gianna, shoes: 0xf2f2f2 },
  kit: { trim: 0xfdb927, number: 2, chest: 2, name: 'GIGI', numColor: '#fdb927', numOutline: '#2a1245' },
  proportions: { torso: [1.7, 1.7, 0.9], arm: [0.8, 1.7, 0.8], leg: [0.85, 1.7, 0.85], head: [1.25, 1.2, 1.2] },
});
export const JOTA = variant('noah', {
  id: 'jota', name: 'Diogo Jota', hair: 'short', accessories: [halo],
  colors: { skin: SKIN.jota, hair: 0x2a1d14, shirt: 0xc8102e, sleeve: 0xc8102e, cuff: 0xc8102e, inner: undefined, belt: undefined, buckle: undefined, pants: 0xc8102e, pantsLower: 0xc8102e, shoes: 0x14161c },
  kit: { trim: 0xf6eb61, number: 20, chest: 20, name: 'JOTA', numColor: '#ffffff', numOutline: '#4a0a14' },
});
export const MARADONA = variant('pip', {
  id: 'maradona', name: 'Diego Maradona', hair: 'messy', accessories: [halo],
  colors: { skin: SKIN.maradona, hair: 0x1c130d, shirt: 0x74c0f0, sleeve: 0x74c0f0, cuff: 0x74c0f0, inner: undefined, belt: undefined, buckle: undefined, pants: 0x14161c, pantsLower: 0xffffff, shoes: 0x14161c },
  kit: { stripes: { a: '#74c0f0', b: '#ffffff', n: 6 }, trim: 0x14161c, number: 10, chest: 10, name: 'MARADONA', numColor: '#14161c', numOutline: '#ffffff' },
  proportions: { torso: [2.15, 1.9, 1.1], leg: [1.0, 1.85, 1.0], head: [1.3, 1.2, 1.25] },
});
export const AVICII = variant('noah', {
  id: 'avicii', name: 'Avicii', hair: 'messy', accessories: [halo, { type: 'headphones' }],
  colors: { skin: SKIN.avicii, hair: 0xdcb870, shirt: 0x15151b, sleeve: 0x15151b, cuff: 0x15151b, inner: undefined, belt: 0x2b2b33, buckle: 0xb8bcc6, pants: 0x2f4468, shoes: 0xe8e8ec },
  kit: kitSh('AVICII', '#ffffff'),
});
export const MJ = variant('milo', {
  id: 'mj', name: 'Michael Jackson', hair: 'short', accessories: [halo, { type: 'fedora' }, { type: 'gloveR' }],
  colors: { skin: SKIN.mj, hair: 0x0e0a08, shirt: 0x0e0e12, sleeve: 0x0e0e12, cuff: 0x0e0e12, inner: 0xffffff, belt: undefined, buckle: undefined, pants: 0x0e0e12, pantsLower: 0xffffff, shoes: 0x0a0a0c },
  proportions: { torso: [1.9, 2.1, 0.95], leg: [0.9, 2.2, 0.9], arm: [0.85, 2.1, 0.85] },
});
export const HAWKING = variant('teacher', {
  id: 'hawking', name: 'Stephen Hawking', hair: 'short', accessories: [halo, 'glasses'],
  colors: { skin: SKIN.hawking, hair: 0x7a5a3a, shirt: 0x30343f, sleeve: 0x30343f, cuff: 0x30343f, inner: 0x8fb4de, pants: 0x23252e, shoes: 0x14161c },
  proportions: { torso: [1.9, 2.0, 0.95], arm: [0.85, 1.9, 0.85], leg: [0.9, 2.0, 0.9] },
});

const BASES = ['noah', 'pip', 'leo', 'milo', 'granny', 'teacher', 'elder', 'buzz'];
const SKINS = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c, 0x8a5836];
const HAIRS = [0x2b1b10, 0x4a2f1a, 0x7a5230, 0xc9a24a, 0x16110d, 0xe8e0d0, 0x8a6a4a];
const ROBES = [0xffffff, 0xfdf3e0, 0xe8f1ff, 0xffe9ef, 0xfff6d6, 0xeaf7ee, 0xf1ebff];
/** townsfolk angels: pale robes, halo, little wings (most) */
export const angelSpec = (i = 0) => {
  const c = ROBES[i % ROBES.length];
  return variant(BASES[i % BASES.length], {
    id: 'angel' + i, name: 'Angel ' + i,
    hair: ['short', 'bun', 'messy', 'spiky', 'short', 'bun', 'messy', 'short'][(i * 3) % 8],
    accessories: [halo, ...(i % 4 !== 3 ? [{ type: 'wings' }] : [])],
    colors: { skin: SKINS[(i * 5 + 1) % SKINS.length], hair: HAIRS[(i * 3 + 2) % HAIRS.length], shirt: c, sleeve: c, cuff: c, inner: i % 3 === 0 ? 0xf2c14e : undefined, belt: 0xf2c14e, buckle: 0xfff0b0, pants: ROBES[(i + 2) % ROBES.length], pantsLower: undefined, shoes: 0xf5e9c8 },
    kit: undefined,
  });
};
