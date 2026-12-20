/**
 * LUMEN ENVIRONMENTS – the world of the Lumengarde academy (apprentice keepers of the star-lighthouses). All original.
 *  lumenCastle   the castle seen from far across the lake (hook / establishing shots)
 */
import * as THREE from 'three';
import * as P from './props.js';
import { lumenCastle, lumenMountains, lake } from './lumen_castle.js';
import { starDome, aurora } from './props_lumenfx.js';
import { rng, M } from './lumen_common.js';
import { lumenStadium, STADIUM } from './lumen_stadium.js';
import { lumenStairs, stairsHeight } from './lumen_stairs.js';
import { lumenCitadel } from './lumen_citadel.js';
import { lumenForest, lumenHall, lumenTerrace } from './lumen_places.js';

export const LUMEN_ENVIRONMENTS = {
  lumenCastle(opts = {}) {
    const g = new THREE.Group();
    g.add(lake({ color: 0x0b3340, opacity: 0.88 }));
    g.add(lumenMountains({ radius: 1100, height: 330, gap: [Math.PI, 0.0] }));
    const castle = lumenCastle({ seed: 5 }); g.add(castle);
    const stars = starDome({ count: 1800, origin: [0, 0.6, -1] }); g.add(stars);
    const au = aurora({ width: 1300, height: 240 }); au.position.set(0, 330, -800); g.add(au);
    const tick = (t) => { castle.userData.tick?.(t); stars.userData.tick(t); au.userData.tick(t); g.children[0].userData.tick?.(t); };
    
    return { group: g, update: tick, shadowExtent: 170, lighting: 'auroraNight', lens: 'epic', ground: 0, far: 3500, spots: { gate: [0, 100], courtyard: [0, 30] }, cameraBounds: null };
  },
  lumenStadium(opts = {}) {
    const g = new THREE.Group(), o = {};
    g.add(lake({ color: 0x14506a, opacity: 0.85 }));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(330, 360, 60, 64), M(0x5d564c, 0.95, { surface: 'stone' })); base.position.y = -30.2; g.add(base);
    const bank = new THREE.Mesh(new THREE.CircleGeometry(330, 64), M(0x5fa24f, 0.95, { surface: 'turf', repeat: 60 })); bank.rotation.x = -Math.PI / 2; bank.position.y = -0.05; bank.receiveShadow = true; g.add(bank);
    g.add(lumenMountains({ radius: 1300, height: 360, color: 0x4a5f86, seed: 8 }));
    const far = lumenCastle({ seed: 5, reflect: false, beams: false, litWindows: 0.3 }); far.position.set(-260, -0.2, -1250); far.scale.setScalar(1.0); g.add(far);
    const st = lumenStadium({ cheerAt: 2.5, cheerEnd: 60 }); g.add(st);
    for (let i = 0; i < 9; i++) { const R = rng(30 + i), c = P.cloud({ size: 22 + R() * 14, seed: i + 3 }); c.position.set((R() - 0.5) * 1400, 150 + R() * 120, -300 - R() * 700); g.add(c); }
    return { group: g, update: (t) => { st.userData.tick(t); g.children[0].userData.tick?.(t); far.userData.tick?.(t); }, shadowExtent: 150, lighting: 'stadiumDusk', lens: 'epic', ground: 0, far: 3500, spots: { start: [0, 40], center: [0, 0] }, cameraBounds: null };
  },
  lumenStairs(opts = {}) {
    const st = lumenStairs({ swingAt: 4.2, swingDur: 2.4, backAt: 99 });
    return { group: st, update: (t) => st.userData.tick(t), configure: (p) => st.userData.cfg(p), shadowExtent: 80, heightAt: stairsHeight, lighting: 'candleHall', lens: 'epic', ground: 0, spots: { bottom: [0, 30], top: [-34, -10] }, cameraBounds: null };
  },
  lumenForest() {
    const f = lumenForest({}); const g = new THREE.Group(); g.add(f);
    return { group: g, update: (t) => f.userData.tick(t), shadowExtent: 60, lighting: 'mistForest', lens: 'epic', ground: 0, far: 600, spots: { start: [0, 40], clearing: [0, -70] }, cameraBounds: null };
  },
  lumenHall() {
    const h = lumenHall({}); const g = new THREE.Group(); g.add(h);
    return { group: g, update: (t) => h.userData.tick(t), configure: (p) => h.userData.cfg(p), shadowExtent: 70, lighting: 'candleHall', lens: 'epic', ground: 0, far: 600, spots: { aisle: [0, 10], dais: [0, -150] }, cameraBounds: null };
  },
  lumenTerrace() {
    const t = lumenTerrace({}); const g = new THREE.Group(); g.add(t);
    return { group: g, update: (tt) => t.userData.tick(tt), configure: (p) => t.userData.cfg(p), shadowExtent: 75, lighting: 'duelNight', lens: 'epic', ground: 0, far: 3500, spots: { center: [0, 0] }, cameraBounds: null };
  },
  lumenCitadel() {
    const c = lumenCitadel({}), g = new THREE.Group(); g.add(c);
    const mt = lumenMountains({ radius: 1300, height: 420, color: 0x44546e, seed: 3 }); mt.position.y = -60; g.add(mt);
    return { group: g, update: (t) => c.userData.tick(t), shadowExtent: 190, lighting: 'cragDay', lens: 'epic', ground: 0, far: 4000, spots: {}, cameraBounds: null };
  },
};
