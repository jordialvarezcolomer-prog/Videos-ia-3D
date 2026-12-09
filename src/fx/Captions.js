/**
 * WORD-BY-WORD CAPTIONS – high-contrast karaoke style
 * ---------------------------------------------------------------------------
 * Timing comes from the references (one beat per word, pop-in) and the look is high contrast:
 *   - a short PHRASE (≤ 3 words, broken at punctuation / long pauses / a new line) is shown
 *     centred at ≈ 72 % of the frame height; the phrase pops in (backOut 0.15 s)
 *   - inactive words: pure white #FFFFFF; the ACTIVE word: vibrant yellow #FFD600, scaled 1.08
 *   - thick black outline (CSS: -webkit-text-stroke 6px black; paint-order: stroke fill) and a
 *     drop shadow (CSS: text-shadow 0 4px 10px rgba(0,0,0,.9)); sizes are given for a 1080-wide
 *     frame and scaled to the canvas, so it reads on white walls and bright sky alike
 * Drawn on a 2D canvas layered over the WebGL canvas (also captured by the renderer).
 */
import { backOut } from '../core/easing.js';
import './captionFont.js';

const pop = backOut(2.2);
export const CAPTION_STYLE = {
  y: 0.72, size: 0.085, maxWords: 3, gap: 0.9,
  fill: '#FFFFFF', active: '#FFD600', activeScale: 1.08,
  stroke: '#000000', strokePx: 6, shadow: { color: 'rgba(0,0,0,0.9)', x: 0, y: 4, blur: 10 }, ref: 1080,
  font: '900 {px}px "Arial Black", "Arial Rounded MT Bold", "DejaVu Sans", sans-serif',
};

/** "pop1": the reference style (maze video): ONE word at a time, lower-case, chunky rounded font, lime-yellow fill,
 *  black outline + hard drop shadow, soft scale pop (×0.86 → slight overshoot → 1 in ≈ 0.24 s, fade-in 0.07 s) at 70 % of the frame height */
export const POP1_STYLE = { mode: 'word', y: 0.7, size: 0.098, lower: true, fill: '#F4EE1C', stroke: '#0a0804', strokePx: 7, font: '800 {px}px "Baloo2Caption", "Arial Rounded MT Bold", "DejaVu Sans", sans-serif' };
const popWord = backOut(1.25);

export class Captions {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.o = { ...CAPTION_STYLE, ...opts };
    this.words = []; // [{t, end, w, emph, line?}]
    this.groups = [];
  }

  setStyle(name) { this.o = { ...CAPTION_STYLE, ...(name === 'pop1' ? POP1_STYLE : {}) }; this.groups = []; this.set(this.words); }

  drawWord(cur, t) {
    const { c, x, o } = this, k = c.width / o.ref, age = t - cur.t, a = Math.max(0, age), sc = 1 - 0.12 * Math.exp(-8 * a) * Math.cos(15 * a) + 0.05 * Math.exp(-14 * a);   // very soft damped bounce
    const txt = o.lower ? cur.w.toLowerCase() : cur.w, px = Math.round(c.width * o.size * (cur.emph ? 1.12 : 1));
    x.save(); x.translate(c.width / 2, c.height * o.y); x.scale(sc, sc);
    x.globalAlpha = Math.min(1, age / 0.07);
    x.font = o.font.replace('{px}', px); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.miterLimit = 2;
    const lw = Math.max(3, o.strokePx * 2 * k * (px / (c.width * 0.085)) * 0.5);
    x.lineWidth = lw; x.strokeStyle = o.stroke; x.fillStyle = o.stroke; x.shadowColor = 'transparent';
    const d = px * 0.05; x.strokeText(txt, d, d * 1.2); x.fillText(txt, d, d * 1.2);        // hard drop shadow
    x.strokeText(txt, 0, 0); x.fillStyle = o.fill; x.fillText(txt, 0, 0);
    x.restore();
  }

  /** words: [{t, w, emph?, line?}] or a sentence + start + words-per-second */
  set(words) {
    this.words = words.slice().sort((a, b) => a.t - b.t);
    for (let i = 0; i < this.words.length; i++) this.words[i].end ??= this.words[i + 1]?.t ?? this.words[i].t + 0.6;
    // phrases: ≤ maxWords, broken after punctuation, at a pause, or where the script line changes
    this.groups = []; let cur = [];
    this.words.forEach((w, i) => {
      const prev = this.words[i - 1];
      if (cur.length && (cur.length >= this.o.maxWords || /[.!?,…:;]$/.test(prev.w) || w.t - prev.t > this.o.gap || (w.line !== undefined && w.line !== prev.line))) { this.groups.push(cur); cur = []; }
      cur.push(i); w.g = this.groups.length;
    });
    if (cur.length) this.groups.push(cur);
  }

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
    const ci = this.words.findIndex((w) => t >= w.t && t < w.end);
    if (ci < 0) return;
    if (o.mode === 'word') return this.drawWord(this.words[ci], t);
    const cur = this.words[ci], group = this.groups[cur.g].map((k) => this.words[k]);
    const k = c.width / o.ref;
    const age = t - group[0].t, s = 0.55 + 0.45 * pop(Math.min(1, age / 0.15));
    let px = Math.round(c.width * o.size * (group.length === 1 && cur.emph ? 1.25 : 1));
    x.font = o.font.replace('{px}', px);
    const space = x.measureText(' ').width;
    let widths = group.map((w) => x.measureText(w.w).width), total = widths.reduce((a, b) => a + b, 0) + space * (group.length - 1);
    const maxW = c.width * 0.9 / o.activeScale;
    if (total > maxW) { const f = maxW / total; px = Math.floor(px * f); x.font = o.font.replace('{px}', px); widths = widths.map((w) => w * f); total *= f; }
    const sp = space * (px / Math.round(c.width * o.size * (group.length === 1 && cur.emph ? 1.25 : 1)));
    x.save();
    x.translate(c.width / 2, c.height * o.y);
    x.scale(s, s);
    x.globalAlpha = Math.min(1, age / 0.06);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.miterLimit = 2;
    // layout with the active word's 1.08 scale included, so it never touches its neighbours
    const scale = (w) => (w === cur ? 1 + (o.activeScale - 1) * Math.min(1, (t - w.t) / 0.06) : 1);
    const ws = group.map((w, i) => widths[i] * scale(w)), tot = ws.reduce((a, b) => a + b, 0) + sp * 1.25 * (group.length - 1);
    let cx = -tot / 2;
    const items = group.map((w, i) => { const mid = cx + ws[i] / 2; cx += ws[i] + sp * 1.25; return { w, mid, on: w === cur }; });
    const paint = (it, pass) => {
      const sc = scale(it.w);
      x.save(); x.translate(it.mid, 0); x.scale(sc, sc);
      if (pass === 'stroke') {
        x.shadowColor = o.shadow.color; x.shadowBlur = o.shadow.blur * k; x.shadowOffsetX = o.shadow.x * k; x.shadowOffsetY = o.shadow.y * k;
        x.lineWidth = Math.max(2, o.strokePx * 2 * k * (px / (c.width * o.size))); x.strokeStyle = o.stroke; x.strokeText(it.w.w, 0, 0);
      } else { x.shadowColor = 'transparent'; x.fillStyle = it.on ? o.active : o.fill; x.fillText(it.w.w, 0, 0); }
      x.restore();
    };
    // paint-order: stroke (with its shadow) under every fill; the active word last so its 1.08 scale sits on top
    const order = items.filter((i) => !i.on).concat(items.filter((i) => i.on));
    for (const it of order) paint(it, 'stroke');
    for (const it of order) paint(it, 'fill');
    x.restore();
  }
}
