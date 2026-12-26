"""Act 8: the ending, in the giant's room. Four bonsais joined by bridges, the mayor's $500 booth and the giant.
usage: python end.py build | still out W spp t… | seq out W spp first last step   (t = seconds inside the act)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from room import *
CUTS_E = [(0, 3.2, 'E1'), (3.2, 4.8, 'E2'), (4.8, 6.2, 'E3'), (6.2, 8.01, 'E4')]
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'caption.ttf')

def bridge(b, p0, p1, sag, w, wood=0, rope=1):
    p0, p1 = V3(*p0), V3(*p1); d = p1 - p0; side = V3(-d.y, d.x, 0).normalized(); n = max(8, int(d.length / .55)); R = Matrix.Rotation(atan2(d.y, d.x), 4, 'Z')
    P = [p0 + d * (i / n) - V3(0, 0, sag * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)]
    for p in P: b.box(tuple(p), (d.length / n * .82, w, .16), wood, rot=R, b=.04)
    for s in (-1, 1):
        rail = [p + side * (s * w / 2) + V3(0, 0, 1.0) for p in P]; b.tube(rail, .07, rope, 6)
        for p, q in list(zip(P, rail))[::2]: b.tube([p + side * (s * w / 2), q], .06, rope, 5)

def bridges():
    wd = mt('bridgew', '#d89030', .6, .1, .2); rp = mt('bridger', '#8a5418', .7, .05)
    b = M([wd, rp])
    bridge(b, (6, -1.0, 7.0), (15.5, -11.5, 6.0), 1.2, 1.5); bridge(b, (6, 3.0, 7.2), (15, 12.5, 5.6), 1.2, 1.5); bridge(b, (16, -12.5, 6.4), (27.6, -8, 5.4), .8, 1.1)
    bridge(b, (3.0, .2, 2.7), (-12, -3.0, .15), -.3, 2.4)
    b.obj('e1_bridges')

def fence():
    wd = mt('fwood', '#b06818', .55, .05, .2); rp = mt('frope', '#e8c070', .7, .06)
    b = M([wd, rp]); ys = np.arange(-15, 27, 3.0)
    for y in ys: b.tube([(14.5, y, 0), (14.5, y, 2.3)], .26, 0, 10); b.ball((14.5, y, 2.45), .34, 0, 10, 8)
    for z in (1.1, 2.0): b.tube([(14.5, y, z - .18 * (i % 2)) for i, y in enumerate(np.arange(-15, 25, 1.5))], .09, 1, 6)
    b.obj('st_fence')

def booth():
    red = mt('brred', '#e01c10', .3, .05); white = mt('brwhite', '#fdf6e2', .5, .12); gill = mt('brgill', '#f6e2ac', .7, .2, .12); wd = mt('brwood', '#8a4210', .55, .05, .22); wd2 = mt('brwood2', '#c87820', .55, .08, .22); gold = mt('brgold', '#ffc41c', .25, .12); glow = mt('brglow', '#ffe9a0', .4, 1.4)
    b = M([red, white, gill, wd, wd2, gold, glow]); rnd = random.Random(5)
    b.lathe([(6.6, 9.9), (6.3, 10.7), (5.0, 12.0), (3.0, 13.0), (.02, 13.5)], 0, 56); b.lathe([(6.6, 9.9), (6.2, 9.75), (.02, 10.4)], 2, 56)
    for k in range(34):
        a = rnd.uniform(0, 6.3); u = rnd.uniform(.05, .85); r = float(np.interp(u, [0, .2, .55, .85, 1], [6.45, 5.7, 4.0, 2.0, 0])); z = float(np.interp(u, [0, .2, .55, .85, 1], [10.35, 11.35, 12.5, 13.25, 13.5]))
        s = rnd.uniform(.3, .7); b.ball((r * cos(a), r * sin(a), z), (s, s, s * .45), 1, 12, 7)
    for x in (-3.6, 3.6):
        for y in (-3.8, 3.8): b.tube([(x, y, 0), (x, y, 10.3)], .36, 3, 10)
    for k in range(9): b.box((-3.2, -3.4 + .85 * k, 1.5), (.7, .8, 3.0), 4 if k % 2 else 3, b=.1)
    b.box((-3.2, 0, 3.2), (1.6, 8.2, .45), 4, b=.12)
    for s in (-1, 1):
        for x in (-4.2, 3.6): b.ball((x, s * 4.5, 7.4), (.75, .75, .95), 6, 14, 10); b.tube([(x, s * 4.5, 8.3), (x, s * 4.0, 9.8)], .08, 3, 5); b.lathe([(.55, 8.2), (.1, 8.6)], 5, 12, c=(x, s * 4.5, 0))
    for _ in range(130):
        r = 1.5 * rnd.random() ** .5; a = rnd.uniform(0, 6.3); z = 3.5 + (1.5 - r) * .6 * rnd.random(); b.lathe([(.01, 0), (.36, .02), (.36, .12), (.01, .14)], 5, 10, c=(-3.2 + r * cos(a) * .5, -2.2 + r * sin(a), z))
    o = b.obj('st_booth'); return o

def sign():
    root = empty('st_sign')
    b = M([mt('sgwood', '#a85a10', .55, .05, .2), mt('sgface', '#fff3cc', .6, .12)])
    b.tube([(0, 0, 0), (0, 0, 5.0)], .28, 0, 10); b.box((0, 0, 6.6), (.5, 6.2, 3.7), 0, b=.18); b.box((-.28, 0, 6.6), (.1, 5.5, 3.05), 1, b=.04)
    child(b, 'st_sign_board', root)
    cu = bpy.data.curves.new('price', 'FONT'); cu.body = '$500'; cu.font = bpy.data.fonts.load(FONT); cu.size = 2.25; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .05; cu.offset = .025
    cu.materials.append(mt('sgred', '#d8100c', .4, .06, 0))
    o = bpy.data.objects.new('st_price', cu); bpy.context.scene.collection.objects.link(o); o.parent = root; o.location = (-.4, 0, 6.6); o.rotation_euler = (pi / 2, 0, -pi / 2)
    return root

def mayor():
    def extra(b, ms):
        n = len(ms); ms += [mt('mgold', '#ffbe10', .25, .1), mt('mbelt', '#a8102c', .45, .05), mt('mwhite', '#f8f4ec', .6, .1), mt('mgem', '#20e0a0', .2, .5), mt('mink', '#241008', .5), mt('mmouth', '#b81c14', .5, .1), mt('mblush', '#e88a78', .6)]
        b.box((.515, 0, 3.55), (.05, .62, .9), n + 2, b=.02); b.tube([(.57, 0, 3.95), (.6, 0, 3.05)], [.09, .15], n, 8)
        for s in (-1, 1): b.tube([(.575, s * .24 + .13 * sin(a), 4.62 + .09 * cos(a)) for a in np.linspace(-1.2, 1.2, 7)], .028, n + 4, 6); b.ball((.555, s * .4, 4.47), (.02, .1, .06), n + 6, 8, 6)
        b.ball((.56, 0, 4.24), (.04, .17, .11), n + 5, 10, 8)
        for s in (-1, 1): b.tube([(.52, s * .95, 3.95), (.56, s * .2, 3.25)], .09, n, 8); b.box((0, s * .95, 4.02), (1.14, .42, .16), n, b=.05)
        for k in range(15): a = pi * k / 14; b.ball((.6, -.62 * cos(a), 3.85 - .95 * sin(a)), .11, n, 8, 6)
        b.ball((.62, 0, 2.82), (.12, .24, .28), n + 3, 12, 8); b.box((0, 0, 2.18), (1.06, 2.06, .34), n + 1, b=.05); b.box((.55, -.62, 1.92), (.3, .5, .55), n + 1, b=.08); b.box((.55, 0, 2.18), (.1, .42, .4), n, b=.04)
        for s in (-1, 1): b.tube([(.6, s * .04, 4.5), (.62, s * .2, 4.47), (.6, s * .34, 4.39)], [.075, .06, .02], n + 2, 6)
        for _ in range(46):
            r = random.Random(len(b.v)); b.ball((r.uniform(-.5, .32), r.uniform(-.6, .6), r.uniform(5.12, 5.38)), r.uniform(.17, .27), n + 2, 8, 6)
        for s in (-1, 1): b.box((-.12, s * .6, 4.75), (.8, .18, .5), n + 2, b=.08)
    P = person('st_mayor', '#0e8a3c', '#0e8a3c', '#0a6e30', hair=None, extra=extra, shoe='#e8b014', face=False); return P

def queue():
    def hat_cone(col):
        def f(b, ms):
            n = len(ms); ms.append(mt('hat' + col, col, .45, .06)); b.lathe([(1.05, 5.2), (.62, 5.32), (.05, 6.9)], n, 20)
        return f
    def flowers(b, ms):
        n = len(ms); ms += [mt('fl1', '#ff7ab4', .5, .1), mt('fl2', '#ffd83c', .5, .1)]
        for k in range(12): a = 2 * pi * k / 12; b.ball((.62 * cos(a), .66 * sin(a), 5.3), .2, n + k % 2, 8, 6)
    def bee(b, ms):
        n = len(ms); ms.append(mt('beek', '#1c1008', .5))
        for z in (2.45, 3.05, 3.65): b.box((0, 0, z), (1.03, 2.03, .28), n, b=.03)
        for s in (-1, 1): b.tube([(0, s * .3, 5.2), (.1, s * .5, 6.0)], .04, n, 5); b.ball((.1, s * .5, 6.05), .13, n, 8, 6)
    L = [person('st_q1', '#9a28c8', '#9a28c8', '#24469a', skin='#b87448', hair='#241008', extra=hat_cone('#e8761c')),
         person('st_q2', '#3cb41c', '#3cb41c', '#e8b81c', hair='#a84c14', extra=hat_cone('#6a3cc8')),
         person('st_q3', '#18b8c8', '#f4e4c0', '#18b8c8', hair='#f4c860', extra=flowers),
         person('st_q4', '#ffc414', '#ffc414', '#2a1a10', hair='#4a2a12', extra=bee)]
    return L

def hero():
    def extra(b, ms):
        n = len(ms); ms += [mt('hcream', '#f8e8c4', .6, .1), mt('hbrown', '#7a3c0c', .55, .05, .15), mt('hgold', '#ffbe10', .3, .1), mt('hink', '#241008', .5), mt('hleaf', '#58c41c', .5, .1)]
        b.box((.515, 0, 3.15), (.05, .8, 1.7), n, b=.02); b.box((0, 0, 2.18), (1.06, 2.06, .34), n + 1, b=.05); b.box((.56, 0, 2.18), (.08, .4, .28), n + 2, b=.03)
        for s in (-1, 1): b.box((.535, s * .6, 3.15), (.08, .22, 1.7), n + 1, b=.02); b.tube([(.6, s * .08, 4.73), (.6, s * .36, 4.86)], .04, n + 3, 6)
        b.lathe([(.02, 0), (.26, .2), (.02, .62)], n + 4, 8, c=(-.35, -.35, 5.25))
    return person('st_hero', '#22a81c', '#22a81c', '#8a4a10', hair='#a85410', extra=extra, shoe='#5a2c0c')

def build_end():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c
    set_globals(0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0})
    backdrop(.25); shell(); desk(); shelf(); giant(); lights(); bridges(); fence(); booth(); sign(); mayor(); queue(); hero()
    bpy.data.objects['shelf'].location.y = 44
    for n in ('mug', 'notebook', 'fork', 'lamp'): show(bpy.data.objects[n], False)
    for name, loc, sc, seed in (('e1_tree', (6, 1, 0), 1.08, 11), ('tree_r', (16, -12.5, 0), .72, 31), ('tree_l', (15.5, 13.5, 0), .66, 47)): bonsai(name, sc, True, seed).location = loc
    for i, (y, s) in enumerate(((8.5, .52), (-9.5, .58), (.0, .40))): bonsai('sill%d' % i, s, i < 2, 21 + i).location = (28.6, y, .9)
    o, W = ladybug('#e01810', '#1f9a3a'); o.name = 'e1_lady'; o.scale = (2.2,) * 3; o.data.materials[4] = mt('ladyhair', '#1c0e08', .6)
    for i, (p, sd, _) in enumerate(W): p.name = 'e1_wing%d' % i; p.scale = (1.55, 1.35, 1.35)
    b = M([mt('lbask', '#e89c14', .55, .08, .2), mt('lbask2', '#8a4a0c', .6, .05, .2), mt('lbseam', '#1c0806', .4)])
    b.box((-.62, 0, 1.02), (.62, 1.0, .52), 0, b=.07); b.box((-.62, 0, 1.3), (.7, 1.08, .1), 1, b=.03); b.box((-.94, 0, 1.02), (.04, .16, .54), 1, b=.01)
    for y in (-.38, .38): b.box((-.945, y, 1.02), (.04, .08, .54), 1, b=.01)
    b.tube([(1.165 * cos(a), 0, .1 + .735 * sin(a)) for a in np.linspace(.35, pi - .02, 20)], .035, 2, 6); child(b, 'e1_ladybask', o)

def pose_end(t):
    s = next((n for a, b, n in CUTS_E if a <= t < b), 'E4'); t0, t1 = next((a, b) for a, b, n in CUTS_E if n == s); u = (t - t0) / (t1 - t0); cam = bpy.data.objects['cam']; O = bpy.data.objects
    for o in O:
        if o.name.startswith('e1_') and o.parent is None: show(o, s == 'E1')
        if o.name.startswith('st_') and o.parent is None: show(o, s != 'E1')
    G, H = O['giant'], O['g_head']; show(G, s == 'E4'); G.rotation_euler = (0, 0, pi)
    for n in FACES: show(O['gf_' + n], s == 'E4' and n == 'wow')
    B, M_, Sg = O['st_booth'], O['st_mayor'], O['st_sign']; Q = [O['st_q%d' % i] for i in range(1, 5)]; Hr = O['st_hero']
    import hands
    from motion import rig, go, stay, spring, sm, cruise
    from fx import flock, drift, air, sun, prop, fmat
    from mathutils import Euler
    hands.hideall(O)
    for o in O:
        if o.name.startswith('fx'): o.hide_render = True
    def coin(nm):
        b = M([fmat('coin', '#ffc41c', .2, .30), fmat('coin2', '#e89a08', .25, .15)]); b.tube([(0, 0, -.05), (0, 0, .05)], .42, 0, 30); b.ball((0, 0, .06), (.24, .24, .03), 1, 16, 8); b.ball((0, 0, -.06), (.24, .24, .03), 1, 16, 8)
        b.tube([(.42 * cos(a), .42 * sin(a), 0) for a in np.linspace(0, 2 * pi, 33)], .07, 1, 8); return b.obj(nm)
    def loc(r, p): return Matrix.LocRotScale(r.location, Euler(r.rotation_euler), r.scale) @ Vector(p)
    warm = [('rays', '#ffe6b0', .30, 44), ('rays', '#fff0cc', .09, 13)]
    for q in Q: show(q, s in ('E1', 'E3'))
    show(Hr, s == 'E4'); Hr.scale = (1.2,) * 3; B.scale = (1, 1, .9 if s == 'E2' else 1); M_.scale = (1.06 if s == 'E2' else 1,) * 3
    if s == 'E1':
        aim(cam, L3((-29, 6.5, 19.5), (-25.5, 5.5, 18.3), ease(u)), (6, 1, 7.5), .52, .60, 55, 0)
        L = O['e1_lady']; p = lambda x: V3(-8.5 + 2.35 * x, 7.2 - 1.55 * x + .5 * sin(x * 1.7), 9.0 + .95 * x + .35 * sin(x * 2.6)); v = p(t + .05) - p(t - .05); L.location = p(t); L.rotation_euler = (.12 * sin(t * 1.7 + 1), -.10 - .06 * cos(t * 2.6), atan2(v.y, v.x) + .22)
        for i in range(2): w = O['e1_wing%d' % i]; sd = -1 if i == 0 else 1; w.rotation_euler = (sd * (.80 + .42 * sin(2 * pi * 7.0 * t)), -.45, sd * (1.75 + .08 * cos(2 * pi * 7.0 * t)))
        # neighbours crossing the new bridge down to the desk
        p0, p1 = V3(3.0, .2, 2.7), V3(-12, -3.0, .15); D = (p1 - p0).length
        for i, (q, k0, sg, vv) in enumerate(zip(Q, (.10, .34, .62, .80), (1, 1, 1, 1), (1.45, 1.55, 1.5, 1.5))):
            q.scale = (.36,) * 3; f = lambda x, k0=k0, sg=sg, vv=vv, i=i: (lambda k: p0 + (p1 - p0) * k + V3(0, (.25, -.3, .2, -.2)[i], .3 * 4 * k * (1 - k) + .10))(k0 + sg * vv * x / D)
            go(rig(q), f, t, -1.0, z=f(t).z, look=(-.1, .35 * sin(t * 1.3 + i), 0))
        flock(cam, 'E1', t, [('blue', .055, [(-.3, .02, .62, 20), (.9, .22, .72, 20), (2.1, .40, .80, 21), (3.4, .62, .74, 22)]), ('orange', .050, [(-.3, 1.05, .26, 22), (1.0, .84, .20, 24), (2.2, .66, .26, 26), (3.4, .5, .18, 28)]), ('pink', .035, [(-.3, .3, .24, 30), (1.6, .40, .18, 32), (3.4, .3, .1, 34)])])
        sun(cam, 'rim', 2.8, '#ffe0a0', .5, .6); air(cam, 'E1', t, warm); drift(cam, 'E1', t, 28, ('#fff0c0', '#ffe28a', '#9adc3c'), .0040, (12, 34), .03, 5, glow=2.0)
    if s == 'E2':
        Sg.location = (6, 30, 0); show(Sg, False)
        aim(cam, L3((-22, 0, 3.4), (-20.3, 0, 3.4), ease(u)), (-7, 0, 3.9), .5, .59, 40, 0)
        B.location = (2.0, 0, 0); q = t - 3.2; R = rig(M_); w = spring(q / .55, 1.4, 5.5); M_.rotation_euler = (0, 0, pi); fl = min(1, max(0, (q - .38) / .72)); ct = math.exp(-((q - 1.10) / .07) ** 2)
        stay(R, t, (-7.0, 0, 0), look=(.02 - .34 * sin(pi * fl) + .05 * ct, .10 * sin(q * 3), .06 * sin(q * 4)), twist=.10 * sin(q * 2.4), lean=-.05 + .03 * ct); M_.rotation_euler.z = pi
        R.ik('armL', (.42, 1.62, 2.42 + .03 * sin(q * 6)), pole=(-.35, 1, .1)); pt = Vector((1.35, -1.35, 2.75 + .35 * sm(q / .3) + .35 * math.exp(-((q - .36) / .08) ** 2) - .22 * ct)); R.ik('armR', pt, pole=(-.2, -1, -.6), foot=None)
        c = prop('fxcoin', coin); c.hide_render = False; hp = loc(M_, pt + Vector((.15, 0, .45))); c.location = hp + V3(0, 0, 2.9 * 4 * fl * (1 - fl)); c.scale = (1.15,) * 3; c.rotation_mode = 'XYZ'; c.rotation_euler = (0, pi / 2 + 2 * pi * 4 * fl, .3)
        flock(cam, 'E2', t, [('yellow', .055, [(3.0, .02, .5, 11), (3.8, .14, .40, 12), (4.9, .10, .24, 13)])])
        sun(cam, 'rim', 2.6, '#ffe0a0', .5, .6); air(cam, 'E2', t, [('rays', '#ffe6b0', .22, 24), ('rays', '#fff0cc', .08, 9)]); drift(cam, 'E2', t, 22, ('#fff0c0', '#ffe28a'), .0040, (8, 22), .025, 6, glow=2.5)
    if s in ('E3', 'E4'):
        B.location = (3.0, -7.5, 0); Sg.location = (-2.0, .8, 0); Sg.rotation_euler = (.018 * sin(t * 3), 0, 0)
        v = ease((t - 4.8) / 3.2); aim(cam, L3((-42, 1, 15.0), (-39, 1.5, 14.0), v), (-3, -.6, 5.4), .5, .53, 41, 0)
        sun(cam, 'rim', 2.8, '#ffe0a0', .5, .6); air(cam, 'E3', t, warm); drift(cam, 'E3', t, 28, ('#fff0c0', '#ffe28a'), .0036, (14, 38), .025, 7, glow=2.5)
        flock(cam, 'E3', t, [('blue', .05, [(4.6, -.05, .34, 28), (5.6, .16, .26, 28), (6.4, .10, .40, 30), (7.2, .08, .56, 30), (8.2, .14, .62, 32)]), ('orange', .042, [(4.6, 1.05, .26, 28), (5.7, .84, .20, 30), (7.0, .92, .22, 30), (8.2, .84, .14, 32)])])
    if s == 'E3':
        # the line moves up one place, everybody walks; the first one hands over a coin
        for i, (q, y) in enumerate(zip(Q, (7.6, 5.2, 2.8, .4))):
            q.scale = (1,) * 3; dl = 4.72 + .10 * (3 - i); f = lambda x, i=i, y=y, dl=dl: V3(-8.0 + .12 * i, y - 1.9 * cruise((x - dl) / 1.05, .3), 0); go(rig(q), f, t, 4.4, look=(-.05, .30 * (-1) ** i * sm((t - 5.7) / .3), 0)); q.rotation_euler = (0, 0, -pi / 2 - .22)
        q = t - 4.8; M_.rotation_euler = (0, 0, pi - .2); R = rig(M_); stay(R, t, (-4.9, -5.0, 0), look=(.03, -.55 * sm((q - .1) / .4), .05 * sin(q * 5)), twist=-.20 * sm(q / .4)); M_.rotation_euler.z = pi - .2
        Rq = rig(Q[3]); k = sm((q - .55) / .3); a_ = loc(Q[3], (1.95, -.2, 2.9)); b_ = loc(M_, (1.75, -.9, 2.9)); gv = sm((q - .88) / .22); m = a_.lerp(b_, .5) ; hq = loc(Q[3], (.6, -1.2, 2.0)).lerp(m, k * (1 - .7 * sm((q - 1.1) / .3))); hm = loc(M_, (.7, -1.6, 2.2)).lerp(m + V3(0, 0, -.35), sm((q - .45) / .35)); iv = lambda r, p: Matrix.LocRotScale(r.location, Euler(r.rotation_euler), r.scale).inverted() @ Vector(p)
        Rq.ik('armR', iv(Q[3], hq), maxs=1.35); R.ik('armR', iv(M_, hm), maxs=1.35); R.bend('armL', (.3, -.35 - .15 * sin(q * 7), 0), .9 + .2 * sin(q * 7), .1)
        c = prop('fxcoin', coin); c.hide_render = False; c.location = (hq + V3(0, 0, .35)).lerp(hm + V3(0, 0, .5), gv); c.rotation_euler = (0, pi / 2, q * 4); c.scale = (1.0,) * 3
    if s == 'E4':
        q = t - 6.2; R = rig(M_); M_.rotation_euler = (0, 0, pi - .2); up = sm((q - .35) / .3); stay(R, t, (-6.0, -4.0, 0), look=(-.20 * up, -.45 * up * (1 - sm((q - 1.1) / .3)), 0), lean=-.04 * up); M_.rotation_euler.z = pi - .2; w = spring((q - .3) / .6, 1.4, 5.5) if q > .3 else 0
        R.bend('armR', (-.3 - 1.7 * w + .12 * sin(q * 9) * w, -.4 * w, 0), .4, .1); R.bend('armL', (.35, -.7, 0), .9 + .1 * sin(q * 6), .1)
        # the hero turns to the viewers and presents him
        Rh = rig(Hr); w = spring((t - 6.42) / .6, 1.5, 5.5) if t > 6.42 else 0; hop = max(0, sin((q - .5) * 6.2)) * .75 * sm((q - .5) / .3); stay(Rh, t, (-13.4, .9, hop), look=(-.06, .20 * sin(q * 2.6), .06 * sin(q * 5)), twist=.08 * sin(q * 3.1)); Hr.rotation_euler = (0, 0, pi)
        for k, g in (('armL', 1), ('armR', -1)): Rh.bend(k, (g * (.2 + 1.95 * w) + .22 * sin(q * 9 + g) * w, -.3 * w, 0), .35 + .22 * sin(q * 9 + g + .8) * w, .1)
        r = spring((t - 6.22) / .95, .95, 7.5) if t > 6.22 else 0; G.scale = (1.68,) * 3; G.location = (23, 4.0, -35 + 29.0 * r); H.rotation_euler = (.07 * sin(t * 2), .08, -.12 + .10 * sin(t * 1.4)); bpy.context.view_layer.update()
        k = spring((t - 6.55) / .8, 1.2, 5) if t > 6.55 else 0; wv = sin((t - 6.6) * 7.5) * .28
        hands.holding('L', G, (15.0, -8.8 + 1.6 * wv, -8 + 24.3 * k), (-.05, -.12 + wv, 1), (-1, 0, .1), .15)

def frame_end(t, out, W, spp, thr=0):
    pose_end(t); cfg(W, spp, thr); c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': build_end(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/end.blend', compress=False); print('BUILD', sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        bpy.ops.wm.open_mainfile(filepath=CACHE + '/end.blend'); out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame_end(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if not os.path.exists(f): frame_end(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
