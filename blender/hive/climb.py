"""Act 5: the two friends break the rule and climb past the last leaf.
C1-C3 reuse the act 1 hive (hive.blend); C4-C5 are a new set on the highest branch (branch.blend).
usage: python climb.py build | still out W spp t… | seq out W spp first last step   (t = seconds inside the act)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shots
from shots import *
import canopy as C
from canopy import atd, floor, tall, person_at, keep, foliage, leafmeshes, glowshroom, hero_, mt
from render import cfg, CACHE
from sos import mushmesh
from motion import *
from motion import lerp as mix
from fx import *
from shots import lerp  # the camera keys of act 1

CUTS5 = [(0, 1.8, 'C1'), (1.8, 4.2, 'C2'), (4.2, 6.1, 'C3'), (6.1, 7.9, 'C4'), (7.9, 10.01, 'C5')]
def cut5(t): return next((n for a, b, n in CUTS5 if a <= t < b), 'C5')
def span(s): return next((a, b) for a, b, n in CUTS5 if n == s)
def ease(u): u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)

# ───────────── the two friends ─────────────
def curls(b, mi):
    r = random.Random(11)
    for _ in range(70): b.ball((r.uniform(-.6, .34), r.uniform(-.66, .66), r.uniform(5.1, 5.5)), r.uniform(.17, .26), mi, 8, 6)
    for q in (-1, 1): b.box((-.14, q * .6, 4.75), (.8, .2, .55), mi, b=.08)
def friend(name, shock=False):
    def extra(b, ms):
        n = len(ms); ms += [mt('fvest', '#9c1030', .55, .05), mt('fscarf', '#ffc21c', .5, .1), mt('fhair', '#140c0a', .6, 0, .1), mt('fbelt', '#4a2408', .55), mt('fgold', '#ffbe10', .3, .1), mt('fink', '#1c0c04', .4), mt('fwhite', '#ffffff', .4, .2, 0)]
        for q in (-1, 1): b.box((.52, q * .42, 3.05), (.07, .5, 1.7), n, b=.02)
        b.ball((.55, 0, 3.86), (.2, .6, .26), n + 1, 14, 10); b.box((0, 0, 2.18), (1.06, 2.06, .34), n + 3, b=.05); b.box((.56, 0, 2.18), (.08, .4, .28), n + 4, b=.03)
        curls(b, n + 2); face(b, n + 5, shock)
    return person(name, '#f06a1c', '#f06a1c', '#2a2050', skin='#b87448', hair=None, extra=extra, face=False)
def face(b, n, shock):
    """n = ink material, n + 1 = white"""
    if shock:
        for q in (-1, 1): b.ball((.555, q * .24, 4.68), (.03, .15, .18), n + 1, 12, 10); b.ball((.585, q * .23, 4.67), (.025, .055, .07), n, 10, 8); b.tube([(.57, q * .1, 5.0), (.57, q * .34, 4.92)], .028, n, 5)
        b.ball((.56, 0, 4.3), (.04, .13, .15), n, 12, 10)
    else:
        for q in (-1, 1): b.ball((.565, q * .22, 4.66), (.02, .06, .1), n, 10, 8); b.tube([(.575, q * .1, 4.9), (.575, q * .34, 4.93)], .028, n, 5)
        b.tube([(.575, .2 * sin(a), 4.42 - .1 * cos(a)) for a in np.linspace(-1.1, 1.1, 8)], .022, n, 5)
def buddy(name, shock=False):
    """the narrator: green jacket, straps, leaf in the hair"""
    def extra(b, ms):
        n = len(ms); ms += [mt('hcream', '#f8e8c4', .6, .1), mt('hbrown', '#7a3c0c', .55, .05, .15), mt('hgold', '#ffbe10', .3, .1), mt('hleaf', '#58c41c', .5, .1), mt('fink', '#1c0c04', .4), mt('fwhite', '#ffffff', .4, .2, 0)]
        b.box((.515, 0, 3.15), (.05, .8, 1.7), n, b=.02); b.box((0, 0, 2.18), (1.06, 2.06, .34), n + 1, b=.05); b.box((.56, 0, 2.18), (.08, .4, .28), n + 2, b=.03)
        for q in (-1, 1): b.box((.535, q * .6, 3.15), (.08, .22, 1.7), n + 1, b=.02)
        b.lathe([(.02, 0), (.26, .2), (.02, .62)], n + 3, 8, c=(-.35, -.35, 5.25)); face(b, n + 4, shock)
    return person(name, '#22a81c', '#22a81c', '#8a4a10', hair='#a85410', extra=extra, shoe='#5a2c0c', face=False)
def kids(r): return {k: next(c for c in r.children if c.name.split('.')[0].endswith(k)) for k in ('armL', 'armR', 'legL', 'legR')}
def wearing(P, s):
    r = P['root']; r['cx'] = s
    for q in r.children_recursive: q['cx'] = s
    return P

# ───────────── the hive side ─────────────
def camera(s, u):
    """camera of cut s at progress u"""
    if s == 'C1': return ((-50.0, 0.0, 52.0), (0, 0, 55.6), .80 - .05 * u, .34 + .11 * u, 40)
    if s == 'C2': return ((-17.0 + 1.5 * u, 0.0, 88.0 - 2.0 * u), (5, 0, 12), .52, .70, 56)
    return ((-9.0, 0.0, 60.0 + 1.2 * u), (24, 0, 60.0 + 1.2 * u), .5, .52, 50)

def ladder(b, top, bot, width, step, side, r=1.0):
    """rope ladder from top to bottom; side = direction of the rungs. Twisted rope, turned rungs and a lashing at every joint"""
    d = bot - top; L = d.length; d.normalize(); w = side * (width / 2); nrm = d.cross(side); K = int((L + 6) / step * 5)
    for q in (-1, 1):
        b.tube([top + w * q - d * 3, bot + w * q + d * 3], width * .036 * r, 0, 10)
        for ph in (0, 2.1, 4.2): b.tube([top + w * q - d * 3 + d * ((L + 6) * i / K) + (side * cos(i * 1.05 + ph) + nrm * sin(i * 1.05 + ph)) * width * .026 * r for i in range(K + 1)], width * .021 * r, 3, 5)
    for k in range(int(L / step) + 3):
        p = top + d * (k * step - step); X = [-1.17, -1.13, -1.0, -.5, 0, .5, 1.0, 1.13, 1.17]; b.tube([p + w * x for x in X], [width * v * r for v in (.028, .046, .044, .040, .042, .040, .044, .046, .028)], 1 if k % 3 else 2, 14)
        for q in (-1, 1):
            for j in (-1, 0, 1): b.lathe([(width * .054 * r, -.013 * width), (width * .066 * r, 0), (width * .054 * r, .013 * width)], 3, 12, c=(0, 0, 0)) if False else b.tube([p + w * q * (1 + j * .045) + (d * cos(a) + nrm * sin(a)) * width * .058 * r for a in np.linspace(0, 2 * pi, 13)], width * .014 * r, 3, 5, False)

LAD = {}; CL = {'C2': dict(v=(.24, .50), h=.20, sp=2.3, follow=.45, w=2.75), 'C3': dict(v=(.25, .70), h=.235, sp=2.35, follow=.86, w=2.75)}
GAP, LX = 1.12, .84                    # distance between rungs and from the spine to the ladder, in body units
def build_side():
    O = bpy.data.objects; cam = O['cam']; wood = [mt('lrope', '#f0d8a0', .7, .06, .16), mt('lrung', '#c8741c', .5, .03, .22), mt('lrung2', '#a85a12', .5, .03, .22), mt('lrope2', '#d8b878', .75, .04, .2)]
    # C1: the two on the balcony
    aim(cam, *camera('C1', .5), 0); bpy.context.view_layer.update()
    for P, u, v, h in ((buddy('cx_a1'), .28, .775, .265), (friend('cx_b1'), .70, .785, .27)):
        r = P['root']; p = unproject(cam, u, v, DECK); r.location = p; r['base'] = list(p); r.scale = (tall(p, h) / 5.45,) * 3; r.rotation_euler.z = atan2(cam.location.y - p.y, cam.location.x - p.x); wearing(P, 'C1')
    # C2 and C3: a ladder and the two on it, holding its rungs
    for s, t_, b_ in (('C2', (.33, -.06, 11.0), (.60, .86, 36.0)), ('C3', (.435, -.08, 17.0), (.555, 1.08, 20.0))):
        aim(cam, *camera(s, .0), 0); bpy.context.view_layer.update(); top, bot = atd(*t_), atd(*b_); side = (cam.matrix_world.to_3x3() @ Vector((1, 0, 0))).normalized(); q = CL[s]; LAD[s] = (top, bot, side, 1); p, _ = on_ladder(s, q['v'][0] + q['h'] * .5); sc = tall(p, q['h']) / 5.45; step = GAP * sc; up = (top - bot).normalized()
        if s == 'C3': top, bot = top + up * 16, bot - up * 16
        else: top, bot = top + up * 14, bot - up * 26
        b = M(wood); ladder(b, top, bot, q['w'] * sc, step, side); o = b.obj('cx_ladder_' + s); o['cx'] = s; n = []
        for i, v in enumerate(q['v']): LAD[s] = (top, bot, side, 1); p, R = on_ladder(s, v + q['h']); n.append(round((p - top).length / step))
        n[1] = max(n[1], n[0] + 7); LAD[s] = (top, bot, side, sc, step, n, R)
        for P in (buddy('cx_a' + s), friend('cx_b' + s)): P['root'].scale = (sc,) * 3; wearing(P, s)

def on_ladder(s, v):
    """the point of the ladder of cut s seen at screen height v, and the root orientation of a climber there"""
    cam = bpy.data.objects['cam']; top, bot, side = LAD[s][:3]; mi = cam.matrix_world.inverted()
    def sv(k): p = mi @ top.lerp(bot, k); return .5 - p.y / -p.z / (2 * math.tan(cam.data.angle / 2)) if p.z < -.1 else -9
    lo, hi = -.2, 1.2
    for _ in range(40):
        m = (lo + hi) / 2
        if sv(m) < v: lo = m
        else: hi = m
    p = top.lerp(bot, lo); up = (top - bot).normalized(); front = cam.matrix_world.translation - p; front -= up * front.dot(up); front.normalize(); left = up.cross(front)
    return p, Matrix((front, left, up)).transposed()

def pose_side(t):
    s = cut5(t); t0, t1 = span(s); u = (t - t0) / (t1 - t0); O = bpy.data.objects; shots.pose(1.3 + .4 * u); cam = O['cam']
    for o in O:
        n = o.name
        if n.startswith(('hero', 'arm', 'flowers', 'ladybug', 'dragonfly', 'lw', 'dw')) and o.type in ('MESH', 'EMPTY') and 'cx' not in o: o.hide_render = True
        if 'cx' in o: o.hide_render = o['cx'] != s
        if n.startswith('fx') or (n.startswith('flies') and s != 'C1'): o.hide_render = True          # those near this camera would be huge
        if s != 'C1':
            if n.startswith(('deck', 'lantern', 'brroot', 'dbridges', 'branch')): o.hide_render = True
            if n.startswith(('low_', 'nbridges', 'wall_back', 'terraces_back', 'mossbrackets_back', 'fences_back', 'vines_back', 'h_', 'tree_')) and o.type in ('MESH', 'EMPTY'): o.hide_render = False
    if s == 'C1':
        aim(cam, *camera(s, ease(u)), 0); bpy.context.view_layer.update(); A, B = rig('cx_a1'), rig('cx_b1')
        # he spots the ladder and points up at it; the friend follows the finger, then nods
        w = spring((t - .25) / 1.1, 1.7, 5.5); g = sm((t - .55) / .5); n = sm((t - 1.05) / .2) * max(0, sin((t - 1.05) * 13)) * .22
        sun(cam, 'rim', 3.0, '#ffe9a8', .7, .7); air(cam, s, t, [('haze', '#f0b860', .26, 62), ('rays', '#ffe9a0', .38, 44), ('rays', '#fff0c0', .14, 14)])
        stay(A, t, A.root['base'], look=(-.22 * g, .30 * sm(t / .4) - .1 * g, .06), twist=-.16 * w, lean=-.04 * w); A.bend('armL', (.35 * w, -2.35 * w, 0), .30 - .12 * w, .1)
        stay(B, t, B.root['base'], look=(-.25 * g + n, -.42 * sm((t - .15) / .4), 0), twist=-.12 * g); B.bend('armR', (-.2 - .15 * g, -.5 * g, 0), .4 + 1.2 * g)
        flock(cam, 'C1', t, [('orange', 0.058, [(-.4, 1.1, .40, 17), (.5, .80, .47, 15), (1.2, .52, .60, 14), (2.2, -.1, .50, 12)]), ('blue', 0.049, [(-.3, -.1, .66, 13), (.7, .14, .54, 15), (1.9, .42, .42, 18), (2.6, .6, .3, 20)])])
        return
    top, bot, side, sc, step, n, R = LAD[s]; q = CL[s]; up = R.col[2]; hh = lambda i: q['sp'] * (t - t0) + (.55 if i else 0) + .10 * sin((t - t0) * q['sp'] / GAP * pi * 1.0 + i)
    pos, P, a, b, fov = camera(s, 0); off = up * (q['follow'] * q['sp'] * (t - t0) * sc); rt = R.col[1]
    aim(cam, Vector(pos) + off + rt * (1.1 * (ease(u) - .5)) * (1.6 if s == 'C3' else .8), Vector(P) + off, a, b, fov, 0); bpy.context.view_layer.update()
    sun(cam, 'rim', 2.6, '#fff0b8', .5, .75); air(cam, s, t, [('haze', '#d8a850' if s == 'C3' else '#5c9c80', .30, 34 if s == 'C3' else 46), ('rays', '#ffeaa8', .34, 24), ('rays', '#fff2c8', .20, 11)])
    # the whole rope sways a little, and everybody on it with it
    ang = .012 * sin(t * 2.6) + .005 * sin(t * 5.1 + 1); piv = top - up * 14; SW = Matrix.Translation(piv) @ Matrix.Rotation(ang, 4, R.col[0]) @ Matrix.Translation(-piv); O['cx_ladder_' + s].matrix_world = SW
    for i, nm in enumerate(('cx_a' + s, 'cx_b' + s)):
        rg = rig(nm); h = hh(i); climb(rg, h, GAP, t + i * .7, LX); base = top - up * (n[i] * step) + up * (h * sc) - R.col[0] * (LX * sc); m = R.to_4x4(); m.translation = base; rg.root.matrix_world = SW @ m @ Matrix.Scale(sc, 4)
    if s == 'C2': flock(cam, 'C2', t, [('blue', 0.065, [(1.6, 1.12, .30, 15), (2.5, .82, .42, 15), (3.3, .70, .60, 16), (4.3, .95, .78, 15)]), ('yellow', 0.052, [(1.7, .06, .92, 15), (2.7, .22, .70, 17), (3.6, .12, .46, 17), (4.4, -.12, .34, 15)]), ('pink', 0.035, [(1.8, .35, .20, 26), (3.0, .22, .26, 26), (4.4, .30, .12, 26)])]); drift(cam, 'C2', t, 26, ('#9adc3c', '#ffd850', '#ff9cc8'), .010, (9, 26), .10, 3)
    else: flock(cam, 'C3', t, [('orange', 0.080, [(3.9, -.12, .62, 13), (4.8, .14, .52, 13), (5.5, .20, .34, 14), (6.3, -.1, .18, 14)]), ('violet', 0.058, [(4.0, .98, .20, 19), (5.0, .82, .33, 18), (6.3, .92, .56, 18)]), ('blue', 0.043, [(4.1, .30, .95, 24), (5.2, .20, .80, 24), (6.3, .30, .66, 24)])]); drift(cam, 'C3', t, 26, ('#9adc3c', '#ffd850', '#ff9cc8'), .011, (9, 26), .10, 5)

# ───────────── the highest branch ─────────────
def dirt():
    def build(n, N_, T):
        p = n.pos(); big = n.noise(p, .16, 3, .6); fine = n.noise(p, 1.6, 4, .65); patch = n.noise(n.add(p, n.comb(31.0, 7.0, 0.0)), .23, 4, .7)
        c = n.ramp(n.add(n.mul(big, .6), n.mul(fine, .4)), [(.34, '#8a4a10'), (.5, '#c8781c'), (.66, '#eca038')]); c = n.mix(n.step(patch, .52, .62), c, n.ramp(fine, [(.35, '#6a8a0c'), (.65, '#b8cc1c')])); return {'color': c}
    return mat('topdirt', build, .75, .1, False)

def build_branch():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c; cam.clip_end = 600
    set_globals(0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0})
    C.CAMS['B1'] = ((-31, 0, 13), (12, 0, 3), .50, .56, 48); C.OY['B1'] = 0; C.LM = leafmeshes(); C.setcam('B1')
    # the branch: a wide, rounded path running away from the camera, narrowing and bending
    b = M([dirt(), bark('tbark', 1.0, '#3a1c06', '#7a4a14', '#b07a30')]); rows = []
    for x in np.linspace(-40, 46, 90):
        w = 9.0 - 3.6 * min(1, max(0, (x + 5) / 45)); yc = 2.2 * sin(x * .07); row = []
        for a in np.linspace(-1.75, 1.75, 40): row.append((x, yc + w * sin(a), w * .72 * (cos(a) - 1) + .28 * sin(x * .9 + 5 * a) * cos(a) + .16 * sin(x * 2.3 - 9 * a)))
        rows.append(row)
    b.grid(rows, lambda r, c_: 0 if 6 < c_ < 33 else 1, True); b.tube([(-6, 8, -5), (8, 15, 0), (20, 24, 4), (34, 30, 10)], [2.4, 1.9, 1.3, .8], 1, 10); b.obj('branch_path')
    SH = [mushmesh('tg%d' % i, simple('topm%d' % i, col, .35, emit, 0, .08, .2, haze=False), random.Random(i)) for i, (col, emit) in enumerate((('#22d8f4', .55), ('#f46ab0', .25)))]
    for u, v, h, k in ((.87, .565, .13, 0), (.11, .575, .085, 1), (.96, .62, .05, 0)):
        p = floor(u, v); place(SH[k], p, 1.0, tall(p, h) / 2.0, name='tm')
    r = random.Random(9); fl = M([simple('tstem', '#3c8a24', .6)] + [mt('tfl%d' % i, col, .5, .2) for i, col in enumerate(('#f46ab0', '#ffd21c', '#8a5cf0'))])
    for u, v in ((.14, .585), (.19, .60), (.80, .575), (.76, .565), (.09, .72), (.93, .69), (.37, .555)):
        q = floor(u, v)
        for k in range(14): p = q + Vector((r.uniform(-1.3, 1.3), r.uniform(-1.3, 1.3), r.uniform(.25, .7))); fl.ball(p, .2, 1 + r.randrange(3), 8, 6); fl.tube([(p.x, p.y, q.z - .5), p], .04, 0, 4)
    fl.obj('tflowers')
    # leaves: a low hedge along the far end and two big canopies above
    base = C.depth((18, 0, 6))
    def cloud(u0, u1, v0, v1, cnt, d0, d1, idx, size, seed):
        rn = random.Random(seed)
        for _ in range(cnt):
            p = atd(rn.uniform(u0, u1), rn.uniform(v0, v1), base + rn.uniform(d0, d1)); L = tall(p, size * rn.uniform(.65, 1.25))
            place(C.LM[rn.choice(idx)], p, sc=L, name='lf', rot=(rn.uniform(-1.0, 1.0), rn.uniform(-.35, .35), rn.uniform(-.6, .6)))
    cloud(-.3, 1.3, -.14, .12, 190, -2, 16, (0, 1, 2, 3, 0), .17, 1)        # near leaves hanging at the top
    cloud(-.3, .42, -.05, .38, 80, 18, 40, (0, 2, 5, 1), .15, 2); cloud(.86, 1.3, -.05, .38, 35, 18, 40, (0, 2, 5, 1), .15, 3)
    cloud(.45, .85, .14, .30, 25, 40, 60, (6, 7, 5), .11, 4)                 # hazy ones in the gap
    cloud(-.3, 1.3, .36, .52, 260, 22, 36, (0, 2, 3, 1, 4), .10, 5)          # hedge at the end of the path
    cloud(-.3, 1.3, .42, .62, 90, 45, 60, (1, 3, 0), .13, 6)
    for nm, u, v, h in (('cx_a4', .235, .815, .30), ('cx_b4', .72, .84, .31)):
        P = buddy(nm) if nm[3] == 'a' else friend(nm); wearing(P, 'C4'); person_at('C4', P, u, v, h)
        Q = buddy(nm.replace('4', '5')) if nm[3] == 'a' else friend(nm.replace('4', '5')); wearing(Q, 'C5')
        S_ = buddy(nm.replace('4', '6'), True) if nm[3] == 'a' else friend(nm.replace('4', '6'), True); wearing(S_, 'C6')
    g = M([grass()]); g.add([(-200, -200, -40), (300, -200, -40), (300, 200, -40), (-200, 200, -40)], [(0, 1, 2, 3)], 0, False); g.obj('ground')
    S = bpy.context.scene; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; T = w.node_tree; T.nodes.clear(); n = N(T)
    lp = n.new('ShaderNodeLightPath'); bg = n.new('ShaderNodeBackground'); n.put(bg.inputs[0], n.mix(lp.outputs['Is Camera Ray'], hexc('#e8f4c8'), hexc('#fbecb0'))); n.put(bg.inputs[1], n.add(.85, n.mul(lp.outputs['Is Camera Ray'], .15))); o = n.new('ShaderNodeOutputWorld'); T.links.new(bg.outputs[0], o.inputs[0])
    for name, rot, en, col in (('sun', (.55, -.78, 0), 3.8, '#fff0c0'), ('sun2', (-.9, -.6, 0), .9, '#e8ffc8')):
        l = bpy.data.lights.new(name, 'SUN'); l.energy = en; l.color = hexc(col)[:3]; l.angle = .04; o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.rotation_euler = rot

def cruise(u, a=.22):
    """0..1 at constant speed with a soft start and a soft stop (C1)"""
    u = min(max(u, 0.0), 1.0); v = 1 / (1 - a)
    return v * u * u / (2 * a) if u < a else 1 - v * (1 - u) ** 2 / (2 * a) if u > 1 - a else v * (u - a / 2)

SPOT = {}
def pose_branch(t):
    s = cut5(t); O = bpy.data.objects; shock = t >= 9.15; who = 'C6' if shock else 'C5'
    for o in O:
        if 'cx' in o: o.hide_render = o['cx'] != who
        if o.name.startswith('fx'): o.hide_render = True
    cam = C.setcam('B1'); p0 = cam.location.copy(); f = cam.matrix_world.to_3x3() @ Vector((0, 0, -1)); rt = cam.matrix_world.to_3x3() @ Vector((1, 0, 0))
    if not SPOT:
        for i, (u, v, h) in enumerate(((.275, .80, .325), (.725, .815, .33))): q = floor(u, v); SPOT[i] = (q, tall(q, h) / 5.45)
    # they come walking along the branch towards us while the camera backs away, stop, look out… and see it
    k = 'C6' if shock else 'C5'; sh = spring((t - 9.15) / .75, 1.5, 4.5) if shock else 0
    for i, nm in enumerate(('cx_a' + k[1], 'cx_b' + k[1])):
        R = rig(nm); q, sc = SPOT[i]; away = Vector((13.5 + 1.5 * i, (-1.2, .8)[i], 0)); R.root.scale = (sc,) * 3; tb, te = 5.4, 8.35 + .15 * (1 - i)
        path = lambda x, q=q, away=away, tb=tb, te=te: q + away * (1 - cruise((x - tb) / (te - tb), .16)) + Vector((1.5 * sm((x - 9.18) / .32), 0, 0))
        face = atan2(-q.y, cam.location.x - q.x) if False else atan2(cam.location.y - q.y, cam.location.x - q.x); moving = t < te + .02
        look = (0, .30 * (1 if i == 0 else -1) * sm((t - 6.7) / .4) * (1 - sm((t - 7.6) / .5)), 0)
        if not shock:
            if moving: d, v, hd = travel(path, t, tb); w = sm((t - te + .35) / .35); go(R, path, t, tb, face=hd + (face - hd + pi) % (2 * pi) - pi if w >= 1 else hd + ((face - hd + pi) % (2 * pi) - pi) * w, look=look)
            else: stay(R, t, path(t), look=(-.10 * sm((t - 8.5) / .4), (-.12, .12)[i], 0), arms=True); R.root.rotation_euler.z = face
        else:
            j = t - 9.15; hop = max(0, sin(min(1, j / .34) * pi)) * 1.15; tr = .05 * sin(t * 34) * math.exp(-j * 1.2)
            R.turn(0, -.22 * sh, 0, (-.10 * sh, (-.10, .10)[i], tr), .5 + .5 * sin(t * 13), 0); squash = -.22 * math.exp(-((j - .40) / .07) ** 2); p = path(t); z = hop + squash; R.root.location = p + Vector((0, 0, z * sc)); R.root.rotation_euler.z = face
            for kk, sd in (('legL', 1), ('legR', -1)): R.ik(kk, (.12 * sd - .15 * min(1, hop), sd * .58, .55 * hop * .55 - (z if z < .05 else z * .0) + .02), foot=-.35 * min(1, hop))
            out = i == 0
            for kk, sd in (('armL', 1), ('armR', -1)):
                inner = (kk == 'armL') == (i == 0); R.bend(kk, (sd * (.30 + (.75 if inner else 1.15) * sh), -(1.05 if inner else .55) * sh + tr, 0), .5 + .55 * sh, .3 * sh)
    pull = 11.5 * (1 - sm((t - 5.7) / 2.5)) + 1.9 * sm((t - 8.3) / 1.2) - 1.0 * sm((t - 9.15) / .5); m = cam.matrix_world.copy(); kick = .10 * math.exp(-(t - 9.15) * 6) * sin(t * 60) if shock else 0
    m.translation = p0 + f * pull + rt * (.9 * (1 - sm((t - 5.9) / 2.4))) + Vector((0, 0, kick)); cam.matrix_world = m; bpy.context.view_layer.update()
    sun(cam, 'rim', 4.5, '#fff2b0', -.75, .62); air(cam, 'C4', t, [('haze', '#f4f080', .42, 47), ('haze', '#d8f070', .22, 41), ('rays', '#fff0a0', .42, 38), ('rays', '#fff4c0', .16, 20)])
    flock(cam, 'C4', t, [('blue', 0.087, [(6.0, .97, .44, 24), (6.8, .76, .33, 24), (7.6, .52, .37, 23), (8.4, .30, .36, 22), (9.4, .02, .30, 20), (10.1, -.2, .26, 20)]), ('orange', 0.067, [(6.0, .10, .36, 22), (7.0, .30, .30, 22), (8.0, .52, .42, 22), (9.0, .60, .30, 22), (10.1, .86, .20, 22)]), ('pink', 0.055, [(6.0, .66, .30, 26), (7.4, .86, .42, 24), (8.8, .92, .56, 22), (10.1, 1.15, .50, 20)]), ('yellow', 0.046, [(6.0, .42, .20, 28), (7.8, .16, .52, 26), (9.0, .10, .62, 24), (10.1, -.15, .60, 22)])])
    drift(cam, 'C4', t, 34, ('#9adc3c', '#e8f070', '#ffd850'), .010, (33, 46), .09, 8)

LOADED = [None]
def load(which):
    if LOADED[0] == which: return
    LOADED[0] = which; MATS.clear(); forget(); SPOT.clear()
    if which == 'side': bpy.ops.wm.open_mainfile(filepath=CACHE + '/hive.blend'); build_side()
    else: bpy.ops.wm.open_mainfile(filepath=CACHE + '/branch.blend'); C.CAMS['B1'] = ((-31, 0, 13), (12, 0, 3), .50, .56, 48); C.OY['B1'] = 0

def frame(t, out, W, spp, thr=0):
    side = cut5(t) in ('C1', 'C2', 'C3'); load('side' if side else 'branch'); (pose_side if side else pose_branch)(t); cfg(W, spp, thr)
    if not side: c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; c.transparent_max_bounces = 24
    bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': build_branch(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/branch.blend', compress=False); print('BUILD', sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if not os.path.exists(f): frame(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
