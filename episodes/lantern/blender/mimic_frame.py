"""Look-dev frame for The Mimic: sky, one small cloud, tall grass, a village house and the creature.
usage: python3 mimic_frame.py OUT.png [samples] [close]"""
import math, random, sys, time
import bpy
from mathutils import Vector

OUT = sys.argv[1]
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 32
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def mat(name, color, rough=0.8, emit=None, strength=0.0, bump=0.0, scale=8.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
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
    return m


def obj(me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o = bpy.data.objects.new(me.name, me)
    sc.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = loc, rot, scale
    if m and not me.materials:
        me.materials.append(m)
    return o


def box(size, loc, m, rot=(0, 0, 0), bevel=0.04):
    import bmesh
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
    """tapered, knotty cylinder from a to b"""
    import bmesh
    a, b = Vector(a), Vector(b)
    d = b - a
    me = bpy.data.meshes.new('limb')
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=d.length)
    bm.to_mesh(me)
    bm.free()
    o = obj(me, m, (a + b) / 2)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return o


def ico(r, loc, m, sub=3, scale=(1, 1, 1), jitter=0.0):
    import bmesh
    me = bpy.data.meshes.new('ico')
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        v.co *= 1 + random.uniform(-jitter, jitter)
    bm.to_mesh(me)
    bm.free()
    return obj(me, m, loc, scale=scale)


# ── sky: clean gradient, warm at the horizon ──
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
els[0].position, els[0].color = 0.0, (1.0, 0.56, 0.24, 1)
els[1].position, els[1].color = 0.10, (0.95, 0.42, 0.33, 1)
for pos, col in ((0.24, (0.34, 0.24, 0.55, 1)), (0.55, (0.04, 0.07, 0.28, 1))):
    els.new(pos).color = col
nt.links.new(ramp.outputs[0], nt.nodes['Background'].inputs['Color'])
nt.nodes['Background'].inputs['Strength'].default_value = 0.85

# ── the one small cloud ──
cloud = mat('cloud', (0.93, 0.78, 0.72), 1.0, emit=(0.9, 0.55, 0.5), strength=0.18)
for dx, dz, r in ((-3.2, 0, 1.6), (-1.2, .7, 2.3), (1.2, .5, 2.0), (3.0, 0, 1.3), (0, -.1, 2.1)):
    ico(r, (12 + dx, 90, 36 + dz), cloud, 4, (1, .7, .62), .09)

# ── ground ──
soil = mat('soil', (0.23, 0.10, 0.03), 1.0, bump=0.6, scale=30)
road = mat('road', (0.38, 0.11, 0.035), 1.0, bump=0.8, scale=18)
box((400, 400, 0.2), (0, 100, -0.1), soil, bevel=0)
rv, rf = [], []
for i in range(120):
    y = -10 + i * 0.9
    x = math.sin(y * 0.09) * 2.5
    rv += [(x - 1.6, y, 0.02), (x + 1.6, y, 0.02)]
    if i:
        n = 2 * i
        rf.append((n - 2, n - 1, n + 1, n))
rm = bpy.data.meshes.new('road')
rm.from_pydata(rv, [], rf)
obj(rm, road)

# ── grass: a few tuft meshes, instanced thousands of times ──
straw = [mat(f'straw{i}', c, 0.7) for i, c in enumerate(((0.62, 0.40, 0.07), (0.45, 0.30, 0.04), (0.25, 0.27, 0.035)))]


def tuft(m):
    me = bpy.data.meshes.new('tuft')
    V, F = [], []
    for _ in range(26):
        a, r = random.uniform(0, 6.28), random.uniform(0, .35)
        x, y = math.cos(a) * r, math.sin(a) * r
        h, wd = random.uniform(.55, 1.25), random.uniform(.018, .035)
        lx, ly = random.uniform(-.35, .35), random.uniform(-.35, .35)
        n = len(V)
        V += [(x - wd, y, 0), (x + wd, y, 0), (x + lx * .4 + wd * .7, y + ly * .4, h * .6),
              (x + lx * .4 - wd * .7, y + ly * .4, h * .6), (x + lx, y + ly, h)]
        F += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
    me.from_pydata(V, [], F)
    me.materials.append(m)
    return me


tufts = [tuft(straw[i % 3]) for i in range(9)]
for _ in range(9000):
    y = -6 + (random.random() ** 1.7) * 90
    x = random.uniform(-1, 1) * (7 + y * 0.5)
    if abs(x - math.sin(y * 0.09) * 2.5) < 1.8:
        continue
    s = random.uniform(.6, 1.15)
    obj(random.choice(tufts), None, (x, y, 0), (0, 0, random.uniform(0, 6.28)), (s, s, s))

# ── far trees ──
leaf = mat('leaf', (0.025, 0.11, 0.03), 0.9)
wood = mat('wood', (0.09, 0.035, 0.012), 0.8, bump=0.5, scale=14)
for _ in range(70):
    x, y = random.uniform(-70, 70), random.uniform(60, 130)
    h = random.uniform(2.5, 6)
    limb((x, y, 0), (x, y, h), .22, .12, wood, 6)
    ico(h * .32, (x, y, h), leaf, 2, (1.4, 1.4, .7), .18)

# ── a house with tiled roof, chili string and a lit window ──
wall = mat('wall', (0.015, 0.36, 0.34), 0.85, bump=0.15, scale=40)
tile = mat('tile', (0.50, 0.09, 0.025), 0.7)
dark = mat('frame', (0.05, 0.02, 0.01), 0.6)
glow = mat('glow', (1, .6, .2), 0.5, emit=(1.0, 0.55, 0.15), strength=6)
white = mat('white', (0.8, 0.76, 0.68), 0.8)
hx, hy = 4.6, 17.0
box((5.2, 4.0, 3.2), (hx, hy, 1.6), wall)
box((5.4, 4.2, .45), (hx, hy, .22), white)
box((1.0, .1, 2.0), (hx - 1.1, hy - 2.03, 1.0), dark)
for dx in (.8, 1.9):
    box((.75, .08, .9), (hx + dx - .2, hy - 2.02, 1.8), glow)
    for k in (-.25, 0, .25):
        box((.05, .1, 1.0), (hx + dx - .2 + k, hy - 2.08, 1.8), dark, bevel=0)
    box((.95, .16, .1), (hx + dx - .2, hy - 2.08, 2.32), dark)
for row in range(9):
    for col in range(18):
        for side in (-1, 1):
            y = hy + side * (2.75 - row * .31)
            z = 3.15 + row * .17
            limb((hx - 3.0 + col * .35, y + side * .2, z - .09), (hx - 3.0 + col * .35, y - side * .2, z + .12), .17, .15, tile, 8)
for i in range(26):
    ico(.075, (hx - .42 + random.uniform(-.09, .09), hy - 2.12, 2.25 - i * .033), mat(f'chili{i}', (.55, .012, .005), .35), 2, (.7, .7, 1.8))

# ── the Mimic: tall, starved, hunched, all mouth ──
import bmesh
skin = mat('skin', (0.105, 0.095, 0.09), 0.5, bump=1.0, scale=22)
gum = mat('gum', (0.10, 0.004, 0.004), 0.35, bump=0.4, scale=25)
throat = mat('throat', (0.006, 0.0, 0.0), 0.9)
tooth = mat('tooth', (0.72, 0.60, 0.36), 0.35, bump=0.3, scale=30)
claw = mat('claw', (0.03, 0.02, 0.015), 0.35)
eye = mat('eye', (1, .9, .6), 0.3, emit=(1.0, 0.75, 0.25), strength=25)
hair = mat('hair', (0.012, 0.009, 0.008), 0.8)
cx, cy = -1.0, 14.0
O = Vector((cx, cy, 0))


def tube(points, radii, m):
    """one continuous smooth tube through the points"""
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', 1.0, 4, True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    for bp, p, r in zip(sp.bezier_points, points, radii):
        bp.co, bp.radius = p, r
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.materials.append(m)
    o = bpy.data.objects.new('tube', cu)
    sc.collection.objects.link(o)
    return o


def smooth(o):
    for poly in o.data.polygons:
        poly.use_smooth = True
    return o


def body(chains, name):
    """organic limbs from a stick skeleton: each chain is [(point, radius), ...]"""
    V, E, R, index = [], [], [], {}
    for chain in chains:
        prev = None
        for p, r in chain:
            key = tuple(round(v, 3) for v in p)
            if key not in index:
                index[key] = len(V)
                V.append(O + Vector(p))
                R.append(r)
            i = index[key]
            if prev is not None:
                E.append((prev, i))
            prev = i
    me = bpy.data.meshes.new(name)
    me.from_pydata(V, E, [])
    o = obj(me, skin)
    sk = o.modifiers.new('skin', 'SKIN')
    for i, d in enumerate(me.skin_vertices[0].data):
        d.radius = (R[i], R[i])
        d.use_root = i == 0
    o.modifiers.new('sub', 'SUBSURF').render_levels = 3
    tx = bpy.data.textures.new(name + 'n', 'CLOUDS')
    tx.noise_scale = 0.22
    dp = o.modifiers.new('disp', 'DISPLACE')
    dp.texture, dp.strength, dp.mid_level = tx, 0.07, 0.5
    return o


pelvis, waist, chest, hump, neck = (0, .1, 4.6), (0, .35, 5.5), (0, .25, 6.7), (0, .15, 7.6), (0, -.75, 8.0)
chains = [[(pelvis, .34), (waist, .16), (chest, .55), (hump, .46), (neck, .2), ((0, -1.25, 7.75), .17)]]
for sx, knee, ankle, toe in ((-1, (-1.25, -.75, 3.1), (-1.0, .25, 1.2), (-1.35, -.55, .08)), (1, (1.15, -.35, 2.9), (1.05, .9, 1.1), (1.25, .1, .08))):
    chains.append([(pelvis, .34), ((sx * .4, .1, 4.5), .2), (knee, .14), ((knee[0] * .96, knee[1] + .1, knee[2] - .25), .1), (ankle, .085), (toe, .06)])
hands = []
for sx, elbow, wrist in ((-1, (-2.15, .1, 5.0), (-2.35, -1.1, 2.3)), (1, (2.05, -.1, 5.3), (2.5, -1.5, 3.0))):
    chains.append([(hump, .46), ((sx * .85, .1, 7.35), .24), (elbow, .11), ((elbow[0] + sx * .04, elbow[1] - .2, elbow[2] - .45), .08), (wrist, .07)])
    hands.append((sx, wrist))
body(chains, 'mimic')
# knuckly spine, ribs
for p, r in ((waist, .2), ((0, .55, 6.2), .2), ((0, .75, 6.9), .22), ((0, .7, 7.5), .2), ((0, .25, 8.05), .16)):
    ico(r, O + Vector(p), skin, 3, jitter=.12)
for k in range(5):
    z, w = 6.05 + k * .26, .46 + .16 * math.sin((k + 1) / 6 * math.pi)
    for sx in (-1, 1):
        pts = [O + Vector((sx * .06, -.36, z - .1))]
        for j in range(1, 7):
            an = j / 6 * 2.2
            pts.append(O + Vector((sx * math.sin(an) * w, .1 - math.cos(an) * .50, z - .1 + j * .035)))
        tube(pts, [.025, .045, .05, .048, .042, .03, .012], skin)
# long fingers ending in claws
for sx, wrist in hands:
    W = O + Vector(wrist)
    for k in range(4):
        spread = (k - 1.5) * .2
        k1 = W + Vector((spread, -.18, -.48))
        k2 = k1 + Vector((spread * .7, -.05, -.55 - .1 * (k in (1, 2))))
        limb(W, k1, .06, .045, skin, 7)
        limb(k1, k2, .045, .032, skin, 7)
        ico(.055, k1, skin, 2)
        limb(k2, k2 + Vector((0, .14, -.36)), .034, .002, claw, 6)

# ── head: long skull, jaw hanging far too low ──
H = O + Vector((0, -1.55, 7.75))
smooth(ico(.62, H + Vector((0, .1, .42)), skin, 6, (1.0, 1.05, .92), .012))
for sx in (-1, 1):
    smooth(ico(.17, H + Vector((sx * .25, -.45, .53)), throat, 4, (1.15, .75, .75)))
    ico(.036, H + Vector((sx * .24, -.60, .52)), eye, 3)
    tube([H + Vector((sx * x, y, z)) for x, y, z in ((.03, -.60, .57), (.24, -.63, .68), (.47, -.46, .72), (.60, -.15, .62))], [.025, .06, .045, .008], skin)
    tube([H + Vector((sx * x, y, z)) for x, y, z in ((.54, -.12, .34), (.58, -.30, -.1), (.50, -.30, -.7), (.48, -.26, -1.12))], [.13, .065, .05, .09], skin)
smooth(ico(.52, H + Vector((0, -.02, -.45)), throat, 4, (1.0, .6, 1.45)))                                   # the void
up, lo = [], []
for i in range(25):
    t = i / 24 * 2 - 1
    u = H + Vector((t * .56, -.60 + .36 * t * t, .12 - .07 * t * t + .03 * math.cos(t * 9)))
    l = H + Vector((t * .50, -.56 + .34 * t * t, -1.30 + .46 * t * t))
    up.append(u)
    lo.append(l)
    if 0 < i < 24:
        ln = random.uniform(.15, .36) * (1.55 if i in (7, 17) else 1)
        limb(u + Vector((0, -.04, -.03)), u + Vector((random.uniform(-.04, .04), -.07, -ln)), .04, .002, tooth, 10)
        limb(l + Vector((0, -.04, .05)), l + Vector((random.uniform(-.04, .04), -.08, ln * .9)), .04, .002, tooth, 10)
tube(up, [.08] * 25, gum)
tube([p + Vector((0, .03, .065)) for p in up], [.055] * 25, skin)
tube(lo, [.105] * 25, gum)
tube([p + Vector((0, .05, -.09)) for p in lo], [.08] * 25, skin)
pts = [H + Vector((0, -.25, -.95))] + [H + Vector((math.sin(k * .8) * .09, -.3 - k * .085, -.9 - (k * .14) ** 1.6)) for k in range(1, 8)]
tube(pts, [.15, .14, .12, .105, .09, .07, .05, .012], gum)                                             # long tongue
for sx in (-1, 1):
    tube([H + Vector((sx * .05, -.66, .36)), H + Vector((sx * .10, -.66, .27))], [.022, .01], throat)
    for k in range(3):                                                                               # torn skin around the mouth
        z = -.1 - k * .34
        tube([H + Vector((sx * .57, -.34, z)), H + Vector((sx * .66, -.30, z + .10)), H + Vector((sx * .72, -.18, z + .06))], [.03, .018, .002], skin)
for k in range(9):                                                                                   # spikes over skull and spine
    a = k / 8
    base = H + Vector((0, -.1 + a * 1.5, .98 - a * a * .9))
    limb(base, base + Vector((0, .22, .5 - .2 * a)), .09, .002, claw, 7)
for i in range(150):                                                                                 # thin wet hair
    a = random.uniform(-.2, 3.34)
    p = H + Vector((math.cos(a) * random.uniform(.3, .58), .1 + math.sin(a) * .5, .75 + random.uniform(-.1, .25)))
    q = p + Vector((math.cos(a) * random.uniform(.15, .45), random.uniform(-.1, .2), -random.uniform(.8, 2.4)))
    limb(p, q, .012, .002, hair, 4)
# cold rim + eye spill so the face reads
for loc, col, power in ((H + Vector((0, -1.8, -.9)), (1.0, .55, .3), 70), (H + Vector((-2.5, .5, 1.2)), (.35, .45, 1.0), 220)):
    L = bpy.data.lights.new('fx', 'POINT')
    L.energy, L.color, L.shadow_soft_size = power, col, .4
    o = bpy.data.objects.new('fx', L)
    sc.collection.objects.link(o)
    o.location = loc

# ── light + camera ──
sun = bpy.data.lights.new('sun', 'SUN')
sun.energy, sun.color, sun.angle = 3.2, (1.0, 0.55, 0.28), 0.05
s = bpy.data.objects.new('sun', sun)
sc.collection.objects.link(s)
s.rotation_euler = (math.radians(72), 0, math.radians(-48))
cam = bpy.data.cameras.new('cam')
cam.lens = 30
cam.sensor_fit, cam.sensor_height = 'VERTICAL', 36
c = bpy.data.objects.new('cam', cam)
sc.collection.objects.link(c)
CLOSE = len(sys.argv) > 3 and sys.argv[3] == 'close'
c.location = (0.9, 7.2, 6.4) if CLOSE else (0.4, -3.2, 2.0)
aim = Vector((-1.0, 12.4, 7.5)) if CLOSE else Vector((0.0, 14, 5.2))
if CLOSE:
    cam.lens = 55
c.rotation_euler = (aim - c.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = c

r = sc.render
r.engine = 'CYCLES'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
r.resolution_x, r.resolution_y = 576, 1024
r.threads_mode = 'AUTO'
sc.view_settings.view_transform = 'Standard'
r.filepath = OUT
t0 = time.time()
bpy.ops.render.render(write_still=True)
print(f'RENDER_SECONDS {time.time() - t0:.1f}')
