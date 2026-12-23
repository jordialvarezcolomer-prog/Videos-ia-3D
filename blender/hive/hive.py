"""The trunk: bark wall, terraces, moss, fences, vines, branches, waterfalls, bridges. Z up, lantern balcony at z=55."""
from assets import *
rnd = random.Random(11); nrng = np.random.default_rng(5)
WALL_R = 33.0; TOP = 112.0; SP = 7.3; Z0 = 5.0; NT = 14; LAN = 55.0

def wall_r(a, z):
    r = WALL_R + 1.1 * np.sin(5 * a + .02 * z) + .8 * np.sin(11 * a + 1.3 + .015 * z) + .45 * np.sin(23 * a + 2 + .03 * z) + .22 * np.sin(47 * a + .06 * z) + .12 * np.sin(91 * a + 1.1)
    return r - 2.4 * np.exp(-np.maximum(z, 0) / 9)
def lip_r(a, i):
    base = np.interp(i, [0, 3, 6, 9, 13], [17.0, 20.5, 25.0, 26.4, 26.6]); amp = np.interp(i, [0, 5, 7, 13], [2.4, 2.2, 1.9, 1.8])
    return base + amp * (np.sin(3 * a + 1.7 * i) * .8 + np.sin(5 * a + 2.3 * i + 1) * .55 + np.sin(8 * a + .9 * i) * .3)
def tz(a, i): return Z0 + SP * i + (.55 * np.sin(4 * a + 2.1 * i) + .3 * np.sin(7 * a + i)) * np.interp(i, [0, 5, 8, 13], [.35, .5, 1.1, 1.5])
# every terrace is a set of arcs (degrees); the gaps show the bark buttresses, as in the reference
ARCS = {i: [] for i in range(NT)}
for i in range(NT):
    if i < 5: g = [(rnd.uniform(0, 360), rnd.uniform(8, 13))]
    else: s0 = rnd.uniform(0, 110); g = [(s0 + 118 * k + rnd.uniform(-14, 14), rnd.uniform(9, 17)) for k in range(3)]
    g.sort(); g = [(c % 360, w) for c, w in g]; g.sort()
    for k in range(len(g)): c, w = g[k]; c2, w2 = g[(k + 1) % len(g)]; e = c2 - w2 / 2 + (360 if k == len(g) - 1 else 0); ARCS[i].append((math.radians(c + w / 2), math.radians(e)))

def build_wall():
    A = np.linspace(0, 2 * pi, 900, endpoint=False); Z = np.linspace(-6, TOP - 6, 170); P = [np.stack([wall_r(A, z) * np.cos(A), wall_r(A, z) * np.sin(A), np.full_like(A, z)], 1) for z in Z]
    b = M([bark(), moss()]); hole = lambda a: 23.5 + 2.2 * np.sin(2 * a + .6) + 1.6 * np.sin(3 * a + 2) + .7 * np.sin(9 * a) + .4 * np.sin(17 * a)
    for t in np.linspace(.08, 1, 14): r = wall_r(A, TOP) * (1 - t) + hole(A) * t; z = TOP - 6 + 9 * math.sin(t * pi / 2); P.append(np.stack([r * np.cos(A), r * np.sin(A), np.full_like(A, z) + .5 * np.sin(7 * A) * t], 1))
    b.grid(P, lambda r, c: 0 if r < 169 else 1, True, True); b.obj('wall')
    # leaves round the skylight
    L = M([leafmat('leafTop', ('#5a8a1c', '#8ab83a', '#b8d860'))])
    for k in range(520):
        a = rnd.uniform(0, 2 * pi); r = hole(a) + rnd.uniform(-1.9, .6) * (1 + .5 * sin(3 * a)); s = rnd.uniform(.5, 1.15); L.X = Matrix.Translation((r * cos(a), r * sin(a), TOP + 2.8 + rnd.uniform(-.6, .4))) @ Matrix.Rotation(rnd.uniform(0, 6.3), 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.5, .5), 4, 'X'); L.add([(s * cos(t) * 1.0, s * .75 * sin(t), 0) for t in np.linspace(0, 2 * pi, 9, endpoint=False)], [tuple(range(9))], 0, False)
    L.X = Matrix(); L.obj('topleaves')

def build_terraces():
    top = M([planks(), grass(), simple('lipwood', '#6e3414', .7, 0, .03, .3)]); ms = M([moss()]); fence = M([simple('post', '#7a3c16', .7, 0, .04, .2), simple('rope', '#d8b878', .7, .05, .03)])
    for i, arcs in ARCS.items():
        for a0, a1 in arcs:
            L = (a1 - a0) * lip_r(0, i); n = max(12, int(L / .55)); A = np.linspace(a0, a1, n); t = (A - a0) / (a1 - a0); w = wall_r(A, tz(A, i)); lip = lip_r(A, i); e = np.clip(np.minimum(t, 1 - t) * L / 3.2, 0, 1) ** .5; lip = (w + .4) * (1 - e) + lip * e; z = tz(A, i)
            K = 7; cols = []; uv = []; arc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(lip * np.cos(A)), np.diff(lip * np.sin(A))))]) + i * 31.7
            fr = [0, .16, .3, .45, .6, .8, 1.0]
            wav = .12 * np.sin(A * 14 + i)
            for q, f in enumerate(fr): ff = np.clip(f + (wav if 0 < q < K - 1 else 0), 0, 1); r = lip * (1 - ff) + (w + .6) * ff; cols.append(np.stack([r * np.cos(A), r * np.sin(A), z], 1)); uv.append(np.stack([arc, r], 1))
            P = np.stack(cols, 1); U = np.stack(uv, 1)
            def zone(r, c, i=i):
                g = i < 6 and (np.sin(A[r] * 5 + i * 2.2) > -.75); g2 = i >= 6 and np.sin(A[r] * 3 + i * 1.7) > .72
                return 1 if ((g and (c >= 2 if np.sin(A[r] * 2 + i) > .3 else c <= 4)) or g2) else 0
            top.grid(P, zone, False, uv=U); top.tube(np.stack([lip * np.cos(A), lip * np.sin(A), z - .14], 1), .27, 2, 8)
            # moss bracket: hangs from the lip back to the wall with a lobed lower edge
            H = SP * (.74 + .13 * np.sin(A * 9 + i * 1.3) + .10 * np.sin(A * 17 + i) + .08 * np.sin(A * 31 + 2 * i)) * np.clip(e * 1.25, .15, 1); rows = []
            for f in np.linspace(0, 1, 9): r = (lip + .12) * (1 - f) ** 1.7 + (w - .22) * (1 - (1 - f) ** 1.7) + .35 * np.sin(A * 23 + f * 5) * f * (1 - f) * 2; r = np.where(f < 1, r, w + .5); rows.append(np.stack([r * np.cos(A), r * np.sin(A), z - .25 - H * f], 1))
            ms.grid(rows, 0, True)
            d = np.arange(1.0, L - .8, 1.55); th = np.interp(d, t * L, A); pr = np.interp(d, t * L, lip) + .22; pz = np.interp(d, t * L, z); pts = np.stack([pr * np.cos(th), pr * np.sin(th), pz], 1)
            if i < 4: pts = pts[::2]
            for p in pts: fence.tube([p, p + (0, 0, .95)], .085, 0, 6); fence.ball(p + (0, 0, 1.0), .13, 0, 7, 5)
            for hh in (.5, .86):
                for p, q in zip(pts[:-1], pts[1:]): fence.tube([p * (1 - s) + q * s + (0, 0, hh - .55 * s * (1 - s)) for s in (0, .25, .5, .75, 1)], .04, 1, 4, False)
    top.obj('terraces'); ms.obj('mossbrackets'); fence.obj('fences')

def build_town(housedata, glowdata):
    k = 0; last = None
    for i, arcs in ARCS.items():
        for a0, a1 in arcs:
            depth = lip_r(0, i); a = a0 + 3.0 / depth
            while a < a1 - 2.6 / depth:
                glow = rnd.random() < (.26 if i < 6 else .10); lip = float(lip_r(a, i)); w = float(wall_r(a, tz(a, i))); z = float(tz(a, i)); rows = 1 if w - lip < 8.2 else 2
                for row in range(rows):
                    if i < 5 and row and rnd.random() < .5: continue
                    r = lip + 2.75 + row * 4.4 + rnd.uniform(-.15, .35); aa = a + (row * 1.9) / depth
                    if glow and row == 0:
                        me = rnd.choice(glowdata); place(me, (r * cos(aa) * 1.0, r * sin(aa), z), aa + pi + rnd.uniform(-.8, .8), rnd.uniform(.85, 1.35))
                    else:
                        h = rnd.choice([q for q in range(len(housedata)) if q != last]); last = h; col = hexc(rnd.choice(PAL)); place(housedata[h], (r * cos(aa), r * sin(aa), z), aa + pi + rnd.uniform(-.22, .22), rnd.uniform(.88, 1.12), col)
                for _ in range(2 if i < 6 else 1): # little glowing mushrooms by the fence
                    if rnd.random() < .34: aa = a + rnd.uniform(1.6, 2.4) / depth; r = float(lip_r(aa, i)) + rnd.uniform(.9, 1.5); place(rnd.choice(glowdata), (r * cos(aa), r * sin(aa), float(tz(aa, i))), rnd.uniform(0, 6), rnd.uniform(.26, .42))
                a += (rnd.uniform(2.7, 3.6) if glow else rnd.uniform(3.8, 5.2)) * (1.35 if i < 5 else 1) / lip

def leaf(b, p, s, mi=0):
    d = Matrix.Rotation(rnd.uniform(0, 6.3), 4, 'Z') @ Matrix.Rotation(rnd.uniform(.3, 1.2), 4, 'Y'); X = b.X; b.X = Matrix.Translation(p) @ d; b.add([(0, 0, 0), (.3 * s, .3 * s, .06 * s), (.75 * s, .27 * s, .05 * s), (1.15 * s, 0, -.05 * s), (.75 * s, -.27 * s, .05 * s), (.3 * s, -.3 * s, .06 * s)], [tuple(range(6))], mi, False); b.X = X
def build_vines():
    b = M([leafmat(), simple('stem', '#3a6a1c', .7)]) 
    for i, arcs in ARCS.items():
        for a0, a1 in arcs:
            for _ in range(int((a1 - a0) * 9)):
                a = rnd.uniform(a0 + .05, a1 - .05); r = float(lip_r(a, i)) - .12; z = float(tz(a, i)) - .3; L = rnd.uniform(1.0, 3.2)
                if r > wall_r(a, z) - 2: continue
                b.tube([(r * cos(a), r * sin(a), z), (r * cos(a) + .1, r * sin(a), z - L / 2), (r * cos(a), r * sin(a) + .08, z - L)], .025, 1, 3, False)
                for q in np.arange(.15, L, .30): leaf(b, (r * cos(a), r * sin(a), z - q), rnd.uniform(.26, .42))
            for _ in range(int((a1 - a0) * 1.6)): # leaf curtains against the bark
                a = rnd.uniform(a0, a1); z = float(tz(a, i)) - rnd.uniform(1, 3)
                for q in range(38): aa = a + rnd.gauss(0, .045); zz = z - abs(rnd.gauss(0, 2.6)); r = float(wall_r(aa, zz)) - rnd.uniform(.3, 1.6); leaf(b, (r * cos(aa), r * sin(aa), zz), rnd.uniform(.4, .75))
    b.obj('vines')

BR = [(-2.35, 31, 33), (-1.45, 31, 35), (-.55, 31, 31), (.45, 31, 36), (1.35, 31, 31), (2.2, 31, 34)]
def build_branches():
    def f(n, N_, T): p = n.pos(); h = n.noise(p, 1.5, 4, .6); m = n.noise(p, .35, 2); c = n.mix(n.step(m, .42, .58), n.ramp(h, [(.3, '#2e1a06'), (.7, '#5e4214')]), n.ramp(h, [(.3, '#3e4a0e'), (.7, '#6a7a1c')])); return {'color': n.mix(n.mul(N_, .45), c, hexc('#1c1a06')), 'normal': n.bump(h, .15, .8), 'rough': .85}
    b = M([mat('branch', f, .85), leafmat(), simple('berry', '#f0641c', .4, .1, .4), simple('berryB', '#2aa4e0', .4, .1, .4), simple('stem', '#3a6a1c', .7)])
    for a, R, H in BR:
        ts = np.linspace(0, 1, 22); P = [((.78 + (R - .78) * t) * cos(a + .05 * sin(5 * t)), (.78 + (R - .78) * t) * sin(a + .05 * sin(5 * t)), LAN + 5.45 + H * t ** .92 + .35 * sin(9 * t + a)) for t in ts]; b.tube(P, [.17 + .2 * t for t in ts], 0, 9)
        for t in np.arange(.05, .95, .045):
            p = np.array([np.interp(t, ts, [q[c] for q in P]) for c in range(3)]); [leaf(b, p + (0, 0, .15), rnd.uniform(.35, .7), 1) for _ in range(2)]
            if rnd.random() < .38:
                L = rnd.uniform(1.0, 3.4); b.tube([p, p - (0, 0, L)], .025, 4, 3, False); [leaf(b, p - (0, 0, q), rnd.uniform(.3, .5), 1) for q in np.arange(.3, L, .33)]; b.ball(p - (0, 0, L + .1), .17, rnd.choice((2, 3)), 9, 7)
    b.obj('branches')

def catenary(p, q, sag, n=26): p, q = np.array(p, float), np.array(q, float); return [p * (1 - t) + q * t - (0, 0, 4 * sag * t * (1 - t)) for t in np.linspace(0, 1, n)]
def bridge(b, p, q, sag=2.0, w=1.5, bulbs=False, step=.55, big=False):
    d = np.array(q, float) - np.array(p, float); L = np.linalg.norm(d); n = int(L / step); C = catenary(p, q, sag, n + 1); s = np.cross(d / L, (0, 0, 1)); s /= np.linalg.norm(s); rz = atan2(d[1], d[0]); th = .16 if big else .09
    for k in range(n): m = (C[k] + C[k + 1]) / 2; dd = C[k + 1] - C[k]; b.box(m, (step * .74, w, th), 0 if k % 3 else 2, Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(-atan2(dd[2], hypot(dd[0], dd[1])), 4, 'Y'))
    for sg in (-1, 1):
        o = s * w * .5 * sg; b.tube([c + o for c in C[::2]], .06, 1, 5, False)
        for hh in (.55, .95): b.tube([c + o + (0, 0, hh) for c in C[::2]], .032, 1, 4, False)
        for c in C[::4]: b.tube([c + o, c + o + (0, 0, 1.0)], .045, 1, 4, False)
        if bulbs: [b.ball(c + o + (0, 0, .4), .09, 3, 7, 5) for c in C[::5]]
def pol(a, r, z): return (r * cos(math.radians(a)), r * sin(math.radians(a)), z)
def build_bridges():
    b = M([simple('bp', '#c8812e', .65, 0, .05, .3), simple('rope', '#f0d8a0', .7, .06, .16), simple('bp2', '#a86220', .65, 0, .05, .3), glowball('bb', '#ffe8b0', 1.2)])
    bridge(b, pol(118, 28, 79), pol(8, 29, 62.5), 1.6, 1.7); bridge(b, pol(75, 29, 92), pol(12, 29, 84), 2, 1.5) # behind the lantern, day
    bridge(b, pol(66, 27.5, 43.5), pol(4, 26, 47), 2.6, 1.4, True); bridge(b, pol(4, 26, 47), pol(-72, 27.5, 43), 2.6, 1.4, True)
    b.obj('dbridges'); b = M([simple('nbp', '#94582a', .65, 0, .03, .3), simple('nrope', '#c8a468', .7, .04, .03), simple('nbp2', '#74401c', .65, 0, .03, .3), b.mats[3]])
    for a0, a1, i, w in ((170, 40, 1, 1.5), (128, -20, 2, 1.5), (205, 330, 1, 1.5), (100, 265, 2, 1.4), (20, 300, 3, 1.3), (240, 78, 0, 1.4), (188, 152, 3, 1.4)): bridge(b, pol(a0, float(lip_r(math.radians(a0), i)) + .3, tz(math.radians(a0), i)), pol(a1, float(lip_r(math.radians(a1), i)) + .3, tz(math.radians(a1), i)), 1.0, w)
    b.obj('nbridges')

# (x, y, top, foot, half width) for each shot: the reference changes them between cuts as well
FALLS = {'S1': [(23.0, 11.0, 72, 34, .55), (21.5, -12.4, 86, 20, .62)], 'S2': [(4, 13.5, 63, 20, .8), (6, -10.5, 74, 20, .8)], 'S3': [(21.6, -8.0, 76, 31, .55), (20.9, 9.7, 72, 32, .55)], 'S4': [(16.5, 6.6, 100, 26, .8), (14.5, -12.0, 104, 24, .8)]}
def build_falls():
    for sh, L in FALLS.items():
        b = M([water()]); f = M([simple('foam', '#f4ffff', .4, .5, .5, .03), simple('spout', '#a85a22', .6)])
        for k, (cx, cy, z1, z0, W) in enumerate(L):
            a = atan2(cy, cx); tx, ty = -sin(a), cos(a); Z = np.linspace(z1, z0, 30)
            for sg in (-1, 1): b.grid([[(cx + tx * u * W + cos(a) * sg * .45 * W * (1 - u * u), cy + ty * u * W + sin(a) * sg * .45 * W * (1 - u * u), z) for u in np.linspace(-1, 1, 7)] for z in Z], 0, True, uv=[[((u + 1) / 2 + k, z) for u in np.linspace(-1, 1, 7)] for z in Z])
            for q in range(12): t = 2 * pi * q / 12; f.ball((cx + 1.25 * W * cos(t), cy + 1.25 * W * sin(t), z0), .3, 0, 9, 7)
            f.lathe([(1.1 * W, z1), (1.2 * W, z1 + .5), (.8 * W, z1 + .62), (.001, z1 + .66)], 1, 16, c=(cx, cy, 0))
        b.obj('fall_' + sh); f.obj('foam_' + sh)

def build_strings():
    b = M([simple('rope', '#f0d8a0', .7, .06, .16), simple('liftT', '#1fae9a', .5, .05, .2), simple('liftW', '#f0e0c0', .5, 0, .2), simple('liftR', '#d8301c', .5, .05, .2)])
    for ad, r, zl in ((40, 25, 70), (28, 24, 47), (-12, 24, 40), (65, 25, 60), (-60, 24, 72), (100, 24, 57), (140, 23, 46), (-135, 23, 63), (-95, 24, 50), (12, 25, 81)):
        x, y, _ = pol(ad, r, 0)
        for d in (-.3, .3): b.tube([(x + d, y, -4), (x + d, y, TOP)], .022, 0, 4, False)
        b.lathe([(.62, 0), (.68, .5), (.6, .55), (.001, .5)], 1 if ad % 3 else 3, 14, c=(x, y, zl)); b.lathe([(.72, 1.35), (.5, 1.7), (.001, 1.85)], 1 if ad % 3 else 3, 14, c=(x, y, zl)); [b.tube([(x + .55 * cos(t), y + .55 * sin(t), zl + .5), (x + .55 * cos(t), y + .55 * sin(t), zl + 1.4)], .035, 2, 4) for t in np.arange(0, 6.2, 1.05)]
    b.obj('strings')

def build_flies():
    out = []
    for g, (col, n, k) in enumerate((('#ffe884', 900, 1.35), ('#8affe8', 380, 1.25), ('#fff8e0', 90, 1.3))):
        b = M([glowball('fly%d' % g, col, k)])
        for _ in range(n):
            a = rnd.uniform(0, 6.3); r = 30 * math.sqrt(rnd.random()); p = (r * cos(a), r * sin(a), rnd.uniform(4, 100))
            if min(math.dist(p, c) for c in ((-23.4, 1.2, 36.5), (-22.6, 7.9, 57), (-21.5, 1, 60), (-18.2, -8, 63), (-20, 3, 96), (-19, -3, 96))) > 13: b.ball(p, rnd.uniform(.05, .125), 0, 10, 7)
        out.append(b.obj('flies%d' % g))
    return out

def build_rays():
    """soft curtains of light falling from the skylight (day)"""
    def f(n, N_, T):
        u, v, _ = n.sep(n.uv()); s = n.noise(n.comb(n.mul(u, 1.0), 0, 0), 1.1, 3, .6); k = n.mul(n.mul(n.step(s, .46, .72), n.step(v, 0.0, .75)), n.sub(1.0, n.step(v, .93, 1.0)))
        e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = hexc('#ffe49a'); e.inputs[1].default_value = 1.0; t = n.new('ShaderNodeBsdfTransparent'); m = n.new('ShaderNodeMixShader'); lp = n.new('ShaderNodeLightPath').outputs['Is Camera Ray']; n.put(m.inputs[0], n.mul(n.mul(k, lp), .34)); n.t.links.new(t.outputs[0], m.inputs[1]); n.t.links.new(e.outputs[0], m.inputs[2]); return {'shader': m.outputs[0]}
    b = M([mat('rays', f, haze=False)]); A = np.linspace(0, 2 * pi, 80)
    for R0, R1, z0 in ((18.5, 24, 58), (15.5, 19.5, 64)): b.grid([[((R0 * t + R1 * (1 - t)) * cos(a), (R0 * t + R1 * (1 - t)) * sin(a), z0 + (TOP + 2 - z0) * t) for a in A] for t in np.linspace(0, 1, 8)], 0, True, uv=[[(a * 7 + R0, t) for a in A] for t in np.linspace(0, 1, 8)])
    return b.obj('rays')

def build_floor():
    b = M([starfield()]); b.lathe([(0.001, -5), (34, -5)], 0, 40); return b.obj('floor')

def build_low(hd, gd):
    """night shots only: a half-level walkway between the lower terraces, crowded with small houses (own RNG, the day layout stays)"""
    r_ = random.Random(77); top = M([planks(), grass(), simple('lowlip', '#6e3414', .7, 0, .03, .3), moss()]); fence = M([simple('lowpost', '#7a3c16', .7, 0, .04, .2), simple('lowrope', '#d8b878', .7, .05, .03)]); green = M([leafmat()])
    cold = ['#2a56e0', '#28a4e6', '#1fb7a6', '#7a36d8', '#c24ae0', '#e0187a', '#2fae3e', '#f2761a']
    for i in range(7):
        A = np.linspace(0, 2 * pi, 520); lip = (lip_r(A, i) + lip_r(A, i + 1)) / 2 + .5 + .7 * np.sin(6 * A + i) + .35 * np.sin(13 * A + 2 * i); z = tz(A, i) + SP * .5 + .3 * np.sin(9 * A + i); outer = np.minimum(lip + 3.4, wall_r(A, z) - .4)
        rows = [np.stack([(lip + (outer - lip) * f) * np.cos(A), (lip + (outer - lip) * f) * np.sin(A), z], 1) for f in (0, .25, .5, .75, 1)]; uv = [np.stack([A * 25, lip + (outer - lip) * f], 1) for f in (0, .25, .5, .75, 1)]
        top.grid(rows, lambda r, c, i=i: 1 if np.sin(c * .07 + i * 2) > -.1 and r > 0 else 0, False, uv=uv); top.tube(rows[0] - np.array((0, 0, .1)), .17, 2, 6)
        H = 1.1 + .5 * np.sin(A * 19 + i) + .3 * np.sin(A * 37); top.grid([rows[0] - np.array((0, 0, .15)), np.stack([(lip + .5) * np.cos(A), (lip + .5) * np.sin(A), z - .15 - H], 1), np.stack([(lip + 1.6) * np.cos(A), (lip + 1.6) * np.sin(A), z - .2 - H * .6], 1)], 3, True)
        pts = rows[0][::3] + np.array((0, 0, .02))
        for p in pts: fence.tube([p, p + (0, 0, .6)], .055, 0, 5)
        for hh in (.32, .55): fence.tube([p + (0, 0, hh) for p in pts], .028, 1, 4, False)
        a = r_.uniform(0, .1)
        while a < 2 * pi:
            j = int(a / (2 * pi) * 519); rr = float(lip[j]) + 1.35; p = (rr * cos(a), rr * sin(a), float(z[j]))
            if r_.random() < .34: place(r_.choice(gd + [gd[0], gd[4], gd[0], gd[4]]), p, r_.uniform(0, 6), r_.uniform(.36, .6), name='low_glow')
            else: place(hd[r_.randrange(len(hd))], p, a + pi + r_.uniform(-.3, .3), r_.uniform(.46, .6), hexc(r_.choice(cold)), 'low_house')
            if r_.random() < .5: aa = a + 1.1 / rr; r2 = float(lip[j]) + .5; place(r_.choice(gd), (r2 * cos(aa), r2 * sin(aa), float(z[j])), 0, r_.uniform(.14, .24), name='low_tiny')
            for _ in range(r_.randrange(3, 8)): aa = a + r_.uniform(-.06, .06); q = float(lip[j]) - .1; green.X = Matrix(); leaf(green, (q * cos(aa), q * sin(aa), float(z[j]) - r_.uniform(.1, 1.6)), r_.uniform(.35, .6))
            if r_.random() < .55: # bushes spilling over the edge
                aa = a - 1.0 / rr; q = float(lip[j]) + .25; c = np.array((q * cos(aa), q * sin(aa), float(z[j])))
                for _ in range(16): leaf(green, c + (r_.gauss(0, .35), r_.gauss(0, .35), abs(r_.gauss(0, .3))), r_.uniform(.35, .65))
            a += r_.uniform(2.0, 2.8) / rr
    top.obj('low_terraces'); fence.obj('low_fences'); green.obj('low_leaves')

def build_hive():
    hd = [h(random.Random(3 + k)) for k, h in enumerate(HOUSES[:8])]; hd += [hd[0], hd[2], hd[4], hd[3], hd[4]]; gd = [shroom_tree(*g) for g in GLOWS]
    build_wall(); build_terraces(); build_town(hd, gd); build_vines(); build_branches(); build_bridges(); build_falls(); build_strings(); flies = build_flies(); rays = build_rays(); build_floor(); build_low(hd, gd)  # last: keeps every earlier random layout
    ln = lantern(); par = bpy.data.objects.new('LANTERN', None); bpy.context.scene.collection.objects.link(par); par.location = (0, 0, LAN)
    for n in ('lantern_glass', 'lantern_frame'): bpy.data.objects[n].parent = par
    return {'flies': flies, 'rays': rays, 'houses': hd + [h_pear(random.Random(1))], 'glows': gd, 'lantern': par}
