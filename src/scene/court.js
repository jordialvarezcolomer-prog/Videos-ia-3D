/**
 * COURT ENVIRONMENT – petrykCourt: the Petryk courtroom (x ∈ [−42, 42], z ∈ [−32, 44], ceiling 24).
 *   judges' bench at the −Z end (judges sit behind it, facing +Z); the dock in the middle (z≈4); lawyers' tables on both sides;
 *   witness stand at the left of the bench; jury box along +X (three tiers, seats face −X); the public's pews behind a rail at +Z (they face −Z).
 */
import * as THREE from 'three';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';

const M = (c, r = 0.75, e) => toonMat(c, r, e);
const place = (g, o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); g.add(o); return o; };
const box = (g, w, h, d, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m; };

/** seat positions used by the episode: jury tiers, public pews, judges */
export const COURT = {
  judgeX: [-12, -6, 0, 6, 12, 18], judgeY: 3.2, judgeZ: -27.6,
  jury: (() => { const a = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) a.push([23.3 + r * 4, r * 1.5 + 0.05, -15.5 + i * 3.45 + 3.6, -Math.PI / 2]); return a; })(),
  gallery: (() => { const a = []; for (let r = 0; r < 5; r++) { const z = 16 + r * 4.6; for (let i = 0; i < 8; i++) a.push([-34 + i * 3.8, 0, z + 0.4, Math.PI]); for (let i = 0; i < 3; i++) a.push([5.6 + i * 3.8, 0, z + 0.4, Math.PI]); } return a; })(),
};

export const COURT_ENVIRONMENTS = {
  petrykCourt() {
    const g = new THREE.Group();
    const floorM = M(0xc08a52, 0.5, { surface: 'wood', repeat: 14 }), panel = M(0x7a4a26, 0.6, { surface: 'wood', repeat: 6 }), wallM = M(0xf0e2c2, 0.9);
    const X = 42, Z0 = -32, Z1 = 46, H = 24;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(X * 2 + 40, 260), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.02, 0); floor.receiveShadow = true; g.add(floor);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(10, 52), M(0x8a1f2d, 0.9, { surface: 'fabric', repeat: 6 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.03, 12); rug.receiveShadow = true; g.add(rug);
    // walls: cream plaster above, dark wood panelling below
    const wall = (w, x, z, ry) => { const g2 = new THREE.Group(); box(g2, w, H, 1, wallM, 0, H / 2, 0, false); box(g2, w, 8, 1.4, panel, 0, 4, 0.2, false); box(g2, w, 0.5, 1.7, M(0x5e3a1c, 0.5, { surface: 'wood' }), 0, 8.2, 0.3, false); g2.position.set(x, 0, z); g2.rotation.y = ry; g.add(g2); return g2; };
    wall(X * 2 + 2, 0, Z0 - 0.5, 0); wall(X * 2 + 2, 0, Z1 + 0.5, Math.PI); wall(Z1 - Z0 + 2, -X - 0.5, (Z0 + Z1) / 2, Math.PI / 2); wall(Z1 - Z0 + 2, X + 0.5, (Z0 + Z1) / 2, -Math.PI / 2);
    // tall windows with a bright pane on both side walls (and arches of light)
    const glow = new THREE.MeshBasicMaterial({ color: 0xdff0ff, toneMapped: false });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const z = -22 + i * 13;
      const w = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 10), glow); w.position.set(s * (X - 0.02), 14.5, z); w.rotation.y = -s * Math.PI / 2; g.add(w);
      box(g, 0.4, 10.6, 6.1, M(0xf6e9c8, 0.6), s * (X - 0.2), 14.5, z, false);
      box(g, 0.5, 10, 0.3, M(0xf6e9c8, 0.6), s * (X - 0.3), 14.5, z, false);
      box(g, 0.5, 0.3, 5.5, M(0xf6e9c8, 0.6), s * (X - 0.3), 14.5, z, false);
    }
    // ceiling with beams and chandeliers
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X * 2 + 4, Z1 - Z0 + 4), M(0xe4d4b0, 0.9, { emissive: 0x6a5a3a, emissiveIntensity: 0.4 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (Z0 + Z1) / 2); g.add(ceil);
    for (let i = 0; i < 7; i++) box(g, X * 2, 1.0, 1.4, M(0x5e3a1c, 0.7, { surface: 'wood' }), 0, H - 0.6, Z0 + 6 + i * 11, false);
    [[-22, -14], [22, -14], [0, 4], [-22, 18], [22, 22], [0, 30]].forEach(([x, z], i) => place(g, P.chandelier({ r: 3.2, n: 8, light: i % 2 === 0 }), x, H - 5.5, z));
    // the judges' end
    place(g, P.judgeBench({}), 0, 0, 0);
    place(g, P.courtSeal({ r: 4.6 }), 0, 14.5, Z0 + 0.6);
    for (const s of [-1, 1]) { place(g, P.flagPole({ h: 16, color: s < 0 ? '#2d63c8' : '#c8312f', text: s < 0 ? 'PETRYK' : 'TOWN' }), s * 24, 0, Z0 + 3); box(g, 0.1, 0.1, 0.1, wallM, 0, 0, 0); }
    box(g, 6, 16, 1.4, M(0x5e3a1c, 0.7, { surface: 'wood' }), -34, 8, Z0 + 0.6, false); box(g, 6, 16, 1.4, M(0x5e3a1c, 0.7, { surface: 'wood' }), 34, 8, Z0 + 0.6, false);
    // the well of the court
    place(g, P.dock({}), 0, 0, 4);
    place(g, P.witnessStand({}), -25, 0, -16.5);
    place(g, P.lawTable({ w: 10 }), -13, 0, 4); place(g, P.lawTable({ w: 10 }), 13, 0, 4);
    for (const x of [-13, 13]) for (const dx of [-3, 3]) place(g, P.pew({ length: 3.6, back: false }), x + dx, 0, 7.2);   // the lawyers' benches
    // the rail between the well and the public (gate in the middle)
    const railM = M(0x5e3a1c, 0.6, { surface: 'wood' });
    for (const [x0, x1] of [[-40, -3], [3, 18]]) { const w = x1 - x0; box(g, w, 0.4, 0.5, railM, (x0 + x1) / 2, 3.4, 11.4); box(g, w, 0.35, 0.4, railM, (x0 + x1) / 2, 0.6, 11.4); const n = Math.round(w / 1.2); for (let i = 0; i <= n; i++) box(g, 0.3, 3.0, 0.3, railM, x0 + (i / n) * w, 1.8, 11.4); }
    // public pews (they face −Z): left block and right block
    for (let r = 0; r < 5; r++) { const z = 16 + r * 4.6; place(g, P.pew({ length: 31.6 }), -19.8, 0, z); place(g, P.pew({ length: 12.6 }), 9.6, 0, z); }
    // jury box
    place(g, P.juryBox({ len: 38 }), 22.3, 0, 3.6);
    // big doors at the back
    box(g, 9, 14, 0.6, M(0x5e3a1c, 0.5, { surface: 'wood' }), 0, 7, Z1 - 0.4, false); box(g, 0.25, 14, 0.7, M(0xd9a93a, 0.3, { metalness: 0.7 }), 0, 7, Z1 - 0.6, false);
    // sun shafts: a faint warm key through the windows + fills for the faces
    const L1 = new THREE.PointLight(0xfff0d0, 130, 80, 1.4); L1.position.set(0, 20, 22); g.add(L1);
    const L2 = new THREE.PointLight(0xfff0d0, 100, 70, 1.4); L2.position.set(0, 16, -12); g.add(L2);
    return { group: g, lighting: 'court', lens: 'epic', ground: 0, spots: { dock: [0, 4], bench: [0, -24], jury: [31, 3], gallery: [-12, 26] }, cameraBounds: { x: [-39, 39], z: [-29, 42] } };
  },
};
