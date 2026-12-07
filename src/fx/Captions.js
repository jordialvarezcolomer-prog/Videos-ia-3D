/**
 * WORD-BY-WORD CAPTIONS (reference style)
 * ---------------------------------------------------------------------------
 * Observed in all three videos (frame-level):
 *   - one word at a time, centred, at ≈ 72 % of the frame height
 *   - heavy rounded sans, yellow fill (#f4f03a-ish), thick black outline + soft shadow
 *   - each word POPS: frame 1 small (≈ 60 %), frame 2 overshoot (≈ 120 %), settles by
 *     frame 4–5 → here backOut(2.2) over 0.15 s, plus a tiny 0→1 alpha in 2 frames
 *   - emphasised words (nouns/verbs of the beat) are shown ≈ 25 % larger
 * Drawn on a 2D canvas layered over the WebGL canvas (also captured by the renderer).
 */
import { backOut } from '../core/easing.js';

const pop = backOut(2.2);

export class Captions {
  constructor(canvas, { y = 0.72, size = 0.085, fill = '#f6f23c', stroke = '#121212', font = '900 {px}px "Arial Black", "Arial Rounded MT Bold", "DejaVu Sans", sans-serif' } = {}) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.o = { y, size, fill, stroke, font };
    this.words = []; // [{t, end, w, emph}]
  }

  /** words: [{t, w, emph?}] or a sentence + start + words-per-second */
  set(words) { this.words = words.slice().sort((a, b) => a.t - b.t); for (let i = 0; i < this.words.length; i++) this.words[i].end ??= this.words[i + 1]?.t ?? this.words[i].t + 0.6; }

  static fromText(text, start, wps = 2.6) {
    const out = []; let t = start;
    for (const raw of text.split(/\s+/).filter(Boolean)) {
      const emph = raw.startsWith('*');
      const w = raw.replace(/^\*/, '');
      out.push({ t, w, emph });
      t += (0.18 + w.length * 0.035) * (2.6 / wps) + (/[.,!?]$/.test(w) ? 0.15 : 0);
    }
    return out;
  }

  draw(t) {
    const { c, x, o } = this;
    x.clearRect(0, 0, c.width, c.height);
    const cur = this.words.find((w) => t >= w.t && t < w.end);
    if (!cur) return;
    const age = t - cur.t;
    const s = 0.55 + 0.45 * pop(Math.min(1, age / 0.15));
    const px = Math.round(c.width * o.size * (cur.emph ? 1.25 : 1));
    x.save();
    x.translate(c.width / 2, c.height * o.y);
    x.scale(s, s);
    x.globalAlpha = Math.min(1, age / 0.06);
    x.font = o.font.replace('{px}', px);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = px * 0.18; x.shadowOffsetY = px * 0.06;
    x.lineWidth = px * 0.2; x.strokeStyle = o.stroke; x.strokeText(cur.w, 0, 0);
    x.shadowColor = 'transparent';
    x.fillStyle = o.fill; x.fillText(cur.w, 0, 0);
    x.restore();
  }
}
