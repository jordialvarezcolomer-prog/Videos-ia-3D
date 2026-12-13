/**
 * HEAVEN ENVIRONMENT – legendsHeaven: a marble town ABOVE THE CLOUDS ("In this town nobody is ever forgotten").
 *   One long avenue runs along −Z: the arch at the entrance (z=+46), the legends' round stages every ~34 studs, white-and-gold houses,
 *   columns, golden trees and lanterns on both sides, and at the far end (z≈−206) a portal of stars and a black hole for Hawking.
 *   Below and around: a sea of clouds, with banks of cloud hugging the plaza. Doves cross the sky.
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const box = (g, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true; g.add(m); return m; };

/** the legends' stages: centre [x,z], name and years on the plaque (public, well-known facts only) */
export const LEGENDS = {
  kobe:     { at: [0, 0],      name: 'KOBE BRYANT',     years: '1978 · 2020', accent: 0xfdb927 },
  jota:     { at: [-7, -34],   name: 'DIOGO JOTA',      years: '1996 · 2025', accent: 0xe03a4a },
  maradona: { at: [7, -68],    name: 'DIEGO MARADONA',  years: '1960 · 2020', accent: 0x74c0f0 },
  avicii:   { at: [-7, -102],  name: 'AVICII',          years: '1989 · 2018', accent: 0x66e0ff },
  mj:       { at: [7, -136],   name: 'MICHAEL JACKSON', years: '1958 · 2009', accent: 0xe6e6f0 },
  hawking:  { at: [0, -172],   name: 'STEPHEN HAWKING', years: '1942 · 2018', accent: 0xa98bff },
};

export const HEAVEN_ENVIRONMENTS = {
  legendsHeaven() {
    const g = new THREE.Group(), R = rng(17);
    const Z0 = 50, Z1 = -214, W = 50;
    // ── the plaza: pale marble over a cloud base, with a gold-inlaid avenue ──
    const marble = M(0xe8dcc8, 0.4, { surface: 'stone', repeat: 20 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W * 2, 3, Z0 - Z1 + 16), marble); slab.position.set(0, -1.5, (Z0 + Z1) / 2); slab.receiveShadow = true; g.add(slab);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(28, Z0 - Z1), M(0xf0e6d4, 0.35)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, (Z0 + Z1) / 2); road.receiveShadow = true; g.add(road);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.7, Z0 - Z1), M(0xf2c14e, 0.25, { metalness: 0.8 })); l.rotation.x = -Math.PI / 2; l.position.set(s * 14.4, 0.05, (Z0 + Z1) / 2); g.add(l); }
    // cloud banks hugging the edge of the plaza + a sea below
    for (let i = 0; i < 40; i++) {
      const side = i % 2 ? 1 : -1, z = Z0 + 10 - (i / 40) * (Z0 - Z1 + 20) + (R() - 0.5) * 6;
      place(g, P.cloud({ size: 14 + R() * 16, seed: 200 + i }), side * (W + 4 + R() * 22), -4 - R() * 6, z, R() * 6);
    }
    for (let i = 0; i < 26; i++) place(g, P.cloud({ size: 26 + R() * 40, seed: 300 + i }), (R() - 0.5) * 520, -50 - R() * 90, 40 - R() * 380, R() * 6);
    for (let i = 0; i < 14; i++) place(g, P.cloud({ size: 40 + R() * 40, seed: 400 + i, kind: 'stratus' }), (R() - 0.5) * 700, 70 + R() * 80, -60 - R() * 360, R() * 6);
    g.add(P.cloudSheet({ y: -26 }));
    // ── the gate ──
    place(g, P.heavenArch({ w: 36, h: 26 }), 0, 0, Z0 - 2);
    // ── columns + lanterns along the avenue ──
    for (let z = Z0 - 14; z > Z1 + 10; z -= 17) for (const s of [-1, 1]) { place(g, P.column({ h: 13, r: 0.8 }), s * 20, 0, z); place(g, P.lantern({ size: 0.9, color: 0xffd27a }), s * 20, 14.4, z); }
    // ── houses: white with gold roofs; golden trees between ──
    const roofs = [0xf2c14e, 0xe8b64a, 0xf6d98a, 0xe7a94a];
    for (let i = 0, z = Z0 - 20; z > Z1 + 8; i++, z -= 22) for (const s of [-1, 1]) {
      const d = 26 + R() * 8, w = 11 + R() * 7, h = 9 + R() * 7;
      place(g, P.house({ w, h, d: 10 + R() * 4, color: 0xfaf4ea, roof: roofs[(i + (s > 0 ? 2 : 0)) % 4], seed: 40 + i * 2 + (s > 0), wall: 'stucco', trim: 0xf2c14e }), s * (d + 4), 0, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (R() < 0.7) place(g, P.tree({ height: 8 + R() * 5, crown: 3.4 + R() * 1.4, leaf: [0xf6d46a, 0xffe08a, 0xffc9a0], seed: 60 + i, trunkColor: 0xb89a74 }), s * (21 + R() * 3), 0, z - 11 - R() * 3, R() * 6);
    }
    // ── the stages of the legends ──
    for (const k of Object.keys(LEGENDS)) { const L = LEGENDS[k]; place(g, P.legendStage({ r: 7.5, name: L.name, years: L.years, accent: L.accent, ray: true }), L.at[0], 0, L.at[1]); }
    // Avicii's deck and Hawking's cosmos
    place(g, P.cosmosGate({ r: 22 }), 0, 22, Z1 + 4);
    for (const s of [-1, 1]) place(g, P.column({ h: 30, r: 1.5 }), s * 30, 0, Z1 + 6);
    // ── life: doves, feathers and golden dust ──
    for (let i = 0; i < 6; i++) place(g, P.birdFlock({ count: 8, radius: 30 + i * 8, speed: 0.07 + i * 0.01, seed: i + 7, color: 0xffffff }), (R() - 0.5) * 160, 38 + R() * 50, -20 - R() * 170);
    place(g, P.pollen({ count: 900, size: [90, 30, 250], seed: 5, color: 0xfff0b8 }), 0, 1, -80);
    const lights = [];
    for (const k of ['kobe', 'jota', 'maradona', 'avicii', 'mj', 'hawking']) { const L = new THREE.PointLight(0xffe2a8, 110, 40, 1.6); L.position.set(LEGENDS[k].at[0], 12, LEGENDS[k].at[1] + 6); g.add(L); lights.push(L); }
    const spots = {}; for (const k of Object.keys(LEGENDS)) spots[k] = LEGENDS[k].at;
    return { group: g, lighting: 'heaven', lens: 'epic', ground: 0, spots, cameraBounds: { x: [-60, 60], z: [-230, 70] } };
  },
};
