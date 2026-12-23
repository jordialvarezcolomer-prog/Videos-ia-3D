"""Primitives, sets and characters for 'Big Mouth'. Everything is written in rest-pose world coordinates;
objects created inside `with group(empty)` follow that empty."""
import math, random
from contextlib import contextmanager
import bpy, bmesh
from mathutils import Vector, Matrix

V = Vector
STACK = []
CACHE = {}
sc = None


def reset(seed=4):
    global sc
    random.seed(seed)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    STACK.clear()
    CACHE.clear()


# ───────────── materials ─────────────
def mat(name, color, rough=0.8, emit=None, strength=0.0, bump=0.0, scale=8.0, metal=0.0):
    if name in CACHE:
        return CACHE[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 8
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    CACHE[name] = m
    return m


def C(rgb, rough=0.8, **kw):
    """material by colour"""
    return mat('c%.3f_%.3f_%.3f_%.2f' % (*rgb, rough) + str(sorted(kw.items())), rgb, rough, **kw)


# ───────────── primitives ─────────────
def _attach(o):
    sc.collection.objects.link(o)
    if STACK:
        e = STACK[-1]
        o.parent = e
        o.matrix_parent_inverse = Matrix.Translation(-V(e['rest']))
    return o


def empty(rest=(0, 0, 0), name='e'):
    e = bpy.data.objects.new(name, None)
    sc.collection.objects.link(e)
    e['rest'] = tuple(rest)
    if STACK:
        p = STACK[-1]
        e.parent = p
        e.matrix_parent_inverse = Matrix.Translation(-V(p['rest']))
    e.location = rest
    return e


@contextmanager
def group(e):
    STACK.append(e)
    try:
        yield e
    finally:
        STACK.pop()


def obj(me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o = bpy.data.objects.new(me.name, me)
    o.location, o.rotation_euler, o.scale = loc, rot, scale
    if m and not me.materials:
        me.materials.append(m)
    return _attach(o)


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def box(size, loc, m, rot=(0, 0, 0), bevel=0.04):
    me = bpy.data.meshes.new('box')
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    o = obj(me, m, loc, rot)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL')
        md.width, md.segments = bevel, 2
    return o


def limb(a, b, r1, r2, m, seg=10):
    a, b = V(a), V(b)
    d = b - a
    me = bpy.data.meshes.new('limb')
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=d.length)
    bm.to_mesh(me)
    bm.free()
    o = obj(me, m, (a + b) / 2)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = V((0, 0, 1)).rotation_difference(d.normalized())
    return o


def ico(r, loc, m, sub=3, scale=(1, 1, 1), jitter=0.0):
    me = bpy.data.meshes.new('ico')
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        v.co *= 1 + random.uniform(-jitter, jitter)
    bm.to_mesh(me)
    bm.free()
    return obj(me, m, loc, scale=scale)


def tube(points, radii, m):
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', 1.0, 3, True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * len(points)
    for bp, p, r in zip(sp.bezier_points, points, radii):
        bp.co, bp.radius = p, r
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.materials.append(m)
    return _attach(bpy.data.objects.new('tube', cu))


def light(kind, loc, color, energy, size=0.3, rot=(0, 0, 0)):
    L = bpy.data.lights.new('l', kind)
    L.energy, L.color = energy, color
    if kind == 'SUN':
        L.angle = size
    elif kind == 'AREA':
        L.size = size
    else:
        L.shadow_soft_size = size
    o = bpy.data.objects.new('l', L)
    o.location, o.rotation_euler = loc, rot
    return _attach(o)


# ───────────── skies ─────────────
SKIES = {
    'sunset': (((0, (1.0, .56, .24)), (.10, (.95, .42, .33)), (.24, (.34, .24, .55)), (.55, (.04, .07, .28))), .85, ((1.0, .55, .28), 3.2, 72, -48)),
    'day': (((0, (.95, .82, .62)), (.10, (.62, .76, .90)), (.30, (.22, .52, .88)), (.70, (.05, .22, .68))), 1.0, ((1.0, .93, .80), 3.6, 48, -35)),
    'red': (((0, (1.0, .50, .10)), (.12, (.90, .20, .05)), (.30, (.35, .03, .08)), (.60, (.08, .01, .08))), .9, ((1.0, .42, .14), 3.4, 70, -55)),
    'dusk': (((0, (.95, .45, .35)), (.10, (.62, .28, .45)), (.28, (.18, .12, .40)), (.60, (.02, .03, .16))), .8, ((1.0, .45, .40), 1.8, 78, -48)),
    'night': (((0, (.055, .12, .32)), (.12, (.025, .06, .24)), (.35, (.008, .022, .13)), (.70, (.002, .006, .05))), 1.0, ((.35, .50, 1.0), 1.1, 52, -35)),
}


def sky(kind, cloud=(12, 90, 34)):
    stops, strength, (scol, sen, el, az) = SKIES[kind]
    w = bpy.data.worlds.new('sky')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], ramp.inputs[0])
    els = ramp.color_ramp.elements
    for i, (pos, col) in enumerate(stops):
        e = els[i] if i < 2 else els.new(pos)
        e.position, e.color = pos, (*col, 1)
    nt.links.new(ramp.outputs[0], nt.nodes['Background'].inputs['Color'])
    nt.nodes['Background'].inputs['Strength'].default_value = strength
    light('SUN', (0, 0, 20), scol, sen, 0.06, (math.radians(el), 0, math.radians(az)))
    if cloud:
        tone = {'day': (.92, .92, .95), 'sunset': (.93, .78, .72), 'red': (.8, .35, .2), 'dusk': (.6, .4, .55), 'night': (.10, .13, .25)}[kind]
        m = mat('cloud', tone, 1.0, emit=tone, strength=0.2)
        for dx, dz, r in ((-3.2, 0, 1.6), (-1.2, .7, 2.3), (1.2, .5, 2.0), (3.0, 0, 1.3), (0, -.1, 2.1)):
            ico(r, (cloud[0] + dx, cloud[1], cloud[2] + dz), m, 4, (1, .7, .62), .09)
    if kind == 'night':
        star = mat('star', (1, 1, 1), 1, emit=(.8, .85, 1.0), strength=2.5)
        me = bpy.data.meshes.new('star')
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(star)
        for _ in range(220):
            r = random.uniform(.10, .28)
            obj(me, None, (random.uniform(-220, 220), 260, random.uniform(25, 260)), scale=(r, r, r))
        ico(7, (-60, 250, 95), mat('moon', (1, 1, .95), 1, emit=(.95, .93, .82), strength=2.2), 4)


# ───────────── landscape ─────────────
def road_x(y):
    return math.sin(y * 0.09) * 2.5


def tuft_mesh(m):
    me = bpy.data.meshes.new('tuft')
    Vt, F = [], []
    for _ in range(24):
        a, r = random.uniform(0, 6.28), random.uniform(0, .35)
        x, y = math.cos(a) * r, math.sin(a) * r
        h, wd = random.uniform(.55, 1.25), random.uniform(.018, .035)
        lx, ly = random.uniform(-.35, .35), random.uniform(-.35, .35)
        n = len(Vt)
        Vt += [(x - wd, y, 0), (x + wd, y, 0), (x + lx * .4 + wd * .7, y + ly * .4, h * .6),
               (x + lx * .4 - wd * .7, y + ly * .4, h * .6), (x + lx, y + ly, h)]
        F += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
    me.from_pydata(Vt, [], F)
    me.materials.append(m)
    return me


def field(count=7000, road=True, clear=(), height=1.0, trees=True, grass=((0.62, 0.40, 0.07), (0.45, 0.30, 0.04), (0.25, 0.27, 0.035)), ymin=-8):
    """ground + instanced tall grass; `clear` = list of (x, y, radius) without grass"""
    box((500, 500, 0.2), (0, 120, -0.1), C((0.23, 0.10, 0.03), 1.0, bump=0.6, scale=30), bevel=0)
    if road:
        rv, rf = [], []
        for i in range(150):
            y = -20 + i * 0.9
            rv += [(road_x(y) - 1.6, y, 0.02), (road_x(y) + 1.6, y, 0.02)]
            if i:
                n = 2 * i
                rf.append((n - 2, n - 1, n + 1, n))
        rm = bpy.data.meshes.new('road')
        rm.from_pydata(rv, [], rf)
        obj(rm, C((0.38, 0.11, 0.035), 1.0, bump=0.8, scale=18))
    tufts = [tuft_mesh(C(grass[i % 3], 0.7)) for i in range(9)]
    for _ in range(count):
        y = ymin + (random.random() ** 1.7) * 92
        x = random.uniform(-1, 1) * (9 + abs(y) * 0.55)
        if road and abs(x - road_x(y)) < 1.9:
            continue
        if any((x - cx) ** 2 + (y - cy) ** 2 < r * r for cx, cy, r in clear):
            continue
        s = random.uniform(.6, 1.15)
        obj(random.choice(tufts), None, (x, y, 0), (0, 0, random.uniform(0, 6.28)), (s, s, s * height))
    if trees:
        leaf, wood = C((0.025, 0.11, 0.03), 0.9), C((0.09, 0.035, 0.012), 0.8, bump=0.5, scale=14)
        for _ in range(70):
            x, y = random.uniform(-80, 80), random.uniform(60, 140)
            h = random.uniform(2.5, 6)
            limb((x, y, 0), (x, y, h), .22, .12, wood, 6)
            ico(h * .32, (x, y, h), leaf, 2, (1.4, 1.4, .7), .18)


def palm(x, y, h=7):
    wood = C((0.14, 0.07, 0.03), 0.9, bump=0.8, scale=9)
    tube([(x, y, 0), (x + .3, y, h * .5), (x + .2, y, h)], [.22, .17, .12], wood)
    leaf = C((0.03, 0.16, 0.035), 0.8)
    for k in range(9):
        a = k / 9 * 6.283
        d = V((math.cos(a), math.sin(a), 0))
        top = V((x + .2, y, h))
        tube([top, top + d * 1.3 + V((0, 0, .6)), top + d * 2.6 + V((0, 0, -.4))], [.09, .16, .01], leaf)


def fence(x0, x1, y, step=1.4):
    wood = C((0.16, 0.07, 0.025), 0.8, bump=0.6, scale=12)
    n = max(1, int((x1 - x0) / step))
    for i in range(n + 1):
        box((.18, .18, 1.35), (x0 + i * (x1 - x0) / n, y, .66), wood)
    for z in (.55, 1.05):
        box((x1 - x0, .09, .13), ((x0 + x1) / 2, y, z), wood)


def chili(x, y, z):
    red = C((.55, .012, .005), .35)
    for i in range(26):
        ico(.075, (x + random.uniform(-.09, .09), y, z - i * .033), red, 2, (.7, .7, 1.8))


def bell_small(x, y, z, s=1.0):
    brass = C((0.55, 0.32, 0.05), 0.25, metal=1.0)
    limb((x, y, z), (x, y, z - .28 * s), .06 * s, .17 * s, brass, 14)
    ico(.05 * s, (x, y, z - .31 * s), brass, 2)


HOUSE_COLORS = [(0.015, 0.36, 0.34), (0.55, 0.09, 0.22), (0.50, 0.06, 0.03), (0.60, 0.33, 0.05), (0.06, 0.17, 0.48), (0.28, 0.07, 0.36)]


def house(hx, hy, color=0, lit=True, door_open=False, bell=True, deco=True):
    """front faces -Y; returns (door empty, bell empty)"""
    wall = C(HOUSE_COLORS[color % len(HOUSE_COLORS)], 0.85, bump=0.15, scale=40)
    tile = C((0.50, 0.09, 0.025), 0.7)
    dark = C((0.05, 0.02, 0.01), 0.6)
    white = C((0.8, 0.76, 0.68), 0.8)
    glow = mat('glow' if lit else 'glass', (1, .6, .2) if lit else (.02, .04, .08), 0.3, emit=(1.0, 0.55, 0.15) if lit else None, strength=5)
    box((5.2, 4.0, 3.2), (hx, hy, 1.6), wall)
    box((5.4, 4.2, .45), (hx, hy, .22), white)
    box((1.25, .1, 2.2), (hx - 1.1, hy - 2.02, 1.1), C((.01, .005, .003), 1.0))
    hinge = empty((hx - 1.65, hy - 2.1, 0))
    with group(hinge):
        box((1.1, .09, 2.1), (hx - 1.1, hy - 2.1, 1.05), C((0.02, 0.10, 0.20), 0.6, bump=0.3, scale=16))
        ico(.07, (hx - .72, hy - 2.17, 1.05), C((0.6, 0.35, 0.05), .3, metal=1.0), 2)
    if door_open:
        hinge.rotation_euler.z = -1.9
    for dx in (.6, 1.75):
        box((.75, .08, .9), (hx + dx, hy - 2.02, 1.8), glow)
        for k in (-.25, 0, .25):
            box((.05, .1, 1.0), (hx + dx + k, hy - 2.08, 1.8), dark, bevel=0)
        box((.95, .16, .1), (hx + dx, hy - 2.08, 2.32), dark)
        box((.95, .2, .1), (hx + dx, hy - 2.1, 1.3), white)
    for row in range(9):
        for col in range(18):
            for side in (-1, 1):
                y = hy + side * (2.75 - row * .31)
                z = 3.15 + row * .17
                limb((hx - 3.0 + col * .35, y + side * .2, z - .09), (hx - 3.0 + col * .35, y - side * .2, z + .12), .17, .15, tile, 8)
    be = empty((hx - .25, hy - 2.35, 2.55))
    if bell:
        with group(be):
            limb((hx - .25, hy - 2.0, 2.62), (hx - .25, hy - 2.35, 2.58), .025, .025, dark, 6)
            bell_small(hx - .25, hy - 2.35, 2.55, 1.4)
    if deco:
        chili(hx - 1.95, hy - 2.12, 2.4)
        for i in range(46):
            px = hx + 2.45 + random.uniform(-.35, .25)
            ico(random.uniform(.09, .17), (px, hy - 2.1, random.uniform(.6, 3.0)), C(random.choice([(.6, .02, .25), (.45, .01, .2), (.03, .18, .03)]), .7), 2, jitter=.25)
        for dx in (-2.5, 2.5):
            box((.16, .16, 3.0), (hx + dx, hy - 2.9, 1.5), C((0.16, 0.07, 0.025), 0.8))
    if lit:
        light('POINT', (hx + .4, hy - 2.7, 2.3), (1.0, .55, .2), 45, .2)
    return hinge, be


def church(x, y):
    white, red, gold = C((0.82, 0.78, 0.68), .85, bump=.1, scale=30), C((0.48, 0.09, 0.025), .7), C((0.75, 0.45, 0.04), .6)
    box((7, 6, 5.5), (x, y, 2.75), white)
    for s in (-1, 1):
        box((4.6, 6.6, .25), (x + s * 1.9, y, 6.4), red, (0, s * .48, 0))
    box((1.8, .1, 3.0), (x - .8, y - 3.02, 1.5), C((.09, .03, .01), .7))
    tx = x + 3.9
    box((2.6, 2.6, 8.0), (tx, y - 1.5, 4.0), white)
    for dx in (-1.05, 1.05):
        for dy in (-1.05, 1.05):
            box((.45, .45, 2.3), (tx + dx, y - 1.5 + dy, 9.15), white)
    box((3.0, 3.0, .35), (tx, y - 1.5, 10.45), gold)
    box((3.0, 3.0, .3), (tx, y - 1.5, 8.05), gold)
    limb((tx, y - 1.5, 10.6), (tx, y - 1.5, 12.0), 2.1, .02, red, 4).rotation_quaternion = Matrix.Rotation(math.pi / 4, 4, 'Z').to_quaternion()
    box((.1, .1, .9), (tx, y - 1.5, 12.4), gold)
    box((.5, .1, .1), (tx, y - 1.5, 12.55), gold)
    be = empty((tx, y - 1.5, 10.0))
    with group(be):
        brass = C((0.55, 0.32, 0.05), 0.25, metal=1.0)
        limb((tx, y - 1.5, 9.9), (tx, y - 1.5, 8.9), .28, .75, brass, 20)
        ico(.17, (tx, y - 1.5, 8.8), brass, 3)
    return be


# ───────────── block characters ─────────────
LOOKS = {
    'girl': dict(skin=(.78, .42, .22), hair=(.07, .025, .008), shirt=(.82, .74, .55), legs=(.55, .03, .02), shoes=(.25, .08, .02), accent=(.7, .02, .015), style='tails'),
    'gran': dict(skin=(.62, .32, .16), hair=(.55, .55, .58), shirt=(.14, .05, .30), legs=(.07, .025, .14), shoes=(.06, .03, .02), accent=(.8, .55, .1), style='bun'),
    'teacher': dict(skin=(.70, .36, .18), hair=(.012, .008, .006), shirt=(.85, .83, .76), legs=(.01, .22, .20), shoes=(.15, .06, .02), accent=(.6, .02, .1), style='bun', glasses=True),
    'boy': dict(skin=(.72, .38, .20), hair=(.012, .007, .004), shirt=(.04, .13, .30), legs=(.12, .055, .02), shoes=(.08, .03, .01), accent=(.55, .25, .03), style='short'),
    'kid1': dict(skin=(.45, .20, .09), hair=(.01, .006, .004), shirt=(.75, .72, .65), legs=(.03, .05, .18), shoes=(.1, .05, .02), accent=(.05, .2, .5), style='short'),
    'kid2': dict(skin=(.80, .46, .26), hair=(.20, .07, .012), shirt=(.80, .65, .25), legs=(.35, .03, .02), shoes=(.1, .05, .02), accent=(.6, .02, .2), style='tails'),
    'crone': dict(skin=(.42, .26, .17), hair=(.75, .75, .72), shirt=(.012, .012, .016), legs=(.008, .008, .01), shoes=(.02, .01, .01), accent=(.12, .0, .0), style='hood'),
}


class Person:
    def __init__(self, look, pos=(0, 0), rot=0.0, scale=1.0, name='p'):
        L = LOOKS[look]
        skin, hair, shirt, legs, shoes, acc = (C(L[k], .65) for k in ('skin', 'hair', 'shirt', 'legs', 'shoes', 'accent'))
        black, white, lip = C((.006, .004, .003), .4), C((.9, .9, .88), .5), C((.22, .015, .012), .5)
        self.root = empty((0, 0, 0))
        with group(self.root):
            self.hips = empty((0, 0, .9))
            with group(self.hips):
                self.legs = []
                for s in (-1, 1):
                    e = empty((s * .22, 0, .9))
                    with group(e):
                        box((.38, .42, .68), (s * .22, 0, .56), legs, bevel=.05)
                        box((.40, .52, .24), (s * .22, -.05, .12), shoes, bevel=.06)
                    self.legs.append(e)
                self.torso = empty((0, 0, .92))
                with group(self.torso):
                    box((.95, .52, 1.0), (0, 0, 1.40), shirt, bevel=.09)
                    for k in range(12):
                        box((.07, .02, .05), (-.40 + k * .073, -.27, 1.55 + (.04 if k % 2 else 0)), acc, bevel=0)
                    ico(.13, (0, -.27, 1.80), acc, 2, (1.3, .5, .9))
                    self.arms = []
                    for s in (-1, 1):
                        e = empty((s * .65, 0, 1.78))
                        with group(e):
                            box((.30, .38, .72), (s * .66, 0, 1.50), shirt, bevel=.07)
                            box((.28, .34, .28), (s * .66, 0, 1.00), skin, bevel=.09)
                        self.arms.append(e)
                    self.head = empty((0, 0, 1.92))
                    with group(self.head):
                        self._head(L, skin, hair, acc, black, white, lip)
        self.root.location = (pos[0], pos[1], 0)
        self.root.rotation_euler.z = rot
        self.root.scale = (scale,) * 3

    def _head(self, L, skin, hair, acc, black, white, lip):
        box((.98, .86, .86), (0, 0, 2.38), skin, bevel=.2)
        box((1.06, .94, .34), (0, .03, 2.80), hair, bevel=.14)
        box((1.04, .30, .72), (0, .38, 2.46), hair, bevel=.12)
        for i in range(9):
            ico(random.uniform(.13, .2), (-.42 + i * .105, -.34, 2.86 + random.uniform(-.04, .05)), hair, 2, (1, .9, .75))
        st = L['style']
        if st == 'tails':
            for s in (-1, 1):
                tube([(s * .52, .1, 2.65), (s * .72, .08, 2.40), (s * .66, .05, 1.95)], [.12, .2, .06], hair)
                ico(.10, (s * .56, .08, 2.66), acc, 2)
        elif st == 'bun':
            ico(.30, (0, .2, 3.08), hair, 3)
            ico(.09, (.35, -.1, 3.00), acc, 2)
        elif st == 'hood':
            box((1.20, 1.0, .24), (0, .06, 2.98), acc, bevel=.1)
            for s in (-1, 1):
                box((.16, .9, .9), (s * .57, .08, 2.45), C((.01, .008, .012), .9), bevel=.07)
        self.eyes, self.brows = [], []
        for s in (-1, 1):
            e = empty((s * .23, -.44, 2.42))
            with group(e):
                ico(.105, (s * .23, -.43, 2.42), white, 3, (1, .25, 1.1))
                ico(.062, (s * .22, -.455, 2.41), black, 3, (1, .25, 1.15))
                ico(.018, (s * .20, -.47, 2.445), mat('glint', (1, 1, 1), .5, emit=(1, 1, 1), strength=1.5), 1)
            self.eyes.append(e)
            b = empty((s * .23, -.45, 2.61))
            with group(b):
                box((.24, .04, .055), (s * .23, -.45, 2.61), hair, bevel=.015)
            self.brows.append(b)
            ico(.075, (s * .34, -.425, 2.24), C((.75, .16, .10), .8), 2, (1.1, .2, .7))
            if L.get('glasses'):
                tube([(s * .23 + math.cos(a) * .15, -.49, 2.42 + math.sin(a) * .13) for a in [k / 12 * 6.283 for k in range(13)]], .014, black)
        self.mouths = {}
        for name, z in (('smile', 2.17), ('open', 2.14), ('flat', 2.15), ('fear', 2.13)):
            e = empty((0, -.44, z))
            with group(e):
                if name == 'smile':
                    tube([(-.14, -.445, 2.20), (0, -.455, 2.13), (.14, -.445, 2.20)], [.012, .03, .012], lip)
                elif name == 'open':
                    ico(.09, (0, -.43, 2.14), black, 3, (1.0, .35, 1.25))
                elif name == 'flat':
                    tube([(-.11, -.45, 2.16), (0, -.455, 2.16), (.11, -.45, 2.16)], .018, lip)
                else:
                    tube([(-.15, -.45, 2.13), (-.07, -.455, 2.18), (0, -.455, 2.12), (.07, -.455, 2.18), (.15, -.45, 2.13)], .018, lip)
            self.mouths[name] = e
        self.face('smile')

    def face(self, mood):
        mouth, brow, eye = {'smile': ('smile', 0, 1), 'neutral': ('flat', 0, 1), 'surprise': ('open', -.05, 1.25), 'fear': ('fear', .38, 1.25),
                            'angry': ('flat', -.42, .85), 'laugh': ('open', -.15, .55), 'quiet': ('flat', .2, 1.0), 'blink': ('flat', 0, .12)}[mood]
        for k, e in self.mouths.items():
            s = 1.0 if k == mouth else 0.0
            e.scale = (s, s, s)
        if mood == 'laugh':
            self.mouths['open'].scale = (1.7, 1.0, 1.1)
        for s, b in zip((-1, 1), self.brows):
            b.rotation_euler.y = s * brow
            b.location.z = 2.61 + (.07 if mood == 'surprise' else 0)
        for e in self.eyes:
            e.scale.z = eye

    def arm(self, i, fwd=0.0, out=0.0):
        """i 0 = left of frame, 1 = right. fwd: raise forwards (radians); out: raise sideways"""
        self.arms[i].rotation_euler = (-fwd, (1 if i == 0 else -1) * out, 0)

    def walk(self, t, amp=0.55, speed=7.0):
        a = math.sin(t * speed) * amp
        self.legs[0].rotation_euler.x, self.legs[1].rotation_euler.x = a, -a
        self.arms[0].rotation_euler.x, self.arms[1].rotation_euler.x = -a, a
        self.hips.location.z = .9 + abs(math.cos(t * speed)) * .06

    def sit(self):
        for e in self.legs:
            e.rotation_euler.x = -1.45

    def put(self, x, y, z=0, rot=None):
        self.root.location = (x, y, z)
        if rot is not None:
            self.root.rotation_euler.z = rot


class Goat:
    def __init__(self, pos=(0, 0), rot=0.0, scale=1.0):
        fur, dark, cream = C((.82, .78, .66), .9, bump=.7, scale=22), C((.12, .06, .025), .8), C((.62, .50, .33), .8)
        black = C((.006, .004, .003), .3)
        self.root = empty()
        with group(self.root):
            self.body = empty((0, 0, .75))
            with group(self.body):
                box((.62, 1.15, .62), (0, .1, .85), fur, bevel=.2)
                tube([(0, .68, 1.0), (0, .85, 1.3)], [.09, .02], fur)
                box((.34, .34, .5), (0, -.46, 1.12), fur, (.5, 0, 0), bevel=.12)
                self.head = empty((0, -.55, 1.30))
                with group(self.head):
                    box((.52, .50, .46), (0, -.62, 1.46), fur, bevel=.16)
                    box((.34, .34, .26), (0, -.92, 1.35), cream, bevel=.10)
                    box((.14, .04, .08), (0, -1.10, 1.40), dark, bevel=.02)
                    for s in (-1, 1):
                        ico(.08, (s * .16, -.88, 1.55), black, 3)
                        ico(.02, (s * .14, -.955, 1.58), mat('glint', (1, 1, 1), .5, emit=(1, 1, 1), strength=1.5), 1)
                        tube([(s * .14, -.5, 1.68), (s * .20, -.34, 1.95), (s * .27, -.15, 1.90)], [.075, .05, .008], cream)
                        box((.30, .09, .17), (s * .40, -.56, 1.50), dark, (0, s * .35, 0), bevel=.05)
                    tube([(0, -.88, 1.20), (0, -.84, .98)], [.07, .006], cream)
                tube([(-.2, -.44, 1.17), (0, -.64, 1.03), (.2, -.44, 1.17)], .045, C((.55, .02, .015), .5))
                bell_small(0, -.68, 1.02, 1.0)
            self.legs = []
            for s, y in ((-1, -.3), (1, -.3), (-1, .48), (1, .48)):
                e = empty((s * .2, y, .65))
                with group(e):
                    box((.17, .19, .58), (s * .2, y, .36), fur, bevel=.06)
                    box((.19, .22, .15), (s * .2, y - .01, .075), dark, bevel=.04)
                self.legs.append(e)
        self.root.location = (pos[0], pos[1], 0)
        self.root.rotation_euler.z = rot
        self.root.scale = (scale,) * 3

    def walk(self, t, speed=10.0, amp=.5):
        a = math.sin(t * speed) * amp
        for i, e in enumerate(self.legs):
            e.rotation_euler.x = a if i in (0, 3) else -a
        self.body.location.z = .75 + abs(math.sin(t * speed)) * .08

    def put(self, x, y, z=0, rot=None):
        self.root.location = (x, y, z)
        if rot is not None:
            self.root.rotation_euler.z = rot


# ───────────── Big Mouth ─────────────
class Creature:
    """feet at the origin, faces -Y, about 9 units tall"""

    def __init__(self, pos=(0, 0), rot=0.0, scale=1.0):
        skin = mat('skin', (0.105, 0.095, 0.09), 0.5, bump=1.0, scale=22)
        gum = mat('gum', (0.10, 0.004, 0.004), 0.35, bump=0.4, scale=25)
        throat = mat('throat', (0.006, 0.0, 0.0), 0.9)
        tooth = mat('tooth', (0.72, 0.60, 0.36), 0.35, bump=0.3, scale=30)
        claw = mat('claw', (0.03, 0.02, 0.015), 0.35)
        eyem = mat('ceye', (1, .9, .6), 0.3, emit=(1.0, 0.75, 0.25), strength=25)
        hair = mat('chair', (0.012, 0.009, 0.008), 0.8)
        self.root = empty()
        with group(self.root):
            self.hips = empty((0, 0, 4.6))
            with group(self.hips):
                self.legs = []
                for sx, knee, ankle, toe in ((-1, (-1.25, -.75, 3.1), (-1.0, .25, 1.2), (-1.35, -.55, .08)), (1, (1.15, -.35, 2.9), (1.05, .9, 1.1), (1.25, .1, .08))):
                    e = empty((sx * .25, .1, 4.6))
                    with group(e):
                        self._skin([((0, .1, 4.6), .3), ((sx * .4, .1, 4.5), .2), (knee, .14), ((knee[0] * .96, knee[1] + .1, knee[2] - .25), .1), (ankle, .085), (toe, .06)], skin)
                    self.legs.append(e)
                self.torso = empty((0, .1, 4.6))
                with group(self.torso):
                    self._skin([((0, .1, 4.6), .34), ((0, .35, 5.5), .16), ((0, .25, 6.7), .55), ((0, .15, 7.6), .46), ((0, -.75, 8.0), .2), ((0, -1.25, 7.75), .17)], skin)
                    for p, r in (((0, .35, 5.5), .2), ((0, .55, 6.2), .2), ((0, .75, 6.9), .22), ((0, .7, 7.5), .2), ((0, .25, 8.05), .16)):
                        ico(r, p, skin, 3, jitter=.12)
                    for k in range(5):
                        z, w = 6.05 + k * .26, .46 + .16 * math.sin((k + 1) / 6 * math.pi)
                        for sx in (-1, 1):
                            pts = [V((sx * .06, -.36, z - .1))]
                            for j in range(1, 7):
                                an = j / 6 * 2.2
                                pts.append(V((sx * math.sin(an) * w, .1 - math.cos(an) * .50, z - .1 + j * .035)))
                            tube(pts, [.025, .045, .05, .048, .042, .03, .012], skin)
                    self.arms = []
                    for sx, elbow, wrist in ((-1, (-2.15, .1, 5.0), (-2.35, -1.1, 2.3)), (1, (2.05, -.1, 5.3), (2.5, -1.5, 3.0))):
                        e = empty((sx * .7, .1, 7.45))
                        with group(e):
                            self._skin([((0, .15, 7.6), .4), ((sx * .85, .1, 7.35), .24), (elbow, .11), ((elbow[0] + sx * .04, elbow[1] - .2, elbow[2] - .45), .08), (wrist, .07)], skin)
                            W = V(wrist)
                            for k in range(4):
                                spread = (k - 1.5) * .2
                                k1 = W + V((spread, -.18, -.48))
                                k2 = k1 + V((spread * .7, -.05, -.55 - .1 * (k in (1, 2))))
                                limb(W, k1, .06, .045, skin, 7)
                                limb(k1, k2, .045, .032, skin, 7)
                                ico(.055, k1, skin, 2)
                                limb(k2, k2 + V((0, .14, -.36)), .034, .002, claw, 6)
                        self.arms.append(e)
                    self.head = empty((0, -1.2, 7.8))
                    with group(self.head):
                        self._face(skin, gum, throat, tooth, claw, eyem, hair)
        self.root.location = (pos[0], pos[1], 0)
        self.root.rotation_euler.z = rot
        self.root.scale = (scale,) * 3
        self.mouth(1.0)

    def _skin(self, chain, m):
        me = bpy.data.meshes.new('skinm')
        me.from_pydata([V(p) for p, _ in chain], [(i, i + 1) for i in range(len(chain) - 1)], [])
        o = obj(me, m)
        sk = o.modifiers.new('skin', 'SKIN')
        for i, d in enumerate(me.skin_vertices[0].data):
            d.radius = (chain[i][1],) * 2
            d.use_root = i == 0
        o.modifiers.new('sub', 'SUBSURF').render_levels = 3
        tx = bpy.data.textures.new('n', 'CLOUDS')
        tx.noise_scale = 0.22
        dp = o.modifiers.new('disp', 'DISPLACE')
        dp.texture, dp.strength, dp.mid_level = tx, 0.07, 0.5

    def _face(self, skin, gum, throat, tooth, claw, eyem, hair):
        H = V((0, -1.55, 7.75))
        smooth(ico(.62, H + V((0, .1, .42)), skin, 6, (1.0, 1.05, .92), .012))
        for sx in (-1, 1):
            smooth(ico(.17, H + V((sx * .25, -.45, .53)), throat, 4, (1.15, .75, .75)))
            ico(.036, H + V((sx * .24, -.60, .52)), eyem, 3)
            tube([H + V((sx * x, y, z)) for x, y, z in ((.03, -.60, .57), (.24, -.63, .68), (.47, -.46, .72), (.60, -.15, .62))], [.025, .06, .045, .008], skin)
            tube([H + V((sx * .05, -.66, .36)), H + V((sx * .10, -.66, .27))], [.022, .01], throat)
        for k in range(9):
            a = k / 8
            base = H + V((0, -.1 + a * 1.5, .98 - a * a * .9))
            limb(base, base + V((0, .22, .5 - .2 * a)), .09, .002, claw, 7)
        for i in range(150):
            a = random.uniform(-.2, 3.34)
            p = H + V((math.cos(a) * random.uniform(.3, .58), .1 + math.sin(a) * .5, .75 + random.uniform(-.1, .25)))
            q = p + V((math.cos(a) * random.uniform(.15, .45), random.uniform(-.1, .2), -random.uniform(.8, 2.4)))
            limb(p, q, .012, .002, hair, 4)
        up = [H + V((t * .56, -.60 + .36 * t * t, .12 - .07 * t * t + .03 * math.cos(t * 9))) for t in (i / 24 * 2 - 1 for i in range(25))]
        lo = [H + V((t * .50, -.56 + .34 * t * t, -1.30 + .46 * t * t)) for t in (i / 24 * 2 - 1 for i in range(25))]
        for i in range(1, 24):
            ln = random.uniform(.15, .36) * (1.55 if i in (7, 17) else 1)
            limb(up[i] + V((0, -.04, -.03)), up[i] + V((random.uniform(-.04, .04), -.07, -ln)), .04, .002, tooth, 8)
        tube(up, .08, gum)
        tube([p + V((0, .03, .065)) for p in up], .055, skin)
        self.jaw = empty((0, -1.5, 7.8))
        with group(self.jaw):
            for i in range(1, 24):
                ln = random.uniform(.15, .36) * (1.55 if i in (7, 17) else 1)
                limb(lo[i] + V((0, -.04, .05)), lo[i] + V((random.uniform(-.04, .04), -.08, ln * .9)), .04, .002, tooth, 8)
            tube(lo, .105, gum)
            tube([p + V((0, .05, -.09)) for p in lo], .08, skin)
            pts = [H + V((0, -.25, -.95))] + [H + V((math.sin(k * .8) * .09, -.3 - k * .085, -.9 - (k * .14) ** 1.6)) for k in range(1, 8)]
            self.tongue = empty(H + V((0, -.25, -.95)))
            with group(self.tongue):
                tube(pts, [.15, .14, .12, .105, .09, .07, .05, .012], gum)
        # cheeks and the void stretch with the jaw (pivot at the upper lip)
        self.gape = empty(H + V((0, 0, .15)))
        with group(self.gape):
            for sx in (-1, 1):
                tube([H + V((sx * x, y, z)) for x, y, z in ((.54, -.12, .34), (.58, -.30, -.1), (.50, -.30, -.7), (.48, -.26, -1.12))], [.13, .065, .05, .09], skin)
                for k in range(3):
                    z = -.1 - k * .34
                    tube([H + V((sx * .57, -.34, z)), H + V((sx * .66, -.30, z + .10)), H + V((sx * .72, -.18, z + .06))], [.03, .018, .002], skin)
            smooth(ico(.52, H + V((0, -.02, -.45)), throat, 4, (1.0, .6, 1.45)))
        for loc, col, power in ((H + V((0, -1.8, -.9)), (1.0, .55, .3), 70), (H + V((-2.5, .5, 1.2)), (.35, .45, 1.0), 220)):
            light('POINT', loc, col, power, .4)

    def mouth(self, k):
        """0 = almost closed, 1 = wide open, >1 = stretched"""
        g = .22 + .78 * k
        self.gape.scale = (1, 1, g)
        self.jaw.location.z = 7.8 + 1.45 * (1 - g)
        self.tongue.scale = (1, 1, max(.05, min(1.0, k)))

    def walk(self, t, speed=3.2, amp=.28):
        a = math.sin(t * speed)
        self.legs[0].rotation_euler.x, self.legs[1].rotation_euler.x = a * amp, -a * amp
        self.arms[0].rotation_euler.x, self.arms[1].rotation_euler.x = -a * amp * .7, a * amp * .7
        self.hips.location.z = 4.6 + abs(math.cos(t * speed)) * .18 - .1
        self.torso.rotation_euler.y = a * .04
        self.head.rotation_euler.y = math.sin(t * speed * .5) * .12

    def put(self, x, y, z=0, rot=None):
        self.root.location = (x, y, z)
        if rot is not None:
            self.root.rotation_euler.z = rot


# ───────────── camera / render ─────────────
def camera(lens=30):
    cam = bpy.data.cameras.new('cam')
    cam.lens, cam.sensor_fit, cam.sensor_height = lens, 'VERTICAL', 36
    c = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(c)
    sc.camera = c
    return c


def aim(c, pos, target, roll=0.0):
    c.location = pos
    q = (V(target) - V(pos)).to_track_quat('-Z', 'Y')
    c.rotation_mode = 'QUATERNION'
    c.rotation_quaternion = q @ Matrix.Rotation(roll, 4, 'Z').to_quaternion()


def setup_render(width, height, samples):
    r = sc.render
    r.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    sc.cycles.use_adaptive_sampling = True
    r.resolution_x, r.resolution_y = width, height
    r.use_persistent_data = True
    sc.view_settings.view_transform = 'Standard'
    r.image_settings.file_format = 'JPEG'
    r.image_settings.quality = 95
