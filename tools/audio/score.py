#!/usr/bin/env python3
"""Quirky Comedy Pizzicato underscore for an episode (no samples, no downloads; deterministic numpy).

usage: python3 tools/audio/score.py <cues.json> <out.wav>
cues.json: {"duration": s, "sections": [{"t": s, "mood": "playful"|"playful2"|"night"|"tension"|"cliff"|"hit"}...]}

Sound (organic, warm, 120 BPM):
  strings  – violin and cello PIZZICATO from a plucked-string model (Karplus–Strong, fractional
             delay, finger-noise excitation), then a WOODEN BODY (modal impulse response: the
             air/wood resonances of a violin / cello box) and a RESONANT LOW-PASS (2-pole, Q≈1.4)
  marimba  – soft mallet modal bars (1 : 3.93 : 9.2 partials), doubling the tune an octave up
  bass     – clean cello/bass pizzicato on beats 1 and 3
  perc     – soft shaker on the 8ths, rimshot/finger snap on 2 and 4
  room     – a small wooden room reverb (exponentially decaying, darkened noise IR) on a send
Moods: playful (boom-chick + tune), playful2 (walking bass + answer phrase), night (sparse
marimba + harmonics), tension (sneaky A-minor cello ostinato, ticking violin), cliff (accelerating
rising pizz + marimba roll), hit (low slam + boom, then silence). Sections switch on the bar
nearest to each cue; a falling pizz glissando leads into tension.
"""
import json, sys, wave
import numpy as np

SR = 48000
BPM = 120
B = 60 / BPM            # beat (s)
BAR = 4 * B
rng = np.random.default_rng(7)
cues = json.load(open(sys.argv[1]))
D = cues['duration'] + 0.8
N = int(D * SR)
stems = {k: np.zeros((N, 2)) for k in ('str', 'bass', 'mar', 'perc', 'fx')}

def put(stem, sig, t, pan=0.0, gain=1.0):
    i = int(round(t * SR))
    if i >= N or i + len(sig) <= 0: return
    s = sig[: max(0, N - i)] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    stems[stem][i:i + len(s), 0] += s * l
    stems[stem][i:i + len(s), 1] += s * r

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR

# ── plucked string (Karplus–Strong, vectorised one period at a time) ──────────────────────────
_ks = {}
def pizz(m, tau=0.35, bright=0.55, d=None, seed=0):
    """pizzicato note: tau = ring time (s), bright = excitation brightness (finger vs nail)."""
    key = (m, tau, bright, seed)
    if key in _ks: return _ks[key]
    f = hz(m); P = SR / f; Pi = int(np.floor(P - 0.5)); w = P - 0.5 - Pi  # fractional delay weight
    d = d or min(2.2, tau * 4)
    n = int(d * SR); y = np.zeros(n + 2 * Pi + 2)
    r = np.random.default_rng(int(m * 13 + seed))
    ex = r.standard_normal(Pi + 1)
    k = max(1, int(round((1 - bright) * 6)))                                   # finger = soft: smooth the burst
    ex = np.convolve(ex, np.ones(k) / k, mode='same')
    pos = max(1, int(Pi * 0.18)); ex[pos:] -= ex[:-pos] * 0.6                  # pluck position comb
    ex -= ex.mean()                                                            # no DC (no sub rumble)
    ex /= np.abs(ex).max() + 1e-9
    y[:Pi + 1] = ex
    g = np.exp(-1 / (f * tau))                                                 # per-period loss
    i = Pi + 1
    while i < len(y):
        j = min(len(y), i + Pi)
        a = y[i - Pi:j - Pi]; b = y[i - Pi - 1:j - Pi - 1]
        y[i:j] = g * ((1 - w) * 0.5 * (a + b) + w * b)
        i = j
    y = y[Pi + 1:Pi + 1 + n]
    y *= np.minimum(1, np.arange(n) / (0.0015 * SR))                           # no click
    y *= np.minimum(1, (n - np.arange(n)) / (0.03 * SR))
    _ks[key] = y * 0.5
    return _ks[key]

def marimba(m, d=1.0, soft=1.0):
    t = tt(d); f = hz(m)
    y = (np.sin(2 * np.pi * f * t) * np.exp(-t * 4.2)
         + 0.32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 11)
         + 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 26) * soft)
    return y * np.minimum(1, t / 0.003) * 0.32

def shaker(d=0.09, gain=1.0):
    t = tt(d); n = rng.standard_normal(len(t))
    n = n - np.concatenate(([0], n[:-1])) * 0.92                              # high-passed seeds
    return n * np.exp(-t * 55) * np.minimum(1, t / 0.008) * 0.05 * gain

def snap(gain=1.0):
    """rimshot / finger snap: short band-limited crack + woody tick."""
    t = tt(0.12); n = rng.standard_normal(len(t))
    n = np.convolve(n, [1, 0, -1], mode='same')                               # band-pass-ish
    tone = np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 90) + 0.6 * np.sin(2 * np.pi * 520 * t) * np.exp(-t * 60)
    return (n * np.exp(-t * 70) * 0.18 + tone * 0.22) * gain

def boom():
    t = tt(2.6); f = 48 * np.exp(-t * 1.2) + 26
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5)
    return (y + 0.25 * rng.standard_normal(len(t)) * np.exp(-t * 9)) * 0.9

# ── convolution helpers (body resonance, resonant low-pass, room) ─────────────────────────────
def conv(x, h):
    n = 1 << int(np.ceil(np.log2(len(x) + len(h))))
    out = np.zeros_like(x)
    for c in range(x.shape[1]):
        out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], n) * np.fft.rfft(h, n), n)[:len(x)]
    return out

def body_ir(modes, d=0.25):
    """wooden box: damped resonant modes (freq, Q, gain) + the direct sound."""
    t = tt(d); h = np.zeros_like(t); h[0] = 1.0
    for f, q, g in modes:
        a = np.pi * f / q
        h += g * (2 * a / SR) * np.exp(-a * t) * np.sin(2 * np.pi * f * t) * 6
    return h

def reslp_ir(fc, q, d=0.05):
    """2-pole resonant low-pass impulse response (normalised DC gain = 1)."""
    t = tt(d); w0 = 2 * np.pi * fc; a = w0 / (2 * q); wd = np.sqrt(max(1e-6, w0 ** 2 - a ** 2))
    h = np.exp(-a * t) * np.sin(wd * t)
    return h / h.sum()

def room_ir(rt60=0.7, d=1.2):
    t = tt(d); n = rng.standard_normal(len(t))
    n = np.convolve(n, np.ones(6) / 6, mode='same')                           # darker wood room
    h = n * np.exp(-6.9 * t / rt60) * np.minimum(1, t / 0.012)
    for dt, g in ((0.011, 0.5), (0.017, 0.35), (0.023, 0.3), (0.031, 0.22)): h[int(dt * SR)] += g * 4  # early reflections
    return h / np.sqrt((h ** 2).sum())

# ── harmony / tunes (C major quirky; A minor for the tension) ─────────────────────────────────
PROG = [(48, [60, 64, 67]), (45, [57, 60, 64]), (50, [57, 62, 65]), (43, [55, 59, 62, 65])]   # C  Am  Dm  G7
TUNE = [[(0, 72), (0.5, 74), (1, 76), (1.5, 72), (2.5, 79), (3, 77), (3.5, 76)],
        [(0, 72), (1, 69), (1.5, 72), (2, 76), (3, 74), (3.5, 72)],
        [(0, 74), (0.5, 77), (1, 81), (2, 79), (2.5, 77), (3, 76), (3.5, 74)],
        [(0, 71), (0.5, 74), (1, 77), (1.5, 76), (2, 74), (3, 67), (3.5, 71)]]
ANSWER = [[(0.5, 79), (1, 76), (2, 72), (3.5, 74)], [(0.5, 76), (1.5, 81), (2.5, 79)],
          [(0, 77), (1, 74), (2.5, 77), (3, 81)], [(0.5, 79), (1.5, 77), (2, 74), (3, 71), (3.5, 74)]]

def bar_playful(t, nb, e, two):
    root, ch = PROG[nb % 4]
    def ok(x): return x < e - 0.02
    # bass pizz on 1 and 3 (root / fifth), walking pickup in playful2
    put('bass', pizz(root, tau=0.45, bright=0.35), t, gain=1.0)
    if ok(t + 2 * B): put('bass', pizz(root + 7, tau=0.4, bright=0.35), t + 2 * B, gain=0.85)
    if two and ok(t + 3.5 * B): put('bass', pizz(root + 11 if nb % 2 else root + 9, tau=0.25, bright=0.35), t + 3.5 * B, gain=0.55)
    # violin chord pizz on the off-beats ("chick"), spread across the stereo field
    for b in (1, 3):
        if ok(t + b * B):
            for i, m in enumerate(ch[:3]): put('str', pizz(m + 12, tau=0.22, bright=0.6, seed=i), t + b * B + i * 0.008, pan=-0.35 + 0.35 * i, gain=0.28)
    # tune: violin pizz + marimba one octave up (soft)
    tune = (ANSWER if two and nb % 2 else TUNE)[nb % 4]
    for bt, m in tune:
        tk = t + bt * B
        if ok(tk):
            put('str', pizz(m, tau=0.32, bright=0.7, seed=3), tk, pan=0.15, gain=0.62)
            put('mar', marimba(m + 12, 0.9), tk, pan=0.3, gain=0.42)
    # percussion: shaker 8ths, snap on 2 and 4
    for k in range(8):
        if ok(t + k * B / 2): put('perc', shaker(gain=1.0 if k % 2 else 0.6), t + k * B / 2, pan=0.4)
    for b in (1, 3):
        if ok(t + b * B): put('perc', snap(), t + b * B, pan=-0.15, gain=0.7)

def bar_night(t, nb, e):
    root, ch = PROG[nb % 4]
    arp = [ch[0], ch[1], ch[2], ch[1] + 12]
    for k, m in enumerate(arp):
        if t + k * B < e: put('mar', marimba(m + 12, 1.4, soft=0.6), t + k * B, pan=-0.3 + 0.2 * k, gain=0.45)
    put('bass', pizz(root, tau=0.8, bright=0.25), t, gain=0.55)
    if nb % 2 == 0 and t + 2.5 * B < e: put('str', pizz(ch[2] + 24, tau=0.9, bright=0.3, seed=5), t + 2.5 * B, pan=0.4, gain=0.25)  # harmonic-like ping

def bar_tension(t, nb, e):
    osti = [45, 45, 48, 45, 52, 45, 51, 52] if nb % 2 == 0 else [45, 45, 48, 45, 53, 52, 48, 47]
    for k, m in enumerate(osti):
        if t + k * B / 2 < e: put('bass', pizz(m, tau=0.16, bright=0.45), t + k * B / 2, gain=0.85 if k % 2 == 0 else 0.6)
    for k in range(4):
        if t + (k + 0.5) * B < e: put('str', pizz(88 if k % 2 else 86, tau=0.08, bright=0.8, seed=k), t + (k + 0.5) * B, pan=0.45, gain=0.22)
    if t + 3 * B < e: put('perc', snap(0.8), t + 3 * B, pan=-0.1)
    if nb % 2 == 1 and t < e: put('mar', marimba(57, 1.6, soft=0.5), t, pan=-0.3, gain=0.4)

def sec_cliff(t0, e):
    """accelerating rising pizz (chromatic) + marimba roll, crescendo."""
    t, m, k = t0, 45, 0
    while t < e - 0.02:
        frac = (t - t0) / max(0.1, e - t0)
        put('str', pizz(m + 12, tau=0.12, bright=0.6 + 0.3 * frac, seed=k % 4), t, pan=-0.3 + 0.6 * (k % 2), gain=0.25 + 0.5 * frac)
        put('bass', pizz(m - 12, tau=0.12, bright=0.4), t, gain=0.3 + 0.5 * frac) if k % 2 == 0 else None
        put('mar', marimba(m + 24, 0.4, soft=0.8), t, pan=0.3, gain=0.15 + 0.35 * frac)
        step = B / 2 * (1 - 0.6 * frac) + 0.045
        t += step; k += 1; m = 45 + (k // 2) % 12

def sec_hit(t0):
    for m, g in ((33, 1.0), (45, 0.8), (57, 0.5), (40, 0.6)): put('bass', pizz(m, tau=1.2, bright=0.6), t0, gain=g)
    put('fx', boom(), t0, gain=0.9)

def gliss_down(t_end):
    """falling pizz glissando leading into the tension (replaces a synth tape-stop)."""
    for k in range(8): put('str', pizz(84 - k * 2, tau=0.1, bright=0.7, seed=k), t_end - (8 - k) * 0.06, pan=0.3 - 0.08 * k, gain=0.3)

secs = cues['sections']
for si, s in enumerate(secs):
    mood = s['mood']
    t0 = round(s['t'] / BAR) * BAR if mood not in ('hit', 'cliff') else s['t']
    e = secs[si + 1]['t'] if si + 1 < len(secs) else D
    if mood in ('playful', 'playful2', 'night', 'tension'):
        t, nb = t0, 0
        while t < e - 0.05:
            if mood == 'night': bar_night(t, nb, e)
            elif mood == 'tension': bar_tension(t, nb, e)
            else: bar_playful(t, nb, e, mood == 'playful2')
            t += BAR; nb += 1
    elif mood == 'cliff': sec_cliff(t0, e)
    elif mood == 'hit': sec_hit(t0)
    if si + 1 < len(secs) and secs[si + 1]['mood'] == 'tension' and mood.startswith('playful'): gliss_down(secs[si + 1]['t'])

# ── wooden bodies, resonant low-passes, room ───────────────────────────────────────────────────
violin_body = body_ir([(285, 12, 0.9), (460, 10, 0.7), (550, 14, 0.5), (1050, 8, 0.4), (2400, 6, 0.25)])
cello_body = body_ir([(98, 10, 0.9), (180, 9, 0.8), (220, 12, 0.6), (405, 10, 0.4), (800, 6, 0.2)])
dry = (conv(conv(stems['str'], violin_body), reslp_ir(3600, 1.4))
       + conv(conv(stems['bass'], cello_body), reslp_ir(1400, 1.2))
       + conv(stems['mar'], reslp_ir(5200, 0.9))
       + stems['perc'] * 0.9 + stems['fx'])
wet = conv(dry, room_ir(0.75)) * 0.16
mix = dry + wet
# high-pass ≈ 70 Hz (raised-cosine ramp 40→80 Hz, zero-phase on the whole mix): no sub rumble under the voice
_n = 1 << int(np.ceil(np.log2(len(mix)))); _f = np.fft.rfftfreq(_n, 1 / SR)
_h = np.clip((_f - 40) / 40, 0, 1); _h = 0.5 - 0.5 * np.cos(np.pi * _h)
for c in range(2): mix[:, c] = np.fft.irfft(np.fft.rfft(mix[:, c], _n) * _h, _n)[:len(mix)]
mix = np.tanh(mix * 1.1) / 1.1                                           # gentle tape-like soft clip
mix *= 0.89 / (np.abs(mix).max() + 1e-9)
pcm = (mix * 32767).astype(np.int16)
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('score →', sys.argv[2], f'{D:.2f}s')
