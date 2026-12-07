"""Summarise per-shot camera motion from frame_analysis.py output.

For each shot: duration, total zoom (log-scale sum), total pan (px at 288x512),
total roll, the velocity-profile shape and the local-animation energy.
Velocity profile: mean |v| in first 20% / middle 60% / last 20% of the shot.
  ~1.0/1.0  -> constant speed (linear interpolation)
  <0.6 at ends -> eased (ease-in-out)
Usage: python3 -I shot_report.py v.json
"""
import sys, json
import numpy as np

d = json.load(open(sys.argv[1]))
fps, fr, cuts = d["fps"], d["frames"], d["cuts"] + [len(d["frames"])]
print(f"{'#':>2} {'start':>6} {'dur':>5} {'zoom%':>6} {'panX':>6} {'panY':>6} {'roll':>5} {'type':<12} {'prof(in/mid/out)':<16} {'jerk':>5} {'local':>5}")
for k in range(len(cuts)-1):
    a, b = cuts[k]+1, cuts[k+1]
    seg = fr[a:b]
    if len(seg) < 4: continue
    ls = np.array([np.log(max(r["scale"], 1e-3)) for r in seg])
    tx = np.array([r["tx"] for r in seg]); ty = np.array([r["ty"] for r in seg])
    rot = np.array([r["rot"] for r in seg]); res = np.array([r["resid90"] for r in seg])
    zoom = (np.exp(ls.sum())-1)*100
    # dominant motion channel speed (zoom expressed in px of edge displacement)
    sp = np.sqrt(tx**2 + ty**2 + (ls*256)**2)
    n = len(sp); i1, i2 = max(1, int(n*0.2)), max(2, int(n*0.8))
    mid = sp[i1:i2].mean() + 1e-6
    prof = f"{sp[:i1].mean()/mid:.2f}/1/{sp[i2:].mean()/mid:.2f}"
    acc = np.diff(sp); jerk = np.abs(np.diff(acc)).mean()/mid if n > 3 else 0
    typ = []
    if abs(zoom) > 3: typ.append("push" if zoom > 0 else "pull")
    if abs(tx.sum()) > 15: typ.append("panX")
    if abs(ty.sum()) > 15: typ.append("panY")
    if abs(rot.sum()) > 1.5: typ.append("roll")
    print(f"{k:>2} {seg[0]['t']:>6.2f} {len(seg)/fps:>5.2f} {zoom:>6.1f} {tx.sum():>6.0f} {ty.sum():>6.0f} {rot.sum():>5.1f} {'+'.join(typ) or 'static':<12} {prof:<16} {jerk:>5.2f} {np.median(res):>5.2f}")
