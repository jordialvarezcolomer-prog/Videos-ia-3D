"""Narration first: from the recorded voice to the cuts of the film, before anything is rendered.
usage: python narration.py <voice.mp3> <script.txt> <workdir> [model]      (model: small.en by default, 'small' for Spanish)
       python narration.py heard <film.mp4> <plan.json>                 transcribes the finished film: is every word understood over the music?
script.txt, one line per shot:   S1 | In this town, we live inside a tree
                                 S2 +0.4 | He stopped.        (+0.4: that much more pause before the line)
Writes <workdir>/plan.json {words: [[word, start, end]], shots: [[name, first frame, last frame + 1, first frame]], frames} and voice_cut.raw (48 kHz mono float).
scene.py, finish.py and ../hive/voice.py mix all read that plan. Everything runs on this machine: the voice is never uploaded."""
import sys, os, re, json, difflib, subprocess, numpy as np
FPS, SR = 30, 48000
def read(f, sr): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-map', '0:a', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def script(f):
    L = []
    for l in open(f, encoding='utf8'):
        m = re.match(r'\s*(\w+)\s*(\+[\d.]+)?\s*\|\s*(.+?)\s*$', l)
        if m: L.append((m[1], float(m[2] or 0), m[3].split()))
    return L
norm = lambda s: re.sub(r'[^\w$]', '', s.lower())
def hear(v16, model):
    from faster_whisper import WhisperModel
    seg, _ = WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=4).transcribe(v16, word_timestamps=True, beam_size=5); W = []
    for w in (w for s in seg for w in s.words):
        if W and w.word[0] in ',.' : W[-1][0] += w.word; W[-1][2] = float(w.end)          # "10" ",000"
        else: W.append([w.word.strip(), float(w.start), float(w.end)])
    return W
def align(T, W):
    """script words get the times of the heard words; what was heard differently shares the time of its neighbours"""
    out = [None] * len(T)
    for op, i, j, k, l in difflib.SequenceMatcher(None, [norm(x) for x in T], [norm(w[0]) for w in W], autojunk=False).get_opcodes():
        if op == 'equal' or (op == 'replace' and j - i == l - k):
            for q in range(j - i): out[i + q] = [T[i + q], W[k + q][1], W[k + q][2]]
        elif j > i:
            a = W[k][1] if l > k else (W[k - 1][2] if k else 0.0); b = W[l - 1][2] if l > k else (W[k][1] if k < len(W) else a + .3 * (j - i)); st = (b - a) / (j - i)
            for q in range(j - i): out[i + q] = [T[i + q], a + st * q, a + st * (q + 1)]
        if op != 'equal': print('CHECK  script:', ' '.join(T[i:j]) or '-', '| heard:', ' '.join(w[0] for w in W[k:l]) or '-', '| at %.1f s' % (W[min(k, len(W) - 1)][1]))
    return out
def main(voice, scr, wd, model='small.en'):
    os.makedirs(wd, exist_ok=True); L = script(scr); v = read(voice, SR); T = [w for _, _, ws in L for w in ws]; C = align(T, hear(read(voice, 16000), model)); h = SR // 100
    e = 20 * np.log10(np.sqrt((v[:len(v) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-6); floor = np.percentile(e, 95) - 26
    for i, w in enumerate(C):                                   # the recogniser starts a word inside the pause before it: move to the sound
        k = k0 = int(w[1] * 100)
        if e[k:k + 4].size and e[k:k + 4].max() < floor:
            while k < min(len(e) - 1, int(w[2] * 100) - 8) and e[k] < floor: k += 1
            w[1] = k / 100
    P = []; p = 0; add = 0.0; n = 0; S = []; words = []; f = int(.012 * SR); r = np.linspace(0, 1, f, dtype=np.float32)
    for nm, extra, ws in L:
        t = C[n][1]
        if extra and n:
            a = int(max(C[n - 1][1] + .1, C[n - 1][2] - .1) * 100); b = max(a + 1, int(t * 100)); g = (a + int(np.argmin(np.convolve(e, np.ones(5) / 5, 'same')[a:b]))) / 100; k = int(g * SR); s = v[p:k].copy(); s[-f:] *= r[::-1]; P += [s, np.zeros(int(extra * SR), np.float32)]; p = k; add += extra
        S.append([nm, 0 if not S else round((t + add - .07) * FPS)]); words += [[w[0], w[1] + add, w[2] + add] for w in C[n:n + len(ws)]]; n += len(ws)
    P.append(v[p:]); out = np.concatenate(P); end = round((words[-1][2] + .55) * FPS)
    for a, b in zip(words, words[1:]): a[2] = b[1] if b[1] - a[2] < .2 else min(max(a[2] + .12, a[1] + .16), b[1])
    words[-1][2] += .15; shots = [[nm, a, b, a] for (nm, a), b in zip(S, [s[1] for s in S[1:]] + [end])]
    out.astype(np.float32).tofile(wd + '/voice_cut.raw'); json.dump({'words': [[w, round(a, 3), round(b, 3)] for w, a, b in words], 'shots': shots, 'frames': end}, open(wd + '/plan.json', 'w'))
    for nm, a, b, _ in shots: d = (b - a) / FPS; print('%-5s %6.2f-%6.2f  %.2f s %s  %s' % (nm, a / FPS, b / FPS, d, '<< short' if d < .8 else '<< long: split it or move the camera' if d > 4 else '', ' '.join(w[0] for w in words if a / FPS <= w[1] + .001 < b / FPS)))
    print('total', end, 'frames,', round(end / FPS, 2), 's;', len(words), 'words')
def heard(film, plan, model='small.en'):
    A = [norm(x[0]) for x in json.load(open(plan))['words']]; B = [norm(x[0]) for x in hear(read(film, 16000), model)]; M = difflib.SequenceMatcher(None, A, B, autojunk=False)
    print(sum(b.size for b in M.get_matching_blocks()), 'of', len(A), 'words understood; differences:', [(A[i:j], B[k:l]) for o, i, j, k, l in M.get_opcodes() if o != 'equal'])
if __name__ == '__main__': heard(*sys.argv[2:]) if sys.argv[1] == 'heard' else main(*sys.argv[1:])
