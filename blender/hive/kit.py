"""Hive kit: mesh builder + node materials for the Blender/Cycles version of the hive (docs in README.md)."""
import bpy, math
import numpy as np
from math import sin, cos, pi, hypot, atan2
from mathutils import Matrix, Vector

def hexc(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (a,)

# ───────────── node helpers ─────────────
class N:
    """tiny DSL over a node tree: every op returns an output socket"""
    def __init__(s, tree): s.t = tree
    def new(s, kind, **props):
        n = s.t.nodes.new(kind)
        for k, v in props.items(): setattr(n, k, v)
        return n
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif v is not None: sock.default_value = v
    def math(s, op, a, b=None, c=None, clamp=False):
        n = s.new('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is not None: s.put(n.inputs[i], v)
        return n.outputs[0]
    def mul(s, a, b): return s.math('MULTIPLY', a, b)
    def add(s, a, b): return s.math('ADD', a, b)
    def sub(s, a, b): return s.math('SUBTRACT', a, b)
    def step(s, a, lo, hi, smooth=True):
        n = s.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR')
        s.put(n.inputs[0], a); s.put(n.inputs[1], lo); s.put(n.inputs[2], hi); return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        s.put(n.inputs[0], f); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def sep(s, v): n = s.new('ShaderNodeSeparateXYZ'); s.put(n.inputs[0], v); return n.outputs
    def comb(s, x, y, z):
        n = s.new('ShaderNodeCombineXYZ')
        for i, v in enumerate((x, y, z)): s.put(n.inputs[i], v)
        return n.outputs[0]
    def scale(s, v, sc): n = s.new('ShaderNodeVectorMath', operation='MULTIPLY'); s.put(n.inputs[0], v); s.put(n.inputs[1], sc); return n.outputs[0]
    def noise(s, v, scale=1.0, detail=3.0, rough=0.55, dist=0.0):
        n = s.new('ShaderNodeTexNoise'); s.put(n.inputs['Vector'], v); n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        return n.outputs[0]
    def white(s, v): n = s.new('ShaderNodeTexWhiteNoise', noise_dimensions='1D'); s.put(n.inputs['W'], v); return n.outputs[0]
    def ramp(s, f, stops, mode='LINEAR'):
        n = s.new('ShaderNodeValToRGB'); r = n.color_ramp; r.interpolation = mode
        while len(r.elements) < len(stops): r.elements.new(0.5)
        for e, (p, c) in zip(r.elements, stops): e.position = p; e.color = hexc(c) if isinstance(c, str) else c
        s.put(n.inputs[0], f); return n.outputs[0]
    def pos(s): return s.new('ShaderNodeNewGeometry').outputs['Position']
    def obj(s): return s.new('ShaderNodeTexCoord').outputs['Object']
    def uv(s): return s.new('ShaderNodeTexCoord').outputs['UV']
    def bump(s, h, dist=0.1, strength=1.0):
        n = s.new('ShaderNodeBump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist; s.put(n.inputs['Height'], h); return n.outputs[0]
    def group(s, tree): n = s.new('ShaderNodeGroup'); n.node_tree = tree; return n

# global switches shared by every material (set_look changes them all at once)
def globals_group():
    g = bpy.data.node_groups.get('GLOBALS')
    if g: return g
    g = bpy.data.node_groups.new('GLOBALS', 'ShaderNodeTree'); g.interface.new_socket('Night', in_out='OUTPUT', socket_type='NodeSocketFloat'); g.interface.new_socket('Time', in_out='OUTPUT', socket_type='NodeSocketFloat')
    o = g.nodes.new('NodeGroupOutput')
    for i, k in enumerate(('NIGHT', 'TIME')): v = g.nodes.new('ShaderNodeValue'); v.name = k; g.links.new(v.outputs[0], o.inputs[i])
    return g

def haze_group():
    g = bpy.data.node_groups.get('HAZE')
    if g: return g
    g = bpy.data.node_groups.new('HAZE', 'ShaderNodeTree')
    g.interface.new_socket('Shader', in_out='INPUT', socket_type='NodeSocketShader'); g.interface.new_socket('Shader', in_out='OUTPUT', socket_type='NodeSocketShader')
    n = N(g); i = n.new('NodeGroupInput'); o = n.new('NodeGroupOutput')
    def val(name, v): x = n.new('ShaderNodeValue'); x.name = name; x.outputs[0].default_value = v; return x.outputs[0]
    def rgb(name): x = n.new('ShaderNodeRGB'); x.name = name; return x.outputs[0]
    d = n.new('ShaderNodeCameraData').outputs['View Distance']; z = n.sep(n.pos())[2]
    zf = n.step(z, val('Z0', 40), val('Z1', 105))
    dens = n.add(val('DLOW', 0.002), n.mul(zf, val('DHIGH', 0.012)))
    f = n.sub(1.0, n.math('EXPONENT', n.mul(n.mul(n.math('MAXIMUM', n.sub(d, val('NEAR', 6)), 0.0), dens), -1.0)))
    f = n.mul(f, n.new('ShaderNodeLightPath').outputs['Is Camera Ray'])
    e = n.new('ShaderNodeEmission'); n.put(e.inputs[0], n.mix(zf, rgb('CLOW'), rgb('CHIGH')))
    m = n.new('ShaderNodeMixShader'); n.put(m.inputs[0], f); g.links.new(i.outputs[0], m.inputs[1]); g.links.new(e.outputs[0], m.inputs[2]); g.links.new(m.outputs[0], o.inputs[0])
    return g

MATS = {}
def mat(name, build, rough=0.6, spec=0.25, haze=True):
    """build(n, night) → dict(color, emit=(color,strength), normal, rough, alpha, shader)"""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = N(t)
    glob = n.group(globals_group()); r = build(n, glob.outputs[0], glob.outputs[1])
    if 'shader' in r: sh = r['shader']
    else:
        b = n.new('ShaderNodeBsdfPrincipled'); n.put(b.inputs['Base Color'], r['color']); n.put(b.inputs['Roughness'], r.get('rough', rough)); n.put(b.inputs['Specular IOR Level'], spec)
        if 'normal' in r: n.put(b.inputs['Normal'], r['normal'])
        if 'emit' in r: n.put(b.inputs['Emission Color'], r['emit'][0]); n.put(b.inputs['Emission Strength'], r['emit'][1])
        if 'alpha' in r: n.put(b.inputs['Alpha'], r['alpha'])
        sh = b.outputs[0]
    o = n.new('ShaderNodeOutputMaterial')
    if haze: h = n.group(haze_group()); t.links.new(sh, h.inputs[0]); sh = h.outputs[0]
    t.links.new(sh, o.inputs['Surface']); m.cycles.emission_sampling = 'NONE'; MATS[name] = m; return m

# ───────────── mesh builder ─────────────
class M:
    def __init__(s, mats): s.v = []; s.f = []; s.m = []; s.sm = []; s.uv = []; s.mats = mats; s.n = 0; s.X = Matrix()
    def add(s, verts, faces, mi, smooth=True, uvs=None):
        k = s.n; vv = np.asarray(verts, float).reshape(-1, 3)
        if s.X != Matrix(): A = np.array(s.X); vv = vv @ A[:3, :3].T + A[:3, 3]
        s.v.append(vv); s.n += len(vv)
        for j, f in enumerate(faces):
            s.f.append(tuple(i + k for i in f)); s.m.append(mi if isinstance(mi, int) else mi[j]); s.sm.append(smooth); s.uv.append([uvs[i] for i in f] if uvs is not None else None)
        return s
    def grid(s, P, mi, smooth=True, closed=False, uv=None):
        """P[rows][cols][3]"""
        P = np.asarray(P, float); R, C = P.shape[:2]; F = []; cc = C if closed else C - 1
        for r in range(R - 1):
            for c in range(cc): d = (c + 1) % C; F.append((r * C + c, r * C + d, (r + 1) * C + d, (r + 1) * C + c))
        if callable(mi): mi = [mi(r, c) for r in range(R - 1) for c in range(cc)]
        return s.add(P.reshape(-1, 3), F, mi, smooth, None if uv is None else np.asarray(uv).reshape(-1, 2).tolist())
    def lathe(s, prof, mi, seg=24, c=(0, 0, 0), smooth=True, fn=None, tilt=None):
        P = []
        for r, z in prof:
            row = []
            for k in range(seg):
                a = 2 * pi * k / seg; rr, zz = (fn(r, z, a) if fn else (r, z)); row.append((c[0] + rr * cos(a), c[1] + rr * sin(a), c[2] + zz))
            P.append(row)
        return s.grid(P, mi, smooth, closed=True)
    def ball(s, c, r, mi, seg=16, rings=10, lo=-90, hi=90):
        r = (r, r, r) if np.isscalar(r) else r
        P = [[(c[0] + r[0] * cos(b) * cos(a), c[1] + r[1] * cos(b) * sin(a), c[2] + r[2] * sin(b)) for a in np.linspace(0, 2 * pi, seg, endpoint=False)] for b in np.radians(np.linspace(lo, hi, rings))]
        return s.grid(P, mi, True, closed=True)
    def tube(s, path, r, mi, sides=6, cap=True):
        p = np.asarray(path, float); K = len(p); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
        up = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([1.0, 0, 0]); rows = []; u = np.cross(T[0], up); u /= np.linalg.norm(u)
        for k in range(K):
            u = u - T[k] * u.dot(T[k]); u /= np.linalg.norm(u) + 1e-9; w = np.cross(T[k], u); rr = r[k] if hasattr(r, '__len__') else r
            rows.append([p[k] + rr * (cos(a) * u + sin(a) * w) for a in np.linspace(0, 2 * pi, sides, endpoint=False)])
        s.grid(rows, mi, True, closed=True)
        if cap and sides > 3:
            for row in (rows[0], rows[-1]): s.add(row, [tuple(range(sides))], mi, False)
        return s
    def box(s, c, size, mi, rot=None, b=0.0):
        """box with chamfered edges when b>0"""
        hx, hy, hz = [x / 2 for x in size]
        if b <= 0:
            V = [(sx * hx, sy * hy, sz * hz) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        else:
            V = []; F = []; idx = {}
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for sz in (-1, 1):
                        for ax, p in enumerate(((hx, hy - b, hz - b), (hx - b, hy, hz - b), (hx - b, hy - b, hz))): idx[sx, sy, sz, ax] = len(V); V.append((sx * p[0], sy * p[1], sz * p[2]))
                        F.append(tuple(idx[sx, sy, sz, a] for a in range(3)))
            q = [(-1, -1), (-1, 1), (1, 1), (1, -1)]
            for sg in (-1, 1): F += [tuple(idx[sg, i, j, 0] for i, j in q), tuple(idx[i, sg, j, 1] for i, j in q), tuple(idx[i, j, sg, 2] for i, j in q)]
            for i in (-1, 1):
                for j in (-1, 1): F += [(idx[-1, i, j, 1], idx[1, i, j, 1], idx[1, i, j, 2], idx[-1, i, j, 2]), (idx[i, -1, j, 0], idx[i, 1, j, 0], idx[i, 1, j, 2], idx[i, -1, j, 2]), (idx[i, j, -1, 0], idx[i, j, 1, 0], idx[i, j, 1, 1], idx[i, j, -1, 1])]
        V = np.asarray(V, float)
        if rot is not None: V = V @ np.array(rot.to_3x3() if hasattr(rot, 'to_3x3') else rot).T
        return s.add(V + np.asarray(c, float), F, mi, False)
    def mesh(s, name):
        me = bpy.data.meshes.new(name); V = np.concatenate(s.v); me.from_pydata(V.tolist(), [], s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', s.sm)
        if any(u is not None for u in s.uv):
            L = me.uv_layers.new(name='UV'); L.data.foreach_set('uv', [x for f, u in zip(s.f, s.uv) for p in (u or [(0, 0)] * len(f)) for x in p])
        me.update()
        import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        return me
    def obj(s, name, loc=(0, 0, 0)): return place(s.mesh(name), loc, name=name)

def place(me, loc=(0, 0, 0), rz=0.0, sc=1.0, color=None, name=None, rot=None):
    o = bpy.data.objects.new(name or me.name, me); o.location = loc; o.rotation_euler = rot or (0, 0, rz); o.scale = (sc,) * 3 if np.isscalar(sc) else sc
    if color is not None: o.color = color
    bpy.context.scene.collection.objects.link(o); return o

def facing(p, n):
    """matrix: local +X → n (outward), local Z up"""
    x = Vector(n).normalized(); y = Vector((0, 0, 1)).cross(x); y = y.normalized() if y.length > 1e-4 else Vector((0, 1, 0)); z = x.cross(y)
    m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = Vector(p); return m

# ───────────── materials ─────────────
def simple(name, col, rough=0.6, emit=0.0, night=0.0, var=0.12, spec=0.25, haze=True):
    def b(n, N_, T):
        v = n.noise(n.pos(), 1.7, 3); c = n.mix(n.mul(v, 1.0), tuple(x * (1 - var) for x in hexc(col)[:3]) + (1,), tuple(min(1, x * (1 + var)) for x in hexc(col)[:3]) + (1,)); r = {'color': c}
        if emit or night: r['emit'] = (hexc(col), n.add(emit, n.mul(N_, night)))
        return r
    return mat(name, b, rough, spec, haze)

def bark(name='bark', scale=1.0, dark='#4a2408', mid='#96561a', light='#dc9a48', uv=False):
    def b(n, N_, T):
        p = n.pos(); x, y, z = n.sep(p); a = n.math('ARCTAN2', y, x)
        if uv: a, z, _ = n.sep(n.uv())
        u = n.mul(a, 33.0); v = n.comb(u, 0.0, n.mul(z, 0.055)); warp = n.noise(n.comb(n.mul(u, .25), 0, n.mul(z, .08)), 1.0, 2)
        s1 = n.noise(n.comb(n.add(u, n.mul(warp, 3.0)), 0.0, n.mul(z, 0.05)), 0.9 * scale, 5, 0.62); s2 = n.noise(n.comb(n.add(u, n.mul(warp, 3.0)), 3.0, n.mul(z, 0.09)), 3.4 * scale, 3, 0.6)
        h = n.add(n.mul(s1, 0.68), n.mul(s2, 0.32)); big = n.noise(p, 0.07, 2)
        c = n.ramp(h, [(0.33, dark), (0.47, mid), (0.64, light)]); c = n.mix(n.mul(n.step(big, 0.5, 0.68), .5), c, hexc('#8a8a1c')) if uv else c
        nc = n.ramp(h, [(0.33, '#1c0904'), (0.48, '#55200c'), (0.66, '#93451c')]); c = n.mix(N_, c, nc)
        return {'color': c, 'normal': n.bump(h, 0.5, 0.8), 'rough': 0.85}
    return mat(name, b, 0.85, 0.1)

def moss(name='moss', bright=False):
    def b(n, N_, T):
        p = n.pos(); a = n.noise(n.scale(p, (1, 1, 0.8)), 0.16, 3, 0.6, 0.6 if not bright else 0.1); f = n.noise(p, 0.95 if not bright else 0.42, 4 if not bright else 2.5, 0.6, 0.5 if not bright else 0.0); z = n.sep(p)[2]
        g = n.ramp(f, [(0.3, '#0b2e0c'), (0.48, '#235c14'), (0.68, '#56951d')]); r = n.ramp(f, [(0.3, '#331405'), (0.52, '#7a3a0c'), (0.72, '#a85a18')])
        if bright: g = n.ramp(f, [(0.3, '#163e0e'), (0.5, '#245612'), (0.7, '#3c741a')]); r = n.ramp(f, [(0.3, '#10340c'), (0.5, '#1c4a10'), (0.7, '#2e6416')])  # the street canopy is plain dark green
        c = n.mix(n.step(n.add(a, n.mul(n.sub(f, .5), .3)), 0.46, 0.60), g, r)
        if not bright: c = n.mix(n.mul(n.step(z, 52, 26), 0.55), c, n.ramp(f, [(0.3, '#04241a'), (0.5, '#0a5030'), (0.7, '#1f8a44')]))
        nc = n.mix(n.step(a, 0.45, 0.62), n.ramp(f, [(0.3, '#03150a'), (0.52, '#0d3f12'), (0.7, '#247020')]), n.ramp(f, [(0.3, '#1c0805'), (0.7, '#4c1e0e')])); c = n.mix(N_, c, nc)
        return {'color': c, 'normal': n.bump(f, 0.35, 0.8), 'rough': 0.95}
    return mat(name, b, 0.95, 0.05)

def grass():
    def b(n, N_, T):
        f = n.noise(n.pos(), 1.3, 4); c = n.ramp(f, [(0.3, '#1c6a14'), (0.7, '#4fa524')]); return {'color': n.mix(N_, c, n.ramp(f, [(0.3, '#0d5a14'), (0.7, '#2c9a28')])), 'normal': n.bump(n.noise(n.pos(), 7, 3), 0.08), 'rough': .9}
    return mat('grass', b)

def planks(name='planks', w=0.42, tones=('#8a4a14', '#c47826', '#e8a040'), ntones=('#4a2614', '#743e1e', '#96562a'), gap=0.07, soft=1.0):
    def b(n, N_, T):
        u, v, _ = n.sep(n.uv()); q = n.math('DIVIDE', u, w); i = n.math('FLOOR', q); f = n.math('FRACT', q); r = n.white(i); r2 = n.white(n.add(i, 37.3))
        g = n.noise(n.comb(n.mul(u, 2.6 / w * .42), n.add(n.mul(v, 0.22), n.mul(r, 40)), n.mul(r2, 9)), 1.6, 4, 0.6, 0.7); t = n.add(n.mul(g, 0.75), n.mul(n.sub(r, 0.5), 0.35))
        c = n.ramp(t, [(0.2, tones[0]), (0.4, tones[1]), (0.62, tones[2])]); c = n.mix(N_, c, n.ramp(t, [(0.2, ntones[0]), (0.4, ntones[1]), (0.62, ntones[2])]))
        e = n.math('MINIMUM', f, n.sub(1.0, f)); k = n.step(e, gap * .35, gap); c = n.mix(k, n.mix(N_, hexc('#5a2a08'), hexc('#1a0a06')), c)
        return {'color': c, 'normal': n.bump(n.add(k, n.mul(g, 0.12)), 0.06, 0.8), 'rough': 0.62}
    return mat(name, b, 0.62, 0.3)

def objcol(name, kind='plain', rough=0.42, glow=0.22):
    """material tinted by object.color: plain | light | stripe | scale | plank"""
    def b(n, N_, T):
        c = n.new('ShaderNodeObjectInfo').outputs['Color']; p = n.obj(); x, y, z = n.sep(p); r = {}
        if kind == 'light': c = n.mix(0.45, c, (1, 1, 1, 1))
        if kind == 'stripe':
            s = n.math('SINE', n.mul(n.add(z, n.mul(x, 0.18)), 11.0)); alt = n.mix(0.55, c, hexc('#ffe9c0')); c = n.mix(n.step(s, -0.12, 0.12), c, alt)
        if kind == 'star':
            q = n.math('FRACT', n.mul(n.math('ARCTAN2', y, x), 6 / (2 * pi))); rr = n.math('SQRT', n.add(n.mul(x, x), n.mul(y, y))); e = n.math('ABSOLUTE', n.sub(q, .5)); k = n.sub(n.mul(n.sub(rr, .85), .36), e); c = n.mix(n.step(k, -.012, .012), c, n.mix(.55, c, (1, .92, 1, 1)))
        if kind == 'plank':
            q = n.mul(n.add(x, y), 3.1); f = n.math('FRACT', q); e = n.math('MINIMUM', f, n.sub(1.0, f)); c = n.mix(n.step(e, 0.03, 0.09), n.mix(0.55, c, (0.03, 0.012, 0.004, 1)), n.mix(n.mul(n.noise(n.scale(p, (4, 4, .7)), 2.0, 3), 0.35), c, (1, .8, .55, 1)))
        c = n.mix(n.mul(n.noise(p, 2.2, 3), 0.28), c, n.mix(1.0, c, (0.5, 0.42, 0.5, 1), 'MULTIPLY'))
        r['color'] = c; r['emit'] = (c, n.add(0.02, n.mul(N_, glow))); return r
    return mat(name, b, rough, 0.4)

def picked(name, cols, emit=0.0, night=0.0, rough=0.5):
    def b(n, N_, T):
        c = n.ramp(n.new('ShaderNodeObjectInfo').outputs['Random'], [(i / len(cols), k) for i, k in enumerate(cols)], 'CONSTANT'); r = {'color': c}
        if emit or night: r['emit'] = (c, n.add(emit, n.mul(N_, night)))
        return r
    return mat(name, b, rough)

def window():
    def b(n, N_, T): return {'color': hexc('#fff0c0'), 'emit': (hexc('#ffd878'), n.add(0.25, n.mul(N_, 2.6)))}
    return mat('window', b, 0.3)

def glass():
    """leaded stained glass: Voronoi cells, amber/yellow, bright centres, dark cames"""
    def b(n, N_, T):
        p = n.obj(); sc = 1.2
        # the cells live on (angle, height) so they never stretch along the wall
        x, y, z = n.sep(p); q = n.comb(n.mul(n.math('ARCTAN2', y, x), 2.45), z, 0.0)
        e = n.new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', voronoi_dimensions='2D'); n.put(e.inputs['Vector'], q); e.inputs['Scale'].default_value = sc; e.inputs['Randomness'].default_value = 0.92
        f = n.new('ShaderNodeTexVoronoi', feature='F1', voronoi_dimensions='2D'); n.put(f.inputs['Vector'], q); f.inputs['Scale'].default_value = sc; f.inputs['Randomness'].default_value = 0.92
        r = n.sep(f.outputs['Color'])[0]; c = n.ramp(r, [(0.0, '#fb5c14'), (0.28, '#ff7e1e'), (0.46, '#ff9a14'), (0.62, '#ffab1c'), (0.82, '#ffbe4a')], 'CONSTANT')
        d = e.outputs[0]; k = n.step(d, 0.042, 0.060); vig = n.add(0.62, n.mul(n.step(d, 0.02, 0.38), 0.42)); mot = n.add(0.86, n.mul(n.noise(p, 2.5, 3), 0.28))
        col = n.mix(k, hexc('#1c0a02'), c); s = n.mul(n.mul(k, n.mul(vig, mot)), n.add(0.52, n.mul(N_, 0.38)))
        return {'color': n.mix(k, hexc('#1c0a02'), n.mix(0.72, c, hexc('#5a2c08'))), 'emit': (c, s), 'normal': n.bump(k, 0.03, 0.6), 'rough': 0.28}
    return mat('glass', b, 0.28, 0.5)

def water():
    def b(n, N_, T):
        u, v, _ = n.sep(n.uv()); w = n.add(v, n.mul(T, 9.0)); a = n.noise(n.comb(n.mul(u, 9), n.mul(w, 0.16), 0), 1.0, 4, 0.6); f = n.noise(n.comb(n.mul(u, 26), n.mul(w, 0.3), 5), 1.0, 2)
        t = n.add(n.mul(a, .6), n.mul(f, .4)); c = n.ramp(t, [(0.34, '#4fb4dc'), (0.5, '#a4e4f4'), (0.62, '#ffffff')]); nc = n.ramp(t, [(0.34, '#2f8ac4'), (0.5, '#8ad8f4'), (0.62, '#f4ffff')])
        return {'color': n.mix(N_, c, nc), 'emit': (n.mix(N_, c, nc), n.add(0.45, n.mul(N_, 0.38))), 'rough': 0.3}
    return mat('water', b, 0.3)

def leafmat(name='leaf', cols=('#2c7a18', '#5aa82a', '#86c83c')):
    def b(n, N_, T):
        f = n.noise(n.pos(), 2.6, 2); c = n.ramp(f, [(0.3, cols[0]), (0.5, cols[1]), (0.7, cols[2])]); return {'color': c, 'emit': (c, n.add(0.06, n.mul(N_, 0.03)))}
    return mat(name, b, 0.55)

def starfield():
    def b(n, N_, T):
        v = n.new('ShaderNodeTexVoronoi', feature='F1'); n.put(v.inputs['Vector'], n.pos()); v.inputs['Scale'].default_value = 0.42; s = n.sub(1.0, n.step(v.outputs['Distance'], 0.05, 0.11)); r = n.sep(v.outputs['Color'])[0]
        c = n.mix(s, n.mix(N_, hexc('#1c5a2a'), hexc('#050c3c')), n.mix(r, hexc('#fff0a0'), hexc('#a8e8ff'))); e = n.new('ShaderNodeEmission'); n.put(e.inputs[0], c); n.put(e.inputs[1], n.add(0.6, n.mul(s, 2.0))); return {'shader': e.outputs[0]}
    return mat('stars', b, haze=False)

def glowball(name, col, k): 
    def b(n, N_, T): e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = hexc(col); n.put(e.inputs[1], n.mul(k, n.add(0.95, n.mul(N_, 0.05)))); return {'shader': e.outputs[0]}
    return mat(name, b, haze=False)

def set_globals(night, time=0.0, haze=None):
    g = globals_group(); g.nodes['NIGHT'].outputs[0].default_value = night; g.nodes['TIME'].outputs[0].default_value = time
    if haze:
        h = haze_group()
        for k, v in haze.items(): h.nodes[k].outputs[0].default_value = hexc(v) if isinstance(v, str) else v

def plankfix(name, col, w=.32):
    """vertical boards painted in one colour (street houses); object space, boards along z"""
    def b(n, N_, T):
        x, y, z = n.sep(n.obj()); a = n.mul(n.math('ARCTAN2', y, x), 1.1) if 'tower' in name else n.add(x, y); q = n.math('DIVIDE', a, w); f = n.math('FRACT', q); r = n.white(n.math('FLOOR', q)); e = n.math('MINIMUM', f, n.sub(1.0, f)); k = n.step(e, .03, .08); g = n.noise(n.comb(n.mul(a, 9), n.mul(z, .8), r), 2.0, 3)
        c = n.mix(n.add(n.mul(g, .5), n.mul(r, .25)), hexc(col), n.mix(1.0, hexc(col), (.55, .45, .35, 1), 'MULTIPLY')); return {'color': n.mix(k, n.mix(.7, hexc(col), (.05, .03, .01, 1)), c), 'normal': n.bump(k, .03, .8)}
    return mat(name, b, .7)
