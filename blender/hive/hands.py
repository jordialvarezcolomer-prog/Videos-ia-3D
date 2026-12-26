"""The giant's working hands: sleeves that bend at the elbow, five fingers, and scissors held through their rings.
Everything is made in world space the first time it is asked for, then reshaped every frame."""
import bpy, math
import numpy as np
from math import sin, cos, pi
from mathutils import Vector, Matrix, Euler
from kit import M
from room import mt
from motion import sm

def skins(): return [mt('gskin', '#f8bc84', .55, .16, .02), mt('gnail', '#ffdcc0', .35, .22), mt('gjac', '#f8ac08', .65, .22, .06), mt('gcuff', '#d88c04', .65, .14, .06)]
def get(name, build): return bpy.data.objects.get(name) or build(name)
def finger(b, pts, r, nail=None):
    P = [Vector(p) for p in pts]; q = []
    for i in range(len(P) - 1): q += [P[i].lerp(P[i + 1], k) for k in (0, .33, .66)]
    q.append(P[-1])
    for _ in range(2): q = [q[0]] + [(q[i - 1] + q[i] * 2 + q[i + 1]) / 4 for i in range(1, len(q) - 1)] + [q[-1]]
    b.tube(q, [r * (1.0 - .12 * i / len(q)) for i in range(len(q))], 0, 14); b.ball(q[-1], (r * .9,) * 3, 0, 14, 10); b.ball(q[0], (r,) * 3, 0, 14, 10)
    if nail: b.ball(q[-1] + Vector(nail) * r * .62 , (r * .42, r * .42, r * .42), 1, 10, 8)
def hand(name, curl, side):
    """wrist at the origin, fingers along +Z, palm looking at +X, thumb on side x Y. curl 0 open … 1 fist round a rod lying along Y"""
    from room import sbox
    def build(nm):
        b = M(skins()); sbox(b, (0, 0, 1.25), (.62, 1.32, 1.3), 0, .42, 28, 20); sbox(b, (0, 0, -.1), (.62, .95, .8), 0, .5, 24, 16)
        for i, (y, L) in enumerate(((.99, 1.75), (.34, 1.95), (-.32, 1.85), (-.95, 1.5))):
            y *= side; a = .12 + curl * 1.35; p = [Vector((.05, y, 2.3))]; ang = a * .55
            for k, l in enumerate((.42, .33, .27)): p.append(p[-1] + Vector((sin(ang), .06 * y * (1 - curl), cos(ang))) * L * l); ang += a
            finger(b, p, .36, (-cos(ang), 0, sin(ang)))
        finger(b, [(.15, side * 1.0, .7), (.55 + .3 * curl, side * (1.75 - .5 * curl), 1.35), (.75 + .75 * curl, side * (2.0 - 1.1 * curl), 2.0 - .2 * curl)], .42)
        return b.obj(nm)
    return get(name, build)
def fist(name, r, side):
    """closed hand round a rod of radius r: the rod runs along Y at x = .6 + r, z = 1.75"""
    from room import sbox
    def build(nm):
        b = M(skins()); sbox(b, (0, 0, 1.25), (.62, 1.36, 1.3), 0, .42, 28, 20); sbox(b, (0, 0, -.1), (.62, .95, .8), 0, .5, 24, 16); cx, cz, R = .6 + r, 1.75, r + .36; at = lambda a, y: (cx + R * sin(math.radians(a)), y, cz + R * cos(math.radians(a)))
        for i, y in enumerate((1.02, .35, -.33, -.99)): finger(b, [(.05, y * side, 2.25), (.35, y * side, 2.55)] + [at(a, y * side) for a in (10, 60, 115, 165)], .37, (0, 0, -1) if 0 else None)
        finger(b, [(.1, side * .9, .5), (.6, side * 1.5, .75)] + [at(a, side * 1.62) for a in (200, 150, 105)], .42, (1, 0, 0)); return b.obj(nm)
    return get(name, build)
def grip(side, G, point, up, face, r=.3, sc=None, pole=None):
    """hold a rod that passes through the point along 'up'; face: direction the curled fingers show to"""
    sc = sc or G.scale[0]; s = 1 if side == 'L' else -1; up = Vector(up).normalized(); face = Vector(face); face = (face - up * face.dot(up)).normalized(); along = up.cross(face) * -s
    # wrist on the side of its own shoulder
    if along.dot(Vector(point) - shoulder(side, G)) < 0: along = -along
    ysign = 1 if along.cross(face).dot(up) > 0 else -1; w = Vector(point) - along * 1.75 * sc - face * (.6 + r) * sc; put(fist('ha_fist%s%d' % (side, ysign), r, ysign), w, along, face, sc)
    m = Matrix.LocRotScale(G.location, Euler(G.rotation_euler), G.scale); arm('ha_arm' + side, shoulder(side, G), w - along * .3 * sc, m.to_3x3() @ Vector(pole or (-.3, s * .8, -.9)), sc)
def put(o, wrist, along, palm, sc=1.0):
    z = Vector(along).normalized(); x = Vector(palm); x = (x - z * x.dot(z)).normalized(); m = Matrix((x, z.cross(x), z)).transposed().to_4x4(); m.translation = Vector(wrist); o.hide_render = False; o.matrix_world = m @ Matrix.Scale(sc, 4); return o

NR, NS = 34, 28
def arm(name, a, b, pole, sc=1.0, L=(6.3, 6.4)):
    """sleeve from the shoulder a to the wrist b, elbow towards pole (all in world space)"""
    a, b = Vector(a), Vector(b); d = b - a; D = max(d.length, .01); l1, l2 = L[0] * sc, L[1] * sc; k = max(1.0, D / (l1 + l2) * 1.012); l1 *= k; l2 *= k; e = d / D; c = min(1, max(-1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))); p = Vector(pole); p = (p - e * p.dot(e)).normalized()
    el = a + e * (l1 * c) + p * (l1 * math.sqrt(1 - c * c)); T = np.linspace(-.02, 1, NR); pts = []
    for t in T:                                               # soft elbow: a short bezier round the joint
        w = .16; s = t * 2
        if s < 1 - w * 2: q = a.lerp(el, s)
        elif s > 1 + w * 2: q = el.lerp(b, s - 1)
        else: u = (s - 1 + 2 * w) / (4 * w); q0 = a.lerp(el, 1 - 2 * w); q1 = el.lerp(b, 2 * w); q = q0 * (1 - u) ** 2 + el * 2 * u * (1 - u) + q1 * u * u
        pts.append(q)
    V = []; nrm = p.copy(); fold = 1 - max(0, min(1, D / (l1 + l2)))
    for i, q in enumerate(pts):
        z = (pts[min(i + 1, NR - 1)] - pts[max(i - 1, 0)]).normalized(); nrm = (nrm - z * nrm.dot(z)).normalized(); y = z.cross(nrm); t = T[i]
        r = 1.72 - .42 * t; r *= math.sqrt(max(.0, 1 - max(0, .05 - t) ** 2 / .005)) if t < .05 else 1
        r *= 1 + .035 * sin(t * 55) * math.exp(-((t - .5) / .12) ** 2) * (1 + 3 * fold) + .02 * sin(t * 23); r = r * 1.10 if .86 < t < .945 else r * .80 if t >= .945 else r
        for j in range(NS):
            th = 2 * pi * j / NS; f = lambda v: math.copysign(abs(v) ** .55, v); V.append(q + (nrm * f(cos(th)) + y * f(sin(th))) * r * sc * .98)
    V = [tuple(v) for v in V]; o = bpy.data.objects.get(name)
    if not o:
        me = bpy.data.meshes.new(name); F = [(i * NS + j, i * NS + (j + 1) % NS, (i + 1) * NS + (j + 1) % NS, (i + 1) * NS + j) for i in range(NR - 1) for j in range(NS)] + [tuple(range(NS))[::-1], tuple(range((NR - 1) * NS, NR * NS))]
        me.from_pydata(V, [], F); [me.materials.append(m) for m in skins()]
        for f in me.polygons: f.use_smooth = True; tt = T[min(f.index // NS, NR - 1)]; f.material_index = 2 if tt < .85 else 3 if tt < .94 else 0
        me.polygons[-2].material_index = 2; o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    else: o.data.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); o.data.update()
    o.hide_render = False; return e
def shears():
    """scissors: pivot at the origin, blades along +Z in the YZ plane; the fingers go through the rings from +X (the owner's side)"""
    o = bpy.data.objects.get('sh_root')
    if o: return o
    from room import sbox
    root = bpy.data.objects.new('sh_root', None); bpy.context.scene.collection.objects.link(root); st = mt('shs', '#c2ccd8', .16, .16, .02); ed = mt('she', '#f4f8fc', .1, .35); red = mt('sred2', '#e0201a', .22, .10); gold = mt('screw2', '#f4bc1c', .25, .15)
    for s, nm in ((1, 'A'), (-1, 'B')):
        b = M([st, red, ed]); x0 = .13 * s; zz = np.linspace(0, 1, 16); back = [(s * (.62 * (1 - q ** 2.2) + .10 * sin(pi * q)) + 0.0, 6.6 * q + .1) for q in zz]
        for sg in (-1, 1):
            pass
        V = []; n = len(zz)
        for y, z in back: V += [(x0 - .12, y, z), (x0 + .12, y, z), (x0 + .12, -s * .16 * (1 - (z / 6.7)), z), (x0 - .12, -s * .16 * (1 - (z / 6.7)), z)]
        F = [(i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j) for i in range(n - 1) for j in range(4)] + [(0, 1, 2, 3), tuple(range(4 * n - 4, 4 * n))]; b.add(V, F, 0, False)
        b.tube([(x0 - .13, -s * .16 * (1 - z / 6.7) + s * .05, z) for y, z in back[1:]], .055, 2, 6)
        b.tube([(x0, s * .3, .5), (x0, -s * .1, -.5), (x0, -s * .55, -1.5), (x0, -s * .75, -2.3)], [.34, .4, .36, .34], 1, 14)
        cy, cz = -s * 1.42, -3.75; b.tube([(x0 * .5, cy + 1.10 * cos(a), cz + 1.62 * sin(a)) for a in np.linspace(0, 2 * pi, 41)], .33, 1, 12)
        o = b.obj('sh_' + nm); o.parent = root
        b = M(skins())
        if nm == 'A':                                      # three fingers through this ring, the index along the shank
            for i, z in enumerate((-2.85, -3.72, -4.58)): finger(b, [(2.0, cy + .5, z - .2), (.95, cy + .15, z), (-.35, cy, z), (-.92, cy + .55, z), (-.75, cy + 1.25, z)], .43, (-1, 0, 0))
            finger(b, [(2.0, cy + .5, -2.3), (1.05, cy + .25, -1.75), (.62, cy + .85, -.95), (.45, -.5, -.35)], .40, (-1, 0, 0))
        else: finger(b, [(2.3, cy - .4, -4.2), (1.1, cy, -3.9), (-.3, cy, -3.6), (-.95, cy - .3, -3.35)], .52, (-1, 0, 0))
        f = b.obj('sh_f' + nm); f.parent = root
    b = M([gold]); b.ball((0, 0, .1), (.42, .36, .36), 0, 18, 12); b.box((-.4, 0, .1), (.08, .42, .1), 0, b=.02); o = b.obj('sh_screw'); o.parent = root
    b = M(skins()); sbox(b, (2.35, -.15, -4.0), (.75, 1.75, 1.55), 0, .42, 28, 20); sbox(b, (2.75, 0, -5.3), (.72, .95, .9), 0, .5, 24, 16); o = b.obj('sh_palm'); o.parent = root
    return root
WR = Vector((2.9, 0, -5.9))
def cut(root, loc, rot, sc, opening):
    """place the scissors; opening 0 closed … 1 wide. Returns the wrist in world space"""
    root.location = loc; root.rotation_euler = rot; root.scale = (sc,) * 3; a = .03 + .30 * opening
    for nm, s in (('A', 1), ('B', -1)): bpy.data.objects['sh_' + nm].rotation_euler = (-s * a, 0, 0); f = bpy.data.objects['sh_f' + nm]; f.rotation_euler = (-s * a * .92, 0, 0)
    for c in root.children: c.hide_render = False
    return Matrix.LocRotScale(Vector(loc), Euler(rot), Vector((sc,) * 3)) @ WR
def hideall(O):
    for o in O:
        if o.name.startswith(('ha_', 'sh_')): o.hide_render = True
        if o.name.startswith(('g_armL_m', 'g_armR_m')): o.hide_render = True
def shoulder(side, G):
    m = Matrix.LocRotScale(G.location, Euler(G.rotation_euler), G.scale); return m @ Vector((0, (1 if side == 'L' else -1) * 5.6, 4.0))
def reach(side, G, wrist, pole=None):
    """sleeve of the giant G from his shoulder to a wrist in the world"""
    m = Matrix.LocRotScale(G.location, Euler(G.rotation_euler), G.scale); s = 1 if side == 'L' else -1; p = m.to_3x3() @ Vector(pole or (-.4, s * .9, -.7)); return arm('ha_arm' + side, shoulder(side, G), wrist, p, G.scale[0])
def holding(side, G, target, along, palm, curl=.15, pole=None):
    """an open or closed hand whose palm is at the target, and the sleeve that brings it there"""
    sc = G.scale[0]; h = hand('ha_%s%d' % (side, int(curl * 100)), curl, -1 if side == 'L' else 1); z = Vector(along).normalized(); w = Vector(target) - z * 1.6 * sc - Vector(palm).normalized() * .62 * sc; put(h, w, along, palm, sc); reach(side, G, w - z * .3 * sc, pole)
def rest(side, G, t, swing=0.0):
    """hanging by the side"""
    m = Matrix.LocRotScale(G.location, Euler(G.rotation_euler), G.scale); s = 1 if side == 'L' else -1; w = m @ Vector((1.6 + 2.2 * swing, s * 6.9, -7.4)); d = m.to_3x3() @ Vector((.25 + .2 * swing, 0, -1)); sc = G.scale[0]
    put(hand('ha_%s30' % side, .30, -1 if side == 'L' else 1), w, d, m.to_3x3() @ Vector((.25, -s, 0)), sc); reach(side, G, w, (-1, s * .2, 0))
