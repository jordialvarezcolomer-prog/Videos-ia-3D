"""Finishing of any episode: house colours, glow, captions, encode and checks (system python: opencv, numpy, pillow).
usage: python finish.py fit   <episode.json> <stills dir>                       colours of every shot from its 'look' → grade.json next to it
       python finish.py frame <episode.json> <in.png> <out.png> <t>
       python finish.py seq   <episode.json> <frames dir> <out.mp4> <first> <last>
       python finish.py all   <episode.json> <frames dir> <out.mp4> [mix.wav]     the whole film in 4 parallel parts, with sound
                                                                                  (CLEAN=1 leaves the captions out: always keep that version too)
       python finish.py captions <episode.json> <clean.mp4> <out.mp4> [mix.wav]    burns the captions on the clean film
       python finish.py check <film.mp4> <plan.json> <sheet.jpg>                  jumps, frozen frames, one picture per third word
episode.json: {"plan": "plan.json", "shots": {"S1": {"look": "forest_day", "strength": .35, "bloom": .08, "caption": .7335, "halo": 0}}}   (paths relative to it)
Looks (looks.json) are the measured colours of the finished hive film; 'python finish.py looks' lists them."""
import sys, os, json, glob, re, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'hive')); os.environ['PART'] = ''
import cv2, post
LOOKS = json.load(open(HERE + '/looks.json')); ENC = ['-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709']
def load(f):
    d = os.path.dirname(os.path.abspath(f)); E = json.load(open(f)); P = json.load(open(os.path.join(d, E['plan']))); S = E['shots']; post.GR = d + '/grade.json'; post.WORDS = P['words']
    post.shot = lambda t: next((x[0] for x in P['shots'] if x[1] / 30 - 1e-6 <= t < x[2] / 30 - 1e-6), P['shots'][-1][0]); post.BLOOM = {k: v.get('bloom', .08) for k, v in S.items()}; post.HALO = {k: v['halo'] for k, v in S.items() if v.get('halo')}; post.CAPY = {k: v['caption'] for k, v in S.items() if 'caption' in v}; return E, P
def fit(ep, stills):
    E, P = load(ep); by = {}
    for f in glob.glob(stills + '/*.png'):
        b = os.path.basename(f)[:-4]; t = int(b) / 30 if re.fullmatch(r'\d{4}', b) else float(b); by.setdefault(post.shot(t), []).append(post.lab(cv2.resize(cv2.imread(f), (270, 480), interpolation=cv2.INTER_AREA) / 255.))
    G = {}
    for s, L in by.items():
        look = LOOKS[E['shots'][s]['look']]; a = E['shots'][s].get('strength', .35); X = np.concatenate([l.reshape(-1, 3) for l in L]); g = {'x': [], 'y': [], 'field': np.zeros((post.GH, post.GW, 3)).tolist()}
        for c in range(3):
            m = np.maximum.accumulate(np.percentile(X[:, c], post.Q)) + np.arange(len(post.Q)) * 1e-4; y = np.maximum.accumulate(m + a * (np.array(look['lab'][c]) - m)); lo, hi = (0, 100) if c == 0 else (-128, 127)
            g['x'].append([lo, *m.tolist(), hi]); g['y'].append([float(y[0] - (m[0] - lo)) if c else 0, *y.tolist(), float(y[-1] + hi - m[-1]) if c else 100])
        G[s] = g; before = np.median(X, 0); after = np.median(post.tone(X[None], g)[0], 0); print(s, look['note'], '| median L a b', before.round(1), '->', after.round(1), '| look', [round(q[16], 1) for q in look['lab']])
    json.dump(G, open(post.GR, 'w'))
def seq(ep, frames, out, a, b, preset='slow'):
    E, P = load(ep); cv2.setNumThreads(1); ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', '30', '-i', '-', *ENC, '-preset', preset, '-threads', '1', out], stdin=subprocess.PIPE)
    for k in range(int(a), int(b)): ff.stdin.write((np.clip(post.finish(cv2.imread(f'{frames}/{k:04d}.png'), k / 30, cap=not os.environ.get('CLEAN')), 0, 1) * 255 + .5).astype(np.uint8).tobytes())
    ff.stdin.close(); assert ff.wait() == 0
def captions(ep, clean, out, mix=None):
    """burn the captions on a film finished with CLEAN=1"""
    E, P = load(ep); c = cv2.VideoCapture(clean); ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', '30', '-i', '-', *(['-i', mix, '-c:a', 'aac', '-b:a', '256k'] if mix else []), *ENC, '-preset', 'slow', '-movflags', '+faststart', out], stdin=subprocess.PIPE); k = 0
    while 1:
        ok, f = c.read()
        if not ok: break
        ff.stdin.write((np.clip(post.caption(f.astype(np.float32) / 255, k / 30), 0, 1) * 255 + .5).astype(np.uint8).tobytes()); k += 1
    ff.stdin.close(); assert ff.wait() == 0; print(out, k, 'frames')
def whole(ep, frames, out, mix=None, jobs=4):
    E, P = load(ep); n = P['frames']; miss = [k for k in range(n) if not os.path.exists(f'{frames}/{k:04d}.png')]
    if miss: raise SystemExit(f'{len(miss)} frames missing, first {miss[:5]}')
    c = [n * i // jobs for i in range(jobs + 1)]; T = [f'{out}.{i}.mp4' for i in range(jobs)]; R = [subprocess.Popen([sys.executable, __file__, 'seq', ep, frames, T[i], str(c[i]), str(c[i + 1])]) for i in range(jobs)]
    assert all(r.wait() == 0 for r in R); open(out + '.txt', 'w').write(''.join(f"file '{os.path.abspath(t)}'\n" for t in T))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', out + '.txt', *(['-i', mix, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k'] if mix else []), '-c:v', 'copy', '-movflags', '+faststart', out], check=True); [os.remove(f) for f in T + [out + '.txt']]; print('film', out, n, 'frames', n / 30, 's')
def check(film, plan, sheet):
    P = json.load(open(plan)); w = P['words']; K = {min(int((x[1] + min(.25, (x[2] - x[1]) * .7)) * 30) + 1, P['frames'] - 1): x[0] for x in w[::3]}; cut = [s[1] for s in P['shots']][1:]; c = cv2.VideoCapture(film); T = []; D = {}; p = None; k = 0
    while 1:
        ok, f = c.read()
        if not ok: break
        g = cv2.resize(f, (108, 192), interpolation=3).astype(np.int16); g[int(192 * .66):int(192 * .80)] = 0      # the pop of the caption is not a jump
        if p is not None: D[k] = float(np.abs(g - p).mean())
        p = g
        if k in K: t = cv2.resize(f, (162, 288), interpolation=3); [cv2.putText(t, '%.1f' % (k / 30), (3, 13), 0, .42, q, h) for q, h in (((0, 0, 0), 3), ((255, 255, 255), 1))]; T.append(t)
        k += 1
    near = lambda q: np.median([D[i] for i in range(max(1, q - 6), min(k, q + 7))]); print(k, 'frames of', P['frames'], '| frozen', [q for q, d in D.items() if d < .05], '| jumps away from a cut', [(q, round(d, 1)) for q, d in D.items() if d > 3 and d > 2.2 * near(q) and q not in cut], '| cuts', cut)
    T += [T[0] * 0] * (-len(T) % 14); cv2.imwrite(sheet, np.vstack([np.hstack(T[i:i + 14]) for i in range(0, len(T), 14)]), [1, 90])
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'looks': [print('%-14s %s' % (k, v['note'])) for k, v in LOOKS.items()]
    elif a[0] == 'frame': load(a[1]); cv2.imwrite(a[3], (np.clip(post.finish(cv2.imread(a[2]), float(a[4])), 0, 1) * 255 + .5).astype(np.uint8))
    else: {'fit': fit, 'seq': seq, 'all': whole, 'captions': captions, 'check': check}[a[0]](*a[1:])
