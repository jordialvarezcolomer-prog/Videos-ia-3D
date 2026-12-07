#!/usr/bin/env python3
"""Procedural underscore for an episode (no samples, no downloads; deterministic).

usage: python3 tools/audio/score.py <cues.json> <out.wav>
cues.json: {"duration": s, "sections": [{"t": s, "mood": "playful"|"playful2"|"night"|"tension"|"cliff"|"hit"}...]}

Moods (the language of the reference shorts: light pizzicato comedy, then a dark turn):
  playful  – I–vi–IV–V pizzicato arpeggios, glockenspiel motif, soft bass, shaker (108 BPM)
  playful2 – same groove with a bouncier bass and counter-melody (later scenes, keeps it fresh)
  night    – glockenspiel + soft pad only, gentle (night / lights)
  tension  – A minor pad, ticking high pizz, heartbeat (the rule)
  cliff    – rising cluster + noise riser (something is coming)
  hit      – big low boom, then silence
Sections switch on the downbeat nearest to each cue; a tape-stop marks a jump into tension.
"""
import json, sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
cues = json.load(open(sys.argv[1]))
D = cues['duration'] + 0.6
N = int(D * SR)
mix = np.zeros((N, 2))

def put(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i >= N or i + len(sig) <= 0: return
    s = sig[: max(0, N - i)] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    mix[i:i + len(s), 0] += s * l
    mix[i:i + len(s), 1] += s * r

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR

def pluck(m, d=0.35, bright=1.0):
    t = tt(d); f = hz(m); y = np.zeros_like(t)
    for k in range(1, 8):
        y += np.sin(2 * np.pi * f * k * t) * (0.7 ** k) * bright ** (k - 1) * np.exp(-t * (9 + 5 * k))
    a = np.minimum(1, t / 0.004)
    return y * a * 0.5

def glock(m, d=1.2):
    t = tt(d); f = hz(m)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 3.5) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 9) + 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 16)
    return y * np.minimum(1, t / 0.002) * 0.35

def bass(m, d=0.4):
    t = tt(d); f = hz(m)
    y = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return y * np.exp(-t * 5) * np.minimum(1, t / 0.006) * 0.55

def pad(ms, d, att=0.8):
    t = tt(d); y = np.zeros_like(t)
    for m in ms:
        for det in (-0.08, 0.08):
            f = hz(m + det)
            for k in range(1, 6): y += np.sin(2 * np.pi * f * k * t + k) / k ** 1.6
    env = np.minimum(1, t / att) * np.minimum(1, (d - t) / 0.5)
    return y * env * 0.06

def shaker(d=0.06):
    n = rng.standard_normal(int(d * SR)); n = np.diff(n, prepend=0)  # brighten
    return n * np.exp(-np.arange(len(n)) / SR * 60) * 0.06

def kick(gain=1.0):
    t = tt(0.35); f = 110 * np.exp(-t * 18) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.7 * gain

def boom():
    t = tt(4.0); f = 70 * np.exp(-t * 3) + 28
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.2)
    n = rng.standard_normal(len(t)) * np.exp(-t * 6) * 0.25
    return (y + n) * 0.9

BPM = 108; B = 60 / BPM; BAR = 4 * B
PROG = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62])]  # C Am F G
MOTIF = [(0, 72), (0.5, 74), (1, 76), (2, 79), (3, 76)]
MOTIF2 = [(0, 79), (0.5, 77), (1, 76), (1.5, 74), (2, 72), (3, 74)]
MIN = [(45, [57, 60, 64]), (41, [53, 57, 60]), (38, [50, 53, 57]), (40, [52, 56, 59])]  # Am F Dm E

secs = sorted(cues['sections'], key=lambda s: s['t'])
ends = [s['t'] for s in secs[1:]] + [D]
for si, (s, e) in enumerate(zip(secs, ends)):
    mood = s['mood']; t0 = s['t']
    nbar = 0; t = t0
    while t < e - 1e-6:
        bar_end = min(t + BAR, e)
        if mood in ('playful', 'playful2', 'night'):
            root, ch = PROG[nbar % 4]
            for k in range(8):  # eighth-note pizz arpeggio
                tk = t + k * B / 2
                if tk >= e: break
                if mood != 'night': put(pluck(ch[[0, 1, 2, 1][k % 4]] + (12 if k >= 4 and mood == 'playful2' else 0)), tk, pan=-0.3 + 0.2 * (k % 2), gain=0.8 if k % 2 == 0 else 0.55)
            if mood != 'night':
                put(bass(root), t, gain=0.9); put(bass(root + 7 if mood == 'playful2' else root), t + 2 * B, gain=0.7)
                if mood == 'playful2': put(bass(root + 12, 0.25), t + 3.5 * B, gain=0.5)
                for k in range(8): put(shaker(), t + k * B / 2 + 0.01, pan=0.5, gain=1.0 if k % 2 else 0.6)
                put(kick(0.5), t)
            mot = MOTIF2 if (mood == 'playful2' and nbar % 2) else MOTIF
            if nbar % 2 == 0 or mood == 'night':
                for b, m in mot:
                    if t + b * B < e: put(glock(m + (0 if mood != 'night' else -5)), t + b * B, pan=0.35, gain=0.55 if mood != 'night' else 0.7)
            if mood == 'night': put(pad(ch, min(BAR, e - t) + 0.3, 0.6), t, gain=0.9)
        elif mood == 'tension':
            root, ch = MIN[nbar % 4]
            put(pad([root + 12] + ch, min(BAR, e - t) + 0.4, 0.9), t, gain=1.3)
            for k in range(8): put(pluck(81 if k % 2 == 0 else 76, 0.18, 0.6), t + k * B / 2, pan=0.4, gain=0.25)  # ticking
            for k in (0, 2): put(kick(0.7), t + k * B); put(kick(0.45), t + k * B + 0.22)  # heartbeat
        elif mood == 'cliff':
            d = e - t0
            tt_ = tt(d); y = np.zeros_like(tt_)
            for m in (33, 34, 40, 45, 46):  # rising dissonant cluster
                f = hz(m) * (1 + 0.06 * tt_ / d)
                y += np.sin(2 * np.pi * np.cumsum(f) / SR)
            noise = rng.standard_normal(len(tt_)); noise = np.convolve(noise, np.ones(30) / 30, 'same')
            env = (tt_ / d) ** 2
            put((y * 0.12 + noise * 0.5) * env * np.minimum(1, (d - tt_) / 0.02), t0, gain=1.0)
            for k in range(int(d / B)): put(kick(0.4 + 0.5 * k * B / d), t0 + k * B)
            break
        elif mood == 'hit':
            put(boom(), t0, gain=1.0); break
        nbar += 1; t += BAR
    # tape stop into tension: pitch the last 0.5 s of comedy down and cut
    if si + 1 < len(secs) and secs[si + 1]['mood'] == 'tension' and mood.startswith('playful'):
        i1 = int(e * SR); i0 = i1 - int(0.5 * SR)
        seg = mix[i0:i1].copy(); n = len(seg)
        pos = np.cumsum(np.linspace(1, 0, n)); pos = np.clip(pos, 0, n - 1)
        for c in range(2): mix[i0:i1, c] = np.interp(pos, np.arange(n), seg[:, c]) * np.linspace(1, 0, n)

# gentle master: soft-clip and normalise to -1 dBFS peak (loudness is set at the final mix)
mix = np.tanh(mix * 1.2) / 1.2
mix /= max(1e-9, np.abs(mix).max()) / 0.89
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('score →', sys.argv[2], f'{D:.2f}s')
