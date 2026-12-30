"""Take sentences out of a finished narration, with its pictures, without rendering again.
usage: python rephrase.py <episode dir> <out dir> "every Sunday," "Just one." [--gap .2] [--layout layout.json]
In the dir: plan2.json, voz2.wav, episode2.json and seg2/AAAA.mp4 if tighten.py ran (else plan.json, voz.mpeg, episode.json, seg/), and frames/AAAA.png of the shots that change.
Every sentence is cut from silence to silence and 'gap' seconds of air stay (0.2 after a comma, 0.3 after a full stop). By default the shot that loses the words loses that time at its
end, and a shot left under .6 s goes away. A better way is --layout: [[shot, first png], …] in the new order with the frame where each one starts, so that no good picture is lost and every
cut falls on a word:   {"until": "A4", "shots": [["A1", 0, 0], ["A1c", 33, 68], …]}   = name, new first frame, png it starts on; from the shot 'until' on everything stays as it was.
Writes in <out dir>: plan.json, voz.wav, episode.json, frames/ (links) and jobs.txt with the ranges to encode (finish.py seq); the shots that do not change are linked in seg/.
Then: encode the ranges, mix the sound again with the new plan and voice (sounds tied to a removed shot must be moved by hand), join and check the words with narration.py heard."""
import json, os, subprocess, sys, shutil, numpy as np
A = sys.argv[1:]; opt = lambda k, d: A.pop(A.index(k) + 1) if k in A else d
GAP = float(opt('--gap', .2)); LAY = opt('--layout', None); A = [a for a in A if a not in ('--gap', '--layout')]; D, O, SAY = A[0], A[1], A[2:]
two = os.path.exists(D + '/plan2.json'); f = lambda a, b: os.path.join(D, a if two else b); P = json.load(open(f('plan2.json', 'plan.json'))); W, S, SR = P['words'], P['shots'], 48000
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f('voz2.wav', 'voz.mpeg'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
h = SR // 100; e = np.array([np.sqrt((v[i:i + 2 * h] ** 2).mean()) for i in range(0, len(v) - 2 * h, h)]); quiet = 20 * np.log10(e + 1e-6) < -45
norm = lambda x: ''.join(c for c in x.lower() if c.isalnum()); gone, cuts = set(), []
for say in SAY:
    k = [norm(x) for x in say.split()]; i = next((i for i in range(len(W)) if [norm(w[0]) for w in W[i:i + len(k)]] == k), None)
    if i is None: sys.exit('not in the narration: ' + say)
    j = i + len(k); gone |= set(range(i, j)); a = int(W[i][1] * 100); b = int((W[j][1] if j < len(W) else len(v) / SR) * 100)
    while a > 0 and not quiet[a]: a -= 1                                     # back to the silence before the sentence, and to its beginning
    while a > 0 and quiet[a - 1]: a -= 1
    z = min(b + 5, len(quiet) - 1)
    while z > a and not quiet[z]: z -= 1                                     # the word that follows starts right after this silence
    if z - a < GAP * 100 + 4: sys.exit('no silence to cut at around: ' + say)
    z += 1
    n = int((z - a) / 100 * 30 - GAP * 30); c = int(round((a / 100 + GAP * .5) * 30)); cuts.append((c, c + n)); print('%-24s out %.2f–%.2f s, air left %.2f' % (say, c / 30, (c + n) / 30, (z - a) / 100 - n / 30))
cuts.sort(); OFF = sum(b - a for a, b in cuts); mp = lambda t: t - sum(min(max(t - a / 30, 0), (b - a) / 30) for a, b in cuts)
new = [[w[0], round(mp(w[1]), 4), round(mp(w[2]), 4)] + w[3:] for i, w in enumerate(W) if i not in gone]
if LAY:
    L = json.load(open(LAY)); u = next(i for i, s in enumerate(S) if s[0] == L['until']); end = S[u][1] - OFF; X = L['shots']; shots = [[n, a, X[i + 1][1] if i + 1 < len(X) else end, p] for i, (n, a, p) in enumerate(X)]; first = S[u][1]
else:
    shots, at, first = [], 0, next((s[1] for s in S if s[1] >= cuts[-1][1]), P['frames'])
    for n, a, b, p in S:
        if a >= first: break
        k = b - a - sum(max(0, min(b, y) - max(a, x)) for x, y in cuts)
        if k < 18 and shots: shots[-1][2] += k; at += k; continue             # too short to be read: the shot before it stays on (it needs its pngs)
        shots.append([n, at, at + k, p]); at += k
rest = [[n, a - OFF, b - OFF, p] for n, a, b, p in S if a >= first]; out = shots + rest; assert all(x[2] == y[1] for x, y in zip(out, out[1:])) and out[-1][2] == P['frames'] - OFF, 'the shots do not join'
shutil.rmtree(O, ignore_errors=True) if os.path.exists(O + '/jobs.txt') else None; [os.makedirs(O + d, exist_ok=True) for d in ('/frames', '/seg')]
json.dump(dict(P, words=new, shots=out, frames=P['frames'] - OFF), open(O + '/plan.json', 'w')); E = json.load(open(f('episode2.json', 'episode.json'))); E['plan'] = 'plan.json'; json.dump(E, open(O + '/episode.json', 'w'), indent=1)
F = int(.012 * SR); r = np.linspace(0, 1, F); y = v[:0]; pos = 0
for a, b in (*cuts, (None, None)):
    q = v[pos:(a * SR // 30 + F if a is not None else None)].copy()
    if len(y): q[:F] = q[:F] * r + y[-F:] * (1 - r); y = y[:-F]
    y = np.concatenate([y, q]); pos = b * SR // 30 if b else 0
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', O + '/voz.wav'], input=y.astype(np.float32).tobytes(), check=True)
miss = 0
for n, a, b, p in shots:
    for k in range(b - a): g = os.path.abspath('%s/frames/%04d.png' % (D, p + k)); miss += not os.path.exists(g); os.path.lexists('%s/frames/%04d.png' % (O, a + k)) or os.symlink(g, '%s/frames/%04d.png' % (O, a + k))
old = os.path.join(D, 'seg2' if two else 'seg'); names = sorted(x for x in os.listdir(old) if x.endswith('.mp4')); keep = names[len(S) - len(rest):] if rest else []
for i, x in enumerate(keep): os.path.lexists('%s/seg/%04d.mp4' % (O, rest[i][1])) or os.link(os.path.join(old, x), '%s/seg/%04d.mp4' % (O, rest[i][1]))
open(O + '/jobs.txt', 'w').write('\n'.join('%d-%d' % (a, b) for _, a, b, _ in shots) + '\n'); print(OFF, 'frames less; encode', len(shots), 'shots, keep', len(keep), '| missing pngs:', miss); print(' '.join(w[0] for w in new[:24]), '…')
