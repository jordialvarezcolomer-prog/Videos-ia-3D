/**
 * CHARACTER PRESETS
 * ---------------------------------------------------------------------------
 * Data-only specs consumed by rig/Character.js. Colours were sampled by eye
 * from the reference frames (no exact pixel sampling under heavy compression).
 *
 *   id         reference                         silhouette notes
 *   noah       v1 protagonist (blue jacket)      messy brown hair, backpack, belt
 *   pip        v1 sidekick (goggles)             black hair, goggles on forehead, orange jacket, sash
 *   leo        v3 narrator kid                   brown hair, navy jacket + white sleeves
 *   milo       v3 sad boy (purple hoodie)        short brown hair, hoodie
 *   granny     v3 grandma                        white bun, glasses, pink cardigan
 *   teacher    v3 teacher                        glasses, teal jacket, khaki
 *   elder      v2 village elder                  white hair, green robe, gold chain
 *   buzz       v2 bee-costume kid                yellow/black
 *
 * Proportions use Roblox-like studs: torso 2×2×1, limbs 1×2×1, head ≈ 1.25.
 * Variants: `variant(base, overrides)` builds a new spec without copying code.
 */
export const CHARACTERS = {
  noah: {
    id: 'noah', name: 'Noah', ref: 'v1',
    colors: { skin: 0xf2c59b, hair: 0x7a4422, shirt: 0x2d63c8, sleeve: 0x2d63c8, inner: 0xf3efe6, belt: 0x5a3a1e, buckle: 0xd9b24a, pants: 0x93582c, shoes: 0x4a2d16 },
    hair: 'messy', accessories: ['backpack'],
  },
  pip: {
    id: 'pip', name: 'Pip', ref: 'v1',
    colors: { skin: 0xf0c296, hair: 0x1f1a1c, shirt: 0xe4572e, sleeve: 0xf27b3d, inner: 0xd9463a, belt: 0x4a2a14, buckle: 0xd9b24a, pants: 0x3f7a3c, shoes: 0x3a2614 },
    hair: 'spiky', accessories: ['goggles', { type: 'sash', color: 0x8b2a1d }],
  },
  leo: {
    id: 'leo', name: 'Leo', ref: 'v3',
    colors: { skin: 0xf6d2b0, hair: 0x7b4a2a, shirt: 0x283a7a, sleeve: 0xf4f4f6, cuff: 0xf4f4f6, inner: 0xffffff, pants: 0x6d9ad6, shoes: 0xf2f2f2 },
    hair: 'messy', accessories: [],
  },
  milo: {
    id: 'milo', name: 'Milo', ref: 'v3',
    colors: { skin: 0xf6d2b0, hair: 0x6b3a22, shirt: 0x7b4fd6, sleeve: 0x7b4fd6, inner: 0x8f66e0, pants: 0x34384a, shoes: 0xeeeeee },
    hair: 'short', accessories: [],
  },
  granny: {
    id: 'granny', name: 'Granny', ref: 'v3',
    colors: { skin: 0xf6d6bc, hair: 0xf1f1f4, shirt: 0xd457b8, sleeve: 0xd457b8, inner: 0xffffff, pants: 0x8b6bd1, shoes: 0x7a4a2a },
    hair: 'bun', accessories: ['glasses'],
  },
  teacher: {
    id: 'teacher', name: 'Mr. Reed', ref: 'v3',
    colors: { skin: 0xf6d2b0, hair: 0x8a5a36, shirt: 0x34bfae, sleeve: 0x34bfae, inner: 0xffffff, pants: 0xd7c39a, shoes: 0x6b4a2a },
    hair: 'short', accessories: ['glasses'],
  },
  elder: {
    id: 'elder', name: 'Elder Oak', ref: 'v2',
    colors: { skin: 0xf3cfaa, hair: 0xf4f4f4, shirt: 0x2fa05a, sleeve: 0x2fa05a, inner: 0xf8f2dc, belt: 0xc8a12e, buckle: 0xf2d35b, pants: 0x2fa05a, shoes: 0x7a4a2a },
    hair: 'short', accessories: [{ type: 'scarf', color: 0xe2b93b }],
  },
  buzz: {
    id: 'buzz', name: 'Buzz', ref: 'v2',
    colors: { skin: 0xf0c296, hair: 0x1f1a1c, shirt: 0xf3c623, sleeve: 0xf3c623, inner: 0x1f1a1c, pants: 0x1f1a1c, shoes: 0xf3c623 },
    hair: 'cap', accessories: [],
  },
};

/** Build a variant: deep-merges colours, replaces other keys. */
export function variant(base, overrides) {
  const b = typeof base === 'string' ? CHARACTERS[base] : base;
  return { ...b, ...overrides, colors: { ...b.colors, ...(overrides.colors || {}) }, id: overrides.id || b.id + '_v' };
}
