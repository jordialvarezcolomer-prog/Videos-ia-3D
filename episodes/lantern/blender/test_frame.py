"""Look-dev frame for The Lantern Walker: sky, one small cloud, tall grass, a village house and the creature.
usage: python3 test_frame.py OUT.png [samples]"""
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

# ── the Lantern Walker ──
bark = mat('bark', (0.055, 0.038, 0.027), 0.9, bump=1.0, scale=7)
cloth = mat('cloth', (0.045, 0.04, 0.055), 1.0, bump=0.9, scale=12)
brass = mat('brass', (0.30, 0.17, 0.04), 0.35)
brass.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1.0
flame = mat('flame', (1, .7, .3), 0.3, emit=(1.0, 0.52, 0.12), strength=14)
cx, cy = -2.6, 17.0
# stilt legs, mid-stride
for hip, knee, ankle in (((-.45, 0, 5.6), (-1.15, -.6, 3.0), (-1.5, -.9, 0)), ((.45, 0, 5.6), (.85, .3, 2.9), (.75, .9, 0))):
    H, K, A = (Vector((cx, cy, 0)) + Vector(p) for p in (hip, knee, ankle))
    limb(H, K, .27, .17, bark)
    limb(K, A, .17, .09, bark)
    ico(.24, K, bark, 3, jitter=.15)
    for t in (-.3, 0, .3):
        limb(A + Vector((0, 0, .1)), A + Vector((t, -.55, .02)), .08, .02, bark, 6)
# torso, tattered cloak
ico(1.0, (cx, cy, 6.6), cloth, 5, (.85, .7, 1.45), .05)
for i in range(46):
    a = i / 46 * 6.283
    top = Vector((cx + math.cos(a) * .72, cy + math.sin(a) * .6, 6.4 + random.uniform(-.2, .4)))
    bot = Vector((cx + math.cos(a) * 1.15, cy + math.sin(a) * .95, random.uniform(3.6, 5.2)))
    limb(top, bot, .14, .012, cloth, 5)
# arms: one holding the hooked pole
for sx, elbow, hand in ((-1, (-1.9, -.3, 6.0), (-2.1, -.9, 4.6)), (1, (1.75, -.2, 6.3), (2.2, -1.0, 6.0))):
    S, E, Hd = Vector((cx + sx * .7, cy, 7.5)), Vector((cx, cy, 0)) + Vector(elbow), Vector((cx, cy, 0)) + Vector(hand)
    limb(S, E, .2, .13, bark)
    limb(E, Hd, .13, .08, bark)
    for k in range(4):
        limb(Hd, Hd + Vector((-.22 + k * .15, -.18, -.55 - (k % 2) * .15)), .055, .01, bark, 5)
px, py = cx + 2.2, cy - 1.05
limb((px + .1, py, 0), (px - .15, py, 10.6), .07, .055, wood, 8)
prev = Vector((px - .15, py, 10.6))
for k in range(1, 9):
    a = k / 8 * 4.2
    p = Vector((px - .15 + .45 - math.cos(a) * .45, py, 10.6 + math.sin(a) * .45))
    limb(prev, p, .05, .045, brass, 6)
    prev = p


def lantern(c, s, power):
    c = Vector(c)
    ico(.30 * s, c, flame, 3, (.8, .8, 1.25))
    for dz in (-.55, .55):
        box((.82 * s, .82 * s, .1 * s), c + Vector((0, 0, dz * s)), brass, bevel=.03 * s)
    for dx in (-.36, .36):
        for dy in (-.36, .36):
            box((.055 * s, .055 * s, 1.1 * s), c + Vector((dx * s, dy * s, 0)), brass, bevel=0)
    limb(c + Vector((0, 0, .6 * s)), c + Vector((0, 0, 1.0 * s)), .3 * s, .04 * s, brass, 4)
    if power:
        L = bpy.data.lights.new('l', 'POINT')
        L.energy, L.color, L.shadow_soft_size = power, (1.0, .55, .18), .3 * s
        o = bpy.data.objects.new('l', L)
        sc.collection.objects.link(o)
        o.location = c + Vector((0, -.8 * s, 0))


limb((cx, cy, 7.7), (cx, cy - .15, 8.7), .24, .17, bark)
lantern((cx, cy - .2, 9.45), 1.5, 650)
for i, (dx, dz) in enumerate(((-1.25, 7.9), (-1.5, 6.9), (-.95, 8.6), (1.2, 8.3), (1.35, 7.0), (-1.1, 5.9))):
    limb((cx + dx * .55, cy + .45, dz + .65), (cx + dx, cy + .35, dz + .25), .02, .02, wood, 5)
    lantern((cx + dx, cy + .35, dz), .45, 25)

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
c.location = (0.4, -3.2, 2.0)
c.rotation_euler = (Vector((0.0, 16, 6.0)) - c.location).to_track_quat('-Z', 'Y').to_euler()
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
