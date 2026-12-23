/**
 * PETRYK CAST – everyone in town wears a pastel shirt with PETRYK printed on the chest. The hero, Bruno, wears the only red one.
 * Police and guard: navy uniform, cap, POLICE on the chest. `petrykSpec(role, i)` builds a spec through `variant()`.
 */
import { variant } from './characters.js';

const PASTEL = [0xffb3cc, 0xa9d8f5, 0xb9ebb0, 0xfff0a0, 0xd6c3f5, 0xffcfa0, 0x9fe3d6, 0xf5b5b5];
const SKIN = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c];
const HAIR = [0x2b1b10, 0x4a2f1a, 0x7a5230, 0xc9a24a, 0x16110d, 0xa23c1e];
const kit = (text, color = '#ffffff') => ({ chestText: text, numColor: color, numOutline: '#1b1630' });

export const BRUNO = variant('noah', {
  id: 'bruno', name: 'Hus', hair: 'messy', accessories: [],
  colors: { skin: 0xf2c59b, hair: 0x5a3a22, shirt: 0xe02a2a, sleeve: 0xe02a2a, inner: undefined, pants: 0x34518f, shoes: 0xf2f2f2 },
  kit: kit('HUS'),
});

const base = (b, id, i, o = {}) => variant(b, {
  id, hair: o.hair ?? b.hair, accessories: o.accessories ?? [],
  colors: { skin: SKIN[i % SKIN.length], hair: HAIR[(i * 2 + 1) % HAIR.length], shirt: PASTEL[i % PASTEL.length], sleeve: PASTEL[i % PASTEL.length], inner: undefined, pants: [0x4a5a8a, 0x6a7a5a, 0x8a6a4a, 0x5a4a7a][i % 4], shoes: 0xf2f2f2, ...o.colors },
  kit: kit(o.text ?? 'PETRYK', o.textColor), proportions: o.proportions,
});

export const petrykSpec = (role, i = 0, plain = false) => {
  let sp = petrykSpec0(role, i); if (plain) sp = { ...sp, headRound: 0.45, kit: sp.kit ? { ...sp.kit, chestText: '' } : sp.kit }; return sp;
};
const petrykSpec0 = (role, i = 0) => {
  switch (role) {
    case 'mom': return base('leo', 'mom' + i, i + 0, { hair: 'bun' });
    case 'dad': return base('milo', 'dad' + i, i + 3, { hair: 'short', accessories: ['glasses'] });
    case 'grandma': return base('granny', 'grandma' + i, i + 1, { colors: { shirt: 0xf0a9d0, sleeve: 0xf0a9d0 } });
    case 'mailman': return base('buzz', 'mailman' + i, i + 4, { hair: 'cap', colors: { shirt: 0x9fb8e8, sleeve: 0x9fb8e8, hair: 0x2a4a8a, pants: 0x2a4a8a }, accessories: ['backpack'] });
    case 'teacher': return base('teacher', 'teacher' + i, i + 2);
    case 'kid': return base(['noah', 'pip', 'leo', 'milo'][i % 4], 'kid' + i, i, { hair: ['messy', 'spiky', 'short', 'cap'][i % 4], accessories: [], proportions: { head: [1.4, 1.35, 1.35] } });
    case 'mayor': return base('elder', 'mayor' + i, i + 6, { colors: { shirt: 0x7a4fd6, sleeve: 0x7a4fd6, pants: 0x2a2a3a }, accessories: [{ type: 'sash', color: 0xf5c542 }, 'glasses'] });
    case 'police': return base('buzz', 'police' + i, i + 2, { hair: 'cap', text: 'POLICE', colors: { shirt: 0x1d3f8a, sleeve: 0x1d3f8a, pants: 0x14234d, hair: 0x14234d, shoes: 0x14181f } });
    case 'guard': return base('leo', 'guard' + i, i + 1, { hair: 'cap', text: 'GUARD', colors: { shirt: 0x5a6a7a, sleeve: 0x5a6a7a, pants: 0x2a3340, hair: 0x2a3340, shoes: 0x14181f } });
    default: return base('milo', 'x' + i, i);
  }
};
