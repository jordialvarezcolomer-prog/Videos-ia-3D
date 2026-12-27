/**
 * SKY STADIUM – the whole island IS this round stadium (v9): a circular arena of radius 412: arched concrete facade, a
 * cantilever roof rim with 32 waving flags, 21 terraced steps of stands full of fans WITH FACES, floodlight masts, gates,
 * advertising boards; its bowl holds the 32 national pitches (scaled x2.2, grass-topped stone walls between them = the maze),
 * each pitch with its own giant waving flag.
 */
import * as THREE from 'three';
import { hiCanvas } from '../core/quality.js';
import * as P from './props.js';
import { toonMat } from '../rig/Character.js';
import { rng } from '../core/spring.js';
import { fieldTop, mast, crowdMesh, TURF_STYLE_COUNT } from './fieldcity.js';
import { STADIUM, islandLayout, racetrack } from './skyleague_layout.js';

const M = (c, r = 0.8, e) => toonMat(c, r, e);
const cv = (w, h, f) => { const c = hiCanvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** sweep a list of segments [o1, y1, o2, y2] (offset from the path, outward +) along a closed path: hard-edged quad strips */
export function sweep(path, segs, mat, { u = 24, v = 1 } = {}) {
  const pos = [], uv = [], n = path.length; let dist = 0; const us = [0];
  for (let i = 1; i <= n; i++) { const a = path[i - 1], b = path[i % n]; dist += Math.hypot(b.x - a.x, b.z - a.z); us.push(dist / u); }
  for (const [o1, y1, o2, y2] of segs) {
    const len = Math.hypot(o2 - o1, y2 - y1) * v / 24;
    for (let i = 0; i < n; i++) {
      const a = path[i], b = path[(i + 1) % n], A1 = [a.x + a.nx * o1, y1, a.z + a.nz * o1], A2 = [a.x + a.nx * o2, y2, a.z + a.nz * o2], B1 = [b.x + b.nx * o1, y1, b.z + b.nz * o1], B2 = [b.x + b.nx * o2, y2, b.z + b.nz * o2];
      pos.push(...A1, ...B1, ...A2, ...A2, ...B1, ...B2); uv.push(us[i], 0, us[i + 1], 0, us[i], len, us[i], len, us[i + 1], 0, us[i + 1], len);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

function textures() {
  const facade = cv(256, 256, (x, w, h) => {
    x.fillStyle = '#ece4d2'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(120,100,70,${Math.random() * 0.05})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    x.fillStyle = '#d6cbb2'; x.fillRect(0, 0, 18, h); x.fillRect(w - 18, 0, 18, h);
    x.fillStyle = '#f7f1e2'; x.fillRect(14, 0, 4, h); x.fillRect(w - 18, 0, 4, h);
    const arch = (cx, cw, top, bot) => { x.fillStyle = '#c3b79c'; x.beginPath(); x.moveTo(cx - cw / 2 - 8, bot); x.lineTo(cx - cw / 2 - 8, top + cw / 2); x.arc(cx, top + cw / 2, cw / 2 + 8, Math.PI, 0); x.lineTo(cx + cw / 2 + 8, bot); x.fill(); x.fillStyle = '#23262f'; x.beginPath(); x.moveTo(cx - cw / 2, bot); x.lineTo(cx - cw / 2, top + cw / 2); x.arc(cx, top + cw / 2, cw / 2, Math.PI, 0); x.lineTo(cx + cw / 2, bot); x.fill(); const gr = x.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, 'rgba(255,214,140,0.55)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); x.fillStyle = gr; x.fill(); };
    arch(w / 2, 150, 120, h);
    for (const r of [0, 1]) for (const cx of [60, 196]) { x.fillStyle = '#7da4c8'; x.fillRect(cx - 18, 14 + r * 52, 36, 36); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(cx - 18, 14 + r * 52, 36, 7); x.strokeStyle = '#c3b79c'; x.lineWidth = 4; x.strokeRect(cx - 20, 12 + r * 52, 40, 40); }
    x.fillStyle = '#c9bc9f'; x.fillRect(0, 108, w, 5);
  });
  const seats = cv(128, 128, (x, w, h) => {
    x.fillStyle = '#c9ccd6'; x.fillRect(0, 0, w, h);
    const C = ['#e23b3b', '#f2c21a', '#2c62d0', '#ffffff', '#1f9e57', '#7ec8ff', '#f08a24', '#ffffff'], S = ['#f2c59b', '#e0a878', '#b07a4a', '#8a5a36'];
    for (let r = 0; r < 8; r++) for (let k = 0; k < 16; k++) { x.fillStyle = C[(r * 5 + k * 3 + (k >> 2)) % C.length]; x.fillRect(k * 8 + 1, r * 16 + 7, 6, 8); x.fillStyle = S[(k + r) % 4]; x.fillRect(k * 8 + 2, r * 16 + 2, 4, 5); }
  });
  return { facade, seats };
}

export function stadium({ tick = [], seed = 31, plot = null } = {}) {
  const g = new THREE.Group(), R = rng(seed), T = textures(), [hx, hz] = STADIUM.half;
  const outer = racetrack(0, 480), D = STADIUM.stand;
  const facadeMat = new THREE.MeshStandardMaterial({ map: T.facade, roughness: 0.9, side: THREE.DoubleSide }), concrete = M(0xdcd5c4, 0.9, { surface: 'concrete', repeat: 2 });
  concrete.side = THREE.DoubleSide;
  const seatMat = new THREE.MeshStandardMaterial({ map: T.seats, roughness: 0.85, side: THREE.DoubleSide }), white = new THREE.MeshStandardMaterial({ color: 0xf6f8fc, roughness: 0.55, side: THREE.DoubleSide }), trim = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 1.0, side: THREE.DoubleSide });
  T.seats.repeat.set(1, 1);
  g.add(sweep(outer, [[0, 0, 0, 32]], facadeMat, { u: 24 }));
  g.add(sweep(outer, [[0, 32, 0, 35], [0, 35, -3, 35], [-3, 29, -3, 35]], concrete, { u: 12 }));
  g.add(sweep(outer, [[1, 32, 1, 35.6]], trim, { u: 40 }));
  // stands: 21 steps (treads with the crowd texture, risers of concrete)
  const treads = [], risers = [], steps = 21, run = (D - 3) / steps;
  risers.push([-D, 0, -D, 2]);
  for (let i = 0; i < steps; i++) { const o1 = -D + run * i, o2 = o1 + run, y = 2 + 1.3 * (i + 1); treads.push([o1, y, o2, y]); risers.push([o2, y - 1.3 + 0, o2, y]); }
  treads.push([-3, 29.3, 0, 29.3]);
  g.add(sweep(outer, treads, seatMat, { u: 6, v: 2.14 })); g.add(sweep(outer, risers, concrete, { u: 12 }));
  // roof rim over the back rows, with struts
  g.add(sweep(outer, [[0, 37, -17, 34], [-17, 34, -17, 33.2], [0, 36.2, -17, 33.2]], white, { u: 20 })); g.add(sweep(outer, [[-17, 34, -17, 33.2]], trim, { u: 40 }));
  const strut = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 8, 0.7), white, 120), o = new THREE.Object3D();
  for (let i = 0; i < 120; i++) { const p = outer[Math.floor(i * outer.length / 120)]; o.position.set(p.x + p.nx * -8, 33, p.z + p.nz * -8); o.rotation.set(0, 0, 0); o.updateMatrix(); strut.setMatrixAt(i, o.matrix); }
  g.add(strut);
  // the plaza ring round the stadium
  g.add(sweep(outer, [[0, 0.06, 5, 0.06]], M(0xf0e9d6, 0.9, { surface: 'concrete', repeat: 3 }), { u: 20 }));
  // gates (dark arches with a stone frame) and floodlight masts
  const dark = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.9 }), frameM = M(0xd8cdb2, 0.8);
  for (let i = 0; i < 12; i++) { const p = outer[Math.floor((i + 0.5) * outer.length / 12)], gate = new THREE.Group(); const door = new THREE.Mesh(new THREE.BoxGeometry(11, 14, 1), dark); door.position.y = 7; const arch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.9, 8, 18, Math.PI), frameM); arch.position.y = 14; gate.add(door, arch); gate.position.set(p.x + p.nx * 0.8, 0, p.z + p.nz * 0.8); gate.rotation.y = Math.atan2(p.nx, p.nz); g.add(gate); }
  for (let i = 0; i < 16; i++) { const p = outer[Math.floor((i + 0.25) * outer.length / 16)], m = mast({ h: 76, aim: [-p.nx * 0.9, -1, -p.nz * 0.9], beam: i % 2 === 0 }); m.position.set(p.x + p.nx * 3.5, 0, p.z + p.nz * 3.5); g.add(m); }
  // fans WITH FACES on every third tread
  const spots = [], inner = racetrack(0, 480);
  for (let row = 1; row < steps; row += 3) { const off = -D + run * (row + 0.5), y = 2 + 1.3 * (row + 1); for (let i = 0; i < inner.length; i++) { if (R() < 0.12) continue; const p = inner[i]; spots.push([p.x + p.nx * (off + (R() - 0.5) * 0.5) + (R() - 0.5) * 0.6 * -p.nz, y, p.z + p.nz * (off + (R() - 0.5) * 0.5) + (R() - 0.5) * 0.6 * p.nx, Math.atan2(-p.nx, -p.nz)]); } }
  g.add(crowdMesh(spots, [0xe23b3b, 0xf2c21a, 0x2c62d0, 0xffffff, 0x1f9e57, 0x7ec8ff, 0xf08a24, 0xffffff, 0xd8202e, 0x111111], seed + 3, tick));
  // the bowl floor (mown turf), the advertising boards, the maze of walls and the 32 pitches
  const bowl = racetrack(-D, 240), shape = new THREE.Shape(); bowl.forEach((p, i) => (i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z)));
  const mow = cv(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#2a7f49' : '#339a58'; x.fillRect(i * 32, 0, 33, h); } for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 2); } }); mow.repeat.set(1 / 128, 1 / 128);
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), new THREE.MeshStandardMaterial({ map: mow, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.12; floor.receiveShadow = true; g.add(floor);
  const ads = cv(512, 64, (x, w, h) => { const C = [['#e23b3b', '#fff'], ['#2c62d0', '#fff'], ['#f2c21a', '#222'], ['#1f9e57', '#fff'], ['#ffffff', '#c0272d'], ['#111827', '#f2c21a']], T = ['SKY LEAGUE', 'FLY HIGH', 'CLOUD 9', 'GOAL!', 'SKY CUP', 'PLAY ON']; for (let k = 0; k < 6; k++) { x.fillStyle = C[k][0]; x.fillRect(k * 85.33, 0, 86, h); x.fillStyle = C[k][1]; x.font = '800 26px "DejaVu Sans", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(T[k], k * 85.33 + 43, 34); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(k * 85.33, 0, 2, h); } });
  g.add(sweep(racetrack(-D + 2, 480), [[0, 0, 0, 3.6]], new THREE.MeshStandardMaterial({ map: ads, roughness: 0.6, side: THREE.DoubleSide }), { u: 64 }));
  g.add(sweep(racetrack(-D + 2, 480), [[0, 3.6, -0.8, 3.6]], white, { u: 20 }));
  const side = M(0xbfae90, 0.9, { surface: 'stone', repeat: 2 }), topG = M(0x5bbf4a, 0.9), step = STADIUM.cell, wallMats = [side, side, topG, side, side, side];
  const plots = islandLayout(), seen = new Set(), wall = (x1, z1, x2, z2, hh = 6) => { const key = [x1, z1, x2, z2].map((v) => Math.round(v)).join(); if (seen.has(key)) return; seen.add(key); const alongX = z1 === z2, len = Math.hypot(x2 - x1, z2 - z1) + 3, w = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : 3, hh, alongX ? 3 : len), wallMats); w.position.set((x1 + x2) / 2, hh / 2, (z1 + z2) / 2); w.castShadow = w.receiveShadow = true; g.add(w); };
  const h2 = step / 2;
  const mine = plot && plots.find((q) => q.country === plot.country);   // a themed plot gets low curbs, so the camera sees the stadium over them
  if (mine) { const p = mine; wall(p.x - h2, p.z - h2, p.x + h2, p.z - h2, 1.2); wall(p.x - h2, p.z + h2, p.x + h2, p.z + h2, 1.2); wall(p.x - h2, p.z - h2, p.x - h2, p.z + h2, 1.2); wall(p.x + h2, p.z - h2, p.x + h2, p.z + h2, 1.2); }
  for (const p of plots) { wall(p.x - h2, p.z - h2, p.x + h2, p.z - h2); wall(p.x - h2, p.z + h2, p.x + h2, p.z + h2); wall(p.x - h2, p.z - h2, p.x - h2, p.z + h2); wall(p.x + h2, p.z - h2, p.x + h2, p.z + h2); }
  for (const p of plots) {
    if (plot && p.country === plot.country) {   // a themed plot (the country segments): its own pitch + decor, same walls, flags and stands round it
      const q = plot.build(p); q.position.set(p.x, 0, p.z); g.add(q); g.userData.plot = p;
      const fl = P.flag({ country: plot.flagCountry || p.country, size: 40, pole: 56 }); fl.position.set(p.x - h2, 6, p.z + h2); g.add(fl); tick.push(fl); continue;
    }
    const f = fieldTop({ seed: 3 + p.i * 7 + p.j * 3, country: p.country, tick, crowd: 1, hq: true, style: (((p.i * 3 + p.j * 5 + 7) % TURF_STYLE_COUNT) + TURF_STYLE_COUNT) % TURF_STYLE_COUNT }); f.position.set(p.x, 0, p.z); f.scale.setScalar(2.2); g.add(f);
    const fl = P.flag({ country: p.country, size: 40, pole: 56 }); fl.position.set(p.x - h2, 6, p.z + h2); g.add(fl); tick.push(fl);
  }
  // one small flag per country along the roof rim, all round the bowl
  plots.forEach((p, k) => { const q = outer[Math.floor((k + 0.5) * outer.length / plots.length)], fl = P.flag({ country: p.country, size: 13, pole: 15 }); fl.position.set(q.x - q.nx * 6, 36, q.z - q.nz * 6); g.add(fl); tick.push(fl); });
  g.userData.plots = plots; return g;
}
