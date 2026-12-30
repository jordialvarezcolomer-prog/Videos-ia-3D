"""Sounds made from scratch (numpy), nothing downloaded: bells, clicks, steps, whooshes, rumbles, bubbles, lamps, cracks, splashes.
usage in an episode:  from sounds import *;  K = Mix(seconds);  K.put(whoosh(1.5, 120, 2600, .35), t, gain, pan, hall, room);  K.save("sfx.wav")
Levels that were approved: about 14 dB under the voice in the pauses, 18 dB under it while it speaks."""
import numpy as np, wave
SR = 48000; rng = np.random.default_rng(4)
T = lambda d: np.arange(int(d * SR)) / SR
def noise(n): return rng.standard_normal(int(n))
def band(x, lo, hi, soft=.35):
    f = np.fft.rfftfreq(len(x), 1 / SR); l = np.log2(np.maximum(f, 1)); g = 1 / (1 + np.exp(-(l - np.log2(lo)) / soft * 3)) / (1 + np.exp((l - np.log2(hi)) / soft * 3)); return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def conv(x, h): n = len(x) + len(h) - 1; m = 1 << int(np.ceil(np.log2(n))); return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(h, m), m)[:n]
def hall(d, lo=200, hi=5000): h = band(noise(d * SR), lo, hi) * np.exp(-T(d) * 5.5 / d); return h / np.sqrt((h ** 2).sum())
HL, HR, SL, SR_ = hall(2.2), hall(2.2), hall(.5, 300, 7000), hall(.5, 300, 7000)
class Mix:
    def __init__(self, seconds): self.x = np.zeros((int(seconds * SR) + SR * 6, 2)); self.n = int(seconds * SR)
    def put(self, x, t, g=1.0, pan=0.0, wet=0.0, small=0.0):
        x = np.asarray(x, float) * g; i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        for c, s in ((0, 1 - max(0, pan)), (1, 1 + min(0, pan))):
            for y in [x * s] + ([conv(x, (HL, HR)[c]) * wet] if wet else []) + ([conv(x, (SL, SR_)[c]) * small] if small else []): n = min(len(y), len(self.x) - i); self.x[i:i + n, c] += y[:n]
    def save(self, path):
        y = (np.clip(self.x[:self.n], -1, 1) * 32767).astype('<i2')
        with wave.open(path, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(y.tobytes())
def env(d, a=.01, r=.05): t = T(d); return np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)
def bell(f=520, d=3.6, bright=1.0):
    t = T(d); x = sum(a * np.exp(-t * k) * np.sin(2 * np.pi * f * r * t + p) for r, a, k, p in ((.5, .35, .9, 0), (1, .8, 1.3, .3), (1.003, .4, 1.4, 1), (1.19, .5, 1.7, 2), (1.5, .28, 2.2, 0), (2, .5 * bright, 2.6, 1), (2.52, .3 * bright, 3.8, 0), (3.01, .22 * bright, 5, 2), (4.1, .16 * bright, 7, 0), (5.4, .10 * bright, 10, 1))); x += .25 * bright * band(noise(len(t)), 2000, 8000) * np.exp(-t * 90); return x * np.clip(t / .002, 0, 1) * np.clip((d - t) / .2, 0, 1) * .4
def click(f=1900): t = T(.05); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 190) + .7 * band(noise(len(t)), 1500, 7000) * np.exp(-t * 260)) * .85
def clunk(f=110, d=.35): t = T(d); return (np.sin(2 * np.pi * f * t * (1 + .5 * np.exp(-t * 40))) * np.exp(-t * 16) + .5 * band(noise(len(t)), 300, 2500) * np.exp(-t * 55) + .3 * np.sin(2 * np.pi * 742 * t) * np.exp(-t * 26)) * .7
def pop(f=420, up=1.9): t = T(.12); return np.sin(2 * np.pi * np.cumsum(f * (1 + up * t / .12)) / SR) * np.exp(-t * 34) * np.clip(t / .003, 0, 1)
def ting(f): t = T(.9); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 6) * np.clip(t / .003, 0, 1) * .4
def step(hard=1.0): t = T(.11); return (np.sin(2 * np.pi * 95 * t) * np.exp(-t * 45) + hard * .5 * band(noise(len(t)), 700, 4000) * np.exp(-t * 85)) * .6
def whoosh(d, lo, hi, peak=.5): t = T(d); u = t / d; e = np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.6); a, b = band(noise(len(t)), lo, (lo * hi) ** .5), band(noise(len(t)), (lo * hi) ** .5, hi); return (a * (1 - e * .6) + b * e) * e
def rumble(d, f=42): t = T(d); f = f * 1.35; return .62 * (np.sin(2 * np.pi * f * t + 1.5 * np.sin(2 * np.pi * .7 * t)) + .45 * np.sin(2 * np.pi * f * 2 * t + 1) + .6 * np.sin(2 * np.pi * f * 1.5 * t + np.sin(2 * np.pi * .43 * t)) + .30 * np.sin(2 * np.pi * f * 3.02 * t) + 1.2 * band(noise(len(t)), 40, 170)) * .5 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .7
def bubbles(d, n, f0=350, f1=1100):
    x = np.zeros(int((d + .3) * SR))
    for _ in range(n): p = pop(rng.uniform(f0, f1), rng.uniform(.5, 1.6)) * rng.uniform(.2, 1); i = int(rng.uniform(0, d) * SR); x[i:i + len(p)] += p
    return x
def gull(f=1500):
    x = [];
    for k in range(rng.integers(2, 5)): t = T(.26); g = f * (1 + .28 * np.sin(np.pi * (t / .26) ** .6)) * (1 - .05 * k); p = 2 * np.pi * np.cumsum(g) / SR; x += [(np.sin(p) + .5 * np.sin(2 * p) + .25 * np.sin(3 * p)) * np.sin(np.pi * t / .26) ** .8 * .3, np.zeros(int(.07 * SR))]
    return np.concatenate(x)
def snore(d=.95):
    t = T(d); f = 62 + 14 * np.sin(np.pi * t / d); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; x = band(saw * (.5 + .5 * np.sin(2 * np.pi * 24 * t)), 90, 900) + .5 * band(noise(len(t)), 250, 1500) * (.5 + .5 * np.sin(2 * np.pi * 24 * t)); return x * np.sin(np.pi * t / d) ** .8
def squeak(d=.22, f=900): t = T(d); p = 2 * np.pi * np.cumsum(f * (1 + .35 * np.sin(2 * np.pi * 9 * t) + .5 * t / d)) / SR; return (np.sin(p) + .4 * np.sin(2 * p)) * np.sin(np.pi * t / d) * .3
def crack(): t = T(.5); x = band(noise(len(t)), 500, 7000) * np.exp(-t * 26); [x.__setitem__(slice(int(a * SR), None), x[int(a * SR):] + .8 * (band(noise(len(t)), 900, 6000) * np.exp(-t * 70))[:len(t) - int(a * SR)]) for a in (.03, .06, .11)]; return x + .8 * np.sin(2 * np.pi * 130 * t) * np.exp(-t * 22)
def splash(d=.75): t = T(d); return (band(noise(len(t)), 350, 5500) * np.exp(-t * 6.5) * np.clip(t / .012, 0, 1) + .5 * band(noise(len(t)), 90, 500) * np.exp(-t * 13)) + .5 * bubbles(d - .3, 9, 500, 1500)[:len(t)]
def lamp(K, t, on=True, g=.5):  # switch + glow, straight into the mix K
    K.put(clunk(120 if on else 95), t - .05, g, .1, .12, .4); x = T(.9)
    if on: K.put(np.sin(2 * np.pi * np.cumsum(110 + 330 * (1 - np.exp(-x * 7))) / SR) * np.exp(-x * 3.2) * .6 + band(noise(len(x)), 300, 3000) * np.exp(-x * 7) * .4, t, g * .5, 0, .35)
    else: K.put(np.sin(2 * np.pi * np.cumsum(60 + 300 * np.exp(-x * 9)) / SR) * np.exp(-x * 6) * .6, t, g * .4, 0, .3)
def whale(f=150, d=1.7): t = T(d); p = 2 * np.pi * np.cumsum(f * (1 + .55 * np.sin(np.pi * (t / d) ** 1.4))) / SR; return (np.sin(p) + .3 * np.sin(2 * p) + .12 * np.sin(3 * p)) * np.sin(np.pi * t / d) ** .7

# ───────────── the blows of the four-view hook (approved 2026-12-30): straight into the mix K, t in seconds. Several together go over 1: K.x *= .3 before save, then 13-15 dB under the voice in the pauses ─────────────
def thud(f=48, d=1.1): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * np.exp(-t * 22))) / SR) * np.exp(-t * 4.2) + .5 * band(noise(len(t)), 60, 900) * np.exp(-t * 11)
def rip(K, t, g=1.0, pan=0.0):
    """something big torn off the ground at t: grab, two cracks, air, falling rubble"""
    K.put(whoosh(.55, 60, 700, .8), t - .48, .5 * g, pan, .15); K.put(thud(44, 1.2), t - .02, .8 * g, pan * .5, .2); K.put(whoosh(.62, 180, 2600, .45), t + .12, .4 * g, pan, .2)
    for d, k in ((.04, .55), (.16, .40)): K.put(crack(), t + d, k * g, pan, .15, .3)
    for _ in range(7): K.put(clunk(rng.uniform(150, 420), .16), t + .25 + rng.uniform(0, .5), .08 * g, pan, .1, .4)
def dive(K, t, d=.95, g=1.0):
    """falling from the top of the sky from the cut at t: low and high wind and a blow under it"""
    K.put(whoosh(d, 140, 1500, .35), t - .10, .62 * g, 0, .35); K.put(whoosh(d + .15, 500, 5000, .3), t - .05, .20 * g, -.3, .4); K.put(whoosh(d - .1, 45, 500, .8), t, .55 * g, 0, .3); K.put(thud(34, 1.5), t + .02, .45 * g, 0, .5)
def incoming(K, t, d=1.1, g=1.0):
    """something comes at the lens from t and covers it at t + d: the sound grows to the very cut and the blow falls on it"""
    K.put(whoosh(d + .15, 70, 2200, .93), t, .95 * g, .15, .2); K.put(rumble(d + .2, 46), t, .55 * g); K.put(thud(33, 1.4), t + d - .03, .85 * g, 0, .1)
def rattle(K, t, d=1.2, g=1.0):
    """a quiet dinner with something enormous outside: three notes of cutlery, then plates and glass trembling louder and louder"""
    for x, f, p in ((.10, 2700, -.4), (.24, 3100, .3), (.40, 2500, -.2)): K.put(ting(f)[:int(.25 * SR)], t + x, .09 * g, p, .05, .6)
    K.put(rumble(d + .4, 30), t, .75 * g)
    for k in range(int((d - .3) / .055)): K.put(clunk(900 + 60 * (k % 3), .04), t + .35 + .055 * k, (.02 + .005 * k) * g, (-1) ** k * .4, 0, .5)
