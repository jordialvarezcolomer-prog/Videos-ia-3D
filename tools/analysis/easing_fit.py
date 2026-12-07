"""Fit the normalised camera-progress curve of every shot against easing families.

Progress p(t) = cumulative camera displacement / total, t in [0,1].
Reports the average curve and which easing minimises RMS error.
Usage: python3 -I easing_fit.py v1.json v2.json ...
"""
import sys, json
import numpy as np

E = {
 "linear":      lambda t: t,
 "sineInOut":   lambda t: 0.5 - 0.5*np.cos(np.pi*t),
 "quadInOut":   lambda t: np.where(t<.5, 2*t*t, 1-(-2*t+2)**2/2),
 "cubicInOut":  lambda t: np.where(t<.5, 4*t**3, 1-(-2*t+2)**3/2),
 "smoothstep":  lambda t: t*t*(3-2*t),
 "smootherstep":lambda t: t**3*(t*(6*t-15)+10),
 "quadOut":     lambda t: 1-(1-t)**2,
}
G = np.linspace(0, 1, 41)
curves = []
for fn in sys.argv[1:]:
    d = json.load(open(fn)); fr = d["frames"]; cuts = d["cuts"] + [len(fr)]
    for k in range(len(cuts)-1):
        seg = fr[cuts[k]+1:cuts[k+1]]
        if len(seg) < 25: continue
        ls = np.array([np.log(r["scale"]) for r in seg])
        sp = np.sqrt(np.array([r["tx"] for r in seg])**2 + np.array([r["ty"] for r in seg])**2 + (ls*256)**2)
        sp = sp[1:-1]  # drop boundary frames (cut contamination)
        if sp.sum() < 8: continue
        # robust: clip spikes
        sp = np.minimum(sp, np.percentile(sp, 95)*1.5)
        c = np.concatenate([[0], np.cumsum(sp)]); c /= c[-1]
        t = np.linspace(0, 1, len(c))
        curves.append(np.interp(G, t, c))
C = np.array(curves); avg = C.mean(0)
print("shots used:", len(C))
for name, f in E.items():
    per = np.sqrt(((C - f(G))**2).mean(1))
    print(f"{name:<13} rms(avg)={np.sqrt(((avg-f(G))**2).mean()):.4f}  median per-shot={np.median(per):.4f}  best-for={sum(np.argmin([np.sqrt(((c-g(G))**2).mean()) for g in E.values()])==list(E).index(name) for c in C)}")
print("avg curve @0,.1..1:", np.round(avg[::4], 3).tolist())
vel = np.gradient(avg, G)
print("avg velocity @0,.1..1:", np.round(vel[::4], 2).tolist())
