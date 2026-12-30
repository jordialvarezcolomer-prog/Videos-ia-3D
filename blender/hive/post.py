"""Finishing: grade + bloom + word captions + encode.  python post.py fit <refdir> <stilldir> t…  |  python post.py frame <in> <out> <t>  |  python post.py seq <framesdir> <out.mp4> <first> <last>"""
import sys, os, json, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); PART = os.environ.get('PART', ''); ROOM = PART in ('room', 'end', 'sos', 'canopy', 'climb', 'rule', 'life')  # PART=room/end finishes act 6/8 (times relative to the act)
GR = os.path.join(H, f'grade_{PART}.json' if ROOM else 'grade.json')
CUTS = [(5.0, 'R1'), (8.5, 'R3'), (11.5, 'R4'), (99, 'R5')] if PART == 'room' else [(3.2, 'E1'), (4.8, 'E2'), (6.2, 'E3'), (99, 'E4')] if PART == 'end' else [(1.9, 'G1'), (5.0, 'G2'), (6.6, 'G3'), (7.9, 'G4'), (99, 'G5')] if PART == 'sos' else [(2.2, 'A1'), (5.0, 'A2'), (7.2, 'A3'), (9.6, 'A4'), (12.0, 'A5'), (99, 'A6')] if PART == 'canopy' else [(1.8, 'B1'), (4.2, 'B2'), (6.1, 'B3'), (99, 'B5')] if PART == 'climb' else [(2.0, 'F1'), (3.5, 'F2'), (5.6, 'F3'), (99, 'F4')] if PART == 'rule' else [(1.8, 'H1'), (3.8, 'H2'), (5.6, 'H3'), (7.4, 'H4'), (10.4, 'H5'), (12.2, 'H6'), (99, 'H7')] if PART == 'life' else [(2.599, 'S1'), (4.466, 'S2'), (6.316, 'S3'), (8.366, 'S4'), (99, 'S5')]
shot = lambda t: next(n for e, n in CUTS if t < e)
Q = np.linspace(0, 100, 33); GW, GH = 9, 16
def lab(im): return cv2.cvtColor(im.astype(np.float32), cv2.COLOR_BGR2LAB)
def keep(h, w): m = np.ones((h, w), bool); m[int(h * .69):int(h * .78)] = False; return m  # the caption band does not count
def tone(L, g):
    out = L.copy()
    for c in range(3): out[..., c] = np.interp(L[..., c], g['x'][c], g['y'][c])
    return out
def grade(im, g):
    """per shot: colour curves matched to the reference, then a soft low-frequency light map"""
    L = tone(lab(im), g); f = cv2.resize(np.array(g['field'], np.float32), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC)
    return np.clip(cv2.cvtColor((L + f).astype(np.float32), cv2.COLOR_LAB2BGR), 0, 1)
def fit(ref, my, ts, a=.9, b=.8):
    S = {}
    for t in ts:
        r = cv2.imread(f'{ref}/{t}.png'); m = cv2.imread(f'{my}/{t}.png'); m = cv2.resize(m, (r.shape[1], r.shape[0]), interpolation=cv2.INTER_AREA)
        S.setdefault(shot(float(t)), []).append((lab(r / 255.), lab(m / 255.)))
    G = {}
    for s, L in S.items():
        if ROOM: a, b = (.42, .05) if s[0] in 'REG' or s in ('H5', 'F1', 'F3') else (.8, .15)  # other framing than the reference: take its colours, barely its light map; the strong fit dulls reds and skies where the palettes differ
        k = keep(*L[0][0].shape[:2]); g = {'x': [], 'y': []}
        for c in range(3):
            r = np.percentile(np.concatenate([x[0][k][:, c] for x in L]), Q); m = np.percentile(np.concatenate([x[1][k][:, c] for x in L]), Q)
            r = cv2.GaussianBlur(r.astype(np.float32).reshape(-1, 1), (1, 5), 1).ravel(); m = np.maximum.accumulate(m) + np.arange(len(m)) * 1e-4
            y = np.maximum.accumulate(m + a * (r - m)); lo, hi = (0, 100) if c == 0 else (-128, 127)
            g['x'].append([lo, *m.tolist(), hi]); g['y'].append([float(y[0] - (m[0] - lo)) if c else 0, *y.tolist(), float(y[-1] + (hi - m[-1])) if c else 100])
        num = np.zeros((GH, GW, 3)); den = np.zeros((GH, GW, 1)); kk = k[..., None].astype(np.float32)
        for r, m in L:
            num += cv2.resize((r - tone(m, g)) * kk, (GW, GH), interpolation=cv2.INTER_AREA); den += cv2.resize(kk, (GW, GH), interpolation=cv2.INTER_AREA)[..., None]
        f = cv2.GaussianBlur((num / np.maximum(den, .3)).astype(np.float32), (0, 0), .9) * b
        g['field'] = np.clip(f, (-11, -8, -9), (11, 8, 9)).round(2).tolist(); G[s] = g
        err = lambda h: float(np.mean([np.abs(x[0][k].mean(0) - h(x[1])[k].mean(0)) for x in L]))
        print(s, 'mean LAB error', round(err(lambda m: m), 2), '->', round(err(lambda m: tone(m, g) + cv2.resize(np.array(g['field'], np.float32), (m.shape[1], m.shape[0]), interpolation=cv2.INTER_CUBIC)), 2))
    json.dump(G, open(GR, 'w'))
WF = os.path.join(H, f'words_{PART}.json' if ROOM else 'words.json'); WORDS = json.load(open(WF)) if os.path.exists(WF) else []
FONT = os.path.join(H, 'caption.ttf') # Outfit ExtraBold (OFL)
CAPY = {'B3': .575, 'A2': .565, 'F3': .635, 'H7': .85}  # the word goes in the gap: between the climbers, off the friend's face, over the narrator's head at the gate, under the flying ladybug
def caption(im, t):
    w = next((w for w in WORDS if w[1] <= t < w[2]), None)
    if not w: return im
    h, W = im.shape[:2]; s = float(np.interp((t - w[1]) * 60, range(13), [.39, .78, 1.16, 1.4, 1.5, 1.5, 1.4, 1.24, 1.1, 1.02, .98, .99, 1.0])) # pop measured at 60 fps
    S = 2; f = ImageFont.truetype(FONT, int(W * .099 * s * S)); I = Image.new('RGBA', (W * S, int(h * .2) * S)); d = ImageDraw.Draw(I); c = (W * S // 2, I.size[1] // 2); o = int(W * .0095 * s * S)
    d.text((c[0] + S * 2, c[1] + int(W * .006 * S)), w[0], font=f, anchor='mm', fill=(0, 0, 0, 150), stroke_width=o, stroke_fill=(0, 0, 0, 150)); d.text(c, w[0], font=f, anchor='mm', fill=(222, 255, 0, 255), stroke_width=o, stroke_fill=(0, 0, 0, 255))
    A = np.asarray(I.resize((W, I.size[1] // S), Image.LANCZOS)).astype(np.float32) / 255; y0 = int(h * CAPY.get(shot(t), .7335)) - A.shape[0] // 2; A = A[:h - y0]; a = A[..., 3:]; r = im[y0:y0 + A.shape[0]]; r[:] = r * (1 - a) + A[..., 2::-1] * a; return im
def shafts(im, t, amt):  # soft warm sun beams falling from above the frame (ladder climb)
    h, w = im.shape[:2]; y, x = np.mgrid[0:h:4, 0:w:4].astype(np.float32); x /= w; y /= w; ang = np.arctan2(x - .78, y + .55) + .004 * t
    n = np.sin(ang * 23 + 1.3) * .5 + np.sin(ang * 41 + 4.1) * .3 + np.sin(ang * 71 + .7) * .2; n = np.clip(n * 1.5, 0, 1) * np.clip(1 - y / 1.9, 0, 1) ** 1.2
    a = cv2.resize(cv2.GaussianBlur((n + .25 * np.clip(1 - y / 1.4, 0, 1)).astype(np.float32), (0, 0), 3), (w, h))[..., None] * amt
    return 1 - (1 - im) * (1 - a * np.array([.55, .86, 1.0], np.float32))
BLOOM = {'S1': .10, 'S2': .10, 'S3': .42, 'S4': .30, 'S5': .06, 'E1': .02, 'E2': .02, 'E3': .02, 'E4': .02, 'G1': .3, 'G2': .35, 'G3': .08, 'G4': .03, 'G5': .03, 'A1': .08, 'A2': .08, 'A3': .08, 'A4': .12, 'A5': .06, 'A6': .08, 'B1': .2, 'B2': .3, 'B3': .2, 'B4': .1, 'B5': .1, 'F1': .05, 'F2': .1, 'F3': .05, 'F4': .18, 'H1': .12, 'H2': .12, 'H3': .2, 'H4': .2, 'H5': .3, 'H6': .08, 'H7': .08}  # glow of the bright parts, per shot (.07 when missing): day .02-.12, forest canopy .2, night .3-.42
HALO = {'S3': 1.0, 'S4': .6}  # halo round fireflies and lit windows: night shots only
def finish(im, t, W=1080, cap=True):
    G = json.load(open(GR)) if os.path.exists(GR) else {}; s = shot(t); im = im.astype(np.float32) / 255
    if im.shape[1] != W: im = np.clip(cv2.resize(im, (W, W * 16 // 9), interpolation=cv2.INTER_LANCZOS4), 0, 1)
    if s in G: im = grade(im, G[s])
    k = BLOOM.get(s, .07); q = cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); b = np.clip(q - .62, 0, 1) * 1.6; b = cv2.GaussianBlur(b, (0, 0), W / 4 * .010) * .6 + cv2.GaussianBlur(b, (0, 0), W / 4 * .035) * .7; im = 1 - (1 - im) * (1 - np.clip(k * cv2.resize(b, (im.shape[1], im.shape[0])), 0, 1))
    if s in HALO: # halo round fireflies and windows (small bright spots only)
        p = np.clip(im - cv2.GaussianBlur(im, (0, 0), 16) - .30, 0, 1); p = cv2.GaussianBlur(p, (0, 0), 5) * 1.6 + cv2.GaussianBlur(p, (0, 0), 13) * 2.6; im = 1 - (1 - im) * (1 - np.clip(p * HALO[s], 0, .85))
    im = im + .35 * (im - cv2.GaussianBlur(im, (0, 0), 1.4)); im = np.clip(im, 0, 1).astype(np.float32); return np.clip(caption(im, t), 0, 1) if cap else im
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'fit': fit(a[1], a[2], a[3:])
    elif a[0] == 'frame': cv2.imwrite(a[2], (finish(cv2.imread(a[1]), float(a[3])) * 255 + .5).astype(np.uint8))
    else:
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-movflags', '+faststart', a[2]], stdin=subprocess.PIPE)
        for k in range(int(a[3]), int(a[4])):
            im = finish(cv2.imread(f'{a[1]}/{k:04d}.png'), k / 30, cap=False)
            ff.stdin.write((np.clip(caption(im, k / 30), 0, 1) * 255 + .5).astype(np.uint8).tobytes())
        ff.stdin.close(); ff.wait()
