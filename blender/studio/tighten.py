"""Tighten the pauses of a finished episode without rendering or encoding again.
usage: python tighten.py <episode dir> [keep seconds=.32] [SHOT:seconds …]      (SHOT = the shot that comes in and deserves a longer breath before it)
Only the last frames of the shot before a cut go away, and only where the voice is silent. Needs in the dir: plan.json, episode.json, voz.mpeg and seg/AAAA.mp4 (one clean
file per shot, named after its first frame). Writes seg2/*.mp4, plan2.json, episode2.json and voz2.wav: mix the sound again with plan2.json + voz2.wav, then join seg2.
Look at the last frame kept of every shortened shot: the action must be finished."""
import shutil, subprocess, numpy as np, json, os, glob, sys
A = sys.argv[1:]; os.chdir(A[0]); KEEP = float(A[1]) if len(A) > 1 and ':' not in A[1] else .32; SOFT = {k.split(':')[0]: float(k.split(':')[1]) for k in A[1:] if ':' in k}
SR = 48000; v = np.frombuffer(subprocess.run('ffmpeg -v error -i voz.mpeg -ac 1 -ar 48000 -f f32le -'.split(), capture_output=True, check=True).stdout, np.float32).copy(); x = v[::3]
e = 20 * np.log10(np.sqrt(np.array([np.mean(x[i:i + 320] ** 2) for i in range(0, len(x) - 320, 160)])) + 1e-6); q = e < -38; P = json.load(open('plan.json')); drop = []; os.makedirs('seg2', exist_ok=True); [os.remove(f) for f in glob.glob('seg2/*')]
def ends(f):
    """frame counts at which the file can be cut without touching the rest"""
    p = [float(l) for l in subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.replace(',', '').split()]; r = {t: i for i, t in enumerate(sorted(p))}; m = -1; o = []
    for i, t in enumerate(p): m = max(m, r[t]); m == i and o.append(i + 1)
    return o
shots = P['shots']; new = []; off = 0
for i, (n, a, b, w) in enumerate(shots):
    k = D = 0
    if i + 1 < len(shots):
        m = shots[i + 1][0]; c = b * 100 // 30 - 1; j = next((c - d for d in range(0, 13) if q[min(len(q) - 1, c - d)]), None)
        if j is not None:
            s0 = s1 = j
            while s0 > 0 and q[s0 - 1]: s0 -= 1
            while s1 < len(q) - 1 and q[s1 + 1]: s1 += 1
            if s1 < c - 2: D = int(np.ceil((c + 1 - s1) * .3))                                  # the first word already sounds before the cut: take the sound away a little earlier
            if D <= 5: gap = (s1 - s0) / 100; k = max(0, min(int((gap - SOFT.get(m, KEEP)) * 30), b - D - int(np.ceil((s0 / 100 + .07) * 30)), (b - a) // 3))
    f = 'seg/%04d.mp4' % a; g = 'seg2/%04d.mp4' % a; L = b - a
    if k >= 3:
        lim = int(np.ceil((s0 / 100 + .05) * 30)) + D - a; t = [z for z in ends(f) if z >= lim and z < L and abs(z - (L - k)) <= 4]
        k = L - min(t, key=lambda z: abs(z - (L - k))) if t else 0
    else: k = 0
    if k: subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-c', 'copy', '-frames:v', str(L - k), g], check=True); drop.append((b - D - k, b - D)); print('%-4s -%2d of %3d   pause %.2f → %.2f' % (n, k, L, gap, gap - k / 30))
    else: shutil.copy(f, g)
    new.append([n, a - off, b - off - k, w]); off += k
mp = lambda t: t - sum(min(max(t - a / 30, 0), (b - a) / 30) for a, b in drop)
for i, w in enumerate(P['words']):                                        # a word squeezed by the transcription begins where the voice begins
    if w[2] - w[1] < .06:
        h = int(w[1] * 100)
        while h > 0 and not q[h - 1] and w[1] - h / 100 < .5: h -= 1
        h = max(h / 100, P['words'][i - 1][2]); print('   short word', w, '→ starts', h); w[1] = h
W = [[w[0], round(mp(w[1]), 4), round(mp(w[2]), 4)] + list(w[3:]) for w in P['words']]; json.dump(dict(P, words=W, shots=new, frames=P['frames'] - off), open('plan2.json', 'w')); E = json.load(open('episode.json')); E['plan'] = 'plan2.json'; json.dump(E, open('episode2.json', 'w'), indent=1)
out = v[:0]; pos = 0; F = int(.012 * SR); r = np.linspace(0, 1, F)
for a, b in drop + [(None, None)]:
    s = v[pos:(int(a / 30 * SR) + F if a else None)].copy()
    if len(out): s[:F] = s[:F] * r + out[-F:] * (1 - r); out = out[:-F]
    out = np.concatenate([out, s]); pos = int(b / 30 * SR) if b else 0
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', 'voz2.wav'], input=out.astype(np.float32).tobytes(), check=True)
print(off, 'frames,', round(off / 30, 1), 's less; film', round((P['frames'] - off) / 30, 2), '| voice', round(len(out) / SR, 2), 'was', round(len(v) / SR, 2))
