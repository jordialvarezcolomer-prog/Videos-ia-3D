"""House catalogue, lantern, insects and block characters. Every house looks towards local +X and is ~4 units tall."""
from kit import *
import random

PAL = ['#e0187a', '#d81f2c', '#f2761a', '#f5b81c', '#2fae3e', '#1fb7a6', '#28a4e6', '#2a56e0', '#7a36d8', '#c24ae0', '#f05aa8', '#a85a22']

def housemats():
    return [objcol('cap'), simple('wall', '#efe2c2', 0.7, night=0.05), picked('door', ['#c8202a', '#e88a1c', '#1c7a80', '#6a2ab8', '#c02a78', '#2a6a2c'], night=0.10), window(), simple('wood', '#5c2f12', 0.7),
            simple('spot', '#fdf4e4', 0.4, night=0.22), objcol('capL', 'light'), objcol('capS', 'stripe'), plankfix('plankC', '#c88a48'), simple('plankW', '#d8a05a', 0.75), simple('ball', '#ffc21c', 0.35, 0.2, 0.7), simple('stemG', '#3c8a24', 0.6), objcol('capStar', 'star')]
CAP, WALL, DOOR, WIN, WOOD, SPOT, CAPL, CAPS, PLK, TIMB, BALL, STEM, STAR = range(13)

def door(b, x, w=0.78, h=1.35, z=0.0, y=0.0):
    def arch(w, h, k=9): r = w / 2; return [(-r, 0)] + [(-r * cos(t), h - r + r * sin(t)) for t in np.linspace(0, pi, k)] + [(r, 0)]
    A = arch(w, h); n = len(A)
    b.add([(x, y + p, z + q) for p, q in A] + [(x - .5, y + p, z + q) for p, q in A], [tuple(range(n))] + [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], DOOR, False)
    F = arch(w + .12, h + .07, 12); b.tube([(x + .02, y + p, z + q) for p, q in F], .075, WOOD, 6)
    b.ball((x + .06, y + w * .28, z + h * .45), .06, BALL, 8, 6)
    for k in (-.17, .17): b.box((x + .012, y + k * w, z + h * .45), (.02, .025, h * .8), WOOD)
    b.box((x + .16, y, z + .03), (.42, w + .3, .09), TIMB)

def win(b, p, n, r=0.3, oval=1.0):
    X = b.X; b.X = X @ facing(p, n); k = 18
    ring = [(0.03, r * cos(t), r * oval * sin(t)) for t in np.linspace(0, 2 * pi, k, endpoint=False)]; b.add(ring, [tuple(range(k))], WIN, False)
    b.tube([(0.04, 1.08 * r * cos(t), 1.08 * r * oval * sin(t)) for t in np.linspace(0, 2 * pi, k + 1)], r * .2, WOOD, 6, False)
    b.box((.05, 0, 0), (.05, r * .13, 2 * r * oval), WOOD); b.box((.05, 0, 0), (.05, 2 * r, r * .13), WOOD); b.X = X

def spots(b, c, r, rnd, n=16, lo=12, size=.2, mi=SPOT):
    pts = []
    for _ in range(400):
        if len(pts) >= n: break
        th = rnd.uniform(0, 2 * pi); ph = math.asin(rnd.uniform(sin(math.radians(lo)), 1)); d = Vector((cos(ph) * cos(th), cos(ph) * sin(th), sin(ph)))
        if all((d - q).length > .42 for q in pts): pts.append(d)
    for d in pts:
        s = size * rnd.uniform(.6, 1.25); p = Vector((c[0] + d.x * r[0], c[1] + d.y * r[1], c[2] + d.z * r[2])); nn = Vector((d.x / r[0], d.y / r[1], d.z / r[2])).normalized()
        X = b.X; b.X = X @ facing(p, nn); b.ball((0, 0, 0), (s * .28, s, s), mi, 12, 6); b.X = X

def cap(b, z, R, H, mi=CAP, under=.28, wave=0.0, k=7, seg=36):
    """mushroom cap: full dome, rolled lip and a cream underside"""
    pr = [(R * cos(t) if t < pi / 2 - .01 else .001, z + H * sin(t) ** .92) for t in np.linspace(pi / 2, 0, 10)]
    pr += [(R * 1.02, z - .07 * H), (R * .97, z - .15 * H)]; f = (lambda r, zz, a: (r, zz + wave * (r / R) ** 3 * sin(k * a))) if wave else None
    b.lathe(pr, mi, seg, fn=f); b.lathe([(R * .97, z - .15 * H), (R * .55, z - .02 * H), (.3, z + .04)], WALL, seg, fn=f)

def body(b, h=1.7, r0=1.0, r1=.8, bulge=.1, mi=WALL, seg=20): b.lathe([(r0 * (1 - t) + r1 * t + bulge * sin(pi * t), h * t) for t in np.linspace(0, 1, 7)], mi, seg)

def smallshroom(b, x, y, s, mi=CAP, stem=WALL): X = b.X; b.X = X @ Matrix.Translation((x, y, 0)) @ Matrix.Scale(s, 4); b.lathe([(.16, 0), (.11, .6), (.13, 1.0)], stem, 8); b.lathe([(.001, 1.62), (.34, 1.52), (.55, 1.25), (.6, 1.02), (.5, .96), (.1, 1.02)], mi, 14); b.X = X

def h_mush(rnd):
    b = M(housemats()); body(b, 1.8, 1.08, .92); cap(b, 1.72, 1.75, 1.45); spots(b, (0, 0, 1.72), (1.75, 1.75, 1.45), rnd, 17, 8, .21); door(b, 1.12)
    win(b, (cos(.85) * 1.1, sin(.85) * 1.1, 1.0), (1, 1.15, 0), .23, 1.25); win(b, (cos(.85) * 1.1, -sin(.85) * 1.1, 1.0), (1, -1.15, 0), .23, 1.25); smallshroom(b, 1.3, 1.5, .55); smallshroom(b, 1.5, 1.95, .35); return b.mesh('h_mush')
def h_double(rnd):
    b = M(housemats()); body(b, 1.5, 1.05, .9); cap(b, 1.35, 1.5, .62); spots(b, (0, 0, 1.35), (1.5, 1.5, .62), rnd, 8, 8, .15); b.lathe([(.82, 1.7), (.86, 2.2), (.74, 2.8)], WALL, 18); cap(b, 2.7, 1.42, 1.2); spots(b, (0, 0, 2.7), (1.42, 1.42, 1.2), rnd, 14, 8, .18)
    door(b, 1.09); win(b, (.86, 0, 2.28), (1, 0, 0), .24); return b.mesh('h_double')
def h_beehive(rnd):
    b = M(housemats()); R = 1.55; b.lathe([(R * cos(t) * (1 + .04 * sin(t * 14)) if t < 1.56 else .001, .1 + 2.9 * sin(t) ** .95) for t in np.linspace(pi / 2, 0, 26)], CAPS, 32)
    b.lathe([(.72, 0), (.74, 1.35), (.6, 1.8), (.001, 2.02)], WALL, 20, c=(1.05, 0, 0)); door(b, 1.80, .74, 1.3); win(b, (.8, 1.22, 1.35), (1, 1.4, .3), .24, 1.3); win(b, (.8, -1.22, 1.35), (1, -1.4, .3), .24, 1.3); return b.mesh('h_beehive')
def h_cottage(rnd):
    b = M(housemats()); W = 1.12; D = 1.3; H = 1.75; T = 3.25
    b.add([(sx * D, sy * W, z) for sx in (-1, 1) for sy in (-1, 1) for z in (0, H)] + [(-D, 0, T), (D, 0, T)], [(4, 6, 7, 9, 5), (0, 1, 8, 3, 2), (0, 4, 5, 1), (2, 3, 7, 6)], PLK, False)
    for s in (-1, 1):
        P = [[(x, s * (.0 + 1.55 * t), T + .12 - 1.95 * t + .28 * t * t) for t in np.linspace(0, 1, 7)] for x in np.linspace(-D - .35, D + .35, 2)]; b.grid(P, CAP, True); b.grid([[(x, y, z - .13) for x, y, z in r] for r in P], CAPL, True)
        for x in np.linspace(-D - .32, D + .32, 11): b.tube([(x, y, z + .03) for _, y, z in P[0]], .06, CAPL, 5)
        for x in (-D - .36, D + .36): b.tube([(x, y, z - .05) for _, y, z in P[0]], .13, CAP, 6)
    b.tube([(-D - .5, 0, T + .16), (D + .5, 0, T + .16)], .11, WOOD, 7); door(b, D + .02); win(b, (D, 0, 2.35), (1, 0, 0), .32); win(b, (D, .72, 1.05), (1, 0, 0), .19, 1.3); win(b, (D, -.72, 1.05), (1, 0, 0), .19, 1.3); win(b, (0, W, 1.0), (0, 1, 0), .28); win(b, (0, -W, 1.0), (0, -1, 0), .28); return b.mesh('h_cottage')
def h_star(rnd):
    """flower-hat house: seen from above it reads as a two-tone star"""
    b = M(housemats()); body(b, 1.75, 1.0, .82); n = 6
    def f(r, z, a): k = .5 + .5 * cos(n * a); t = min(1, r / 1.9); return (r * (1 - .13 * t * t * (1 - k)), z - .38 * t ** 3 * k + .12 * t ** 3)
    pr = [(.02, 4.1), (.1, 3.85), (.24, 3.4), (.45, 2.9), (.8, 2.4), (1.25, 2.0), (1.7, 1.78), (2.0, 1.72)]; zz = np.linspace(0, 7, 24); pr = [(float(np.interp(k, range(8), [p[0] for p in pr])), float(np.interp(k, range(8), [p[1] for p in pr]))) for k in zz]; seg = 96
    P = [[(lambda q: (q[0] * cos(a), q[0] * sin(a), q[1]))(f(r, z, a)) for a in np.linspace(0, 2 * pi, seg, endpoint=False)] for r, z in pr]
    b.grid(P, STAR, True, True); b.lathe([(1.9, 1.69), (.7, 1.75)], WALL, seg, fn=f); door(b, 1.02); win(b, (.42, 0, 2.95), (1, 0, .4), .17)
    win(b, (.62, .8, 1.0), (1, 1.3, 0), .2, 1.3); win(b, (.62, -.8, 1.0), (1, -1.3, 0), .2, 1.3); return b.mesh('h_star')
def h_petal(rnd):
    """tower with a layered petal roof and a yellow pompom"""
    b = M(housemats()); body(b, 2.0, 1.0, .86, .02, TIMB if False else WALL)
    for z0, R, H, mi in ((1.85, 1.6, 1.0, CAP), (2.5, 1.12, .85, CAPL), (3.05, .74, .95, CAP)):
        n = 11; b.lathe([(R, z0 - .16), (R * .92, z0), (R * .66, z0 + H * .36), (R * .3, z0 + H * .75), (.12, z0 + H)], mi, 44, fn=lambda r, z, a, R=R, z0=z0: (r * (1 + .1 * (r / R) ** 4 * (abs(cos(n * a / 2)) - .5) * 2), z - .13 * (r / R) ** 4 * abs(cos(n * a / 2))))
    b.ball((0, 0, 4.12), .27, BALL, 14, 10); door(b, 1.02); win(b, (.92, 0, 1.68) if False else (.62, .78, 1.15), (1, 1.25, 0), .23); win(b, (.62, -.78, 1.15), (1, -1.25, 0), .23); return b.mesh('h_petal')
def h_acorn(rnd):
    b = M(housemats()); b.lathe([(1.0, 0), (1.12, .7), (1.14, 1.4), (1.0, 2.0)], TIMB, 22); R, H = 1.55, 1.2; b.lathe([(R * cos(t) if t < 1.56 else .001, 1.85 + H * sin(t)) for t in np.linspace(pi / 2, 0, 9)] + [(R * .92, 1.68), (.9, 1.8)], CAP, 28)
    for i, t in enumerate(np.linspace(.04, 1.35, 7)):
        m = max(5, int(19 * cos(t)))
        for k in range(m): a = 2 * pi * (k + .5 * (i % 2)) / m; b.ball((R * cos(t) * cos(a), R * cos(t) * sin(a), 1.85 + H * sin(t)), (.2, .2, .17), CAP, 7, 5)
    b.tube([(0, 0, 3.0), (.05, .02, 3.3), (.18, .05, 3.55)], .11, WOOD, 7); door(b, 1.15); win(b, (.78, .86, 1.2), (1, 1.1, 0), .22, 1.3); win(b, (.78, -.86, 1.2), (1, -1.1, 0), .22, 1.3); return b.mesh('h_acorn')
def h_berry(rnd):
    b = M(housemats()); n = 9; b.lathe([(.35, 0), (1.15, .2), (1.6, .85), (1.62, 1.5), (1.25, 2.15), (.6, 2.45), (.05, 2.32)], CAP, 45, fn=lambda r, z, a: (r * (1 - .07 * abs(sin(n * a / 2)) ** .5 + .05), z)); b.tube([(0, 0, 2.3), (.05, 0, 2.65), (.3, .05, 2.9)], .1, STEM, 7); door(b, 1.62, .8, 1.3); win(b, (1.2, 1.1, 1.35), (1, 1, 0), .25); win(b, (1.2, -1.1, 1.35), (1, -1, 0), .25); return b.mesh('h_berry')
def h_pear(rnd):
    b = M(housemats()); body(b, 1.7, 1.25, 1.15, .1, TIMB); b.lathe([(2.1, 1.5), (1.9, 1.66), (1.3, 1.95), (.95, 2.5), (.72, 3.2), (.4, 3.75), (.02, 3.9)], CAP, 40, fn=lambda r, z, a: (r * (1 + .05 * (r > 1.5) * cos(9 * a)), z - .1 * (r > 1.8) * cos(9 * a)))
    b.lathe([(2.05, 1.5), (1.0, 1.7)], CAPL, 40); b.tube([(0, 0, 3.8), (.05, 0, 4.2), (.3, .1, 4.5), (.6, .15, 4.45)], .1, STEM, 8); door(b, 1.33); win(b, (.98, 0, 2.55), (1, 0, .3), .25); win(b, (.95, .98, 1.0), (1, 1, 0), .24); return b.mesh('h_pear')

def shroom_tree(name, col, k):
    """glowing mushroom group: the ones that light the terraces at night"""
    c = simple('gl_' + name, col, 0.35, 0.12, k, 0.05); s = simple('gs_' + name, '#f3ead8', 0.5, 0.05, k * .38, 0.03); w = simple('gw', '#ffffff', 0.4, 0.2, 1.0); b = M([c, s, w]); rnd = random.Random(5)
    def one(x, y, h, R):
        b.tube([(x, y, 0), (x + .05 * h, y, h * .5), (x, y, h)], [R * .3, R * .19, R * .22], 1, 12); X = b.X; b.X = X @ Matrix.Translation((x, y, 0)); cp = [(.001, h + R * .82), (R * .5, h + R * .72), (R * .85, h + R * .4), (R, h + .02), (R * .95, h - R * .08)]
        b.lathe(cp, 0, 26); b.lathe([(R * .95, h - R * .08), (R * .2, h + .02)], 1, 26); spots(b, (0, 0, h), (R * .98, R * .98, R * .8), rnd, 6, 10, R * .12, 2); b.X = X
    one(0, 0, 2.1, 1.05); one(.75, .8, .85, .42); one(.95, -.55, .55, .32); return b.mesh('tree_' + name)

HOUSES = [h_mush, h_double, h_beehive, h_cottage, h_star, h_petal, h_acorn, h_berry, h_mush, h_beehive, h_star, h_cottage]
GLOWS = [('cyan', '#22c8ee', .55), ('violet', '#9a5cff', .5), ('orange', '#ffa22c', .5), ('pink', '#ff4cb0', .45), ('blue', '#3a86ff', .55)]

# ───────────── lantern (0 = balcony floor) ─────────────
def lantern():
    wood = simple('lwood', '#6a3210', .55, night=.05, var=.25); gold = simple('lgold', '#a87a14', .4, .05, .14, .2); teal = simple('lteal', '#0c8c82', .6, .04, .05, .12); mint = simple('lmint', '#34cfa2', .6, .10, .10, .1); deck = simple('ldeck', '#a8601a', .55, night=.03, var=.3)
    bulb = glowball('lbulb', '#fff0b8', 1.05); bead = glowball('lbead', '#7ff0e0', 1.1); hang = glowball('lhang', '#ffd9a0', 1.3); fruit1 = simple('lf1', '#66b81e', .4); fruit2 = simple('lf2', '#d8264a', .4); dr = simple('ldoor', '#0f5f62', .5); iron = simple('liron', '#3a1a08', .5)
    # profile measured on the reference (balcony radius 3.55 = 66 px/unit at 0.3 s)
    G = [(.26, -5.2), (.62, -4.55), (1.42, -2.95), (1.98, -1.75), (2.36, -.85), (2.62, 0), (2.74, .85), (2.64, 1.75), (2.36, 2.6), (2.02, 3.3), (1.72, 3.85), (1.1, 4.28)]
    b = M([glass()]); Z0_, Z1_ = -5.2, 4.28; zs = np.linspace(Z0_, Z1_, 64); rr = np.interp(zs, [z for _, z in G], [r for r, _ in G]); rr = np.convolve(np.pad(rr, 2, 'edge'), np.ones(5) / 5, 'valid'); rr[0] = .26; rr[-1] = 1.1
    b.lathe(list(zip(rr, zs)), 0, 96); g = b.obj('lantern_glass'); R = lambda z: float(np.interp(z, zs, rr))
    b = M([wood, gold, teal, mint, deck, bulb, bead, hang, fruit1, fruit2, dr, iron])
    for k in range(13): a = 2 * pi * (k + .5) / 13; zz = np.linspace(Z0_, Z1_, 40); b.tube([((R(z) + .03) * cos(a), (R(z) + .03) * sin(a), z) for z in zz], [.085 + .04 * min(1, (z - Z0_) / 3) for z in zz], 0, 8)
    b.lathe([(.12, -5.5), (.36, -5.15), (.62, -4.6), (.7, -4.5), (.6, -4.4)], 0, 20) # dark wooden tip
    for z in (2.02, -2.35): b.lathe([(R(z - .1) + .05, z - .1), (R(z) + .17, z - .09), (R(z) + .17, z + .09), (R(z + .1) + .05, z + .1)], 1, 80)
    b.lathe([(1.2, 4.14), (1.1, 4.26), (.78, 4.54), (.48, 4.9), (.27, 5.24), (.2, 5.32)], 1, 44, fn=lambda r, z, a: (r * (1 + .025 * cos(22 * a)), z)); b.lathe([(.18, 5.28), (.27, 5.44), (.42, 5.66), (.49, 5.92), (.47, 6.18), (.36, 6.42), (.18, 6.57), (.001, 6.61)], 5, 40)
    # collar: 11 broad rounded petals, teal above and mint below
    n = 11
    def pet(r, z, a): t = max(0, (r - 2.1) / 1.6); q = abs(cos(n * a / 2)) ** .6; return (r * (1 - .27 * t * t * (1 - q)), z + .22 * t * t * (1 - q) + .05 * t * sin(n * a))
    PR = [(1.9, 3.42), (2.2, 3.36), (2.6, 3.26), (3.0, 3.13), (3.4, 2.97), (3.72, 2.80)]; b.lathe(PR, 2, n * 16, fn=pet); b.lathe([(r, z - .05) for r, z in PR[::-1]], 3, n * 16, fn=pet)
    # balcony
    Ro = 3.55; b.lathe([(2.4, .02), (Ro, .02)], 4, 64); b.lathe([(Ro, .04), (Ro + .1, -.05), (Ro + .07, -.2), (3.25, -.45), (2.8, -.72), (2.36, -.9)], 4, 84); np_ = 30
    for k in range(26): a = 2 * pi * k / 26; b.tube([(r * cos(a), r * sin(a), z) for r, z in ((Ro + .12, -.04), (Ro + .14, -.12), (Ro + .1, -.24), (3.42, -.38), (3.25, -.49), (3.02, -.62), (2.8, -.76), (2.58, -.86), (2.38, -.94))], .06, 11, 6)
    for k in range(np_):
        a = 2 * pi * k / np_; x, y = (Ro - .06) * cos(a), (Ro - .06) * sin(a); b.tube([(x, y, 0), (x, y, .62)], .04, 0, 6)
        if k % 4 == 2: b.ball((x * .97, y * .97, .36), .15, 8 if k % 8 == 2 else 9, 10, 8)
    for z in (.36, .6): b.tube([((Ro - .06) * cos(a), (Ro - .06) * sin(a), z) for a in np.linspace(0, 2 * pi, 80)], .032, 1, 6, False)
    for k in range(10): a = 2 * pi * (k + .3) / 10; x, y = (Ro + .02) * cos(a), (Ro + .02) * sin(a); b.tube([(x, y, -.2), (x, y, -.36)], .012, 11, 4); b.ball((x, y, -.47), (.1, .1, .14), 7, 10, 8)
    for a in (-2.55, -.8, 1.2):
        X = b.X; b.X = Matrix.Rotation(a, 4, 'Z'); x = R(.6) + .12; A = [(-.27, 0)] + [(-.27 * cos(t), .82 + .27 * sin(t)) for t in np.linspace(0, pi, 9)] + [(.27, 0)]; b.add([(x, p, q) for p, q in A], [tuple(range(len(A)))], 10, False); b.tube([(x + .01, p, q) for p, q in A], .05, 0, 6)
        b.box((3.12, .15, .32), (.2, .3, .3), 10, b=.03); b.box((3.12, .15, .62), (.24, .24, .24), 7, b=.04); b.box((3.1, .15, .76), (.28, .28, .1), 0, b=.02); b.X = X
    b.ball((0, 0, -5.72), (.28, .28, .34), 6, 16, 12); b.obj('lantern_frame'); return g

# ───────────── insects ─────────────
def wingmat():
    def f(n, N_, T):
        p = n.obj(); e = n.new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); n.put(e.inputs['Vector'], p); e.inputs['Scale'].default_value = 4.2; k = n.step(e.outputs[0], .025, .06); c = n.ramp(n.noise(p, 1.3, 2), [(.35, '#8ad8f0'), (.5, '#c8b8f4'), (.65, '#f4a8e0')])
        return {'color': n.mix(k, hexc('#0c1420'), c), 'alpha': n.sub(1.0, n.mul(k, .42)), 'emit': (c, n.mul(k, .12)), 'rough': .25}
    return mat('wing', f, .25)
def wing(b, mi, L=2.2, W=.75, k=18): P = [(L * (.5 - .5 * cos(t)), W * sin(t) * (.55 + .45 * (.5 - .5 * cos(t))), 0) for t in np.linspace(0, 2 * pi, k, endpoint=False)]; b.add(P, [tuple(range(k))], mi, False)
def dragonfly():
    g = simple('dfg', '#2fb83a', .22, .05, 0, .2, .6); d = simple('dfd', '#0f7a4a', .22, .03, 0, .2, .6); bl = simple('dfb', '#1c86d8', .2, .05, 0, .1, .7); b = M([g, d, bl, wingmat()])
    b.ball((1.0, 0, 0), (.38, .42, .4), 2, 16, 12); [b.ball((1.15, s * .27, .1), .2, 1, 10, 8) for s in (-1, 1)]; b.ball((.35, 0, .02), (.62, .42, .42), 0); b.ball((-.35, 0, .05), (.42, .32, .32), 0)
    for k in range(9): b.ball((-.85 - k * .42, 0, .08 + .035 * k), (.25, .19 - .009 * k, .19 - .009 * k), 0 if k % 2 else 1, 12, 8)
    for s in (-1, 1): [b.tube([(.5 - .3 * k, s * .3, -.2), (.55 - .3 * k, s * .5, -.5), (.6 - .3 * k, s * .45, -.75)], .03, 1, 5) for k in range(3)]
    body_ = b.obj('dragonfly'); W = []
    for s in (-1, 1):
        for x, an in ((.45, .25), (.0, -.3)): w = M([wingmat()]); wing(w, 0, 2.7, .62); o = w.obj('dw'); o.parent = body_; o.location = (x, s * .12, .34); W.append((o, s, an))
    return body_, W
def ladybug(col='#d81c14', rider='#2a50d0', name='lady'):
    c = simple('lb' + name, col, .18, .03, .05, .1, .7); k = simple('lbk', '#0c0a0c', .2, 0, 0, .1, .7); r = simple('lr' + name, rider, .5); sk = simple('skin', '#e8b088', .5); hr = simple('lbh', '#7a3a14', .6); w = simple('white', '#fff6ea', .4); b = M([c, k, r, sk, hr, w])
    b.ball((0, 0, .1), (1.15, .85, .72), 0, 26, 12, 0, 90); b.ball((0, 0, .1), (1.17, .87, .42), 1, 26, 8, -90, 0); b.ball((1.15, 0, .15), (.42, .46, .4), 1); [b.ball((1.32, s * .28, .32), .13, 5, 10, 8) for s in (-1, 1)]
    for x, y in ((.55, .35), (.0, .58), (-.55, .38), (.55, -.35), (.0, -.58), (-.55, -.38), (.75, 0)): z = .1 + .72 * math.sqrt(max(0, 1 - (x / 1.15) ** 2 - (y / .85) ** 2)); X = b.X; b.X = X @ facing((x, y, z), (x / 1.32, y / .72, (z - .1) / .52)); b.ball((0, 0, 0), (.035, .17, .17), 1, 12, 6); b.X = X
    for s in (-1, 1): [b.tube([(x, s * .6, -.05), (x + .05, s * .85, -.3), (x, s * .8, -.62)], .045, 1, 5) for x in (.55, 0, -.55)]; b.tube([(1.4, s * .12, .45), (1.65, s * .25, .8)], .025, 1, 5); b.ball((1.66, s * .26, .84), .06, 1, 8, 6)
    b.box((-.1, 0, 1.05), (.28, .42, .5), 2, b=.05); b.box((-.1, 0, 1.52), (.38, .38, .38), 3, b=.08); b.box((-.12, 0, 1.68), (.44, .44, .2), 4, b=.07); [b.box((.12, s * .28, 1.1), (.42, .14, .14), 2, b=.03) for s in (-1, 1)]
    o = b.obj('ladybug_' + name); W = []
    for s in (-1, 1): q = M([wingmat()]); wing(q, 0, 1.7, .5); p = q.obj('lw'); p.parent = o; p.location = (-.35, s * .25, .85); W.append((p, s, -.5))
    return o, W

# ───────────── block characters (stud = 1, feet at z 0, face towards +X) ─────────────
def hero_back():
    """the kid of the hook: seen from behind, leaf on the head, backpack covered in leaves"""
    G = simple('kg', '#129a34', .6, .03, 0, .1); sk = simple('skin', '#e8b088', .5); cr = simple('kc', '#f4e2b4', .6); br = simple('kb', '#7a3f16', .7, 0, 0, .25); bd = simple('kbd', '#4e2409', .7, 0, 0, .2); lf = simple('kl', '#7cd01c', .5, .05, 0, .15); rd = simple('kr', '#e02c1c', .35, .04); hr = M_hair(); wh = simple('white', '#fff6ea', .4); og = simple('ko', '#d87a1e', .55)
    b = M([G, sk, cr, br, bd, lf, rd, hr, wh, og]); B = .07
    for s in (-1, 1): b.box((0, s * .5, 1.0), (.98, .96, 2.0), 3, b=B); b.box((0, s * .5, .16), (1.0, .98, .3), 4, b=B)
    b.box((0, 0, 3.0), (1.0, 1.98, 2.0), 0, b=B); b.box((-.08, 0, 3.72), (1.2, 2.0, .68), 2, b=.1); b.box((0, 0, 4.55), (1.12, 1.2, 1.0), 1, b=.12)
    # hair: a grooved block with a crown of soft spikes
    b.box((-.06, 0, 4.66), (1.28, 1.34, 1.1), 7, b=.1); rnd = random.Random(4)
    for i in range(4):
        for j in range(4): x, y = -.48 + i * .27 + rnd.uniform(-.05, .05), -.42 + j * .28 + rnd.uniform(-.05, .05); b.lathe([(.25, -.06), (.17, .1), (.01, .22 + .2 * rnd.random())], 7, 6, c=(x, y, 5.17))
    X = b.X; b.X = Matrix.Translation((-.62, .28, 5.12)) @ Matrix.Rotation(-.35, 4, 'X') @ Matrix.Scale(1.25, 4); b.grid([[(w * s, .0 + t * .85, .5 * t * (1.3 - t) + .06 * abs(s)) for s in (-1, 0, 1)] for t, w in ((0, .03), (.25, .22), (.55, .25), (.85, .12), (1, .0))], 5); b.X = X
    b.box((-.82, 0, 2.62), (.72, 1.5, 1.75), 3, b=.1); b.box((-1.18, -.02, 2.2), (.12, .95, .62), 4, b=.05); b.box((-.84, 0, 3.52), (.78, 1.56, .2), 4, b=.06)
    for y, z, r in ((.62, 3.3, .3), (.28, 2.95, .27), (-.05, 3.02, .26), (.45, 2.62, .3), (.78, 2.72, .27), (-.62, 3.36, .26), (-.36, 3.4, .22), (-.58, 2.62, .25), (.15, 2.68, .24)): b.ball((-1.2, y, z), (.16, r, r * .86), 5, 14, 10)
    b.ball((-.74, .72, 3.86), (.3, .32, .28), 6, 16, 12); arms = []; o = b.obj('hero')
    for s in (-1, 1):
        q = M([G, sk, cr, br, bd, lf, rd, hr, wh, og]); q.box((0, 0, -.45), (1.0, .98, 1.5), 0, b=B); q.box((0, 0, -1.2), (1.08, 1.06, .16), 9, b=.04); q.box((0, 0, -1.42), (1.06, 1.04, .12), 9, b=.04); q.box((0, 0, -1.62), (.94, .92, .34), 1, b=B); a = q.obj('arm'); a.parent = o; a.location = (0, s * 1.5, 3.6); arms.append((a, s))
    return o, arms
def M_hair():
    def f(n, N_, T): x, y, z = n.sep(n.obj()); h = n.noise(n.comb(n.mul(x, 7), n.mul(y, 7), n.mul(z, .7)), 1.0, 3, .6); return {'color': n.ramp(h, [(.3, '#4c2608'), (.5, '#7c4410'), (.7, '#a0601a')]), 'normal': n.bump(h, .12, .9), 'rough': .55}
    return mat('hair', f, .55)

def person(name, shirt, sleeve, pants, skin='#e8b088', hair='#4a2a12', hat=None, extra=None, shoe='#4a2410', face=True):
    """returns dict(root, armL, armR, legL, legR): limbs are separate objects so they can swing"""
    ms = [simple('p%s%d' % (name, i), c, .55, .03, .02, .08) for i, c in enumerate((shirt, sleeve, pants, skin, hair or '#000000', shoe))] + [simple('ink', '#241008', .5), simple('white', '#fff6ea', .4), simple('blush', '#e88a78', .6)]; root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root)
    b = M(ms); b.box((0, 0, 3.0), (1.0, 2.0, 2.0), 0, b=.08); b.box((0, 0, 4.58), (1.12, 1.16, 1.12), 3, b=.24)
    if hair: b.box((-.1, 0, 5.02), (1.24, 1.3, .5), 4, b=.16); b.box((-.42, 0, 4.7), (.6, 1.3, .9), 4, b=.14); [b.lathe([(.2, 0), (.02, .3)], 4, 6, c=(-.4 + .28 * (i // 4), -.45 + .3 * (i % 4), 5.2)) for i in range(16)]
    if face: [b.ball((.565, s * .22, 4.66), (.02, .055, .095), 6, 10, 8) for s in (-1, 1)]; b.tube([(.575, .2 * sin(t), 4.44 - .1 * cos(t)) for t in np.linspace(-1.1, 1.1, 8)], .02, 6, 5); [b.ball((.555, s * .36, 4.5), (.02, .08, .05), 8, 8, 6) for s in (-1, 1)]
    if extra: extra(b, ms)
    o = b.obj(name + '_b'); o.parent = root; P = {'root': root}
    for s, k in ((1, 'armL'), (-1, 'armR')): q = M(ms); q.box((0, 0, -.42), (.98, .96, 1.6), 1, b=.08); q.box((0, 0, -1.4), (.92, .9, .4), 3, b=.08); a = q.obj(name + k); a.parent = root; a.location = (0, s * 1.5, 3.55); P[k] = a
    for s, k in ((1, 'legL'), (-1, 'legR')): q = M(ms); q.box((0, 0, -.88), (.98, .96, 1.76), 2, b=.07); q.box((.04, 0, -1.84), (1.08, .98, .32), 5, b=.07); a = q.obj(name + k); a.parent = root; a.location = (0, s * .5, 2.0); P[k] = a
    return P
