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

def ladder(b, top, bot, width, step, side):
    """rope ladder from top to bottom; side = direction of the rungs"""
    d = bot - top; L = d.length; d.normalize(); w = side * (width / 2)
    for q in (-1, 1): b.tube([top + w * q - d * 3, bot + w * q + d * 3], width * .045, 0, 8)
    for k in range(int(L / step) + 3):
        p = top + d * (k * step - step); b.tube([p - w * 1.14, p + w * 1.14], width * .055, 1, 10)
        for q in (-1, 1): b.ball(p + w * q, width * .085, 1, 8, 6)

LAD = {}
def build_side():
    O = bpy.data.objects; cam = O['cam']; wood = [mt('lrope', '#f8e8c0', .6, .16), mt('lrung', '#e8901c', .45, .1)]
    # C1: the two on the balcony
    aim(cam, *camera('C1', .5), 0); bpy.context.view_layer.update()
    for P, u, v, h in ((buddy('cx_a1'), .28, .775, .265), (friend('cx_b1'), .70, .785, .27)):
        r = P['root']; p = unproject(cam, u, v, DECK); r.location = p; r.scale = (tall(p, h) / 5.45,) * 3; r.rotation_euler.z = atan2(cam.location.y - p.y, cam.location.x - p.x); wearing(P, 'C1')
    # C2 and C3: a ladder and the two on it
    for s, t_, b_, width, heights in (('C2', (.50, -.04, 12.0), (.535, .745, 62.0), 2.3, .125), ('C3', (.435, -.08, 17.0), (.555, 1.08, 20.0), 4.0, .215)):
        aim(cam, *camera(s, .5), 0); bpy.context.view_layer.update(); top, bot = atd(*t_), atd(*b_); side = (cam.matrix_world.to_3x3() @ Vector((1, 0, 0))).normalized()
        b = M(wood); ladder(b, top, bot, width * (.9 if s == 'C2' else 1.0), width * (.75 if s == 'C2' else .5), side); o = b.obj('cx_ladder_' + s); o['cx'] = s
        LAD[s] = (top, bot, side, width)
        for P, v, nm in ((buddy('cx_a' + s), .345 if s == 'C2' else .27, 'a'), (friend('cx_b' + s), .535 if s == 'C2' else .69, 'b')):
            wearing(P, s)

def on_ladder(s, v):
    """the point of the ladder of cut s seen at screen height v, and the root orientation of a climber there"""
    cam = bpy.data.objects['cam']; top, bot, side, width = LAD[s]; mi = cam.matrix_world.inverted()
    def sv(k): p = mi @ top.lerp(bot, k); return .5 - p.y / -p.z / (2 * math.tan(cam.data.angle / 2))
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
        if s != 'C1':
            if n.startswith(('deck', 'lantern', 'brroot', 'dbridges', 'branch')): o.hide_render = True
            if n.startswith(('low_', 'nbridges', 'wall_back', 'terraces_back', 'mossbrackets_back', 'fences_back', 'vines_back', 'h_', 'tree_')) and o.type in ('MESH', 'EMPTY'): o.hide_render = False
    aim(cam, *camera(s, ease(u)), 0); bpy.context.view_layer.update()
    if s == 'C1':
        for i, nm in enumerate(('cx_a1', 'cx_b1')):
            k = kids(O[nm]); w = .04 * sin(t * 2.2 + i * 2); k['armL'].rotation_euler = (.14 + w, 0, 0); k['armR'].rotation_euler = (-.14 - w, 0, 0)
        k = kids(O['cx_a1']); k['armL'].rotation_euler = (.5, -1.5 * ease((t - .1) / .5), 0)
        return
    h = .15 if s == 'C2' else .235
    for i, (nm, v0, v1) in enumerate((('cx_a' + s, .38, .31), ('cx_b' + s, .575, .50)) if s == 'C2' else (('cx_a' + s, .31, .225), ('cx_b' + s, .74, .645))):
        v = v0 + (v1 - v0) * u; p, R = on_ladder(s, v + h * .42); r = O[nm]; sc = tall(p, h) / 5.45; front = R.col[0]
        m = R.to_4x4(); m.translation = p + front * ((.9 if s == 'C2' else -.9) * sc); r.matrix_world = m @ Matrix.Scale(sc, 4)
        k = kids(r); ph = sin(t * 7 + i * pi)
        k['armL'].rotation_euler = (.28, -2.65 - .3 * ph, 0); k['armR'].rotation_euler = (-.28, -2.65 + .3 * ph, 0); k['legL'].rotation_euler = (0, -.45 * max(0, ph), 0); k['legR'].rotation_euler = (0, -.45 * max(0, -ph), 0)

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

def pose_branch(t):
    s = cut5(t); t0, t1 = span(s); u = (t - t0) / (t1 - t0); O = bpy.data.objects
    shock = s == 'C5' and t >= 9.15; who = 'C6' if shock else s
    for o in O:
        if 'cx' in o: o.hide_render = o['cx'] != who
    cam = C.setcam('B1'); p0 = cam.location.copy(); f = cam.matrix_world.to_3x3() @ Vector((0, 0, -1)); push = (2.4 * ease(u) if s == 'C4' else 2.4 + 1.6 * ease(u))
    def place_at(nm, pu, pv, h, z=0.0): r = O[nm]; q = floor(pu, pv, z); r.location = q; r.scale = (tall(q, h) / 5.45,) * 3; c_ = bpy.context.scene.camera.location; r.rotation_euler.z = atan2(c_.y - q.y, c_.x - q.x); return r
    if s == 'C4':
        # the friend comes up past the camera and walks in; the narrator steps in from the left
        e = ease(u); a = place_at('cx_a4', -.12 + .355 * e, .93 - .195 * e, .36 - .06 * e); b_ = place_at('cx_b4', .66 + .06 * e, 1.22 - .485 * e, .50 - .195 * e)
        for i, r in enumerate((a, b_)):
            k = kids(r); ph = sin(t * 9 + i * pi) * (1 - ease((u - .75) / .25)); k['legL'].rotation_euler = (0, .5 * ph, 0); k['legR'].rotation_euler = (0, -.5 * ph, 0); k['armL'].rotation_euler = (.14, -.55 * ph, 0); k['armR'].rotation_euler = (-.14, .55 * ph, 0); r.location.z += abs(ph) * .2
    else:
        pre = 'C6' if shock else 'C5'; q = ease((t - 8.5) / 1.1); a = place_at('cx_a' + pre[1], .235, .735 + .165 * q, .30 + .12 * q); b_ = place_at('cx_b' + pre[1], .72 + .09 * q, .735 + .175 * q, .305 + .125 * q)
        for i, r in enumerate((a, b_)):
            k = kids(r); w = .05 * sin(t * 2.4 + i * 2); k['armL'].rotation_euler = (.14 + w, 0, 0); k['armR'].rotation_euler = (-.14 - w, 0, 0)
        if shock: j = ease((t - 9.15) / .2); k = kids(a); k['armL'].rotation_euler = (.3 + 1.0 * j, -1.0 * j, 0); k = kids(b_); k['armR'].rotation_euler = (-.3 - 1.6 * j, -.9 * j, 0)
    m = cam.matrix_world.copy(); m.translation = p0 + f * push; cam.matrix_world = m

LOADED = [None]
def load(which):
    if LOADED[0] == which: return
    LOADED[0] = which; MATS.clear()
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
