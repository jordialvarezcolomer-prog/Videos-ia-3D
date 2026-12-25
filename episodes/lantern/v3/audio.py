"""Soundtrack: narration on top; music and ambience (audio/sfx) duck under it; whistles, teeth, bells, roars.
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

narration = mix.copy()
mix[:] = 0


def db(x):
    return 10 ** (x / 20)


def level(x, target):
    """scale so that the audible part sits at `target` dBFS rms"""
    w = SR // 10
    r = np.array([np.sqrt(np.mean(x[i:i + w] ** 2)) for i in range(0, max(1, len(x) - w), w)])
    active = r[r > r.max() * .15]
    return (x * (db(target) / (np.sqrt(np.mean(active ** 2)) + 1e-9))).astype(np.float32)


def clip(name, target, a=.02, r=.3, start=0.0, dur=None):
    x = load(f'audio/sfx/{name}.mp3')[int(start * SR):]
    if dur:
        x = x[:int(dur * SR)]
    return level(x, target) * env(len(x), a, r)


def loop(name, dur, target, a=1.5, r=2.0):
    x = load(f'audio/sfx/{name}.mp3')
    f = int(1.0 * SR)
    out = x.copy()
    while len(out) < dur * SR:
        out[-f:] = out[-f:] * np.linspace(1, 0, f) + x[:f] * np.linspace(0, 1, f)
        out = np.concatenate([out, x[f:]])
    out = out[:int(dur * SR)]
    return level(out, target) * env(len(out), a, r)


# score: village afternoon -> the legend at sunset -> the night
add(loop('music_day', 33.0, -27, .8, 2.5), 0.0)
add(clip('music_legend', -27, 1.5, 2.5), 31.0)
add(clip('music_night', -26, 1.5, 1.5), 57.2)
# air: birds and grass by day, crickets by night
add(loop('amb_day', 46.0, -36), 0.0)
add(loop('amb_night', 43.0, -36, 2.5, .6), 56.4)


def step(gain, f=48):
    return level(thud(.6, f), gain)


def bleat():
    t = T(.75)
    f = 430 - 70 * t + 16 * np.sin(2 * np.pi * 9 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) * (1.6 if 3 <= k <= 6 else .5) / k for k in range(1, 14))
    x *= .65 + .35 * np.sin(2 * np.pi * 9 * t)
    return (x * env(len(t), .03, .2)).astype(np.float32)


def whoosh(d=1.8):
    t = T(d)
    x = noise(d, 300, 3500) * (t / d) ** 2 + .5 * np.sin(2 * np.pi * np.cumsum(180 + 500 * (t / d) ** 2) / SR) * (t / d)
    return (x * env(len(t), .1, .25)).astype(np.float32)


# the giant walking
for k in range(10):
    add(step(-26 + .8 * k), .35 + k * 1.02, 1.0, (-1) ** k * .25)
# whistles
add(level(whistle(far=True), -27), .25, 1.0, -.3)
add(level(whistle(far=True), -22), shift(53.1) - 1.15, 1.0, .45)     # "far away"
add(level(whistle(), -16), shift(54.9) - 1.2, 1.0, -.35)             # close
# roars: the mouth, the hunger, the chase
add(clip('roar', -23, r=1.0, dur=3.0), 15.6)
add(clip('roar', -21, r=1.0, dur=2.6), 42.3)
add(clip('roar', -20, r=.6, dur=1.6), 65.0, 1.0, .2)
# the curse and the goat
add(level(whoosh(), -23), 35.2)
for at, g in ((44.5, -21), (46.1, -23), (50.3, -30)):
    add(level(bleat(), g), at, 1.0, .25)
for k, at in enumerate((45.0, 45.6, 46.4, 49.1, 49.7, 50.2)):
    add(level(bell(2100 + 60 * (k % 2), .5), -27), at, 1.0, .2)
# teeth
for at in (58.58, 59.7, 60.5):
    for j in range(3):
        add(click(), shift(at) - .05 + j * .085, .34 - .05 * j, .25)
for k in range(9):
    add(click(), 63.85 + k * .17, .22, -.2 + .05 * k)
# running, alarm, doors, knocks
for k in range(7):
    add(step(-24, 90), 46.65 + k * .22, 1.0, (-1) ** k * .2)
for k in range(5):
    add(step(-21, 90), 65.4 + k * .19, 1.0, (-1) ** k * .2)
for k in range(3):
    add(level(bell(420, 2.0), -23), 66.35 + k * .55)
for at, g, p in ((68.05, -18, -.3), (68.5, -22, .35), (69.0, -24, 0), (71.6, -20, 0)):
    add(clip('door', g, .005, .4), at, 1.0, p)
for at in (76.0, 76.35):
    add(level(thud(.3, 120), -24), at, 1.0, -.2)
# the voice outside crying
add(clip('sob', -29, .8, 1.2, dur=5.2), 86.4, 1.0, -.25)
# heartbeat while she turns around, then the lunge
for k, at in enumerate((91.5, 92.5, 93.4, 94.2, 94.9, 95.5, 96.0)):
    for j in range(2):
        add(level(thud(.35, 52), -25 + k * 1.2 - 3 * j), at + .2 * j)
add(level(whistle(), -20), 96.3)
add(level(noise(1.4, 200, 5000) * np.linspace(0, 1, int(1.4 * SR)).astype(np.float32) ** 3, -20), 97.0)
add(clip('roar', -11, .005, .4, start=.2, dur=1.9), 97.5)
add(level(thud(1.4, 40), -12), 98.4)

# duck the bed while the narrator speaks
w = int(.05 * SR)
amp = np.abs(narration).max(axis=1)
e = np.array([amp[i:i + w].max() for i in range(0, len(amp), w)])
talk = (e > .04).astype(np.float32)
talk = np.array([talk[max(0, i - 6):i + 3].max() for i in range(len(talk))])
talk = np.convolve(talk, np.ones(5) / 5, 'same')
duck = np.interp(np.arange(len(mix)), np.arange(len(talk)) * w + w / 2, 1 - talk * (1 - db(-5))).astype(np.float32)
bed = mix * duck[:, None]

# voice leads at a steady level; soft limiter only on the peaks
gain = db(-16) / np.sqrt(np.mean(narration[np.abs(narration) > .02] ** 2))
voice_bus = narration * gain
mix = voice_bus + bed


def limit(x, knee=.75, top=.97):
    over = np.abs(x) > knee
    x[over] = np.sign(x[over]) * (knee + (top - knee) * np.tanh((np.abs(x[over]) - knee) / (top - knee)))
    return x


speaking = np.abs(voice_bus[:, 0]) > .02
print('voice over bed while speaking: %.1f dB' % (10 * np.log10(np.mean(voice_bus[speaking] ** 2) / np.mean(bed[speaking] ** 2))))
mix = limit(mix)
with wave.open('audio/mix.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32000).astype(np.int16).tobytes())
words = json.load(open('audio/words.json'))
json.dump([[w, round(shift(s), 2), round(shift(e), 2)] for w, s, e in words], open('audio/captions.json', 'w'))
print('mix', DUR, 's  peak', float(np.abs(mix).max()))
