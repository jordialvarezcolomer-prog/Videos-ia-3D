"""Act 3: the rule. F1 the ancestors' carving, F2 the mayor in the hive, F3 the closed door, F4 the last leaf.
F1 and F3 are their own set (wall.blend); F2 reuses hive.blend and F4 the highest branch of act 5 (branch.blend).
usage: python rule.py build | still out W spp t… | seq out W spp first last step   (t = seconds inside the act)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climb as K
from climb import *
from end import mayor

CUTS3 = [(0, 2.0, 'F1'), (2.0, 3.5, 'F2'), (3.5, 5.6, 'F3'), (5.6, 8.01, 'F4')]
def cut3(t): return next((n for a, b, n in CUTS3 if a <= t < b), 'F4')
def span3(s): return next((a, b) for a, b, n in CUTS3 if n == s)
OZ = {'F1': 0.0, 'F3': 200.0}
def wallcam(s, push=0.0):
    cam = bpy.data.objects['cam']; z = OZ[s]
    if s == 'F1': aim(cam, (-4.0 + push, 0, z + 17.0), (30, 0, z + 9.0), .50, .50, 46, 0)
    else: aim(cam, (-6.0 + push, 0, z + 14.0), (30, 0, z + 8.0), .50, .53, 46, 0)
    bpy.context.view_layer.update(); return cam
def onx(u, v, x=30.0): o, d = C.ray(u, v); return o + d * ((x - o.x) / d.x)

# ───────────── the wall set ─────────────
def planks(z, seed):
    r = random.Random(seed); b = M([mt('pl%d_%d' % (seed, i), c, .5, .08, .22) for i, c in enumerate(('#e09a34', '#c8801c', '#eeb050', '#8a4a0c'))])
    for i in range(-13, 14):
        x = -20 + r.uniform(0, 6)
        while x < 31: L = r.uniform(9, 17); b.box((x + L / 2, i * 1.35, z - .25), (L - .1, 1.27, .5), r.randrange(3), b=.05); x += L
    b.box((5, 0, z - .8), (60, 40, .3), 3, b=.0); b.obj('floor%d' % seed)
def wallwood(z, moss=23):
    b = M([bark('wwood', 1.0, '#6a3404', '#b4680e', '#e09a2c'), bark('wmoss', 1.0, '#1c4a06', '#3c7a0a', '#7aa814')])
    rows = [[(31.2 + .7 * sin(y * .9) + .4 * sin(y * 2.3 + h * .2), y, z + h) for y in np.linspace(-19, 19, 120)] for h in np.linspace(-1, 34, 30)]
    b.grid(rows, lambda r, c: 0, True); b.obj('wall%d' % int(z))
def motes(z, seed, n=110):
    r = random.Random(seed); b = M([mt('mote%d' % seed, '#fff8d8', .4, 3.0, 0)])
    for _ in range(n): u, v, x = r.random(), r.random() * .72, r.uniform(8, 27); b.ball(onx(u, v, x), r.uniform(.018, .06), 0, 6, 4)
    o = b.obj('motes%d' % int(z)); o.visible_shadow = False

def greens(pts, seed, n, size, spread, idx=(0, 1, 2, 3, 5)):
    """leaves, blossoms and hanging tendrils growing along a line of (u, v, x) points"""
    r = random.Random(seed); LM = C.leafmeshes(); P = [Vector(onx(*p)) for p in pts]
    def on(q): k = q * (len(P) - 1); i = min(int(k), len(P) - 2); return P[i].lerp(P[i + 1], k - i)
    for _ in range(n):
        p = on(r.random()) + Vector((r.uniform(-1.3, .1), r.gauss(0, spread), r.gauss(0, spread))); place(LM[r.choice(idx)], p, sc=size * r.uniform(.5, 1.25), name='lfw', rot=(r.uniform(-1.4, 1.4), r.uniform(-.5, .5), r.uniform(-.9, .9)))
    b = M([mt('gvine', '#4a8a14', .6), mt('gfl0', '#ff7ab8', .5, .18), mt('gfl1', '#ffd83c', .5, .2), mt('gfl2', '#fff4e8', .5, .2), mt('gfl3', '#8a6cff', .5, .2), mt('gvl', '#74c424', .5, .1)])
    for _ in range(n // 9):
        c = on(r.random()) + Vector((-1.7, r.gauss(0, spread * .8), r.gauss(0, spread * .8))); k = r.randrange(4); s_ = size * r.uniform(.07, .12)
        for a in range(5): b.ball((c.x, c.y + s_ * cos(a * 1.257), c.z + s_ * sin(a * 1.257)), (s_ * .5, s_ * .72, s_ * .72), 1 + k, 10, 7)
        b.ball((c.x - s_ * .4, c.y, c.z), s_ * .5, 2 if k != 1 else 3, 8, 6)
    for _ in range(n // 10):
        c = on(r.random()) + Vector((-.9, r.gauss(0, spread * .5), 0)); L = size * r.uniform(.7, 2.2); w = r.uniform(0, 6); q = [c + Vector((0, .10 * L * sin(h * 4 + w), -L * h)) for h in np.linspace(0, 1, 9)]; b.tube(q, .045, 0, 5)
        for i in range(1, 9): b.ball(q[i] + Vector((-.05, .16 * (-1) ** i, 0)), (.05, .17, .11), 5, 8, 6)
    b.obj('greens%d' % seed)
def lantern_(p, s, i):
    """wall lamp: bracket, iron cage, warm glass and its light"""
    b = M([mt('lniron', '#3a2614', .4, .02), mt('lnglass', '#ffc860', .3, 3.2, 0), mt('lnroof', '#c8541c', .45, .06)]); b.tube([(1.6, 0, 1.5), (.5, 0, 1.9), (0, 0, 1.55)], .09, 0, 8); b.tube([(0, 0, 1.55), (0, 0, 1.05)], .035, 0, 6); b.ball((0, 0, .35), (.42, .42, .55), 1, 18, 12); b.lathe([(.66, .82), (.3, 1.1), (.05, 1.25)], 2, 18)
    for a in np.linspace(0, 2 * pi, 7)[:-1]: b.tube([(.40 * cos(a) * k, .40 * sin(a) * k, z) for k, z in ((.55, -.22), (1.12, .3), (.95, .82))], .035, 0, 5)
    b.lathe([(.05, -.42), (.3, -.24), (.05, -.16)], 0, 14); o = b.obj('wlamp%d' % i, p); o.scale = (s,) * 3
    l = bpy.data.lights.new('wl%d' % i, 'POINT'); l.energy = 420 * s; l.color = hexc('#ffb050')[:3]; l.shadow_soft_size = .5; q = bpy.data.objects.new('wl%d' % i, l); bpy.context.scene.collection.objects.link(q); q.location = Vector(p) + Vector((-1.0, 0, .3)) * s

def mural():
    wallcam('F1'); z = OZ['F1']; planks(z, 1); wallwood(z, 18)
    pane = mt('mpane', '#c8700c', .8, .06, .34); pane2 = mt('mpane2', '#8a4604', .8, .03, .3); cream = mt('mcream', '#fbe2a4', .45, .14, .08); pink = mt('mpink', '#f8a4a0', .45, .14)
    b = M([pane, pane2, cream, pink, bark('mpost', 1.0, '#240e00', '#4c2204', '#8a4a0c')])
    P = lambda u, v, x=30.0: onx(u, v, x)
    for k, (inset, x, mi) in enumerate(((0.0, 30.3, 1), (.025, 29.9, 0))):
        q = [P(.04 + inset, .665 - inset * .5, x), P(.96 - inset, .665 - inset * .5, x), P(.855 - inset, .215 + inset * .6, x), P(.165 + inset, .215 + inset * .6, x)]
        b.add(q, [(0, 1, 2, 3)], mi, False)
        for a, c in zip(q, q[1:] + q[:1]): b.tube([a, c], .16, mi, 8)
    X = 29.55
    def limb(pts, r): b.tube([P(u, v, X) for u, v in pts], r, 2, 12)
    limb([(.50, .635), (.50, .52), (.495, .43), (.485, .385)], [.42, .34, .28, .24])
    for pts in ([(.497, .50), (.43, .47), (.375, .42), (.36, .37)], [(.40, .445), (.32, .435), (.285, .41)], [(.497, .47), (.57, .44), (.625, .40), (.64, .37)], [(.60, .42), (.68, .43), (.72, .41)], [(.487, .40), (.43, .37), (.40, .33)], [(.49, .39), (.55, .36), (.57, .33)]): limb(pts, .2)
    cam = bpy.data.objects['cam']
    for u, v in ((.39, .29), (.57, .29), (.482, .322), (.285, .375), (.36, .335), (.64, .335), (.722, .375)):
        c = P(u, v, X); R = C.tall(c, .033); b.tube([c + Vector((0, R * cos(a), R * sin(a))) for a in np.linspace(0, 2 * pi, 33)], .2, 2, 10)
    for q in (-1, 1): b.tube([P(.80 - q * .065, .545, X), P(.80 + q * .065, .625, X)], .2, 3, 10)
    b.ball(P(.80, .548, X), .34, 2, 12, 10); b.tube([P(.80, .57, X), P(.80, .615, X)], .2, 2, 8)
    b.tube([P(.03, .82, 29), P(.055, .60, 29.2), P(.09, .43, 29.4), P(.175, .18, 30)], [.95, .82, .7, .6], 4, 14); b.tube([P(1.03, .82, 29), P(1.0, .60, 29.2), P(.955, .43, 29.4), P(.85, .18, 30)], [.95, .82, .7, .6], 4, 14)
    # iron studs, a carved border and the lamps that light it
    b.mats += [mt('mstud', '#f0b030', .3, .1)]
    for k in np.linspace(.07, .93, 9):
        for a, c in (((.165, .215), (.855, .215)), ((.04, .665), (.96, .665))): b.ball(P(a[0] + (c[0] - a[0]) * k, a[1], 29.6), .22, 5, 10, 7)
    b.obj('carving'); motes(z, 3)
    greens([(-.05, .02, 29.6), (.25, .06, 29.6), (.5, .03, 29.6), (.75, .06, 29.6), (1.05, .02, 29.6)], 5, 150, 2.3, .8); greens([(.02, .66, 29), (.05, .45, 29), (.13, .18, 29.4)], 6, 44, 1.2, .35); greens([(.98, .66, 29), (.95, .45, 29), (.87, .18, 29.4)], 7, 44, 1.2, .35)
    for i, u in enumerate((.10, .90)): lantern_(P(u, .17, 28.2), 1.15, i)
    # the three looking at it, from behind
    for nm, mk, u, v, h in (('f1_friend', friend, .15, .975, .31), ('f1_me', buddy, .63, 1.06, .325), ('f1_third', None, .985, 1.0, .29)):
        Pp = mk(nm) if mk else person(nm, '#2cb41c', '#2cb41c', '#6a3a14', hair='#f0c860', face=False)
        r = Pp['root']; p = C.floor(u, v, z); r.location = p; r.scale = (C.tall(p, h) / 5.45,) * 3; r.rotation_euler.z = atan2(p.y * .4, p.x + 4.0); mossback(Pp, len(nm))

def mossback(P, seed):
    """the clumps of leaves on the back of those seen from behind"""
    r = random.Random(seed); b = M([mt('mb%d' % i, c, .5, .14) for i, c in enumerate(('#58c41c', '#8ce028', '#2c9010'))])
    for _ in range(16): b.ball((-.56, r.uniform(-.7, .5), r.uniform(2.7, 3.75)), (.09, r.uniform(.16, .26), r.uniform(.12, .2)), r.randrange(3), 10, 7)
    o = b.obj(P['root'].name + '_moss'); o.parent = P['root']

def spear(name):
    b = M([mt('shaft', '#d89038', .5, .08, .2), mt('tip', '#f4f6f4', .25, .18)])
    b.tube([(0, 0, 0), (0, 0, 1)], .011, 0, 10); b.lathe([(.012, .985), (.03, 1.025), (.002, 1.10)], 1, 10); return b.obj(name)
def door():
    wallcam('F3'); z = onx(.5, .718, 29.6).z; planks(z, 2); wallwood(OZ['F3'] + 1)
    wd = [mt('dw%d' % i, c, .55, .08, .24) for i, c in enumerate(('#c87414', '#e08c24', '#a85c0c'))]
    steel = mt('dsteel', '#8c949a', .35, .05); red = mt('dred', '#e81c28', .35, .14); white = mt('dwhite', '#fdf4e4', .5, .16)
    b = M(wd + [steel, red, white, bark('dframe', 1.0, '#2c1200', '#6a3404', '#b06c12'), bark('dmoss', 1.0, '#3c5a04', '#7c8a08', '#c0b414'), mt('dgap', '#2a1202', .8)])
    P = lambda u, v, x=30.0: onx(u, v, x)
    L, R_, top, spring, base = .155, .835, .245, .43, .715
    cu, ru, rv = (L + R_) / 2, (R_ - L) / 2, spring - top
    arch = lambda a, g=0.0: (cu - (ru + g) * cos(a), spring - (rv + g * 9 / 16) * sin(a))
    b.add([P(*p, x=30.4) for p in [(L, base)] + [arch(a) for a in np.linspace(0, pi, 30)] + [(R_, base)]], [tuple(range(32))], 8, False)
    n = 12
    for i in range(n):
        u0 = L + (R_ - L) * i / n; u1 = u0 + (R_ - L) / n * .93; q = [(u0, base)] + [(u, spring - rv * math.sqrt(max(0, 1 - ((u - cu) / ru) ** 2))) for u in np.linspace(u0, u1, 6)] + [(u1, base)]
        b.add([P(*p, x=30.0 - .1 * (i % 2)) for p in q], [tuple(range(len(q)))], i % 3, False)
    b.tube([P(cu, base, 29.7), P(cu, top, 29.7)], .09, 8, 6)
    for v in (.335, .475):
        for s in ((L + .02, cu - .015), (cu + .015, R_ - .02)): b.tube([P(s[0], v, 29.6), P(s[1], v, 29.6)], .2, 3, 6)
    for g, rad, mi, x in ((.062, 1.75, 6, 29.6), (.135, .5, 6, 28.9)):
        pts = [(L - g, .76)] + [arch(a, g) for a in np.linspace(0, pi, 40)] + [(R_ + g, .76)]
        b.tube([P(u, v, x) for u, v in pts], rad, mi, 16)
    c = P(.50, .448, 29.2); rr = C.tall(c, .046)
    b.tube([c + Vector((.3, 0, 0)), c], rr, 4, 40); b.ball(c, (.16, rr, rr), 4, 30, 16); b.box(tuple(c + Vector((-.2, 0, 0))), (.1, rr * 1.2, rr * .3), 5, b=.03)
    r_ = random.Random(8)
    for side in (L - .12, R_ + .12):
        for _ in range(46): b.ball(P(side + r_.uniform(-.045, .045), r_.uniform(.43, .56), 28.2), (.25, r_.uniform(.25, .6), r_.uniform(.5, 1.1)), 7, 8, 6)
    b.mats += [mt('dbrass', '#f0b030', .25, .12)]
    for v in (.335, .475):
        for u in np.linspace(L + .05, R_ - .05, 10): b.ball(P(u, v, 29.4), .17, 9, 10, 7)
    for q in (-1, 1): h = P(cu + q * .045, .56, 29.4); b.tube([h + Vector((-.1, .42 * sin(a), .42 * cos(a) - .4)) for a in np.linspace(0, 2 * pi, 25)], .09, 9, 8); b.ball(h, .2, 9, 10, 8)
    # stones along the frame
    b.mats += [mt('dst%d' % i, c, .8, .03, .25) for i, c in enumerate(('#b09878', '#8c7458', '#c8b48c'))]
    for i, a in enumerate(np.linspace(.04, pi - .04, 19)): c_ = P(*arch(a, .062), x=27.75); b.ball(c_, (.35, 1.0, .72), 10 + i % 3, 12, 8)
    b.obj('gate'); motes(OZ['F3'], 4, 60)
    greens([(*arch(a, .15), 28.4) for a in np.linspace(0, pi, 14)], 8, 190, 1.7, .55); greens([(L - .15, .70, 28.2), (L - .13, .45, 28.4)], 9, 40, 1.4, .4); greens([(R_ + .15, .70, 28.2), (R_ + .13, .45, 28.4)], 10, 40, 1.4, .4)
    for i, u in enumerate((.045, .955)): lantern_(P(u, .47, 26.6), 1.05, 2 + i)
    def teal_cap(bb, ms):
        k = len(ms); ms += [mt('gcap', '#18c4a8', .45, .1), mt('gdot', '#ffffff', .5, .15)]
        bb.lathe([(1.0, 5.1), (.92, 5.45), (.55, 5.85), (.02, 6.0)], k, 20); [bb.ball((.75 * cos(a), .75 * sin(a), 5.62), .14, k + 1, 8, 6) for a in np.linspace(0, 2 * pi, 7)]
    def cone(bb, ms):
        k = len(ms); ms.append(mt('gcone', '#f0c8d8', .5, .1)); bb.lathe([(.8, 5.2), (.42, 5.7), (.02, 6.5)], k, 18)
    for nm, u, sh, pa, ex in (('f3_g1', .215, '#f4b41c', '#a81c14', teal_cap), ('f3_g2', .775, '#e828b8', '#2a4cb0', cone)):
        Pp = person(nm, sh, sh, pa, hair='#4a2408', extra=ex); r = Pp['root']; p = C.floor(u, .745, z); r.location = p; r.scale = (C.tall(p, .14) / 5.45,) * 3; r.rotation_euler.z = atan2(-p.y, -6 - p.x)
    Pp = buddy('f3_me'); r = Pp['root']; p = C.floor(.455, .935, z); r.location = p; r.scale = (C.tall(p, .235) / 5.45,) * 3; r.rotation_euler.z = atan2(p.y * .4, p.x + 6.0); mossback(Pp, 7)
    spear('spear1'); spear('spear2')

def build_wall():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c; cam.clip_end = 600
    set_globals(0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0}); mural(); door()
    S = bpy.context.scene; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = hexc('#ffe0a8'); bg.inputs[1].default_value = .75
    for name, rot, en, col in (('sun', (.45, -.82, 0), 3.4, '#ffe8b0'), ('sun2', (-.8, -.5, 0), 1.0, '#fff4d8')):
        l = bpy.data.lights.new(name, 'SUN'); l.energy = en; l.color = hexc(col)[:3]; l.angle = .05; o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.rotation_euler = rot

def pose_wall(t):
    s = cut3(t); t0, t1 = span3(s); u = (t - t0) / (t1 - t0); O = bpy.data.objects
    wallcam(s, 1.6 * ease(u) if s == 'F1' else 1.0 * ease(u))
    for o in O:
        if o.name.startswith('fx'): o.hide_render = True
    P = sorted((o for o in O if o.name.startswith('f1_' if s == 'F1' else 'f3_') and o.parent is None and o.type == 'EMPTY'), key=lambda o: o.name)
    for o in P:
        if 'b' not in o: o['b'] = list(o.location)
    cam = O['cam']; bpy.context.view_layer.update()
    if s == 'F1':
        for i, o in enumerate(P):
            q = t - .25 * i; stay(rig(o), t, o['b'], look=(-.30 * sm((q - .1) / .6), .30 * sin(t * 1.5 + i * 2.2), .05 * i - .05), twist=.10 * sin(t * 1.1 + i))
        me = min(P, key=lambda o: abs(screen_u(cam, o) - .5)); w = spring((t - .55) / 1.0, 1.5, 5.5); rig(me).bend('armR', (-.25 * w, -2.0 * w, 0), .35 - .15 * w, .1)
        sun(cam, 'rim', 1.6, '#ffe0a0', .9, .8); air(cam, 'F1', t, [('rays', '#ffdf98', .42, 24), ('rays', '#fff0c8', .14, 9)])
        flock(cam, 'F1', t, [('blue', .055, [(-.3, 1.1, .55, 15), (.7, .84, .40, 16), (1.4, .66, .22, 18), (2.2, .4, .1, 20)]), ('yellow', .040, [(-.2, .1, .1, 18), (1, .22, .24, 18), (2.2, .1, .5, 16)])]); drift(cam, 'F1', t, 26, ('#ffe28a', '#fff4c4'), .004, (8, 22), .03, 4, glow=2.0)
        return
    if s != 'F3': return
    # two guards bring their spears across the door, hands on the shafts
    e = spring((t - 4.02) / .62, 1.55, 6.0) if t > 4.02 else 0; ant = .10 * sm((t - 3.80) / .16) * (1 - sm((t - 3.98) / .12)); knock = math.exp(-max(0, t - 4.32) * 7) * (t > 4.32); O_ = {}
    me = min(P, key=lambda o: abs(screen_u(cam, o) - .5)); G = sorted((o for o in P if o is not me), key=lambda o: screen_u(cam, o))
    for nm, u0, u1, x in (('spear1', .315, .575, 26.25), ('spear2', .645, .425, 26.6)):
        sd = 1 if nm == 'spear1' else -1; k = e - ant; foot = onx(u0 + ((.145 if nm == 'spear1' else .838) - u0) * k, .755, x); tip = onx(u0 + (u1 - u0) * k, .365, x); d = tip - foot; o = O[nm]; o.location = foot; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.scale = (d.length,) * 3; O_[nm] = (foot, tip)
    for i, o in enumerate(G):
        R = rig(o); foot, tip = O_['spear1' if i == 0 else 'spear2']; tw = (-.22 if i == 0 else .22) * e; stay(R, t, o['b'], arms=False, twist=tw, lean=.05 * e, look=(.05, -tw * .5, 0)); m = Matrix.LocRotScale(o.location, Euler(o.rotation_euler), o.scale); inv = m.inverted(); ax = (tip - foot); L = ax.length; ax.normalize(); sc = o.scale[0]
        # the hand on the door side never lets go; the other one swings over and joins it, so no hand ever jumps
        a, b_, sd = ('armL', 'armR', 1) if i == 0 else ('armR', 'armL', -1); at = lambda p: min(max((m @ Vector(p) - foot).dot(ax), .9 * sc), L * .6); qa = at((.6, sd * .9, 3.0)); qb = min(at((.6, -sd * .9, 2.6)), qa - .55 * sc)
        R.ik(a, inv @ (foot + ax * qa), maxs=1.7); w = sm((t - 4.03 - .03 * i) / .24); rest = Vector((.25, -sd * 1.75, 2.1)); g = rest.lerp(inv @ (foot + ax * max(.4, qb)), w); g.x += .5 * sin(pi * w); R.ik(b_, g, maxs=1.7)
    R = rig(me); r = spring((t - 4.20) / .55, 1.6, 6) if t > 4.2 else 0; stay(R, t, Vector(me['b']) + Vector((-1.1 * sm((t - 4.18) / .28), 0, .42 * me.scale[0] * math.exp(-((t - 4.28) / .07) ** 2))), look=(-.10, .22 * sin(t * 1.6) * (1 - min(1, r)), 0), lean=-.16 * r * math.exp(-max(0, t - 4.5) * 1.8))
    for k, sd in (('armL', 1), ('armR', -1)): R.bend(k, (sd * (.15 + .75 * r * math.exp(-max(0, t - 4.6) * 1.6)), -.4 * r, 0), .3 + .8 * r)
    m = cam.matrix_world.copy(); m.translation += Vector((0, 0, .10 * knock * sin(t * 70))); cam.matrix_world = m
    sun(cam, 'rim', 1.8, '#ffe0a0', -.9, .8); air(cam, 'F3', t, [('rays', '#ffdf98', .40, 24), ('rays', '#fff0c8', .12, 9)]); drift(cam, 'F3', t, 26, ('#ffe28a', '#fff4c4'), .004, (8, 22), .03, 4, glow=2.0)
    flock(cam, 'F3', t, [('orange', .050, [(3.3, -.1, .30, 17), (4.0, .14, .22, 18), (4.4, .22, .12, 19), (5.0, .5, .06, 20), (5.8, .8, .14, 20)])])

def screen_u(cam, o):
    p = cam.matrix_world.inverted() @ o.location; return .5 + p.x / -p.z / (2 * math.tan(cam.data.angle / 2) * 9 / 16)

# ───────────── the mayor in the hive ─────────────
def build_hall():
    O = bpy.data.objects; cam = O['cam']; aim(cam, (-50, 0, 52), (0, 0, 55.4), .70, .33, 36, 0); bpy.context.view_layer.update()
    def put(P, u, v, h):
        r = P['root']; p = unproject(cam, u, v, DECK); r.location = p; r.scale = (C.tall(p, h) / 5.45,) * 3; r.rotation_euler.z = atan2(cam.location.y - p.y, cam.location.x - p.x); wearing(P, 'F2'); return p
    q = put(mayor(), .50, .845, .40)
    put(person('cx_w', '#2a6ae0', '#f4f0e8', '#2858c0', hair='#c8461c'), .075, .72, .17); put(person('cx_m', '#e02018', '#e02018', '#5a2c0c', hair='#3a1c08'), .955, .72, .17)
    # a low cream rail behind him
    b = M([mt('rail', '#ffe8b0', .5, .12), mt('post', '#c87818', .55, .06, .2)])
    for v, r_ in ((.66, .012), (.69, .008)): a, c_ = C.atd(-.1, v - .02, (q - cam.location).length * 1.45), C.atd(1.1, v - .02, (q - cam.location).length * 1.45); b.tube([a, (a + c_) / 2 + Vector((3.0, 0, -.6)), c_], C.tall(a, r_) / 2, 0, 10)
    o = b.obj('cx_rail'); o['cx'] = 'F2'

def pose_hall(t):
    t0, t1 = span3('F2'); u = (t - t0) / (t1 - t0); O = bpy.data.objects; shots.pose(1.3 + .4 * u); cam = O['cam']
    for o in O:
        n = o.name
        if n.startswith(('hero', 'arm', 'flowers', 'ladybug', 'dragonfly', 'lw', 'dw')) and o.type in ('MESH', 'EMPTY') and 'cx' not in o: o.hide_render = True
        if 'cx' in o: o.hide_render = o['cx'] != 'F2'
    aim(cam, (-50 + 2.5 * ease(u), 0, 52), (0, 0, 55.4), .70, .33, 36, 0); bpy.context.view_layer.update()
    for o in O:
        if o.name.startswith('fx'): o.hide_render = True
    for nm in ('st_mayor', 'cx_w', 'cx_m'):
        o = O[nm]
        if 'b' not in o: o['b'] = list(o.location)
    # one rule: the finger goes up, beats the words, the head goes with it
    R = rig('st_mayor'); w = spring((t - 1.95) / .75, 1.5, 5.5); bt = max(0, sin((t - 2.25) * 2 * pi * 1.7)) ** 2 * (t > 2.25); stay(R, t, R.root['b'], look=(-.06 + .16 * bt, .16 * sin(t * 2.2), .06 * sin(t * 3)), twist=.14 * w, lean=.05 * bt); R.bend('armR', (-.25 - .1 * w, -.3 - 2.25 * w + .28 * bt, 0), .35 + .30 * bt, .1); R.bend('armL', (.45, .25 * w, 0), .75 + .1 * sin(t * 3))
    stay(rig('cx_w'), t, O['cx_w']['b'], look=(-.05, -.45, .05)); W = rig('cx_m'); stay(W, t, O['cx_m']['b'], look=(-.05 + .16 * max(0, sin((t - 2.6) * 11)) * (t > 2.6), .45, 0))
    sun(cam, 'rim', 2.6, '#ffe8a8', .7, .7); air(cam, 'F2', t, [('haze', '#e8b050', .24, 62), ('rays', '#ffe49a', .38, 44), ('rays', '#fff0c0', .12, 12)])
    flock(cam, 'F2', t, [('pink', .045, [(1.8, -.1, .36, 22), (2.6, .16, .28, 24), (3.6, .30, .12, 28)]), ('yellow', .040, [(1.8, 1.1, .7, 18), (2.7, .90, .56, 20), (3.6, .84, .40, 22)])])

# ───────────── the last leaf ─────────────
def build_leaf():
    cam = C.setcam('B1')
    for o in list(bpy.data.objects):
        if 'cx' in o and o.parent is None:
            for q in [o] + list(o.children_recursive): q.hide_render = True
    for nm, mk, u, v in (('f4_me', buddy, .335, .695), ('f4_friend', friend, .548, .70)):
        P = mk(nm); wearing(P, 'F4'); r = P['root']; p = C.floor(u, v); r.location = p; r.scale = (C.tall(p, .138) / 5.45,) * 3; r.rotation_euler.z = atan2(p.y - cam.location.y, p.x - cam.location.x); mossback(P, len(nm))
    bm = mushmesh('bluem', simple('bluecap', '#22d8f4', .35, .6, 0, .08, .2, haze=False), random.Random(4))
    p = C.floor(.775, .735); o = place(bm, p, 1.0, C.tall(p, .135) / 2.0, name='f4_mush')
    b = M([mt('bw', '#18a0f0', .35, .3), mt('bk', '#101828', .5)])
    for q in (-1, 1): b.ball((0, q * .55, .12), (.34, .55, .05), 0, 12, 8); b.ball((-.42, q * .38, .06), (.24, .34, .05), 0, 10, 8)
    b.ball((-.1, 0, .1), (.55, .08, .08), 1, 10, 8); b.obj('f4_fly')

def bark(o, p, R=.55):
    """height of the branch under the feet, smoothed so that walking over the bark does not shake the body"""
    g = bpy.data.objects['branch_path']; inv = g.matrix_world.inverted(); d = (inv.to_3x3() @ Vector((0, 0, -1))).normalized(); sc = o.scale[0]; h = o.rotation_euler.z if 'h' not in o else o['h']
    fw = Vector((cos(h), sin(h), 0)); sd = Vector((-fw.y, fw.x, 0)); H = []; W = []
    for i in range(-3, 4):
        for j in (-1, 0, 1):
            q = Vector((p[0], p[1], 0)) + fw * (i * .3 * R * 3) * sc + sd * (j * .5) * sc; ok, l, n, k = g.ray_cast(inv @ Vector((q.x, q.y, 8)), d)
            if ok: w = math.exp(-(i / 1.6) ** 2); H.append((g.matrix_world @ l).z * w); W.append(w)
    return sum(H) / sum(W) - .03 * sc if W else p[2]

def pose_leaf(t):
    t0, t1 = span3('F4'); u = (t - t0) / (t1 - t0); O = bpy.data.objects; cam = C.setcam('B1'); m = cam.matrix_world.copy(); f = m.to_3x3() @ Vector((0, 0, -1))
    for o in O:
        if 'cx' in o: o.hide_render = o['cx'] != 'F4'
        if o.name == 'tm' or o.name.startswith('tm.'): o.hide_render = True
        if o.name.startswith('lf'):
            p = m.inverted() @ o.location; v = .5 - p.y / -p.z / (2 * math.tan(cam.data.angle / 2)); o.hide_render = v < (.12 if p.x / -p.z < 0 else .21)  # open sky above, higher mound on the left
    b = O['f4_fly']; b.location = C.atd(.17 + .06 * u, .405 - .015 * sin(u * 5), 24); s = C.tall(b.location, .046) / 1.6
    b.scale = (s, s * (.45 + .55 * abs(cos(t * 16))), s); b.rotation_euler = (.5, -.35, .5)
    for o in O:
        if o.name.startswith('fx'): o.hide_render = True
    for i, nm in enumerate(('f4_me', 'f4_friend')):
        o = O[nm]
        if 'b' not in o: o['b'] = list(o.location)
        R = rig(o); sc = o.scale[0]; h = o.rotation_euler.z if 'h' not in o else o['h']; o['h'] = h; fw = Vector((cos(h), sin(h), 0)); path = lambda x, o=o, fw=fw, sc=sc, i=i: Vector(o['b']) - fw * (3.0 * sc) * (1 - cruise((x - 4.9) / (1.55 + .15 * i), .25)); here = path(t); gz = bark(o, here)
        if t < 6.45 + .15 * i: go(R, path, t, 4.8, z=gz, look=(-.18, .25 * sin(t * 2 + i), 0))
        else: stay(R, t, (here.x, here.y, gz), look=(-.38 * sm((t - 6.5 - .15 * i) / .5), .55 * (-1 if i == 0 else 1) * sm((t - 7.05) / .35) * (1 - sm((t - 7.75) / .3)), .05))
        o.rotation_euler.z = h
        if i == 0: w = spring((t - 6.65) / .9, 1.4, 5.5); R.bend('armR', (-.15 - .2 * w, -2.35 * w, 0), .3, .1)
    m.translation = m.translation + f * 2.0 * ease(u); cam.matrix_world = m; bpy.context.view_layer.update()
    sun(cam, 'rim', 4.0, '#fff2b0', -.75, .62); air(cam, 'F4', t, [('haze', '#f4f080', .28, 47), ('haze', '#d8f070', .12, 41), ('rays', '#fff0a0', .30, 38), ('rays', '#fff4c0', .08, 14)]); drift(cam, 'F4', t, 26, ('#9adc3c', '#e8f070', '#ffd850'), .010, (30, 46), .09, 8)
    flock(cam, 'F4', t, [('orange', .042, [(5.4, 1.1, .5, 26), (6.4, .82, .44, 27), (7.3, .66, .50, 28), (8.2, .5, .38, 30)]), ('pink', .034, [(5.4, .5, .4, 34), (6.8, .36, .52, 32), (8.2, .1, .56, 30)])])

LOADED = [None]
def load(s):
    which = {'F1': 'wall', 'F2': 'hive', 'F3': 'wall', 'F4': 'branch'}[s]
    if LOADED[0] == which: return
    LOADED[0] = which; MATS.clear(); forget(); bpy.ops.wm.open_mainfile(filepath=CACHE + '/%s.blend' % which)
    if which == 'hive': build_hall()
    if which == 'branch': C.CAMS['B1'] = ((-31, 0, 13), (12, 0, 3), .50, .56, 48); C.OY['B1'] = 0; build_leaf()

def frame(t, out, W, spp, thr=0):
    s = cut3(t); load(s); {'F1': pose_wall, 'F2': pose_hall, 'F3': pose_wall, 'F4': pose_leaf}[s](t); cfg(W, spp, thr)
    if s != 'F2': c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; c.transparent_max_bounces = 24
    bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': build_wall(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/wall.blend', compress=False); print('BUILD', sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if not os.path.exists(f): frame(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
