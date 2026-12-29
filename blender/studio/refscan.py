"""Takes a reference film apart, every frame: cuts, what the camera does in each shot, light, colour, words against cuts, silences.
usage: python3 refscan.py <video> <outdir>          (about a minute for two minutes of film; everything stays on this machine)
Writes report.txt, scan.json and sheet0.jpg… (start, middle and end of EVERY shot). Words: transcribes with renders/tools/wh if it is there.
Read the sheets with your eyes too: the numbers do not say why a shot works."""
import sys, os, json, subprocess, cv2, numpy as np
V, O = os.path.abspath(sys.argv[1]), sys.argv[2]; os.makedirs(O, exist_ok=True); H = os.path.dirname(os.path.abspath(__file__))
WORDS = '''import sys, json, subprocess, numpy as np
from faster_whisper import WhisperModel
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
seg, _ = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=3).transcribe(a, beam_size=3, word_timestamps=True)
json.dump([(w.word.strip(), w.start, w.end) for s in seg for w in s.words], open(sys.argv[2], 'w'))'''
wh = os.path.join(H, '../../renders/tools/wh/bin/python'); wj = O + '/words.json'
job = subprocess.Popen([wh, '-c', WORDS, V, wj], stderr=subprocess.DEVNULL) if os.path.exists(wh) and not os.path.exists(wj) else None
c = cv2.VideoCapture(V); fps = c.get(5) or 30; R, prev, small = [], None, []
while True:
    ok, f = c.read()
    if not ok: break
    s = cv2.resize(f, (180, int(180 * f.shape[0] / f.shape[1])), interpolation=3); g = cv2.cvtColor(s, 6); sat = cv2.cvtColor(s, 40)[..., 1]; h, w = g.shape
    hi = cv2.calcHist([s], [0, 1, 2], None, [8] * 3, [0, 256] * 3).ravel(); hi /= hi.sum(); small.append(cv2.imencode('.jpg', s, [1, 90])[1])
    r = dict(lum=float(g.mean()), sat=float(sat.mean()), p2=float(np.percentile(g, 2)), p98=float(np.percentile(g, 98)), d=0.0, hd=0.0, zoom=1.0, rot=0.0, dx=0.0, dy=0.0)
    if prev:
        r['d'] = float(cv2.absdiff(g, prev[0]).mean()); r['hd'] = float(np.abs(hi - prev[1]).sum()); p = cv2.goodFeaturesToTrack(prev[0], 200, .01, 6)
        if p is not None and len(p) > 12:
            q, st, _ = cv2.calcOpticalFlowPyrLK(prev[0], g, p, None); st = st.ravel() == 1; M = cv2.estimateAffinePartial2D(p[st], q[st], ransacReprojThreshold=1.5)[0] if st.sum() > 10 else None
            if M is not None: r.update(zoom=float(np.hypot(M[0, 0], M[1, 0])), rot=float(np.degrees(np.arctan2(M[1, 0], M[0, 0]))), dx=float((M[0] @ (w / 2, h / 2, 1) - w / 2) / w), dy=float((M[1] @ (w / 2, h / 2, 1) - h / 2) / h))
    prev = (g, hi); R.append(r)
json.dump(R, open(O + '/scan.json', 'w')); d = np.array([r['d'] for r in R]); hd = np.array([r['hd'] for r in R]); n = len(R)
C = [0] + [i for i in range(2, n - 1) if d[i] > 18 and d[i] > 2.2 * max(np.median(d[max(0, i - 6):i]), 1) and hd[i] > .35] + [n]; L = np.diff(C) / fps
out = [f'{n} frames, {n / fps:.1f} s, {len(L)} shots: median {np.median(L):.2f} s, shortest {L.min():.2f}, under 1 s {(L < 1).mean():.0%}', 'shot start length | zoom turn(deg) | energy start mid end | light saturation dark bright']
for i, (a, b) in enumerate(zip(C, C[1:])):
    q = R[a + 1:b] or R[a:b]; m = lambda k: np.array([x[k] for x in q]); e = m('d'); t = max(1, len(e) // 3)
    out.append(f"{i:3d} {a / fps:6.1f} {(b - a) / fps:4.1f} | {np.prod(m('zoom')):7.2f} {m('rot').sum():7.1f} | {e[:t].mean():5.1f} {e[t:2 * t + 1].mean():5.1f} {e[-t:].mean():5.1f} | {m('lum').mean():4.0f} {m('sat').mean():4.0f} {m('p2').mean():4.0f} {m('p98').mean():4.0f}")
out.append('(zoom and turn are rough where there is strong blur; energy = mean change between frames, 0-3 calm, over 12 a flight)')
if job: job.wait()
if os.path.exists(wj):
    W = json.load(open(wj))
    if W and len(C) > 2:
        x = np.array([min((w[1] - k / fps for w in W), key=abs) for k in C[1:-1]]); out.append(f'{len(W)} words, {len(W) / (W[-1][2] - W[0][1]):.2f} per second; {(abs(x) < .1).mean():.0%} of the cuts within 0.1 s of a word starting; last word ends at {W[-1][2]:.1f} s')
        out.append('silences over 0.45 s: ' + ', '.join(f'{a[2]:.1f}s +{b[1] - a[2]:.2f} after "{a[0]}"' for a, b in zip(W, W[1:]) if b[1] - a[2] > .45)); out.append(' '.join(w[0] for w in W))
open(O + '/report.txt', 'w').write('\n'.join(out) + '\n'); T = lambda k: cv2.imdecode(small[k], 1); cells = []
for i, (a, b) in enumerate(zip(C, C[1:])):
    t = [T(min(a + 1, n - 1)), T((a + b) // 2), T(max(a, b - 2))]
    for col, th in ((0, 0, 0), 3), ((0, 255, 255), 1): cv2.putText(t[0], f'{i}  {a / fps:.1f}s', (4, 16), 0, .5, col, th)
    cells.append(np.hstack(t + [np.full((t[0].shape[0], 5, 3), 255, np.uint8)]))
for p in range(0, len(cells), 16):
    z = cells[p:p + 16]; z += [np.zeros_like(z[0])] * (-len(z) % 4); cv2.imwrite(f'{O}/sheet{p // 16}.jpg', np.vstack([np.hstack(z[k:k + 4]) for k in range(0, len(z), 4)]), [1, 88])
print('\n'.join(out[:2]), '\n→', O)
