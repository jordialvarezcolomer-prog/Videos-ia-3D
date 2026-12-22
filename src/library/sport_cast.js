/**
 * SPORT CAST – generic block-toy athletes for "every house is a sport" (original kits: no real clubs, brands or people).
 *  footballer(i)  green/white kit, number 9 (i=0) — keeper in yellow when i = 'gk'      baller(i)  orange basketball kit
 *  boxer(i)       red / blue trunks and tank top                  surfer    blue board shorts, bare arms, cap
 *  mechanic(i)    white-and-gold pit overalls, gold helmet cap     skater    pink hoodie, cap
 *  tennisPro(i)   whites, headband                                 rugbyPlayer(i, team)  maroon or navy hooped shirts
 */
import { variant } from './characters.js';

const SKIN = [0xf6d2b0, 0xf2c59b, 0xe0a878, 0xc68a5a, 0xa8693c];
const mk = (b, id, o) => variant(b, { id, hair: 'short', accessories: [], ...o, colors: { skin: SKIN[0], hair: 0x2b1b10, inner: undefined, belt: undefined, buckle: undefined, ...(o.colors || {}) } });
export const footballer = (i = 0) => mk('noah', 'fb' + i, { hair: ['spiky', 'short', 'messy'][i % 3], colors: { skin: SKIN[i % 5], hair: [0x14100c, 0x6a4a22, 0xc9a24a][i % 3], shirt: 0x2f9e46, sleeve: 0x2f9e46, pants: 0xffffff, shoes: 0x111111 }, kit: { number: [9, 7, 4, 10][i % 4], chest: [9, 7, 4, 10][i % 4], numColor: '#ffffff', numOutline: '#0a3a18', trim: 0xffffff } });
export const baller = (i = 0) => mk('milo', 'bb' + i, { hair: ['short', 'spiky'][i % 2], colors: { skin: SKIN[(i + 2) % 5], hair: 0x14100c, shirt: 0xf28a2a, sleeve: 0xf28a2a, pants: 0xf28a2a, shoes: 0xffffff }, kit: { number: [23, 11, 5][i % 3], chest: [23, 11, 5][i % 3], numColor: '#1a0d05', numOutline: '#ffffff', trim: 0x1a0d05 } });
export const boxer = (i = 0) => mk(i ? 'leo' : 'milo', 'bx' + i, { colors: { skin: SKIN[(i * 3) % 5], hair: 0x14100c, shirt: i ? 0x1c4fd0 : 0xd8202a, sleeve: i ? 0x1c4fd0 : 0xd8202a, pants: i ? 0x1c4fd0 : 0xd8202a, shoes: 0xffffff }, kit: { number: i ? 2 : 1, chest: i ? 2 : 1, numColor: '#ffffff', numOutline: '#10131c', trim: 0xffffff } });
export const surfer = () => mk('noah', 'surfer', { hair: 'messy', accessories: ['glasses'], colors: { skin: SKIN[2], hair: 0xc9a24a, shirt: SKIN[2], sleeve: SKIN[2], pants: 0x1c9ad6, shoes: SKIN[2] } });
export const mechanic = (i = 0) => mk(['noah', 'milo', 'leo', 'pip'][i % 4], 'mech' + i, { hair: 'cap', colors: { skin: SKIN[i % 5], hair: 0xe0b84a, shirt: 0xf4f2ee, sleeve: 0xf4f2ee, pants: 0xf4f2ee, shoes: 0x15151c }, kit: { chestText: 'PIT', numColor: '#e0b84a', numOutline: '#15151c', trim: 0xe0b84a } });
export const skater = () => mk('leo', 'skater', { hair: 'cap', colors: { skin: SKIN[1], hair: 0x15151c, shirt: 0xff3ea5, sleeve: 0xff3ea5, pants: 0x20242c, shoes: 0xffffff } });
export const tennisPro = (i = 0) => mk(i ? 'leo' : 'noah', 'tn' + i, { hair: 'short', colors: { skin: SKIN[(i * 2 + 1) % 5], hair: i ? 0x14100c : 0xc9a24a, shirt: 0xffffff, sleeve: 0xffffff, pants: i ? 0xffffff : 0xf4f4ff, shoes: 0xffffff } });
export const rugbyPlayer = (i = 0, team = 0) => mk(['noah', 'milo', 'leo', 'buzz'][i % 4], 'rg' + team + '_' + i, { hair: ['short', 'spiky'][i % 2], colors: { skin: SKIN[(i + team) % 5], hair: [0x2b1b10, 0x6a4a22][i % 2], shirt: team ? 0x1c3a8a : 0x8a1a1a, sleeve: team ? 0x1c3a8a : 0x8a1a1a, pants: 0xf2f2f2, shoes: 0x111111 }, kit: { number: [8, 3, 9, 12][i % 4] + team, chest: [8, 3, 9, 12][i % 4] + team, numColor: '#ffffff', numOutline: '#10131c', trim: 0xffffff } });
export const fan = (i = 0) => mk(['noah', 'milo', 'leo', 'pip'][i % 4], 'fan' + i, { hair: ['short', 'messy', 'spiky'][i % 3], colors: { skin: SKIN[i % 5], hair: [0x14100c, 0x6a4a22, 0xc9a24a][i % 3], shirt: [0xe94b3c, 0xf3c623, 0x2d63c8, 0x3fae5a][i % 4], sleeve: [0xe94b3c, 0xf3c623, 0x2d63c8, 0x3fae5a][i % 4], pants: 0x34518f, shoes: 0xffffff } });
