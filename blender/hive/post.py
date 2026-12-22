"""Finishing: grade + bloom + word captions + encode.  python post.py fit <refdir> <stilldir> t…  |  python post.py frame <in> <out> <t>  |  python post.py seq <framesdir> <out.mp4> <first> <last>"""
import sys, os, json, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); GR = os.path.join(H, 'grade.json'); shot = lambda t: 'S1' if t < 2.599 else 'S2' if t < 4.466 else 'S3' if t < 6.316 else 'S4' if t < 8.366 else 'S5'
def stats(im): im = im.astype(np.float32) / 255; m = np.ones(im.shape[:2], bool); m[int(im.shape[0] * .69):int(im.shape[0] * .77)] = False; L = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[m]; return L.mean(0), L.std(0), np.percentile(L[:, 0], [2, 10, 25, 50, 75, 90, 98])
def grade(im, g):
    L = cv2.cvtColor(im, cv2.COLOR_BGR2LAB); L[..., 0] = np.interp(L[..., 0], g['x'], g['y']); 
    for c in (1, 2): L[..., c] = (L[..., c] - g['m'][c]) * g['k'][c] + g['r'][c]
    return np.clip(cv2.cvtColor(L, cv2.COLOR_LAB2BGR), 0, 1)
def fit(ref, my, ts, a=.8):
    S = {}
    for t in ts: S.setdefault(shot(float(t)), []).append((stats(cv2.imread(f'{ref}/{t}.png')), stats(cv2.imread(f'{my}/{t}.png'))))
    G = json.load(open(GR)) if os.path.exists(GR) else {}
    for s, L in S.items():
        r = [np.mean([x[0][i] for x in L], 0) for i in range(3)]; m = [np.mean([x[1][i] for x in L], 0) for i in range(3)]; k = np.clip(1 + a * (r[1] / m[1] - 1), .92, 1.4)
        G[s] = dict(m=m[0].tolist(), r=(m[0] + a * (r[0] - m[0])).tolist(), k=k.tolist(), x=[0, *m[2].tolist(), 100], y=np.maximum.accumulate([0, *(m[2] + a * (r[2] - m[2])).tolist(), 100]).tolist()); print(s, {q: np.round(v, 1).tolist() for q, v in G[s].items()})
    json.dump(G, open(GR, 'w'), indent=1)
WORDS = json.load(open(os.path.join(H, 'words.json'))) if os.path.exists(os.path.join(H, 'words.json')) else []
FONT = os.path.join(H, 'caption.ttf') # Outfit ExtraBold (OFL)
def caption(im, t):
    w = next((w for w in WORDS if w[1] <= t < w[2]), None)
    if not w: return im
    h, W = im.shape[:2]; s = float(np.interp((t - w[1]) * 60, range(13), [.39, .78, 1.16, 1.4, 1.5, 1.5, 1.4, 1.24, 1.1, 1.02, .98, .99, 1.0])) # pop measured at 60 fps
    S = 2; f = ImageFont.truetype(FONT, int(W * .099 * s * S)); I = Image.new('RGBA', (W * S, int(h * .2) * S)); d = ImageDraw.Draw(I); c = (W * S // 2, I.size[1] // 2); o = int(W * .0095 * s * S)
    d.text((c[0] + S * 2, c[1] + int(W * .006 * S)), w[0], font=f, anchor='mm', fill=(0, 0, 0, 150), stroke_width=o, stroke_fill=(0, 0, 0, 150)); d.text(c, w[0], font=f, anchor='mm', fill=(222, 255, 0, 255), stroke_width=o, stroke_fill=(0, 0, 0, 255))
    A = np.asarray(I.resize((W, I.size[1] // S), Image.LANCZOS)).astype(np.float32) / 255; y0 = int(h * .7335) - A.shape[0] // 2; a = A[..., 3:]; r = im[y0:y0 + A.shape[0]]; r[:] = r * (1 - a) + A[..., 2::-1] * a; return im
def finish(im, t, W=1080, cap=True):
    G = json.load(open(GR)) if os.path.exists(GR) else {}; s = shot(t); im = im.astype(np.float32) / 255
    if im.shape[1] != W: im = np.clip(cv2.resize(im, (W, W * 16 // 9), interpolation=cv2.INTER_LANCZOS4), 0, 1)
    if s in G: im = grade(im, G[s])
    k = {'S1': .10, 'S2': .10, 'S3': .42, 'S4': .30, 'S5': .06}[s]; q = cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); b = np.clip(q - .62, 0, 1) * 1.6; b = cv2.GaussianBlur(b, (0, 0), W / 4 * .010) * .6 + cv2.GaussianBlur(b, (0, 0), W / 4 * .035) * .7; im = 1 - (1 - im) * (1 - np.clip(k * cv2.resize(b, (im.shape[1], im.shape[0])), 0, 1))
    if s in ('S3', 'S4'): # halo round fireflies and windows (small bright spots only)
        p = np.clip(im - cv2.GaussianBlur(im, (0, 0), 16) - .30, 0, 1); p = cv2.GaussianBlur(p, (0, 0), 5) * 1.6 + cv2.GaussianBlur(p, (0, 0), 13) * 2.6; im = 1 - (1 - im) * (1 - np.clip(p * (1.0 if s == 'S3' else .6), 0, .85))
    im = im + .35 * (im - cv2.GaussianBlur(im, (0, 0), 1.4)); im = np.clip(im, 0, 1).astype(np.float32); return np.clip(caption(im, t), 0, 1) if cap else im
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'fit': fit(a[1], a[2], a[3:])
    elif a[0] == 'frame': cv2.imwrite(a[2], (finish(cv2.imread(a[1]), float(a[3])) * 255 + .5).astype(np.uint8))
    else:
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-movflags', '+faststart', a[2]], stdin=subprocess.PIPE)
        for k in range(int(a[3]), int(a[4])):
            im = finish(cv2.imread(f'{a[1]}/{k:04d}.png'), k / 30, cap=False); q = (k / 30 - 6.12) / .2
            if 0 < q < 1: im = im * (1 - q) + finish(cv2.imread(f'{a[1]}/0190.png'), 190 / 30, cap=False) * q # dissolve S3 -> S4 as in the reference
            ff.stdin.write((np.clip(caption(im, k / 30), 0, 1) * 255 + .5).astype(np.uint8).tobytes())
        ff.stdin.close(); ff.wait()
