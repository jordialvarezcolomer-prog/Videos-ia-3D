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
    b.grid(rows, lambda r, c: 1 if r > moss + 2 * sin(c * .3) else 0, True); b.obj('wall%d' % int(z))
def motes(z, seed, n=110):
    r = random.Random(seed); b = M([mt('mote%d' % seed, '#fff8d8', .4, 3.0, 0)])
    for _ in range(n): u, v, x = r.random(), r.random() * .72, r.uniform(8, 27); b.ball(onx(u, v, x), r.uniform(.018, .06), 0, 6, 4)
    o = b.obj('motes%d' % int(z)); o.visible_shadow = False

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
    for q in (-1, 1): b.tube([P(.815 - q * .065, .545, X), P(.815 + q * .065, .625, X)], .2, 3, 10)
    b.ball(P(.815, .548, X), .34, 2, 12, 10); b.tube([P(.815, .57, X), P(.815, .615, X)], .2, 2, 8)
    b.tube([P(.075, .70, 29), P(.10, .45, 29.4), P(.185, .19, 30)], [.85, .7, .6], 4, 14); b.tube([P(.93, .70, 29), P(.905, .45, 29.4), P(.825, .19, 30)], [.85, .7, .6], 4, 14)
    b.obj('carving'); motes(z, 3)
    # the three looking at it, from behind
    for nm, mk, u, v, h in (('f1_friend', friend, .15, .975, .31), ('f1_me', buddy, .66, 1.06, .34), ('f1_third', None, .955, 1.0, .29)):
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
    for g, rad, mi, x in ((.062, 1.75, 6, 29.6), (.135, .7, 7, 28.6)):
        pts = [(L - g, .76)] + [arch(a, g) for a in np.linspace(0, pi, 40)] + [(R_ + g, .76)]
        b.tube([P(u, v, x) for u, v in pts], rad, mi, 16)
    c = P(.50, .448, 29.2); rr = C.tall(c, .046)
    b.tube([c + Vector((.3, 0, 0)), c], rr, 4, 40); b.ball(c, (.16, rr, rr), 4, 30, 16); b.box(tuple(c + Vector((-.2, 0, 0))), (.1, rr * 1.2, rr * .3), 5, b=.03)
    r_ = random.Random(8)
    for side in (L - .12, R_ + .12):
        for _ in range(46): b.ball(P(side + r_.uniform(-.045, .045), r_.uniform(.43, .56), 28.2), (.25, r_.uniform(.25, .6), r_.uniform(.5, 1.1)), 7, 8, 6)
    b.obj('gate'); motes(OZ['F3'], 4, 60)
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
        if o.name.startswith(('f1_', 'f3_')) and o.parent is None and o.type == 'EMPTY':
            k = kids(o); w = .04 * sin(t * 2.3 + len(o.name)); k['armL'].rotation_euler = (.14 + w, 0, 0); k['armR'].rotation_euler = (-.14 - w, 0, 0)
    if s != 'F3': return
    # the two spears stand upright and cross in front of the door
    e = ease((t - 4.1) / .45)
    for nm, u0, u1, x in (('spear1', .315, .575, 27.0), ('spear2', .645, .425, 26.6)):
        foot = onx(u0 + ((.12 if nm == 'spear1' else .88) - u0) * e, .755, x); tip = onx(u0 + (u1 - u0) * e, .365, x); d = tip - foot; o = O[nm]
        o.location = foot; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.scale = (d.length,) * 3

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
    k = kids(O['st_mayor']); k['armR'].rotation_euler = (-.5, -1.9 - .12 * sin(t * 6), 0); k['armL'].rotation_euler = (.18 + .03 * sin(t * 2), 0, 0)

# ───────────── the last leaf ─────────────
def build_leaf():
    cam = C.setcam('B1')
    for o in list(bpy.data.objects):
        if 'cx' in o and o.parent is None:
            for q in [o] + list(o.children_recursive): q.hide_render = True
    for nm, mk, u, v in (('f4_me', buddy, .315, .695), ('f4_friend', friend, .505, .70)):
        P = mk(nm); wearing(P, 'F4'); r = P['root']; p = C.floor(u, v); r.location = p; r.scale = (C.tall(p, .138) / 5.45,) * 3; r.rotation_euler.z = atan2(p.y - cam.location.y, p.x - cam.location.x); mossback(P, len(nm))
    bm = mushmesh('bluem', simple('bluecap', '#22d8f4', .35, .6, 0, .08, .2, haze=False), random.Random(4))
    p = C.floor(.775, .735); o = place(bm, p, 1.0, C.tall(p, .135) / 2.0, name='f4_mush')
    b = M([mt('bw', '#18a0f0', .35, .3), mt('bk', '#101828', .5)])
    for q in (-1, 1): b.ball((0, q * .55, .12), (.34, .55, .05), 0, 12, 8); b.ball((-.42, q * .38, .06), (.24, .34, .05), 0, 10, 8)
    b.ball((-.1, 0, .1), (.55, .08, .08), 1, 10, 8); b.obj('f4_fly')

def pose_leaf(t):
    t0, t1 = span3('F4'); u = (t - t0) / (t1 - t0); O = bpy.data.objects; cam = C.setcam('B1'); m = cam.matrix_world.copy(); f = m.to_3x3() @ Vector((0, 0, -1))
    for o in O:
        if 'cx' in o: o.hide_render = o['cx'] != 'F4'
        if o.name == 'tm' or o.name.startswith('tm.'): o.hide_render = True
        if o.name.startswith('lf'):
            p = m.inverted() @ o.location; v = .5 - p.y / -p.z / (2 * math.tan(cam.data.angle / 2)); o.hide_render = v < (.12 if p.x / -p.z < 0 else .21)  # open sky above, higher mound on the left
    b = O['f4_fly']; b.location = C.atd(.17 + .06 * u, .405 - .015 * sin(u * 5), 24); s = C.tall(b.location, .046) / 1.6
    b.scale = (s, s * (.45 + .55 * abs(cos(t * 16))), s); b.rotation_euler = (.5, -.35, .5)
    for i, nm in enumerate(('f4_me', 'f4_friend')):
        k = kids(O[nm]); w = .05 * sin(t * 2.2 + i * 2); k['armL'].rotation_euler = (.25 + w, 0, 0); k['armR'].rotation_euler = (-.25 - w, 0, 0)
    m.translation = m.translation + f * 2.0 * ease(u); cam.matrix_world = m

LOADED = [None]
def load(s):
    which = {'F1': 'wall', 'F2': 'hive', 'F3': 'wall', 'F4': 'branch'}[s]
    if LOADED[0] == which: return
    LOADED[0] = which; MATS.clear(); bpy.ops.wm.open_mainfile(filepath=CACHE + '/%s.blend' % which)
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
