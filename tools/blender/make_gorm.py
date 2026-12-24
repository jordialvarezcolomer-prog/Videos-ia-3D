"""
Sculpts Gorm (original ogre design) in Blender and exports him for the three.js rig.

    python3 tools/blender/make_gorm.py            # needs the `bpy` module (pip install bpy)

Every part is built from overlapping primitives, fused with a voxel remesh into one smooth skin, displaced with
wrinkle/wart detail, painted per vertex (skin mottling, cloth, leather) and ambient-occlusion baked by ray casting
against the whole body. Output: src/assets/gorm_mesh.js (quantised base64, decoded synchronously by the browser).
Coordinates are written straight in three.js axes (y up, +z = his front); Blender is only the mesher.
"""
import base64, math, os, random, struct
import bpy, bmesh
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
random.seed(7)

# ── colours (sRGB 0..1) and material ids: 0 skin, 1 cloth, 2 leather ──
SKIN, SKIN_D, SKIN_L, LIP = (0.60, 0.79, 0.33), (0.50, 0.69, 0.27), (0.72, 0.87, 0.44), (0.60, 0.64, 0.30)
TUNIC, VEST, PANTS, BOOT, SOLE, CUFF = (0.66, 0.38, 0.60), (0.62, 0.36, 0.18), (0.56, 0.42, 0.27), (0.45, 0.28, 0.14), (0.20, 0.13, 0.08), (0.48, 0.29, 0.14)

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def ellipsoid(bm, c, r, seg=40, ring=28, rot=None):
    m = Matrix.Translation(c) @ (rot or Matrix()) @ Matrix.Diagonal((r[0], r[1], r[2], 1))
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0, matrix=m)

def capsule(bm, a, b, ra, rb=None, steps=None):
    rb = ra if rb is None else rb
    a, b = Vector(a), Vector(b)
    n = steps or max(2, int((b - a).length / (min(ra, rb) * 0.35)) + 1)
    for i in range(n + 1):
        t = i / n
        r = ra + (rb - ra) * t
        ellipsoid(bm, a.lerp(b, t), (r, r, r))

def remesh(name, build, voxel, smooth=6, target=8000):
    bm = bmesh.new()
    build(bm)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    md = ob.modifiers.new('rm', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = voxel; md.use_smooth_shade = True
    sm = ob.modifiers.new('sm', 'SMOOTH'); sm.iterations = smooth; sm.factor = 0.55
    dg = bpy.context.evaluated_depsgraph_get()
    m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear(); ob.data = m2
    n = len(m2.vertices)
    if n > target:
        dc = ob.modifiers.new('dc', 'DECIMATE'); dc.ratio = target / n
        dg = bpy.context.evaluated_depsgraph_get()
        m3 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        ob.modifiers.clear(); ob.data = m3
    return ob

def triangulate(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update(); bm.to_mesh(ob.data); bm.free(); ob.data.update()

def displace(ob, fn):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
    moves = [(v, fn(v.co.copy(), v.normal.copy())) for v in bm.verts]
    for v, d in moves:
        v.co += d
    bm.normal_update(); bm.to_mesh(ob.data); bm.free(); ob.data.update()

def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def skin_colour(p, base=SKIN):
    n1 = noise.noise(p * 0.55); n2 = noise.noise(p * 1.7 + Vector((9, 2, 5)))
    c = mix(base, SKIN_D, smoothstep(0.05, 0.6, n1))
    c = mix(c, SKIN_L, smoothstep(0.1, 0.65, n2) * 0.7)
    if noise.noise(p * 3.1 + Vector((3, 8, 1))) > 0.52:
        c = mix(c, SKIN_D, 0.75)          # freckles
    return c

def cloth_colour(p, base):
    n = noise.noise(p * 0.45)
    c = mix(base, (base[0] * 0.72, base[1] * 0.72, base[2] * 0.72), smoothstep(-0.1, 0.55, n))
    return mix(c, (min(1, base[0] * 1.18), min(1, base[1] * 1.18), min(1, base[2] * 1.18)), smoothstep(0.1, 0.6, noise.noise(p * 1.3)) * 0.6)

def wrinkles(amp, freq):
    def fn(p, n):
        r = noise.noise(p * freq) * amp + noise.noise(p * freq * 3.2 + Vector((5, 5, 5))) * amp * 0.35
        return n * r
    return fn

# ───────────────────────────── parts (each in its pivot's local space) ─────────────────────────────
def part_head():
    # pivot = top of the neck; the head is centred at (0, 5.2, 0.6)
    C = Vector((0, 5.2, 0.6))
    def build(bm):
        ellipsoid(bm, C, (5.9, 5.35, 5.25))
        ellipsoid(bm, C + Vector((0, -2.2, 0.55)), (5.55, 3.35, 4.55))          # wide jaw
        ellipsoid(bm, C + Vector((0, -3.9, 2.2)), (3.3, 1.7, 2.5))              # chin
        for s in (-1, 1):
            ellipsoid(bm, C + Vector((s * 3.35, -1.1, 3.45)), (2.3, 1.95, 1.95))   # cheeks
            capsule(bm, C + Vector((s * 0.6, 3.0, 4.55)), C + Vector((s * 3.7, 2.75, 3.45)), 0.95, 0.75)   # brow ridge
            ellipsoid(bm, C + Vector((s * 6.05, 0.15, -0.3)), (0.75, 1.75, 1.45), rot=Matrix.Rotation(-s * 0.25, 4, 'Z'))   # ears
        ellipsoid(bm, C + Vector((0, 1.4, -0.6)), (5.6, 4.6, 5.2))
        capsule(bm, (0, -1.4, -0.2), (0, 2.2, 0.2), 3.55)                        # neck
        lo = [(-2.35, -2.6, 4.6), (-1.35, -3.45, 5.1), (0, -3.8, 5.3), (1.35, -3.45, 5.1), (2.35, -2.6, 4.6)]
        for a, b in zip(lo, lo[1:]): capsule(bm, C + Vector(a), C + Vector(b), 0.52)
    ob = remesh('head', build, 0.13, 7, 24000)
    sockets = [C + Vector((s * 2.15, 1.35, 4.9)) for s in (-1, 1)]
    mouth = C + Vector((0, -3.1, 5.0))
    def sculpt(p, n):
        d = Vector((0, 0, 0))
        for s in sockets:                                       # eye sockets
            r = (p - s).length
            if r < 1.75: d += -n * (1.0 * (1 - smoothstep(0.5, 1.75, r)))
        q = p - mouth
        r = math.sqrt((q.x / 2.6) ** 2 + ((q.y - 0.13 * q.x * q.x) / 0.8) ** 2 + (q.z / 2.0) ** 2)
        if r < 1: d += -n * (0.55 * (1 - smoothstep(0.35, 1, r)))    # mouth trough
        for s in (-1, 1):                                       # smile folds
            c = C + Vector((s * 2.5, -2.3, 4.6))
            line = abs((p - c).length - 1.55)
            if line < 0.4 and (p.x - c.x) * s < 0.6 and p.z > 3: d += -n * 0.16 * (1 - line / 0.4)
        for y in (3.95, 4.65):                                  # forehead creases
            yy = C.y + y - 0.11 * (p.x ** 2) * 0.35
            if p.z > 2.5 and abs(p.x) < 3.2 and abs(p.y - yy) < 0.28: d += -n * 0.1 * (1 - abs(p.y - yy) / 0.28)
        ear = min((p - (C + Vector((s * 6.55, 0.15, 0.1)))).length for s in (-1, 1))
        if ear < 1.1: d += -n * 0.45 * (1 - smoothstep(0.2, 1.1, ear))
        return d
    displace(ob, sculpt)
    displace(ob, wrinkles(0.075, 1.5))
    warts = []
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    cand = [v.co.copy() for v in bm.verts if not (v.co.z > 4.2 and v.co.y < 8.2 and abs(v.co.x) < 3.4)]
    bm.free()
    warts = random.sample(cand, 11)
    radii = [random.uniform(0.14, 0.3) for _ in warts]
    def bumps(p, n):
        for w, r in zip(warts, radii):
            d = (p - w).length
            if d < r: return n * (r * 0.55 * math.cos(d / r * math.pi / 2))
        return Vector((0, 0, 0))
    displace(ob, bumps)
    def moss_w(p):
        q = p - C
        return smoothstep(3.55, 4.35, q.y + noise.noise(p * 0.9) * 0.55 - max(0, q.z - 1.0) * 0.55)
    displace(ob, lambda p, n: n * (moss_w(p) * (0.42 + abs(noise.noise(p * 1.55)) * 0.75)))
    def paint(p, n):
        c = skin_colour(p)
        m = moss_w(p)
        if m > 0.3:
            g = noise.noise(p * 2.3)
            return mix((0.22, 0.34, 0.10), (0.56, 0.62, 0.18), smoothstep(-0.3, 0.5, g)), 1
        q = p - mouth
        if math.sqrt((q.x / 2.7) ** 2 + ((q.y - 0.13 * q.x * q.x) / 0.75) ** 2 + (q.z / 2.0) ** 2) < 1: c = mix(c, LIP, 0.45)
        for s in (-1, 1):
            r = (p - (C + Vector((s * 3.7, -0.8, 4.9)))).length
            if r < 2.2: c = mix(c, (0.78, 0.50, 0.30), 0.45 * (1 - smoothstep(0.4, 2.2, r)))       # rosy cheeks
        for w, rr in zip(warts, radii):
            if (p - w).length < rr * 0.9: c = mix(c, SKIN_D, 0.55)
        return c, 0
    return ob, paint

def torso_prims(bm, g=0.0):
    ellipsoid(bm, (0, 3.5, 0.25), (7.1 + g, 6.1 + g, 6.45 + g))
    ellipsoid(bm, (0, 8.7, -0.1), (7.45 + g, 6.0 + g, 5.55 + g))
    ellipsoid(bm, (0, 0.2, 0.0), (6.7 + g, 3.7 + g, 5.5 + g))
    for s in (-1, 1):
        capsule(bm, (s * 3.0, 11.4, -0.2), (s * 7.0, 10.9, -0.1), 3.1 + g, 2.6 + g)
        ellipsoid(bm, (s * 3.0, 9.3, 2.6), (3.5 + g, 3.0 + g, 3.0 + g))          # chest
    ellipsoid(bm, (0, 11.0, -2.0), (5.5 + g, 3.8 + g, 3.8 + g))

def part_torso():
    def build(bm):
        torso_prims(bm)
        capsule(bm, (0, 11.5, 0.3), (0, 13.6, 0.4), 3.3)
    ob = remesh('torso', build, 0.2, 8, 17000)
    def folds(p, n):
        d = noise.noise(Vector((p.x * 0.55, p.y * 1.5, p.z * 0.55))) * 0.16
        if 1.6 < p.y < 4.0: d += math.sin(math.atan2(p.x, p.z) * 22 + noise.noise(p) * 3) * 0.09 * (1 - (p.y - 1.6) / 2.4)
        return n * d
    displace(ob, folds)
    def paint(p, n):
        if p.y > 12.6 and math.hypot(p.x, p.z - 0.35) < 4.2: return skin_colour(p), 0
        if p.z > 2 and p.y > 10.2 and abs(p.x) < (p.y - 10.2) * 0.62: return skin_colour(p), 0   # open collar
        if p.y < 0.6: return cloth_colour(p, PANTS), 1
        for (cx, cy, w, col) in ((-1.1, 3.9, 0.85, (0.86, 0.64, 0.24)), (1.0, 7.4, 0.7, (0.74, 0.30, 0.22))):
            if p.z > 3 and abs(p.x - cx) < w and abs(p.y - cy) < w:
                edge = max(abs(p.x - cx), abs(p.y - cy)) > w - 0.17
                return ((0.25, 0.16, 0.08) if edge else cloth_colour(p, col)), 1
        return cloth_colour(p, TUNIC), 1
    return ob, paint

def part_vest():
    ob = remesh('vest', lambda bm: torso_prims(bm, 0.38), 0.2, 8, 15000)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    def cut(c):
        opening = c.z > 0 and abs(c.x) < 1.7 + max(0, c.y - 5) * 0.36
        collar = c.y > 12.2 and math.hypot(c.x, c.z - 0.3) < 4.6
        return opening or collar or c.y < 1.9
    dead = [f for f in bm.faces if cut(f.calc_center_median())]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bm.normal_update()
    for _ in range(14):
        loop = {}
        for e in bm.edges:
            if len(e.link_faces) == 1:
                a, b = e.verts
                loop.setdefault(a, []).append(b); loop.setdefault(b, []).append(a)
        new = {v: v.co.lerp(sum((o.co for o in nb), Vector()) / len(nb), 0.6) for v, nb in loop.items()}
        for v, c in new.items(): v.co = c
    edge = {v for e in bm.edges if len(e.link_faces) == 1 for v in e.verts}
    rim = [v.co.copy() for v in edge]
    bm.to_mesh(ob.data); bm.free()
    md = ob.modifiers.new('so', 'SOLIDIFY'); md.thickness = -0.22
    dg = bpy.context.evaluated_depsgraph_get()
    m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = m2
    displace(ob, lambda p, n: n * (noise.noise(p * 1.1) * 0.07))
    def paint(p, n):
        c = cloth_colour(p, VEST)
        d = min((p - r).length for r in rim[::2])
        if d < 0.38: c = (c[0] * 0.62, c[1] * 0.62, c[2] * 0.62)        # leather binding on the edges
        return c, 2
    return ob, paint

def part_leg(s):
    def build(bm):
        capsule(bm, (0, 0.4, 0), (0, -5.3, 0.35), 3.0, 2.55)
        capsule(bm, (0, -5.3, 0.35), (0, -9.4, 0), 2.45, 2.15)
        capsule(bm, (0, -7.9, 0), (0, -10.3, 0.1), 2.7, 2.65)                 # boot shaft
        capsule(bm, (0, -10.6, -0.2), (0, -10.8, 2.5), 2.35, 2.2)              # foot
        ellipsoid(bm, (0, -7.7, 0.05), (2.95, 0.55, 2.95))                     # boot cuff
    ob = remesh('leg%d' % s, build, 0.17, 5, 7000)
    displace(ob, lambda p, n: n * (noise.noise(Vector((p.x * 0.8, p.y * 1.9, p.z * 0.8))) * 0.14))
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for v in bm.verts:
        if v.co.y < -12.0: v.co.y = -12.0
    bm.to_mesh(ob.data); bm.free()
    def paint(p, n):
        if p.y < -11.55: return SOLE, 2
        if p.y < -7.55: return cloth_colour(p, BOOT), 2
        return cloth_colour(p, PANTS), 1
    return ob, paint

def part_upper(s):
    def build(bm):
        ellipsoid(bm, (0, -0.2, 0), (2.75, 2.75, 2.75))
        capsule(bm, (0, -0.4, 0), (0, -5.6, 0), 2.45, 1.95)
    ob = remesh('upper%d' % s, build, 0.15, 5, 4200)
    displace(ob, lambda p, n: n * (noise.noise(Vector((p.x, p.y * 2.3, p.z))) * 0.13))
    def paint(p, n):
        if p.y < -4.9: return cloth_colour(p, VEST), 2
        return cloth_colour(p, TUNIC), 1
    return ob, paint

def part_fore(s):
    def build(bm):
        capsule(bm, (0, 0.2, 0), (0, -2.0, 0), 2.0, 2.25)
        capsule(bm, (0, -2.0, 0), (0, -4.8, 0), 2.25, 1.55)
        ellipsoid(bm, (0, -6.0, 0.05), (2.15, 2.0, 1.4))                       # palm
        for f, x in enumerate((0.15, 1.35)):                                   # two resting fingers (the index is separate)
            xx = s * (x - 0.2)
            capsule(bm, (xx, -6.8, 0.15), (xx * 1.08, -8.5, 0.45), 0.66, 0.56)
            capsule(bm, (xx * 1.08, -8.5, 0.45), (xx * 1.1, -9.4, 1.15), 0.56, 0.48)
        capsule(bm, (s * 1.5, -5.2, 0.4), (s * 2.55, -6.6, 1.1), 0.82, 0.6)    # thumb
    ob = remesh('fore%d' % s, build, 0.11, 4, 8000)
    displace(ob, wrinkles(0.05, 2.0))
    def paint(p, n):
        if -4.6 < p.y < -3.4: return cloth_colour(p, CUFF), 2
        c = skin_colour(p)
        if p.y < -9.0 and p.z > 0.9: c = mix(c, (0.72, 0.70, 0.45), 0.8)       # nails
        return c, 0
    return ob, paint

def part_index(s):
    # pivot at the knuckle
    def build(bm):
        capsule(bm, (0, 0.2, 0), (0, -1.7, 0.2), 0.7, 0.58)
        capsule(bm, (0, -1.7, 0.2), (0, -2.9, 0.55), 0.58, 0.48)
    ob = remesh('index%d' % s, build, 0.09, 3, 900)
    def paint(p, n):
        c = skin_colour(p + Vector((s * -1.3, -7, 0)))
        if p.y < -2.6 and p.z > 0.6: c = mix(c, (0.72, 0.70, 0.45), 0.8)
        return c, 0
    return ob, paint

def part_nose():
    def build(bm):
        ellipsoid(bm, (0, 0.05, 0.4), (1.9, 1.7, 1.75))
        capsule(bm, (0, 1.7, -0.5), (0, 0.3, 0.3), 0.85, 1.3)
        for s in (-1, 1): ellipsoid(bm, (s * 1.45, -0.35, -0.05), (1.0, 0.95, 0.95))
    ob = remesh('nose', build, 0.09, 6, 4500)
    holes = [Vector((s * 0.78, -1.62, 0.35)) for s in (-1, 1)]
    def carve(p, n):
        for h in holes:
            r = (p - h).length
            if r < 0.72: return -n * (0.6 * (1 - smoothstep(0.2, 0.72, r)))
        return Vector((0, 0, 0))
    displace(ob, carve)
    displace(ob, wrinkles(0.03, 3.5))
    def paint(p, n):
        c = skin_colour(p * 1.4 + Vector((0, 5, 5)))
        if min((p - h).length for h in holes) < 0.55: c = (0.14, 0.20, 0.08)
        return c, 0
    return ob, paint

# ───────────────────────────── bake + export ─────────────────────────────
def hemi_dirs(n):
    out = []
    for i in range(n):
        u = (i + 0.5) / n; r = math.sqrt(u); a = i * 2.399963
        out.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u))))
    return out

def main():
    clear()
    parts = {'head': part_head(), 'torso': part_torso(), 'vest': part_vest()}
    for i, s in enumerate((-1, 1)):
        parts['leg%d' % i] = part_leg(s); parts['upper%d' % i] = part_upper(s); parts['fore%d' % i] = part_fore(s); parts['index%d' % i] = part_index(s)
    parts['nose'] = part_nose()
    for ob, _ in parts.values():
        triangulate(ob)
    # where each pivot sits in the rest pose (hips at y = 12)
    C = Vector((0, 5.2, 0.6))
    pivot = {'torso': Vector((0, 12, 0)), 'vest': Vector((0, 12, 0)), 'head': Vector((0, 25, 0.4))}
    pivot['nose'] = pivot['head'] + C + Vector((0, -0.25, 5.45))
    for i, s in enumerate((-1, 1)):
        pivot['leg%d' % i] = Vector((s * 3.4, 12, 0)); pivot['upper%d' % i] = Vector((s * 8.3, 22.8, 0))
        pivot['fore%d' % i] = Vector((s * 8.3, 17.2, 0)); pivot['index%d' % i] = pivot['fore%d' % i] + Vector((s * -1.3, -6.8, 0.15))
    V, F = [], []
    for name, (ob, _) in parts.items():
        base = len(V)
        V += [v.co + pivot[name] for v in ob.data.vertices]
        F += [[base + i for i in p.vertices] for p in ob.data.polygons]
    bvh = BVHTree.FromPolygons(V, F)
    dirs = hemi_dirs(28)
    chunks, total = [], 0
    for name, (ob, paint) in parts.items():
        me = ob.data
        nv = len(me.vertices); total += nv
        normals = [v.normal.copy() for v in me.vertices]
        pos = bytearray(); nrm = bytearray(); col = bytearray()
        for v, n in zip(me.vertices, normals):
            p = v.co
            c, mat = paint(p, n)
            w = p + pivot[name]
            t = Vector((1, 0, 0)) if abs(n.x) < 0.8 else Vector((0, 1, 0))
            t = (t - n * t.dot(n)).normalized(); b = n.cross(t)
            occ = 0.0
            for d in dirs:
                ray = t * d.x + b * d.y + n * d.z
                hit = bvh.ray_cast(w + n * 0.06, ray, 4.5)
                if hit[0] is not None: occ += 1 - (hit[3] / 4.5) * 0.65
            ao = max(0.55, 1 - occ / len(dirs) * 0.72)
            tint = (ao, ao ** 1.04, ao ** 1.12)          # occlusion warms slightly
            pos += struct.pack('<3h', *[max(-32767, min(32767, round(p[i] * 1500))) for i in range(3)])
            nrm += struct.pack('<3b', *[round(max(-1, min(1, n[i])) * 127) for i in range(3)])
            col += bytes([round(max(0, min(1, c[0] * tint[0])) * 255), round(max(0, min(1, c[1] * tint[1])) * 255), round(max(0, min(1, c[2] * tint[2])) * 255), mat])
        idx = [i for p in me.polygons for i in p.vertices]
        ib = struct.pack('<%d%s' % (len(idx), 'H' if nv < 65536 else 'I'), *idx)
        b64 = lambda x: base64.b64encode(bytes(x)).decode()
        chunks.append("  %s: { n: %d, wide: %s, pos: '%s', nrm: '%s', col: '%s', idx: '%s' }" % (name, nv, 'true' if nv >= 65536 else 'false', b64(pos), b64(nrm), b64(col), b64(ib)))
        print(name, nv, len(idx) // 3)
    out = os.path.join(ROOT, 'src', 'assets'); os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, 'gorm_mesh.js'), 'w') as f:
        f.write('// generated by tools/blender/make_gorm.py — do not edit\nexport const GORM_MESH = {\n' + ',\n'.join(chunks) + ',\n};\n')
    print('total vertices', total, os.path.getsize(os.path.join(out, 'gorm_mesh.js')) // 1024, 'KiB')

main()
