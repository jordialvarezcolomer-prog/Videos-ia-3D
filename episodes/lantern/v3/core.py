"""Engine layer for 'Big Mouth' v2 (Blender EEVEE): materials, painted textures, meshes, camera, easing.
Geometry is written in the parent's LOCAL coordinates (joint = origin)."""
import math, random
from contextlib import contextmanager
import numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFilter

V = Vector
TAU = math.tau
STACK, CACHE, MESHES = [], {}, {}
sc = None


def reset(seed=1):
    global sc
    random.seed(seed)
    np.random.seed(seed)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    STACK.clear()
    CACHE.clear()
    MESHES.clear()


# ───────────── easing ─────────────
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def smooth(u):
    u = clamp(u)
    return u * u * u * (u * (u * 6 - 15) + 10)


def seg(t, a, b):
    """0 before a, smooth 0→1 between a and b, 1 after"""
    return smooth((t - a) / (b - a))


def back(u, s=1.7):
    """ease-out with overshoot"""
    u = clamp(u) - 1
    return u * u * ((s + 1) * u + s) + 1


def pulse(t, t0, width):
    return math.exp(-((t - t0) / width) ** 2)


def lerp(a, b, u):
    if isinstance(a, (tuple, list)):
        return tuple(x + (y - x) * u for x, y in zip(a, b))
    return a + (b - a) * u


def track(t, keys):
    """monotone cubic through [(time, value), ...]; values may be tuples"""
    if t <= keys[0][0]:
        return keys[0][1]
    if t >= keys[-1][0]:
        return keys[-1][1]
    i = next(k for k in range(1, len(keys)) if t < keys[k][0]) - 1

    def one(c):
        xs = [k[0] for k in keys]
        ys = [k[1] if c is None else k[1][c] for k in keys]
        d = [(ys[j + 1] - ys[j]) / (xs[j + 1] - xs[j]) for j in range(len(xs) - 1)]
        m = [0.0] * len(xs)
        for j in range(1, len(xs) - 1):
            if d[j - 1] * d[j] > 0:
                m[j] = 2 / (1 / d[j - 1] + 1 / d[j])
        h = xs[i + 1] - xs[i]
        s = (t - xs[i]) / h
        return ((2 * s**3 - 3 * s**2 + 1) * ys[i] + (s**3 - 2 * s**2 + s) * h * m[i]
                + (-2 * s**3 + 3 * s**2) * ys[i + 1] + (s**3 - s**2) * h * m[i + 1])

    if isinstance(keys[0][1], (tuple, list)):
        return tuple(one(c) for c in range(len(keys[0][1])))
    return one(None)


# ───────────── colour & textures ─────────────
def rgb(h):
    """'#rrggbb' → sRGB floats"""
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def lin(h):
    c = rgb(h) if isinstance(h, str) else h
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def image(name, arr):
    """numpy HxWx3/4 float (sRGB, top row first) → bpy image"""
    h, w = arr.shape[:2]
    if arr.shape[2] == 3:
        arr = np.dstack([arr, np.ones((h, w))])
    img = bpy.data.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set(np.ascontiguousarray(arr[::-1], dtype=np.float32).ravel())
    img.pack()
    return img


def pil_image(name, im):
    return image(name, np.asarray(im.convert('RGBA'), dtype=np.float32) / 255)


def fbm(w, h, cells=4, octaves=5, seed=0, gain=0.55):
    """tileable value noise in 0..1"""
    rng = np.random.default_rng(seed)
    out, amp, tot = np.zeros((h, w)), 1.0, 0.0
    for o in range(octaves):
        n = cells * 2**o
        g = rng.random((n, n))
        ys = np.arange(h) / h * n
        xs = np.arange(w) / w * n
        y0, x0 = ys.astype(int), xs.astype(int)
        fy, fx = ys - y0, xs - x0
        fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        y1, x1 = (y0 + 1) % n, (x0 + 1) % n
        a = g[y0][:, x0] * (1 - fx) + g[y0][:, x1] * fx
        b = g[y1][:, x0] * (1 - fx) + g[y1][:, x1] * fx
        out += amp * (a * (1 - fy[:, None]) + b * fy[:, None])
        tot += amp
        amp *= gain
    return out / tot


def tex_noise(name, c1, c2, c3=None, cells=4, size=512, seed=3, speck=0.0):
    """mottled ground / plaster / bark texture between 2-3 colours"""
    if 'tex:' + name in CACHE:
        return CACHE['tex:' + name]
    n = fbm(size, size, cells, 6, seed)
    n = np.clip((n - 0.5) * 2.2 + 0.5, 0, 1)[..., None]
    a = np.array(rgb(c1)) * (1 - n) + np.array(rgb(c2)) * n
    if c3:
        m = np.clip((fbm(size, size, cells * 3, 4, seed + 9) - 0.55) * 5, 0, 1)[..., None]
        a = a * (1 - m) + np.array(rgb(c3)) * m
    if speck:
        a = a + (np.random.default_rng(seed).random((size, size))[..., None] - 0.5) * speck
    CACHE['tex:' + name] = image(name, np.clip(a, 0, 1))
    return CACHE['tex:' + name]


def tex_wood(name, base, dark, planks=0, size=512, seed=5):
    if 'tex:' + name in CACHE:
        return CACHE['tex:' + name]
    n = fbm(size, size, 6, 5, seed)
    x = np.arange(size)[None, :] / size
    grain = 0.5 + 0.5 * np.sin((x * 26 + n * 7) * TAU / 2)
    t = np.clip(grain * 0.6 + (n - 0.5) * 1.4, 0, 1)[..., None]
    a = np.array(rgb(base)) * (1 - t) + np.array(rgb(dark)) * t
    if planks:
        px = (np.arange(size) * planks / size) % 1
        a[:, px < 0.04] *= 0.45
        tone = 0.88 + 0.24 * np.random.default_rng(seed).random(planks)
        a *= tone[(np.arange(size) * planks // size)][None, :, None]
    CACHE['tex:' + name] = image(name, np.clip(a, 0, 1))
    return CACHE['tex:' + name]


# ───────────── materials ─────────────
def mat(name, color=(.8, .8, .8), rough=0.75, tex=None, tile=1.0, emit=None, strength=0.0, metal=0.0,
        alpha=False, bump=0.0, spec=0.3, coords='box'):
    """color: '#hex' or sRGB tuple. tex: bpy image, triplanar by object space (coords='box') or by UV."""
    if name in CACHE:
        return CACHE[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(emit), 1)
        b.inputs['Emission Strength'].default_value = strength
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = tex
        t.name = 'TEX'
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.name = 'MAP'
        if coords == 'box':
            t.projection, t.projection_blend = 'BOX', 0.2
            mp.inputs['Scale'].default_value = (tile,) * 3
            nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        else:
            mp.inputs['Scale'].default_value = (tile,) * 3
            nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
        nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha:
            t.extension = 'CLIP'
            nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
            m.surface_render_method = 'BLENDED'
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 14
        n.inputs['Detail'].default_value = 6
        tc2 = nt.nodes.new('ShaderNodeTexCoord')
        nt.links.new(tc2.outputs['Object'], n.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = 0.1
        nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    CACHE[name] = m
    return m


def C(color, rough=0.75, **kw):
    return mat(f'c{color}_{rough}_{sorted(kw.items())}', color, rough, **kw)


def glow(color, strength=4.0):
    return mat(f'glow{color}{strength}', color, 1.0, emit=color, strength=strength)


def flat(name, img, strength=1.0):
    """unlit alpha billboard material (sky props, halos)"""
    if name in CACHE:
        return CACHE[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image, t.extension = img, 'CLIP'
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = strength
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(t.outputs['Color'], e.inputs['Color'])
    nt.links.new(t.outputs['Alpha'], mx.inputs['Fac'])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(e.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    m.surface_render_method = 'BLENDED'
    CACHE[name] = m
    return m


# ───────────── objects ─────────────
def link(o):
    sc.collection.objects.link(o)
    if STACK:
        o.parent = STACK[-1]
    return o


def empty(loc=(0, 0, 0), rot=(0, 0, 0), name='e'):
    e = bpy.data.objects.new(name, None)
    e.location, e.rotation_euler = loc, rot
    return link(e)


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
    return link(o)


def shade_smooth(me):
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))


def box(size, loc, m, rot=(0, 0, 0), bevel=0.02, seg_=2):
    """rounded box; identical boxes share one mesh"""
    size = tuple(round(s, 4) for s in size)
    bevel = min(bevel, min(size) * 0.45)
    key = ('box', size, round(bevel, 4), seg_, m.name)
    me = MESHES.get(key)
    if not me:
        me = bpy.data.meshes.new('box')
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=bevel, segments=seg_, profile=0.5,
                            affect='EDGES', clamp_overlap=True)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(m)
        if bevel > 0 and seg_ > 1:
            shade_smooth(me)
            me.set_sharp_from_angle(angle=math.radians(50))
        MESHES[key] = me
    return obj(me, None, loc, rot)


def mesh(verts, faces, m, loc=(0, 0, 0), uvs=None, smooth_=False, name='mesh'):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs:
        layer = me.uv_layers.new()
        i = 0
        for f in faces:
            for v in f:
                layer.data[i].uv = uvs[v]
                i += 1
    me.materials.append(m)
    if smooth_:
        shade_smooth(me)
    return obj(me, None, loc)


def plane(w, h, loc, m, rot=(0, 0, 0)):
    """vertical card facing -Y with 0..1 UVs"""
    o = mesh([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], m,
             loc, [(0, 0), (1, 0), (1, 1), (0, 1)])
    o.rotation_euler = rot
    return o


def cyl(a, b, r1, r2, m, sides=10, cap=True):
    a, b = V(a), V(b)
    d = b - a
    length = d.length
    key = ('cyl', round(length, 3), round(r1, 3), round(r2, 3), sides, cap, m.name)
    me = MESHES.get(key)
    if not me:
        me = bpy.data.meshes.new('cyl')
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=cap, segments=sides, radius1=r1, radius2=r2, depth=length)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(m)
        shade_smooth(me)
        me.set_sharp_from_angle(angle=math.radians(45))
        MESHES[key] = me
    o = obj(me, None, (a + b) / 2)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = V((0, 0, 1)).rotation_difference(d.normalized())
    return o


def ico(r, loc, m, sub=2, scale=(1, 1, 1), jitter=0.0, smooth_=False):
    key = ('ico', sub, m.name, smooth_, jitter > 0 and random.randrange(5) or 0, jitter)
    me = MESHES.get(key)
    if not me:
        me = bpy.data.meshes.new('ico')
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        for v in bm.verts:
            v.co *= 1 + random.uniform(-jitter, jitter)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(m)
        if smooth_:
            shade_smooth(me)
        MESHES[key] = me
    return obj(me, None, loc, scale=(r * scale[0], r * scale[1], r * scale[2]))


def tube(points, radii, m, res=3, name='tube'):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', 1.0, res, True
    cu.resolution_u = 8
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * len(points)
    for bp, p, r in zip(sp.bezier_points, points, radii):
        bp.co, bp.radius = p, r
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.materials.append(m)
    return link(bpy.data.objects.new(name, cu))


def light(kind, loc, color, energy, size=0.3, rot=(0, 0, 0), shadow=True):
    L = bpy.data.lights.new('l', kind)
    L.energy, L.color = energy, lin(color)
    L.use_shadow = shadow
    if kind == 'SUN':
        L.angle = size
    elif kind == 'AREA':
        L.size = size
    else:
        L.shadow_soft_size = size
    o = bpy.data.objects.new('l', L)
    o.location, o.rotation_euler = loc, rot
    return link(o)


# ───────────── camera / render ─────────────
def camera(lens=30):
    cam = bpy.data.cameras.new('cam')
    cam.lens, cam.sensor_fit, cam.sensor_height = lens, 'VERTICAL', 36
    cam.clip_end = 2000
    c = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(c)
    sc.camera = c
    c.rotation_mode = 'QUATERNION'
    return c


def aim(c, pos, target, roll=0.0, t=None, shake=0.006, lens=None):
    """look-at with a tiny organic handheld drift when t is given"""
    pos, target = V(pos), V(target)
    if t is not None and shake:
        d = (target - pos).length
        target = target + V((math.sin(t * 1.7) + 0.5 * math.sin(t * 3.9 + 1), 0,
                             math.sin(t * 2.3 + 2) + 0.4 * math.sin(t * 4.7))) * shake * d * 0.5
    c.location = pos
    q = (target - pos).to_track_quat('-Z', 'Y')
    c.rotation_quaternion = q @ Matrix.Rotation(roll, 4, 'Z').to_quaternion()
    if lens:
        c.data.lens = lens


def setup_render(width, height, samples=8):
    r = sc.render
    r.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = samples
    sc.eevee.shadow_pool_size = '512'
    r.resolution_x, r.resolution_y = width, height
    sc.view_settings.view_transform = 'Standard'
    r.image_settings.file_format = 'JPEG'
    r.image_settings.quality = 95


# ───────────── baking ─────────────
def live(o):
    """mark an object (and its children) as animated so bake() leaves it alone"""
    o['live'] = 1
    return o


def bake(shadow_far=34.0):
    """join static meshes that share a material: thousands of draw calls become a few dozen"""
    bpy.context.view_layer.update()
    groups = {}
    for o in sc.collection.objects:
        if o.type != 'MESH' or not o.data.materials or o.modifiers:
            continue
        if o.data.name.startswith(('patch', 'turf', 'frond', 'inst')):
            continue
        m = o.data.materials[0]
        if m.surface_render_method == 'BLENDED' or len(o.data.materials) > 1 or o.data.uv_layers:
            continue
        p, moving = o, False
        while p:
            moving = moving or 'live' in p
            p = p.parent
        if not moving:
            x, y, _ = o.matrix_world.translation
            far = y > shadow_far or (o.dimensions.x > 100)
            if far:
                o.visible_shadow = False
            groups.setdefault((m.name, o.visible_shadow, int(x // 14), int(y // 18) if y < 54 else 99), []).append(o)
    data, dead = {}, []

    def arrays(me):
        if me.name not in data:
            co = np.empty(len(me.vertices) * 3, np.float32)
            me.vertices.foreach_get('co', co)
            loops = np.empty(len(me.loops), np.int32)
            me.loops.foreach_get('vertex_index', loops)
            starts = np.empty(len(me.polygons), np.int32)
            me.polygons.foreach_get('loop_start', starts)
            smooth_ = np.empty(len(me.polygons), bool)
            me.polygons.foreach_get('use_smooth', smooth_)
            data[me.name] = (co.reshape(-1, 3), loops, starts, smooth_)
        return data[me.name]

    for (mname, shadow, *_), objs in groups.items():
        if len(objs) < 2:
            continue
        cos, lps, sts, sms = [], [], [], []
        nv = nl = 0
        for o in objs:
            co, loops, starts, sm = arrays(o.data)
            M = np.array(o.matrix_world, np.float32)
            cos.append(co @ M[:3, :3].T + M[:3, 3])
            lps.append(loops + nv)
            sts.append(starts + nl)
            sms.append(sm)
            nv += len(co)
            nl += len(loops)
        me = bpy.data.meshes.new('baked')
        me.vertices.add(nv)
        me.loops.add(nl)
        me.polygons.add(sum(len(x) for x in sts))
        me.vertices.foreach_set('co', np.concatenate(cos).ravel())
        me.loops.foreach_set('vertex_index', np.concatenate(lps))
        me.polygons.foreach_set('loop_start', np.concatenate(sts))
        me.polygons.foreach_set('use_smooth', np.concatenate(sms))
        me.materials.append(bpy.data.materials[mname])
        me.update(calc_edges=True)
        me.set_sharp_from_angle(angle=math.radians(50))
        o = bpy.data.objects.new('baked', me)
        o.visible_shadow = shadow
        sc.collection.objects.link(o)
        dead += objs
    bpy.data.batch_remove(dead)
