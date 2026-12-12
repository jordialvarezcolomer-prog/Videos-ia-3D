/**
 * MEME CAST – the hero is Hus (red HUS shirt, as in Petryk and Trial); each house brings its own people.
 *   kid67(i)   kids in loud hoodies with "67" on the chest        PALMER   royal-blue shirt, number 20, PALMER on the back
 *   ohioGuy    the man walking the shark (orange shirt, glasses)    skibidiHead   the pale bald singer in the toilet
 */
import { variant } from './characters.js';
import { BRUNO, petrykSpec } from './petryk_cast.js';

export const HUS = BRUNO;
export { petrykSpec };
const SKIN = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c];
const BRIGHT = [0xf3c623, 0xd457b8, 0x34bfae, 0xf27b3d, 0x7b4fd6, 0x3fae5a, 0xe94b3c, 0x2d63c8];
export const kid67 = (i = 0) => variant(['noah', 'pip', 'leo', 'milo'][i % 4], {
  id: 'k67_' + i, hair: ['messy', 'spiky', 'short', 'cap'][i % 4], accessories: [],
  colors: { skin: SKIN[i % SKIN.length], hair: [0x2b1b10, 0x4a2f1a, 0xc9a24a, 0x16110d][i % 4], shirt: BRIGHT[i % 8], sleeve: BRIGHT[i % 8], inner: undefined, pants: [0x34518f, 0x2a2a3a, 0x4a5a8a, 0x6a4a3a][i % 4], shoes: 0xf2f2f2 },
  kit: { chestText: '67', numColor: '#ffffff', numOutline: '#1b1630' }, proportions: { head: [1.4, 1.35, 1.35] },
});
export const PALMER = variant('noah', {
  id: 'palmer', name: 'Palmer', hair: 'short', accessories: [],
  colors: { skin: 0xc68a5a, hair: 0x1a120c, shirt: 0x1c4fd8, sleeve: 0x1c4fd8, inner: undefined, pants: 0xf4f9ff, shoes: 0xf4f9ff },
  kit: { number: 20, chest: 20, name: 'PALMER', numColor: '#ffffff', numOutline: '#0a1f6a', trim: 0xf4f9ff },
});
export const ohioGuy = variant('milo', {
  id: 'ohioGuy', hair: 'short', accessories: ['glasses'],
  colors: { skin: 0xf2c59b, hair: 0x6b4a2a, shirt: 0xf27b3d, sleeve: 0xf27b3d, inner: undefined, pants: 0xe9d8a6, shoes: 0xffffff },
  kit: { chestText: 'OHIO', numColor: '#ffffff', numOutline: '#7a3a10' },
});
export const skibidiHead = variant('buzz', {
  id: 'skibidi', hair: 'none', accessories: [],
  colors: { skin: 0xf0c4a0, hair: 0x2b2420, shirt: 0xf0c4a0, sleeve: 0xf0c4a0, inner: undefined, pants: 0xf0c4a0, shoes: 0xf0c4a0 },
});
export const bystander = (i = 0) => petrykSpec(['mom', 'dad', 'kid', 'grandma'][i % 4], i + 60);
