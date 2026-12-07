"""Track a coloured limb (e.g. blue sleeve) by HSV mask inside a crop, frame by frame.
Prints centroid/extent per frame and the dominant oscillation period (cycle length).
Usage: python3 -I limb_track.py video t0 t1 x y w h hmin hmax smin vmin
"""
import sys, cv2, numpy as np
v, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
x, y, w, h = map(int, sys.argv[4:8]); hmin, hmax, smin, vmin = map(int, sys.argv[8:12])
cap = cv2.VideoCapture(v); fps = cap.get(cv2.CAP_PROP_FPS)
cap.set(cv2.CAP_PROP_POS_FRAMES, int(t0*fps))
cx, cy, area = [], [], []
for i in range(int((t1-t0)*fps)):
    ok, f = cap.read()
    if not ok: break
    hsv = cv2.cvtColor(f[y:y+h, x:x+w], cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (hmin, smin, vmin), (hmax, 255, 255))
    ys, xs = np.nonzero(m)
    if len(xs) < 20: cx.append(np.nan); cy.append(np.nan); area.append(0); continue
    cx.append(xs.mean()); cy.append(ys.mean()); area.append(len(xs))
cx, cy, area = map(np.array, (cx, cy, area))
for i in range(len(cx)):
    print(f"{i:3d} t={t0+i/fps:6.3f} cx={cx[i]:6.1f} cy={cy[i]:6.1f} area={area[i]:5d}")
s = np.nan_to_num(area - np.nanmean(area))
s = s - np.convolve(s, np.ones(15)/15, mode="same")  # detrend camera push
F = np.abs(np.fft.rfft(s * np.hanning(len(s)))); fr = np.fft.rfftfreq(len(s), 1/fps)
k = np.argmax(F[2:]) + 2
print(f"dominant period: {1/fr[k]:.3f}s = {fps/fr[k]:.1f} frames")
