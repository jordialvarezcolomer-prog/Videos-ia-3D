"""Shot 5: the plank plaza. Local frame: x right, y forward (camera at 8.5 s = origin), z up. Placed far from the hive.
Positions were triangulated from the reference (eye height 5.07, horizon at 54 % of the frame, 70° vertical fov)."""
from assets import *
OX = 600.0; SUND = Vector((.50, .62, -.60)).normalized(); SUNROT = tuple(SUND.to_track_quat('-Z', 'Y').to_euler()); O = lambda x, y, z=0: Vector((x + OX, y, z))
CAM = [(8.4, (1.2, -1.0, 5.07), -.7, 70), (8.5, (0, 0, 5.07), 0, 70), (9.2, (-2.6, 7.9, 5.07), 6.5, 70), (10.1, (-10.5, 27, 5.07), 11.4, 70), (10.6, (-14.6, 38, 5.07), 13.5, 70)]
WR = lambda th: np.interp(np.degrees(th), [-20, 20, 49, 69, 80, 88, 120, 170, 200], [66, 70, 75, 85, 94, 105, 112, 112, 112]) + 1.6 * np.sin(np.asarray(th) * 13) + .9 * np.sin(np.asarray(th) * 29 + 1) + .4 * np.sin(np.asarray(th) * 61)
C = (-30.0, 0.0); W = lambda th, d=0: (C[0] + (WR(th) - d) * np.cos(th), C[1] + (WR(th) - d) * np.sin(th))
FEN = [(-14.5, 22), (-16.2, 30), (-17.7, 38.7), (-19.1, 46.4), (-21.6, 54.3), (-29, 63.5), (-38, 68), (-49, 71), (-62, 72)]

def tinted(me, slots, name): m = me.copy(); m.name = name; [m.materials.__setitem__(k, v) for k, v in slots.items()]; return m
def flowerbox(b, y, z, x, w=1.0):
    b.box((x + .14, y, z), (.26, w, .16), 0, b=.02); [b.ball((x + .16 + .05 * (k % 2), y - w / 2 + w * (k + .5) / 7, z + .13), .1, 1 + k % 4, 8, 6) for k in range(7)]
def build(H):
    new = lambda b, n, loc=(0, 0, 0): b.obj('st_' + n, O(*loc)); rnd = random.Random(8); A = np.radians(np.linspace(-20, 200, 520)); Z = np.linspace(-12, 100, 40); b = M([bark('bark_st', 1.0, '#5c2a0a', '#a85a18', '#dc9040', uv=True)])
    P = [np.stack([*W(A), np.full_like(A, z)], 1) for z in Z]; arc = A * 2.4; b.grid(P, 0, True, uv=[[(a, z * .75) for a in arc] for z in Z]); new(b, 'wall')
    # mossy underside of the terrace above
    T = np.radians(np.linspace(30, 175, 150)); low = np.interp(np.degrees(T), [30, 45, 58, 66, 76, 90, 110, 175], [70, 51, 45, 40, 36, 33.5, 36, 40]) + 1.2 * np.sin(T * 19) + .7 * np.sin(T * 43); rows = []
    for f in np.linspace(0, 1, 14): x, y = W(T, -1.5 + 52 * f ** 1.25); rows.append(np.stack([x, y, low + 34 * f ** .75], 1))
    b = M([moss('moss_st', True)]); b.grid(rows, 0, True); new(b, 'moss')
    # floor
    b = M([planks('planks_st', 2.0, ('#a8641a', '#cf8a2c', '#e8ac50'), gap=.05), simple('dlip', '#8a4a18', .6, 0, 0, .3)]); ca, sa = cos(math.radians(32)), sin(math.radians(32)); F = [(-5, -30), (-12, 5), (-13.5, 14)] + [(x - .2, y) for x, y in FEN] + [(-110, 74), (-110, 140), (90, 140), (90, -30)]
    b.add([(x, y, 0) for x, y in F], [tuple(range(len(F)))], 0, False, [(-x * sa + y * ca, x * ca + y * sa) for x, y in F]); b.tube([(x - .4, y, -.5) for x, y in F[:12]], .8, 1, 10); new(b, 'floor')
    b = M([moss('moss_st', True)]); b.lathe([(.001, -9), (90, -9)], 0, 24, c=(-60, 30, 0)); new(b, 'below')
    # fence
    b = M([simple('st_post', '#9a4c16', .55, 0, 0, .2), simple('rope', '#f0d8a0', .7, .06, .16)])
    def dense(L): out = []; [out.extend([tuple(np.array(p) * (1 - s) + np.array(q) * s) for s in (0, .5)]) for p, q in zip(L[:-1], L[1:])]; return out + [L[-1]]
    pts = FEN[:5] + dense(FEN[4:])[1:]
    for x, y in pts: b.tube([(x, y, 0), (x, y, 3.6)], .42, 0, 14); b.ball((x, y, 3.95), .58, 0, 18, 12)
    for p, q in zip(pts[:-1], pts[1:]):
        for z in (1.7, 3.1): b.tube([(p[0] * (1 - s) + q[0] * s, p[1] * (1 - s) + q[1] * s, z - 2.6 * s * (1 - s)) for s in np.linspace(0, 1, 12)], .15, 1, 8)
    new(b, 'fence')
    # houses
    pg, cr, co = plankfix('pl_green', '#9cc890'), plankfix('pl_tower', '#f4e6cc'), plankfix('door_red', '#e8402c', .2); og = plankfix('door_or', '#f0a020', .2); hd = {me.name: me for me in H['houses']}; cream = plankfix('pl_tower2', '#eedcb4'); coral = plankfix('door_co', '#f07a5c', .2)
    for nm, x, y, rz, sc, col, sl in (('h_pear', -28.0, 90, -88, (5.0, 5.0, 4.9), '#ffd22c', {2: co}), ('h_acorn', -17.0, 80, -90, (5.0, 5.0, 5.5), '#16b8ac', {9: cream, 2: coral, 0: simple('acorncap', '#0cb0a2', .5, .10)}), ('h_cottage', 1.0, 69, -122, (6.0, 4.3, 5.8), '#d8143c', {8: pg, 2: og, 6: objcol('capL', 'light')}), ('h_petal', 11.4, 48, -112, (6.6, 6.6, 6.0), '#1f86dc', {1: cr, 2: co})): place(tinted(hd[nm], sl, 'st_m' + nm), O(x, y), math.radians(rz), sc, hexc(col), 'st_' + nm)
    b = M([simple('fbox', '#7a3c14', .7), simple('fb1', '#f04a8a', .5, .05), simple('fb2', '#ffc83c', .5, .05), simple('fb3', '#b06af0', .5, .05), simple('fb4', '#ff8a5a', .5, .05)])
    for y in (.72, -.72): flowerbox(b, y, .75, 1.36, .5)
    o = b.obj('st_box', O(1, 69)); o.rotation_euler = (0, 0, math.radians(-122)); o.scale = (6.0, 4.3, 5.8)
    # big purple mushroom that leaves the frame on the right
    b = M(housemats()); cap(b, 0, 7.2, 6.2, CAP, seg=48); b.lathe([(1.7, -9.5), (1.3, -4), (1.5, .2)], WALL, 24); spots(b, (0, 0, 0), (7.2, 7.2, 6.2), rnd, 14, 10, .9); o = b.obj('st_bigmush', O(12.8, 21, 9.4)); o.color = hexc('#8a3cf0')
    # glowing mushrooms, bushes, crates
    g = dict(zip(('cyan', 'violet', 'orange', 'pink', 'blue'), H['glows']))
    for k, x, y, s in (('cyan', -1.1, 41.5, 2.25), ('pink', -22.0, 72, 2.2), ('orange', -11.5, 67, 2.1), ('violet', -35, 82, 2.2), ('blue', 4.6, 30, 2.5), ('cyan', -2.9, 41, .6), ('cyan', .8, 40.5, .55), ('pink', -21, 70, .9)): place(g[k], O(x, y), rnd.uniform(-2.4, -.8), s, name='st_g_' + k)
    b = M([leafmat('bush', ('#1c7a14', '#3aa424', '#5cc83c')), simple('fb1', '#f04a8a'), simple('crate', '#c0782c', .7, 0, 0, .25), simple('cr_r', '#e8283c', .4, .04)])
    for x, y, r in ((19, 47, 2.6), (20.5, 44, 2.0), (18.5, 42, 1.5), (5, 72, 3.2), (3.4, 69, 2.2)):
        for _ in range(9): b.ball((x + rnd.uniform(-r, r) * .6, y + rnd.uniform(-r, r) * .6, rnd.uniform(.4, 2.6) * r * .7), r * rnd.uniform(.4, .62), 0, 14, 10)
    for x, y, s in ((8.6, 24, 1.0), (.6, 57, .9), (-1.2, 55.5, .8)):
        for k in range(3): [b.box((x + q * 1.4 * s, y, (.35 + .62 * k) * s), (.14, 2.6 * s, .5 * s), 2, b=.03) for q in (-1, 1)]; [b.box((x, y + q * 1.3 * s, (.35 + .62 * k) * s), (2.8 * s, .14, .5 * s), 2, b=.03) for q in (-1, 1)]
        for _ in range(34): b.ball((x + rnd.uniform(-1.1, 1.1) * s, y + rnd.uniform(-1, 1) * s, (1.9 + rnd.uniform(0, .3)) * s), .36 * s, 3, 10, 8)
    new(b, 'dress')
    # little terrace with a blue house, top left
    E = [(9.5 + .8 * sin(3 * t)) * np.array((cos(t), sin(t))) for t in np.linspace(0, 2 * pi, 60, endpoint=False)]; b = M([simple('st_post', '#9a4c16', .55, 0, 0, .2), planks('planks_st'), leafmat('vine_st', ('#2c7a18', '#4aa02a', '#7cc83c')), simple('berryB', '#2aa4e0', .4, .1, .4), simple('berry', '#f0641c', .4, .1, .4), simple('rope', '#f0d8a0', .7, .06, .16), moss('moss_st', True)]); b.tube([(*p, 0) for p in E] + [(*E[0], 0)], .5, 0, 10, False); b.lathe([(9.3, -.1), (6, -2.5), (.01, -5)], 6, 40); b.add([(*p, .2) for p in E], [tuple(range(60))], 0, False); b.tube([(*(p * .97), 1.3) for p in E], .12, 5, 6)
    def lf(p, s, mi=2): d = Matrix.Rotation(rnd.uniform(0, 6.3), 4, 'Z') @ Matrix.Rotation(rnd.uniform(.5, 1.3), 4, 'Y'); X = b.X; b.X = Matrix.Translation(p) @ d; b.ball((s * .55, 0, 0), (s * .55, s * .3, s * .07), mi, 10, 6); b.X = X
    for t, L in ((-.9, 9), (-1.5, 5), (-.35, 7), (-2.0, 8)):
        x, y = 9.6 * cos(t), 9.6 * sin(t); b.tube([(x, y, 0), (x + .2, y, -L / 2), (x, y, -L)], .07, 2, 5)
        for q in np.arange(.6, L, .75): lf((x, y, -q), 1.0)
    for _ in range(70): lf((7 + rnd.uniform(-2.4, 2.4), 1 + rnd.uniform(-2, 2), rnd.uniform(1, 9)), 1.2, rnd.choice((2, 2, 2, 2, 3, 4)))
    new(b, 'shelf', (-27, 47, 36)); place(hd['h_star'], O(-24, 46, 36.3), -1.6, 2.3, hexc('#2f8ae8'), 'st_h_blue')
    b = M([leafmat('bush')]) # leaves clinging to the moss edge
    for _ in range(26): th = rnd.uniform(.9, 2.2); x, y = W(th, 1.4); z = float(np.interp(th, T, low)) + rnd.uniform(-3, 1.5); X = b.X; b.X = Matrix.Translation((float(x), float(y), z)) @ Matrix.Rotation(rnd.uniform(-1, 1), 4, 'Y'); b.ball((0, 0, 0), (1.0, .4, .45), 0, 8, 6); b.X = X
    new(b, 'leaves')
    # shadow casters (invisible to the camera): a slatted bridge and broken canopy
    b = M([simple('gobo', '#000000')]); tgt = np.array((7, 74, 33.0)); s = np.array(SUND); R0 = tgt - s * 46
    ax = np.cross(s, (0, 0, 1)); ax /= np.linalg.norm(ax); up = np.cross(ax, s)
    for k in range(-16, 17): c = R0 + ax * k * 1.35 + up * (.012 * k * k * 1.35); b.add([c + ax * p + up * q for p, q in ((-.42, -4), (.42, -4), (.42, 4), (-.42, 4))], [(0, 1, 2, 3)], 0, False)
    for q in (-4.6, 4.6, 9): b.tube([R0 + ax * k * 1.35 + up * (q + .0162 * k * k) for k in range(-20, 21)], .35, 0, 5)
    def blob(px, py, pz, rx, ry, rot=0.0):
        c = np.array((px, py, pz)) - s * 60; K = [(rx * cos(t) * (1 + .12 * sin(5 * t)), ry * sin(t) * (1 + .1 * sin(7 * t))) for t in np.linspace(0, 2 * pi, 40, endpoint=False)]; b.add([c + ax * (p * cos(rot) - q * sin(rot)) + up * (p * sin(rot) + q * cos(rot)) for p, q in K], [tuple(range(40))], 0, False)
    blob(-8, 17.5, 0, 30, 2.3, .05); blob(-8, 55, 0, 30, 5.4, .1); blob(-30, 98, 16, 40, 40); blob(28, 66, 40, 20, 9, .5)
    o = new(b, 'gobo'); o.visible_camera = False; bpy.data.objects['st_moss'].visible_shadow = False; bpy.data.objects['st_shelf'].visible_shadow = False
    people()

PEOPLE = {}
def people():
    def bee(b, ms):
        k = len(b.mats); b.mats += [simple('bk', '#3a1e14', .6), simple('bl', '#ffd95c', .55, .03)]
        for z in (2.45, 3.0, 3.5): b.box((0, 0, z), (1.03, 2.03, .26), k, b=.02)
        b.box((-.2, 0, 4.72), (1.12, 1.42, 1.0), k + 1, b=.2); b.box((-.62, 0, 4.0), (.6, 1.3, 1.5), k + 1, b=.2); b.box((-.05, 0, 5.24), (.34, .9, .12), k, b=.03); [b.box((.42, s * .52, 4.7), (.4, .34, .9), k + 1, b=.1) for s in (-1, 1)]
        for s in (-1, 1): b.tube([(0, s * .42, 5.3), (.08, s * .5, 5.75), (.02, s * .56, 6.1)], .045, k, 6); b.ball((.02, s * .56, 6.2), .2, k + 1, 12, 9)
    def lady(b, ms):
        k = len(b.mats); b.mats += [simple('fw' + str(i), c, .5, .05) for i, c in enumerate(('#ffffff', '#ffd84a', '#ff7ab8', '#9a5cff', '#28c8c0', '#f08a3c'))] + [simple('petalsk', '#e2b0f8', .5, .04), simple('ink', '#241008')]
        for i in range(9):
            t = -2.4 + i * .6; x, y = .72 * cos(t), .78 * sin(t); c = k + i % 4; [b.ball((x * 1.05 + .0, y * 1.05 + .13 * cos(q * 1.257), 5.12 + .13 * sin(q * 1.257)), (.1, .11, .11), c, 8, 6) for q in range(5)]; b.ball((x * 1.15, y * 1.15, 5.12), .09, k + 1, 8, 6)
        for q in range(11): t = -1 + 2 * q / 10; b.ball((.56, .5 * t, 3.98 - .95 * (1 - t * t)), .12, k + 4 + q % 2, 10, 8)
        b.ball((.6, 0, 2.86), (.08, .13, .24), k + 4, 10, 8)
        for row in range(2):
            for q in range(14): t = 2 * pi * (q + .5 * row) / 14; x, y = .62 * cos(t), 1.12 * sin(t); b.add([(x - .0 * sin(t), y, 2.35 - row * .25), (x * 1.16 - .16 * sin(t), y * 1.1 + .16 * cos(t), 1.75 - row * .25), (x * 1.2, y * 1.14, 1.2 - row * .22), (x * 1.16 + .16 * sin(t), y * 1.1 - .16 * cos(t), 1.75 - row * .25)], [(0, 1, 2, 3)], k + 6, False)
    def spiky(b, ms): [b.lathe([(.2, 0), (.12, .2), (.01, .5)], 4, 6, c=(-.45 + .3 * (i // 4), -.48 + .32 * (i % 4), 5.2)) for i in range(16)]
    def stripes(b, ms): spiky(b, ms); k = len(b.mats); b.mats += [simple('dg', '#2c7a14', .6)]; [b.box((0, 0, z), (1.02, 2.02, .1), k) for z in (2.9, 3.15)]
    def witch(b, ms): k = len(b.mats); b.mats += [simple('hatv', '#7a3ccc', .55, .03), simple('white', '#fff6ea')]; b.lathe([(1.25, 5.1), (.85, 5.2), (.6, 5.5), (.36, 6.2), (.14, 6.9), (.01, 7.2)], k, 20); [b.ball((.54, .3 * cos(q * 1.257), 3.2 + .3 * sin(q * 1.257)), (.06, .2, .2), k + 1, 8, 6) for q in range(5)]
    def fairy(b, ms): k = len(b.mats); b.mats += [simple('wgb', '#1c62c8', .5, .05), simple('wgl', '#58c0f4', .5, .05)]; [(b.ball((-.62, s * 1.15, 3.7), (.06, .95, .8), k, 14, 8), b.ball((-.68, s * 1.2, 3.7), (.06, .6, .5), k + 1, 14, 8), b.ball((-.62, s * .9, 2.6), (.06, .6, .6), k, 14, 8)) for s in (-1, 1)]
    def gent(b, ms):
        k = len(b.mats); b.mats += [simple('hatm', '#8a5cf0', .5, .05), simple('white', '#fff6ea'), simple('gd', '#e8a024', .4), simple('bh', '#e8e0d8', .6)]; b.lathe([(.01, 6.1), (.6, 5.98), (1.0, 5.65), (1.12, 5.3), (1.0, 5.2), (.4, 5.2)], k, 24); [b.ball((.95 * cos(t) * .95, .95 * sin(t) * .95, 5.62), (.14, .14, .14), k + 1, 8, 6) for t in np.arange(0, 6.2, .8)]
        b.box((.3, 0, 4.28), (.62, 1.0, .3), k + 3, b=.08); b.ball((.55, 0, 3.62), (.1, .16, .22), k + 2, 10, 8); [b.ball((.52, 0, z), .07, k + 2, 8, 6) for z in (2.5, 2.9)]; [b.tube([(.52, s * .4, 4.0), (.55, s * .1, 3.6)], .07, k + 1, 6) for s in (-1, 1)]
    for a in (('st_bee', '#f4d070', '#f6e2a0', '#4a2a22', '#f0b888', None, bee), ('st_lady', '#a834e8', '#a834e8', '#a040e0', '#e08a40', '#3a1a10', lady), ('st_boy', '#58c81c', '#58c81c', '#f07818', '#c88050', '#4a2a10', stripes), ('st_witch', '#58b82c', '#58b82c', '#d8b030', '#c89060', '#6a3414', witch), ('st_fairy', '#1c9ce0', '#1c9ce0', '#d83c9c', '#f0b080', '#e06018', fairy), ('st_gent', '#7a1024', '#7a1024', '#3a1c10', '#e8b080', '#e8e0d8', gent)): person(a[0], *a[1:5], hair=a[5], extra=a[6])

def pose(t, cam, aim):
    ks = CAM; ts = [k[0] for k in ks]; c = [np.array([*k[1], k[2], k[3]]) for k in ks]; i = max(0, min(len(ks) - 2, int(np.searchsorted(ts, t, 'right')) - 1)); h = ts[i + 1] - ts[i]; u = (t - ts[i]) / h
    tan = lambda j: (c[1] - c[0]) / (ts[1] - ts[0]) if j == 0 else (c[-1] - c[-2]) / (ts[-1] - ts[-2]) if j == len(c) - 1 else (c[j + 1] - c[j - 1]) / (ts[j + 1] - ts[j - 1])
    v = (2 * u**3 - 3 * u**2 + 1) * c[i] + (u**3 - 2 * u**2 + u) * h * tan(i) + (3 * u**2 - 2 * u**3) * c[i + 1] + (u**3 - u**2) * h * tan(i + 1); p = O(*v[:3]); y = math.radians(90 + v[3]); aim(cam, p, p + Vector((cos(y), sin(y), 0)) * 50, .5, .54, v[4], 0)
    B = bpy.data.objects; D = math.radians
    from motion import rig, go, stay, sm, spring
    from fx import spline
    for n in ('st_bee', 'st_lady', 'st_boy', 'st_witch', 'st_fairy', 'st_gent'): B[n].scale = (1.1,) * 3 if n == 'st_lady' else (1,) * 3
    def walk(n, K, **kw): go(rig(n), lambda x: O(*spline(K, x), .02), t, 7.8, z=O(0, 0, .02).z, **kw)
    def still(n, xy, face, **kw): R = rig(n); B[n].rotation_euler = (0, 0, D(face)); stay(R, t, O(*xy, .02), **kw); B[n].rotation_euler.z = D(face); return R
    walk('st_bee', [(7.5, -3.1, 12.4), (8.5, .1, 11.8), (9.5, 3.3, 11.2), (10.5, 6.5, 10.6)], look=(-.05, .55 * sm((t - 8.4) / .2) * (1 - sm((t - 8.9) / .3)), 0))
    q = sm((t - 8.3) / .3); R = still('st_lady', (3.0, 15.9), -118, look=(-.04, .30 * sin(t * 1.2), .06 * sin(t * 2))); R.bend('armR', (-.25 - 1.95 * q + .30 * sin(t * 9), -.35, 0), .45 + .28 * sin(t * 9 + .8), .1)
    walk('st_boy', [(7.5, -3.4, 25.5), (8.4, -5.0, 33.0), (9.2, -8.0, 42.0), (10.1, -12.1, 51), (11, -16, 59)])
    walk('st_gent', [(7.5, -29.5, 66.5), (8.4, -27, 64), (9.2, -24, 62), (10.1, -20.4, 59.2), (11, -16.6, 56)], look=(0, .3 * sin(t * 1.8), 0))
    walk('st_witch', [(7.5, -11, 48.4), (8.4, -8.0, 49), (9.2, -4.8, 49.6), (10.1, -.6, 50.6), (11, 3.4, 52)], look=(0, -.4 * sin(t * 1.4), 0))
    R = still('st_fairy', (-3.4, 49.5), -120, look=(-.05, -.25, 0)); R.bend('armR', (-1.7 + .3 * sin(t * 8), -.3, 0), .5 + .25 * sin(t * 8 + .8), .1)
