/**
 * PARAMETRIC 3D FACE
 * ---------------------------------------------------------------------------
 * The reference videos use face DECALS that are swapped instantly (measured:
 * frown → deeper frown and closed-eye blink are single-frame swaps). Here every
 * feature is a separate mesh on the front of the head, driven by continuous
 * parameters, so expressions BLEND and can be animated feature by feature.
 *
 * Layers (local +Z of the head front face):
 *   sclera / iris / glint  – eyes (style 'classic' = black oval, 'big' = white + iris)
 *   upper & lower lids     – skin-coloured, slide over the eye (blink, squint)
 *   brows                  – raise, angle (inner up = sad / inner down = angry), furrow
 *   mouth                  – ShapeGeometry rebuilt from (width, smile, open, asym, teeth)
 *   blush                  – cheeks
 */
import * as THREE from 'three';

export const FACE_PARAMS = {
  browRaiseL: 0, browRaiseR: 0,      // -1 .. 1   (up)
  browAngleL: 0, browAngleR: 0,      // -1 .. 1   (+ inner end up = worry/sad, - inner down = anger)
  browFurrow: 0,                     //  0 .. 1   (brows pulled together)
  eyeOpenL: 1, eyeOpenR: 1,          //  0 .. 1.35
  squint: 0,                         //  0 .. 1   (lower lid up – real smiles squint)
  pupil: 1,                          //  0.5 .. 1.5
  lookX: 0, lookY: 0,                // -1 .. 1
  mouthOpen: 0,                      //  0 .. 1
  smile: 0,                          // -1 .. 1
  mouthWidth: 1,                     //  0.4 .. 1.4
  mouthAsym: 0,                      // -1 .. 1   (smirk / confusion)
  teeth: 0,                          //  0 .. 1
  blush: 0,                          //  0 .. 1
};

export class Face {
  /**
   * @param {THREE.Object3D} head  head pivot (face is added as child)
   * @param {object} o  { w, h, zFront, skin, style:'classic'|'big', eyeColor, browColor, eyeSpacing, eyeSize, mouthY }
   */
  constructor(head, o) {
    this.o = Object.assign({ style: 'classic', eyeColor: 0x1d1a22, browColor: 0x3a2618, eyeSpacing: 0.23, eyeSize: 0.12, mouthY: -0.24, eyeY: 0.06 }, o);
    this.params = { ...FACE_PARAMS };
    this.group = new THREE.Group();
    this.group.position.z = o.zFront + 0.004;
    head.add(this.group);

    const flat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0 });
    const disc = new THREE.CircleGeometry(1, 40);
    // lids reuse the head's skin but without the micro-normal: a disc's UVs would tile it at a
    // different scale and the lid would read as a patch on the forehead
    // Lids are clipped to the eye with a stencil mask (the sclera writes 1, lids draw only where
    // it is 1). Without it the lid discs show as patches on the forehead/cheeks whenever their
    // shading differs even slightly from the head's (shadow, micro-normal, curvature).
    const skinMat = Object.assign(o.skinMaterial.clone(), { normalMap: null, roughnessMap: null,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc,
      stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
    this.mats = { sclera: Object.assign(flat(this.o.style === 'big' ? 0xffffff : this.o.eyeColor), { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), iris: flat(this.o.eyeColor), glint: new THREE.MeshBasicMaterial({ color: 0xffffff }), brow: flat(this.o.browColor), mouth: flat(0x3b1418), teeth: flat(0xfbf7ef), blush: new THREE.MeshBasicMaterial({ color: 0xff7d8f, transparent: true, opacity: 0 }) };

    // iris and glint live inside the eye: same stencil test as the lids
    const inEye = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp };
    Object.assign(this.mats.iris, inEye); Object.assign(this.mats.glint, inEye);
    this.eyes = [-1, 1].map((side) => {
      const g = new THREE.Group();
      g.position.set(side * this.o.eyeSpacing, this.o.eyeY, 0);
      const r = this.o.eyeSize;
      const sclera = new THREE.Mesh(disc, this.mats.sclera);
      sclera.scale.set(r * 0.78, r, 1);
      g.add(sclera);
      const iris = new THREE.Mesh(disc, this.mats.iris);
      iris.position.z = 0.002;
      if (this.o.style === 'big') { iris.scale.set(r * 0.5, r * 0.55, 1); g.add(iris); }
      const glint = new THREE.Mesh(disc, this.mats.glint);
      glint.scale.setScalar(r * 0.22);
      glint.position.set(r * 0.25, r * 0.35, 0.004);
      g.add(glint);
      // lids: large skin discs that slide in from above / below
      const up = new THREE.Mesh(disc, skinMat); up.scale.set(r * 1.6, r * 1.3, 1); up.position.z = 0.006;
      const lo = new THREE.Mesh(disc, skinMat); lo.scale.set(r * 1.6, r * 1.3, 1); lo.position.z = 0.006;
      sclera.renderOrder = 1; iris.renderOrder = glint.renderOrder = 1.5; up.renderOrder = lo.renderOrder = 2; // mask first
      g.add(up, lo);
      this.group.add(g);
      return { g, sclera, iris, glint, up, lo, side, r };
    });

    // brows: thin rounded bars
    const browGeo = new THREE.BoxGeometry(0.2, 0.045, 0.02);
    this.brows = [-1, 1].map((side) => {
      const m = new THREE.Mesh(browGeo, this.mats.brow);
      m.position.set(side * this.o.eyeSpacing, this.o.eyeY + this.o.eyeSize + 0.07, 0.012);
      this.group.add(m);
      return { m, side };
    });

    this.mouth = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.mouth);
    this.mouth.position.set(0, this.o.mouthY, 0.008);
    this.teeth = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.teeth);
    this.teeth.position.set(0, this.o.mouthY, 0.009);
    this.group.add(this.mouth, this.teeth);

    this.cheeks = [-1, 1].map((side) => {
      const c = new THREE.Mesh(disc, this.mats.blush);
      c.scale.set(0.085, 0.05, 1);
      c.position.set(side * (this.o.eyeSpacing + 0.06), this.o.eyeY - 0.15, 0.0075);
      this.group.add(c);
      return c;
    });
    this._mouthKey = '';
    // every face part receives the hair/brow shadows exactly like the head surface beneath it
    this.group.traverse((m) => { if (m.isMesh) m.receiveShadow = true; });
    this.apply();
  }

  set(p) { Object.assign(this.params, p); this.apply(); }

  apply() {
    const p = this.params;
    for (const e of this.eyes) {
      const L = e.side < 0 ? 'R' : 'L'; // viewer-left is character-right
      const open = Math.max(0, Math.min(1.35, p['eyeOpen' + L]));
      const r = e.r;
      const scale = 0.85 + 0.15 * Math.min(open, 1.35);
      e.sclera.scale.set(r * 0.78 * scale, r * scale, 1);
      // upper lid descends as open → 0 ; lower lid rises with squint
      const sq = Math.max(0, Math.min(1, p.squint));
      // lid discs have vertical radius 1.3r. open=1 → upper lid edge at eye top (+r),
      // open=0 → edge at -0.85r (fully closed, slightly past centre for a soft seam)
      e.up.position.y = r * (0.45 + 1.85 * open);
      e.lo.position.y = -r * 2.35 + sq * r * 0.85;
      const lx = Math.max(-1, Math.min(1, p.lookX)), ly = Math.max(-1, Math.min(1, p.lookY));
      const travel = this.o.style === 'big' ? r * 0.38 : r * 0.12;
      e.iris.position.x = lx * travel; e.iris.position.y = ly * travel;
      e.iris.scale.set(r * 0.5 * p.pupil, r * 0.55 * p.pupil, 1);
      e.glint.position.x = r * 0.25 + lx * travel * (this.o.style === 'big' ? 1 : 0.6);
      e.glint.position.y = r * 0.35 + ly * travel * 0.6;
      e.glint.visible = open > 0.25;
      if (this.o.style !== 'big') e.sclera.position.set(lx * travel, ly * travel, 0);
    }
    for (const b of this.brows) {
      const L = b.side < 0 ? 'R' : 'L';
      const raise = p['browRaise' + L], ang = p['browAngle' + L];
      b.m.position.y = this.o.eyeY + this.o.eyeSize + 0.07 + raise * 0.06 - p.squint * 0.012;
      b.m.position.x = b.side * (this.o.eyeSpacing - p.browFurrow * 0.035);
      // inner end is the end closer to x=0. +angle → inner end up.
      b.m.rotation.z = -b.side * ang * 0.42;
    }
    for (const c of this.cheeks) c.material.opacity = Math.max(0, Math.min(1, p.blush)) * 0.55;
    this._buildMouth();
  }

  _buildMouth() {
    const p = this.params;
    const key = [p.mouthOpen, p.smile, p.mouthWidth, p.mouthAsym, p.teeth].map((v) => v.toFixed(3)).join('|');
    if (key === this._mouthKey) return;
    this._mouthKey = key;
    const o = Math.max(0, Math.min(1.2, p.mouthOpen));
    const W = 0.15 * p.mouthWidth * (1 - 0.15 * Math.max(0, o - 0.6)); // O-shape narrows a little
    const open = o * 0.27;
    const smile = p.smile * 0.075 * (1 - 0.4 * Math.min(1, o)); // an open mouth rounds the corners
    const asym = p.mouthAsym * 0.05;
    const thick = 0.022;
    const cL = new THREE.Vector2(-W, smile - asym);   // corners (corners rise with smile)
    const cR = new THREE.Vector2(W, smile + asym);
    // upper lip: flat when closed, arches up when open; lower lip carries most of the opening.
    // Control points spread outward with the opening so a gasp reads as a rounded "O", not a wedge.
    // smile ≥ 0: "U" crescent (lower lip deeper). smile < 0: mirrored "∩" crescent, same thickness,
    // so a frown reads as strongly as a smile instead of collapsing into a hairline.
    const upY = (smile >= 0 ? -smile * 0.35 : -smile * 1.15) + open * 0.35;
    const loY = (smile >= 0 ? -smile * 1.15 : -smile * 0.35) - open - thick;
    const spreadU = 0.45 + 0.45 * Math.min(1, o), spreadL = 0.55 + 0.5 * Math.min(1, o);
    const s = new THREE.Shape();
    s.moveTo(cL.x, cL.y);
    s.bezierCurveTo(-W * spreadU, upY + thick * 0.5, W * spreadU, upY + thick * 0.5, cR.x, cR.y);
    s.bezierCurveTo(W * spreadL, loY, -W * spreadL, loY, cL.x, cL.y);
    this.mouth.geometry.dispose();
    this.mouth.geometry = new THREE.ShapeGeometry(s, 24);
    // teeth: band under the upper lip, only when the mouth is open
    const tv = Math.min(1, p.teeth) * Math.min(1, p.mouthOpen * 2.5);
    this.teeth.visible = tv > 0.02;
    if (this.teeth.visible) {
      const th = Math.min(open * 0.45, 0.05) * tv;
      const t = new THREE.Shape();
      const k = 0.78;
      t.moveTo(cL.x * k, cL.y * k + (upY) * (1 - k) - 0.004);
      t.bezierCurveTo(-W * spreadU * 0.9, upY, W * spreadU * 0.9, upY, cR.x * k, cR.y * k + upY * (1 - k) - 0.004);
      t.bezierCurveTo(W * 0.4, upY - th * 1.5, -W * 0.4, upY - th * 1.5, cL.x * k, cL.y * k + upY * (1 - k) - 0.004);
      this.teeth.geometry.dispose();
      this.teeth.geometry = new THREE.ShapeGeometry(t, 16);
    }
  }
}
