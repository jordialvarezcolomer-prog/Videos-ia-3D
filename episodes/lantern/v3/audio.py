"""Soundtrack: narration with two breaths for the whistle, whistles, teeth, bells, crickets, a low drone.
Also writes captions.json (word by word) on the finished timeline."""
import json, os, subprocess, wave
import numpy as np

os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
DUR = 99.4
GAPS = [(53.4, 1.2), (54.9, 1.2)]          # voice time, seconds of silence inserted there
rng = np.random.default_rng(7)


def shift(t):
    return t + sum(d for at, d in GAPS if t >= at)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


mix = np.zeros((int(DUR * SR), 2), np.float32)


def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    n = min(len(sig), len(mix) - i)
    if n <= 0:
        return
    mix[i:i + n, 0] += sig[:n] * gain * (1 - max(0, pan))
    mix[i:i + n, 1] += sig[:n] * gain * (1 + min(0, pan))


def T(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=.02, r=.1):
    e = np.ones(n, np.float32)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def echo(x, delay=.19, fb=.45, n=5):
    out = np.zeros(len(x) + int(delay * n * SR), np.float32)
    for k in range(n + 1):
        i = int(delay * k * SR)
        out[i:i + len(x)] += x * fb ** k
    return out


def whistle(far=False):
    """two sliding notes, a little breath and vibrato"""
    parts = []
    for f0, f1, d in ((1250, 1900, .42), (1700, 1050, .75)):
        t = T(d)
        f = f0 + (f1 - f0) * (t / d) ** .7 + 22 * np.sin(2 * np.pi * 6.2 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) + .08 * np.sin(2 * ph) + .05 * rng.standard_normal(len(t))
        parts += [(s * env(len(t), .05, .12)).astype(np.float32), np.zeros(int(.06 * SR), np.float32)]
    x = np.concatenate(parts)
    return echo(x, .27, .5, 5) if far else echo(x, .09, .2, 2)


def click():
    t = T(.09)
    x = rng.standard_normal(len(t)) * np.exp(-t * 90) + .9 * np.sin(2 * np.pi * 820 * t) * np.exp(-t * 70)
    return echo(x.astype(np.float32), .07, .3, 3)


def bell(f=620, d=2.2):
    t = T(d)
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, a, k in ((1, 1, 2.0), (2.76, .5, 3.5), (5.4, .25, 6.0), (.5, .4, 1.4)))
    return (x / 2).astype(np.float32) * env(len(t), .003, .3)


def noise(d, lo, hi):
    n = int(d * SR)
    X = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    X *= ((f > lo) & (f < hi))
    x = np.fft.irfft(X, n)
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def thud(d=.45, f=70):
    t = T(d)
    return ((np.sin(2 * np.pi * f * t * (1 - .5 * t)) + .5 * noise(d, 60, 500)) * np.exp(-t * 11)).astype(np.float32)


def drone(d, f=55):
    t = T(d)
    x = sum(np.sin(2 * np.pi * f * m * t + m) / m for m in (1, 1.5, 2.02, 3)) * (1 + .3 * np.sin(2 * np.pi * .23 * t))
    return (x / 3).astype(np.float32) * env(len(t), 2.0, 2.0)


# narration, cut where the whistle needs room
voice = load('audio/voice.mp3')
voice *= .9 / (np.abs(voice).max() + 1e-9)
cuts = [0] + [int(a * SR) for a, _ in GAPS] + [len(voice)]
at = 0.0
for i in range(len(cuts) - 1):
    piece = voice[cuts[i]:cuts[i + 1]] * env(cuts[i + 1] - cuts[i], .008, .008)
    add(piece, at, 1.0)
    at += len(piece) / SR + (GAPS[i][1] if i < len(GAPS) else 0)

# ambience: warm breeze by day, crickets by night, drone when it gets close
breeze = noise(58.0, 180, 900) * (1 + .4 * np.sin(2 * np.pi * .11 * T(58.0))).astype(np.float32)
add(breeze * env(len(breeze), 1.5, 3.0), 0, .035)
t = T(36.0)
chirp = (np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 31 * t) > .3) * (np.sin(2 * np.pi * 1.7 * t) > .2)).astype(np.float32)
add(chirp * env(len(t), 2.0, 4.0), 57.5, .018, .3)
add(drone(5.0, 48), 0.0, .10)
add(drone(13.0, 52), 31.5, .09)
add(drone(20.0, 44), 56.0, .13)
add(drone(24.0, 41), 75.0, .16)
# footsteps of the giant in the opening
for k in range(9):
    add(thud(.6, 48), .35 + k * 1.02, .10 + .02 * k, (-1) ** k * .25)
# whistles
add(whistle(far=True), .25, .10, -.3)
add(whistle(far=True), shift(53.1) - 1.15, .17, .45)       # "far away"
add(whistle(), shift(54.9) - 1.2, .30, -.35)               # close
add(whistle(), 96.55, .34)
# the goat's little bell, then silence
for k, at in enumerate((45.0, 45.6, 46.4, 49.1, 49.7, 50.2)):
    add(bell(2100 + 60 * (k % 2), .5), at, .07, .2)
# teeth
for at in (58.58, 59.7, 60.5):
    for j in range(3):
        add(click(), shift(at) - .05 + j * .085, .38 - .06 * j, .25)
for k in range(9):
    add(click(), 63.85 + k * .17, .22, -.2 + .05 * k)
# alarm, doors, knocks
for k in range(3):
    add(bell(420, 2.0), 66.35 + k * .55, .22)
for at in (68.1, 68.45, 69.0, 72.4):
    add(thud(), at, .45)
for at in (76.0, 76.35, 86.4, 86.75, 87.1):
    add(thud(.3, 120), at, .28, -.2)
# the sting at the end
add(noise(1.4, 200, 5000) * np.linspace(0, 1, int(1.4 * SR)).astype(np.float32) ** 3, 97.0, .35)
add(thud(1.4, 40), 98.4, .9)
add(drone(3.0, 36), 96.4, .35)

mix = np.tanh(mix * 1.1) / np.tanh(1.1)
with wave.open('audio/mix.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 29500).astype(np.int16).tobytes())
words = json.load(open('audio/words.json'))
json.dump([[w, round(shift(s), 2), round(shift(e), 2)] for w, s, e in words], open('audio/captions.json', 'w'))
print('mix', DUR, 's  peak', float(np.abs(mix).max()))
