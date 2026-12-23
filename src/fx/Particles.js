/**
 * PARTICLES – ambient life seen in the references.
 *   leaves    v1: small green/yellow leaves drifting diagonally with flutter
 *   hearts    v3: pink hearts rising and swaying above a character (love)
 *   fireflies v2: warm glowing dots wandering in the tree village
 *   confetti  Sky League: a burst of coloured paper that pops up from a point, tumbles and drifts down (goals, finals)
 *   dust      impacts (landing a jump): radial puff that decelerates and fades
 * All motion is analytic in time (deterministic → frame-exact renders).
 */
import * as THREE from 'three';
import { rng } from '../core/spring.js';

function heartTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#ff6fae'; x.strokeStyle = '#ffffff'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(32, 54);
  x.bezierCurveTo(4, 34, 8, 8, 32, 20); x.bezierCurveTo(56, 8, 60, 34, 32, 54); x.fill(); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(0.3, 'rgba(255,220,120,0.7)'); g.addColorStop(1, 'rgba(255,200,80,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export class Particles {
  constructor(scene) { this.scene = new THREE.Group(); this.scene.name = 'particles'; scene.add(this.scene); this.systems = []; }

  leaves({ center = [0, 6, 0], area = [40, 16, 30], count = 140, seed = 4 } = {}) {
    const r = rng(seed);
    const geo = new THREE.PlaneGeometry(0.35, 0.2);
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const data = [];
    const col = new THREE.Color(), pal = [0x9be04a, 0xc8ec5a, 0x6cc63a, 0xe8e070];
    for (let i = 0; i < count; i++) { data.push([r(), r(), r(), r() * 6.28, 0.5 + r()]); inst.setColorAt(i, col.set(pal[i % pal.length])); }
    this.scene.add(inst);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    this.systems.push((t) => {
      for (let i = 0; i < count; i++) {
        const [a, b, c, ph, sp] = data[i];
        const fall = ((b - t * 0.06 * sp) % 1 + 1) % 1;
        p.set(center[0] + (a - 0.5) * area[0] + Math.sin(t * 0.9 * sp + ph) * 1.2 + t * 0.8, center[1] + (fall - 0.5) * area[1], center[2] + (c - 0.5) * area[2]);
        p.x = center[0] + ((((p.x - center[0]) / area[0] + 0.5) % 1 + 1) % 1 - 0.5) * area[0];
        e.set(t * 2 * sp + ph, t * 1.3 + ph, Math.sin(t * 3 + ph)); q.setFromEuler(e);
        inst.setMatrixAt(i, m4.compose(p, q, s));
      }
      inst.instanceMatrix.needsUpdate = true;
    });
    return inst;
  }

  confetti({ center = [0, 2, 0], count = 160, colors = [0xffd51a, 0x1d4fd8, 0xe94b3c, 0xffffff, 0x3fae5a, 0xff7ab8], start = 0, duration = 4, spread = 9, height = 12, seed = 12 } = {}) {
    const r = rng(seed), inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), count), col = new THREE.Color(), data = [];
    for (let i = 0; i < count; i++) { const a = r() * 6.28, sp = 0.3 + r() * 0.7; data.push([Math.cos(a) * sp * spread, 0.55 + r() * 0.45, Math.sin(a) * sp * spread, r() * 6.28, 0.6 + r() * 1.2]); inst.setColorAt(i, col.set(colors[i % colors.length])); }
    inst.frustumCulled = false; this.scene.add(inst);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(0, 0, 0);
    this.systems.push((t) => {
      const u = t - start;
      for (let i = 0; i < count; i++) {
        const [dx, up, dz, ph, spin] = data[i];
        if (u < 0 || u > duration) { inst.setMatrixAt(i, m4.compose(p.set(0, -999, 0), q.identity(), zero)); continue; }
        const k = 1 - Math.exp(-u * 1.6);                              // fast burst, drag
        p.set(center[0] + dx * k + Math.sin(u * 2 + ph) * 0.6, center[1] + up * height * k - u * u * 0.9 - u * 0.8, center[2] + dz * k);
        e.set(u * 6 * spin + ph, u * 4 + ph, u * 3 * spin); q.setFromEuler(e);
        inst.setMatrixAt(i, m4.compose(p, q, one));
      }
      inst.instanceMatrix.needsUpdate = true;
    });
    return inst;
  }

  /** snow: soft flakes drifting down inside a box around `center`, wrapping forever (Cold Palmer's house) */
  snow({ center = [0, 8, 0], area = [30, 18, 30], count = 260, seed = 8, speed = 1, size = 1 } = {}) {
    const r = rng(seed), inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, size > 1 ? 1 : 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), count), data = [];
    for (let i = 0; i < count; i++) data.push([r(), r(), r(), r() * 6.28, 0.5 + r() * 0.9, 0.6 + r() * 1.1]);
    inst.frustumCulled = false; this.scene.add(inst);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    this.systems.push((t) => {
      for (let i = 0; i < count; i++) {
        const [a, b, c, ph, sp, sz] = data[i], fall = (((b - t * 0.075 * sp * speed) % 1) + 1) % 1;
        p.set(center[0] + (a - 0.5) * area[0] + Math.sin(t * 0.8 * sp + ph) * 0.9, center[1] + (fall - 0.5) * area[1], center[2] + (c - 0.5) * area[2] + Math.cos(t * 0.7 * sp + ph) * 0.9);
        inst.setMatrixAt(i, m4.compose(p, q, s.setScalar(sz * size)));
      }
      inst.instanceMatrix.needsUpdate = true;
    });
    return inst;
  }

  hearts({ anchor, count = 6, seed = 2, start = 0, duration = 3 } = {}) {
    const r = rng(seed), tex = heartTexture();
    const sprites = [];
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      sp.userData = { d: r() * duration * 0.6, ph: r() * 6.28, x: (r() - 0.5) * 1.2 };
      this.scene.add(sp); sprites.push(sp);
    }
    this.systems.push((t) => {
      const base = typeof anchor === 'function' ? anchor() : anchor;
      for (const sp of sprites) {
        const u = (t - start - sp.userData.d) / 1.8;
        sp.visible = u > 0 && u < 1;
        if (!sp.visible) continue;
        const s = 0.6 * Math.sin(Math.PI * Math.min(1, u * 2.5)) + 0.2 * u;
        sp.scale.setScalar(Math.max(0.01, s));
        sp.position.set(base.x + sp.userData.x + Math.sin(u * 6 + sp.userData.ph) * 0.35, base.y + 0.5 + u * 3, base.z);
        sp.material.opacity = 1 - Math.max(0, (u - 0.7) / 0.3);
      }
    });
  }

  fireflies({ center = [0, 6, 0], radius = 18, count = 120, seed = 6 } = {}) {
    const r = rng(seed);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), data = [];
    for (let i = 0; i < count; i++) data.push([r() * 6.28, r() * radius, r() * 20, r() * 6.28, 0.3 + r() * 0.6]);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: dotTexture(), size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe9a0 }));
    this.scene.add(pts);
    this.systems.push((t) => {
      for (let i = 0; i < count; i++) {
        const [a, d, h, ph, sp] = data[i];
        const aa = a + t * 0.1 * sp;
        pos[i * 3] = center[0] + Math.cos(aa) * d + Math.sin(t * sp + ph) * 0.8;
        pos[i * 3 + 1] = center[1] + h - 6 + Math.sin(t * 0.7 * sp + ph) * 1.2;
        pos[i * 3 + 2] = center[2] + Math.sin(aa) * d;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  dust({ at, start, count = 14, seed = 8 } = {}) {
    const r = rng(seed);
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2ead8, transparent: true, roughness: 1, depthWrite: false });
    const g = new THREE.SphereGeometry(0.25, 8, 6);
    const parts = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(g, mat.clone()); m.visible = false; this.scene.add(m);
      const a = (i / count) * 6.28 + r() * 0.3;
      parts.push({ m, dx: Math.cos(a), dz: Math.sin(a), sp: 1.5 + r() * 1.5 });
    }
    this.systems.push((t) => {
      const u = (t - start) / 0.7;
      for (const p of parts) {
        p.m.visible = u > 0 && u < 1;
        if (!p.m.visible) continue;
        const d = p.sp * (1 - Math.pow(1 - u, 3)); // decelerating spread
        const base = typeof at === 'function' ? at() : at;
        p.m.position.set(base.x + p.dx * d, base.y + 0.2 + u * 0.4, base.z + p.dz * d);
        p.m.scale.setScalar(0.6 + u * 1.4);
        p.m.material.opacity = 0.8 * (1 - u);
      }
    });
  }

  update(t) { for (const s of this.systems) s(t); }
}
