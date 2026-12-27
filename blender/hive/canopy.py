"""Act 4: the attack. Plank platform under the top leaves, the metal blades, the mayor and the shields.
Each cut is laid out in screen space from the reference frame it copies: (u, v) = where the foot of the object lands.
usage: python canopy.py build | still out W spp t… | seq out W spp first last step   (t = seconds inside the act)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from room import *
from sos import mushmesh
from end import mayor
from motion import rig, stay, spring, sm
from fx import flock, drift, air, sun
CUTS_A = [(0, 2.2, 'A1'), (2.2, 5.0, 'A2'), (5.0, 7.2, 'A3'), (7.2, 9.6, 'A4'), (9.6, 12.0, 'A5'), (12.0, 15.01, 'A6')]
# cut: camera position, point looked at, its place in the frame, vertical fov
CAMS = {'A1': ((-33, 7, 17), (16, 0, 2), .52, .64, 46), 'A2': ((-42, 5, 20), (16, -1, 3), .55, .66, 50),
        'A3': ((-27, -3, 15), (10, 0, 3), .50, .66, 50), 'A5': ((-36, 8, 19), (14, 0, 2), .50, .66, 48), 'A6': ((-44, 2, 21), (14, 0, 3), .52, .68, 48)}
OY = {'A1': 0, 'A2': 200, 'A3': 400, 'A5': 600, 'A6': 800}  # every cut is its own little set, far apart
GZ = -4.0

def setcam(s):
    pos, P, u, v, fov = CAMS[s]; cam = bpy.data.objects['cam']; aim(cam, (pos[0], pos[1] + OY[s], pos[2]), (P[0], P[1] + OY[s], P[2]), u, v, fov, 0); bpy.context.view_layer.update(); return cam
def ray(u, v):
    cam = bpy.context.scene.camera; t = math.tan(cam.data.angle / 2); m = cam.matrix_world
    return m.translation.copy(), (m.to_3x3() @ Vector(((u - .5) * 2 * t * 9 / 16, (.5 - v) * 2 * t, -1)))
def floor(u, v, z=0.0): o, d = ray(u, v); return o + d * ((z - o.z) / d.z)
def atd(u, v, dist): o, d = ray(u, v); return o + d * dist
def depth(p): cam = bpy.context.scene.camera; return -(cam.matrix_world.inverted() @ Vector(p)).z
def tall(p, h):
    """world height that covers the fraction h of the frame at point p"""
    return h * 2 * math.tan(bpy.context.scene.camera.data.angle / 2) * depth(p)

def keep(o, s):
    o.name = s + '_' + o.name; o['cut'] = s; return o
def person_at(s, P, u, v, h, face=0.0, z=0.0):
    r = P['root']; p = floor(u, v, z); r.scale = (tall(p, h) / 5.45,) * 3; r.location = p; cam = bpy.context.scene.camera.location
    r.rotation_euler.z = atan2(cam.y - p.y, cam.x - p.x) + face; r['cut'] = s; return P

# ───────────── pieces ─────────────
def house(s, fn, u, v, h, native, col, turn=0.0, p=None):
    p = floor(u, v) if p is None else p; cam = bpy.context.scene.camera.location
    o = place(HM[fn], p, atan2(cam.y - p.y, cam.x - p.x) + turn, tall(p, h) / native, hexc(col), name=fn); keep(o, s)
    if fn == 'h_acorn': sl = o.material_slots[2]; sl.link = 'OBJECT'; sl.material = mt('teal', '#0e9488', .55, .1, .08)
    return o
def glowshroom(s, u, v, h, k=0):
    p = floor(u, v); o = place(SH[k % 2], p, k * 1.3, tall(p, h) / 2.0, name='gm'); keep(o, s)

def leafmeshes():
    out = []
    for i, c in enumerate(('#62b81c', '#86cc2c', '#3c9418', '#a8d840', '#247014', '#4a9c3c', '#6aa878', '#3c8458')):
        g = mt('cl%d' % i, c, .55, .10 if i < 4 else .04, .2); rib = mt('clrib%d' % i, c, .5, .28 if i < 4 else .12, .05); b = M([g, rib]); w = lambda t: .30 * sin(pi * t ** .75) * (1 - .25 * t)
        rows = [[(.16 * abs(q) * w(t) - .10 * t * t, q * w(t), -t) for q in (-1, -.66, -.33, 0, .33, .66, 1)] for t in np.linspace(0, 1, 12)]; b.grid(rows, 0, True)
        b.tube([(-.012 - .10 * t * t, 0, -t) for t in np.linspace(0, .96, 8)], .008, 1, 5)
        for t in (.2, .34, .48, .62, .76):
            for q in (-1, 1): b.tube([(-.012 - .10 * t * t, 0, -t), (.07 * w(t + .12) - .10 * (t + .12) ** 2, q * .8 * w(t + .12), -t - .13)], .0042, 1, 4, False)
        o = b.obj('leafm%d' % i); me = o.data; bpy.data.objects.remove(o); out.append(me)
    return out

def foliage(s, lv, seed, n=(150, 320), top=-.1):
    """two layers of hanging leaves behind the set: bright ones in front, darker and farther behind"""
    rnd = random.Random(seed); setcam(s); base = depth((18, OY[s], 6))
    for layer, (cnt, d0, d1, idx, size) in enumerate(((n[0], 12, 28, (0, 1, 2, 3, 2), .235), (n[1], 32, 62, (5, 6, 7, 4), .17))):
        for k in range(cnt):
            u = rnd.uniform(-.25, 1.25); v = rnd.uniform(top, lv + .06 * layer)
            p = atd(u, v, base + rnd.uniform(d0, d1))
            if p.z < GZ + 1: continue
            L = tall(p, size * rnd.uniform(.65, 1.25))
            o = place(LM[rnd.choice(idx)], p, sc=L, name='lf', rot=(rnd.uniform(-1.0, 1.0), rnd.uniform(-.35, .35), rnd.uniform(-.5, .5))); keep(o, s)
    # solid green behind, so that no sky shows through the foliage
    for k in range(260):
        u = rnd.uniform(-.3, 1.3); v = rnd.uniform(lv - .22, lv + .12); p = atd(u, v, base + rnd.uniform(56, 66)); L = tall(p, .2)
        o = place(LM[rnd.choice((4, 7, 6))], p, sc=L, name='lf', rot=(rnd.uniform(-2.5, 2.5), rnd.uniform(-.3, .3), 0)); keep(o, s)

def branch(s, pts, r, d=8):
    base = depth((18, OY[s], 6)); P = [atd(u, v, base + d) for u, v in pts]
    b = M([bark('cbark', 1.0, '#3a1c06', '#7a4a14', '#b07a30')]); b.tube([P[0].lerp(P[-1], t) + Vector((0, 0, .6 * sin(t * 9))) for t in np.linspace(0, 1, 30)] if len(P) == 2 else P, tall(P[0], r), 0, 10); keep(b.obj('branch'), s)

def deck(s, L, R, back=40.0, fence=True):
    """planks running away from the camera, ending in the front edge through screen points L and R"""
    setcam(s); A = floor(*L); B = floor(*R); e = (B - A); e.z = 0; W = e.length; e.normalize(); n = Vector((-e.y, e.x, 0))
    if n.x < 0: n = -n
    ms = [mt('cpl%d' % i, c, .5, .06, .16) for i, c in enumerate(('#c87a24', '#de9434', '#b4661c', '#eca844'))] + [mt('cedge', '#b85c14', .5, .05, .2), mt('cpost', '#e08018', .4, .08), mt('crail', '#fff0c4', .5, .22), mt('cgap', '#4a2408', .8)]
    b = M(ms); rnd = random.Random(len(s) + int(OY[s])); step = 1.35; k = -24
    while k < int(W / step) + 24:
        c = A + e * (k * step + .65); ln = back + rnd.uniform(-1, 1); mid = c + n * (ln / 2); X = b.X; b.X = Matrix.Translation((mid.x, mid.y, -.3)) @ Matrix.Rotation(atan2(n.y, n.x), 4, 'Z'); b.box((0, 0, 0), (ln, step - .09, .6), rnd.randrange(4), b=.07); b.X = X; k += 1
    P0, P1 = A - e * 32, B + e * 32; Z = Vector((0, 0, 1))
    b.tube([P0 + Z * -.55 - n * .15, P1 + Z * -.55 - n * .15], .62, 4, 12); b.tube([P0 - Z * 1.3, P1 - Z * 1.3], .5, 4, 10); b.tube([P0 - Z * .95 + n * 1.0, P1 - Z * .95 + n * 1.0], .35, 7, 6)
    if fence:
        h = tall(A, .075); x = -24.0
        while x < W + 24:
            p = A + e * x + n * .35; b.tube([p, p + Z * h], h * .11, 5, 14); b.ball(p + Z * (h * 1.08), h * .17, 5, 16, 12); b.tube([p + Z * (h * .86), p + Z * (h * .94)], h * .14, 5, 14); x += max(5.0, h * 2.6)
        for zz in (.45, .8): b.tube([P0 + n * .35 + Z * (h * zz), P1 + n * .35 + Z * (h * zz)], h * .065, 6, 10)
    keep(b.obj('deck'), s)

def bits(s, seed, n, mats):
    """planks, chips and leaves thrown by the blades; animated in pose"""
    rnd = random.Random(seed)
    for i in range(n):
        kind = rnd.choice((0, 0, 1, 2, 3)); b = M([mats[kind]])
        if kind < 3: b.box((0, 0, 0), (rnd.uniform(.7, 2.2), rnd.uniform(.25, .7), .22), 0, b=.05)
        else: b.ball((0, 0, 0), (.6, .34, .05), 0, 10, 8)
        o = keep(b.obj('bit%02d' % i), s); o['bit'] = i
        o['vel'] = (rnd.uniform(-5, 2), rnd.uniform(-9, 9), rnd.uniform(6, 17)); o['spin'] = (rnd.uniform(-5, 5), rnd.uniform(-5, 5), rnd.uniform(-5, 5)); o['off'] = (rnd.uniform(-1, 1), rnd.uniform(-2.5, 2.5), rnd.uniform(0, 2.5))

def dustmat(name, col, a, grain=True, power=2.2):
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); n = N(T)
    lw = n.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .5
    soft = n.math('POWER', n.sub(1.0, lw.outputs['Facing']), power); puff = n.step(n.noise(n.pos(), .7, 4, .7), .3, .72) if grain else n.step(n.noise(n.pos(), .22, 2, .5), .15, .85)
    fac = n.mul(n.mul(soft, puff), a); e = n.new('ShaderNodeEmission'); n.put(e.inputs[0], hexc(col)); n.put(e.inputs[1], 1.05); tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); n.put(mx.inputs[0], fac); T.links.new(tr.outputs[0], mx.inputs[1]); T.links.new(e.outputs[0], mx.inputs[2])
    o = n.new('ShaderNodeOutputMaterial'); T.links.new(mx.outputs[0], o.inputs[0]); return m
def dust(s, seed, n=14, m=None, size=1.0):
    rnd = random.Random(seed); m = m or DUST
    for i in range(n):
        b = M([m]); b.ball((0, 0, 0), 1.0, 0, 24, 16); o = keep(b.obj('dust%02d' % i), s); o.visible_shadow = False; o['puff'] = i
        o['dir'] = (rnd.uniform(-1, .6), rnd.uniform(-1, 1), rnd.uniform(.05, .8)); o['rad'] = rnd.uniform(1.6, 3.6) * size

def steelmat(name, lo, hi, rough):
    """brushed steel: darker near the cut, lighter up high, long vertical streaks and a soft diagonal sheen"""
    def build(n, N_, T):
        p = n.pos(); x, y, z = n.sep(p)
        streak = n.noise(n.comb(n.mul(x, 2.4), n.mul(y, 2.4), n.mul(z, .035)), 1.0, 4, .65)
        sheen = n.noise(n.comb(n.mul(y, .16), 0.0, n.add(n.mul(z, .05), n.mul(y, .07))), 1.0, 2)
        f = n.add(n.step(z, 0.0, 26.0), n.add(n.mul(n.sub(streak, .5), .45), n.mul(n.sub(sheen, .5), 1.1)))
        return {'color': n.ramp(f, [(0.0, lo), (1.0, hi)])}
    m = mat(name, build, rough, .5, False); b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = .55; return m
def blade(name, side, L, W):
    """one blade of the shears: tip at the origin, straight inner edge, ground bevel, groove and curved back"""
    steel = steelmat('steel', '#8c979c', '#d2dad6', .28); edge = steelmat('steeledge', '#dce4e2', '#ffffff', .2); dark = steelmat('steeldark', '#66747a', '#a8b4b4', .34)
    zz = [L * t for t in np.linspace(0, 1, 26) ** 1.5]; outer = [(side * (W * (1 - math.exp(-z / (W * 1.25))) * (1 - .25 * max(0, z / L - .6))), z) for z in zz]
    poly = [(0.0, 0.0)] + outer[1:] + [(side * .02, L)]; n = len(poly); b = M([steel, edge, dark])
    V = [(-.35, y, z) for y, z in poly] + [(.35, y, z) for y, z in poly]
    b.add(V, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], 0, False)
    for x, f0, f1, mi in ((.37, 0.0, .2, 1), (.38, .2, .235, 2), (.37, .66, .7, 2)): # bevel along the cutting edge, its shadow line, a groove
        S_ = [(x, y * f0 + side * .01, z) for y, z in outer] + [(x, y * f1 + side * .01, z) for y, z in outer]; k = len(outer)
        b.add(S_, [(i, i + 1, i + 1 + k, i + k) for i in range(k - 1)], mi, False)
    b.tube([(-.4, side * .35 + y * .06, z) for y, z in outer], .2, 1, 6); b.tube([(.4, y, z) for y, z in outer], .24, 2, 8)
    return b.obj(name)
def blades(s, u, v, h_w):
    p = floor(u, v); cam = bpy.context.scene.camera.location; rz = atan2(cam.y - p.y, cam.x - p.x); W = h_w
    g = empty(s + '_blades', None, p); g.rotation_euler.z = rz; g['cut'] = s
    for side, dy in ((1, .5), (-1, -.5)):
        o = blade(s + '_bl%d' % (side > 0), side, 70, W); o.parent = g; o.location = (0, dy, 0); o.rotation_euler.x = -side * .05

def scared(name, shirt, pants, hair, antenna=False, hoodie=False, skin='#e8b088'):
    def extra(b, ms):
        n = len(ms); ms += [mt('cwhite', '#ffffff', .4, .2, 0), mt('cink', '#1c0c04', .4), mt('ccream', '#f8e8c4', .6, .1), mt('cbelt', '#7a3c0c', .55, .05)]
        for q in (-1, 1): b.ball((.555, q * .24, 4.68), (.03, .15, .18), n, 12, 10); b.ball((.585, q * .23, 4.67), (.025, .055, .07), n + 1, 10, 8); b.tube([(.57, q * .1, 5.0), (.57, q * .34, 4.92)], .028, n + 1, 5)
        b.ball((.56, 0, 4.3), (.04, .13, .15), n + 1, 12, 10)
        if antenna:
            for q in (-1, 1): b.tube([(0, q * .3, 5.2), (.1, q * .55, 6.1)], .05, n + 1, 6); b.ball((.1, q * .57, 6.18), .18, 0, 10, 8)
        if hoodie: b.tube([(.55, -.3, 3.9), (.62, 0, 3.55), (.55, .3, 3.9)], .05, n, 5); b.box((.52, 0, 2.55), (.06, 1.0, .5), 0, b=.02)
        else: b.box((.515, 0, 3.15), (.05, .8, 1.7), n + 2, b=.02); b.box((0, 0, 2.18), (1.06, 2.06, .34), n + 3, b=.05)
    return person(name, shirt, shirt, pants, skin=skin, hair=hair, extra=extra, face=False)

def shield(s, i, p, h):
    st = mt('shst', '#64808c', .35, .08, .1); gold = mt('shg', '#f8c41c', .3, .28); rim = mt('shr', '#a8c0c8', .3, .1); b = M([st, gold, rim]); w = .86
    b.box((0, 0, .5), (.14, w, 1.0), 0, b=.03); b.box((.09, 0, .93), (.06, w * .9, .055), 1, b=.01); b.box((.09, 0, .08), (.06, w * .9, .055), 1, b=.01)
    b.ball((.08, 0, .5), (.09, .22, .22), 1, 24, 14)
    for y in (-.34, .34): [b.ball((.09, y, z), .045, 2, 10, 8) for z in (.2, .5, .8)]
    cam = bpy.context.scene.camera.location; o = keep(place(b.mesh('shm'), p, atan2(cam.y - p.y, cam.x - p.x), h, name='shield%02d' % i), s); o['shield'] = i; return o

def crowd_cols(i): return (('#e8641c', '#2a2050'), ('#9a28c8', '#24469a'), ('#2a60d8', '#1a2a5a'), ('#3cb41c', '#6a3a14'), ('#e83c8a', '#48205a'), ('#18b8c8', '#186878'))[i % 6]

def build_canopy():
    global HM, SH, LM, DUST
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam = bpy.data.cameras.new('cam'); c = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c; cam.clip_end = 600
    set_globals(0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0})
    rnd = random.Random(5); HM = {f.__name__: f(rnd) for f in (h_mush, h_double, h_acorn, h_berry, h_cottage, h_beehive)}
    SH = [mushmesh('cg%d' % i, simple('cyan%d' % i, c, .35, .55, 0, .08, .2, haze=False), random.Random(i)) for i, c in enumerate(('#22d8f4', '#4ae4f0'))]
    LM = leafmeshes(); DUST = dustmat('dust', '#ffe6a8', .8)
    wood = [mt('bit0', '#c8781c', .6, .08), mt('bit1', '#8a4a10', .6, .05), mt('bit2', '#eca838', .6, .1), mt('bit3', '#58b41c', .5, .12)]
    # ── A1: the acorn house, a quiet morning
    s = 'A1'; deck(s, (-.05, .935), (1.05, .845))
    house(s, 'h_acorn', .53, .675, .47, 3.55, '#b4561c'); house(s, 'h_berry', 1.07, .63, .2, 2.9, '#e0389a'); house(s, 'h_mush', -.12, .64, .25, 3.2, '#f5b81c')
    person_at(s, hero_('a1h'), .31, .77, .175, -.15); person_at(s, scared_calm('a1n'), .80, .745, .16, .15)
    glowshroom(s, .91, .845, .21, 0); glowshroom(s, .84, .875, .085, 1); glowshroom(s, .02, .66, .07, 1)
    foliage(s, .60, 101)
    # ── A2: the blades come down on the neighbour's street
    s = 'A2'; deck(s, (-.05, .975), (1.05, .885))
    house(s, 'h_berry', .70, .785, .205, 2.9, '#f5b81c'); house(s, 'h_cottage', .99, .73, .185, 3.35, '#d8641c'); house(s, 'h_mush', -.02, .70, .2, 3.2, '#e0782c')
    person_at(s, hero_('a2h'), .19, .895, .165, -.1); person_at(s, scared_calm('a2n'), .50, .89, .15, .1)
    glowshroom(s, .345, .985, .115, 0); glowshroom(s, .275, .99, .055, 1); glowshroom(s, .83, 1.0, .06, 1)
    foliage(s, .62, 202, top=.2); blades(s, .66, .70, tall(floor(.66, .7), .25)); bits(s, 21, 46, wood); dust(s, 31, 16)
    # ── A3: they stare, the house falls apart
    s = 'A3'; deck(s, (-.05, 1.02), (1.05, .94), fence=False)
    house(s, 'h_double', .02, .69, .60, 3.9, '#f5b81c', .25); house(s, 'h_acorn', 1.04, .60, .50, 3.55, '#b4561c', -.3); house(s, 'h_berry', .02, .72, .14, 2.9, '#d81f2c', .2)
    person_at(s, hero_('a3h', True), .29, .79, .265, -.05); person_at(s, scared('a3n', '#f0485c', '#2a1420', None, True, True), .72, .785, .25, .05)
    foliage(s, .58, 303); bits(s, 22, 40, wood); dust(s, 32, 13, dustmat('haze', '#ffeeb4', .3, False, 3.0), 1.9)
    # ── A5: the shields
    s = 'A5'; deck(s, (-.05, .805), (1.05, .93), fence=False)
    house(s, 'h_double', .12, .665, .53, 3.9, '#f5b81c', .15); house(s, 'h_acorn', .76, .655, .36, 3.55, '#b4561c', -.1); house(s, 'h_berry', 1.06, .66, .16, 2.9, '#e0389a')
    for i in range(7):
        u = .035 + i * .108; v = .775 + .06 * i / 6
        p = floor(u, v); shield(s, i, p, tall(p, .096))
        col = crowd_cols(i); P = person('a5p%d' % i, col[0], col[0], col[1], skin=('#e8b088', '#b87448')[i % 3 == 1], hair=('#4a2a12', '#140c0a', '#a85410', '#f4c860')[i % 4]); person_at(s, P, u + .012, v - .02, .165, rnd.uniform(-.2, .2))
    glowshroom(s, .915, .90, .165, 0); glowshroom(s, .99, .915, .07, 1)
    foliage(s, .55, 505); branch(s, [(-.15, .17), (1.15, .31)], .016, 10)
    # ── A6: the blades cut straight through
    s = 'A6'; deck(s, (-.05, .915), (1.05, .90), fence=False)
    house(s, 'h_double', .10, .755, .255, 3.9, '#f5b81c', .15); house(s, 'h_acorn', .53, .735, .19, 3.55, '#b4561c'); house(s, 'h_berry', .94, .74, .13, 2.9, '#e0389a')
    for i in range(10):
        u = .01 + i * .083; v = .872 + .012 * i / 9
        p = floor(u, v); shield(s, i, p, tall(p, .068))
        col = crowd_cols(i + 2); P = person('a6p%d' % i, col[0], col[0], col[1], skin=('#e8b088', '#b87448')[i % 3 == 0], hair=('#140c0a', '#4a2a12', '#f4c860', '#a85410')[i % 4]); person_at(s, P, u + .01, v - .02, .088, rnd.uniform(-.2, .2))
    glowshroom(s, .84, .88, .10, 0); glowshroom(s, .91, .895, .055, 1)
    foliage(s, .62, 606, top=.14); branch(s, [(-.15, .24), (1.15, .36)], .012, 10); blades(s, .55, .83, tall(floor(.55, .83), .23)); bits(s, 23, 60, wood); dust(s, 33, 22)
    # grass far below, and the light
    g = M([grass()]); g.add([(-200, -200, GZ), (260, -200, GZ), (260, 1100, GZ), (-200, 1100, GZ)], [(0, 1, 2, 3)], 0, False); g.obj('ground')
    S = bpy.context.scene; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; T = w.node_tree; T.nodes.clear(); n = N(T)
    lp = n.new('ShaderNodeLightPath'); bg = n.new('ShaderNodeBackground'); n.put(bg.inputs[0], n.mix(lp.outputs['Is Camera Ray'], hexc('#e8f4d0'), hexc('#dfe8d2'))); n.put(bg.inputs[1], n.add(.85, n.mul(lp.outputs['Is Camera Ray'], .15))); o = n.new('ShaderNodeOutputWorld'); T.links.new(bg.outputs[0], o.inputs[0])
    for name, rot, en, col in (('sun', (.62, -.72, 0), 3.6, '#fff0c4'), ('sun2', (-.9, -.6, 0), .9, '#e8ffd0')):
        l = bpy.data.lights.new(name, 'SUN'); l.energy = en; l.color = hexc(col)[:3]; l.angle = .04; o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.rotation_euler = rot

def hero_(name, shock=False):
    """the narrator, the same model as in the other acts"""
    from climb import buddy; return buddy(name, shock)
def scared_calm(name):
    def extra(b, ms):
        n = len(ms); ms.append(mt('cink2', '#1c0c04', .4))
        for q in (-1, 1): b.tube([(0, q * .3, 5.2), (.1, q * .55, 6.1)], .05, n, 6); b.ball((.1, q * .57, 6.18), .18, 0, 10, 8)
    return person(name, '#f0485c', '#f0485c', '#2a1420', hair='#4a2a12', extra=extra)

# ───────────── animation ─────────────
IMPACT = {'A2': 4.1, 'A3': 4.5, 'A6': 13.1}
def pose_canopy(t):
    s = next((n for a, b, n in CUTS_A if a <= t < b), 'A6'); t0, t1 = next((a, b) for a, b, n in CUTS_A if n == s); u = (t - t0) / (t1 - t0); O = bpy.data.objects
    for o in O:
        if o.parent is None and 'cut' in o: show(o, o['cut'] == s)
    cam = setcam(s); p0 = cam.location.copy(); f = cam.matrix_world.to_3x3() @ Vector((0, 0, -1))
    # every shot keeps a slow, steady push, plus a shake when the steel lands
    push = {'A1': 3.2, 'A2': -2.0, 'A3': 2.0, 'A5': 2.6, 'A6': 2.0}[s] * (ease(u) - .5); m = cam.matrix_world.copy(); shake = Vector((0, 0, 0))
    if s in ('A2', 'A6') and t > IMPACT[s]: k = math.exp(-(t - IMPACT[s]) * 5); shake = Vector((0, sin(t * 71) * .35, sin(t * 89) * .45)) * k
    m.translation = p0 + f * push + shake; cam.matrix_world = m
    ti = t - IMPACT.get(s, 1e9)
    if s in ('A2', 'A6'):
        g = O[s + '_blades']; a, b_ = (2.35, IMPACT['A2']) if s == 'A2' else (12.0, IMPACT['A6']); k = min(1, max(0, (t - a) / (b_ - a))); base = g.get('base') or list(g.location); g['base'] = base
        start = 46.0 if s == 'A2' else 30.0; g.location = Vector(base) + Vector((0, 0, start * (1 - k ** 1.8)))
    impact_at = {'A2': (.70, .76), 'A3': (.66, .42), 'A6': (.55, .85)}
    if s in impact_at:
        c = floor(*impact_at[s]) if s != 'A3' else atd(.68, .36, depth(floor(.72, .70)) + 4)
        for o in O:
            if o.get('cut') != s: continue
            if 'bit' in o:
                v = Vector(o['vel']); tt = ti + (.25 if s == 'A3' else 0); o.hide_render = tt < 0
                if tt >= 0: o.location = c + Vector(o['off']) + v * tt + Vector((0, 0, -11 * tt * tt)) * (.55 if s == 'A3' else 1); o.rotation_euler = tuple(q * tt for q in o['spin'])
                if s != 'A3' and o.location.z < .15: o.location.z = .15
            if 'puff' in o:
                tt = ti + (.3 if s == 'A3' else 0); o.hide_render = tt < 0
                if tt >= 0:
                    k = 1 - math.exp(-tt * 2.6); d = Vector(o['dir']); o.location = c + Vector((d.x * 6 * k, d.y * 8 * k, d.z * 7 * k + .4)); o.scale = (o['rad'] * (.3 + .9 * k + .12 * tt) * max(.25, 1 - .42 * max(0, tt - .8)),) * 3
    if s == 'A6' and ti > 0:
        for o in O:
            if o.get('cut') == s and 'shield' in o and o['shield'] in (4, 5, 6, 7):
                base = o.get('base') or list(o.location); o['base'] = base; i = o['shield'] - 5.5
                o.location = Vector(base) + Vector((-3.2 * ti, 1.5 * i * -ti * 2, max(0, 9 * ti - 10 * ti * ti))); o.rotation_euler.y = -min(1.45, ti * 3.5)
    elif s == 'A6':
        for o in O:
            if 'shield' in o and o.get('cut') == s and 'base' in o: o.location = o['base']; o.rotation_euler.y = 0
    for o in O:
        if o.name.startswith('fx'): o.hide_render = True
    bpy.context.view_layer.update(); act_people(s, t, ti, O)
    sun(cam, 'rim', 2.8 if s != 'A3' else 2.0, '#fff2b0', -.7, .7)
    air(cam, s, t, [('haze', '#dcec80', .20, 62), ('rays', '#fff0a0', .40, 46), ('rays', '#fff6c8', .10, 14)])
    drift(cam, s, t, 24, ('#9adc3c', '#e8f070', '#ffd850'), .010, (26, 60), .09 if s in ('A1', 'A5') else .20, 9)
    if s == 'A1': flock(cam, s, t, [('blue', .058, [(-.3, 1.1, .5, 26), (.6, .84, .42, 28), (1.3, .62, .36, 30), (2.4, .70, .22, 34)]), ('orange', .048, [(-.3, .06, .42, 30), (.8, .18, .34, 30), (1.7, .30, .40, 32), (2.4, .2, .5, 34)]), ('pink', .038, [(-.3, .9, .66, 34), (1, .92, .56, 34), (2.4, .84, .5, 36)])])
    if s == 'A2': flock(cam, s, t, [('yellow', .045, [(2.3, .2, .6, 34), (3.2, .3, .5, 34), (3.8, .25, .42, 32), (4.5, -.15, .15, 22)]), ('blue', .045, [(2.3, .42, .44, 38), (3.6, .36, .52, 36), (4.2, .3, .4, 34), (4.7, -.1, .3, 24)])])
    if s == 'A5': flock(cam, s, t, [('violet', .040, [(9.5, 1.1, .45, 40), (10.6, .8, .42, 40), (12.0, .55, .34, 42)]), ('orange', .036, [(9.5, .3, .3, 44), (12.0, .12, .4, 40)])])

def shocked_twins(t, O):
    """same clothes, frightened face: they take over the instant the steel lands in A2 (built here, so the cached scene stays valid)"""
    import motion
    if 'a2xh' not in O:
        def extra(b, ms):
            n = len(ms); ms += [mt('cwhite', '#ffffff', .4, .2, 0), mt('cink', '#1c0c04', .4), mt('cink2', '#1c0c04', .4)]
            for q in (-1, 1):
                b.ball((.555, q * .24, 4.68), (.03, .15, .18), n, 12, 10); b.ball((.585, q * .23, 4.67), (.025, .055, .07), n + 1, 10, 8); b.tube([(.57, q * .1, 5.0), (.57, q * .34, 4.92)], .028, n + 1, 5)
                b.tube([(0, q * .3, 5.2), (.1, q * .55, 6.1)], .05, n + 2, 6); b.ball((.1, q * .57, 6.18), .18, 0, 10, 8)
            b.ball((.56, 0, 4.3), (.04, .13, .15), n + 1, 12, 10)
        for nm, P in (('h', hero_('a2xh', True)), ('n', person('a2xn', '#f0485c', '#f0485c', '#2a1420', hair='#4a2a12', extra=extra, face=False))):
            c, r = O['a2' + nm], P['root']; r.scale = c.scale; r.location = c.location; r['cut'] = 'A2'; r['b'] = list(c['b'] if 'b' in c else c.location); r['h'] = c['h'] if 'h' in c else c.rotation_euler.z
            motion.RIGS[r.as_pointer()] = motion.Rig(r, motion.rig(c).seed)
        bpy.context.view_layer.update()
    for nm in 'hn': on = t >= 4.12 + .05 * (nm == 'n'); show(O['a2x' + nm], on); show(O['a2' + nm], not on)

def act_people(s, t, ti, O):
    """everyone acts: calm chat, the look up, the leap back, panic, bracing behind the shields, being thrown"""
    if s == 'A2': shocked_twins(t, O)
    P = [o for o in O if o.get('cut') == s and o.type == 'EMPTY' and not o.name.endswith('_blades') and o.parent is None and any(c.name.split('.')[0].endswith('armL') for c in o.children)]
    for o in P:
        if 'b' not in o: o['b'] = list(o.location); o['h'] = o.rotation_euler.z
        R = rig(o); sc = o.scale[0]; B_ = Vector(o['b']); h = o['h']; fw = Vector((cos(h), sin(h), 0)); ph = (o.location.y * 3.1) % 6.28; i = int(''.join(q for q in o.name[2:] if q.isdigit()) or 0); o.rotation_euler = (0, 0, h); left = o.name.endswith('h')
        if s == 'A1':                                     # a morning chat, one waves, the other laughs
            if left: stay(R, t, B_, look=(-.05, .50 * sm((t - .5) / .5), 0)); w = sm((t - .55) / .4) * (1 - sm((t - 1.9) / .4)); R.bend('armL', (.2 + 1.85 * w + .30 * w * sin(t * 10), -.35 * w, 0), .45 + .28 * w * sin(t * 10 + .8), .1)
            else: q = sm((t - 1.1) / .3); stay(R, t, B_, look=(-.10 * q + .05 * q * sin(t * 15), -.50 * sm((t - .2) / .5), 0), lean=-.05 * q); R.bend('armR', (-.25, -.95 * q, 0), .3 + 1.0 * q)
        elif s == 'A2':
            up = sm((t - 3.05 - .10 * (not left)) / .28); d = t - 4.02 - .05 * (not left); hop = max(0, 1 - ((d - .22) / .22) ** 2) if 0 < d < .44 else 0; back = sm(d / .44); sd = 1 if left else -.25; r = spring((t - 3.35) / .5, 1.5, 6) if t > 3.35 else 0
            stay(R, t, B_ - fw * (2.6 * sc * back) + Vector((0, 0, 1.2 * sc * hop)), look=(-.42 * up * (1 - .6 * back), (-.35 if left else .30) * up, 0), lean=-.10 * up - .22 * back * math.exp(-max(0, d - .4) * 3))
            for k, q in (('armL', 1), ('armR', -1)): R.bend(k, (q * (.12 + .75 * r + 1.3 * back), -.45 * r, 0), .35 + .9 * r - .5 * back)
            if hop: [R.bend(k, (0, -.45, 0), .8) for k in ('legL', 'legR')]
        elif s == 'A3':                                   # hands to the head, trembling, a step back
            w = spring((t - 4.92) / .55, 1.6, 6) if t > 4.92 else 0; tr = .025 * sin(t * 34 + ph) * min(1, w); stay(R, t, B_ - fw * (.9 * sc * sm((t - 5.05) / .5)) + Vector((0, 0, .5 * sc * max(0, 1 - ((t - 5.1) / .16) ** 2))), look=(-.12 + tr, (.42 if left else -.42) * sm((t - 5.9) / .35) * (1 - sm((t - 6.7) / .3)), tr), twist=tr, lean=-.06 * w, arms=False)
            for k, q in (('armL', 1), ('armR', -1)):
                a_ = Vector((.75, q * 1.02, 4.65 + tr)); R.bend(k, (q * .15, 0, 0), .4)
                if w > .05: R.ik(k, a_.lerp(Vector((.1, q * 1.75, 2.1)), 1 - min(1, w)), pole=(.1, q, -.35), maxs=1.35)
        elif s == 'A5':                                   # shields planted one after another, weight behind them
            k_ = 9.72 + .10 * i; e = sm((t - k_ + .22) / .22); d = max(0, t - k_); imp = math.exp(-d * 7) * (t > k_); br = .5 + .5 * sin(t * 2.6 + ph); stay(R, t, B_ + fw * (.35 * sc * e), arms=False, lean=.10 + .16 * e + .02 * br, look=(-.12 - .10 * e, .28 * sin(t * .9 + i * 1.7), 0), twist=.12 * (-1) ** i * e)
            for k, q in (('armL', 1), ('armR', -1)): R.ik(k, (1.5, q * .72, 2.95 + .15 * br - .2 * imp))
            z = O.get('shield%02d' % i); z = next((c for c in O if c.get('cut') == s and c.get('shield') == i), None)
            if z:
                if 'b' not in z: z['b'] = list(z.location); z['h'] = list(z.rotation_euler)
                z.location = Vector(z['b']) + Vector((0, 0, z.scale[0] * (.30 * (1 - e) + .02 * abs(sin(t * 5 + i)) * e))); z.rotation_euler = (z['h'][0] + .05 * sin(t * 2 + i) * (1 - e), z['h'][1] - .10 * (1 - e) + .06 * imp, z['h'][2])
        elif s == 'A6':
            near = max(0, 1 - abs(i - 5.5) / 5.0); d = max(0, ti - .03 * abs(i - 5.5)); L = spring(d / .7, 1.0, 4) if d > 0 else 0; hop = max(0, 1 - ((d - .26) / .26) ** 2) if 0 < d < .52 else 0; sg = 1 if i > 5 else -1; up = sm((t - 12.45) / .3)
            stay(R, t, B_ + Vector((2.0 * near * L * sc * .5, -sg * 2.4 * near * min(1, L) * sc, 1.9 * near * hop * sc)), arms=False, lean=.18 * (1 - min(1, L)) - .55 * near * hop, look=(-.40 * up * (1 - min(1, L)), .1 * sin(t * 3 + i), 0)); o.rotation_euler.x = 0
            for k, q in (('armL', 1), ('armR', -1)):
                if d <= 0: R.ik(k, (1.4, q * .72, 2.95))
                else: R.bend(k, (q * (.5 + 1.6 * min(1, L) + .15 * sin(t * 12 + i)), -.4, 0), .35, .1)

def frame_canopy(t, out, W, spp, thr=0):
    pose_canopy(t); cfg(W, spp, thr); c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; c.transparent_max_bounces = 24
    bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'build': build_canopy(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/canopy.blend', compress=False); print('BUILD', sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        bpy.ops.wm.open_mainfile(filepath=CACHE + '/canopy.blend'); out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame_canopy(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if (k / 30 < 7.2 or k / 30 >= 9.6) and not os.path.exists(f): frame_canopy(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
