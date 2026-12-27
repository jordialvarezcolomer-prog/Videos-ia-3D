"""Act 7: SOS. Mushroom street, the platform with the glowing letters, the giant and his magnifying glass.
usage: python sos.py build | still out W spp t… | seq out W spp first last step   (t = seconds inside the act)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from room import *
from motion import cruise
from mathutils import Euler
CUTS_G = [(0, 1.9, 'G1'), (1.9, 5.0, 'G2'), (5.0, 6.6, 'G3'), (6.6, 7.9, 'G4'), (7.9, 10.01, 'G5')]
SY = 400.0                      # the street set stands far away from the room
CAPS = ('#28d8f0', '#e040c8', '#8a48f0', '#3890ff', '#ff9ad0', '#ffd070')

def glow(i, k): return simple('s_cap%d_%d' % (i, int(k * 10)), CAPS[i], .4, k, 0, .1, .2, haze=False)
def mushmesh(name, cap_m, rnd, dots=True):
    """unit mushroom: cap radius 1, total height ~2"""
    st = mt('stem', '#f8ecd0', .6, .18, .06); wh = mt('mdot', '#ffffff', .5, 1.2, 0)
    b = M([st, cap_m, wh]); b.lathe([(.32, 0), (.24, .4), (.22, 1.2)], 0, 12); b.lathe([(.02, 1.12), (.95, 1.0), (1.0, 1.2), (.72, 1.65), (.36, 1.9), (.01, 1.98)], 1, 24)
    if dots:
        for k in range(9):
            a = k * 2.4; r = .78 - .06 * k; z = float(np.interp(r, [0, .36, .72, 1.0], [1.98, 1.9, 1.65, 1.2])); b.ball((r * cos(a), r * sin(a), z), (.12, .12, .06), 2, 8, 6)
    o = b.obj(name); me = o.data; bpy.data.objects.remove(o); return me

# ───────────── letters ─────────────
# strokes in (right, up) letter units: width 4, height 7
S_ = [(4, 7), (0, 7), (0, 3.6), (4, 3.6), (4, 0), (0, 0)]
O_ = [(.5, 7), (3.5, 7), (4, 6.5), (4, .5), (3.5, 0), (.5, 0), (0, .5), (0, 6.5), (.5, 7)]
def letters(name, meshes, ox, z, unit=1.08, size=.44):
    """S O S lying flat: letter 'up' is +X (away from the camera), 'right' is -Y"""
    root = empty(name); rnd = random.Random(21)
    for li, (path, me) in enumerate(zip((S_, O_, S_), meshes)):
        left = 7.4 - li * 5.3
        for (a, b_), (c, d) in zip(path, path[1:]):
            L = math.hypot(c - a, d - b_) * unit; n = max(1, int(L / .62))
            nx, ny = -(d - b_) / math.hypot(c - a, d - b_), (c - a) / math.hypot(c - a, d - b_)
            for i in range(n + 1):
                for s in (-.36, .36):
                    r = (a + (c - a) * i / n) * unit + nx * s + rnd.uniform(-.08, .08); up = (b_ + (d - b_) * i / n) * unit + ny * s + rnd.uniform(-.08, .08)
                    o = place(me, (ox + up, left - r, z), rnd.uniform(0, 6), size * rnd.uniform(.85, 1.2), name=name + '_m'); o.parent = root
    return root

# ───────────── platform on top of the tree ─────────────
PC, PR, PZ = (-3.0, 0.0), 12.5, 5.0
def platform():
    w = [mt('pl%d' % i, c, .55, .02, .18) for i, c in enumerate(('#8a4a14', '#a45c1a', '#753c10'))]; rim = mt('prim', '#c88a38', .5, .08); dk = mt('pdark', '#4a2408', .7)
    b = M(w + [rim, dk]); rnd = random.Random(9); y = -PR
    while y < PR:
        h = math.sqrt(max(PR * PR - (y + .45) ** 2, .1)); b.box((PC[0], PC[1] + y + .45, PZ - .35), (2 * h, .86, .6), rnd.randrange(3), b=.06); y += .9
    ring = lambda r, z, n=120: [(PC[0] + r * cos(a), PC[1] + r * sin(a), z) for a in np.linspace(0, 2 * pi, n)]
    b.tube(ring(PR, PZ - .25), .45, 3, 10, False); b.tube(ring(PR, PZ + 1.0), .09, 3, 6, False); b.tube(ring(PR - .2, PZ - 1.0), .5, 4, 10, False)
    for a in np.linspace(0, 2 * pi, 56, endpoint=False): p = (PC[0] + PR * cos(a), PC[1] + PR * sin(a)); b.tube([(*p, PZ - .2), (*p, PZ + 1.15)], .13, 3, 8)
    b.obj('p_platform')

def crowd():
    cols = (('#9a28c8', '#24469a'), ('#3cb41c', '#e8b81c'), ('#18b8c8', '#186878'), ('#ffc414', '#2a1a10'), ('#e8621a', '#26161c'), ('#1f9a3a', '#6a3a14'), ('#e83c8a', '#48205a'), ('#2a60d8', '#1a2a5a'))
    spots_ = [(8.4, -3.5), (8.0, 4.5), (5.5, 8.0), (-9.5, 7.5), (-11.5, 2.6), (-13.2, -1.4), (-12.2, -5.6), (-9.8, -8.6), (-4, -10.6), (2, 10.2)]
    for i, (x, y) in enumerate(spots_):
        c, d = cols[i % 8]; P = person('p_man%d' % i, c, c, d, skin=('#e8b088', '#b87448')[i % 3 == 1], hair=('#4a2a12', '#140c0a', '#a85410', '#f4c860')[i % 4]); r = P['root']; r.scale = (.46,) * 3; r.location = (x, y, PZ - .05); r.rotation_euler.z = atan2(-y, -3 - x)
    # four seen from behind, watching the giant
    for i, (x, y, c, d, hr) in enumerate(((-13.6, 5.4, '#ffc414', '#2a1a10', '#4a2a12'), (-13.9, 1.6, '#1f9a3a', '#6a3a14', '#7a4410'), (-13.9, -3.0, '#e8621a', '#26161c', '#140c0a'), (-13.4, -6.6, '#18b8c8', '#186878', '#f4c860'))):
        P = person('w_back%d' % i, c, c, d, hair=hr); r = P['root']; r.scale = (.46,) * 3; r.location = (x, y, PZ - .05)
        b = M([mt('wpack', '#7a4a1c', .7)]); b.box((-.85, 0, 3.0), (.6, 1.3, 1.5), 0, b=.2); child(b, 'w_pack%d' % i, r)

def bigleaves():
    g = [mt('bl%d' % i, c, .6, .03, .2) for i, c in enumerate(('#2c7a14', '#48a41c', '#1c5c10', '#66bc28'))]; rib = mt('blrib', '#7ab830', .6, .05)
    b = M(g + [rib]); rnd = random.Random(31)
    for k in range(460):
        a = rnd.uniform(0, 6.3); r = rnd.uniform(9, 40); c = Vector((PC[0] + r * cos(a), PC[1] + r * sin(a), rnd.uniform(-9, 1.5) + max(0, r - 24) * .55)); L = rnd.uniform(5, 11); d = rnd.uniform(0, 6.3)
        X = b.X; b.X = Matrix.Translation(c) @ Matrix.Rotation(d, 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.45, .45), 4, 'Y') @ Matrix.Rotation(rnd.uniform(-.3, .3), 4, 'X')
        rows = [[(L * t, s * L * .3 * sin(pi * t ** .8), .09 * L * abs(s) - .12 * L * t * t) for s in (-1, -.5, 0, .5, 1)] for t in np.linspace(0, 1, 9)]; b.grid(rows, rnd.randrange(4), True)
        b.tube([(L * t, 0, -.12 * L * t * t + .03) for t in np.linspace(0, .95, 6)], .06, 4, 5); b.X = X
    b.obj('p_leaves')

# ───────────── magnifying glass ─────────────
def magnifier():
    gold = mt('mg_gold', '#e8a818', .25, .12); wood = mt('mg_wood', '#6a2c08', .4, .02); skin = mt('gskin2', '#f8bc84', .55, .16, .02); lens = mt('mg_bg', '#fbd0a0', .25, .3, .01); white = mt('mg_w', '#fffaf0', .3, .55, 0); ink = mt('mg_ink', '#2a1204', .3); iris = mt('mg_iris', '#8a4414', .35, .2, .1); brow = mt('mg_brow', '#7a3c10', .6); jac = mt('gjac2', '#f8ac08', .65, .22, .06)
    R = 4.0; root = empty('mag')
    b = M([gold, wood, skin, lens, brow, jac])
    ring = [(0, R * cos(a), R * sin(a)) for a in np.linspace(0, 2 * pi, 90)]; b.tube(ring, .42, 0, 12, False); b.tube([(-.3, y * .9, z * .9) for _, y, z in ring], .13, 0, 8, False)
    b.tube([(0, 0, -R - .2), (0, 0, -R - 1.2)], .5, 0, 12); b.tube([(0, 0, -R - 1.1), (0, .25, -R - 5.6)], [.52, .66], 1, 14)
    sbox(b, (-.2, .3, -R - 5.0), (1.2, 1.35, 1.25), 2, .3); b.tube([(.3, .5, -R - 5.6), (1.6, 3.6, -R - 10.5)], [1.25, 1.6], 5, 14)
    b.add([(.12, R * cos(a), R * sin(a)) for a in np.linspace(0, 2 * pi, 72, endpoint=False)], [tuple(range(72))], 3, False)
    b.tube([(-.05, 2.4 * sin(t), 2.55 + .6 * cos(t)) for t in np.linspace(-1.1, 1.1, 14)], .34, 4, 8); child(b, 'mag_frame', root)
    def disc(b, x, y, z, ry, rz, mi, k=48): b.add([(x, y + ry * cos(t), z + rz * sin(t)) for t in np.linspace(0, 2 * pi, k, endpoint=False)], [tuple(range(k))], mi, False)
    eye = empty('mag_eye', root, (0, 0, -.35))
    b = M([ink, white]); disc(b, .06, 0, 0, 2.42, 2.55, 0); disc(b, .0, 0, 0, 2.25, 2.38, 1); child(b, 'mag_white', eye)
    b = M([iris, ink, white]); disc(b, -.08, 0, 0, 1.05, 1.1, 0); disc(b, -.12, 0, 0, .56, .6, 1); disc(b, -.16, .34, .36, .26, .28, 2); disc(b, -.16, -.3, -.28, .12, .13, 2); child(b, 'mag_iris', eye)
    return root

# ───────────── the mushroom street ─────────────
def street_():
    rnd = random.Random(17); meshes = [mushmesh('st_m%d' % i, glow(i, k), rnd) for i, k in enumerate((.75, .55, .55, .6, .55, .5))]
    b = M([planks('s_floor', 2.2, ('#7a3a10', '#9c541a', '#b86c24'), gap=.03)]); quad_uv(b, -12, 46, SY - 16, SY + 16, 0, 0); b.obj('u_floor')
    n = 0
    def put(x, y, s, sz=1.0):
        nonlocal n
        o = place(meshes[n % 6 if rnd.random() < .5 else rnd.randrange(6)], (x, SY + y, 0), rnd.uniform(0, 6), (s, s, s * sz), name='u_mush'); n += 1
    for x in np.arange(3, 44, 2.6):
        for side in (-1, 1):
            put(x + rnd.uniform(-1, 1), side * rnd.uniform(4.2, 6.0), rnd.uniform(.5, 1.1), rnd.uniform(.9, 1.6))
            put(x + rnd.uniform(-1, 1), side * rnd.uniform(7.0, 11.5), rnd.uniform(1.6, 2.8), rnd.uniform(1.2, 2.2))
    for x, y, s in ((5.0, 3.6, 1.35), (6.5, -3.8, 1.15), (3.6, -3.0, .5), (3.2, 3.0, .4), (11, 6.0, 2.4), (13, -6.4, 2.2), (8, 7.2, 3.2), (16, 7, 3.4), (14, 6.4, 3.0), (10.5, -6.0, 2.7), (22, 4.6, 3.9), (24, -4.8, 4.3), (30, 9, 4.8), (31, -10, 5.0), (7.5, 5.6, 2.2), (20, -7.5, 3.6), (38, 1.5, 2.6)): put(x, y, s)
    for i, (x, y, z, r) in enumerate(((17, 6.2, 9.5, 2.7), (15, -6.0, 10.5, 2.4), (25, 2.6, 12.5, 2.6), (30, -4.0, 13.5, 3.0), (21, -8.5, 14.0, 3.2), (33, 7.5, 16.0, 3.4), (12, 7.0, 12.0, 2.2))):
        o = place(meshes[i % 6], (x, SY + y, z - 1.5 * r), 0, (r, r, r * 1.0), name='u_cap%d' % i); tr = M([mt('stem', '#f8ecd0', .6, .18, .06)]); tr.tube([(x, SY + y, 0), (x, SY + y, z - .6 * r)], [r * .3, r * .22], 0, 12); tr.obj('u_trunk%d' % i)
    # wall of the trunk with tiny lit houses
    wm = mt('uwall', '#14665a', .9, .4, .5); b = M([wm]); b.add([(46, SY - 40, -2), (46, SY + 40, -2), (46, SY + 40, 50), (46, SY - 40, 50)], [(0, 1, 2, 3)], 0, False); b.obj('u_wall')
    hm = [f(rnd) for f in (h_mush, h_cottage, h_acorn, h_beehive)]; deck = mt('udeck', '#6a3a14', .6, .04); b = M([deck, mt('uwin', '#ffd070', .5, 4.0, 0)])
    for z in (10.5, 18.0, 26.0):
        b.tube([(44, SY + y, z + .7 * sin(y * .2 + z)) for y in np.linspace(-30, 30, 50)], .35, 0, 8)
        for y in np.arange(-26, 28, 6.0):
            y += rnd.uniform(-1.2, 1.2); zz = z + .7 * sin(y * .2 + z) + .3; o = place(rnd.choice(hm), (44, SY + y, zz), pi + rnd.uniform(-.4, .4), rnd.uniform(.7, 1.0), hexc(rnd.choice(PAL)), name='u_house'); b.ball((42.9, SY + y, zz + .9), (.1, .22, .3), 1, 8, 6)
    b.obj('u_decks')
    # bunting and lanterns
    fl = [mt('fg%d' % i, c, .5, .25) for i, c in enumerate(('#e83030', '#ffd020', '#28b0e8', '#40b830', '#a040e0'))]; b = M(fl + [mt('cord', '#3a1c08', .6), mt('ulan', '#ffb050', .5, 1.5, 0)])
    for x, z in ((8, 7.6), (15, 9.0), (24, 10.5)):
        ys = np.linspace(-10, 10, 60); P = [(x, SY + y, z - 1.4 * (1 - (y / 10) ** 2)) for y in ys]; b.tube(P, .04, 5, 4)
        for i, p in enumerate(P[1::3]): b.add([(p[0], p[1] - .35, p[2]), (p[0], p[1] + .35, p[2]), (p[0], p[1], p[2] - .85)], [(0, 1, 2)], i % 5, False)
    for x in (6, 11, 27):
        P = [(x, SY + y, 11.5 + x * .12 - 1.8 * (1 - (y / 12) ** 2)) for y in np.linspace(-12, 12, 40)]; b.tube(P, .04, 5, 4)
        for p in P[2::4]: b.tube([p, (p[0], p[1], p[2] - .5)], .025, 5, 4); b.ball((p[0], p[1], p[2] - .9), (.26, .26, .34), 6, 10, 8)
    b.obj('u_flags')
    # the two friends carrying a big mushroom each, and people behind
    from climb import buddy, friend; A, B = buddy('u_hero', angry=True), friend('u_friend')
    for i, (P, y) in enumerate(((A, 1.72), (B, -1.92))):
        P['root'].location = (14.5 + i * 1.4, SY + y, 0); P['root'].rotation_euler.z = pi
        o = place(meshes[(0, 1)[i]], (0, 0, 5.4), 0, (1.15,) * 3, name='u_held'); o.parent = P['root']; o.location = (.4, 0, 5.35)
    for i, (x, y, c) in enumerate(((19, 2.4, '#9a28c8'), (22, -2.0, '#18b8c8'), (27, 1.0, '#ffc414'), (32, -3.0, '#e83c8a'))):
        P = person('u_p%d' % i, c, c, '#2a2050'); P['root'].location = (x, SY + y, 0); P['root'].rotation_euler.z = pi
        o = place(meshes[2 + i % 4], (0, 0, 0), 0, (.95,) * 3, name='u_held%d' % i); o.parent = P['root']; o.location = (.4, 0, 5.35)

def lamps():
    S = bpy.context.scene
    def L(name, energy, color, size, loc, to):
        l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.color = hexc(color)[:3]; l.shape = 'DISK'; l.size = size
        o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (V3(*to) - V3(*loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    L('n1_key', 3800, '#ffd4a0', 9, (-6, SY + 6, 16), (12, SY, 2)); L('n1_blue', 5200, '#60b0ff', 14, (26, SY - 8, 20), (10, SY, 0)); L('n1_top', 3000, '#ffc070', 20, (20, SY, 24), (20, SY, 0))
    L('n2_key', 4600, '#ffd090', 10, (-6, 6, 30), (-3, 0, 5)); L('n2_blue', 16000, '#a0e890', 40, (20, -14, 30), (0, 0, -6))

def build_sos():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c
    set_globals(0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0})
    backdrop(.25); shell(); desk(); shelf(); giant(); lights(); bonsai('bonsai', 1.0, True, 11); magnifier()
    bpy.data.objects['shelf'].location.y = 44
    for i, (y, s) in enumerate(((13.5, .5), (-9.5, .45))): bonsai('sill%d' % i, s, False, 21 + i).location = (28.6, y, .9)
    platform(); crowd(); bigleaves(); street_(); lamps()
    rnd = random.Random(2); ms = [mushmesh('p_cap%d' % i, glow(i, k), rnd, False) for i, k in ((0, .55), (5, .5), (4, .55))]
    letters('p_sos', ms, -2.6, PZ - .05)
    s = letters('t_sos', ms, 0, 0); s.scale = (.13,) * 3; s.rotation_euler = (0, -pi / 2, 0); s.location = (-3.7, 4.5, 5.6)
    b = M([mt('tsign', '#3a1c08', .6)]); b.box((-3.5, 4.5, 6.05), (.2, 2.5, 1.35), 0, b=.08); b.obj('t_board')

def scr(cam, u, v, d):
    """world point at frame position (u,v), distance d along the view axis"""
    t = math.tan(cam.data.angle / 2); return cam.matrix_world @ Vector(((u - .5) * 2 * t * 9 / 16 * d, (.5 - v) * 2 * t * d, -d))

ROOMSET = ('backdrop', 'shell', 'curtain0', 'curtain1', 'floor', 'ceiling', 'desk', 'shelf', 'sun', 'key', 'fill', 'sky', 'sill0', 'sill1')
def pose_sos(t):
    s = next((n for a, b, n in CUTS_G if a <= t < b), 'G5'); t0, t1 = next((a, b) for a, b, n in CUTS_G if n == s); u = (t - t0) / (t1 - t0); cam = bpy.data.objects['cam']; O = bpy.data.objects
    inroom = s in ('G3', 'G4', 'G5'); G, H, Mg = O['giant'], O['g_head'], O['mag']
    for n in ROOMSET: show(O[n], inroom)
    show(O['notebook'], inroom)                                       # it peeped out from under the town
    for o in O:
        if o.parent is not None: continue
        if o.name.startswith('p_'): show(o, s in ('G2', 'G3', 'G5') and (o.name != 'p_leaves' or s == 'G2'))
        if o.name.startswith('w_'): show(o, s in ('G3', 'G5'))
        if o.name.startswith('u_'): show(o, s == 'G1')
        if o.name.startswith('t_'): show(o, s == 'G4')
        if o.name.startswith('n1_'): o.hide_render = s != 'G1'
        if o.name.startswith('n2_'): o.hide_render = s != 'G2'
    show(O['bonsai'], s == 'G4'); O['bonsai'].scale = (.74,) * 3; show(O['shelf'], False); show(G, inroom); show(Mg, s in ('G4', 'G5'))
    bg = bpy.context.scene.world.node_tree.nodes['Background']; bg.inputs[0].default_value = hexc('#ffe2b4' if inroom else '#0e4448'); bg.inputs[1].default_value = 1.35 if inroom else .55
    face = 'wow' if s in ('G3', 'G4') else 'smile'
    for n in FACES: show(O['gf_' + n], inroom and n == face)
    G.rotation_euler = (0, 0, pi); H.rotation_euler = (0, 0, 0); O['g_armL'].rotation_euler = O['g_armR'].rotation_euler = (0, 0, 0)
    def giant_at(p, sc): G.scale = (sc,) * 3; G.location = Vector(p) - Vector((0, 0, 10.6 * sc))
    import hands
    from motion import rig, go, stay, spring, sm
    from fx import flock, drift, air, sun, screen
    hands.hideall(O)
    for o in O:
        if o.name.startswith('fx'): o.hide_render = True
    def base(o):
        if 'b' not in o: o['b'] = list(o.location); o['h'] = o.rotation_euler.z
        return Vector(o['b'])
    if s == 'G1':
        aim(cam, L3((-6.0, SY, 4.3), (-3.6, SY, 4.3), u), (12, SY, 3.9), .5, .56, 56, 0)
        for i, n in enumerate(('u_hero', 'u_friend', 'u_p0', 'u_p1', 'u_p2', 'u_p3')):
            r = O[n]; p0 = base(r); v = 2.5 + .12 * (i % 3); R = rig(r); go(R, lambda x: p0 + Vector((-v * x + 0.0, .10 * sin(x * 1.4 + i), .02)), t, -1.6, arms=False, look=(-.04, (-.30 if i == 0 else .34) * sm((t - .5) / .4) * (1 - sm((t - 1.35) / .35)) if i < 2 else 0, 0))
            for k, q in (('armL', 1), ('armR', -1)): R.ik(k, (.40, q * .80, 5.86), pole=(-.15, q, -.25), maxs=1.45)
            for c in r.children:                                    # the cap rides on both hands and lags a little
                if c.name.startswith('u_held'): c.scale = ((1.78, 1.66)[i] if i < 2 else 1.4,) * 3; c.location = (.34, 0, 5.40); c.rotation_euler = (.05 * sin(t * 6.4 + i), .05 * sin(t * 12.8 + i * 1.3), 0)
        me = O['u_flags'].data                                      # the nearest bunting would cross the big caps they carry: lifted out of frame
        if 'up' not in me:
            me['up'] = 1
            for v in me.vertices:
                if abs((O['u_flags'].matrix_world @ v.co).x - 8) < .3: v.co.z += 9
        sun(cam, 'rim', 1.0, '#78c8ff', .5, .8); air(cam, 'G1', t, [('haze', '#1c8ca0', .26, 40), ('haze', '#5a50d0', .12, 26), ('rays', '#60d8ff', .30, 34), ('rays', '#b0e8ff', .07, 11)]); drift(cam, 'G1', t, 40, ('#ffe08a', '#7af0ff', '#ff9ae0'), .0040, (6, 30), -.05, 3, glow=5.0)
        flock(cam, 'G1', t, [('blue', .050, [(-.3, .02, .34, 14), (.7, .20, .26, 15), (2.0, .40, .16, 18)]), ('violet', .045, [(-.3, 1.0, .42, 16), (.9, .84, .30, 17), (2.0, .62, .18, 20)])])
    men = [O['p_man%d' % i] for i in range(10)]
    if s == 'G2':
        aim(cam, L3((-25.0, 0, 37), (-34.6, 0, 50), ease(u)), (1.2, 0, PZ), .5, .50, 41, 0)
        # the letters are laid cap by cap, S-O-S, while people keep bringing more
        L = sorted((c for c in O['p_sos'].children), key=lambda c: c.name); n = len(L)
        for i, c in enumerate(L):
            if 's' not in c: c['s'] = c.scale[0]
            k = spring((t - (1.15 + 2.55 * i / n)) / .42, 1.35, 6) if t > 1.15 + 2.55 * i / n else 0; c.hide_render = k <= 0; c.scale = (c['s'] * max(k, .01),) * 3
        for i, r in enumerate(men):
            p0 = base(r); R = rig(r); h = r['h']; c = r.children_recursive and next((q for q in r.children if q.name.startswith('p_cargo')), None)
            if c is None: src = L[(i * 37) % n]; c = bpy.data.objects.new('p_cargo%d' % i, src.data); bpy.context.scene.collection.objects.link(c); c.parent = r; c.rotation_euler = (0, 0, i)
            to = Vector((-5.4 if p0.x < -5 else p0.x * .95, p0.y * (.74 if p0.x < -5 else .93), p0.z)); d = to - p0; D = d.length; t1_ = 2.0 + .22 * (i % 4); v = 3.0; T = D / v
            path = lambda x, p0=p0, d=d, T=T, t1_=t1_: p0 + d * cruise((x - t1_) / (T * 1.25), .2)
            e = t1_ + T * 1.25; put_ = sm((t - e) / .3) * (1 - sm((t - e - .45) / .3))
            if t < e: go(R, path, t, 1.4, z=p0.z, arms=False)
            else:
                ch = sm((t - e - .7) / .3); hop = abs(sin((t - e) * 5.2 + i)) * .55 * .46 * ch; stay(R, t, path(t) + Vector((0, 0, hop)), arms=False, lean=.75 * put_, look=(.2 * put_ - .2 * ch, 0, 0))
                for k, q in (('armL', 1), ('armR', -1)): R.bend(k, (q * (.15 + 2.2 * ch), -.9 * put_, 0), .3, .1)
            if t < e + .3: [R.ik(k, (1.25 + .25 * put_, q * .55, 2.85 - 1.0 * put_)) for k, q in (('armL', 1), ('armR', -1))]
            c.location = (1.35 + .5 * put_, 0, 2.55 - 1.4 * put_); c.scale = (.72 * (1 - sm((t - e - .3) / .15)) + .001,) * 3; c.hide_render = t > e + .45
        sun(cam, 'rim', 1.2, '#9af0a0', .5, .9); air(cam, 'G2', t, [('rays', '#b8f8a0', .20, 22), ('rays', '#d8ffc0', .07, 12)]); drift(cam, 'G2', t, 46, ('#ffe08a', '#7af0ff', '#ff9ae0'), .0036, (18, 40), -.04, 9, glow=5.0)
        flock(cam, 'G2', t, [('orange', .032, [(1.7, 1.05, .25, 30), (2.9, .82, .20, 32), (4.0, .60, .12, 34), (5.2, .4, .02, 38)]), ('blue', .030, [(1.7, -.05, .6, 30), (3.0, .10, .52, 32), (5.2, .06, .30, 38)])])
    else:
        for c in O['p_sos'].children:
            if 's' in c: c.scale = (c['s'],) * 3
        for i, r in enumerate(men):
            for q in r.children:
                if q.name.startswith('p_cargo'): q.hide_render = True
    if s in ('G3', 'G5'):                                           # the whole town waves and jumps at him
        for i, r in enumerate(men + [O['w_back%d' % i] for i in range(4)]):
            p0 = base(r); R = rig(r); q = t * 5.4 + i * 2.1; am = .35 + .65 * (.5 + .5 * sin(t * .9 + i * 1.9)); near = 1 if s == 'G3' else 1.0; hop = max(0, sin(q)) * .55 * .46 * am * near
            stay(R, t, p0 + Vector((0, 0, hop)), arms=False, look=(-.28, .1 * sin(t + i), 0), lean=-.05); r.rotation_euler.z = .12 * sin(i * 2.0)
            for k, g in (('armL', 1), ('armR', -1)): R.bend(k, (g * (1.55 + .75 * am) + .30 * sin(q * 1.0 + g), -.25, 0), .35 + .22 * sin(q + .8), .1)
    if inroom:
        sun(cam, 'rim', 2.8, '#ffe0a0', .5, .6); air(cam, 'G3', t, [('rays', '#ffe6b0', .30, 46), ('rays', '#fff0cc', .09, 16)]); drift(cam, 'G3', t, 30, ('#fff0c0', '#ffe28a'), .0035, (14, 36), .025, 5, glow=2.5)
    if s == 'G3':
        aim(cam, L3((-38, 0, 21), (-36, 0, 20), u), (-3, 0, PZ), .5, .69, 46, 0); bpy.context.view_layer.update()
        k = spring((t - 5.05) / .8, 1.3, 5) if t > 5.05 else 0; giant_at(scr(cam, .5, .30 - .02 * k + .006 * sin(t * 2), 66), 1.95); H.rotation_euler = (.04 * sin(t * 1.4), .14 - .11 * k, .05 * sin(t * .9))
        for sd, q in (('R', -1), ('L', 1)): hands.holding(sd, G, scr(cam, .5 + q * .405, .60 - .085 * k + .006 * sin(t * 2.3 + q), 52), (-.15, .16 * -q, 1), (-1, 0, .1), .15)
        flock(cam, 'G3', t, [('blue', .05, [(4.8, .02, .30, 26), (5.6, .12, .20, 28), (6.7, .28, .10, 32)]), ('yellow', .036, [(4.8, .95, .16, 30), (5.8, .86, .24, 30), (6.7, .92, .34, 28)])])
    def fist_mag(side, sc, r):
        m = Matrix.LocRotScale(Mg.location, Euler(Mg.rotation_euler), Mg.scale); fr = O['mag_frame']
        if 'clean' not in fr:                                       # drop the old block fist and sleeve that were modelled on the handle
            import bmesh; bm = bmesh.new(); bm.from_mesh(fr.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in (2, 5)], context='FACES'); bm.to_mesh(fr.data); bm.free(); fr['clean'] = 1
        hands.grip(side, G, m @ Vector((0, .15, -8.0)), m.to_3x3() @ Vector((0, -.05, 1)), (-1, 0, .12), r, sc)
    bl = max(0, 1 - abs(t - 8.45) / .09); EY = O['mag_eye']; EY.scale = (1, 1, 1 - .9 * bl)
    if s == 'G4':
        aim(cam, L3((-34, -1, 13), (-31, -.5, 12), u), (0, 4.5, 4.2), .24, .63, 50, 0); bpy.context.view_layer.update()
        k = cruise((t - 6.65) / 1.1, .3); giant_at(scr(cam, .80 - .03 * k, .35 + .03 * k, 52), 1.08); G.rotation_euler = (0, .10 * k, pi); H.rotation_euler = (-.10 * k, .12 * k, .10 * k)
        O['mag_iris'].scale = (1,) * 3; O['mag_white'].scale = (1,) * 3; Mg.location = scr(cam, .86 - .17 * k, .50 - .10 * k, 38); Mg.scale = (.50,) * 3; Mg.rotation_euler = (.25 * (1 - k) + .03 * sin(t * 3), 0, 0)
        fist_mag('R', .86, .30); hands.holding('L', G, scr(cam, .99, .60, 40), (-1, .3, -.05), (0, 0, -1), .15)
        flock(cam, 'G4', t, [('orange', .045, [(6.4, .05, .20, 24), (7.2, .22, .26, 26), (8.1, .36, .20, 28)])])
    if s == 'G5':
        show(O['p_man1'], False)                                       # he would stand inside the giant's sleeve
        w = ease((t - 9.0) / .5); z = ease((t - 8.9) / .7)
        aim(cam, L3((-38, 0, 20), (-33, 0, 19), ease(u)), (-3, 0, PZ), .5, .71 + .18 * z, 46 - 5 * z, 0); bpy.context.view_layer.update()
        dz = 66 - 5 * ease(u); giant_at(scr(cam, .5, .27, dz), 2.05 * dz / 66); H.rotation_euler = (.03 * sin(t * 1.3), 0, .03 * sin(t))
        Mg.location = scr(cam, .52 + .006 * sin(t * 1.7), .36 + .005 * sin(t * 2.6), 38); Mg.scale = (1.0 + .1 * z,) * 3; Mg.rotation_euler = (.03 * sin(t * 1.9), -.12, 0)
        O['mag_white'].scale = (1, 1 + .06 * w, .82 + .2 * w); O['mag_iris'].scale = (1.0 - .18 * w,) * 3
        gx = .16 * spring((t - 8.15) / .4, 1.2, 6) * (t > 8.15) - .30 * sm((t - 8.62) / .18) + .14 * sm((t - 9.0) / .2); O['mag_iris'].location = (0, gx * 2.0, -.30 * (1 - w) + .04 * sin(t * 9)); EY.location = (0, 0, -.35)
        fist_mag('R', 1.25, .48)
        flock(cam, 'G5', t, [('blue', .05, [(7.7, 1.02, .52, 26), (8.6, .88, .44, 26), (9.4, .84, .30, 28), (10.2, .95, .16, 30)])])

def frame_sos(t, out, W, spp, thr=0):
    pose_sos(t); cfg(W, spp, thr); c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': build_sos(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/sos.blend', compress=False); print('BUILD', sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        bpy.ops.wm.open_mainfile(filepath=CACHE + '/sos.blend'); out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame_sos(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if not os.path.exists(f): frame_sos(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
