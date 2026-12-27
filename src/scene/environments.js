/**
 * ENVIRONMENTS – complete 3D sets assembled from props.js
 * ---------------------------------------------------------------------------
 * Each builder returns:
 *   { group, lighting, spots: { name: [x, z, heading?] }, ground: y, bounds, update(t) }
 * `spots` are named marks for blocking characters (like tape marks on a set).
 *
 *   meadow        v1  flower meadow on a sky island, trees, clouds, distant cliffs
 *   skyIslands    v1  floating islands over a sea of clouds
 *   city          v3  pastel street with buildings, road, lamp posts, fountain plaza
 *   classroom     v3  desks, chalkboard, clock, tiled floor, cream/teal walls
 *   livingRoom    v3  granny's room: striped wallpaper, sofa, rug, frames, table
 *   treeVillage   v2  inside a giant hollow tree: ring platforms, mushroom houses, lantern, bridges
 */
import * as THREE from 'three';
import { hiCanvas, QUALITY } from '../core/quality.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { applySurface } from './textures.js';
import { SKY_ENVIRONMENTS } from './skyleague.js';
import { PETRYK_ENVIRONMENTS } from './petryk.js';
import { COURT_ENVIRONMENTS } from './court.js';
import { LUMEN_ENVIRONMENTS } from './lumen.js';
import { MEME_ENVIRONMENTS } from './memes.js';
import { MEMESTREET_ENVIRONMENTS } from './memestreet.js';
import { OGRE_ENVIRONMENTS } from './ogrevalley.js';
import { GORMLAND_ENVIRONMENTS } from './gormland.js';
import { GORMINSIDE_ENVIRONMENTS } from './gorminside.js';
import { HOG_ENVIRONMENTS } from './hogwarts.js';
import { HEAVEN_ENVIRONMENTS } from './heaven.js';
import { HIVE_ENVIRONMENTS } from './hive.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };

function cloudsRing(g, r, { count = 14, radius = 120, y = -6, size = 9, seed = 5 } = {}) {
  const R = rng(seed);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + R() * 0.3;
    const d = radius * (0.75 + R() * 0.5);
    place(g, P.cloud({ size: size * (0.7 + R() * 0.8), seed: seed + i }), Math.cos(a) * d, y + R() * 25, Math.sin(a) * d, R() * 3);
  }
}

export const ENVIRONMENTS = {
  studio() {
    // neutral cyclorama for motion/expression inspection: grid floor shows foot sliding
    const g = new THREE.Group();
    const c = hiCanvas(128);
    const x = c.getContext('2d'); x.fillStyle = '#e9edf3'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#c3cad6'; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    const cyc = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 60, 64, 1, true, Math.PI * 0.5, Math.PI), M(0xdfe6f0, 0.95, { side: THREE.BackSide, emissive: 0xb8c2d2, emissiveIntensity: 0.55 }));
    cyc.position.y = 30; cyc.receiveShadow = true; cyc.userData.openRim = 'studio backdrop'; g.add(cyc);
    return { group: g, lighting: 'sunny', ground: 0, spots: { center: [0, 0], left: [-4, 0], right: [4, 0], back: [0, -8], front: [0, 6] } };
  },

  meadow() {
    const g = new THREE.Group();
    g.add(P.grassField({ width: 90, depth: 90, count: 30000, flowers: 700 }));
    const r = rng(11);
    const treeSpots = [[-14, -18], [10, -22], [-24, -6], [22, -10], [-6, -32], [28, -30], [-30, -28], [16, -40]];
    treeSpots.forEach(([x, z], i) => place(g, P.tree({ height: 9 + r() * 6, crown: 3.4 + r() * 1.5, seed: 30 + i }), x, 0, z, r() * 6));
    for (let i = 0; i < 6; i++) place(g, P.pine({ height: 6 + r() * 4 }), -36 + i * 14 + r() * 4, 0, -46 - r() * 8); // behind the bush belt
    const near = [...treeSpots.map(([x, z]) => [x, z, 4.5])];
    for (let i = 0, n = 0; n < 8 && i < 80; i++) { const x = (r() - 0.5) * 60, z = -8 - r() * 30, s = 1.2 + r(); if (near.some(([qx, qz, qr]) => Math.hypot(x - qx, z - qz) < qr + s * 1.6)) continue; place(g, P.bush({ size: s, seed: 60 + n }), x, 0, z); near.push([x, z, s * 1.6]); n++; } // bushes never inside a tree
    // distant cliffs & islands give depth (aerial perspective via fog)
    for (let i = 0; i < 5; i++) {
      const isl = P.floatingIsland({ radius: 8 + r() * 6, depth: 26 + r() * 12, seed: 70 + i, trees: 2 });
      place(g, isl, -90 + i * 45 + r() * 10, 18 + r() * 20, -120 - r() * 40);
    }
    g.add(P.worldIsland({ rx: 78, rz: 78, keep: [48, 56], seed: 11 }));                 // the meadow ends in a natural edge, not in a straight cut
    cloudsRing(g, r, { count: 18, radius: 130, y: -14, size: 10 });
    return { group: g, lighting: 'sunny', lens: 'epic', ground: 0, spots: { center: [0, 0], left: [-3.5, 0.5], right: [3.5, 0], back: [0, -12], treeL: [-12, -14], farL: [-20, -20], farR: [18, -16] } };
  },

  skyIslands() {
    const g = new THREE.Group();
    const main = P.floatingIsland({ radius: 22, depth: 30, seed: 3, trees: 6 });
    g.add(main);
    const r = rng(21);
    const isl = [[0, 0, 0, 24, 32]];
    for (let i = 0, n = 0; n < 9 && i < 200; i++) { // rejection: islands never interpenetrate
      const a = r() * Math.PI * 2, d = 50 + r() * 70, rad = 6 + r() * 10, dep = 15 + r() * 20, x = Math.cos(a) * d, y = -10 + r() * 40, z = Math.sin(a) * d - 40;
      if (isl.some(([qx, qy, qz, qr, qd]) => Math.hypot(x - qx, z - qz) < qr + rad + 10 && y - dep < qy + 12 && qy - qd < y + 12)) continue;
      place(g, P.floatingIsland({ radius: rad, depth: dep, seed: 80 + n, trees: 2 }), x, y, z); isl.push([x, y, z, rad, dep]); n++;
    }
    cloudsRing(g, r, { count: 26, radius: 70, y: -30, size: 14, seed: 9 });
    return { group: g, lighting: 'sunny', lens: 'epic', ground: 0.6, spots: { center: [0, 0], edge: [0, 16], left: [-6, 4], right: [6, 4] } };
  },

  city() {
    const g = new THREE.Group();
    g.add(P.road({ length: 260, width: 14 }));
    for (const s of [-1, 1]) place(g, P.sidewalk({ length: 260, width: 9 }), s * 11.5, 0, 0);
    const pastel = [0xf6d6a8, 0xbfe3f5, 0xf5c4d4, 0xd8f0c8, 0xe8dcf8, 0xfff0b8, 0xc8e8e8];
    const r = rng(5);
    for (const s of [-1, 1]) {
      for (let z = -120; z < 60; z += 13) {
        const h = 14 + r() * 22;
        place(g, P.building({ w: 12, h, d: 11, color: pastel[Math.floor(r() * pastel.length)] }), s * 22.5, 0, z, 0);
      }
    }
    // skyline (far towers, cool blue → read as distance)
    for (let i = 0; i < 12; i++) place(g, P.building({ w: 14, h: 50 + r() * 50, d: 14, color: 0x9fd2f2 }), -80 + i * 15, 0, -170 - r() * 30);
    // lamps stand at the building side of the sidewalk so street-level cameras stay clear
    for (let z = -91; z < 40; z += 18) for (const s of [-1, 1]) place(g, P.lampPost({ height: 9 }), s * 15.6, 0.4, z, s > 0 ? Math.PI : 0);
    for (let z = -94; z < 40; z += 18) for (const s of [-1, 1]) place(g, P.tree({ height: 7, crown: 2.6, curve: 0.1, seed: Math.floor(z) + s * 3 }), s * 13.2, 0.4, z); // crowns clear the facades (x ±16.5)
    place(g, P.hydrant(), 9.5, 0.4, 6);
    place(g, P.car({ color: 0xf2c230 }), -3.5, 0, -30);
    place(g, P.car({ color: 0x5fb0ff }), 3.5, 0, -62, Math.PI);
    place(g, P.billboard({}), 0, 30, -128);
    // the city stands on its own piece of land: parks around the blocks, turning circles where the street ends
    if (!QUALITY.classic) {
      g.add(P.worldIsland({ rx: 125, rz: 240, z: -60, keep: [32, 150], trees: 60, bushes: 90, seed: 15 }));
      const loop = new THREE.Mesh(new THREE.CircleGeometry(15, 48), M(0x3a3d46, 0.95, { surface: 'asphalt', repeat: 6 })); loop.rotation.x = -Math.PI / 2; loop.position.set(0, 0.012, 134); loop.receiveShadow = true; g.add(loop);
      place(g, P.flowerBed({ length: 7, seed: 4 }), 0, 0, 136); place(g, P.tree({ height: 8, crown: 3, seed: 91 }), 0, 0, 128);
    }
    // plaza with fountain at the far end
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(30, 48), M(0xdfe6f0, 0.7)); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, -95); plaza.receiveShadow = true; g.add(plaza);
    place(g, P.fountain({ radius: 6 }), 0, 0, -95);
    return { group: g, lighting: 'sunny', lens: 'epic', ground: 0.4, heightAt: (x, z) => (Math.abs(x) > 6.9 && Math.abs(x) < 16 && Math.hypot(x, z + 95) > 30 ? 0.4 : 0), spots: { walkStart: [11, 20], walkEnd: [11, -10], sidewalkR: [11, 4], sidewalkL: [-11, 4], roadCenter: [0, 0], plaza: [0, -84] } };
  },

  classroom() {
    const g = new THREE.Group();
    const W = 40, D = 34, H = 16;
    const c = hiCanvas(64);
    const x = c.getContext('2d'); x.fillStyle = '#f6f8fb'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d8dde6'; x.lineWidth = 2; x.strokeRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 4, D / 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), applySurface(new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }), 'plastic', 4)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    const wallMat = M(0xfaf1d8, 0.9), stripe = M(0x7fd8d0, 0.8);
    const wall = (w, x0, z0, ry) => {
      const o = new THREE.Group();
      o.add(new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat).translateY(H / 2));
      o.add(new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), stripe).translateY(1.6).translateZ(0.02));
      o.traverse((m) => { if (m.isMesh) m.receiveShadow = true; });
      return place(g, o, x0, 0, z0, ry);
    };
    wall(W, 0, -D / 2, 0); wall(D, -W / 2, 0, Math.PI / 2); wall(D, W / 2, 0, -Math.PI / 2);
    const board = P.chalkboard({ w: 18, h: 6.5 }); place(g, board, 0, 8, -D / 2 + 0.2);
    place(g, P.wallClock({}), -13, 11, -D / 2 + 0.2);
    const palette = [0x8a5adf, 0x3fa7ff, 0xff7a3a, 0x3fc27a];
    let i = 0;
    for (let row = 0; row < 3; row++) for (let col = -1; col <= 1; col++) {
      place(g, P.desk({}), col * 10, 0, -4 + row * 7.5);
      place(g, P.chair({ color: palette[i++ % palette.length] }), col * 10, 0, -1.5 + row * 7.5, Math.PI);
    }
    place(g, P.desk({ color: 0xd9a56a }), 12, 0, -11, 0);
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), M(0xe02a2a, 0.35)); apple.position.set(13, 2.7, -11); apple.castShadow = true; g.add(apple);
    return { group: g, lighting: 'softIndoor', ground: 0, board, spots: { board: [0, -13], teacherDesk: [12, -13.5], seat1: [-10, -1.5], seat2: [0, -1.5], seat3: [10, -1.5], aisle: [-5, 4] } };
  },

  livingRoom() {
    const g = new THREE.Group();
    const W = 34, D = 26, H = 15;
    const c = hiCanvas(128, 128);
    const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e8d4f4' : '#f4e6fb'; x.fillRect(i * 16, 0, 16, 128); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1);
    const wm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M(0xb7835a, 0.6, { surface: 'wood', repeat: 5 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wm); back.position.set(0, H / 2, -D / 2); back.receiveShadow = true; g.add(back);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wm); side.position.set(-W / 2, H / 2, 0); side.rotation.y = Math.PI / 2; side.receiveShadow = true; g.add(side);
    place(g, P.stripedRug({ w: 16, d: 11 }), 0, 0, 0);
    place(g, P.sofa({}), 0, 0, -9.5);
    place(g, P.pictureFrame({}), -4, 9, -D / 2 + 0.15);
    place(g, P.pictureFrame({ w: 4, h: 2.6, art: ['#5fd0a0', '#ffd84a'] }), 4, 9.5, -D / 2 + 0.15);
    place(g, P.table({}), 0, 0, -2);
    const lamp = new THREE.Group();
    lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 7, 10), M(0x5a3a22)).translateY(3.5));
    lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 1.6, 20, 1, true), M(0xfff6e0, 0.6, { emissive: 0xffe9b0, emissiveIntensity: 0.5, side: THREE.DoubleSide })).translateY(7.4));
    place(g, lamp, -11, 0, -9);
    return { group: g, lighting: 'softIndoor', ground: 0, spots: { sofa: [0.6, -8.7], sofaR: [2.5, -8.7], rug: [0, 3], door: [12, 8] } };
  },

  treeVillage() {
    const g = new THREE.Group();
    const R = 46, Hh = 120;
    const bark = hiCanvas(256, 256);
    const x = bark.getContext('2d'); x.fillStyle = '#7a4a26'; x.fillRect(0, 0, 256, 256);
    const rb = rng(77); for (let i = 0; i < 60; i++) { x.fillStyle = i % 2 ? 'rgba(60,30,10,0.35)' : 'rgba(160,100,50,0.25)'; x.fillRect(rb() * 256, 0, 3 + rb() * 8, 256); }
    const bt = new THREE.CanvasTexture(bark); bt.colorSpace = THREE.SRGBColorSpace; bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(10, 3);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.1, Hh, 48, 1, true), applySurface(new THREE.MeshStandardMaterial({ map: bt, side: THREE.BackSide, roughness: 0.9 }), 'bark', 6));
    trunk.position.y = Hh / 2 - 20; trunk.receiveShadow = true; trunk.userData.shell = true; g.add(trunk);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R * 1.1, 48), M(0x6a9a3a, 0.9, { surface: 'grass', repeat: 20 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -20; g.add(floor);
    // the trunk ends in leaves above and in roots below; the main platform stands on its own stump
    place(g, P.treeCrown({ r: R + 1, hole: 15, height: 20, seed: 5 }), 0, 99, 0);
    place(g, P.rootFlare({ r: R * 1.08, inside: true, height: 26, spread: 15, n: 17, seed: 7 }), 0, -20, 0);
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(9, 7, 20, 40), M(0x7a4a26, 0.92, { surface: 'bark', repeat: 3 })); stump.position.y = -10.6; stump.castShadow = stump.receiveShadow = true; stump.userData.shell = true; g.add(stump);
    place(g, P.rootFlare({ r: 7.4, height: 9, spread: 8, n: 9, seed: 9 }), 0, -20, 0);
    // main platform (where the action happens) + ring platforms above
    g.add(P.woodPlatform({ radius: 16, railing: true }));
    const r = rng(9);
    const caps = [0xd94a8c, 0xe0352f, 0x6a5adf, 0x3fa7ff, 0xf2a13a, 0x5fcf8a];
    for (let lvl = 1; lvl <= 4; lvl++) {
      const y = lvl * 16;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 6, 3.2, 6, 64), M(0xc98c46, 0.7)); ring.rotation.x = Math.PI / 2; ring.position.y = y; ring.scale.z = 0.25; ring.receiveShadow = true; ring.userData.hollow = true; g.add(ring);
      // boards from the ring to the bark, on brackets: every storey is held by the trunk
      const deck = new THREE.Mesh(new THREE.LatheGeometry([[R - 8, -0.35], [R + 1.5, -0.35], [R + 1.5, 0.62], [R - 8, 0.62], [R - 8, -0.35]].map(([a, b]) => new THREE.Vector2(a, b)), 72), M(0xb87a3a, 0.75, { surface: 'wood', repeat: 10, side: THREE.DoubleSide })); deck.position.y = y; deck.castShadow = deck.receiveShadow = true; deck.userData.shell = true; g.add(deck);
      for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * Math.PI * 2 + lvl * 0.4, br = new THREE.Mesh(P.rbox(0.9, 0.9, 11, 0.12), M(0x8a5a32, 0.8, { surface: 'wood' })); br.position.set(Math.cos(a) * (R - 3.4), y - 3.2, Math.sin(a) * (R - 3.4)); br.rotation.order = 'YXZ'; br.rotation.y = Math.PI / 2 - a; br.rotation.x = 0.6; br.castShadow = true; br.userData.shell = true; g.add(br); }
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + lvl * 0.4;
        place(g, P.mushroomHouse({ size: 3.6 + r() * 1.5, capColor: caps[(k + lvl) % caps.length] }), Math.cos(a) * (R - 6), y + 0.8, Math.sin(a) * (R - 6), -a + Math.PI / 2);
      }
    }
    // houses on the BACK half of the platform only: the +Z side stays free for cameras
    for (let k = 0; k < 4; k++) { // spaced along the back arc: neighbours never interpenetrate
      const a = Math.PI * (1.12 + k * 0.253);
      place(g, P.mushroomHouse({ size: 3.8 + r() * 0.8, capColor: caps[k % caps.length] }), Math.cos(a) * 13, 0, Math.sin(a) * 13, -a - Math.PI / 2);
    }
    for (const [mx, mz] of [[-5.5, -4], [-2, -5.6], [2, -5.6], [5.5, -4]]) place(g, P.mushroom({ height: 2.2 + r(), capColor: [0x5fd0ff, 0xb070ff][mx > 0 ? 1 : 0], glow: true, spots: false }), mx, 0, mz);
    const lan = P.lantern({ size: 4 }); place(g, lan, 0, 46.5, 0); // hangs from the highest bridge
    { const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 15, 8), M(0xd9c9a3, 0.9, { surface: 'fabric' })); cord.position.y = 57; cord.userData.shell = true; g.add(cord); }
    [[32, 0, 0.35, 76], [48, 20, 0, 65], [64, 0, 2.2, 76]].forEach(([y, x, ry, length]) => { const b = P.ropeBridge({ length }); b.userData.shell = true; place(g, b, x, y + 0.5, 0, ry); });   // from ring to ring, both ends on the boards
    // light shafts through the opening of the crown: soft in every direction, no visible edges
    const ray = hiCanvas(64, 256), rx = ray.getContext('2d'), rg = rx.createLinearGradient(0, 0, 64, 0); [[0, 0], [0.25, 0.28], [0.5, 1], [0.75, 0.28], [1, 0]].forEach(([k, a]) => rg.addColorStop(k, `rgba(255,255,255,${a})`)); rx.fillStyle = rg; rx.fillRect(0, 0, 64, 256);
    rx.globalCompositeOperation = 'destination-in'; const rv = rx.createLinearGradient(0, 0, 0, 256); [[0, 0], [0.2, 1], [0.6, 0.6], [1, 0]].forEach(([k, a]) => rv.addColorStop(k, `rgba(0,0,0,${a})`)); rx.fillStyle = rv; rx.fillRect(0, 0, 64, 256);
    const rayT = new THREE.CanvasTexture(ray); rayT.colorSpace = THREE.SRGBColorSpace;
    for (let k = 0; k < 7; k++) {
      const shaft = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: rayT, color: 0xfff0b8, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      for (const a of [0, 1.05, 2.1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(7 + r() * 5, 105), m); q.rotation.y = a; q.userData.shell = true; shaft.add(q); }
      shaft.position.set((r() - 0.5) * 24, 46, (r() - 0.5) * 24 - 6); shaft.rotation.z = (r() - 0.5) * 0.5; shaft.userData.shell = true; g.add(shaft);
    }
    return { group: g, lighting: 'warmInterior', ground: 0, spots: { center: [0, 0], front: [0, 8], left: [-6, 4], right: [6, 4], back: [0, -8] } };
  },

  /** Football stadium (theme: fútbol / soccer / deporte). Field length along X, camera side +Z, crowd behind (−Z). */
  soccerField() {
    const g = new THREE.Group();
    const c = hiCanvas(512, 64);
    const x = c.getContext('2d');
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#4fa83a' : '#5cba44'; x.fillRect(i * (512 / 12), 0, 512 / 12 + 1, 64); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const turf = new THREE.Mesh(new THREE.PlaneGeometry(130, 100), applySurface(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 'turf', 24));
    turf.rotation.x = -Math.PI / 2; turf.receiveShadow = true; g.add(turf);
    g.add(P.worldIsland({ rx: 92, rz: 78, keep: [66, 51], color: 0x57b041, seed: 21, trees: 34 }));   // park around the pitch, natural edge
    const line = M(0xffffff, 0.6, { surface: 'none' }), y = 0.02;
    let li = 0; const strip = (w, d, px, pz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), line); m.rotation.x = -Math.PI / 2; m.position.set(px, y + (li++) * 0.006, pz); /* each line 0.006 higher: crossings never z-fight */ m.receiveShadow = true; g.add(m); };
    const L = 30, W = 20;
    strip(0.3, 2 * W, 0, 0); strip(2 * L, 0.3, 0, W); strip(2 * L, 0.3, 0, -W); strip(0.3, 2 * W, -L, 0); strip(0.3, 2 * W, L, 0);
    for (const s of [-1, 1]) { strip(0.3, 18, s * (L - 8), 0); strip(8, 0.3, s * (L - 4), 9); strip(8, 0.3, s * (L - 4), -9); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 6.5, 64), line); ring.rotation.x = -Math.PI / 2; ring.position.y = y + 0.11; g.add(ring);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), line); dot.rotation.x = -Math.PI / 2; dot.position.y = y + 0.12; g.add(dot);
    place(g, P.soccerGoal({}), -L, 0, 0, 0);
    place(g, P.soccerGoal({}), L, 0, 0, Math.PI);
    // ad boards + crowd behind the far touchline, floodlights in the corners
    const ads = [0xe94b3c, 0x2d63c8, 0xf3c623, 0x3fae5a, 0xd457b8];
    for (let i = 0; i < 10; i++) place(g, new THREE.Mesh(P.rbox(6.6, 1.4, 0.3, 0.08), M(ads[i % ads.length], 0.5, { emissive: ads[i % ads.length], emissiveIntensity: 0.15 })), -33 + i * 7.2 + 1.8, 0.7, -W - 3);
    place(g, P.stands({ length: 84, rows: 7 }), 0, 0, -W - 6);
    for (const s of [-1, 1]) { place(g, P.stands({ length: 46, rows: 6, seed: s > 0 ? 7 : 9 }), s * (L + 12), 0, 0, -s * Math.PI / 2); place(g, P.floodlight({}), s * 44, 0, -36, 0); }
    return { group: g, lighting: 'sunny', lens: 'epic', ground: 0, spots: { center: [0, 0], kickoff: [0, 0], left: [-3.5, 1], right: [3.5, 0], penaltyR: [19, 0], penaltyL: [-19, 0], goalR: [27, 0], goalL: [-27, 0], keeperR: [28.6, 0], keeperL: [-28.6, 0], wingL: [-8, 8], wingR: [8, 8], bench: [-6, 14] } };
  },

  /** Farm (theme: granja / agricultura / campo). Crops behind the action, barn far left, tractor right. */
  farm() {
    const g = new THREE.Group();
    g.add(P.grassField({ width: 110, depth: 110, count: 24000, flowers: 300 }));
    const r = rng(31);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(5, 60), M(0x9a6a40, 0.95, { surface: 'soil', repeat: 6 })); path.rotation.x = -Math.PI / 2; path.rotation.z = 0.35; path.position.set(-8, 0.03, -10); path.receiveShadow = true; g.add(path);
    place(g, P.crops({ rows: 6, length: 22, kind: 'cabbage' }), 4, 0, -14);
    place(g, P.crops({ rows: 4, length: 22, kind: 'corn', seed: 8 }), 4, 0, -30);
    place(g, P.barn({}), -22, 0, -30, 0.45);
    place(g, P.tractor({}), 21, 0, -11, -0.7); // clear of the side fence
    // fence with a gate gap (x ∈ [-1, 5]) so characters can walk into the field
    place(g, P.fence({ length: 11 }), -6.5, 0, -5.5); place(g, P.fence({ length: 11 }), 10.5, 0, -5.5);
    place(g, P.fence({ length: 18 }), 17.5, 0, -16, Math.PI / 2);
    for (let i = 0; i < 4; i++) place(g, P.hayBale({}), -12 + r() * 4, 0, -11 - i * 3.4, r() * 0.25); // spaced: bales never interpenetrate
    const treeSpots = [[-41, -21], [30, -36], [-40, -48], [12, -52], [38, -20]]; // clear of the barn
    treeSpots.forEach(([tx, tz], i) => place(g, P.tree({ height: 10 + r() * 5, crown: 3.8 + r() * 1.2, seed: 50 + i }), tx, 0, tz, r() * 6));
    for (let i = 0; i < 7; i++) place(g, P.pine({ height: 7 + r() * 5 }), -50 + i * 17 + r() * 5, 0, -66 - r() * 8);
    g.add(P.worldIsland({ rx: 92, rz: 98, keep: [56, 80], seed: 31, trees: 30 }));
    cloudsRing(g, r, { count: 16, radius: 150, y: 14, size: 10 });
    return { group: g, lighting: 'sunny', lens: 'epic', ground: 0, spots: { center: [0, 0], left: [-3.5, 0.5], right: [3.5, 0], field: [2, -7.5], path: [-6, -2], barnDoor: [-18, -22], tractor: [15, -9], hay: [-9, -8], fence: [10, -3.5] } };
  },

  /**
   * Gravity-optional town ("In this town…"): a toy main street where houses are tied to rocks with ropes,
   * some houses, cows, a car and a bench float and bob, clouds hang low. Road runs along Z (x ∈ [-5, 5]).
   */
  /**
   * floatTown v2 – "In this town gravity is optional". Built at the references' scale: a character is ~6.6
   * studs, a house 2–3 times taller, apartment blocks and a far skyline gigantic, plus floating islands with
   * whole neighbourhoods tied to the ground. The street runs along Z (road ±7, sidewalks to ±12, front yards
   * to ±18, houses at ±25). Dozens of floating townspeople, bunting, flower beds, fences, mailboxes.
   */
  floatTown() {
    const g = new THREE.Group(), r = rng(91), tickers = [];
    const keep = (o) => { o.traverse((c) => { if (c.userData.tick) tickers.push(c); }); return o; };
    // ── ground: lawn (fine texture) + short dense grass in the yards + road with markings + tiled sidewalks with curbs
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), M(0x63b83f, 0.95, { surface: 'grass', repeat: 140 })); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; g.add(lawn);
    for (const sx of [-1, 1]) {
      place(g, P.grassField({ width: 6, depth: 120, count: 9000, flowers: 220, height: 0.42, seed: sx > 0 ? 3 : 5, colors: [0x5cb83a, 0x6cc63a, 0x4fae2f, 0x86d64a] }), sx * 15.2, 0.01, -5);
      place(g, P.grassField({ width: 40, depth: 140, count: 7000, flowers: 260, height: 0.5, seed: sx > 0 ? 8 : 9 }), sx * 52, 0.01, -15);
    }
    place(g, P.road({ length: 112, width: 14 }), 0, 0.02, 4);
    for (const s of [-1, 1]) {
      place(g, P.sidewalk({ length: 112, width: 5 }), s * 9.5, 0, 4);
    }
    // plaza at the end of the street (fountain, bench, flower beds)
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(17, 48), M(0xe3d8c2, 0.9, { surface: 'stone', repeat: 8 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, -66); plaza.receiveShadow = true; g.add(plaza);
    place(g, P.fountain({ radius: 3.5 }), 0, 0, -68);
    const bench = new THREE.Group();
    bench.add(new THREE.Mesh(P.rbox(5, 0.25, 1.2, 0.08), M(0xb07a46, 0.6, { surface: 'wood' }))).children[0].position.y = 1.0;
    const back = new THREE.Mesh(P.rbox(5, 1.0, 0.2, 0.06), M(0xb07a46, 0.6, { surface: 'wood' })); back.position.set(0, 1.6, -0.55); bench.add(back);
    for (const sx of [-2.2, 2.2]) { const l = new THREE.Mesh(P.rbox(0.2, 1.0, 1.0, 0.04), M(0x34384a, 0.5)); l.position.set(sx, 0.5, 0); bench.add(l); }
    bench.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    place(g, bench, -9, 0, -58, 0.5);
    for (const [x, z, ry] of [[9, -60, -0.5], [-12, -72, 1.1], [12, -73, -1.1]]) place(g, P.flowerBed({ length: 7, seed: x + z }), x, 0, z, ry);
    // ── ropes tying houses (and anything else) to the ground
    // ropes: from a ground anchor (rock / stake) to an anchor ring that MOVES with what it holds.
    // b = [x,y,z] (fixed) or an Object3D marker (house anchor ring): those ropes are rebuilt every frame.
    const ropes = [], RM = M(0xd9c9a3, 0.85, { surface: 'knit' }), solids = [];
    const ropeGeo = (A, B, sag) => { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(A.clone().lerp(B, u).add(new THREE.Vector3(0, -4 * sag * A.distanceTo(B) * u * (1 - u), 0))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.12, 6); };
    const rope = (a, b, sag = 0.06) => {
      const A = new THREE.Vector3(...a), dyn = b?.isObject3D, B = dyn ? b.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(...b);
      const m = new THREE.Mesh(ropeGeo(A, B, sag), RM); m.castShadow = true; g.add(m);
      if (dyn) { ropes.push({ m, A, obj: b, sag, last: B.clone() }); let o = b; while (o.parent && o.parent !== g) o = o.parent; m.userData.attachedTo = o; }
      for (let i = 1; i < 12; i++) { const q = A.clone().lerp(B, i / 12); solids.push(new THREE.Box3(q.clone().subScalar(0.9), q.clone().addScalar(0.9))); } // the crowd keeps clear of ropes
      return m;
    };
    // ── no-clipping placement: every solid piece books its volume; random pieces (crowd, towers, stakes) only go where free
    const reserve = (o, pad = 0.4, bobA = 0) => { g.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(o, true).expandByScalar(pad); bx.min.y -= bobA; bx.max.y += bobA; solids.push(bx); return o; };
    const free = (bx) => !solids.some((q) => q.intersectsBox(bx));
    const box = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    solids.push(box(-12.6, -1, -60, 12.6, 11, 60)); // the street corridor (the cast acts there)
    const stake = (x, z, seed) => { // a rock stake, moved to the nearest free spot (spiral search)
      for (let k = 0; k < 60; k++) { const a = k * 2.4, d = k * 1.2, sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d; if (free(box(sx - 1.6, -1, sz - 1.6, sx + 1.6, 3, sz + 1.6))) { reserve(place(g, P.rock({ size: 1.4, seed }), sx, 0.6, sz), 0.1); return [sx, sz]; } }
      place(g, P.rock({ size: 1.4, seed }), x, 0.6, z); return [x, z];
    };
    // ── houses: front row (big, 2–3 floors) + back row of apartment blocks
    const cols = [[0xf2d9b0, 0xe94b3c], [0xcfe8f5, 0x2d63c8], [0xf7e2a0, 0x3fae5a], [0xf6d0e4, 0xd457b8], [0xe8e0f7, 0x7b4fd6], [0xf9d7b8, 0xf27b3d], [0xd8f2e4, 0x34bfae]];
    const rows = [14, -6, -26, -46];
    const floatH = { '-1,-26': 7, '1,-6': 0, '1,-46': 9, '-1,14': 0, '1,14': 4 };
    let hi = 0;
    for (const sx of [-1, 1]) for (const z of rows) {
      const [c, roof] = cols[hi % cols.length], fl = floatH[sx + ',' + z] || 0, ry = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      const hh = 11 + (hi % 3) * 2.5;
      const h = reserve(keep(place(g, P.house({ w: 15, h: hh, d: 12, color: c, roof, float: fl, seed: hi }), sx * 25, 0, z, ry)), 0.2, fl ? 0.3 : 0);
      // yard: picket fence with a gate, path, flower bed, mailbox, hedge, and the rock the house is tied to
      for (const dz of [-5.5, 5.5]) place(g, P.fence({ length: 7, height: 1.4, color: 0xffffff }), sx * 12.6, 0, z + dz, Math.PI / 2);
      const path = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.2), M(0xd8cdb8, 0.9, { surface: 'stone', repeat: 2 })); path.rotation.x = -Math.PI / 2; path.position.set(sx * 15.4, 0.04, z); path.receiveShadow = true; g.add(path);
      place(g, P.mailbox({ color: [0x2d63c8, 0xe94b3c, 0x3fae5a][hi % 3] }), sx * 12.9, 0, z + 2.4, sx < 0 ? Math.PI / 2 : -Math.PI / 2);
      place(g, P.flowerBed({ length: 4, seed: hi + 30 }), sx * 16.2, 0, z - 4.6);
      place(g, P.hedge({ length: 13 }), sx * 21, 0, z + (z === 14 ? 10 : -10), Math.PI / 2); // property line between lots
      const rk = [sx * 14.4, z + 5.2];
      place(g, P.rock({ size: 1.4, seed: 40 + hi }), rk[0], 0.6, rk[1]);
      if (fl) { g.updateMatrixWorld(true); const A = new THREE.Vector3(rk[0], 1.5, rk[1]); const near = h.userData.anchors.slice().sort((a, b) => a.getWorldPosition(new THREE.Vector3()).distanceTo(A) - b.getWorldPosition(new THREE.Vector3()).distanceTo(A))[0]; rope([rk[0], 1.5, rk[1]], near, 0.015); }
      else rope([rk[0], 1.5, rk[1]], [sx * 18.95, 2.4, z + 3.5], 0.1); // grounded house: tied to a ring on its front wall
      // back row: tall apartment block (gigantic next to a character), behind a clear strip at |x| ≈ 37
      reserve(place(g, P.building({ w: 12, h: 30 + r() * 22, d: 14, color: [0xcfe8f5, 0xf7e2a0, 0xf6d0e4, 0xe8e0f7, 0xd8f2e4][hi % 5] }), sx * (54 + r() * 4), 0, z - 4 + r() * 4));
      hi++;
    }
    // far skyline at the end of the street (aerial perspective washes it out)
    for (let i = 0; i < 14; i++) reserve(place(g, P.skyscraper({ w: 9 + r() * 5, h: 55 + r() * 80, d: 14, color: [0xcfe8f5, 0xbfe0ff, 0xe8e0f7, 0xf2d9b0][i % 4], seed: i }), -110 + i * 17 + r() * 2, 0, -150 - r() * 30), 0.2);
    // street furniture: lamps (with hanging points for jars), trees, bunting from lamp to lamp, hydrants, kerbs, benches
    const lamps = [];
    for (const z of [10, -10, -30, -50]) for (const sx of [-1, 1]) { reserve(place(g, P.lampPost({ height: 9 }), sx * 7.9, 0.4, z, -sx * Math.PI / 2), 0.1); lamps.push([sx * 6.2, 7.8, z]); } // arms over the street; lamps[] = where a jar hangs
    for (const z of [4, -16, -36]) for (const sx of [-1, 1]) reserve(place(g, P.tree({ height: 12 + r() * 3, crown: 4.2, seed: 60 + z + sx }), sx * 10.6, 0.4, z, r() * 6), 0.3); // planted in the sidewalk
    for (const z of [10, -10, -30]) place(g, P.bunting({ a: [-7.9, 9.0, z], b: [7.9, 9.0, z], sag: 1.4, seed: z }), 0, 0, 0);
    for (const [x, z] of [[8.2, 2], [-8.2, -24], [8.2, -44]]) place(g, P.hydrant(), x, 0.4, z);
    for (const sx of [-1, 1]) place(g, P.curb({ length: 112 }), sx * 6.8, 0, 4);            // raised kerbs
    for (const [x, z] of [[-11.6, -8], [11.6, -26], [-11.6, 18], [11.6, -3]]) place(g, P.bench({}), x, 0.4, z, x < 0 ? Math.PI / 2 : -Math.PI / 2); // benches facing the street
    for (const [y, rad, sp, k] of [[46, 40, 0.035, 0], [58, 70, 0.025, 1], [38, 55, -0.03, 2]]) keep(place(g, P.birdFlock({ radius: rad, speed: sp, seed: 7 + k, count: 7 + k * 2 }), k * 10 - 10, y + 30, -40 - k * 15));
    keep(place(g, P.pollen({ count: 1400, size: [44, 20, 110], seed: 4 }), 0, 0, -12));
    // ── the sky: floating houses on long ropes, islands with whole neighbourhoods, cows, cars, a crowd
    const bobbers = [];
    const sky = (o, a, f, ph) => { bobbers.push([o, a, f, ph]); return o; };
    // sky houses over the clear strip |x| = 37.5 (between the front yards and the back blocks), above every roof
    for (const [x, y, z, ry, k] of [[-37.5, 42, -36, 0.05, 0], [37.5, 40, -70, -0.08, 1], [-37.5, 46, -95, 0.1, 2], [37.5, 34, 4, -0.05, 3]]) {
      const [c, roof] = cols[(k + 3) % cols.length];
      const sh = reserve(sky(place(g, P.house({ w: 12, h: 10, d: 10, color: c, roof, seed: 80 + k, foundation: 'earth' }), x, y, z, ry), 0.8, 0.08, k), 0.4, 0.8);
      g.updateMatrixWorld(true);
      // two ropes from the outer anchor rings straight down-and-out to stakes in the strip
      const out = sh.userData.anchors.map((a) => [a, a.getWorldPosition(new THREE.Vector3())]).sort((p, q) => Math.abs(q[1].x) - Math.abs(p[1].x)).slice(0, 2);
      for (const [a, w] of out) { const [gx, gz] = stake(Math.sign(x) * 38, w.z + Math.sign(w.z - z) * 4, 90 + k); rope([gx, 1.5, gz], a, 0.01); }
    }
    for (const [x, y, z, rad, k] of [[-95, 62, -120, 22, 0], [105, 78, -80, 26, 1], [-10, 125, -95, 34, 2], [-60, 110, -40, 16, 3]]) {
      const isl = sky(place(g, P.floatingIsland({ radius: rad, depth: rad * 1.1, seed: 20 + k, trees: 3 }), x, y, z), 1.2, 0.05, k);
      // houses on the island: rejection sampling so no house touches another house or a tree (no clipping)
      const taken = isl.children.filter((o) => o.userData.occluder).map((t) => [t.position.x, t.position.z, 3.4]);
      for (let i = 0, tries = 0; i < Math.round(rad / 5) && tries < 200; tries++) {
        const a = r() * 6.28, d = r() * rad * 0.62, px = Math.cos(a) * d, pz = Math.sin(a) * d;
        if (taken.some(([qx, qz, qr]) => Math.hypot(px - qx, pz - qz) < qr + 5.2)) continue;
        const [c, roof] = cols[(i + k) % cols.length]; place(isl, P.house({ w: 7, h: 7, d: 6, color: c, roof, seed: 200 + i + k * 10 }), px, 0.6, pz, r() * 6); taken.push([px, pz, 5.2]); i++;
      }
      reserve(isl, 0.5, 1.2);
      for (let i = 0; i < 3; i++) { // ropes from rings in the island's rock belly straight down to stakes below
        const a = (i / 3) * 6.28 + k, ring = new THREE.Object3D(); ring.position.set(Math.cos(a) * rad * 0.5, -0.5 - rad * 1.1 * 0.3, Math.sin(a) * rad * 0.5); isl.add(ring);
        const [gx, gz] = stake(x + Math.cos(a) * rad * 0.7, z + Math.sin(a) * rad * 0.7, 120 + i + k * 3); g.updateMatrixWorld(true); rope([gx, 1.5, gz], ring, 0.004);
      }
    }
    // ── the mega-horizon: a ring of colossal glass towers, then soft hills/mountains, all washed by the exponential haze
    for (let i = 0, n = 0; n < 26 && i < 80; i++) {
      const a = (i / 26) * Math.PI * 2 + r() * 0.1, d = 195 + r() * 35, w = 18 + r() * 12, dd = 16 + r() * 8, hgt = 80 + r() * 110, x = Math.sin(a) * d, z = Math.cos(a) * d - 20;
      if (!free(box(x - w * 0.75, 0, z - w * 0.75, x + w * 0.75, hgt * 1.2, z + w * 0.75))) continue;
      reserve(place(g, P.skyscraper({ w, h: hgt, d: dd, color: [0xcfe8f5, 0xbfe0ff, 0xe8e0f7, 0xd8f2e4][n % 4], seed: 50 + n }), x, 0, z, r() * 3), 0.5); n++;
    }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + r() * 0.2, d = 350 + r() * 20, big = i % 3 === 0; { const hl = P.hill({ radius: 55 + r() * 30, height: big ? 95 + r() * 40 : 35 + r() * 30, color: [0x6fa860, 0x7fb56a, 0x5f9a5a][i % 3], snow: big, seed: 70 + i }); hl.userData.terrain = true; place(g, hl, Math.sin(a) * d, -2, Math.cos(a) * d - 20); } }
    // ── megastructures and a far range of snowy mountains: dim silhouettes deep in the haze (kilometres of distance)
    { const rr = rng(777); for (let i = 0, n = 0; n < 7 && i < 40; i++) {
      const a = (n / 7) * Math.PI * 2 + 0.3 + rr() * 0.25, d = 275 + rr() * 60, w = 30 + rr() * 16, hgt = 240 + rr() * 120, x = Math.sin(a) * d, z = Math.cos(a) * d - 20;
      if (!free(box(x - w * 0.8, 0, z - w * 0.8, x + w * 0.8, hgt * 1.2, z + w * 0.8))) continue;
      reserve(place(g, P.skyscraper({ w, h: hgt, d: w * 0.8, color: [0xc9def0, 0xd6e6f5, 0xcbd9ee, 0xdbe9f3][n % 4], seed: 150 + n }), x, 0, z, rr() * 3), 0.5); n++;
    }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2 + rr() * 0.3, d = 395 + rr() * 25, hl = P.hill({ radius: 80 + rr() * 30, height: 150 + rr() * 90, color: 0x7d9bb0, snow: true, seed: 170 + i }); hl.userData.terrain = true; place(g, hl, Math.sin(a) * d, -2, Math.cos(a) * d - 20); } }
    // ── secondary things with a life of their own: each floats on its own phase-shifted sine (height) and tumbles
    //    very slowly on all three axes around its centre. Its whole tumbling sphere is booked in `solids`, so a
    //    drifting car, bench or rock can never touch a house, a tree, a rope, the crowd or another drifter.
    const drifters = [], r2 = rng(404);
    const flyer = (o, x, y, z, ry, amp, f, ph, rz = 0, { tilt = 0.12, spin = 0.05 } = {}) => {
      o.rotation.z = rz; place(g, o, x, y, z, ry); g.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(o, true), c = bb.getCenter(new THREE.Vector3()), R = bb.getSize(new THREE.Vector3()).length() / 2 + 1.2; // margin: the old crowd reserved only ±1.8 around arms that reach ±2.6
      const bx = box(c.x - R, c.y - R - amp, c.z - R, c.x + R, c.y + R + amp, c.z + R);
      if (!free(bx)) { g.remove(o); return null; }
      solids.push(bx);
      g.remove(o); o.position.sub(c); const pv = new THREE.Group(); pv.position.copy(c); pv.add(o); g.add(pv); // pivot = the object's centre
      drifters.push({ pv, y0: c.y, amp, f, ph, tilt, spin, f2: f * (1.3 + r2() * 0.5), f3: f * (0.8 + r2() * 0.5), ph2: r2() * 6.28, ph3: r2() * 6.28 });
      return pv;
    };
    flyer(P.cow({}), -30, 12, -16, 0.8, 0.5, 0.18, 0);
    flyer(P.cow({ seed: 7 }), 34, 18, -34, -1.2, 0.6, 0.15, 2, 0.25);
    flyer(P.cow({ seed: 9 }), -20, 30, -60, 2.2, 0.7, 0.12, 4);
    flyer(P.car({ color: 0x34bfae }), -3, 14, -58, 0.4, 0.4, 0.2, 1, Math.PI * 0.9);
    flyer(P.car({ color: 0xf3c623 }), 16, 30, -20, -0.7, 0.5, 0.14, 3, 0.5);
    // standing neighbours on the sidewalks (wearing brick shoes, of course)
    const shirts = [0xe94b3c, 0xf3c623, 0x3fae5a, 0x2d63c8, 0xd457b8, 0xf27b3d, 0x34bfae, 0x7b4fd6, 0xffffff], pants = [0x34384a, 0x2d63c8, 0x6b4a2a, 0x2b2523, 0x3fae5a], skins = [0xf2c9a0, 0xd9a577, 0xa8714a, 0xf6d7b8], hairs = [0x5a3a22, 0x2b2523, 0xe0b050, 0xb5452f, 0xdddddd];
    [22, 12, -12, -20, -32, -40, -52, -54].forEach((z, i) => place(g, P.townsperson({ shirt: shirts[(i * 3) % shirts.length], pants: pants[i % pants.length], skin: skins[(i + 1) % skins.length], hair: hairs[i % hairs.length], pose: 'stand', seed: 60 + i }), (i % 2 ? 1 : -1) * (10.4 + r()), 0.25, z, (i % 2 ? -1 : 1) * 1.2)); // never next to the rock close-up at z≈0
    const crowd0 = [];
    // floating crowd: only where free (never inside a house, a tree, an island, or the street corridor below 11)
    for (let i = 0, n = 0; n < 46 && i < 400; i++) {
      const x = (r() - 0.5) * 90, z = 24 - r() * 110, y = 2 + r() * 34, amp = 0.4 + r() * 0.5;
      if (!free(box(x - 1.8, y - amp - 0.3, z - 1.8, x + 1.8, y + 6.8 + amp, z + 1.8))) continue;
      const p = keep(place(g, P.townsperson({ shirt: shirts[n % shirts.length], pants: pants[n % pants.length], skin: skins[n % skins.length], hair: hairs[n % hairs.length], seed: n + 3 }), x, y, z, Math.atan2(-x, 30 - z) + (r() - 0.5) * 0.8));
      sky(p, amp, 0.15 + r() * 0.12, r() * 6); solids.push(box(x - 1.8, y - amp, z - 1.8, x + 1.8, y + 6.8 + amp, z + 1.8)); crowd0.push([x, y, z, amp]); n++;
    }
    // arms reach ±3.7 and the first crowd only booked ±1.8: pad them for everything placed from here on (the first crowd itself is unchanged)
    for (const [x, y, z, a] of crowd0) solids.push(box(x - 3.8, y - a, z - 3.8, x + 3.8, y + a + 7, z + 3.8));
    // ── the hook: a gigantic floating CITY of people. Over the street, over the yards and far into the distance, ~150 more
    //    townspeople rise and sink on their own slow, large sines (2.5–6 studs, 5–9 s per cycle). Each one books its
    //    whole vertical column, so nobody ever touches a house, a tree, a rope, an island or another person.
    { const r3 = rng(555), colX = (x, y, z, a) => box(x - 4.0, y - a - 0.3, z - 4.0, x + 4.0, y + a + 7, z + 4.0); // arms and tilt reach ±3.7
      for (let i = 0, n = 0; n < 150 && i < 4000; i++) {
        const lane = r3(), x = lane < 0.42 ? (r3() - 0.5) * 22 : (r3() < 0.5 ? -1 : 1) * (12 + r3() * 52), z = 42 - r3() * 175, amp = 2.5 + r3() * 3.5, y = 12 + amp + r3() * (lane < 0.42 ? 38 : 52);
        if (!free(colX(x, y, z, amp))) continue;
        const k = n + 80, p = keep(place(g, P.townsperson({ shirt: shirts[k % shirts.length], pants: pants[(k * 2) % pants.length], skin: skins[(k * 3) % skins.length], hair: hairs[(k * 5) % hairs.length], seed: k }), x, y, z, Math.atan2(-x, 30 - z) + (r3() - 0.5) * 1.2));
        p.rotation.z = (r3() - 0.5) * 0.3; sky(p, amp, 0.11 + r3() * 0.11, r3() * 6.28); solids.push(colX(x, y, z, amp)); n++;
      } }
    // the sky is full of lost things: cars, benches, street lamps, bicycles, grassy rocks, crates, little trees and pets,
    // in the mid-distance and far behind, each one rejected if its tumbling sphere would touch anything already placed
    const lost = [
      [() => P.car({ color: [0xe94b3c, 0x2d63c8, 0xf27b3d, 0x7b4fd6][Math.floor(r2() * 4)] }), 4, 1],
      [() => P.bench({}), 4, 1],
      [() => P.lampPost({ height: 9 }), 3, 1],
      [() => P.bicycle({ color: [0xe94b3c, 0x34bfae, 0xf3c623][Math.floor(r2() * 3)] }), 5, 1],
      [() => P.grassRock({ size: 1.8 + r2() * 1.6, seed: Math.floor(r2() * 99) }), 6, 1],
      [() => P.crate({ size: 1.4 + r2() * 0.9 }), 7, 1],
      [() => P.tree({ height: 4.2, crown: 1.9, seed: Math.floor(r2() * 99) }), 5, 1],
      [() => P.dog({ color: [0xc8894a, 0xe8d9b8, 0x5a3a22][Math.floor(r2() * 3)] }), 4, 1],
      [() => P.cow({ seed: Math.floor(r2() * 90) }), 2, 1],
    ];
    for (const [make, count] of lost) {
      for (let n = 0, tries = 0; n < count && tries < 80; tries++) {
        const far = r2() < 0.45, x = (r2() < 0.5 ? -1 : 1) * (far ? 26 + r2() * 46 : 14 + r2() * 18), z = 30 - r2() * (far ? 150 : 110), y = (far ? 8 : 15) + r2() * (far ? 40 : 22);
        const ok = flyer(make(), x, y, z, r2() * 6.28, 0.45 + r2() * 0.5, 0.1 + r2() * 0.12, r2() * 6.28, (r2() - 0.5) * 0.4, { tilt: 0.1 + r2() * 0.14, spin: (r2() < 0.5 ? -1 : 1) * (0.04 + r2() * 0.05) });
        if (ok) n++;
      }
    }
    // clouds in three layers: low puffs among the floating houses, mid cumulus, very high thin stratus
    cloudsRing(g, r, { count: 14, radius: 95, y: 30, size: 11, seed: 34 });
    cloudsRing(g, r, { count: 26, radius: 150, y: 58, size: 18, seed: 12 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + r() * 0.3, d = 170 + r() * 80; place(g, P.cloud({ size: 26 + r() * 14, kind: 'stratus', seed: 300 + i }), Math.cos(a) * d, 175 + r() * 45, Math.sin(a) * d - 40, r() * 3); }
    const update = (t) => {
      for (const [o, a, f, ph] of bobbers) { o.userData.y0 ??= o.position.y; o.position.y = o.userData.y0 + Math.sin(t * f * 2 * Math.PI + ph) * a; }
      const W = 2 * Math.PI; // drifters: Math.sin(t·speed + offset)·amplitude in height, tilt on x and z, a slow turn on y (all deterministic in t)
      for (const d of drifters) d.pv.position.y = d.y0 + Math.sin(t * d.f * W + d.ph) * d.amp, d.pv.rotation.set(Math.sin(t * d.f2 * W + d.ph2) * d.tilt, d.ph + t * d.spin, Math.sin(t * d.f3 * W + d.ph3) * d.tilt);
      for (const o of tickers) o.userData.tick(t);
      const B = new THREE.Vector3();
      for (const R of ropes) { R.obj.getWorldPosition(B); if (B.distanceToSquared(R.last) > 1e-5) { R.m.geometry.dispose(); R.m.geometry = ropeGeo(R.A, B, R.sag); R.last.copy(B); } }
    };
    return {
      group: g, lighting: 'brightDay', lens: 'epic', ground: 0, update, lamps,
      cameraBounds: { x: [-11.4, 11.4] }, // the pulled-back epic lens must not push the camera into the front-row houses
      heightAt: (x, z) => (Math.abs(x) > 6.9 && Math.abs(x) < 12 && z > -52 && z < 60 ? 0.4 : 0), // sidewalks are 0.4 above the road
      spots: { center: [0, 0], street: [0, 8], streetFar: [0, -30], sidewalkL: [-9.5, 0], sidewalkR: [9.5, 0], houseL: [-15, -6], houseR: [15, -6], rockL: [-14.4, -0.8], plaza: [0, -58], bench: [-9, -57], cowSpot: [-30, -16], front: [0, 16] },
    };
  },
};

Object.assign(ENVIRONMENTS, SKY_ENVIRONMENTS, PETRYK_ENVIRONMENTS, COURT_ENVIRONMENTS, HEAVEN_ENVIRONMENTS, MEME_ENVIRONMENTS, MEMESTREET_ENVIRONMENTS, OGRE_ENVIRONMENTS, GORMLAND_ENVIRONMENTS, GORMINSIDE_ENVIRONMENTS, HIVE_ENVIRONMENTS, HOG_ENVIRONMENTS, LUMEN_ENVIRONMENTS); // Sky League, Petryk, Court, Heaven (Legends), Memes

export function buildEnvironment(name) {
  const f = ENVIRONMENTS[name];
  if (!f) throw new Error(`Unknown environment "${name}"`);
  const env = f();
  env.name = name;
  return env;
}
