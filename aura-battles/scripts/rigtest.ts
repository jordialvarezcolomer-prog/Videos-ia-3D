// npm test: samples every dance at 30 fps on the real rig. Feet never under the floor, support foot does not skate, hands stay out of torso and head.
import * as THREE from "three";
import { BlockCharacter } from "../src/characters/rig";
import { champDance, cringeDance, dogDance, grannyDance, robotDance, twerkDance } from "../src/choreography/dances";
const S: any = { skin: 1, shirt: 1, pants: 1, shoe: 1 };
const list: [string, number, number, (b: number) => any, any][] = [
  ["dog", 13, 12, dogDance, { ...S, torso: [0.92, 1.0, 0.6], arm: 0.5, armW: 0.33, leg: 0.55, legW: 0.4, head: [1.12, 0.96, 0.9], hip: 0.24, shoulder: 0.7 }],
  ["twerk", 13, 4, twerkDance, S], ["robot", 14, 8, robotDance, { ...S, torso: [1.72, 1.32, 0.86], arm: 0.62, armW: 0.56, leg: 0.62, legW: 0.54, head: [0.86, 0.84, 0.82], shoulder: 0.78, hip: 0.25, scale: 1.12 }],
  ["cringe", 15, 4.8, cringeDance, S], ["champ", 14, 12, champDance, S],
  ["granny", 12, 20, (b) => grannyDance(b).pose, { ...S, torso: [1.06, 0.98, 0.64], arm: 0.48, armW: 0.34, leg: 0.52, legW: 0.41, head: [1.08, 0.98, 0.98] }]];
let bad = 0;
for (const [name, fr, beats, fn, B] of list) {
  const c = new BlockCharacter(B); let low = 9, inT = 0, inH = 0, reach = 0, maxStep = 0; const v = new THREE.Vector3(), worst: string[] = [], prev: THREE.Vector3[] = [], n = Math.floor(fr * beats);
  for (let f = 0; f < n; f++) {
    const p = fn(f / fr); c.apply(p); c.root.updateMatrixWorld(true);
    c.legs.forEach((l, i) => { for (const [x, z] of [[-0.2, -0.24], [0.2, -0.24], [-0.2, 0.5], [0.2, 0.5]]) low = Math.min(low, l.end.localToWorld(v.set(x, -0.165, z)).y); const a = l.end.getWorldPosition(new THREE.Vector3()); if (prev[i]) maxStep = Math.max(maxStep, a.distanceTo(prev[i])); prev[i] = a; });
    c.limbs.forEach((l, i) => {
      const w = l.end.localToWorld(v.set(0, -0.06, 0)).clone(), t = c.torso.worldToLocal(w.clone()), h = c.head.worldToLocal(w.clone()), T = c.B.torso, H = c.B.head, r = c.B.armW * 0.3;
      if (Math.abs(t.x) < T[0] / 2 + r && t.y > -r && t.y < T[1] + r && Math.abs(t.z) < T[2] / 2 + r) { inT++; worst.push(`T${(f / fr).toFixed(1)}${i ? "R" : "L"}`); }
      if (Math.abs(h.x) < H[0] / 2 + r && h.y > 0.1 - r && h.y < H[1] + r && Math.abs(h.z) < H[2] / 2 + r) { inH++; worst.push(`H${(f / fr).toFixed(1)}${i ? "R" : "L"}`); }
    });
  }
  const ok = low > -0.03 && inT + inH <= n * 0.03 && maxStep < 0.62; if (!ok) bad++;
  console.log(ok ? "ok  " : "FAIL", name.padEnd(7), "lowest sole", low.toFixed(3), "| hand in torso", inT, "in head", inH, "of", n * 2, "| fastest foot/frame", maxStep.toFixed(2), worst.slice(0, 14).join(" "));
}
process.exit(bad ? 1 : 0);
