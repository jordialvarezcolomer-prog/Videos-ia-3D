#!/usr/bin/env python3
"""Original music and sound effects for AURA BATTLES, synthesised from scratch (numpy only) and cut to src/timeline.json.
Writes public/audio/*.wav and src/audio/cues.json (file, first frame, gain)."""
import json, os, subprocess, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(ROOT + '/src/timeline.json')); FPS = T['fps']; SR = 48000
OUT = ROOT + '/public/audio'; os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(5); cues = []
sec = lambda f: f / FPS
N = lambda d: int(round(d * SR))
tt = lambda d: np.arange(N(d)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(d, a=.003, k=6): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * k) * np.minimum(1, (d - t) / .008)
def filt(x, lo=0, hi=2e4):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (1 / (1 + (f / hi) ** 6)) * ((f / max(lo, 1e-3)) ** 6 / (1 + (f / max(lo, 1e-3)) ** 6) if lo else 1), len(x))
noise = lambda d: R.standard_normal(N(d))
class Track:
    def __init__(s, d): s.x = np.zeros((N(d) + SR, 2)); s.d = d
    def add(s, at, x, g=1., pan=0.):
        i = N(at)
        if i >= len(s.x) or i < 0: return
        x = x[:len(s.x) - i]; s.x[i:i + len(x), 0] += x * g * np.cos((pan + 1) * np.pi / 4) * 1.414; s.x[i:i + len(x), 1] += x * g * np.sin((pan + 1) * np.pi / 4) * 1.414
    def verb(s, wet=.14, d=1.1):
        n = N(d); ir = R.standard_normal((n, 2)) * np.exp(-np.arange(n) / SR * 5.5)[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); L = len(s.x) + n; F = 1 << int(np.ceil(np.log2(L)))
        for c in (0, 1): s.x[:, c] += wet * filt(np.fft.irfft(np.fft.rfft(s.x[:, c], F) * np.fft.rfft(ir[:, c], F), F)[:len(s.x)], 250, 7000)
        return s
    def save(s, name, frame, gain=1., drive=1., tail=0., peak=.86, fade=.012):
        x = s.x[:N(s.d + tail)]; x = np.tanh(x * drive) / np.tanh(drive); x = x / max(1e-6, np.abs(x).max()) * peak; n = N(max(fade, tail * .8)); x[-n:] *= np.linspace(1, 0, n)[:, None]
        w = wave.open(f'{OUT}/{name}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close(); cues.append(dict(file=f'audio/{name}.wav', from_=int(frame), gain=gain))
# ── instruments
def marimba(m, d=.55): t = tt(d); f = hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*7) + .32*np.sin(2*np.pi*3.93*f*t)*np.exp(-t*19) + .1*np.sin(2*np.pi*9.5*f*t)*np.exp(-t*40)) * np.minimum(1, t/.002)
def pizz(m, d=.4): t = tt(d); f = hz(m); return sum(np.sin(2*np.pi*f*k*t*(1+.0004*k*k))/k**1.25*np.exp(-t*(8+3.2*k)) for k in range(1, 9)) * np.minimum(1, t/.0015)
def kick(d=.34, p=52, top=150, k=26, dk=8.5): t = tt(d); return np.tanh(2.1*np.sin(2*np.pi*(p*t+(top/k)*(1-np.exp(-k*t))))*np.exp(-t*dk)) + .25*filt(noise(d), 2500)*np.exp(-t*260)
def b808(m, d=.6, drive=2.6, slide=0): t = tt(d); f = hz(m)*2**(slide/12*np.clip((t-d*.45)/(d*.3), 0, 1)); ph = 2*np.pi*np.cumsum(f + 70*np.exp(-t*38))/SR; return np.tanh(drive*np.sin(ph)*np.exp(-t*2.1))*np.minimum(1, t/.003)*np.minimum(1, (d-t)/.02)
def clap(d=.22): t = tt(d); return filt(noise(d), 900, 7500)*(sum(np.exp(-np.maximum(0, t-o)*210)*(t >= o) for o in (0, .011, .022))*.6 + np.exp(-np.maximum(0, t-.03)*24)*(t >= .03)*.6)*.5
def snare(d=.2): t = tt(d); return .6*np.sin(2*np.pi*(190*t+4*(1-np.exp(-40*t))))*np.exp(-t*24) + .42*filt(noise(d), 1500, 11000)*np.exp(-t*20)
def hat(d=.05, k=90): return filt(noise(d), 7500, 16000)*np.exp(-tt(d)*k)*.55
def cow(m, d=.3): t = tt(d); f = hz(m); s = np.sign(np.sin(2*np.pi*f*t))+np.sign(np.sin(2*np.pi*f*1.504*t)); return np.tanh(1.7*filt(s, 350, 5200))*np.exp(-t*8.5)*np.minimum(1, t/.002)
def saw(m, d, a=.005, k=3., cut=5200): t = tt(d); return filt(sum(((t*hz(m)*2**(c/1200)+.3*i) % 1)*2-1 for i, c in enumerate((-9, 0, 8)))/3, 60, cut)*env(d, a, k)
def brass(m, d, k=1.4): t = tt(d); v = 1+.004*np.sin(2*np.pi*5.4*t)*np.clip(t*3-.6, 0, 1); ph = 2*np.pi*np.cumsum(hz(m)*v*(1-.03*np.exp(-t*30)))/SR; b = np.clip(t/.05, 0, 1); return sum(np.sin(ph*h)/h**(1.15+.5*(1-b)) for h in range(1, 13))*np.minimum(1, t/.02)*np.exp(-t*k)*np.minimum(1, (d-t)/.03)*.5
def chop(m, d=.16, v='a'): t = tt(d); s = sum(np.sin(2*np.pi*hz(m)*h*t) for h in range(1, 26)); F = dict(a=(800, 1250), o=(480, 860), i=(330, 2300))[v]; return sum(filt(s, f*.84, f*1.16) for f in F)*env(d, .008, 7)*.22
riser = lambda d: (lambda t: filt(noise(d), 700, 9000)*(t/d)**2.4*.6 + .3*np.sin(2*np.pi*(180*t+520*t**3/(3*d*d)*2))*(t/d)**2)(tt(d))
# ── storytelling bed: the user's own background song (assets/story.mp3). It pauses for every dance and picks up where it left off
SONG = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', ROOT+'/assets/story.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).astype(float)
pos = 0
def story(name, a, b, gain=1.4, cut=.012):
    global pos
    n = N(sec(b-a)); s = Track(sec(b-a)); s.x[:n] = SONG[pos:pos+n]; k = N(.03)
    if pos: s.x[:k] *= np.linspace(0, 1, k)[:, None]
    s.x *= .2/np.sqrt((s.x[:n]**2).mean()); pos += n   # every passage at the same level
    y = s.x[:n]; n2 = N(cut); y[-n2:] *= np.linspace(1, 0, n2)[:, None]; y = np.tanh(y*1.1)/1.1
    w = wave.open(f'{OUT}/{name}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1)*32767).astype('<i2').tobytes()); w.close(); cues.append(dict(file=f'audio/{name}.wav', from_=int(a), gain=gain))
# ── war kit: big drums, low horns, a marching string ostinato and a crowd shout. Every dance is built on it, in F minor
def taiko(p=62, d=.7): t = tt(d); return np.tanh(1.8*np.sin(2*np.pi*(p*t+2.4*(1-np.exp(-28*t))))*np.exp(-t*6.5)) + .5*filt(noise(d), 90, 1100)*np.exp(-t*34)
def horn(m, d): t = tt(d); return filt(np.tanh(1.5*(brass(m, d, .9)+.7*brass(m-12, d, .9)))*np.minimum(1, t/.03), 60, 2600)*.7
def hey(d=.3): return sum(chop(m, d, v)*g for m, v, g in ((45, 'o', 1), (48, 'a', .9), (52, 'a', .8), (57, 'a', .5))) + .10*filt(noise(d), 500, 2600)*np.exp(-tt(d)*13)
def strings(s, at, q, root, g=.2, n=4):
    for e in range(n): s.add(at+e*q/n, saw(root+(0, 0, 7, 0, 8, 7, 3, 0)[e % 8 if n == 8 else e], q/n*1.05, k=7, cut=2600), g*(1.25 if e == 0 else 1), .35 if e % 2 else -.35)
def loud(s, name, a, drive=2.4):
    """dance music: a dip where the voice lives (1-4 kHz) so it can stay loud under the narrator, then pushed hard"""
    for c in (0, 1): s.x[:, c] -= .5*filt(s.x[:, c], 1000, 3800)
    s.save(name, a, 1.0, drive, peak=.9)
def drive_on(s, beats, q, roots, lift=1.):   # the floor under every dance: the beat you see is the beat you hear
    for b in range(beats):
        at = b*q; r = roots[b % len(roots)]
        s.add(at, kick(.3, 50, 190), 1.25*lift); s.add(at, b808(r, q*.48, 3.2), .8*lift); s.add(at+q/2, hat(.11, 34), .5*lift, .25)
        if b % 2: s.add(at, clap(.26), 1.0*lift); s.add(at, snare(.22), .6*lift)
def hookbeat(start, F):      # the opening: rhythm from the first second, with a tune you can hum, dropping into the hip shake
    fr = F['twerkBeat']; q = sec(fr); pre = 3; beats = pre+F['twerkBeats']; s = Track(beats*q)
    riff = [65, 72, 68, 72, 65, 75, 72, 68]; r = [29, 29, 32, 27, 29, 29, 32, 34, 29]
    drive_on(s, beats, q, r)
    for b in range(beats):
        at = b*q
        for e, m in enumerate((riff[b*2 % 8], riff[(b*2+1) % 8])): s.add(at+e*q/2, cow(m), .55, -.2); s.add(at+e*q/2, marimba(m+12, .25), .4, .3)
        for e in range(4): s.add(at+e*q/4, hat(.035, 120), .3 if e % 2 else .18, .3)
        if b >= pre:   # the shake: two bounces per beat, war drum and shout
            s.add(at, taiko(), .9); s.add(at+q/2, b808(r[b]+12, q*.4, 3.6, 7), .7); s.add(at+q*.75, taiko(95, .3), .5); strings(s, at, q, 53, .2)
            if b % 2: s.add(at+q/2, hey(), 1.2)
    for e in range(6): s.add((pre-1)*q+e*q/6, snare(.09), .25+.1*e)
    s.add((pre-1)*q, riser(q), .5); s.add(pre*q, boom, .6)
    [s.add((beats-1)*q, horn(m, q*.95), .5) for m in (53, 60, 65)]
    s.verb(.08); loud(s, 'hook_beat', start)
def twerkbeat(a, beats, fr):  # two bass bounces per beat, one for each shake; taiko under it, big stab on the side pop
    q = sec(fr); s = Track(beats*q); r = [29, 29, 32, 27, 29, 29]
    for b in range(beats):
        at = b*q; s.add(at, taiko(), 1.0); s.add(at, kick(), .8)
        for e in range(2): s.add(at+e*q/2, b808(r[b]+12*e, q*.46, 3.6, 9 if e else -7), .95)
        s.add(at+q/2, clap(), .75); s.add(at+q*.75, taiko(95, .3), .5); strings(s, at, q, 53+r[b]-29, .24)
        for e in range(4): s.add(at+e*q/4, hat(.04), .28, .3)
        if b % 2: s.add(at+q/2, hey(), 1.3)
        if b == beats-1: [s.add(at, horn(m, q*.95), .5) for m in (53, 60, 65)]; s.add(at, taiko(50, 1.), 1.2)
    s.verb(.08).save('twerk_bounce', a, .78, 1.6)
def robotbeat(a, beats, fr):  # mechanical march: a servo turns, metal locks on the beat, then silence for the held pose
    q = sec(fr); s = Track(beats*q); r = [29, 29, 32, 32, 34, 34, 27, 28]
    servo = (lambda t: np.sign(np.sin(2*np.pi*np.cumsum(260+900*t/.12)/SR))*np.minimum(1, (.12-t)/.02))(tt(.12)); lock = sum(np.sin(2*np.pi*f*tt(.22))*np.exp(-tt(.22)*k) for f, k in ((740, 26), (1190, 32), (2310, 44)))
    for b in range(beats):
        at = b*q; s.add(at, taiko(), 1.1); s.add(at, kick(.3, 46, 190), .9); s.add(at+.07, lock, .5, .2 if b % 2 else -.2); s.add(at, filt(servo, 200, 3800), .13, -.3 if b % 2 else .3); s.add(at+q*.3, filt(servo[::-1], 200, 3800), .08)
        for e in (0, .5, .75): s.add(at+e*q, filt(np.sign(np.sin(2*np.pi*hz(r[b]+12)*tt(q*.2))), 40, 900)*env(q*.2, .002, 6), .55)
        if b % 2: s.add(at, snare(), .8); s.add(at+q/2, taiko(95, .3), .55)
        for m in (r[b]+24, r[b]+31): s.add(at, horn(m, q*.42), .42)
        if b in (3, 7): s.add(at+q/2, hey(), 1.4); s.add(at+q*.75, taiko(80, .3), .7)
        if b >= 4: strings(s, at, q, r[b]+24, .2)
    drive_on(s, beats, q, [29, 29, 32, 32, 34, 34, 27, 28], .7)
    s.verb(.07); loud(s, 'robot_march', a)
def dogbeat(a, beats, fr):   # Jersey club kicks under a horn call and war drums
    q = sec(fr); d = beats*q; s = Track(d)
    for b in range(beats):
        at = b*q
        if b % 4 == 0:
            for o in (0, 1, 2, 2.75, 3.5): s.add(at+o*q, kick(), .95)
            for o, m in ((0, 41), (1, 41), (2, 44), (2.75, 46), (3.5, 39)): s.add(at+o*q, b808(m-5, .3), .42)
        if b % 2: s.add(at, clap(), .8)
        for e in range(4): s.add(at+e*q/4, hat(.04 if e % 2 else .07), .34 if e == 2 else .2, .3)
        mel = [65, 68, 72, 68, 70, 68, 65, 64][b % 8]; s.add(at, horn(mel, q*.8), .5, -.2); strings(s, at, q, mel-12, .2)
        s.add(at, taiko(), .85 if b % 2 == 0 else .5); s.add(at+q*.75, taiko(95, .3), .4)
        if b >= 8: s.add(at+q/2, hey(), 1.2)
        if b % 4 in (1, 3): [s.add(at+e*q, chop(65+(3 if e == .5 else 0), .13, v), .5, .15) for e, v in ((0, 'a'), (.25, 'a'), (.5, 'i'))]
        if b == 7: s.add(at, riser(q), .5)
        if b >= 8: s.add(at, saw(65+[0, 3, 7, 12][b % 4], q*.8, k=5), .3, -.1), s.add(at+q/2, saw(77, q*.4, k=8), .2, .3)
    drive_on(s, beats, q, [29, 29, 32, 34], .7)
    s.verb(.08); loud(s, 'dog_jersey_club', a)
def phonk(a, beats, fr):     # distorted 808, cowbell riff, half-time snare
    q = sec(fr); d = beats*q; s = Track(d); riff = [66, 66, 69, 66, 73, 71, 69, 64, 66, 66, 69, 71, 74, 73, 69, 68]
    for b in range(beats):
        at = b*q
        for e in range(2): s.add(at+e*q/2, cow(riff[(b*2+e) % 16]), .5, -.15)
        for o in {0: (0, .75), 1: (.5,), 2: (0, .5), 3: (.25, .75)}[b % 4]: s.add(at+o*q, kick(.3, 48, 170), .95); s.add(at+o*q, b808(30+[0, 0, 3, -2][b//2 % 4], q*.85, 4.2, -5 if o == .75 else 0), .85)
        if b % 2: s.add(at, snare(), .85); s.add(at, clap(), .55)
        for e in (range(8) if b % 4 == 3 else range(4)): s.add(at+e*q/(8 if b % 4 == 3 else 4), hat(.035, 110), .26, .35)
        s.add(at, taiko(56), .9); s.add(at+q/2, taiko(84, .35), .5); strings(s, at, q, 54+[0, 0, 3, -2][b//2 % 4], .2)   # stomps: one per step of the running man
        if b % 2 == 0: [s.add(at, horn(m+[0, 0, 3, -2][b//2 % 4], q*1.7), .36) for m in (54, 61)]
        if b >= 6 and b % 2: s.add(at+q/2, hey(), 1.3)
        if b in (0, 6): s.add(at, filt(noise(1.2), 3500, 14000)*np.exp(-tt(1.2)*3.4), .4)
        s.add(at, saw(42+[0, 0, 3, -2][b//2 % 4], q, k=1.2, cut=900), .22)
    drive_on(s, beats, q, [30, 30, 33, 28], .65)
    s.verb(.07); loud(s, 'champ_phonk', a)
def granny(a, fr, F):        # three beats in one, matching her three phases, then one huge hit and air
    q = sec(fr); d = sec(F['bow']-a); s = Track(d)
    for b in range(8):       # phase 1 · half-time trap stomp
        at = b*q
        for o in {0: (0,), 1: (.5,), 2: (), 3: (.75,)}[b % 4]: s.add(at+o*q, kick(.4, 44, 190), 1.05); s.add(at+o*q, b808([29, 29, 32, 27][b//2 % 4], q*1.5, 4.5, 7 if b % 4 == 3 else 0), 1.0)
        if b % 4 == 2: s.add(at, snare(.3), 1.0); s.add(at, clap(.3), .8)
        for e in range(6 if b % 2 else 4): s.add(at+e*q/(6 if b % 2 else 4), hat(.035, 120), .28, .3)
        for m in ([65, 68, 72] if b % 4 < 2 else [63, 67, 70]): s.add(at, brass(m, q*.5, 5), .24 if b % 2 == 0 else .1, -.2)
        s.add(at, taiko(54, .9), 1.0); s.add(at+q*.75, taiko(90, .3), .5); s.add(at+q/2, hey(), 1.2 if b % 2 else .6)
        for m in (53, 60): s.add(at, horn(m+[0, 0, 3, -2][b//2 % 4], q*.9), .4 if b % 2 == 0 else .2)
        if b == 7: s.add(at, riser(q), .55); [s.add(at+e*q/8, snare(.1), .2+.07*e) for e in range(8)]
    for b in range(8, 14):   # phase 2 · running breakbeat
        at = b*q
        for o in ((0, .5) if b % 2 == 0 else (.75,)): s.add(at+o*q, kick(.24, 56, 170), .95)
        for o in ((.0,) if b % 2 else (.75,)): s.add(at+o*q, snare(), .9 if b % 2 else .35)
        for e in range(4): s.add(at+e*q/4, hat(.05, 80), .34 if e == 2 else .2, .3)
        r = [29, 29, 32, 34, 32, 27][b-8]; s.add(at, b808(r, q*.45, 3.8), .85); s.add(at+q/2, b808(r+12, q*.4, 3.8), .6)
        s.add(at, taiko(66, .4), .7); s.add(at+q/2, taiko(88, .3), .6); strings(s, at, q, r+24, .22, 8); s.add(at, horn(r+24, q*.9), .4)
        for e, m in enumerate([77, 84, 80, 84]): s.add(at+e*q/4, saw(m+[0, 0, 3, 5, 3, -2][b-8], .1, k=16), .26, -.3+.2*e)
    for b in range(14, 17):  # phase 3 · the spin: rolls speed up, everything climbs
        at = b*q; n = [4, 8, 16][b-14]
        for e in range(n): s.add(at+e*q/n, snare(.09), .3+.16*(b-14)*e/n+.1)
        for o in (0, .5): s.add(at+o*q, kick(), 1.05); s.add(at+o*q, b808(29+(b-14)*2, q*.48, 4.2), 1.05)
        [s.add(at+e*q/4, taiko(60+e*8, .3), .5+.12*(b-14)) for e in range(4)]; s.add(at, hey(), 1.2)
        for m in (65, 68, 72): s.add(at, brass(m+(b-14)*2, q*.8, 3), .3)
        for e in range(4): s.add(at+e*q/4, saw(65+(b-14)*5+e*2, .12, k=14), .3)
    s.add(14*q, riser(3*q), .95); F0 = 17*q
    s.add(F0, kick(.7, 40, 260, 22, 4), 1.4); s.add(F0, b808(29, 1.3, 5), 1.3); s.add(F0, filt(noise(1.4), 2500, 14000)*np.exp(-tt(1.4)*2.6), .6)
    for m in (53, 60, 65, 68, 72, 77): s.add(F0, brass(m, 1.35, 1.1), .3, (m-65)/30)
    drive_on(s, 17, q, [29, 29, 32, 27], .7)
    s.verb(.1); loud(s, 'granny_three_phase', a)
# ── sound effects
def fx(name, x, frame, gain=1., pan=0., wet=.1):
    f = f'{OUT}/sfx_{name}.wav'
    if name not in done: s = Track(len(x)/SR); s.add(0, x); s.verb(wet, .5); s.save('sfx_'+name, 0, 0, tail=.25); cues.pop(); done.add(name)
    cues.append(dict(file=f'audio/sfx_{name}.wav', from_=int(frame), gain=gain))
done = set()
whoosh = lambda d=.45: (lambda t: sum(filt(noise(d), 300*2**k, 600*2**k)*np.exp(-((t/d-.25-.13*k)/.17)**2) for k in range(5)))(tt(d))
ding = lambda m: sum(marimba(m+i, .5)*g for i, g in ((0, 1), (12, .5), (19, .25))) + .4*np.sin(2*np.pi*hz(m+24)*tt(.5))*np.exp(-tt(.5)*9)
boing = (lambda t: np.sin(2*np.pi*np.cumsum(150+520*t+70*np.sin(2*np.pi*17*t)*np.exp(-t*2.2))/SR)*np.exp(-t*3.4))(tt(.9))
buzz = (lambda t: np.tanh(2.5*(np.sign(np.sin(2*np.pi*98*t))+np.sign(np.sin(2*np.pi*103.5*t)))*.5)*np.minimum(1, (.85-t)/.05)*((t % .3) < .24))(tt(.85))
thud = np.concatenate([kick(.45, 42, 120, 20, 6), np.zeros(10)]); thud = thud + .5*filt(noise(len(thud)/SR), 100, 900)[:len(thud)]*np.exp(-np.arange(len(thud))/SR*16)
scratch = (lambda t: filt(noise(.42), 500, 5200)*(.35+np.abs(np.sin(2*np.pi*(5*t+9*t*t))))*np.minimum(1, (.42-t)/.03) + .5*np.sin(2*np.pi*np.cumsum(900*np.abs(np.sin(2*np.pi*4.2*t))+90)/SR)*np.exp(-t*3))(tt(.42))
slip = (lambda t: np.sin(2*np.pi*np.cumsum(500+1500*(t/.6)**1.4)/SR)*.6*np.minimum(1, (.6-t)/.04))(tt(.6)); fall = slip[::-1].copy()
crack = sum(np.concatenate([np.zeros(N(o)), filt(noise(.12), 900, 9000)*np.exp(-tt(.12)*k), np.zeros(N(.3-o))])*g for o, k, g in ((0, 70, 1.3), (.035, 110, .8), (.08, 60, 1), (.15, 140, .5)))
tromb = Track(2.1); [tromb.add(o, brass(m, d, .7 if d < 1 else .9), .8) for o, m, d in ((0, 58, .42), (.42, 57, .42), (.84, 56, .42), (1.26, 55, .84))]; tromb = tromb.x[:N(2.1), 0]
coo = (lambda t: sum(np.sin(2*np.pi*np.cumsum(330+46*np.sin(2*np.pi*(t-o)*2.1)+14*np.sin(2*np.pi*24*t))/SR)*np.exp(-((t-o-.16)/.1)**2) for o in (0, .3, .62)))(tt(1.05))
boom = kick(1.0, 36, 210, 16, 3.4)*1.2 + filt(noise(1.), 60, 2600)*np.exp(-tt(1.)*6)*.5
glass = sum(np.concatenate([np.zeros(N(o)), np.sin(2*np.pi*f*tt(.35))*np.exp(-tt(.35)*18), np.zeros(N(.4-o))])*.3 for o, f in zip(R.uniform(0, .35, 26), R.uniform(2400, 8200, 26))) + np.pad(filt(noise(.3), 3500, 15000)*np.exp(-tt(.3)*20), (0, N(.75)-N(.3)))
zap = (lambda t: filt(np.sign(np.sin(2*np.pi*np.cumsum(1700*np.exp(-t*7)+90+300*np.sin(2*np.pi*61*t))/SR))*.5+noise(.4)*.6, 300, 9000)*np.exp(-t*8))(tt(.4))
tick = filt(noise(.03), 1800, 7000)*np.exp(-tt(.03)*190)+.7*np.sin(2*np.pi*1250*tt(.03))*np.exp(-tt(.03)*140)
clang = sum(np.sin(2*np.pi*f*tt(.8))*np.exp(-tt(.8)*k) for f, k in ((523, 6), (811, 8), (1290, 9), (2113, 13), (3170, 18)))*.4+np.pad(filt(noise(.05), 1500)*np.exp(-tt(.05)*90), (0, N(.8)-N(.05)))
cheer = (lambda t: sum(filt(noise(2.2)*(1+.6*np.sin(2*np.pi*(3+i)*t+i)), f*.8, f*1.25) for i, f in enumerate((520, 900, 1500, 2600)))*np.minimum(1, t/.18)*np.exp(-np.maximum(0, t-.7)*2.1))(tt(2.2))
wood = marimba(86, .12)+.4*marimba(98, .12); step = filt(noise(.09), 120, 1600)*np.exp(-tt(.09)*45)
H, A, B, S, G = T['hook'], T['r1'], T['r2'], T['semi'], T['final']
hookbeat(H['twerk']-3*H['twerkBeat'], H); story('story_r1', H['end']-8, A['flex']); robotbeat(A['flex'], A['flexBeats'], A['flexBeat']); story('story_dog', A['dogIn'], A['dance']-1)
dogbeat(A['dance'], A['beats'], A['beat']); story('story_r2', B['wheel'], B['cringe']); story('story_semi', B['getup'], S['dance']); phonk(S['dance'], S['beats'], S['beat']); story('story_cop', S['cop'], S['crack']); story('story_final', S['forfeit']+6, G['toss'])
granny(G['dance'], G['beat'], G); story('story_end', G['bow'], G['end'])
fx('whoosh', whoosh(), 2, .7); fx('buzz', buzz, H['drop']-6, .55); fx('boom', boom, H['launch'], .7); fx('boing', boing, H['launch'], .75); fx('slip', slip, H['launch']+4, .3)
for r, s0 in ((A, 'wheel'), (B, 'wheel'), (S, 'wheel'), (G, 'wheel')):   # ticks follow the wheel's real angle, slowing into the lock
    turns = {id(A): 3+7/8, id(B): 2+2/8, id(S): 2+2/8, id(G): 3+2/8}[id(r)]; n = r['lock']-r['wheel']; last = -1
    fx('whoosh', whoosh(), r['wheel']-4, .6)
    for f in np.arange(0, n, .5):
        k = int((1-(1-f/n)**2.6)*turns*8+.5)
        if k != last and (f-n*0 > 0): fx('tick', tick, r['wheel']+round(f), .5)
        last = k
    fx('lock', ding(72)+np.pad(ding(76), (N(.07), 0))[:N(.5)]+np.pad(ding(79), (N(.14), 0))[:N(.5)], r['lock'], .75); fx('thud', thud, r['lock']+4, .45)
for i, f in enumerate((28, 56, 84)): fx(f'ding{i*2}', ding(76+i*2), A['flex']+f, .5)
fx('whoosh', whoosh(), A['dogIn'], .35); fx('slip', slip, A['dance']-13, .22)
for i in range(1, 8): fx(f'ding{i}', ding(75+i), A['dance']+i*A['beat'], .32)
fx('boom', boom, A['dance']+8*A['beat'], .7); fx('glass', glass, A['dance']+8*A['beat'], .7); fx('cheer', cheer, A['dance']+8*A['beat'], .4)
fx('tromb', tromb, A['collapse'], .5); fx('thud', thud, A['collapse']+22, .8)
fx('scratch', scratch, B['cringe']-3, .8)
for i in range(5): fx('wood', wood, B['cringe']+i*15, .42)
fx('slip', slip, B['flip']+8, .4); fx('fall', fall, B['slam']-17, .35); fx('thud', thud, B['slam'], 1.); fx('boom', boom, B['slam'], .45); fx('coo', coo, B['pigeon']+13, .6); fx('buzz', buzz, B['negative'], .6); fx('tromb', tromb, B['launch']+12, .6); fx('boing', boing, B['launch'], .8); fx('boom', boom, B['launch'], .6)
fx('whoosh', whoosh(), S['cash']+4, .6); fx('zap', zap, S['cash']+7, .55); fx('zap', zap, S['cash']+22, .4); [fx(f'ding{i}', ding(75+i), S['cash']+14+i*4, .3) for i in (1, 3, 5)]
[fx('zap', zap, S['dance']+b*S['beat'], .22) for b in (0, 4, 8)]; fx('cheer', cheer, S['dance']+10*S['beat'], .35)
fx('crack', crack, S['crack']-1, 1.); fx('scratch', scratch, S['crack']+1, .45); fx('tromb', tromb, S['crack']+20, .45)
[fx(f'ding{i}', ding(75+i), G['laughed']+3+i*2, .32) for i in (1, 3, 5)]; fx('riser', riser(sec(G['dance']-G['toss']-1)), G['toss'], .8); fx('whoosh', whoosh(), G['toss']+10, .6); fx('clang', clang, G['dance'], .5); fx('boom', boom, G['dance'], .75)
[fx(f'ding{min(7, 1+i)}', ding(76+i), G['dance']+b*G['beat'], .22) for i, b in enumerate((1, 3, 5, 8, 10, 11.6))]
fx('whoosh', whoosh(), G['dance']+14*G['beat'], .6); fx('glass', glass, G['freeze'], .75); fx('boom', boom, G['freeze'], .8); fx('cheer', cheer, G['freeze']+10, .5); fx('cheer', cheer, G['throne'], .45); fx('ding7', ding(84), G['wink'], .6); fx('whoosh', whoosh(), G['rise']+4, .6)
# ── the user's narration (assets/voice.mp3, words timed in assets/align.json) and how far the music steps back under it
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ROOT+'/assets/voice.mp3', '-af', 'highpass=f=75,equalizer=f=3200:t=q:w=1.1:g=2.5,acompressor=threshold=-22dB:ratio=2.6:attack=6:release=90:makeup=2,loudnorm=I=-15:TP=-2:LRA=9', '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', OUT+'/voice.wav'], check=True)
talk = np.zeros(T['duration']+30)
for w in json.load(open(ROOT+'/assets/align.json'))['words']: talk[int(w['t']*FPS):int(np.ceil(w['end']*FPS))+1] = 1
for i in range(1, len(talk)-12):   # bridge the short breaths between words
    if talk[i-1] and not talk[i] and talk[i:i+12].any(): talk[i] = 1
talk = np.convolve(np.pad(talk, 3, mode='edge'), np.ones(7)/7, 'valid')
json.dump(dict(music=[round(float(1-.76*v), 3) for v in talk[:T['duration']]], fx=[round(float(1-.6*v), 3) for v in talk[:T['duration']]], dance=[round(float(1-.3*v), 3) for v in talk[:T['duration']]]), open(ROOT+'/src/audio/duck.json', 'w'))
cues.append(dict(file='audio/voice.wav', from_=0, gain=2.0))
for c in cues: c['kind'] = 'voice' if 'voice' in c['file'] else 'fx' if 'sfx_' in c['file'] else 'dance' if any(n in c['file'] for n in ('hook_beat', 'robot_march', 'dog_jersey', 'champ_phonk', 'granny_three')) else 'music'; c['gain'] *= {'voice': 1.26, 'dance': .43}.get(c['kind'], .9)
for c in cues: c['from'] = c.pop('from_'); c['gain'] = round(c['gain']*.5, 3)   # headroom: the sum never clips, render.mjs masters to -14 LUFS
json.dump(cues, open(ROOT+'/src/audio/cues.json', 'w'), indent=0); print(len(cues), 'cues', len(set(c['file'] for c in cues)), 'files')
