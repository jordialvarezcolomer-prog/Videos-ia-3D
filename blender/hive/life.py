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
def seat(R, t, i, flying=0.0):
    """riding: legs folded over the shell, hands on the reins, the body gives with the animal"""
    b = sin(t * 7 + i) * .03 + flying * .05 * sin(t * 11 + i); R.turn(.05 * sin(t * 2.1 + i), .10 + .12 * flying + b, .06 * sin(t * 2.7 + i), (-.10 - b * 1.4, .28 * sin(t * 1.3 + i * 2.4), .05 * sin(t * 2 + i)), .5 + .5 * sin(t * 4 + i), R.blinkat(t))
    for k, sd in (('legL', 1), ('legR', -1)): R.bend(k, (sd * .55, -1.35 + b, 0), 1.0, .25)
    for k, sd in (('armL', 1), ('armR', -1)):
        if i == 1 and flying and k == 'armL': R.bend(k, (1.9 + .30 * sin(t * 9), -.5, 0), .5 + .25 * sin(t * 9 + .8), .2)
        else: R.ik(k, (1.05, sd * .50, 2.75 + b * 3))

# ───────────── on the hive ─────────────
HCAM = {'H1': ((-44, 4, 66), (0, 0, 55), 1.0, .12, 46), 'H2': ((-46, 0, 52), (0, 0, 55.6), .56, .10, 46),
        'H6': ((-46, -1, 55), (0, 0, 55.6), .66, .25, 46), 'H7': ((-46, 2, 62), (0, 0, 55.6), .90, .12, 50)}
def hcam(s, u):
    pos, P, a, b, fov = HCAM[s]; cam = bpy.data.objects['cam']; e = ease(u)
    dp = {'H1': (3.0, -.6, -.8), 'H2': (0, 0, 2.6), 'H6': (2.0, 0, -.3), 'H7': (1.5, -1.0, -1.0)}[s]
    aim(cam, (pos[0] + dp[0] * e, pos[1] + dp[1] * e, pos[2] + dp[2] * e), P, a, b, fov, 0); bpy.context.view_layer.update(); return cam

def cute_lady(col, name):
    """close-up ladybug: smooth shell with a seam, big eyes with pupils, a smile, pink cheeks, yellow antenna tips and a blue saddle blanket"""
    from assets import wing, wingmat, facing
    b = M([mt('ql' + name, col, .22, .05), mt('qlk', '#0c0a0c', .22), mt('qlw', '#fffaf0', .3, .25, 0), mt('qlp', '#ff6a78', .5, .15), mt('qly', '#ffc81c', .35, .12), mt('qlb', '#1f62d8', .7, .06), mt('qlb2', '#6ab4ff', .7, .08)])
    top = lambda x, y, k=1.0: .1 + .72 * k * math.sqrt(max(0, 1 - (x / (1.15 * k)) ** 2 - (y / (.85 * k)) ** 2))
    b.ball((0, 0, .1), (1.15, .85, .72), 0, 56, 26, 0, 90); b.ball((0, 0, .1), (1.17, .87, .42), 1, 56, 14, -90, 0)
    b.tube([(x, 0, top(x, 0) + .004) for x in np.linspace(-1.1, .9, 30)], .018, 1, 6)
    for x, y in ((.55, .35), (.0, .58), (-.55, .38), (.55, -.35), (.0, -.58), (-.55, -.38), (-.92, .16), (-.92, -.16)):
        z = top(x, y); X = b.X; b.X = X @ facing((x, y, z), (x / 1.32, y / .72, (z - .1) / .52)); b.ball((0, 0, 0), (.035, .17, .17), 1, 32, 12); b.X = X
    b.ball((1.15, 0, .15), (.42, .46, .4), 1, 40, 24)
    def on(az, el, k=1.0):                                          # a point of the head and the way it faces
        d = Vector((cos(el) * cos(az), cos(el) * sin(az), sin(el))); return Vector((1.15 + .42 * d.x * k, .46 * d.y * k, .15 + .4 * d.z * k)), d
    def stick(az, el, r, m, k=1.0, dy=0, dz=0): p, d = on(az, el, k); X = b.X; b.X = X @ facing(p, d); b.ball((0, dy, dz), r, m, 28, 18); b.X = X
    for q in (-1, 1):
        az = q * .56; stick(az, .36, (.075, .150, .175), 2); stick(az, .36, (.040, .090, .110), 1, 1.13, -q * .022, -.012); stick(az, .36, (.020, .034, .040), 2, 1.215, -q * .022 + .028, .034)
        stick(q * .72, -.14, (.035, .075, .055), 3, .99)
        b.tube([(1.28, q * .14, .48), (1.42, q * .20, .74), (1.60, q * .25, .88)], .024, 1, 8); b.ball((1.62, q * .255, .90), .07, 4, 20, 14)
        for x in (.55, 0, -.55): b.tube([(x, q * .6, -.05), (x + .05, q * .85, -.3), (x, q * .8, -.62)], .045, 1, 10)
    b.tube([on(a, -.22 - .13 * cos(a / .36 * pi / 2), 1.02)[0] for a in np.linspace(-.36, .36, 13)], .017, 2, 6)
    # the blanket follows the shell
    for m, x0, x1, k, h in ((6, -.80, .52, .47, 1.035), (5, -.75, .47, .42, 1.05)):
        ys = np.linspace(-k, k, 15); b.grid([[(x, y, top(x, y, h)) for y in ys] for x in np.linspace(x0, x1, 15)], m)
    o = b.obj('ladybug_' + name); W = []
    for q in (-1, 1): g = M([wingmat()]); wing(g, 0, 1.7, .5); p = g.obj('lw'); p.parent = o; p.location = (-.35, q * .25, .85); W.append((p, q, -.5))
    return o, W

def lady_with_riders(name, tag):
    o, W = cute_lady('#d80a10', name)
    for i, (mk, x) in enumerate(((buddy, .28), (friend, -.5))):
        P = mk(tag + 'r%d' % i); r = P['root']; r.parent = o; s = .23; r.location = (x, 0, .84 - 2.0 * s); r.scale = (s,) * 3
        wearing(P, tag)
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
    for a in (.55, 1.62, 4.66, 5.73): b.tube([(2.5 * cos(a), 2.5 * sin(a), 0), (2.2 * cos(a), 2.2 * sin(a), 4.7)], .15, 4, 8)
    for a in (.4, 2.75, 3.55, 5.9): b.tube([(3.3 * cos(a), 3.3 * sin(a), 4.8), (2.2 * cos(a), 2.2 * sin(a), 44)], .1, 5, 6); b.tube([(2.75 * cos(a), 2.75 * sin(a), -.2), (3.4 * cos(a), 3.4 * sin(a), -30)], .08, 5, 6)
    lift = b.obj('cx_lift'); lift['cx'] = 'H2'; lift.location = c - Vector((0, 0, 3.0 * U)); lift.scale = (U,) * 3; lift['z'] = lift.location.z
    for nm, P, y in (('cx_l0', buddy('cx_l0'), 1.6), ('cx_l1', person('cx_l1', '#e83c8a', '#e83c8a', '#7a2ab0', hair='#d8d4d0'), -1.6)):
        r_ = P['root']; r_.parent = lift; r_.location = (-.7, y, .1); r_.scale = (.66,) * 3; r_.rotation_euler.z = atan2(cam.location.y - c.y, cam.location.x - c.x); wearing(P, 'H2')
    # H6: the ladybug waiting on a wooden balcony
    hcam('H6', .4); o, W = lady_with_riders('lbA', 'H6'); o.name = 'cx_lady6'
    d = C.atd(.56, .76, 1.0) - cam.location; dist = 20.0; p = cam.location + d * dist; o.location = p; s = C.tall(p, .42) / 2.3; o.scale = (s,) * 3; o['z'] = p.z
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
        if n.startswith('fx'): o.hide_render = True
        if n.startswith(('hero', 'arm', 'flowers', 'ladybug', 'dragonfly', 'lw', 'dw', 'deck')) and o.type in ('MESH', 'EMPTY'): o.hide_render = True
        if n.startswith('dbridges'): o.hide_render = True
        if n.startswith('nbridges') and o.type in ('MESH', 'EMPTY'): o.hide_render = False
    cam = hcam(s, u)
    if s == 'H1':
        br = O['cx_bridge']; p, q = Vector(br['p']), Vector(br['q']); L = (q - p).length; side = Vector((-(q - p).y, (q - p).x, 0)).normalized(); sw = lambda k: side * (.10 * sin(t * 1.9 + k * 5)) + Vector((0, 0, .06 * sin(t * 3.1 + k * 9)))
        for i, (nm, k0, off, v) in enumerate((('cx_w0', .245, -.6, 1.55), ('cx_w1', .315, .7, 1.42), ('cx_w2', .56, 0.0, 1.25))):
            R = rig(nm); R.root.scale = (.50,) * 3; f = lambda x, k0=k0, off=off, v=v: (lambda k: p.lerp(q, k) - Vector((0, 0, 4 * 2.2 * k * (1 - k))) + side * off)(k0 - v * x / L)
            go(R, f, t, -1.0, z=f(t).z + .08, look=((-.12, .55 * sm((t - .3) / .5) * (1 - sm((t - 1.5) / .4)), 0) if i == 0 else (0, -.5 * sm((t - .5) / .5), 0) if i == 1 else (0, 0, 0)))
            if i == 1: R.bend('armR', (-1.75 - .28 * sin(t * 9), -.35, 0), .5 + .22 * sin(t * 9 + .7), .15)      # she waves at the town
        flock(cam, 'H1', t, [('blue', .055, [(-.3, 1.1, .62, 16), (.6, .82, .50, 17), (1.3, .72, .36, 19), (2.1, .9, .22, 20)]), ('orange', .045, [(-.3, -.1, .30, 20), (.8, .20, .26, 22), (2.1, .42, .14, 24)]), ('yellow', .030, [(-.3, .9, .85, 26), (1, .7, .74, 26), (2.1, .5, .8, 26)])])
        sun(cam, 'rim', 2.6, '#ffe8a8', .7, .7); air(cam, s, t, [('haze', '#c0a848', .19, 58), ('rays', '#ffe49a', .34, 44), ('rays', '#fff0c0', .12, 14)])
    if s == 'H2':
        L = O['cx_lift']; L.location.z = L['z'] + 3.4 * cruise(u, .3); L.rotation_euler = (.022 * sin(t * 2.3), .018 * cos(t * 1.9), 0)
        A, B = rig('cx_l0'), rig('cx_l1'); w = sm((t - 2.1) / .4)
        for R, i in ((A, 0), (B, 1)):
            r = R.root
            if 'b' not in r: r['b'] = list(r.location)
            stay(R, t, r['b'], look=(-.18 * w, (-.55 if i == 0 else .6) * sm((t - 2.7) / .4) * (1 - sm((t - 3.5) / .3)), 0))
        A.bend('armR', (-1.55 * w - .25 * sin(t * 9) * w, -.35 * w, 0), .4 + .25 * sin(t * 9 + .8) * w, .2 * w); B.ik('armR', (.95, -.9, 2.75)); B.ik('armL', (.95, .9, 2.75)); A.ik('armL', (.95, .9, 2.75))
        flock(cam, 'H2', t, [('pink', .055, [(1.6, -.1, .72, 18), (2.4, .20, .60, 18), (3.2, .24, .40, 19), (4.0, .1, .25, 20)]), ('blue', .042, [(1.6, 1.1, .40, 20), (2.6, .84, .30, 21), (3.4, .88, .52, 20), (4.1, 1.1, .6, 18)]), ('yellow', .032, [(1.7, .6, .95, 26), (2.8, .72, .82, 26), (4.0, .66, .70, 27)])])
        sun(cam, 'rim', 2.6, '#ffe8a8', .7, .7); air(cam, s, t, [('haze', '#c0a848', .19, 56), ('rays', '#ffe49a', .36, 40), ('rays', '#fff0c0', .12, 14)])
    if s in ('H6', 'H7'):
        for i in (0, 1): seat(rig(s + 'r%d' % i), t, i, 1.0 if s == 'H7' else 0.0)
        sun(cam, 'rim', 2.8, '#ffe8a8', .7, .7); air(cam, s, t, [('haze', '#c0a848', .19, 56), ('rays', '#ffe49a', .36, 40), ('rays', '#fff0c0', .12, 11)])
        o = O['cx_lady6' if s == 'H6' else 'cx_lady7']; flap = sin(t * (7 if s == 'H6' else 42))
        for p_ in (c for c in o.children if c.name.startswith('lw')):
            sg = 1 if p_.location.y > 0 else -1; p_.rotation_euler = (0, 0, 0); p_.matrix_basis = Matrix.Translation(p_.location) @ Matrix.Rotation(sg * (.55 + flap * (.1 if s == 'H6' else .5)), 4, 'X') @ Matrix.Rotation(sg * 1.9, 4, 'Z')
        if s == 'H6':
            d = cam.location - o.location; j = sm((t - 11.55) / .35) * (1 - sm((t - 11.92) / .27)); o.rotation_euler = (.03 * sin(t * 2.3), .035 * sin(t * 3) + .10 * j, atan2(d.y, d.x) - .50 + .05 * sin(t * 1.4)); o.location.z = o['z'] + .06 * sin(t * 4) - .30 * j
            flock(cam, 'H6', t, [('orange', .060, [(10.2, 1.1, .50, 18), (11, .88, .40, 19), (11.7, .66, .30, 21), (12.4, .4, .2, 23)]), ('blue', .045, [(10.2, .05, .28, 24), (11.2, .26, .36, 24), (12.4, .10, .52, 22)])])
        else:
            e = cruise(u, .3); p = Vector(at(cam, *spline([(0, .30, .72, 28), (.35, .42, .67, 24), (.7, .47, .55, 22), (1, .51, .50, 21)], e))); o.location = p + Vector((0, 0, .16 * sin(t * 6)))
            flock(cam, 'H7', t, [('blue', .055, [(12, .02, .5, 22), (12.8, .22, .40, 22), (13.4, .36, .30, 23), (14.2, .55, .2, 24)]), ('yellow', .045, [(12, .05, .66, 20), (13, .20, .60, 20), (14.2, .42, .42, 22)]), ('pink', .04, [(12, .95, .85, 22), (13.1, .84, .74, 22), (14.2, .9, .6, 24)])]); o.scale = (C.tall(p, .27 + .08 * e) / 2.3,) * 3
            d = cam.location - p; o.rotation_euler = (.16 * sin(t * 2.6), -.16 + .06 * sin(t * 3.1), atan2(d.y, d.x) + .75 + .10 * sin(t * 1.9))

SY = None
def build_night():
    """the mushroom street of act 7 on an ordinary evening: a long corridor of lit caps with people strolling"""
    global SY
    import sos; SY = sos.SY; O = bpy.data.objects
    N_ = [('nn_me', buddy('nn_me')), ('nn_bee', None)]
    def stripes(bb, ms):
        k = len(ms); ms.append(mt('beeink', '#1c1006', .5))
        for z in (2.55, 3.25): bb.box((0, 0, z), (1.05, 2.04, .34), k, b=.03)
        for q in (-1, 1): bb.tube([(0, q * .3, 5.2), (.1, q * .5, 5.9)], .04, k, 5); bb.ball((.1, q * .5, 5.95), .13, k, 8, 6)
    person('nn_bee', '#ffd21c', '#ffd21c', '#2a1a08', hair='#f4d070', extra=stripes)
    r = random.Random(4)
    # glowing spores on the ground, a food stall, a cat of light… everything that says "evening walk"
    b = M([mt('nsp', '#ffe08a', .4, 5.0, 0), mt('nsp2', '#70f0ff', .4, 4.0, 0)])
    for _ in range(170): b.ball((r.uniform(-4, 40), SY + r.choice((-1, 1)) * r.uniform(2.6, 9), r.uniform(.2, 7.5)), r.uniform(.03, .075), r.randrange(2), 6, 5)
    b.obj('nn_spores')
def pose_night(t):
    t0, t1 = span2('H5'); u = (t - t0) / (t1 - t0); O = bpy.data.objects; cam = O['cam']
    for o in O:
        n = o.name
        if o.parent is None and not n.startswith('fx') and n != 'cam': on = (n.startswith('u_') and n not in ('u_hero', 'u_friend')) or n.startswith(('n1_', 'nn_')); [setattr(q, 'hide_render', not on) for q in [o] + list(o.children_recursive)]
        elif n.startswith('fx'): o.hide_render = True
    for o in O:
        if o.name.startswith('u_held'): o.hide_render = True
    bg = bpy.context.scene.world.node_tree.nodes['Background']; bg.inputs[0].default_value = hexc('#16406a'); bg.inputs[1].default_value = .55
    aim(cam, (mix(-8.4, -10.6, cruise(u, .3)), SY + mix(.8, -.3, ease(u)), 4.6), (12, SY, 5.2), .5, .50, 54, 0); bpy.context.view_layer.update()
    A, B = rig('nn_me'), rig('nn_bee'); go(A, lambda x: Vector((9.8 - 2.3 * (x - 7.4), SY + 2.2 + .1 * sin(x), .02)), t, 6.5, look=(-.12 - .15 * sm((t - 8.2) / .5), .45 * sin((t - 7.4) * 1.5), 0)); B.root.scale = (.86,) * 3
    go(B, lambda x: Vector((9.2 - 2.3 * (x - 7.4), SY - 2.1 + .08 * sin(x * 1.4), .02)), t, 6.5, look=(-.10, .5 * sm((t - 8.6) / .4) - .3, 0)); w = sm((t - 8.7) / .35) * (1 - sm((t - 9.9) / .3)); B.bend('armL', (.15 + .3 * w, .1 - 2.2 * w, 0), .4 + .1 * w, .1)      # points at the caps
    for i in range(4):                                      # only one strolls behind, in the clear lane between the two: the caps hide the heads of the others
        r = O['u_p%d' % i]; [setattr(q, 'hide_render', i != 1) for q in [r] + list(r.children_recursive) if not q.name.startswith('u_held')]
    r = O['u_p1']; r.scale = (.92,) * 3; go(rig(r), lambda x: Vector((20.2 - 1.75 * (x - 7.4), SY + .12 + .06 * sin(x), .02)), t, 6.5, look=(-.04, .22 * sin(t * 1.6), 0))
    sun(cam, 'rim', .9, '#78b4ff', .5, .8); air(cam, 'H5', t, [('haze', '#2c7cc0', .30, 40), ('haze', '#4a50c8', .16, 28), ('rays', '#58b8ff', .30, 34), ('rays', '#a0d8ff', .08, 12)])
    flock(cam, 'H5', t, [('blue', .050, [(7.2, .1, .40, 15), (8.2, .28, .32, 16), (9.2, .46, .36, 18), (10.5, .7, .24, 20)]), ('violet', .045, [(7.2, 1.0, .5, 16), (8.4, .80, .42, 17), (9.6, .66, .30, 19), (10.5, .5, .2, 20)])])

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
    for o in O:
        if o.name.startswith('fx'): o.hide_render = True
    def put(nm, xy, face, sc=.85, **kw): R = rig(nm); R.root.scale = (sc,) * 3; R.root.rotation_euler.z = face; stay(R, t, (xy[0], xy[1], .25), **kw); return R
    def farm_hand(nm, xy, face, ph):
        # working the soil: reach out, bite, pull back
        R = put(nm, xy, face, arms=False); c = (t * .62 + ph) % 1.0; pull = sm(c / .42) - sm((c - .42) / .58); lift = max(0, sin(pi * (c - .42) / .58)) if c > .42 else 0
        R.turn(.10 - .12 * pull, .34 - .22 * pull - .1 * lift, 0, (.10, 0, 0), .5, R.blinkat(t)); foot = Vector((2.55 - 1.15 * pull, .15, .12 + 1.0 * lift)); top = Vector((.55 - .55 * pull, -.55, 3.75 + .25 * lift)); ax = (top - foot).normalized()
        R.ik('armR', foot + ax * 3.35); R.ik('armL', foot + ax * 2.35, maxs=1.4); m = R.root.matrix_world.copy() if False else Matrix.LocRotScale(R.root.location, Euler(R.root.rotation_euler), R.root.scale); h = hoe('fxhoe_' + nm); h.hide_render = False; aim_z(h, m @ foot, m @ top, R.root.scale[0], m.to_3x3() @ Vector((-1, 0, 0)))
    if s == 'H3':
        R = rig('p_me'); R.root.scale = (.85,) * 3; go(R, lambda x: Vector((-4.6 + 2.3 * (x - 3.8), -.9 + .12 * sin(x * 1.3), .25)), t, 3.0, look=(0, .5 * sm((t - 4.2) / .4) * (1 - sm((t - 5.0) / .4)), 0))
        farm_hand('p_w1', (8.0, 3.6), 2.2, .1); farm_hand('p_w3', (31.0, 3.0), 2.0, .5); W = rig('p_w2'); W.root.scale = (.85,) * 3; go(W, lambda x: Vector((21.5 - 2.2 * (x - 3.8), -4.0, .25)), t, 3.0)
        W.ik('armL', (1.15, .62, 2.75)); W.ik('armR', (1.15, -.62, 2.75))      # carrying the harvest
        def crate(nm):
            b = M([mt('crw', '#c87c1c', .55, .06, .2), mt('cra', '#f0302c', .35, .12), mt('crb', '#ffaa14', .4, .12)]); b.box((0, 0, 0), (1.1, 1.7, .8), 0, b=.05); rn = random.Random(3); [b.ball((rn.uniform(-.4, .4), rn.uniform(-.65, .65), .45), .24, 1 + i % 2, 10, 8) for i in range(14)]; return b.obj(nm)
        c = prop('fxcrate', crate); c.hide_render = False; c.matrix_world = Matrix.LocRotScale(W.root.location, Euler(W.root.rotation_euler), W.root.scale) @ Matrix.Translation((1.35, 0, 2.75))
    else:
        rig('p_me').root.location = (0, 0, -80)
        for i, (nm, xy, face) in enumerate((('p_w1', (10.6, -5.2), 2.75), ('p_w2', (13.5, -1.9), 2.9), ('p_w3', (8.8, -10.2), 2.3))):
            q = t - 5.6 - .22 * i; up = sm(q / .55) * (1 - sm((q - 1.25) / .45)); R = put(nm, xy, face, .9, look=(-.32 * up, .25 * (1 - up) * (1, -1, 1)[i], 0), lean=-.05 * up, arms=True); tg = Vector((mix(1.15, .92, up), -.35, mix(2.75, 4.0, up))); R.ik('armR', tg, pole=(-.2, -1, -.6), maxs=1.3)
            c = cup('fxcup%d' % i); c.hide_render = False; c.matrix_world = Matrix.LocRotScale(R.root.location, Euler(R.root.rotation_euler), R.root.scale) @ Matrix.Translation(tg + Vector((.10, .12, .05))) @ Matrix.Rotation(-.95 * up, 4, 'Y')
    if s == 'H4': rig('p_w1')
    # the dragonfly crosses showing its back, wings a blur
    F = O['farfly']; c = Vector(at(cam, .92 - .42 * u, .17 + .03 * sin(u * 7), 30)); F.location = c; back = (cam.location - c).normalized(); fw = (cam.matrix_world.to_3x3() @ Vector((-1, .16 * sin(t * 3), .2))).normalized(); upv = (back * .8 + Vector((0, 0, .6))); lf = upv.cross(fw).normalized(); upv = fw.cross(lf); F.matrix_world = Matrix.Translation(c) @ Matrix((fw, lf, upv)).transposed().to_4x4() @ Matrix.Scale(1.45, 4)
    for w in F.children: sg = 1 if w.location.y > 0 else -1; w.matrix_basis = Matrix.Translation(w.location) @ Matrix.Rotation(sg * (.15 + .5 * sin(t * 95 + w.location.x * 6)), 4, 'X') @ Matrix.Rotation(sg * (1.45 + .25 * w.location.x), 4, 'Z')
    for o in O:
        if o.name.startswith('fd'): q = ((t * .9 + o['k']) % 4) / 4; o.location = (o['x'], o['y'], 16.0 - 9.6 * q * q - .2)
    sun(cam, 'rim', 3.2, '#fff4b8', -.7, .7); air(cam, s, t, [('haze', '#f0f490', .40, 74), ('haze', '#e4f088', .22, 52), ('rays', '#fff6b8', .36, 44), ('rays', '#fffbd8', .12, 16)])
    flock(cam, 'H3', t, [('orange', .055, [(3.6, .02, .62, 22), (4.4, .20, .50, 24), (5.1, .34, .40, 28), (5.7, .3, .3, 32)]), ('blue', .045, [(3.6, .95, .56, 26), (4.6, .80, .44, 28), (5.7, .62, .36, 32)]), ('pink', .05, [(5.5, .95, .50, 22), (6.3, .74, .42, 24), (7.5, .40, .36, 28)]), ('yellow', .05, [(5.5, .02, .62, 24), (6.4, .16, .50, 25), (7.5, .30, .38, 28)]), ('violet', .035, [(3.6, .5, .42, 40), (5.6, .42, .34, 40), (7.5, .6, .40, 36)])])
    drift(cam, 'H3', t, 22, ('#9adc3c', '#e8f070', '#ffe28a'), .009, (30, 48), .08, 8)

LOADED = [None]
def load(s):
    which = 'farm' if s in ('H3', 'H4') else 'sos' if s == 'H5' else 'hive'
    if LOADED[0] == which: return
    LOADED[0] = which; MATS.clear(); bpy.ops.wm.open_mainfile(filepath=CACHE + '/%s.blend' % which)
    forget(); [build_side2, build_night][which == 'sos']() if which != 'farm' else None

def frame(t, out, W, spp, thr=0):
    s = cut2(t); load(s); (pose_farm if s in ('H3', 'H4') else pose_night if s == 'H5' else pose_side2)(t); cfg(W, spp, thr)
    if s in ('H3', 'H4', 'H5'): c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; c.transparent_max_bounces = 24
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
