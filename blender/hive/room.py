"""Act 6: the giant's room (same kit as the hive, its own .blend). Cameras look towards +X: screen right is -Y. Desk top is z 0.
usage: python room.py build | still out W spp t… | seq out W spp first last step   (t = seconds inside the act)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from assets import *
from render import cfg, CACHE
from shots import aim, at
V3 = lambda *a: Vector(a)
CUTS = [(0, 2.5, 'R1'), (2.5, 5.0, 'R2'), (5.0, 8.5, 'R3'), (8.5, 11.5, 'R4'), (11.5, 15.01, 'R5')]
def shot_of(t): return next((s for a, b, s in CUTS if a <= t < b), 'R5')
def mt(name, col, rough=.6, emit=0.0, var=.06): return simple('r_' + name, col, rough, emit, 0, var, .2, haze=False)

def sbox(b, c, half, mi, e=.28, seg=40, rings=28):
    """rounded toy block (superellipsoid)"""
    f = lambda v: math.copysign(abs(v) ** e, v)
    P = [[(c[0] + half[0] * f(cos(p)) * f(cos(a)), c[1] + half[1] * f(cos(p)) * f(sin(a)), c[2] + half[2] * f(sin(p))) for a in np.linspace(0, 2 * pi, seg, endpoint=False)] for p in np.linspace(-pi / 2, pi / 2, rings)]
    return b.grid(P, mi, True, closed=True)
def plate(b, pts, mi, uv=None): return b.add(pts, [tuple(range(len(pts)))], mi, False, uv)
def quad_uv(b, x0, x1, y0, y1, z, mi): b.add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], mi, False, [(y0, x0), (y0, x1), (y1, x1), (y1, x0)])
def empty(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o); o.location = loc; o.parent = parent; return o
def child(b, name, parent, loc=(0, 0, 0)): o = b.obj(name, loc); o.parent = parent; return o

# ───────────── room shell ─────────────
def backdrop(clouds=1.0):
    def f(n, N_, T):
        p = n.pos(); x, y, z = n.sep(p); h = n.noise(n.comb(n.mul(y, .09), 0, 0), 1.0, 4, .6); cl = n.noise(n.comb(n.mul(y, .07), 0, n.mul(z, .14)), 1.0, 5, .62)
        sky = n.ramp(n.step(z, 6, 44), [(0.0, '#d8f2ff'), (0.35, '#a8e0ff'), (1.0, '#7cc4f8')]); white = n.mul(n.mul(n.step(cl, .48, .66), n.sub(1.0, n.step(z, 10, 20))), clouds); sky = n.mix(white, sky, hexc('#fffdf2'))
        hill = n.add(3.0, n.mul(n.sub(h, .5), 18)); g = n.ramp(n.noise(p, .5, 4, .65), [(.35, '#4f9a22'), (.5, '#7cc032'), (.66, '#b8e060')]); c = n.mix(n.step(n.sub(z, hill), -1.2, 1.2), g, sky)
        e = n.new('ShaderNodeEmission'); n.put(e.inputs[0], c); n.put(e.inputs[1], 1.06); return {'shader': e.outputs[0]}
    b = M([mat('r_sky', f, haze=False)]); b.add([(52, -90, -30), (52, 90, -30), (52, 90, 70), (52, -90, 70)], [(0, 1, 2, 3)], 0, False); o = b.obj('backdrop'); o.visible_shadow = False

def shell():
    wall = mt('wall', '#fbe9bc', .8, .12); frame = mt('frame', '#fbf6ea', .5, .08, .02); wood = mt('dwood', '#7a3c12', .55, 0, .2); rod = mt('rod', '#5a2c10', .4)
    b = M([wall, frame, wood, rod]); X = 30.0; Y0, Y1, Z0, Z1 = -14.0, 24.0, 1.0, 31.0
    for y0, y1, z0, z1 in ((-60, Y0, -16, 56), (Y1, 60, -16, 56), (Y0, Y1, -16, Z0), (Y0, Y1, Z1, 56)): b.box((X + .6, (y0 + y1) / 2, (z0 + z1) / 2), (1.2, y1 - y0, z1 - z0), 0)
    for k in range(5): y = Y0 + (Y1 - Y0) * k / 4; b.box((X, y, (Z0 + Z1) / 2), (.7, 1.1 if k in (0, 4) else .55, Z1 - Z0), 1, b=.1)
    for z, w in ((Z0, 1.1), (21.5, .6), (Z1, 1.1)): b.box((X, (Y0 + Y1) / 2, z), (.75, Y1 - Y0 + .8, w), 1, b=.1)
    b.box((X - .9, (Y0 + Y1) / 2, Z0 - .5), (2.8, Y1 - Y0 + 2.4, .8), 1, b=.2)   # sill
    b.tube([(X - 1.2, -22, 33.8), (X - 1.2, 32, 33.8)], .32, 2, 10)
    b.box((X, 0, 37.2), (.5, 130, .7), 2)
    b.box((8, -50, 20), (100, 1.0, 72), 0); b.box((8, 52, 20), (100, 1.0, 72), 0)   # side walls
    b.obj('shell')
    cur = mt('curtain', '#d8661c', .75, .05, .16)
    for i, (y0, y1) in enumerate(((-21, -13.4), (23.4, 31))):
        b = M([cur]); ys = np.linspace(y0, y1, 60); P = [[(X - 1.2 + .55 * sin((y - y0) * 2.6) + .2 * sin((y - y0) * 6 + z), y + .25 * sin(z * .3), z) for y in ys] for z in np.linspace(-6, 33.6, 30)]; b.grid(P, 0, True); b.obj('curtain%d' % i)
    b = M([planks('r_floor', 3.2, ('#a85c14', '#d08422', '#eeac48'), gap=.035)]); quad_uv(b, -60, 31, -50, 52, -16, 0); b.obj('floor')
    b = M([mt('ceil', '#f4e4b8', .8, .12)]); b.add([(-60, -50, 56), (31, -50, 56), (31, 52, 56), (-60, 52, 56)], [(0, 1, 2, 3)], 0, False); o = b.obj('ceiling'); o.visible_shadow = False

def desk():
    top = planks('r_desk', 4.2, ('#bc6814', '#e08c22', '#f6b044'), gap=.02); leg = mt('dleg', '#7a3a10', .5, 0, .2)
    b = M([top, leg]); quad_uv(b, -40, 17, -15, 26, 0, 0); b.box((-11.5, 5.5, -.65), (57, 41, 1.2), 1, b=.3)
    for x in (-36, 14):
        for y in (-12.5, 23.5): b.box((x, y, -8.6), (2.2, 2.2, 15), 1, b=.3)
    b.obj('desk')
    b = M([mt('mug', '#ffc414', .3, .05), mt('coffee', '#4a2008', .3)]); b.lathe([(1.2, 0), (1.5, .2), (1.55, 3.0), (1.35, 3.0), (1.3, .5)], 0, 28); b.lathe([(1.32, 2.6), (.01, 2.6)], 1, 28); b.tube([(1.45 * 0, -1.5 - 1.0 * sin(t), 1.6 - 1.0 * cos(t)) for t in np.linspace(0, pi, 14)], .28, 0, 8); b.obj('mug', (3, 9.5, .02))
    b = M([mt('nbc', '#127a86', .5), mt('page', '#fdf8ea', .7, .06), mt('pencil', '#ffb414', .4), mt('tip', '#3a2008', .5)]); R = Matrix.Rotation(.5, 4, 'Z'); b.box((0, 0, .25), (7.4, 5.4, .5), 0, rot=R, b=.15); b.box((.1, 0, .56), (6.9, 5.0, .16), 1, rot=R); b.tube([(-2.5, -1.6, .85), (2.4, 1.2, .85)], .2, 2, 8); b.tube([(2.4, 1.2, .85), (2.9, 1.48, .85)], [.2, .02], 3, 8); b.obj('notebook', (-9, -9.5, 0))
    b = M([mt('steel', '#c8ccd4', .25, .04), mt('grip', '#d89038', .5)]); b.tube([(0, 0, .45), (5.2, -.4, .45)], .42, 1, 12); b.tube([(5.1, -.4, .45), (7.2, -.55, .45)], .16, 0, 8)
    for s in (-1, 0, 1): b.tube([(7.0, -.55, .45), (7.5, -.55 + s * .75, .45), (9.3, -.7 + s * .75, .3)], .14, 0, 8)
    b.obj('fork', (-14, 8, 0))
    b = M([mt('lampT', '#168c86', .35, .04), mt('lbulb2', '#fff2c0', .4, 1.0)]); b.lathe([(1.8, 0), (1.8, .5), (.4, .8)], 0, 24); b.tube([(0, 0, .6), (0, -.6, 6), (0, .8, 9.5), (0, 2.4, 10.4)], .28, 0, 8); X_ = b.X; b.X = Matrix.Translation((0, 3.2, 10.0)) @ Matrix.Rotation(.5, 4, 'X'); b.lathe([(2.0, -1.4), (1.7, 0), (.9, .9), (.05, 1.1)], 0, 28); b.ball((0, 0, -.9), .65, 1, 12, 8); b.X = X_; b.obj('lamp', (13, -19.0, -.2))

def shelf():
    wood = mt('swood', '#8a4614', .5, 0, .2); cols = ['#c8202a', '#1c6ab8', '#2a8a3a', '#e8a018', '#7a32b0', '#e86a1c', '#f0e2c0', '#1a8a8a']
    b = M([wood] + [mt('bk%d' % i, c, .5, .03) for i, c in enumerate(cols)] + [mt('pot', '#d86a20', .5), mt('bush', '#3c9a22', .8, .05, .2)]); rnd = random.Random(7); y0, y1 = -36, -22; X = 27.0
    for y in (y0, y1): b.box((X, y, 9), (5, .9, 50), 0, b=.15)
    b.box((X + 2.4, (y0 + y1) / 2, 9), (.5, y1 - y0, 50), 0)
    for z in (-15, -4, 7, 18, 29, 34): b.box((X, (y0 + y1) / 2, z), (5, y1 - y0, .8), 0, b=.15)
    for z in (-14.6, -3.6, 7.4, 18.4):
        y = y0 + 1.0
        while y < y1 - 1.6:
            if rnd.random() < .16: b.lathe([(.9, 0), (1.25, 1.8)], len(cols) + 1, 18, c=(X - .3, y + 1.3, z)); b.ball((X - .3, y + 1.3, z + 3.0), 1.6, len(cols) + 2, 14, 10); y += 3.2; continue
            w = rnd.uniform(.7, 1.3); h = rnd.uniform(6.5, 9.4); b.box((X - .4, y + w / 2, z + h / 2), (3.8, w * .94, h), 1 + rnd.randrange(len(cols)), b=.12); y += w
    b.obj('shelf')

def trashcan():
    body_ = mt('tin', '#4c5a74', .35, 0, .08); rim = mt('tinr', '#3a4660', .3); cols = [mt('pa%d' % i, c, .6, .08) for i, c in enumerate(('#fdf6e4', '#7ac050', '#ffc414'))]
    b = M([body_, rim] + cols); b.lathe([(.05, .4), (4.4, .4), (5.4, 11.0), (5.1, 11.0), (4.2, .8), (.05, .8)], 0, 40)
    for k in range(20): a = 2 * pi * k / 20; b.tube([(4.5 * cos(a), 4.5 * sin(a), .9), (5.38 * cos(a), 5.38 * sin(a), 10.2)], .14, 1, 6)
    b.tube([(5.35 * cos(a), 5.35 * sin(a), 11.0) for a in np.linspace(0, 2 * pi, 60)], .42, 1, 10, False); rnd = random.Random(3)
    for _ in range(150):
        r = 4.4 * rnd.random() ** .5; a = rnd.uniform(0, 6.3); R = Matrix.Rotation(rnd.uniform(0, 3), 4, 'Z') @ Matrix.Rotation(rnd.uniform(-1, 1), 4, 'X'); b.box((r * cos(a), r * sin(a), rnd.uniform(5.5, 8.8)), (rnd.uniform(.6, 1.7), rnd.uniform(.5, 1.2), .12), 2 + rnd.choice((0, 0, 1, 2)), rot=R)
    o = b.obj('trash', (-2, -26, -16)); return o

# ───────────── bonsai ─────────────
def leafpad(b, c, R, n, rnd, mi):
    for _ in range(n):
        a = rnd.uniform(0, 6.3); r = R * rnd.random() ** .5; p = (c[0] + r * cos(a), c[1] + r * sin(a), c[2] + R * .34 * (1 - (r / R) ** 2) * rnd.uniform(-.2, 1.0) + rnd.uniform(-.12, .12)); s = rnd.uniform(.5, .85)
        d = Matrix.Translation(p) @ Matrix.Rotation(rnd.uniform(0, 6.3), 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.5, .5), 4, 'Y') @ Matrix.Rotation(rnd.uniform(-.5, .5), 4, 'X'); X = b.X; b.X = d
        b.add([(0, 0, 0), (.3 * s, .3 * s, .05), (.75 * s, .27 * s, .04), (1.15 * s, 0, -.03), (.75 * s, -.27 * s, .04), (.3 * s, -.3 * s, .05)], [tuple(range(6))], mi + rnd.randrange(2), False); b.X = X
def bonsai(name, sc=1.0, houses=True, seed=11):
    rnd = random.Random(seed); root = empty(name)
    pot = mt('bpot' + name, '#147888' if name == 'bonsai' else '#b84c20', .25, .02); soil = mt('soil', '#3a2008', .9, 0, .3); mossm = mt('bmoss', '#3a8a18', .9, .05, .35)
    b = M([pot, soil, mossm]); b.lathe([(.05, 0), (2.5, 0), (3.1, .5), (3.55, 2.1), (3.75, 2.25), (3.7, 2.6), (3.35, 2.6), (3.3, 2.2)], 0, 48); b.lathe([(3.35, 2.25), (.01, 2.35)], 1, 40)
    for _ in range(90): r = 3.0 * rnd.random() ** .5; a = rnd.uniform(0, 6.3); b.ball((r * cos(a), r * sin(a), 2.3), (rnd.uniform(.2, .5),) * 2 + (rnd.uniform(.12, .25),), 2, 8, 6)
    child(b, name + '_pot', root)
    b = M([bark('r_bark', 3.0, '#3a1804', '#7a4010', '#b8742c'), mossm]); zs = np.linspace(2.2, 12.6, 26)
    trunk = [(.9 * sin((z - 2) * .55), .6 * sin((z - 2) * .37 + 1), z) for z in zs]; b.tube(trunk, [1.55 * (1 - .72 * (z - 2.2) / 10.4) + .5 * math.exp(-(z - 2.2) * 1.4) for z in zs], 0, 16)
    for k in range(7): a = 2 * pi * k / 7 + rnd.uniform(-.3, .3); b.tube([(0, 0, 3.4), (1.6 * cos(a), 1.6 * sin(a), 2.6), (3.0 * cos(a), 3.0 * sin(a), 2.3)], [.55, .35, .08], 0, 8)
    T = lambda z: V3(*[float(np.interp(z, zs, [p[i] for p in trunk])) for i in range(3)])
    ends = []
    for z, a, L, up in ((5.0, 1.75, 6.2, .7), (6.2, -1.45, 6.0, .9), (7.6, 2.5, 4.6, 1.2), (8.4, -.5, 4.2, 1.0), (9.3, -2.35, 4.4, 1.1), (10.3, 1.0, 3.8, 1.0), (11.6, -1.6, 2.8, 1.2)):
        p0 = T(z); p1 = p0 + V3(L * .5 * cos(a), L * .5 * sin(a), up * .2); p2 = p0 + V3(L * cos(a), L * sin(a), up); b.tube([p0, p1, p2], [.6, .4, .18], 0, 9); ends.append(p2)
    ends.append(T(12.6) + V3(0, 0, .2)); child(b, name + '_wood', root)
    b = M([mt('lf_a', '#3c9a1c', .7, .10, .2), mt('lf_b', '#72c02c', .7, .10, .2)])
    for i, p in enumerate(ends): leafpad(b, p + V3(0, 0, .15), 3.1 if i < 6 else 2.6, 520, rnd, 0)
    child(b, name + '_leaves', root)
    if houses:
        hm = [f(rnd) for f in (h_mush, h_cottage, h_star, h_petal, h_acorn, h_beehive, h_berry, h_pear)]; deck = mt('bdeck', '#c87a28', .6, .05, .15)
        def house(p, a, s): o = place(rnd.choice(hm), p, a, s, hexc(rnd.choice(PAL))); o.parent = root
        b = M([deck])
        for p in ends:
            for k in range(3): a = pi + (k - 1) * 1.15 + rnd.uniform(-.3, .3); q = p + V3(1.75 * cos(a), 1.75 * sin(a), .7 + rnd.uniform(-.2, .3)); house(q, a, rnd.uniform(.24, .32))
        for i, z in enumerate(np.linspace(3.4, 11.0, 11)):
            a = pi + 1.5 * sin(i * 2.3); r = 1.55 * (1 - .65 * (z - 2.2) / 10.4) + .45; c = T(z); q = c + V3(r * cos(a), r * sin(a), 0); b.lathe([(.01, -.12), (.6, -.1), (.65, .02), (.01, .03)], 0, 14, c=tuple(q)); house(q, a, .2)
        child(b, name + '_decks', root)
        for _ in range(26): r = rnd.uniform(1.8, 3.0); a = rnd.uniform(0, 6.3); house(V3(r * cos(a), r * sin(a), 2.35), a, rnd.uniform(.13, .2))
    root.scale = (sc,) * 3; return root

# ───────────── the giant ─────────────
FACES = ('smile', 'happy', 'sad', 'wow')
def giant():
    skin = mt('gskin', '#f8bc84', .55, .16, .02); hair = M_hair(); jac = mt('gjac', '#f8ac08', .65, .22, .06); shirt = mt('gshirt', '#fbf4e2', .6, .2, .02); jeans = mt('gjeans', '#1c56b0', .7, .04, .1); shoe = mt('gshoe', '#f4f0e8', .4, .05); ink = mt('gink', '#2a1204', .35); white = mt('gwhite', '#ffffff', .3, .6, 0); blush = mt('gblush', '#f08a70', .7, .10); mouth = mt('gmouth', '#7a1c10', .5); tongue = mt('gtongue', '#f06a5a', .5, .08); brow = mt('gbrow', '#7a3c10', .6)
    root = empty('giant')
    b = M([jac, shirt, jeans, shoe, skin])
    sbox(b, (0, 0, .2), (2.7, 4.9, 5.6), 0, .2); plate(b, [(2.74, -2.0, 5.6), (2.74, 2.0, 5.6), (2.74, .9, -5.0), (2.74, -.9, -5.0)], 1)
    for s in (-1, 1): plate(b, [(2.8, s * 2.0, 5.7), (2.8, s * .5, 3.2), (2.8, s * 2.7, 2.6), (2.8, s * 2.9, 5.6)][::s], 0); sbox(b, (0, s * 2.45, -10.4), (2.3, 2.3, 5.3), 2, .16); sbox(b, (.5, s * 2.45, -15.1), (2.9, 2.4, 1.0), 3, .3)
    sbox(b, (0, 0, 6.0), (1.5, 1.8, 1.0), 4, .5); child(b, 'g_body', root)
    head = empty('g_head', root, (0, 0, 10.6))
    b = M([skin]); sbox(b, (0, 0, 0), (3.9, 4.35, 4.15), 0, .34, 56, 40); child(b, 'g_skull', head)
    b = M([hair]); rnd = random.Random(8); sbox(b, (-.55, 0, 3.1), (4.1, 4.75, 2.0), 0, .42); sbox(b, (-2.6, 0, .9), (1.8, 4.6, 3.3), 0, .4)
    for i in range(95):
        u, v = rnd.uniform(-1, 1), rnd.uniform(-1, 1); p = (-.5 + 3.8 * u, 4.4 * v, 4.55 + .55 * (1 - max(abs(u), abs(v)) ** 2) + rnd.uniform(-.25, .25)); b.ball(p, (rnd.uniform(.75, 1.15), rnd.uniform(.75, 1.15), rnd.uniform(.55, .8)), 0, 14, 10)
    for k in range(10): y = -3.9 + .87 * k; b.ball((3.35 + rnd.uniform(-.1, .15), y, 3.55 + .25 * sin(k * 2.1)), (1.0, .72, .78), 0, 14, 10)
    for s in (-1, 1):
        for k in range(7): b.ball((2.2 - .8 * k, s * 4.35, 2.55 + rnd.uniform(-.4, .5) - .14 * k), (.8, .6, .9), 0, 12, 8)
    child(b, 'g_hair', head); X = 3.93
    def disc(b, y, z, ry, rz, mi, x=X, k=26): plate(b, [(x, y + ry * cos(t), z + rz * sin(t)) for t in np.linspace(0, 2 * pi, k, endpoint=False)], mi)
    def arc(b, y, z, w, h, mi, r=.17): b.tube([(X + .05, y + w * sin(t), z + h * cos(t)) for t in np.linspace(-1.25, 1.25, 14)], r, mi, 8)
    b = M([blush]); [disc(b, s * 2.75, -1.05, .72, .42, 0, X - .005) for s in (-1, 1)]; child(b, 'g_blush', head)
    for name in FACES:
        b = M([ink, white, mouth, tongue, brow])
        for s in (-1, 1):
            y = s * 1.55
            if name == 'happy': arc(b, y, -.15, .75, .55, 0, .2)
            else:
                r = 1.0 if name != 'wow' else 1.18
                if name == 'wow': disc(b, y, .15, .95, 1.05, 1, X + .01)
                disc(b, y, .1, .55 * r if name != 'wow' else .5, .78 * r if name != 'wow' else .62, 0, X + .03); disc(b, y - .18, .42, .17, .2, 1, X + .06); disc(b, y + .2, -.18, .08, .09, 1, X + .06)
            lift = {'smile': (0, 0), 'happy': (.15, 0), 'sad': (-.25, .45), 'wow': (.5, .1)}[name]; b.tube([(X + .06, y - .7, 1.55 + lift[0] + (lift[1] if y - .7 > y * .0 and s < 0 else 0) * 0), (X + .1, y, 1.8 + lift[0]), (X + .06, y + .7, 1.55 + lift[0])] if name != 'sad' else [(X + .06, y - .7 * s, 1.95), (X + .08, y + .7 * s, 1.4)], .17, 4, 8)
        if name == 'smile': b.tube([(X + .05, 1.0 * sin(t), -1.75 - .5 * cos(t)) for t in np.linspace(-1.2, 1.2, 16)], .15, 0, 8)
        if name == 'happy':
            P = [(X + .02, 1.25 * cos(t), -1.6 - 1.15 * sin(t)) for t in np.linspace(0, pi, 18)]; plate(b, P, 2); disc(b, 0, -2.35, .65, .33, 3, X + .05)
        if name == 'sad': b.tube([(X + .05, .85 * sin(t), -2.55 + .55 * cos(t)) for t in np.linspace(-1.2, 1.2, 16)], .15, 0, 8)
        if name == 'wow': disc(b, 0, -2.2, .62, .8, 2, X + .03); disc(b, 0, -2.55, .4, .3, 3, X + .05)
        child(b, 'gf_' + name, head)
    arms = {}
    for s, k in ((1, 'armL'), (-1, 'armR')):
        a = empty('g_' + k, root, (0, s * 6.45, 4.4)); b = M([jac, skin]); sbox(b, (0, 0, -2.4), (1.75, 1.6, 3.7), 0, .18); sbox(b, (0, 0, -7.5), (1.65, 1.5, 1.6), 1, .25); child(b, 'g_' + k + '_m', a); arms[k] = a
    return root

def scissors():
    st = mt('sci', '#aab6c8', .2, .3, .02); red = mt('sred', '#d81c14', .3, .04); b = M([st, red, mt('screw', '#f0b414', .3)])
    for s in (-1, 1):
        X = b.X; b.X = Matrix.Rotation(s * .22, 4, 'X')
        b.add([(x, s * y, z) for x in (-.18, .18) for y, z in ((-.05, .0), (1.0, .3), (.55, 4.4), (-.02, 6.4))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 0, False)
        b.tube([(0, -s * .2, .1), (0, -s * .9, -1.6), (0, -s * 1.9, -2.6), (0, -s * 1.8, -3.9), (0, -s * .8, -4.0)], .34, 1, 10); b.X = X
    b.ball((.22, 0, .15), .32, 2, 10, 8); o = b.obj('scissors'); return o

# ───────────── the branch and the two friends ─────────────
def kids():
    def lf(n, N_, T):
        p = n.pos(); h = n.noise(n.scale(p, (.35, 1.6, 1.6)), 1.3, 5, .65); m = n.noise(p, .42, 4, .66); c = n.ramp(h, [(.33, '#4a2606'), (.5, '#8a4c0e'), (.66, '#bc7a22')]); g = n.ramp(n.noise(p, 2.4, 3), [(.3, '#3c6e0c'), (.55, '#6a9a14'), (.75, '#a4bc24')])
        return {'color': n.mix(n.step(m, .47, .60), c, g), 'normal': n.bump(h, .22, .8), 'rough': .9, 'emit': (n.mix(n.step(m, .47, .60), c, g), .05)}
    b = M([mat('r_log', lf, .9, .08, haze=False)]); rnd = random.Random(12)
    def limb(path, radii, sides=48):
        p = np.asarray(path, float); K = len(p); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; rows = []
        for k in range(K):
            u = np.cross(T[k], (0, 0, 1.0)); u /= np.linalg.norm(u); w = np.cross(u, T[k])
            rows.append([p[k] + radii[k] * (cos(a) * u * 1.25 + sin(a) * w * .6) for a in np.linspace(0, 2 * pi, sides, endpoint=False)])
        b.grid(rows, 0, True, closed=True)
    xs = np.linspace(-34, 2, 40); limb([(x, .5 * sin(x * .2), 2.6 + .05 * (x + 34)) for x in xs], [7.2 - .12 * (x + 34) for x in xs])
    for s in (-1, 1): limb([(x, s * (1.5 + (x + 9) * .62), 4.2 + (x + 9) * .12) for x in np.linspace(-9, 5, 18)], np.linspace(2.2, .7, 18), 24)
    b.obj('br_log')
    b = M([mt('lf_a', '#3c9a1c', .7, .10, .2), mt('lf_b', '#72c02c', .7, .10, .2)])
    for c, R in (((-4, 11.5, 2.0), 4.5), ((-2, -11, 1.6), 4.2), ((3, 8.5, 5.5), 2.6), ((3, -8, 5.2), 2.4)): leafpad(b, c, R, 380, rnd, 0)
    b.obj('br_leaves')
    for name, col, p, h in (('pink', '#f04aa0', (-13.5, 4.3, 6.2), 2.6), ('cyan', '#38d8e8', (-7, -3.9, 6.5), 2.2)):
        b = M([mt('sh' + name, col, .35, .35), mt('shst', '#fdf2dc', .5, .15), mt('shdot', '#ffffff', .4, .5)]); b.tube([(0, 0, 0), (.05, 0, h)], [.28, .2], 1, 10); b.lathe([(1.1, h - .15), (.95, h + .35), (.55, h + .72), (.02, h + .85)], 0, 24); b.lathe([(1.1, h - .15), (.2, h + .05)], 1, 24); spots(b, (0, 0, h), (1.05, 1.05, .82), rnd, 7, 20, .14, 2); b.obj('br_shroom_' + name, p)
    K = []
    K.append(person('br_kid1', '#1f9a3a', '#1f9a3a', '#6a3a14', hair='#7a4410', shoe='#3a1c08'))
    K.append(person('br_kid2', '#e8621a', '#e8621a', '#26161c', skin='#b87448', hair='#140c0a', shoe='#1c100c'))
    for P, y in zip(K, (1.35, -1.35)):
        P['root'].scale = (.66,) * 3; P['root'].location = (-9.5, y, 6.35)
        for o in [P['root']] + list(P['root'].children_recursive): o.name = o.name if o.name.startswith('br_') else 'br_' + o.name
    b = M([mt('pack', '#7a4a1c', .7), mt('pleaf', '#5cc01c', .6, .08)])
    for y in (1.35, -1.35):
        b.box((-10.05, y, 8.3), (.6, 1.0, 1.15), 0, b=.15)
        for _ in range(9): b.ball((-10.4, y + rnd.uniform(-.4, .4), 8.3 + rnd.uniform(-.4, .5)), (.1, .2, .17), 1, 8, 6)
    b.obj('br_packs')

# ───────────── assembly, lights, animation ─────────────
def lights():
    S = bpy.context.scene; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = hexc('#ffe2b4'); bg.inputs[1].default_value = 1.35
    def L(name, kind, energy, color, size=1.0, loc=(0, 0, 0), to=None, angle=None):
        l = bpy.data.lights.new(name, kind); l.energy = energy; l.color = hexc(color)[:3]
        if kind == 'AREA': l.shape = 'DISK'; l.size = size
        if angle: l.angle = angle
        o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.location = loc
        if to: o.rotation_euler = (V3(*to) - V3(*loc)).to_track_quat('-Z', 'Y').to_euler()
        return o
    L('sun', 'SUN', 4.2, '#ffd890', angle=.02, loc=(40, -14, 40), to=(0, 6, 0))
    L('key', 'AREA', 8600, '#ffecc8', 14, (-34, 20, 30), (6, 0, 6)); L('fill', 'AREA', 7000, '#ffe4bc', 20, (-30, -26, 10), (6, 0, 4)); L('sky', 'AREA', 2600, '#d8ecff', 26, (27, 5, 22), (-20, 2, 2))

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c
    set_globals(0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0})
    backdrop(); shell(); desk(); shelf(); trashcan(); giant(); bonsai('bonsai'); lights(); kids(); scissors()
    for i, (y, s) in enumerate(((15.5, .42), (-8.5, .36))): o = bonsai('sill%d' % i, s, False, 21 + i); o.location = (28.6, y, .9)

def tree(o): return [o] + list(o.children_recursive)
def show(o, on):
    for x in tree(o): x.hide_render = not on
def ease(u): u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)
def L3(a, b, u): return V3(*a).lerp(V3(*b), u)
def pose(t):
    s = shot_of(t); t0, t1 = next((a, b) for a, b, n in CUTS if n == s); u = (t - t0) / (t1 - t0); cam = bpy.data.objects['cam']; O = bpy.data.objects
    B, G, H, S = O['bonsai'], O['giant'], O['g_head'], O['scissors']; AL, AR = O['g_armL'], O['g_armR']
    for o in O:
        if o.name.startswith('br_'): o.hide_render = s not in ('R1', 'R2')
    show(B, s in ('R3', 'R4', 'R5')); show(G, s != 'R1'); show(S, s in ('R2', 'R3', 'R4')); show(O['trash'], s == 'R5'); show(O['desk'], True)
    for n in ('mug', 'notebook', 'fork'): show(O[n], s in ('R3', 'R4'))
    face = {'R1': 'smile', 'R2': 'smile' if t < 4.1 else 'wow', 'R3': 'smile' if t < 7.3 else 'happy', 'R4': 'happy', 'R5': 'sad'}[s]
    B.location = (0, 2.8, 0) if s == 'R4' else (0, 0, 0); B.rotation_euler = (0, 0, 0); G.rotation_euler = (0, 0, pi); H.rotation_euler = (0, 0, 0); AL.rotation_euler = AR.rotation_euler = (0, 0, 0)
    for o in O:
        if o.name in ('br_log', 'br_leaves', 'br_shroom_pink', 'br_shroom_cyan', 'br_packs'):
            if 'z0' not in o: o['z0'] = o.location.z
            o.location.z = o['z0'] + 2.2
    if s in ('R1', 'R2'):
        aim(cam, L3((-33, 0, 16.5), (-28.5, 0, 15.8), t / 5.0), (30, 3, 16), .5, .42, 60, 0)
        for i in (1, 2):
            o = O['br_br_kid%d' % i] if 'br_br_kid%d' % i in O else O['br_kid%d' % i]; o.location.x = -10.5 + 1.0 * ease(t / 2.2); o.location.z = 8.55 + (.09 * abs(sin(t * 9 + i)) if t < 2.2 else 0)
        O['br_packs'].location.x = -.0 + (-10.5 + 1.0 * ease(t / 2.2)) - (-9.5)
        if s == 'R2':
            r = ease((t - 2.5) / 1.1); G.location = (13, -6.8, -17 + 17.8 * r); O['br_shroom_cyan'].hide_render = r > .05; H.rotation_euler = (0, -.05 * sin(t * 2), .10 * (1 - r)); S.location = (7, 7.0, 10.0 + 1.0 * r); S.scale = (1.9,) * 3; S.rotation_euler = (.12 * sin(t * 3), 0, 0); AL.rotation_euler = (.25, -1.1, 0)
    if s == 'R3':
        aim(cam, L3((-24, 0, 9), (-35, 1.5, 14), ease(u)), (0, 0, 1.3), .5, .735, 55, 0)
        B.scale = (.8,) * 3; B.location = (0, 2.6, 0); G.location = (19, -9.0, 1.2 + .15 * sin(t * 1.8)); H.rotation_euler = (.06 * sin(t * 1.3), 0, 0); AL.rotation_euler = (.1, -1.15, 0); AR.rotation_euler = (-.1, -1.25 - .12 * sin(t * 5), 0)
        S.location = (5.5, -6.5, 7.0); S.scale = (.8,) * 3; S.rotation_euler = (-.9 + .18 * sin(t * 5), 0, 0)
    if s == 'R4':
        aim(cam, L3((-23, -3, 12), (-20, -3.5, 11), u), (17, -7.6, 10.6), .54, .5, 55, 0)
        G.location = (17, -7.6, .0 + .2 * sin(t * 2.4)); H.rotation_euler = (.14 * sin(t * 2.4), 0, 0); AL.rotation_euler = (.15, -1.2, 0); AR.rotation_euler = (-.55, -1.75 + .08 * sin(t * 6), 0)
        S.location = (5.0, -10.4, 7.0 + .2 * sin(t * 6)); S.scale = (1.0,) * 3; S.rotation_euler = (.25 * sin(t * 9), 0, 0)
    if s == 'R5':
        w = ease((t - 11.5) / 1.8); G.location = L3((10, -16, 0), (8, -22.5, 0), w); G.rotation_euler = (0, 0, pi + .12)
        hold = L3((0, -10, 1.0), (-1.0, -25.0, -.8 - 1.2 * ease((t - 13.6) / 1.2)), w); B.location = hold; B.scale = (.85,) * 3
        AL.rotation_euler = (-.22, -1.45, 0); AR.rotation_euler = (.22, -1.45, 0); H.rotation_euler = (0, .12, 0)
        aim(cam, L3((-31, -17, 13), (-28, -20, 12), u), (-2, -26, -5), .52, .80, 62, 0)
    if s not in ('R3', 'R5'): B.scale = (1,) * 3
    for n in FACES: show(O['gf_' + n], s != 'R1' and n == face)

def frame(t, out, W, spp, thr=0):
    pose(t); cfg(W, spp, thr); c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': t0 = time.time(); build(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/room.blend', compress=False); print('BUILD', round(time.time() - t0, 1), sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        bpy.ops.wm.open_mainfile(filepath=CACHE + '/room.blend'); out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if not os.path.exists(f): frame(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
