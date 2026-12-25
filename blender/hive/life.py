"""Act 2: life in the tree. H1 hanging bridge, H2 mushroom lift, H3 leaf farm, H4 rainwater, H5 glowing street, H6-H7 ladybug.
H1, H2, H6, H7 reuse hive.blend (H5 its street); H3 and H4 are their own set (farm.blend).
usage: python life.py build | still out W spp t… | seq out W spp first last step   (t = seconds inside the act)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from climb import *
from assets import ladybug, dragonfly
from hive import bridge, catenary
import bmesh

CUTS2 = [(0, 1.8, 'H1'), (1.8, 3.8, 'H2'), (3.8, 5.6, 'H3'), (5.6, 7.4, 'H4'), (7.4, 10.4, 'H5'), (10.4, 12.2, 'H6'), (12.2, 14.01, 'H7')]
def cut2(t): return next((n for a, b, n in CUTS2 if a <= t < b), 'H7')
def span2(s): return next((a, b) for a, b, n in CUTS2 if n == s)
def stand(P, p, s, face=None, cam=None):
    r = P['root']; r.location = p; r.scale = (s,) * 3
    if face is None: face = atan2(cam.location.y - p.y, cam.location.x - p.x)
    r.rotation_euler.z = face; return r
def walk(r, t, ph, amp=.5):
    k = kids(r); q = sin(t * 8 + ph) * amp; k['legL'].rotation_euler = (0, q, 0); k['legR'].rotation_euler = (0, -q, 0); k['armL'].rotation_euler = (.14, -q, 0); k['armR'].rotation_euler = (-.14, q, 0)

# ───────────── on the hive ─────────────
HCAM = {'H1': ((-44, 4, 66), (0, 0, 55), 1.0, .12, 46), 'H2': ((-46, 0, 52), (0, 0, 55.6), .56, .10, 46),
        'H6': ((-46, -1, 55), (0, 0, 55.6), .66, .25, 46), 'H7': ((-46, 2, 62), (0, 0, 55.6), .90, .12, 50)}
def hcam(s, u):
    pos, P, a, b, fov = HCAM[s]; cam = bpy.data.objects['cam']; e = ease(u)
    dp = {'H1': (3.0, -.6, -.8), 'H2': (0, 0, 2.6), 'H6': (2.0, 0, -.3), 'H7': (1.5, -1.0, -1.0)}[s]
    aim(cam, (pos[0] + dp[0] * e, pos[1] + dp[1] * e, pos[2] + dp[2] * e), P, a, b, fov, 0); bpy.context.view_layer.update(); return cam

def lady_with_riders(name, tag):
    o, W = ladybug('#e01810', '#1f9a3a', name); bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in (2, 3, 4)], context='FACES'); bm.to_mesh(o.data); bm.free()
    for i, (mk, x) in enumerate(((buddy, .28), (friend, -.5))):
        P = mk(tag + 'r%d' % i); r = P['root']; r.parent = o; s = .23; r.location = (x, 0, .84 - 2.0 * s); r.scale = (s,) * 3
        k = kids(r); k['legL'].rotation_euler = (.25, -1.45, 0); k['legR'].rotation_euler = (-.25, -1.45, 0); k['armL'].rotation_euler = (.2, -.9, 0); k['armR'].rotation_euler = (-.2, -.9, 0); wearing(P, tag)
    o['cx'] = tag
    for q in o.children_recursive: q['cx'] = tag
    return o, W

def night_lights():
    S = bpy.context.scene
    def lamp(name, kind, loc, en, col, size=1.0, rot=None):
        l = bpy.data.lights.new(name, kind); l.energy = en; l.color = hexc(col)[:3]
        if kind == 'SUN': l.angle = .05
        else: l.shadow_soft_size = size
        o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = rot or (0, 0, 0); S.collection.objects.link(o); o.hide_render = True
    lamp('sn_moon', 'SUN', (600, 0, 90), .7, '#3a58ff', rot=(.5, .4, 0))
    for i, y in enumerate(range(4, 80, 9)):
        lamp('sn_w%d' % i, 'POINT', (600 - 7 + 14 * (i % 2), y, 6.5), 1500, '#ffa040', 1.0); lamp('sn_c%d' % i, 'POINT', (600 + 8 - 16 * (i % 2), y + 4, 9.0), 1700, '#28d0ff' if i % 3 else '#d048ff', 1.5)

def festive():
    """what the night adds to the street: strings of bulbs and flags, tall glowing mushrooms and the narrator walking"""
    shots.pose(9.2); bpy.context.view_layer.update(); cam = bpy.data.objects['cam']; r = random.Random(21)
    b = M([mt('nsrope', '#140c10', .8, 0), mt('nsbulb', '#ffd070', .4, 6.0, 0)] + [mt('nsflag%d' % i, c, .5, .35) for i, c in enumerate(('#f43c8c', '#ffc414', '#20c8e8', '#8c48f0', '#48d830'))])
    for k, (v, d, sag) in enumerate(((.335, 17, .045), (.40, 25, .035), (.455, 36, .025), (.49, 52, .018), (.51, 70, .012))):
        P = [C.atd(-.15 + 1.3 * q, v - .03 * q + sag * 4 * q * (1 - q), d) for q in np.linspace(0, 1, 28)]; h = C.tall(P[14], .011)
        b.tube(P, h * .09, 0, 4)
        for i in range(1, 27):
            if k % 2 == 0: b.ball(P[i] - Vector((0, 0, h * .55)), h * .36, 1, 8, 6)
            else: a, c_ = P[i], P[i].lerp(P[i + 1], .8); b.add([a, c_, (a + c_) / 2 - Vector((0, 0, h * 2.0))], [(0, 1, 2)], 2 + i % 5, False)
    o = b.obj('cx_strings'); o['cx'] = 'H5'; o.visible_shadow = False
    SH = [mushmesh('ng%d' % i, simple('ngm%d' % i, col, .35, .5, 0, .1, .2, haze=False), random.Random(i + 5)) for i, col in enumerate(('#18d8f8', '#f458c0', '#9050ff'))]
    for i, (u, v, h, k) in enumerate(((.06, .70, .36, 0), (.20, .615, .20, 1), (.92, .66, .27, 2), (.80, .60, .17, 0), (.33, .575, .10, 2), (.69, .57, .09, 1))):
        q = C.floor(u, v); o = place(SH[k], q, i * 1.3, C.tall(q, h) / 2.0, name='cx_nm%d' % i); o['cx'] = 'H5'
    def stripes(bb, ms):
        k = len(ms); ms.append(mt('beeink', '#1c1006', .5))
        for z in (2.55, 3.25): bb.box((0, 0, z), (1.05, 2.04, .34), k, b=.03)
    E = person('cx_bee', '#ffd21c', '#ffd21c', '#2a1a08', hair='#f4d070', extra=stripes); wearing(E, 'H5'); q = C.floor(.56, .775); stand(E, q, C.tall(q, .15) / 5.45, cam=cam)
    P = buddy('cx_n'); wearing(P, 'H5'); q = C.floor(.27, .835); stand(P, q, C.tall(q, .25) / 5.45, cam=cam)

def build_side2():
    O = bpy.data.objects; cam = O['cam']
    wood = [mt('br1', '#e8a43c', .55, .1, .2), mt('brrope', '#f8e4b0', .65, .14), mt('br2', '#c47c1c', .55, .08, .2), mt('brbulb', '#fff0c0', .4, 2.0, 0)]
    # H1: a long bridge running from under the camera to the far wall, three people coming along it
    hcam('H1', .4); p, q = at(cam, .02, 1.12, 17), at(cam, .66, .385, 58)
    b = M(wood); bridge(b, p, q, 2.2, 3.4, True, .75, True); o = b.obj('cx_bridge'); o['cx'] = 'H1'
    for i, (nm, mk) in enumerate((('cx_w0', buddy), ('cx_w1', friend), ('cx_w2', None))):
        P = mk(nm) if mk else person(nm, '#8a28c8', '#8a28c8', '#24469a', hair='#1c0c04'); wearing(P, 'H1')
    O['cx_bridge']['p'] = list(p); O['cx_bridge']['q'] = list(q)
    # H2: the lift, a mushroom cap over a basket hanging from four ropes
    hcam('H2', .5); c = at(cam, .50, .55, 25); U = C.tall(c, .34) / 9.0
    b = M([mt('lfred', '#e8200c', .3, .08), mt('lfwhite', '#fff6e0', .45, .16), mt('lfgill', '#f8e4b0', .7, .2), mt('lfwood', '#c87c18', .5, .08, .2), mt('lfwood2', '#8a4a0a', .55, .05, .2), mt('lfrope', '#f0d090', .7, .12)])
    b.lathe([(3.6, 4.6), (3.4, 5.2), (2.6, 6.2), (1.4, 6.8), (.02, 7.0)], 0, 48); b.lathe([(3.6, 4.6), (3.3, 4.5), (.02, 4.9)], 2, 48)
    r = random.Random(3)
    for _ in range(22):
        a = r.uniform(0, 6.3); k = r.uniform(.1, .85); rr = float(np.interp(k, [0, .2, .55, .85, 1], [3.55, 3.2, 2.3, 1.2, 0])); z = float(np.interp(k, [0, .2, .55, .85, 1], [4.85, 5.55, 6.35, 6.85, 7.0])); sz = r.uniform(.2, .42); b.ball((rr * cos(a), rr * sin(a), z), (sz, sz, sz * .45), 1, 10, 6)
    b.lathe([(.02, -.3), (2.7, -.25), (2.8, .1), (.02, .1)], 3, 36)
    for k in range(20): a = 2 * pi * k / 20; b.tube([(2.65 * cos(a), 2.65 * sin(a), 0), (2.65 * cos(a), 2.65 * sin(a), 1.35)], .09, 4, 6)
    for zz in (.6, 1.4): b.tube([(2.68 * cos(a), 2.68 * sin(a), zz) for a in np.linspace(0, 2 * pi, 40)], .13, 3, 8)
    for a in (.8, 2.35, 3.95, 5.5): b.tube([(2.5 * cos(a), 2.5 * sin(a), 0), (2.2 * cos(a), 2.2 * sin(a), 4.7)], .15, 4, 8)
    for a in (.4, 2.75, 3.55, 5.9): b.tube([(3.3 * cos(a), 3.3 * sin(a), 4.8), (2.2 * cos(a), 2.2 * sin(a), 44)], .1, 5, 6); b.tube([(2.75 * cos(a), 2.75 * sin(a), -.2), (3.4 * cos(a), 3.4 * sin(a), -30)], .08, 5, 6)
    lift = b.obj('cx_lift'); lift['cx'] = 'H2'; lift.location = c - Vector((0, 0, 3.0 * U)); lift.scale = (U,) * 3; lift['z'] = lift.location.z
    for nm, P, y in (('cx_l0', buddy('cx_l0'), 1.05), ('cx_l1', person('cx_l1', '#e83c8a', '#e83c8a', '#7a2ab0', hair='#d8d4d0'), -1.05)):
        r_ = P['root']; r_.parent = lift; r_.location = (-.7, y, .1); r_.scale = (.66,) * 3; r_.rotation_euler.z = atan2(cam.location.y - c.y, cam.location.x - c.x); wearing(P, 'H2')
    # H6: the ladybug waiting on a wooden balcony
    hcam('H6', .4); o, W = lady_with_riders('lbA', 'H6'); o.name = 'cx_lady6'
    d = C.atd(.47, .76, 1.0) - cam.location; dist = 20.0; p = cam.location + d * dist; o.location = p; s = C.tall(p, .46) / 2.3; o.scale = (s,) * 3; o['z'] = p.z
    b = M([mt('bal1', '#e89830', .55, .1, .2), mt('bal2', '#b86c14', .55, .06, .2), mt('balrope', '#f8e4b0', .65, .12)]); zf = p.z - .62 * s; ax = Vector((cam.location.x - p.x, cam.location.y - p.y, 0)).normalized(); side = Vector((-ax.y, ax.x, 0))
    for i in range(-8, 9):
        c0 = Vector((p.x, p.y, zf - .25)) + side * (i * 1.05); b.tube([c0 + ax * 15 , c0 - ax * 2.6], .5, i % 2, 4)
    rail = [Vector((p.x, p.y, zf)) - ax * 2.8 + side * y for y in np.linspace(-9, 9, 9)]
    for q_ in rail: b.tube([q_, q_ + Vector((0, 0, 2.4))], .26, 1, 10); b.ball(q_ + Vector((0, 0, 2.6)), .34, 0, 10, 8)
    for h in (1.2, 2.1): b.tube([q_ + Vector((0, 0, h - .2 * (k % 2))) for k, q_ in enumerate(rail)], .13, 2, 8)
    o = b.obj('cx_balcony'); o['cx'] = 'H6'
    # H7: the same ladybug in the air
    o, W = lady_with_riders('lbB', 'H7'); o.name = 'cx_lady7'

def pose_side2(t):
    s = cut2(t); t0, t1 = span2(s); u = (t - t0) / (t1 - t0); O = bpy.data.objects; shots.pose(1.3 + .4 * u)
    for o in O:
        n = o.name
        if 'cx' in o: o.hide_render = o['cx'] != s; continue
        if n.startswith(('hero', 'arm', 'flowers', 'ladybug', 'dragonfly', 'lw', 'dw', 'deck')) and o.type in ('MESH', 'EMPTY'): o.hide_render = True
        if n.startswith('dbridges'): o.hide_render = True
        if n.startswith('nbridges') and o.type in ('MESH', 'EMPTY'): o.hide_render = False
    cam = hcam(s, u)
    if s == 'H1':
        br = O['cx_bridge']; p, q = Vector(br['p']), Vector(br['q']); face = atan2(p.y - q.y, p.x - q.x); side = Vector((-(q - p).y, (q - p).x, 0)).normalized()
        for i, (nm, k0, off) in enumerate((('cx_w0', .22, -.6), ('cx_w1', .29, .7), ('cx_w2', .55, 0.0))):
            k = k0 - .055 * u; pt = p.lerp(q, k) - Vector((0, 0, 4 * 2.2 * k * (1 - k))) + side * off; r = stand({'root': O[nm]}, pt, .50, face); walk(r, t, i * 2, .45); r.location.z += .05 + abs(sin(t * 8 + i * 2)) * .06
    if s == 'H2':
        L = O['cx_lift']; L.location.z = L['z'] + 3.2 * ease(u); L.rotation_euler = (.012 * sin(t * 3), .012 * cos(t * 2.4), 0)
        k = kids(O['cx_l0']); k['armL'].rotation_euler = (.3, -.3, 0)
    if s in ('H6', 'H7'):
        o = O['cx_lady6' if s == 'H6' else 'cx_lady7']; flap = sin(t * (7 if s == 'H6' else 42))
        for p_ in (c for c in o.children if c.name.startswith('lw')):
            sg = 1 if p_.location.y > 0 else -1; p_.rotation_euler = (0, 0, 0); p_.matrix_basis = Matrix.Translation(p_.location) @ Matrix.Rotation(sg * (.55 + flap * (.1 if s == 'H6' else .5)), 4, 'X') @ Matrix.Rotation(sg * 1.9, 4, 'Z')
        if s == 'H6':
            d = cam.location - o.location; o.rotation_euler = (0, .03 * sin(t * 3), atan2(d.y, d.x) - .65); o.location.z = o['z'] + .08 * abs(sin(t * 4))
        else:
            e = ease(u); p = at(cam, .36 + .24 * e, .66 - .10 * e, 26 - 7 * e); o.location = p + Vector((0, 0, .25 * sin(t * 5))); o.scale = (C.tall(p, .27 + .08 * e) / 2.3,) * 3
            d = cam.location - p; o.rotation_euler = (.10 * sin(t * 3), -.08, atan2(d.y, d.x) + .75)

def pose_night(t):
    """the night street of act 1, seen from higher up"""
    t0, t1 = span2('H5'); u = (t - t0) / (t1 - t0); O = bpy.data.objects; shots.pose(8.45 + 1.5 * u); cam = O['cam']
    for o in O:
        if 'cx' in o: o.hide_render = o['cx'] != 'H5'
    walk(O['cx_n'], t, 0, .45); walk(O['cx_bee'], t, 2, .4)
    # same street after dark: moon, lit windows and the glow of the mushrooms
    shots.look('night', t); p = cam.matrix_world.translation.copy(); e = ease(u)
    for o in O:
        if o.name.startswith('X_'): o.hide_render = True
        if o.name.startswith('N_'): o.hide_render = True
        if o.name.startswith('sn_'): o.hide_render = False
    m = cam.matrix_world.copy(); m.translation = p + (m.to_3x3() @ Vector((0, 0, -1))) * (1.2 * e); cam.matrix_world = m

# ───────────── the leaf farm ─────────────
def build_farm():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c; cam.clip_end = 600
    set_globals(0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0}); r = random.Random(12)
    # the giant leaf that is the field: ribs and veins
    g = M([mt('field', '#7ccc18', .55, .1, .16), mt('vein', '#d4f45c', .5, .14), mt('field2', '#58a80c', .55, .06, .16)])
    g.add([(-60, -60, 0), (130, -40, 0), (150, 0, 0), (130, 40, 0), (-60, 60, 0)], [(0, 1, 2, 3, 4)], 0, False)
    g.tube([(-40, 0, -.1), (150, 0, -.1)], .5, 1, 8)
    for x in np.arange(-24, 120, 7.0):
        for q in (-1, 1): g.tube([(x, 0, -.02), (x + 9, q * 9, -.02), (x + 20, q * 22, -.02), (x + 34, q * 44, -.02)], [.22, .17, .11, .05], 1, 6)
    for _ in range(160): p = (r.uniform(-30, 110), r.uniform(-40, 40), 0); g.ball(p, (r.uniform(.5, 1.6), r.uniform(.5, 1.6), .015), 2, 10, 4)
    g.obj('field_leaf')
    # plank path
    b = M([mt('p1', '#eca850', .55, .1, .2), mt('p2', '#d88c34', .55, .08, .2)])
    for i, x in enumerate(np.arange(-28, 110, 1.55)): b.box((x, r.uniform(-.12, .12) - 1.0, .12), (1.3, 4.4, .24), i % 2, rot=Matrix.Rotation(r.uniform(-.03, .03), 4, 'Z'), b=.05)
    b.obj('path')
    # planter boxes with crops
    b = M([mt('box', '#b86a18', .55, .05, .22), mt('soil', '#4a2408', .9), mt('cg', '#4cb414', .5, .1, .14), mt('cg2', '#a4e828', .5, .14), mt('cr', '#f0302c', .4, .12), mt('co', '#ffaa14', .45, .14), mt('cp', '#f46ac0', .45, .14)])
    for ix, x in enumerate(np.arange(2, 96, 9.0)):
        for iy, y in enumerate((-16.5, -8.8, 7.0, 14.8, 23.0, -25.0)):
            x0 = x + (iy % 2) * 2.0
            for q in (-1, 1): b.box((x0, y + q * 2.3, .75), (6.6, .35, 1.5), 0, b=.08); b.box((x0 + q * 3.3, y, .75), (.35, 4.6, 1.5), 0, b=.08)
            b.box((x0, y, .55), (6.4, 4.4, 1.0), 1); kind = (ix + iy) % 3
            for _ in range(70 if x < 45 else 24):
                p = (x0 + r.uniform(-2.9, 2.9), y + r.uniform(-1.9, 1.9), 1.2 + r.uniform(0, .6 if kind else .3))
                if kind == 0: b.ball(p, r.uniform(.32, .55), 2 + r.randrange(2), 8, 6)
                elif kind == 1: b.ball(p, .4, 2, 8, 6); b.ball((p[0] - .3, p[1], p[2] + .25), .2, 4 + r.randrange(3), 8, 6)
                else: b.tube([(p[0], p[1], 1.0), (p[0] + r.uniform(-.3, .3), p[1] + r.uniform(-.3, .3), p[2] + 1.0)], .07, 3, 4); b.ball((p[0], p[1], p[2] + 1.0), .18, 5, 6, 5)
    b.obj('planters')
    # rain funnels on posts
    b = M([mt('fpost', '#c87c1c', .55, .06, .2), mt('funnel', '#18a890', .35, .1), mt('frim', '#c0f4e8', .3, .2), mt('tank', '#b86a18', .55, .06, .2)])
    FUN = ((13.0, -8.6), (19.0, -10.5), (16.5, 8.0), (34.0, 9.0), (46.0, -9.0))
    for x, y in FUN: b.tube([(x, y, 0), (x, y, 5.2)], .22, 0, 8); b.lathe([(.25, 4.9), (.45, 5.4), (1.9, 6.8)], 1, 28, c=(x, y, 0)); b.tube([(x + 1.9 * cos(a), y + 1.9 * sin(a), 6.8) for a in np.linspace(0, 2 * pi, 30)], .13, 2, 8); b.lathe([(.02, 0), (1.0, 0), (1.15, 1.6), (.02, 1.6)], 3, 20, c=(x, y, 0))
    b.obj('funnels')
    # leaves and branches over the field
    LM = C.leafmeshes()
    def cloud(cnt, x, y, z, idx, size, seed):
        rn = random.Random(seed)
        for _ in range(cnt): p = (rn.uniform(*x), rn.uniform(*y), rn.uniform(*z)); place(LM[rn.choice(idx)], p, sc=size * rn.uniform(.6, 1.25), name='lf', rot=(rn.uniform(-.9, .9), rn.uniform(-.5, .5), rn.uniform(-.8, .8)))
    cloud(130, (30, 70), (4, 36), (17, 34), (0, 1, 2, 3), 10.0, 1); cloud(70, (30, 70), (-36, -10), (20, 34), (0, 2, 5, 1), 10.0, 2)
    cloud(120, (100, 140), (-55, 55), (4, 30), (5, 6, 7, 1), 12.0, 3); cloud(30, (18, 34), (8, 26), (15, 24), (0, 1, 3), 7.0, 4)
    b = M([bark('fbark', 1.0, '#4a2a06', '#8a5a12', '#c08c34')]); b.tube([(30, -34, 25), (38, -8, 21), (50, 12, 24), (66, 34, 30)], [2.0, 1.6, 1.2, .7], 0, 10); b.tube([(24, 30, 14), (34, 16, 19), (44, 4, 27)], [1.1, .8, .4], 0, 8); b.obj('farm_branch')
    b = M([mt('lbA', '#e01810', .3, .05)]); o, W = ladybug('#e01810', '#2a50d0', 'far'); o.location = (62, -1.0, 1.6); o.scale = (2.4,) * 3; o.rotation_euler.z = pi; o.name = 'farlady'
    for p_, sd, _ in W: p_.matrix_basis = Matrix.Translation(p_.location) @ Matrix.Rotation(sd * .4, 4, 'X') @ Matrix.Rotation(sd * 1.9, 4, 'Z')
    df, W = dragonfly(); df.name = 'farfly'; df.scale = (1.3,) * 3
    # water: falling drops and a few resting on the leaf
    wm = mt('drop', '#c4f4ff', .06, .28, 0)
    b = M([wm])
    for _ in range(26): s = r.uniform(.25, .9); b.ball((r.uniform(-4, 40), r.choice((-1, 1)) * r.uniform(3.8, 6.0), s * .45), (s, s, s * .55), 0, 16, 10)
    b.obj('puddles')
    for i, (x, y) in enumerate(FUN[:3]):
        for k in range(4): b = M([wm]); b.lathe([(.02, 0), (.3, .12), (.34, .34), (.2, .62), (.02, 1.0)], 0, 16); o = b.obj('fd%d_%d' % (i, k)); o.location = (x, y, 8); o['x'] = x; o['y'] = y; o['k'] = k + i * .37
    for nm, mk in (('p_me', buddy), ('p_w1', None), ('p_w2', None), ('p_w3', friend)):
        if mk: mk(nm)
        elif nm == 'p_w1': person(nm, '#f4ecdc', '#f4ecdc', '#2a50a0', hair='#c8781c')
        else: person(nm, '#e02820', '#e02820', '#1e7a34', hair='#4a2408')
    S = bpy.context.scene; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; T = w.node_tree; T.nodes.clear(); n = N(T)
    lp = n.new('ShaderNodeLightPath'); bg = n.new('ShaderNodeBackground'); n.put(bg.inputs[0], n.mix(lp.outputs['Is Camera Ray'], hexc('#e4f8c0'), hexc('#f4f8a8'))); n.put(bg.inputs[1], n.add(.85, n.mul(lp.outputs['Is Camera Ray'], .15))); o = n.new('ShaderNodeOutputWorld'); T.links.new(bg.outputs[0], o.inputs[0])
    for name, rot, en, col in (('sun', (.5, -.6, 0), 3.4, '#fff4c4'), ('sun2', (-.9, -.5, 0), .9, '#e8ffc8')):
        l = bpy.data.lights.new(name, 'SUN'); l.energy = en; l.color = hexc(col)[:3]; l.angle = .05; o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.rotation_euler = rot

def pose_farm(t):
    s = cut2(t); t0, t1 = span2(s); u = (t - t0) / (t1 - t0); O = bpy.data.objects; cam = O['cam']; e = ease(u)
    if s == 'H3': aim(cam, (-23 + 4 * e, -1.0, 11.5 - .6 * e), (20, -1.0, 3.2), .52, .60, 52, 0)
    else: aim(cam, (-12 + 2.5 * e, 3.6, 10.0), (15, -6.5, 4.4), .46, .57, 50, 0)
    bpy.context.view_layer.update()
    def put(nm, xy, face, amp=0.0, ph=0.0, sc=.85):
        r = stand({'root': O[nm]}, Vector((xy[0], xy[1], .25)), sc, face); walk(r, t, ph, amp); return r
    if s == 'H3':
        put('p_me', (-3.0 + 2.6 * u, -.8), 0.0, .5); put('p_w1', (8.0, 4.2), -2.3, 0); put('p_w2', (20.0 - 1.5 * u, -4.6), pi - .3, .4, 2.0); put('p_w3', (31.0, 3.6), -1.9)
        for nm, a, sw in (('p_w1', -.9, 6), ('p_w3', -1.0, 5)): k = kids(O[nm]); k['armL'].rotation_euler = (.2, a + .2 * sin(t * sw), 0); k['armR'].rotation_euler = (-.2, a - .2 * sin(t * sw), 0)
    else:
        put('p_me', (40, 0), 0.0); put('p_w1', (10.6, -5.2), 2.75, 0, 0, .9); put('p_w2', (13.5, -1.9), 2.9, 0, 0, .9); put('p_w3', (8.8, -10.2), 2.3, 0, 0, .9)
        k = kids(O['p_w3']); k['armL'].rotation_euler = (.2, -1.2 - .1 * sin(t * 5), 0); k['armR'].rotation_euler = (-.2, -1.2 + .1 * sin(t * 5), 0)
    O['farfly'].location = at(cam, .74 - .10 * u, .20 + .02 * sin(u * 6), 34); O['farfly'].rotation_euler = (.3, 0, -1.9)
    for o in O:
        if o.name.startswith('fd'): q = ((t * .9 + o['k']) % 4) / 4; o.location = (o['x'], o['y'], 16.0 - 9.6 * q * q - .2)

LOADED = [None]
def load(s):
    which = 'farm' if s in ('H3', 'H4') else 'hive'
    if LOADED[0] == which: return
    LOADED[0] = which; MATS.clear(); bpy.ops.wm.open_mainfile(filepath=CACHE + '/%s.blend' % which)
    if which == 'hive': build_side2(); festive(); night_lights()

def frame(t, out, W, spp, thr=0):
    s = cut2(t); load(s); (pose_farm if s in ('H3', 'H4') else pose_night if s == 'H5' else pose_side2)(t); cfg(W, spp, thr)
    if s in ('H3', 'H4'): c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; c.transparent_max_bounces = 24
    bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': build_farm(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/farm.blend', compress=False); print('BUILD', sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if not os.path.exists(f): frame(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
