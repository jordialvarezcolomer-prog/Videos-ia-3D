"""Cut the film to a recorded narration: shots keep their natural speed (only their ends are trimmed) and some pauses of the voice get a little longer.
usage: python voice.py plan <work>                      times, checks and the voice track
       python voice.py part <work> <first> <last> <out>  frames of the final film with new captions
       python voice.py mix <work> <out.wav>             voice over the music
<work> holds voice.mp3, whisper.json ([[word, start, end, prob]…]) and music.mp3 and cl/actoN-limpio-AAAA-BBBB.mp4 (graded shots without captions)"""
import sys, os, json, glob, re, subprocess, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import post
H = post.H; FPS = 30; W = sys.argv[2]
ACT = {'S': 1, 'H': 2, 'F': 3, 'A': 4, 'B': 5, 'R': 6, 'G': 7, 'E': 8}
SHOT = dict(S1=(0, 78), S2=(78, 134), S3=(134, 190), S4=(190, 251), S5=(251, 308), H1=(0, 54), H2=(54, 114), H3=(114, 168), H4=(168, 222), H5=(222, 312), H6=(312, 366), H7=(366, 420),
            F1=(0, 60), F2=(60, 105), F3=(105, 168), F4=(168, 240), A1=(0, 66), A2=(66, 150), A3=(150, 216), A4=(216, 288), A5=(288, 360), A6=(360, 450), B1=(0, 54), B2=(54, 126), B3=(126, 183), B5=(183, 300),
            R1=(0, 150), R3=(150, 255), R4=(255, 345), R5=(345, 450), G1=(0, 57), G2=(57, 150), G3=(150, 198), G4=(198, 237), G5=(237, 300), E1=(0, 96), E2=(96, 144), E3=(144, 186), E4=(186, 240))
# shot, second of the recording where it starts, where to enter the shot (s)
EDL = [('S1', 0, 0), ('S2', 2.6, 0), ('S3', 4.466, 0), ('S4', 6.333, 0), ('S5', 8.366, 0), ('H1', 9.9, .15), ('H2', 11.1, .2), ('H3', 12.45, 0), ('H4', 14.18, .1), ('H5', 15.45, .4), ('H6', 17.5, .2), ('H7', 18.88, 0),
       ('F1', 20.17, .15), ('F2', 21.7, .05), ('F3', 22.98, 0), ('F4', 25.08, 0), ('A1', 27.6, 0), ('A2', 29.55, .3), ('A3', 32.02, 0), ('A4', 34.05, .3), ('A5', 35.76, .7), ('A6', 36.95, .45), ('B1', 38.75, .3), ('B2', 39.95, .2), ('B3', 40.82, 0), ('B5', 42.2, 2.0),
       ('R1', 43.65, .25), ('R3', 48.0, .2), ('R4', 51.08, .3), ('R5', 53.42, .1), ('G1', 56.6, .2), ('G2', 58.22, .5), ('G3', 59.88, .1), ('G4', 60.85, 0), ('G5', 61.95, .1), ('E1', 63.4, .4), ('E2', 66.15, 0), ('E3', 67.2, .1), ('E4', 68.36, 0)]
# pauses: about this second of the recording, seconds to add (or take away)
GAPS = [(10.0, .3), (12.35, .2), (15.35, .3), (20.35, .3), (27.15, -.2), (34.25, .3), (35.73, .35), (36.8, .5), (38.6, .5), (40.7, .7), (43.5, .4), (45.45, .4), (47.8, .1), (50.98, .2), (53.3, .2), (56.5, .2), (59.65, .8), (60.75, .15), (61.88, .15), (63.25, .5), (66.2, .4), (67.3, .15)]
TAIL = 70.1  # end of the last shot, in recording time (the recording ends at 69.77)

SR = 48000
def voice():
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', W + '/voice.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout; return np.frombuffer(r, np.float32).copy()
def level(v, h=480): e = v[:len(v) // h * h].reshape(-1, h); return 20 * np.log10(np.sqrt((e ** 2).mean(1)) + 1e-6)  # 10 ms steps
def plan():
    v = voice(); e = level(v); es = np.convolve(e, np.ones(5) / 5, 'same'); G = []
    for t, d in GAPS:  # snap to the quietest point nearby
        k = np.arange(int((t - .12) * 100), int((t + .12) * 100)); G.append((float(k[np.argmin(es[k] + 12 * np.abs(k / 100 - t))] / 100), d, float(es[k].min())))
    out = lambda t: t + sum(d for g, d, _ in G if g < t)
    txt = [w[0] for p in ('', '_life', '_rule', '_canopy', '_climb', '_room', '_sos', '_end') for w in json.load(open(f'{H}/words{p}.json'))]
    raw = [list(w) for w in json.load(open(W + '/whisper.json'))]; ws = []
    for w in raw:
        if w[0].startswith(',') and ws: ws[-1][0] += w[0]; ws[-1][2] = w[2]
        else: ws.append(w)
    n = lambda s: re.sub(r'[^a-z0-9$]', '', s.lower()).replace('neighbour', 'neighbor').replace('right', 'ride'); bad = [(a, b[0]) for a, b in zip(txt, ws) if n(a) != n(b[0])]
    print('words', len(txt), len(ws), 'different:', bad); C = []
    for i, (a, w) in enumerate(zip(txt, ws)):
        s, t = w[1], w[2]; k = int(s * 100)
        if e[k:k + 4].max() < -38:  # the recogniser starts a word inside the pause before it
            while k < int(t * 100) - 8 and e[k] < -33: k += 1
            s = k / 100
        C.append([a, s, t])
    T = [[a, out(s + 1e-3), out(t)] for a, s, t in C]
    for a, b in zip(T, T[1:]): a[2] = min(max(a[2] + .12, a[1] + .16), b[1]) if b[1] - a[2] > .2 else b[1]
    T[-1][2] += .15; S = []; cut = [round(out(t) * FPS) for _, t, _ in EDL] + [round(out(TAIL) * FPS)]
    for (nm, t, i0), a, b in zip(EDL, cut, cut[1:]):
        f0, f1 = SHOT[nm]; i = f0 + round(i0 * FPS); over = i + b - a - f1
        if over > 0: i -= over
        S.append((nm, a, b, i)); print(f'{nm} {a / FPS:6.2f}-{b / FPS:6.2f} uses {(i - f0) / FPS:.2f}-{(i - f0 + b - a) / FPS:.2f} of {(f1 - f0) / FPS:.2f}', '  <<< TOO SHORT' if i < f0 else '', ' '.join(w[0] for w in T if a / FPS <= w[1] < b / FPS))
    P = []; p = 0; f = int(.012 * SR); r = np.linspace(0, 1, f, dtype=np.float32)
    for g, d, q in G:
        k = int(g * SR); s = v[p:k].copy() if d > 0 else v[p:k + int(d / 2 * SR)].copy(); s[-f:] *= r[::-1]; s[:f] *= r if p else 1; P.append(s)
        if d > 0: P.append(np.zeros(int(d * SR), np.float32)); p = k
        else: p = k - int(d / 2 * SR)
        if q > -40: print('pause at', g, 'is not silent:', round(q))
    s = v[p:].copy(); s[:f] *= r; P.append(s); np.concatenate(P).tofile(W + '/voice_cut.raw'); json.dump({'words': T, 'shots': S, 'frames': cut[-1]}, open(W + '/plan.json', 'w')); print('total', cut[-1], 'frames', cut[-1] / FPS, 's; voice', sum(map(len, P)) / SR)

class Clip:
    def __init__(s): s.c = None; s.f = None; s.k = -1
    def get(s, act, k):
        for f in glob.glob(f'{W}/cl/acto{act}-limpio-*.mp4'):
            a, b = map(int, re.findall(r'(\d+)-(\d+)\.mp4', f)[0])
            if a <= k <= b: break
        else: raise SystemExit(f'no clean frame: act {act} {k}')
        if s.f != f or s.k > k: s.c = cv2.VideoCapture(f); s.f = f; s.k = a
        while s.k < k: s.c.grab(); s.k += 1
        ok, im = s.c.read(); s.k += 1; assert ok, (f, k); return im
def part(a, b, out):
    P = json.load(open(W + '/plan.json')); post.WORDS = P['words']; C = Clip(); cv2.setNumThreads(1)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-threads', '1', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', out], stdin=subprocess.PIPE)
    for k in range(a, b):
        nm, s0, s1, i = next(s for s in P['shots'] if s[1] <= k < s[2]); post.shot = lambda t: nm
        im = C.get(ACT[nm[0]], i + k - s0).astype(np.float32) / 255; ff.stdin.write((np.clip(post.caption(im, k / FPS), 0, 1) * 255 + .5).astype(np.uint8).tobytes())
    ff.stdin.close(); ff.wait()
UNDER = 9.5   # dB the music sits below the voice while someone speaks
PAUSE = 3.5   # dB it comes up in the pauses and at the end
def mix(out):
    """voice levelled word by word, music following it from below; limited, about -15 LUFS"""
    P = json.load(open(W + '/plan.json')); N = round(P['frames'] / FPS * SR); raw = W + '/voice_cut.raw'
    rd = lambda a, ch: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', *a, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).astype(np.float64)
    fit = lambda x: np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N]
    v = fit(rd(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', raw, '-af', 'highpass=f=75,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3500:t=q:w=1:g=2'], 1))[:, 0]
    m = fit(rd(['-i', W + '/music.mp3', '-map', '0:a', '-af', 'equalizer=f=2500:t=q:w=0.8:g=-2.5'], 2)); h = 480; n = N // h
    g = lambda s: (lambda k: k / k.sum())(np.exp(-.5 * (np.arange(-int(4 * s * 100), int(4 * s * 100) + 1) / (s * 100)) ** 2)); sm = lambda x, s: np.convolve(np.pad(x, 600, 'edge'), g(s), 'same')[600:-600]
    pw = lambda x: (x[:n * h].reshape(n, h) ** 2).mean(1); up = lambda d: 10 ** (np.interp(np.arange(N), np.arange(n) * h + h / 2, d) / 20)
    p = pw(v); on = p > 10 ** -3.8; lev = 10 * np.log10((sm(p * on, .16) + 1e-9) / (sm(on * 1., .16) + 1e-3)); ref = np.median(lev[on]); talk = sm((sm(on * 1., .1) > .12) * 1., .08)
    ride = sm(np.where(sm(on * 1., .1) > .12, np.clip((ref - lev) * .75, -7, 9), 0), .06); v = v * up(ride); p = pw(v); v *= 10 ** ((-17 - 10 * np.log10(p[on].mean())) / 20)
    mm = m.mean(1); ml = sm(pw(mm), .5); base = -17 - UNDER - 10 * np.log10(ml + 1e-9); base = sm(np.clip(base, np.median(base) - 4, np.median(base) + 4), .5)
    m = m * up(base + PAUSE * (1 - talk))[:, None]; m[-int(1.6 * SR):] *= np.linspace(1, 0, int(1.6 * SR))[:, None] ** 1.5
    for nm, x in (('v2', np.repeat(v[:, None], 2, 1)), ('m2', m), ('mix', v[:, None] + m)):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'volume=0.5dB,aresample=192000,alimiter=limit=0.82:attack=2:release=60:level=0,aresample=48000', '-ar', str(SR), '-c:a', 'pcm_s24le', out if nm == 'mix' else f'{W}/{nm}.wav'], input=x.astype(np.float32).tobytes(), check=True)
if __name__ == '__main__':
    if sys.argv[1] == 'plan': plan()
    elif sys.argv[1] == 'mix': mix(sys.argv[3])
    else: part(int(sys.argv[3]), int(sys.argv[4]), sys.argv[5])
