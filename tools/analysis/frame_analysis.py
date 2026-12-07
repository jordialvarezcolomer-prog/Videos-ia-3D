"""Frame-by-frame analysis of reference videos.

For every frame it measures:
  * shot cuts (HSV histogram distance)
  * global camera motion between consecutive frames (similarity transform
    estimated from tracked features with RANSAC): tx, ty, scale, rotation
  * residual local motion (character / object animation not explained by camera)
Caption band and watermark regions are masked out.

Usage: python3 -I frame_analysis.py video.mov out.json
"""
import sys, json
import cv2
import numpy as np

def mask_for(h, w):
    m = np.full((h, w), 255, np.uint8)
    m[int(h*0.66):int(h*0.80), :] = 0          # word caption band
    m[int(h*0.20):int(h*0.32), :int(w*0.12)] = 0  # TikTok logo (left)
    m[int(h*0.70):int(h*0.86), int(w*0.82):] = 0  # TikTok logo (right)
    return m

def main(path, out):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    prev, prev_hist = None, None
    rows = []
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok: break
        small = cv2.resize(frame, (288, 512))
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        h, w = gray.shape
        m = mask_for(h, w)
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], m, [32, 32], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        row = {"f": i, "t": round(i / fps, 4)}
        if prev is not None:
            row["hist_d"] = float(cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA))
            pts = cv2.goodFeaturesToTrack(prev, 400, 0.01, 6, mask=m)
            tx = ty = rot = 0.0; sc = 1.0; resid = 0.0; inl = 0
            if pts is not None and len(pts) > 12:
                nxt, st, _ = cv2.calcOpticalFlowPyrLK(prev, gray, pts, None, winSize=(21, 21), maxLevel=3)
                good = st.ravel() == 1
                p0, p1 = pts[good].reshape(-1, 2), nxt[good].reshape(-1, 2)
                if len(p0) > 12:
                    M, inliers = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=1.5)
                    if M is not None:
                        a, b = M[0, 0], M[1, 0]
                        sc = float(np.hypot(a, b)); rot = float(np.degrees(np.arctan2(b, a)))
                        # translation of the frame centre
                        c = np.array([w/2, h/2, 1.0])
                        moved = M @ c
                        tx, ty = float(moved[0]-w/2), float(moved[1]-h/2)
                        pred = (M[:, :2] @ p0.T).T + M[:, 2]
                        err = np.linalg.norm(pred - p1, axis=1)
                        outl = err[inliers.ravel() == 0] if inliers is not None else err
                        inl = int(inliers.sum()) if inliers is not None else 0
                        resid = float(np.percentile(err, 90))
            row.update(tx=tx, ty=ty, scale=sc, rot=rot, resid90=resid, inliers=inl)
        rows.append(row)
        prev, prev_hist = gray, hist
        i += 1
    # cut detection: histogram jump AND tracking collapse
    cuts = [0]
    for r in rows[1:]:
        if r["hist_d"] > 0.32 or (r["hist_d"] > 0.18 and r["inliers"] < 20):
            if r["f"] - cuts[-1] > 6:
                cuts.append(r["f"])
    json.dump({"fps": fps, "frames": rows, "cuts": cuts}, open(out, "w"))
    print(path, "frames", len(rows), "shots", len(cuts))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
