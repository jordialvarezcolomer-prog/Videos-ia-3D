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
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { applySurface } from './textures.js';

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
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); x.fillStyle = '#e9edf3'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#c3cad6'; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    const cyc = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 60, 64, 1, true, Math.PI * 0.5, Math.PI), M(0xdfe6f0, 0.95, { side: THREE.BackSide, emissive: 0xb8c2d2, emissiveIntensity: 0.55 }));
    cyc.position.y = 30; cyc.receiveShadow = true; g.add(cyc);
    return { group: g, lighting: 'sunny', ground: 0, spots: { center: [0, 0], left: [-4, 0], right: [4, 0], back: [0, -8], front: [0, 6] } };
  },

  meadow() {
    const g = new THREE.Group();
    g.add(P.grassField({ width: 90, depth: 90, count: 30000, flowers: 700 }));
    const r = rng(11);
    const treeSpots = [[-14, -18], [10, -22], [-24, -6], [22, -10], [-6, -32], [28, -30], [-30, -28], [16, -40]];
    treeSpots.forEach(([x, z], i) => place(g, P.tree({ height: 9 + r() * 6, crown: 3.4 + r() * 1.5, seed: 30 + i }), x, 0, z, r() * 6));
    for (let i = 0; i < 6; i++) place(g, P.pine({ height: 6 + r() * 4 }), -36 + i * 14 + r() * 4, 0, -44 - r() * 8);
    for (let i = 0; i < 8; i++) place(g, P.bush({ size: 1.2 + r(), seed: 60 + i }), (r() - 0.5) * 60, 0, -8 - r() * 30);
    // distant cliffs & islands give depth (aerial perspective via fog)
    for (let i = 0; i < 5; i++) {
      const isl = P.floatingIsland({ radius: 8 + r() * 6, depth: 26 + r() * 12, seed: 70 + i, trees: 2 });
      place(g, isl, -90 + i * 45 + r() * 10, 18 + r() * 20, -120 - r() * 40);
    }
    cloudsRing(g, r, { count: 18, radius: 110, y: -4, size: 10 });
    return { group: g, lighting: 'sunny', ground: 0, spots: { center: [0, 0], left: [-3.5, 0.5], right: [3.5, 0], back: [0, -12], treeL: [-12, -14], farL: [-20, -20], farR: [18, -16] } };
  },

  skyIslands() {
    const g = new THREE.Group();
    const main = P.floatingIsland({ radius: 22, depth: 30, seed: 3, trees: 6 });
    g.add(main);
    const r = rng(21);
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, d = 50 + r() * 70;
      place(g, P.floatingIsland({ radius: 6 + r() * 10, depth: 15 + r() * 20, seed: 80 + i, trees: 2 }), Math.cos(a) * d, -10 + r() * 40, Math.sin(a) * d - 40);
    }
    cloudsRing(g, r, { count: 26, radius: 70, y: -30, size: 14, seed: 9 });
    return { group: g, lighting: 'sunny', ground: 0.6, spots: { center: [0, 0], edge: [0, 16], left: [-6, 4], right: [6, 4] } };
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
    for (let z = -94; z < 40; z += 18) for (const s of [-1, 1]) place(g, P.tree({ height: 7, crown: 2.6, curve: 0.1, seed: Math.floor(z) + s * 3 }), s * 14.5, 0.4, z);
    place(g, P.hydrant(), 9.5, 0.4, 6);
    place(g, P.car({ color: 0xf2c230 }), -3.5, 0, -30);
    place(g, P.car({ color: 0x5fb0ff }), 3.5, 0, -62, Math.PI);
    place(g, P.billboard({}), 0, 30, -128);
    // plaza with fountain at the far end
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(30, 48), M(0xdfe6f0, 0.7)); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, -95); plaza.receiveShadow = true; g.add(plaza);
    place(g, P.fountain({ radius: 6 }), 0, 0, -95);
    return { group: g, lighting: 'sunny', ground: 0.4, spots: { walkStart: [11, 20], walkEnd: [11, -10], sidewalkR: [11, 4], sidewalkL: [-11, 4], roadCenter: [0, 0], plaza: [0, -84] } };
  },

  classroom() {
    const g = new THREE.Group();
    const W = 40, D = 34, H = 16;
    const c = document.createElement('canvas'); c.width = c.height = 64;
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
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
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
    const bark = document.createElement('canvas'); bark.width = 256; bark.height = 256;
    const x = bark.getContext('2d'); x.fillStyle = '#7a4a26'; x.fillRect(0, 0, 256, 256);
    const rb = rng(77); for (let i = 0; i < 60; i++) { x.fillStyle = i % 2 ? 'rgba(60,30,10,0.35)' : 'rgba(160,100,50,0.25)'; x.fillRect(rb() * 256, 0, 3 + rb() * 8, 256); }
    const bt = new THREE.CanvasTexture(bark); bt.colorSpace = THREE.SRGBColorSpace; bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(10, 3);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.1, Hh, 48, 1, true), applySurface(new THREE.MeshStandardMaterial({ map: bt, side: THREE.BackSide, roughness: 0.9 }), 'bark', 6));
    trunk.position.y = Hh / 2 - 20; trunk.receiveShadow = true; g.add(trunk);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R * 1.1, 48), M(0x6a9a3a, 0.9, { surface: 'grass', repeat: 20 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -20; g.add(floor);
    // main platform (where the action happens) + ring platforms above
    g.add(P.woodPlatform({ radius: 16, railing: true }));
    const r = rng(9);
    const caps = [0xd94a8c, 0xe0352f, 0x6a5adf, 0x3fa7ff, 0xf2a13a, 0x5fcf8a];
    for (let lvl = 1; lvl <= 4; lvl++) {
      const y = lvl * 16;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 6, 3.2, 6, 64), M(0xc98c46, 0.7)); ring.rotation.x = Math.PI / 2; ring.position.y = y; ring.scale.z = 0.25; ring.receiveShadow = true; g.add(ring);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + lvl * 0.4;
        place(g, P.mushroomHouse({ size: 3.6 + r() * 1.5, capColor: caps[(k + lvl) % caps.length] }), Math.cos(a) * (R - 6), y + 0.8, Math.sin(a) * (R - 6), -a + Math.PI / 2);
      }
    }
    // houses on the BACK half of the platform only: the +Z side stays free for cameras
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (1.08 + k * 0.21);
      place(g, P.mushroomHouse({ size: 4 + r() * 2, capColor: caps[k % caps.length] }), Math.cos(a) * 12, 0, Math.sin(a) * 12, -a - Math.PI / 2);
    }
    for (let k = 0; k < 4; k++) place(g, P.mushroom({ height: 2.2 + r(), capColor: [0x5fd0ff, 0xb070ff][k % 2], glow: true, spots: false }), -8 + k * 5, 0, -10 - (k % 2) * 2);
    const lan = P.lantern({ size: 4 }); place(g, lan, 0, 42, 0);
    for (let k = 0; k < 3; k++) { const b = P.ropeBridge({ length: 36 }); place(g, b, 0, 24 + k * 16, 0, k * 1.1); }
    // canopy light shafts (additive cones)
    for (let k = 0; k < 6; k++) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.5, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      shaft.position.set((r() - 0.5) * 50, 40, (r() - 0.5) * 50 - 10); shaft.rotation.z = (r() - 0.5) * 0.3; g.add(shaft);
    }
    return { group: g, lighting: 'warmInterior', ground: 0, spots: { center: [0, 0], front: [0, 8], left: [-6, 4], right: [6, 4], back: [0, -8] } };
  },

  /** Football stadium (theme: fútbol / soccer / deporte). Field length along X, camera side +Z, crowd behind (−Z). */
  soccerField() {
    const g = new THREE.Group();
    const c = document.createElement('canvas'); c.width = 512; c.height = 64;
    const x = c.getContext('2d');
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#4fa83a' : '#5cba44'; x.fillRect(i * (512 / 12), 0, 512 / 12 + 1, 64); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const turf = new THREE.Mesh(new THREE.PlaneGeometry(130, 100), applySurface(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 'turf', 24));
    turf.rotation.x = -Math.PI / 2; turf.receiveShadow = true; g.add(turf);
    const line = M(0xffffff, 0.6, { surface: 'none' }), y = 0.02;
    const strip = (w, d, px, pz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), line); m.rotation.x = -Math.PI / 2; m.position.set(px, y, pz); m.receiveShadow = true; g.add(m); };
    const L = 30, W = 20;
    strip(0.3, 2 * W, 0, 0); strip(2 * L, 0.3, 0, W); strip(2 * L, 0.3, 0, -W); strip(0.3, 2 * W, -L, 0); strip(0.3, 2 * W, L, 0);
    for (const s of [-1, 1]) { strip(0.3, 18, s * (L - 8), 0); strip(8, 0.3, s * (L - 4), 9); strip(8, 0.3, s * (L - 4), -9); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 6.5, 64), line); ring.rotation.x = -Math.PI / 2; ring.position.y = y; g.add(ring);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), line); dot.rotation.x = -Math.PI / 2; dot.position.y = y; g.add(dot);
    place(g, P.soccerGoal({}), -L, 0, 0, 0);
    place(g, P.soccerGoal({}), L, 0, 0, Math.PI);
    // ad boards + crowd behind the far touchline, floodlights in the corners
    const ads = [0xe94b3c, 0x2d63c8, 0xf3c623, 0x3fae5a, 0xd457b8];
    for (let i = 0; i < 10; i++) place(g, new THREE.Mesh(P.rbox(6.6, 1.4, 0.3, 0.08), M(ads[i % ads.length], 0.5, { emissive: ads[i % ads.length], emissiveIntensity: 0.15 })), -33 + i * 7.2 + 1.8, 0.7, -W - 3);
    place(g, P.stands({ length: 84, rows: 7 }), 0, 0, -W - 6);
    for (const s of [-1, 1]) { place(g, P.stands({ length: 46, rows: 6, seed: s > 0 ? 7 : 9 }), s * (L + 12), 0, 0, -s * Math.PI / 2); place(g, P.floodlight({}), s * 44, 0, -36, 0); }
    return { group: g, lighting: 'sunny', ground: 0, spots: { center: [0, 0], kickoff: [0, 0], left: [-3.5, 1], right: [3.5, 0], penaltyR: [19, 0], penaltyL: [-19, 0], goalR: [27, 0], goalL: [-27, 0], keeperR: [28.6, 0], keeperL: [-28.6, 0], wingL: [-8, 8], wingR: [8, 8], bench: [-6, 14] } };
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
    place(g, P.tractor({}), 20, 0, -12, -0.7);
    // fence with a gate gap (x ∈ [-1, 5]) so characters can walk into the field
    place(g, P.fence({ length: 11 }), -6.5, 0, -5.5); place(g, P.fence({ length: 11 }), 10.5, 0, -5.5);
    place(g, P.fence({ length: 18 }), 17.5, 0, -16, Math.PI / 2);
    for (let i = 0; i < 4; i++) place(g, P.hayBale({}), -12 + r() * 4, 0, -12 - i * 2.6 + r(), r() * 0.6);
    const treeSpots = [[-36, -26], [30, -36], [-40, -48], [12, -52], [38, -20]];
    treeSpots.forEach(([tx, tz], i) => place(g, P.tree({ height: 10 + r() * 5, crown: 3.8 + r() * 1.2, seed: 50 + i }), tx, 0, tz, r() * 6));
    for (let i = 0; i < 7; i++) place(g, P.pine({ height: 7 + r() * 5 }), -50 + i * 17 + r() * 5, 0, -66 - r() * 8);
    cloudsRing(g, r, { count: 16, radius: 120, y: 10, size: 10 });
    return { group: g, lighting: 'sunny', ground: 0, spots: { center: [0, 0], left: [-3.5, 0.5], right: [3.5, 0], field: [2, -7.5], path: [-6, -2], barnDoor: [-18, -22], tractor: [15, -9], hay: [-9, -8], fence: [10, -3.5] } };
  },

  /**
   * Gravity-optional town ("In this town…"): a toy main street where houses are tied to rocks with ropes,
   * some houses, cows, a car and a bench float and bob, clouds hang low. Road runs along Z (x ∈ [-5, 5]).
   */
  floatTown() {
    const g = new THREE.Group(), r = rng(91), bobbers = [];
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), M(0x5cb33c, 0.95, { surface: 'grass', repeat: 30 })); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; g.add(lawn);
    for (const sx of [-1, 1]) place(g, P.grassField({ width: 56, depth: 150, count: 11000, flowers: 160, height: 0.55, seed: sx > 0 ? 3 : 5 }), sx * 38, 0, -20);
    place(g, P.road({ length: 160, width: 10 }), 0, 0.02, -20, Math.PI / 2);
    for (const s of [-1, 1]) place(g, P.sidewalk({ length: 160, width: 4 }), s * 7, 0.03, -20, Math.PI / 2);
    const rope = (a, b, sag = 0.06) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), pts = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(A.clone().lerp(B, u).add(new THREE.Vector3(0, -4 * sag * A.distanceTo(B) * u * (1 - u), 0))); }
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 6), M(0xd9c9a3, 0.85, { surface: 'knit' })); m.castShadow = true; g.add(m); return m;
    };
    const cols = [[0xf2d9b0, 0xe94b3c], [0xcfe8f5, 0x2d63c8], [0xf7e2a0, 0x3fae5a], [0xf6d0e4, 0xd457b8], [0xe8e0f7, 0x7b4fd6], [0xf9d7b8, 0xf27b3d]];
    const houses = [[-15, -6, 0], [15, -6, 0], [-15, -22, 4.5], [15, -24, 0], [-15, -40, 0], [15, -42, 6], [-16, 10, 0], [16, 12, 3]];
    houses.forEach(([x, z, fl], i) => {
      const [c, roof] = cols[i % cols.length], ry = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      const h = place(g, P.house({ color: c, roof, float: fl, seed: i }), x, 0, z, ry);
      const rx = x + (x < 0 ? 5.5 : -5.5) * 0 + (x < 0 ? -1 : 1) * 1.5, rz = z + 5.2;
      place(g, P.rock({ size: 1.3, seed: 40 + i }), rx, 0.6, rz);
      rope([rx, 1.4, rz], [x + (x < 0 ? 1.5 : -1.5), 2.2 + fl, z + 2.6], fl ? 0.02 : 0.12);
    });
    // floating cows / car / bench (bob), tied or not
    const cowA = place(g, P.cow({}), -26, 7, -14, 0.8); bobbers.push([cowA, 0.5, 0.18, 0]);
    const cowB = place(g, P.cow({ seed: 7 }), 30, 11, -30, -1.2); cowB.rotation.z = 0.25; bobbers.push([cowB, 0.6, 0.15, 2]);
    const car = place(g, P.car({ color: 0x34bfae }), -3, 9, -55, 0.4); car.rotation.z = Math.PI * 0.9; bobbers.push([car, 0.4, 0.2, 1]);
    // plaza with a bench and a lamp at the end of the street
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(9, 40), M(0xd8cdb8, 0.9, { surface: 'stone', repeat: 4 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.04, -66); plaza.receiveShadow = true; g.add(plaza);
    place(g, P.fountain({ radius: 3 }), 0, 0, -66);
    const bench = new THREE.Group();
    bench.add(new THREE.Mesh(P.rbox(5, 0.25, 1.2, 0.08), M(0xb07a46, 0.6, { surface: 'wood' }))).children[0].position.y = 1.0;
    const back = new THREE.Mesh(P.rbox(5, 1.0, 0.2, 0.06), M(0xb07a46, 0.6, { surface: 'wood' })); back.position.set(0, 1.6, -0.55); bench.add(back);
    for (const sx of [-2.2, 2.2]) { const l = new THREE.Mesh(P.rbox(0.2, 1.0, 1.0, 0.04), M(0x34384a, 0.5)); l.position.set(sx, 0.5, 0); bench.add(l); }
    bench.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    place(g, bench, -9, 0, -58, 0.5);
    for (const [x, z] of [[-6.5, -8], [6.5, -8], [-6.5, -28], [6.5, -28], [-6.5, -48], [6.5, -48]]) place(g, P.lampPost({ height: 7 }), x, 0, z);
    [[-26, -2], [26, 2], [-30, -32], [32, -52], [-24, 22], [28, 26]].forEach(([x, z], i) => place(g, P.tree({ height: 9 + r() * 3, seed: 60 + i }), x, 0, z, r() * 6));
    for (let i = 0; i < 9; i++) place(g, P.pine({ height: 7 + r() * 5 }), -60 + i * 15 + r() * 4, 0, -90 - r() * 8);
    cloudsRing(g, r, { count: 18, radius: 90, y: 22, size: 11, seed: 12 });
    const update = (t) => { for (const [o, a, f, ph] of bobbers) { o.userData.y0 ??= o.position.y; o.position.y = o.userData.y0 + Math.sin(t * f * 2 * Math.PI + ph) * a; } };
    return { group: g, lighting: 'sunny', ground: 0, update, spots: { center: [0, 0], street: [0, 8], streetFar: [0, -30], sidewalkL: [-6.5, 0], sidewalkR: [6.5, 0], houseL: [-11, -6], houseR: [11, -6], rockL: [-13.5, -0.8], plaza: [0, -58], bench: [-9, -57], cowSpot: [-26, -14], front: [0, 16] } };
  },
};

export function buildEnvironment(name) {
  const f = ENVIRONMENTS[name];
  if (!f) throw new Error(`Unknown environment "${name}"`);
  const env = f();
  env.name = name;
  return env;
}
