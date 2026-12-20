/**
 * MEME STREET CAST – people of houses 6, 7 and 8 (Hus, kid67, PALMER come from meme_cast.js).
 *   mewer(i)    slick-haired guys in black turtlenecks, sunglasses: the jawline barbershop
 *   npc(i)      identical grey NPCs (one colour, one hair, blank stare)
 *   mourner(i)  black suits, black hat, white shirt: the Press F queue
 */
import { variant } from './characters.js';

const SKIN = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a];
export const mewer = (i = 0) => variant(['noah', 'milo', 'leo', 'buzz'][i % 4], {
  id: 'mewer' + i, hair: 'short', accessories: ['glasses'],
  colors: { skin: SKIN[i % 4], hair: [0x14100c, 0x2a1a10, 0x14100c, 0x3a2a18][i % 4], shirt: 0x15151c, sleeve: 0x15151c, inner: undefined, pants: 0x20242c, shoes: 0x111111 },
  proportions: { head: [1.3, 1.5, 1.3] },
});
export const npc = (i = 0) => variant('noah', {
  id: 'npc' + i, hair: 'short', accessories: [],
  colors: { skin: 0xd8d4cc, hair: 0x6a6a72, shirt: 0x9aa3b0, sleeve: 0x9aa3b0, inner: undefined, pants: 0x6d7480, shoes: 0x3a3e46 },
});
export const mourner = (i = 0) => variant(['milo', 'leo', 'noah', 'pip'][i % 4], {
  id: 'mourner' + i, hair: ['short', 'messy', 'spiky', 'short'][i % 4], accessories: [{ type: 'tie', color: 0x15151c }],
  colors: { skin: SKIN[(i + 1) % 4], hair: [0x2b1b10, 0x14100c, 0x6a4a22, 0x14100c][i % 4], shirt: 0x15151c, sleeve: 0x15151c, inner: 0xffffff, pants: 0x15151c, shoes: 0x0a0a0a },
});
