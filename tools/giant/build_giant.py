"""
Builds the realistic giant of "The Ogre's Cold" → src/assets/giant_data.js (+ src/scene/giant_shape.js).

Source data (all CC0 assets of the MakeHuman project, fetched from package registries, not committed):
  pip download --no-deps makehuman==1.3.2 -d SRC/pip          (targets.npz: morph targets)
  npm pack makehuman-data@0.0.2 && tar xzf … -C SRC/x         (base mesh + rig, skin / eye textures, proxies)
usage: python3 -I tools/giant/build_giant.py SRC
Needs numpy, scipy, Pillow. The character itself (shape, hair, colours, clothes) is our own.
"""
import base64, glob, io, json, os, sys, zipfile
import numpy as np
from scipy import sparse
from PIL import Image, ImageDraw, ImageFilter

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src')
DATA = SRC + '/x/package/public/data'
rng = np.random.default_rng(7)

# ────────────────────────────── load ──────────────────────────────
d = json.load(open(DATA + '/models/human_full_size.json'))
V = np.array(d['vertices'], np.float64).reshape(-1, 3)
UV = np.array(d['uvs'][0], np.float64).reshape(-1, 2)
F, FU, FM = [], [], []
f, i, nl = d['faces'], 0, len(d['uvs'])
while i < len(f):
    t = f[i]; i += 1; n = 4 if t & 1 else 3
    v = f[i:i + n]; i += n; m = u = None
    if t & 2: m = f[i]; i += 1
    if t & 4: i += nl
    if t & 8:
        for _ in range(nl): u = f[i:i + n]; i += n
    if t & 16: i += 1
    if t & 32: i += n
    if t & 64: i += 1
    if t & 128: i += n
    F.append(v); FU.append(u); FM.append(m)
MATS = [m.get('DbgName') for m in d['materials']]
BONES = d['bones']
NAMES = [b['name'] for b in BONES]
SI = np.array(d['skinIndices']).reshape(-1, 4)
SW = np.array(d['skinWeights'], np.float64).reshape(-1, 4)
JOINTS = d['metadata']['joint_pos_idxs']
_z = zipfile.ZipFile(glob.glob(SRC + '/pip/*.whl')[0])
NPZ = np.load(io.BytesIO(_z.read('makehuman/data/targets.npz')), allow_pickle=False)


def apply(P, name, w=1.0):
    k = 'targets/' + name
    P[NPZ[k + '.index'].astype(np.int64)] += NPZ[k + '.vector'].astype(np.float64) * 1e-3 * w


# ────────────────────────────── the character ──────────────────────────────
# A heavy, strong, middle-aged man with a little ogre in him: broad nose, big pointed ears, heavy jaw.
SHAPE = {
    'macrodetails/caucasian-male-young': 0.45, 'macrodetails/caucasian-male-old': 0.55,
    'macrodetails/universal-male-young-maxmuscle-maxweight': 0.34, 'macrodetails/universal-male-old-averagemuscle-maxweight': 0.5,
    'macrodetails/universal-male-young-maxmuscle-averageweight': 0.16,
    'nose/nose-scale-horiz-incr': 1.15, 'nose/nose-volume-incr': 1.2, 'nose/nose-scale-vert-incr': 0.45, 'nose/nose-point-down': 0.2,
    'nose/nose-scale-depth-incr': 0.5, 'nose/nose-point-width-incr': 0.6,
    'eyebrows/eyebrows-trans-up': 0.2, 'eyes/l-eye-scale-incr': 0.9, 'eyes/r-eye-scale-incr': 0.9, 'cheek/l-cheek-volume-incr': 0.6, 'cheek/r-cheek-volume-incr': 0.6,
    'ears/l-ear-shape-pointed': 0.85, 'ears/r-ear-shape-pointed': 0.85, 'ears/l-ear-scale-incr': 0.75, 'ears/r-ear-scale-incr': 0.75,
    'chin/chin-bones-incr': 0.5, 'chin/chin-prognathism-incr': 0.35, 'chin/chin-width-incr': 0.45,
    'head/head-square': 0.3, 'head/head-fat-incr': 0.35,
    'mouth/mouth-scale-horiz-incr': 0.35, 'mouth/mouth-lowerlip-volume-incr': 0.35,
    'armslegs/l-hand-scale-incr': 0.35, 'armslegs/r-hand-scale-incr': 0.35, 'armslegs/l-foot-scale-incr': 0.2, 'armslegs/r-foot-scale-incr': 0.2,
    'stomach/stomach-pregnant-incr': 0.12,
}


def have(n):
    return 'targets/' + n + '.index' in NPZ


P = V.copy()
for n, w in SHAPE.items():
    if have(n): apply(P, n, w)
    else: print('missing target', n)

X = 'expression/units/caucasian/'
EXPR = {
    'closed': {X + 'eye-left-closure': 1.0, X + 'eye-right-closure': 1.0},
    'mouth': {X + 'mouth-open': 1.0},
    'smile': {X + 'mouth-corner-puller': 0.75, X + 'mouth-elevation': 0.25, X + 'eye-left-slit': 0.25, X + 'eye-right-slit': 0.25},
    'sad': {X + 'mouth-depression': 0.7, X + 'eyebrows-left-inner-up': 0.8, X + 'eyebrows-right-inner-up': 0.8},
    'scrunch': {X + 'nose-compression': 0.9, X + 'eyebrows-left-down': 0.8, X + 'eyebrows-right-down': 0.8, X + 'mouth-upward-retraction': 0.5},
    'wide': {X + 'eye-left-opened-up': 1.0, X + 'eye-right-opened-up': 1.0, X + 'eyebrows-left-up': 0.9, X + 'eyebrows-right-up': 0.9},
    'breath': {'stomach/stomach-pregnant-incr': 0.16, 'torso/torso-muscle-pectoral-incr': 0.45},
}
MORPH = {}
for k, ts in EXPR.items():
    Q = P.copy()
    for n, w in ts.items():
        if have(n): apply(Q, n, w)
        else: print('missing target', n)
    MORPH[k] = Q - P

# ────────────────────────────── body mesh + Catmull-Clark ──────────────────────────────
body_f = [(f_, u) for f_, u, m in zip(F, FU, FM) if MATS[m] == 'body']
ids = sorted({v for f_, _ in body_f for v in f_})
remap = {v: i for i, v in enumerate(ids)}
faces = [[remap[v] for v in f_] for f_, _ in body_f]
fuv = [u for _, u in body_f]
nv = len(ids)


def catmull(faces, nv):
    """sparse operator S (new verts × old verts) and the new quads; vertex order: old, edge, face"""
    edges, ef = {}, []
    fe = []
    for fi, fc in enumerate(faces):
        row = []
        for a, b in zip(fc, fc[1:] + fc[:1]):
            key = (min(a, b), max(a, b))
            if key not in edges: edges[key] = len(ef); ef.append([])
            e = edges[key]; ef[e].append(fi); row.append(e)
        fe.append(row)
    ne, nf = len(ef), len(faces)
    ev = np.array(list(edges.keys()))
    Fm = sparse.lil_matrix((nf, nv))
    for fi, fc in enumerate(faces):
        for v in fc: Fm[fi, v] += 1.0 / len(fc)
    Fm = Fm.tocsr()
    rows, cols, vals = [], [], []
    bnd_nb = [[] for _ in range(nv)]
    Em = sparse.lil_matrix((ne, nv))
    for e, (a, b) in enumerate(ev):
        if len(ef[e]) == 2:
            Em[e, a] += 0.25; Em[e, b] += 0.25
            for fi in ef[e]:
                for v in faces[fi]: Em[e, v] += 0.25 / len(faces[fi])
        else:
            Em[e, a] += 0.5; Em[e, b] += 0.5
            bnd_nb[a].append(b); bnd_nb[b].append(a)
    Em = Em.tocsr()
    vfaces = [[] for _ in range(nv)]; vedges = [[] for _ in range(nv)]
    for fi, fc in enumerate(faces):
        for v in fc: vfaces[v].append(fi)
    for e, (a, b) in enumerate(ev): vedges[a].append(e); vedges[b].append(e)
    Vm = sparse.lil_matrix((nv, nv))
    FmL = Fm.tolil()
    for v in range(nv):
        if bnd_nb[v]:
            nb = bnd_nb[v]
            Vm[v, v] += 0.75
            for u in nb: Vm[v, u] += 0.25 / len(nb)
            continue
        n = len(vedges[v])
        if n == 0: Vm[v, v] = 1; continue
        for fi in vfaces[v]:
            for u in faces[fi]: Vm[v, u] += (1.0 / len(faces[fi])) / (len(vfaces[v]) * n)
        for e in vedges[v]:
            a, b = ev[e]
            Vm[v, a] += 0.5 * 2.0 / (n * n); Vm[v, b] += 0.5 * 2.0 / (n * n)
        Vm[v, v] += (n - 3.0) / n
    S = sparse.vstack([Vm.tocsr(), Em, Fm]).tocsr()
    quads, corner = [], []
    for fi, fc in enumerate(faces):
        k = len(fc)
        for j in range(k):
            quads.append([fc[j], nv + fe[fi][j], nv + ne + fi, nv + fe[fi][j - 1]])
            corner.append((fi, j))
    return S, quads, corner


print('subdividing', nv, 'verts…')
S, quads, corner = catmull(faces, nv)
idx = np.array(ids)
pos = S @ P[idx]
morph = {k: S @ v[idx] for k, v in MORPH.items()}

# weights: dense over the rig's joints, then top four
W = sparse.lil_matrix((len(V), len(BONES)))
for v in ids:
    for k in range(4):
        if SW[v, k] > 0: W[v, SI[v, k]] += SW[v, k]
W = (S @ W.tocsr()[idx]).toarray()

# UV per corner (linear inside each old face) → render vertices split at seams
ruv = {}
render_v, render_uv, tris = [], [], []
for q, (fi, j) in zip(quads, corner):
    u = fuv[fi]; k = len(u)
    p = UV[u]
    uvs = [p[j], (p[j] + p[(j + 1) % k]) / 2, p.mean(0), (p[j] + p[j - 1]) / 2]
    out = []
    for vid, t in zip(q, uvs):
        key = (vid, round(float(t[0]), 4), round(float(t[1]), 4))
        if key not in ruv: ruv[key] = len(render_v); render_v.append(vid); render_uv.append(t)
        out.append(ruv[key])
    tris += [[out[0], out[1], out[2]], [out[0], out[2], out[3]]]
render_v = np.array(render_v); render_uv = np.array(render_uv); tris = np.array(tris)
assert len(render_v) < 65536, len(render_v)


def normals(p, tri_v):
    n = np.zeros_like(p)
    a, b, c = p[tri_v[:, 0]], p[tri_v[:, 1]], p[tri_v[:, 2]]
    fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(n, tri_v[:, k], fn)
    return n / np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None]


tri_sub = render_v[tris]
NRM = normals(pos, tri_sub)
print('subdivided', len(pos), 'render verts', len(render_v), 'tris', len(tris))

# ────────────────────────────── joints ──────────────────────────────
def jpos(name):
    return P[JOINTS[name]].mean(0)


def parent_joint(i):
    p = BONES[i]['parent']
    while p >= 0 and not NAMES[p].endswith('____head'): p = BONES[p]['parent']
    return p


used = set(int(k) for k in np.nonzero(W.max(0) > 0.001)[0])
for i in list(used):
    p = parent_joint(i)
    while p >= 0: used.add(p); p = parent_joint(p)
used = sorted(used)
jmap = {b: n for n, b in enumerate(used)}
joints = []
for b in used:
    nm = NAMES[b]
    p = parent_joint(b)
    joints.append({'name': nm.replace('____head', ''), 'parent': jmap[p] if p >= 0 else -1, 'pos': [round(float(c), 4) for c in jpos(nm)]})
print('joints', len(joints))


def top4(Wd):
    Wj = Wd[:, used]
    order = np.argsort(-Wj, axis=1)[:, :4]
    w = np.take_along_axis(Wj, order, 1)
    w = w / np.maximum(1e-9, w.sum(1))[:, None]
    q = np.round(w * 255).astype(np.int64)
    q[:, 0] += 255 - q.sum(1)
    return order.astype(np.uint8), q.astype(np.uint8)


skin_i, skin_w = top4(W)

# ────────────────────────────── landmarks (rest pose) ──────────────────────────────
EYE_L, EYE_R = jpos('eye.L____head'), jpos('eye.R____head')
eye_y, eye_z = EYE_L[1], EYE_L[2]
jname = {j['name']: i for i, j in enumerate(joints)}
face_front = (np.abs(pos[:, 0]) < 0.06) & (pos[:, 1] > eye_y - 0.9) & (pos[:, 1] < eye_y - 0.1)
tip = pos[face_front][np.argmax(pos[face_front][:, 2])]
print('eyes', EYE_L, 'nose tip', tip)


def wsum(names):
    cols = [used[jname[n]] for n in names if n in jname]
    return W[:, cols].sum(1)


arm_w = wsum([n for n in jname if n.split('.')[0] in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist') or n.startswith(('finger', 'metacarpal'))])
head_w = wsum([n for n in jname if n.startswith(('head', 'jaw', 'eye', 'orbicularis', 'oris', 'levator', 'risorius', 'special', 'temporalis', 'oculi', 'tongue'))])

# ────────────────────────────── skin texture ──────────────────────────────
base = Image.open(DATA + '/skins/middleage_caucasian_male/textures/middleage_lightskinned_male_diffuse.png').convert('RGB')
T = 2048
tex = np.asarray(base.resize((T, T), Image.LANCZOS), np.float64) / 255
# remove the printed licence strip at the right edge
tex[int(T * 0.73):, int(T * 0.965):] = tex[10, 10]


def noise(scale, seed):
    g = np.random.default_rng(seed).random((T // scale + 2, T // scale + 2))
    return np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((T, T), Image.BICUBIC), np.float64) / 255 - 0.5


# a painted character skin: keep only the soft colour zones of the source (lips, folds), drop every photographic detail
soft = np.asarray(Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(7)), np.float64) / 255
FLAT = np.array([0.86, 0.60, 0.44])
redness = np.clip((soft[..., 0] - soft[..., 1] - 0.22) * 4.0, 0, 1)                      # lips stay rosy
light = soft @ np.array([0.3, 0.59, 0.11])
tex = FLAT * (0.93 + 0.14 * np.clip((light - 0.55) * 2.0, -0.6, 0.6) + noise(96, 1) * 0.05)[..., None]
tex = tex * (1 - redness[..., None]) + np.array([0.78, 0.36, 0.30]) * redness[..., None]
im = Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8))
src_lum = soft @ np.array([0.3, 0.59, 0.11])                                              # still used to find the hairline
uvpx = np.stack([render_uv[:, 0] * T, (1 - render_uv[:, 1]) * T], 1)
rp = pos[render_v]
buf = io.BytesIO(); im.save(buf, 'JPEG', quality=90)
skin_jpg = buf.getvalue()


def sample(uv):
    x = np.clip((uv[:, 0] * T).astype(int), 0, T - 1); y = np.clip(((1 - uv[:, 1]) * T).astype(int), 0, T - 1)
    return src_lum[y, x]


# per-vertex tint: lips, nose, cheeks, ears, knuckles, knees get blood under the skin
def near(p, c, r):
    return np.clip(1 - np.linalg.norm(p - c, axis=1) / r, 0, 1)


tint = np.ones((len(render_v), 3))
cheeks = near(rp, tip + np.array([0.42, -0.05, -0.35]), 0.42) + near(rp, tip + np.array([-0.42, -0.05, -0.35]), 0.42)
nose_w = np.clip(near(rp, tip + np.array([0, 0.02, -0.08]), 0.42) * 1.7, 0, 1) * (head_w[render_v] > 0.5)
ears = near(rp, np.array([0.93, eye_y - 0.2, eye_z - 1.0]), 0.55) + near(rp, np.array([-0.93, eye_y - 0.2, eye_z - 1.0]), 0.55)
red = np.clip(cheeks * 0.6 + nose_w * 0.45 + ears * 0.5, 0, 1)
tint[:, 1] -= red * 0.17; tint[:, 2] -= red * 0.14
# lids and the socket stay a touch darker so the eyes read from far away
for c in (EYE_L, EYE_R):
    s_ = near(rp, c + np.array([0, 0.08, 0.25]), 0.36)
    tint *= (1 - s_ * 0.14)[:, None]

# ────────────────────────────── hair ──────────────────────────────
# roots are sampled on triangles; each strand keeps the skin weights and morph of its root
a, b, c = tri_sub[:, 0], tri_sub[:, 1], tri_sub[:, 2]
area = 0.5 * np.linalg.norm(np.cross(pos[b] - pos[a], pos[c] - pos[a]), axis=1)
cent = (pos[a] + pos[b] + pos[c]) / 3
cuv = (render_uv[tris[:, 0]] + render_uv[tris[:, 1]] + render_uv[tris[:, 2]]) / 3
col = sample(cuv)
hw = (head_w[a] + head_w[b] + head_w[c]) / 3
cn = (NRM[a] + NRM[b] + NRM[c]) / 3
bright = col
x_, y_, z_ = cent[:, 0], cent[:, 1], cent[:, 2]
ear_z = eye_z - 1.0
scalp = (hw > 0.6) & (((bright < 0.56) & (y_ > eye_y - 0.2)) | ((y_ > eye_y + 0.95) & (z_ < eye_z - 0.05)) | ((z_ < ear_z - 0.35) & (y_ > eye_y - 0.5)))
scalp &= ~((np.abs(x_) > 0.72) & (y_ < eye_y + 0.25) & (y_ > eye_y - 0.75) & (z_ > ear_z - 0.35))      # not on the ears
scalp &= ~((z_ > eye_z - 0.5) & (y_ < eye_y + 0.72))                                                  # clean forehead and face
brow = (hw > 0.6) & (z_ > eye_z) & (np.abs(np.abs(x_) - 0.36) < 0.30) & (y_ > eye_y + 0.19 + 0.05 * np.abs(np.abs(x_) - 0.36)) & (y_ < eye_y + 0.37)
mouth_y = tip[1] - 0.42
lips = (np.abs(x_) < 0.42) & (np.abs(y_ - mouth_y) < 0.17) & (z_ > tip[2] - 0.65)
beard = (hw > 0.5) & (y_ < tip[1] - 0.45) & (y_ > tip[1] - 1.75) & (z_ > ear_z - 0.05) & ~lips & (cn[:, 1] < 0.75)
side = (hw > 0.5) & (np.abs(x_) > 0.55) & (y_ < eye_y - 0.3) & (y_ >= tip[1] - 0.5) & (z_ > ear_z - 0.05) & (z_ < eye_z - 0.45)
stache = (hw > 0.5) & (np.abs(x_) < 0.46) & (y_ < tip[1] - 0.12) & (y_ > mouth_y + 0.13) & (z_ > tip[2] - 0.6)
chest = (y_ > 2.6) & (y_ < 4.9) & (z_ > 0.6) & (np.abs(x_) < 1.5) & (cn[:, 2] > 0.6) & (hw < 0.2)
forearm = ((arm_w[a] + arm_w[b] + arm_w[c]) / 3 > 0.9) & (y_ < 3.6) & (y_ > 2.2) & (cn[:, 2] > 0.2)


def pick(mask, count):
    w = area * mask
    if w.sum() == 0: return np.zeros(0, int)
    return rng.choice(len(area), count, p=w / w.sum())


def roots(tri_ids):
    r = rng.random((len(tri_ids), 2)); s = np.sqrt(r[:, 0])
    bc = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
    va, vb, vc = a[tri_ids], b[tri_ids], c[tri_ids]
    p = pos[va] * bc[:, :1] + pos[vb] * bc[:, 1:2] + pos[vc] * bc[:, 2:]
    n = NRM[va] * bc[:, :1] + NRM[vb] * bc[:, 1:2] + NRM[vc] * bc[:, 2:]
    n /= np.linalg.norm(n, axis=1)[:, None]
    near_v = np.where(bc[:, 0] >= bc[:, 1:].max(1), va, np.where(bc[:, 1] >= bc[:, 2], vb, vc))
    return p, n, near_v


SEG = 4
hair_pos, hair_col, hair_root = [], [], []
GINGER = np.array([[0.48, 0.17, 0.035], [0.58, 0.22, 0.05], [0.38, 0.12, 0.03], [0.66, 0.29, 0.07], [0.52, 0.19, 0.04]])


def strands(mask, count, length, width, flow, lift, curl, turns, droop, tone=1.0):
    ids_ = pick(mask, count)
    if not len(ids_): return
    p, n, nv_ = roots(ids_)
    for k in range(len(ids_)):
        L = length * rng.uniform(0.65, 1.3)
        fl = np.array(flow(p[k]), float)
        fl -= n[k] * fl.dot(n[k]); fl /= max(1e-6, np.linalg.norm(fl))
        d0 = fl * (1 - lift) + n[k] * lift + rng.normal(0, 0.16, 3); d0 /= np.linalg.norm(d0)
        u = np.cross(d0, n[k]); u /= max(1e-6, np.linalg.norm(u)); v = np.cross(u, d0)
        ph = rng.uniform(0, 6.28)
        pts = []
        for s in range(SEG + 1):
            t = s / SEG
            off = (u * np.cos(ph + t * turns * 6.28) + v * np.sin(ph + t * turns * 6.28) - u * np.cos(ph) - v * np.sin(ph)) * curl * L * 0.5
            q = p[k] + d0 * L * t + off - np.array([0, droop * L * t * t, 0]) - n[k] * droop * 0.2 * L * t * t
            # never back inside the skin
            h = (q - p[k]).dot(n[k])
            if h < 0.015 * s: q = q + n[k] * (0.015 * s - h)
            pts.append(q)
        side_ = np.cross(d0, n[k]); side_ /= max(1e-6, np.linalg.norm(side_))
        for s in range(SEG + 1):
            wdt = width * (1 - 0.85 * s / SEG)
            hair_pos.append(pts[s] - side_ * wdt); hair_pos.append(pts[s] + side_ * wdt)
        g = GINGER[rng.integers(len(GINGER))] * rng.uniform(0.85, 1.12) * tone
        hair_col.append(np.clip(g, 0, 1)); hair_root.append(nv_[k])


# smoothing operator over the skin (neighbour average), to round off the outline of every hair volume
_e = np.concatenate([tri_sub[:, [0, 1]], tri_sub[:, [1, 2]], tri_sub[:, [2, 0]]])
_A = sparse.coo_matrix((np.ones(len(_e) * 2), (np.concatenate([_e[:, 0], _e[:, 1]]), np.concatenate([_e[:, 1], _e[:, 0]]))), shape=(len(pos), len(pos))).tocsr()
_A.data[:] = 1.0
_D = sparse.diags(1.0 / np.maximum(1, np.asarray(_A.sum(1)).ravel()))
SMOOTH = _D @ _A


def shell(mask, thick, tone, streak, iters=28):
    """a solid, rounded tuft volume over a region of the skin, feathering to nothing at its edge"""
    memb = np.zeros(len(pos))
    memb[np.unique(tri_sub[mask])] = 1.0
    for _ in range(iters):
        memb = 0.5 * memb + 0.5 * (SMOOTH @ memb)
    tris_ = tri_sub[memb[tri_sub].max(1) > 0.3]
    vs = np.unique(tris_)
    m = -np.ones(len(pos), int); m[vs] = np.arange(len(vs))
    p = pos[vs]; n = NRM[vs]
    e = np.clip((memb[vs] - 0.36) / 0.3, 0, 1); e = np.sin(e * np.pi / 2)
    wob = 1 + 0.16 * np.sin(p[:, 0] * streak[0] + p[:, 1] * streak[1]) * np.sin(p[:, 2] * streak[2] + p[:, 0] * streak[0] * 0.6)
    q = p + n * (-0.035 + (thick * wob + 0.047) * e)[:, None]
    base = np.array([0.50, 0.17, 0.035]) * tone
    c = base * (1 + 0.22 * np.sin(p[:, 0] * streak[0] * 2.3 + p[:, 1] * streak[1] * 1.7 + p[:, 2] * streak[2]))[:, None]
    shells.append((q, m[tris_], np.clip(c, 0, 1), vs))


shells = []
shell(scalp, 0.16, 0.95, (11, 5, 8))
shell(beard | side, 0.12, 1.0, (15, 8, 11))
shell(stache, 0.06, 1.08, (20, 8, 11), 10)
shell(brow, 0.07, 0.75, (24, 10, 12), 8)
# a few chunky locks on top so the volumes read as hair, not clay
strands(scalp, 1500, 0.46, 0.038, lambda q: (q[0] * 0.5 + 0.22, -0.35, -1.0), 0.34, 0.2, 1.1, 0.25, 1.08)
strands(beard, 2600, 0.19, 0.02, lambda q: (q[0] * 0.3, -1.0, 0.1), 0.34, 0.24, 1.2, 0.05)
strands(side, 300, 0.14, 0.018, lambda q: (0, -1.0, 0.05), 0.3, 0.2, 1.0, 0.05)
strands(stache, 260, 0.17, 0.018, lambda q: (np.sign(q[0]) * 1.0, -0.6, 0.0), 0.12, 0.08, 0.7, 0.15, 1.05)
strands(brow, 420, 0.13, 0.018, lambda q: (np.sign(q[0]) * 1.0, 0.25, 0.0), 0.16, 0.06, 0.5, 0.08, 0.85)
s_pos = np.concatenate([q for q, *_ in shells]); s_col = np.concatenate([c for _, _, c, _ in shells]); s_vs = np.concatenate([v for *_, v in shells])
off = 0; s_tri = []
for q, t, c, v in shells: s_tri.append(t + off); off += len(q)
s_tri = np.concatenate(s_tri)
print('hair shells', len(s_pos))
hair_pos = np.array(hair_pos); hair_col = np.array(hair_col); hair_root = np.array(hair_root)
print('strands', len(hair_root), 'hair verts', len(hair_pos))

# ────────────────────────────── trousers ──────────────────────────────
waist_y, knee_y = jpos('spine05____head')[1] + 0.55, jpos('lowerleg01.L____head')[1] + 0.35
legs = (pos[:, 1] < waist_y) & (pos[:, 1] > knee_y) & (arm_w < 0.15)
keep = legs[tri_sub].all(1)
tv = np.unique(tri_sub[keep])
tmap = -np.ones(len(pos), int); tmap[tv] = np.arange(len(tv))
baggy = 0.075 + 0.05 * np.clip((waist_y - 0.6 - pos[tv, 1]) / 3, 0, 1) + 0.02 * np.sin(pos[tv, 1] * 9 + pos[tv, 0] * 4)
cloth_p = pos[tv] + NRM[tv] * baggy[:, None]
cloth_t = tmap[tri_sub[keep]]
cloth_col = np.tile(np.array([0.115, 0.235, 0.29]), (len(tv), 1)) * (1 + rng.normal(0, 0.035, len(tv)))[:, None]
for cx, cy, r, colr in [(1.1, -2.2, 0.42, (0.50, 0.33, 0.13)), (-0.8, -0.4, 0.36, (0.34, 0.14, 0.10)), (-1.6, -2.9, 0.3, (0.40, 0.36, 0.20))]:
    m = (np.abs(pos[tv, 0] - cx) < r) & (np.abs(pos[tv, 1] - cy) < r) & (NRM[tv, 2] > 0.2)
    cloth_col[m] = colr
belt = pos[tv, 1] > waist_y - 0.38
cloth_p[belt] += NRM[tv[belt]] * 0.07
cloth_col[belt] = (0.33, 0.19, 0.09)
hem = pos[tv, 1] < knee_y + 0.22
cloth_p[hem] += NRM[tv[hem]] * 0.035
cloth_col[hem] *= 0.72

# ────────────────────────────── proxies: eyes, lashes, teeth ──────────────────────────────
def proxy(path, Pbody, morphed=None):
    q = json.load(open(DATA + '/proxies/' + path))
    ref = np.array(q['ref_vIdxs']); ww = np.array(q['weights']); off = np.array(q['offsets'])
    def fit(Pb): return (Pb[ref] * ww[:, :, None]).sum(1) + off
    Pq = fit(Pbody)
    fcs, fus = [], []
    f2, i2, nl2 = q['faces'], 0, len(q['uvs'])
    while i2 < len(f2):
        t = f2[i2]; i2 += 1; n = 4 if t & 1 else 3
        v = f2[i2:i2 + n]; i2 += n; u = None
        if t & 2: i2 += 1
        if t & 4: i2 += nl2
        if t & 8:
            for _ in range(nl2): u = f2[i2:i2 + n]; i2 += n
        if t & 16: i2 += 1
        if t & 32: i2 += n
        if t & 64: i2 += 1
        if t & 128: i2 += n
        fcs.append(v); fus.append(u)
    uvq = np.array(q['uvs'][0]).reshape(-1, 2)
    verts = np.array(q['vertices']).reshape(-1, 3)
    if len(verts) != len(ref):      # the exporter triplicates fitting rows for some proxies
        Pq = Pq[:len(verts)]
    m = {}; op, ou, ot, src = [], [], [], []
    for v, u in zip(fcs, fus):
        out = []
        for vi, ti in zip(v, u):
            key = (vi, ti)
            if key not in m: m[key] = len(op); op.append(Pq[vi]); ou.append(uvq[ti]); src.append(vi)
            out.append(m[key])
        for k in range(1, len(out) - 1): ot.append([out[0], out[k], out[k + 1]])
    res = {'pos': np.array(op), 'uv': np.array(ou), 'tri': np.array(ot), 'src': np.array(src), 'fit': fit}
    if morphed:
        res['morph'] = {k: (fit(Pbody + dv) - fit(Pbody))[res['src']] for k, dv in morphed.items()}
    return res


eyes = proxy('eyes/HighPolyEyes/HighPolyEyes.json', P)
lashes = proxy('eyelashes/eyelashes02/eyelashes02.json', P, {k: MORPH[k] for k in ('closed', 'wide')})
teeth = proxy('teeth/Teeth_Base/Teeth_Base.json', P, {'mouth': MORPH['mouth']})
print('eyes', eyes['pos'].min(0), eyes['pos'].max(0))

# ────────────────────────────── export ──────────────────────────────
Q = 1000.0


def b64(arr): return base64.b64encode(np.ascontiguousarray(arr).tobytes()).decode()


def qpos(p): return b64(np.clip(np.round(p * Q), -32767, 32767).astype('<i2'))


def png(path, size):
    im_ = Image.open(path).convert('RGBA').resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im_.save(b, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()


def sparse_morph(delta, mask_eps=0.002):
    m = np.nonzero(np.abs(delta).max(1) > mask_eps)[0]
    return {'i': b64(m.astype('<u4')), 'd': qpos(delta[m]), 'n': len(m)}


hair_morph = {k: sparse_morph(morph[k][hair_root]) for k in ('closed', 'mouth', 'smile', 'sad', 'scrunch', 'wide', 'breath')}
data = {
    'unit': Q, 'joints': joints,
    'body': {
        'pos': qpos(pos[render_v]), 'nrm': b64(np.round(NRM[render_v] * 127).astype(np.int8)),
        'uv': b64(np.round(np.clip(render_uv, 0, 1) * 65535).astype('<u2')), 'idx': b64(tris.astype('<u2')),
        'si': b64(skin_i[render_v]), 'sw': b64(skin_w[render_v]),
        'tint': b64(np.round(np.clip(tint, 0, 1) * 255).astype(np.uint8)), 'nose': b64(np.round(nose_w * 255).astype(np.uint8)),
        'morph': {k: sparse_morph(v[render_v]) for k, v in morph.items()},
    },
    'shell': {'pos': qpos(s_pos), 'idx': b64(s_tri.astype('<u2')), 'col': b64(np.round(s_col * 255).astype(np.uint8)),
              'si': b64(skin_i[s_vs]), 'sw': b64(skin_w[s_vs]), 'morph': {k: sparse_morph(morph[k][s_vs]) for k in ('closed', 'mouth', 'smile', 'sad', 'scrunch', 'wide', 'breath')}},
    'hair': {'seg': SEG, 'n': len(hair_root), 'pos': qpos(hair_pos), 'col': b64(np.round(hair_col * 255).astype(np.uint8)),
             'si': b64(skin_i[hair_root]), 'sw': b64(skin_w[hair_root]), 'morph': hair_morph},
    'cloth': {'pos': qpos(cloth_p), 'idx': b64(cloth_t.astype('<u2')), 'col': b64(np.round(np.clip(cloth_col, 0, 1) * 255).astype(np.uint8)),
              'si': b64(skin_i[tv]), 'sw': b64(skin_w[tv]), 'morph': {'breath': sparse_morph(morph['breath'][tv])}},
}
for name, pr, tex_path, size in [('eyes', eyes, '/proxies/eyes/HighPolyEyes/textures/green_eye.png', 512),
                                 ('lashes', lashes, '/proxies/eyelashes/eyelashes02/textures/eyelashes02.png', 256),
                                 ('teeth', teeth, '/proxies/teeth/Teeth_Base/textures/teeth.png', 256)]:
    data[name] = {'pos': qpos(pr['pos']), 'uv': b64(np.round(np.clip(pr['uv'], 0, 1) * 65535).astype('<u2')), 'idx': b64(pr['tri'].astype('<u2')),
                  'map': png(DATA + tex_path, size), 'morph': {k: sparse_morph(v) for k, v in pr.get('morph', {}).items()}}
data['skin'] = 'data:image/jpeg;base64,' + base64.b64encode(skin_jpg).decode()

os.makedirs(OUT + '/assets', exist_ok=True)
with open(OUT + '/assets/giant_data.js', 'w') as fh:
    fh.write('// generated by tools/giant/build_giant.py from MakeHuman CC0 assets — do not edit\nexport const GIANT = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('giant_data.js', os.path.getsize(OUT + '/assets/giant_data.js') // 1024, 'KiB')
np.savez(SRC + '/posed.npz', pos=pos, nrm=NRM, tri=tri_sub, W=W[:, used], joints=np.array([j['pos'] for j in joints]),
         parents=np.array([j['parent'] for j in joints]), names=np.array([j['name'] for j in joints]),
         tip=tip, eye=EYE_L, cloth=cloth_p, ctri=cloth_t, cw=W[tv][:, used])
