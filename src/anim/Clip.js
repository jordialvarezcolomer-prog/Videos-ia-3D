/**
 * ANIMATION CLIP – a named set of keyframe tracks over body channels.
 * ---------------------------------------------------------------------------
 * {
 *   name, duration, loop,
 *   tracks: { 'shoulderR.rz': [[t, v, interp?, ease?], ...], ... },
 *   overlap: { arms: 0.04, head: -0.02 }   // per-group time offset (s): + = lags, - = leads
 *   mask: ['arms','head']                  // groups this clip drives when used as overlay
 *   move: tracks 'move.x','move.z' = local root displacement (committed when the clip ends)
 *   face: [{ t, expr, intensity }]         // expression cues
 *   tags, description
 * }
 * Channels missing from a clip fall back to the rest pose (or to the layer below when overlaid).
 */
import { Track } from '../core/curves.js';
import { CHANNEL_GROUP } from '../rig/Character.js';

export class Clip {
  constructor(def) {
    this._def = def;
    this.name = def.name;
    this.description = def.description || '';
    this.category = def.category || 'misc';
    this.duration = def.duration;
    this.loop = !!def.loop;
    this.overlap = def.overlap || {};
    this.mask = def.mask || null;
    this.face = def.face || [];
    this.tags = def.tags || [];
    this.blendIn = def.blendIn;   // transition half-life override when entering
    this.next = def.next || null; // clip to chain into after a one-shot (e.g. 'idle')
    this.tracks = {};
    for (const [ch, keys] of Object.entries(def.tracks)) {
      this.tracks[ch] = new Track(keys, { loop: this.loop, duration: this.duration });
    }
    this.channels = Object.keys(this.tracks);
  }

  _t(ch, t) {
    const d = this.overlap[CHANNEL_GROUP(ch)] || 0;
    const tt = t - d;
    if (this.loop) return tt;
    return Math.max(0, Math.min(this.duration, tt));
  }

  /** Sample into `out`. `speed` is not applied here (Animator owns clip time). */
  sample(t, out = {}) {
    for (const ch of this.channels) out[ch] = this.tracks[ch].eval(this._t(ch, t));
    return out;
  }

  velocity(t, out = {}) {
    for (const ch of this.channels) out[ch] = this.tracks[ch].deriv(this._t(ch, t));
    return out;
  }
}
