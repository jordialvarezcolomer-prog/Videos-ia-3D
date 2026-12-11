/**
 * COURT CAST – the people of the Petryk courtroom. Everybody is a Petryk (a name tag says so) except Hus, the defendant.
 *  judge(i)      black gown + gold collar + curled white wig + PETRYK tag;  lawyer(i)  dark suit, white shirt, tie, tag
 *  juror(i)      varied formal wear (blazers, dresses, ties, scarves, glasses), tag;  gallery(i)  the casual PETRYK-shirt town folk
 *  `petrykSpec` (petryk_cast.js) still builds the bailiff (police) and the clerk.
 */
import { variant } from './characters.js';
import { petrykSpec } from './petryk_cast.js';

const SKIN = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c];
const HAIR = [0x2b1b10, 0x4a2f1a, 0x7a5230, 0xc9a24a, 0x16110d, 0xa23c1e, 0x8a8a90];
const SUITS = [0x23304d, 0x3a3f4c, 0x5a3f2e, 0x6a1f33, 0x1f4a44, 0x4a3a6a, 0x7a6a4a, 0x2c4a7a, 0x8a3a2a, 0x2f5a3a];
const TIES = [0xc8312f, 0x2d63c8, 0xf5c542, 0x3fae5a, 0x8a4fd6, 0xe0782c];
const tag = { type: 'nameTag', text: 'PETRYK' };

const mk = (b, id, i, o) => variant(b, {
  id, hair: o.hair, accessories: o.accessories,
  colors: { skin: SKIN[i % SKIN.length], hair: HAIR[(i * 3 + 1) % HAIR.length], shirt: o.shirt, sleeve: o.shirt, inner: o.inner, pants: o.pants, shoes: o.shoes ?? 0x14181f },
  proportions: o.proportions,
});

export const judgeSpec = (i = 0) => mk(['elder', 'milo', 'granny', 'teacher', 'leo'][i % 5], 'judge' + i, i + 2, {
  hair: 'none', shirt: 0x15151c, pants: 0x15151c, accessories: [{ type: 'robe' }, 'wig', ...(i % 2 ? ['glasses'] : []), tag],
});

export const lawyerSpec = (i = 0) => mk(['milo', 'leo', 'teacher', 'noah'][i % 4], 'lawyer' + i, i + 1, {
  hair: ['short', 'bun', 'messy', 'short'][i % 4], shirt: SUITS[(i * 3) % SUITS.length], pants: SUITS[(i * 3) % SUITS.length], inner: 0xffffff,
  accessories: [{ type: 'tie', color: TIES[i % TIES.length] }, ...(i % 2 ? [] : ['glasses']), tag],
});

export const jurorSpec = (i = 0) => mk(['milo', 'leo', 'noah', 'teacher', 'granny', 'pip', 'elder', 'leo'][i % 8], 'juror' + i, i, {
  hair: ['short', 'bun', 'messy', 'spiky', 'short', 'bun', 'messy', 'short'][(i * 3) % 8],
  shirt: SUITS[(i * 7 + 2) % SUITS.length], pants: [0x2a2d38, 0x3a3328, 0x23304d, 0x3a3a42][i % 4],
  inner: i % 3 === 0 ? undefined : 0xffffff,
  accessories: [...(i % 3 === 0 ? [] : [{ type: 'tie', color: TIES[(i * 5) % TIES.length] }]), ...(i % 4 === 1 ? ['glasses'] : []), ...(i % 5 === 3 ? [{ type: 'scarf', color: TIES[(i + 2) % TIES.length] }] : []), tag],
  proportions: i % 6 === 5 ? { head: [1.4, 1.35, 1.35] } : undefined,
});

/** the people who come to watch: the usual PETRYK shirts, all different */
export const galleryRoles = ['mom', 'dad', 'kid', 'grandma', 'mailman', 'kid', 'mom', 'dad', 'kid', 'grandma', 'kid', 'mailman'];
export const gallerySpec = (i = 0) => petrykSpec(galleryRoles[i % galleryRoles.length], i + 40);
export const bailiffSpec = (i = 0) => petrykSpec('police', i);
