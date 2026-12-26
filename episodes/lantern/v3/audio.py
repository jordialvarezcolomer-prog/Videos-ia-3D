"""Soundtrack: narration on top; music and ambience (audio/music.mp3, audio/sfx) duck under it; whistles, teeth, bells, roars.
Also writes captions.json (word by word) on the finished timeline."""
import difflib, json, os, re, subprocess, wave
import numpy as np

os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
DUR = 99.4
rng = np.random.default_rng(7)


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


# narration (the author's own recording), one line per story beat so it stays on its shots
LINES = [
    (0.05, "In this town, if you hear a whistle close to you, never whistle back."),
    (5.4, "We call him Big Mouth."),
    (7.4, "For a hundred years, he has walked the golden fields around our village."),
    (11.6, "He is taller than the church bell, thin as a dead tree, and his mouth never closes all the way."),
    (18.2, "Every house hangs a bell by its door, and every child learns to stay quiet before learning to talk."),
    (24.7, "A girl named Lucía had never heard him. Until that night."),
    (28.7, "Her grandma says he was once a boy who laughed at everyone."),
    (32.8, "One evening, he mocked an old woman on the road, so she gave him a mouth as big as his cruelty."),
    (39.0, "It can never be filled, and he has no voice of his own. So he borrows ours."),
    (44.5, "That evening, Lucía's goat, Canela, ran into the tall grass."),
    (48.2, "She followed the sound of her little bell."),
    (50.6, "Then she heard it. A whistle, far away."),
    (54.9, "She kept walking."),
    (57.9, "Then the bell stopped, and something behind her went click. Click. Click."),
    (63.8, "Those were his teeth."),
    (65.4, "She ran."),
    (66.4, "The church bell rang. Every door slammed shut."),
    (69.7, "Grandma pulled her inside and locked everything."),
    (72.8, "Then they heard a voice outside. It said: Lucía, open the door. I found Canela."),
    (79.4, "It was Grandma's voice. But Grandma was standing right next to her."),
    (83.6, "Don't answer, she said."),
    (85.9, "Then the voice outside started to cry. Lucía, that is not me."),
    (91.5, "Lucía turned around slowly."),
    (93.6, "She was smiling. Far too wide."),
]
voice = load('audio/voice_user.mp3')
voice *= .9 / (np.abs(voice).max() + 1e-9)
heard = json.load(open('audio/words_user.json'))
text = [w for _, line in LINES for w in line.split()]
norm = lambda w: re.sub(r"[^a-z]", '', w.lower().replace('í', 'i'))
times = [None] * len(text)
for i, j, n in difflib.SequenceMatcher(None, [norm(w) for w in text], [norm(h[0]) for h in heard], autojunk=False).get_matching_blocks():
    for k in range(n):
        times[i + k] = heard[j + k][1:]
for i in range(len(text)):
    if times[i] is None:            # a word the transcriber heard differently
        times[i] = [times[i - 1][1], times[i - 1][1] + .25]


def stretch(x, rate):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={rate}',
                          '-f', 'f32le', '-'], input=x.tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


first = [sum(len(l.split()) for _, l in LINES[:k]) for k in range(len(LINES) + 1)]
caps, free = [], 0.0
for k, (target, line) in enumerate(LINES):
    i, j = first[k], first[k + 1]
    lo = (times[i - 1][1] + times[i][0]) / 2 if i else 0.0
    hi = (times[j - 1][1] + times[j][0]) / 2 if j < len(text) else len(voice) / SR
    piece = voice[int(lo * SR):int(hi * SR)]
    piece = piece * env(len(piece), .01, .02)
    at = max(free, target - (times[i][0] - lo))
    room = (LINES[k + 1][0] if k + 1 < len(LINES) else 96.3) - at
    rate = min(1.18, max(1.0, len(piece) / SR / max(.5, room)))
    if rate > 1.005:
        piece = stretch(piece, rate)
    add(piece, at)
    caps += [[text[n], round(at + (times[n][0] - lo) / rate, 2), round(at + (times[n][1] - lo) / rate, 2)] for n in range(i, j)]
    free = at + len(piece) / SR
    print(f'{k + 1:2d} at {at:5.1f} -> {free:5.1f}  tempo {rate:.2f}')


def said(word, nth=0, end=False):
    """finished-timeline time of the nth time the narrator says `word`"""
    hits = [c for c in caps if norm(c[0]) == word]
    return hits[nth][2 if end else 1]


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


# score: the music the author chose, start to finish, swelling a little for the chase
music = clip('../music', -27.5, .6, .3, dur=DUR)
t = np.arange(len(music)) / SR
add(music * np.interp(t, [0, 5.0, 5.4, 56, 66, 72, 86, 96, 96.4, 99.4], [.55, .55, 1, 1, 1.35, .85, .8, 1.0, .35, .25]).astype(np.float32), 0.0)
add(loop('amb_day', 46.0, -38), 0.0)
add(loop('amb_night', 43.0, -37, 2.5, .6), 56.4)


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


def goat_bell(times_, gain):
    for k, at in enumerate(times_):
        add(level(bell(2100 + 70 * (k % 2), .45), gain - 2 * (k % 2)), at, 1.0, .2)


# every "bell" in the story rings
add(clip('church_bell', -19, .005, 1.2, dur=3.2), said('bell', 0), 1.0, .2)             # church bell
for d in (0, .42):
    add(level(bell(980, 1.2), -21 - 5 * d), said('bell', 1) + d, 1.0, -.2)              # bell by the door
b = said('bell', 2)
goat_bell([b, b + .28, b + .55, b + .9], -20)                                           # her little bell
s_ = said('stopped')
goat_bell([said('then', 1) - .35, said('then', 1) + .02, said('bell', 3), said('bell', 3) + .25], -21)  # ...and it stops
c = said('bell', 4)
add(clip('church_bell', -15, .005, 1.0, dur=3.4), c)                                    # the alarm

# cold open: the silhouette walks, stops, turns its head and rushes the camera
add(level(thud(1.6, 38), -13), 0.0)
add(level(drone(12.0, 43), -28), 0.0)
for k in range(3):
    add(step(-21), .25 + k * .85, 1.0, -.2 + .2 * k)
for j in range(3):
    add(click(), 2.55 + j * .07, .45)                     # the neck snaps round
add(level(whistle(), -20), 2.75, 1.0, -.3)
add(clip('roar', -18, .4, .35, dur=2.0), 3.55)
add(level(noise(1.3, 200, 5000) * np.linspace(0, 1, int(1.3 * SR)).astype(np.float32) ** 3, -22), 4.0)
add(level(thud(1.2, 40), -13), 5.28)
# a low dread under the whole story, heartbeats when it gets close
add(level(drone(DUR - 12.0, 41), -37), 11.0)
for start, n, gap in ((53.3, 6, .8), (73.0, 6, 1.05), (80.0, 9, 1.0)):
    for k in range(n):
        for j in range(2):
            add(level(thud(.35, 52), -29 - 3 * j), start + k * gap + .2 * j)
# the flashes of the mouth (same times as assemble.py)
FLASHES = [said('night', 0, True) + .05, said('away', 0, True) + 1.0, said('click', 2, True) + .1]
for at in FLASHES:
    add(level(noise(.22, 1500, 7000) * env(int(.22 * SR), .005, .15), -21), at)
    add(level(thud(.7, 44), -18), at)
json.dump({'flash': FLASHES, 'shake': [said('way', 0, True) + .1, said('ours', 0, True) + .1, said('ran', 1) - .2,
                                       said('slammed'), c, 97.6]}, open('audio/scares.json', 'w'))
# whistles
add(level(whistle(far=True), -27), .25, 1.0, -.3)
add(level(whistle(far=True), -21), said('away', 0, True) + .1, 1.0, .45)
add(level(whistle(), -17), said('walking', 0, True) + .25, 1.0, -.35)
# roars
add(clip('roar', -23, r=1.0, dur=3.0), said('way', 0, True) + .1)
add(clip('roar', -21, r=1.0, dur=2.2), said('ours', 0, True) + .1)
add(clip('roar', -20, r=.6, dur=1.5), said('ran', 1) - .3, 1.0, .2)
# the curse and the goat
add(level(whoosh(), -23), said('gave') - .6)
add(level(bleat(), -21), said('goat') - .2, 1.0, .25)
add(level(bleat(), -25), said('grass', 0, True), 1.0, .25)
# teeth, on each "click"
for n in range(3):
    for j in range(3):
        add(click(), said('click', n) + j * .085, .34 - .05 * j, .25)
for k in range(7):
    add(click(), said('teeth', 0, True) + k * .12, .2, -.2 + .05 * k)
# running, doors, knocks
for k in range(7):
    add(step(-24, 90), 46.65 + k * .22, 1.0, (-1) ** k * .2)
for k in range(5):
    add(step(-21, 90), said('ran', 1) + k * .19, 1.0, (-1) ** k * .2)
for n, (d, g, p) in enumerate(((0, -18, -.3), (.45, -22, .35), (.95, -24, 0))):
    add(clip('door', g, .005, .4), said('slammed') + d, 1.0, p)
add(clip('door', -22, .005, .4), said('locked', 0), 1.0)
for d in (0, .32):
    add(level(thud(.3, 120), -23), said('said', 1, True) + .05 + d, 1.0, -.2)
# the voice outside crying
add(clip('sob', -29, .8, 1.2, dur=4.6), said('cry') , 1.0, -.25)
# heartbeat while she turns around, then the lunge
for k, at in enumerate((91.5, 92.5, 93.4, 94.2, 94.9, 95.5, 96.0)):
    for j in range(2):
        add(level(thud(.35, 52), -26 + k * 1.2 - 3 * j), at + .2 * j)
add(level(whistle(), -21), 96.3)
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
json.dump(caps, open('audio/captions.json', 'w'), ensure_ascii=False)
print('mix', DUR, 's  peak', float(np.abs(mix).max()))
