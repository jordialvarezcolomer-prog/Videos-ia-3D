"""Little living things for any set: butterflies, drifting leaves and petals, floating motes. All placed in screen space (u, v, distance), pure functions of time."""
import bpy, math, random
import numpy as np
from math import sin, cos, pi, atan2
from mathutils import Vector, Matrix
from kit import M, N, simple, place, hexc, mat

def fmat(name, col, rough=.5, emit=0.0): return simple('fx_' + name, col, rough, emit, 0, .05, .2, haze=False)
WINGS = {'blue': ('#18a8ff', '#a8f0ff', '#0c1838'), 'orange': ('#ff8a14', '#ffe070', '#2a0e04'), 'pink': ('#ff5cb4', '#ffd8f0', '#400c30'), 'yellow': ('#ffd81c', '#fffbc0', '#4a2c04'), 'violet': ('#9a5cff', '#e4ccff', '#1c0c40')}
def butterfly(name, kind='blue'):
    """root empty + body + two wings (each a fore and a hind wing with border, veins and spots). Faces +X, span about 3"""
    a, b_, d = WINGS[kind]; ms = [fmat('bw_' + kind, a, .35, .16), fmat('bl_' + kind, b_, .35, .25), fmat('bd_' + kind, d, .5)]; root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root); root['fly'] = 1
    b = M(ms); b.ball((.12, 0, 0), (.3, .1, .11), 2, 12, 8); b.ball((-.42, 0, -.02), (.42, .075, .08), 2, 12, 8); b.ball((.45, 0, .03), .12, 2, 10, 8)
    for s in (-1, 1): b.tube([(.5, s * .04, .08), (.75, s * .14, .3), (.92, s * .24, .38)], .018, 2, 5); b.ball((.93, s * .25, .39), .04, 2, 6, 5)
    o = b.obj(name + '_bd'); o.parent = root
    F = [(0, .02), (.42, .34), (.78, .92), (.80, 1.32), (.58, 1.50), (.22, 1.38), (-.06, .98), (-.12, .4)]; H = [(-.02, .02), (-.05, .62), (-.24, 1.08), (-.62, 1.16), (-.92, .88), (-.98, .5), (-.66, .2), (-.3, .04)]
    def smooth(P, n=5):
        P = np.array(P, float); K = len(P); out = []
        for i in range(K):
            p0, p1, p2, p3 = P[i - 1], P[i], P[(i + 1) % K], P[(i + 2) % K]
            for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
        return np.array(out)
    for s, k in ((1, 'L'), (-1, 'R')):
        b = M(ms)
        for j, P in enumerate((F, H)):
            Q = smooth(P); c = Q.mean(0); q0 = np.array([0, .05])
            for z, sc, mi in ((0, 1.0, 2), (.012, .84, 0), (.024, .46, 1)):
                ctr = c * .55 + q0 * .45 if mi == 1 else c; W = (Q - ctr) * sc + ctr
                for sg in (1, -1): b.add([(x, s * y, sg * z - .01 * j) for x, y in W], [tuple(range(len(W)))], mi, False)
            for ang in np.linspace(-.5, .7, 4 if j == 0 else 3): d_ = (c - q0); d_ = d_ / np.linalg.norm(d_); e = np.array([d_[0] * cos(ang) - d_[1] * sin(ang), d_[0] * sin(ang) + d_[1] * cos(ang)]); L = .95 if j == 0 else .75; b.tube([(q0[0], s * q0[1], .02), (e[0] * L, s * max(.05, e[1] * L), .02)], .012, 2, 4)
            for i in range(2, len(Q) - 6, 5): r = Q[i] * .93 + c * .07; b.ball((r[0], s * r[1], 0), (.035, .035, .03), 1, 8, 6)
        o = b.obj(name + '_w' + k); o.parent = root; o.location = (0, s * .05, .05)
    return root

def spline(K, t):
    """Catmull-Rom through (time, x, y, z) keys"""
    T = [k[0] for k in K]; P = np.array([k[1:] for k in K], float); i = int(np.clip(np.searchsorted(T, t, 'right') - 1, 0, len(K) - 2)); h = T[i + 1] - T[i]; u = (t - T[i]) / h
    m = lambda j: (P[min(j + 1, len(P) - 1)] - P[max(j - 1, 0)]) / (T[min(j + 1, len(P) - 1)] - T[max(j - 1, 0)])
    return (2 * u**3 - 3 * u**2 + 1) * P[i] + (u**3 - 2 * u**2 + u) * h * m(i) + (3 * u**2 - 2 * u**3) * P[i + 1] + (u**3 - u**2) * h * m(i + 1)

def fly(o, world, size, t, seed=0.0, rate=5.2):
    """world(t) -> Vector: a flutter on top of the path: every down stroke lifts the body, the nose follows the way"""
    def at(q): c = q * rate * 2 * pi + seed; v = Vector(world(q)); return v + Vector((0, 0, size * (.30 * sin(c - 1.2) + .42 * sin(q * 3.1 + seed)))) + Vector((sin(q * 4.3 + seed * 2), cos(q * 3.7 + seed), 0)) * size * .22
    p = at(t); d = Vector(world(t + .06)) - Vector(world(t - .06)) + Vector((sin(t * 4.3 + seed * 2), cos(t * 3.7 + seed), .3 * sin(t * 3))) * size * .10; c = t * rate * 2 * pi + seed; glide = .5 + .5 * math.tanh(3 * (sin(t * 1.7 + seed * 1.3) + .55)); f = sin(c) + .22 * sin(2 * c)
    o.location = p; q = d.to_track_quat('X', 'Z'); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Matrix.Rotation(-.38 + .10 * sin(c), 3, 'Y').to_quaternion() @ Matrix.Rotation(.18 * sin(t * 2.7 + seed), 3, 'X').to_quaternion(); o.scale = (size / 3,) * 3
    for w in o.children:
        if w.name.split('.')[0].endswith('_wL'): w.rotation_euler = (.42 + .95 * f * glide, 0, .08 * sin(c + .8))
        if w.name.split('.')[0].endswith('_wR'): w.rotation_euler = (-.42 - .95 * f * glide, 0, -.08 * sin(c + .8))

def screen(cam, u, v, dist):
    k = math.tan(cam.data.angle / 2); return cam.matrix_world @ Vector(((u - .5) * 2 * k * 9 / 16 * dist, (.5 - v) * 2 * k * dist, -dist))
def flock(cam, tag, t, specs):
    """specs: (kind, height on screen, [(t, u, v, dist) …]). Created on first use, owned by tag"""
    for i, (kind, h, K) in enumerate(specs):
        nm = 'fxb_%s_%d' % (tag, i); o = bpy.data.objects.get(nm) or butterfly(nm, kind); on = K[0][0] - .01 <= t <= K[-1][0] + .01
        for q in [o] + list(o.children): q.hide_render = not on
        if on: w = lambda q: screen(cam, *spline(K, min(max(q, K[0][0]), K[-1][0]))); d = float(spline(K, t)[2]); fly(o, w, h * 2 * math.tan(cam.data.angle / 2) * d, t, i * 2.3 + len(tag))
def hide(tag=None):
    for o in bpy.data.objects:
        if o.name.startswith('fx') and (tag is None or tag not in o.name): o.hide_render = True

def drift(cam, tag, t, n, cols, size=.012, d=(8, 30), fall=.07, seed=1, side=.05, glow=0.0):
    """petals / leaves / sparks sailing across the frame: endless, tumbling, at many depths"""
    nm = 'fxd_%s' % tag; r = random.Random(seed); L = [o for o in bpy.data.objects if o.name.startswith(nm + '_')]
    if not L:
        me = []
        for i, c in enumerate(cols): b = M([fmat('d%s%d' % (tag, i), c, .5, glow)]); b.grid([[(x, w * y, .16 * x * x + .10 * abs(y)) for y in (-1, -.5, 0, .5, 1)] for x, w in ((-.5, .02), (-.28, .22), (0, .30), (.28, .2), (.5, .02))], 0, True); me.append(b.mesh('fxdm_%s%d' % (tag, i)))
        L = [place(me[i % len(me)], name='%s_%03d' % (nm, i)) for i in range(n)]
    for o in sorted(L, key=lambda o: o.name):
        a, b_, c, e = r.random(), r.random(), r.random(), r.random(); dd = d[0] + (d[1] - d[0]) * c; sp = fall * (.7 + .6 * e) * (18 / dd) ** .5; v = ((a + t * sp) % 1.2) - .1; u = ((b_ + t * side * (.4 + e) + .035 * sin(t * (1.2 + e) + a * 9)) % 1.2) - .1
        o.hide_render = False; o.location = screen(cam, u, v, dd); s = size * (.6 + .9 * e) * 2 * math.tan(cam.data.angle / 2) * dd * 2; o.scale = (s,) * 3; o.rotation_euler = (t * (1.1 + 2 * e) + a * 6, .8 * sin(t * 2.1 + b_ * 9), t * (.5 + c) + e * 6)

# ───────────── light you can see ─────────────
def card(name, kind, col):
    """a camera-facing sheet of lit air. kind 'haze': soft veil, denser low down; 'rays': slanted sun beams with moving dust"""
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); n = N(T); val = T.nodes.new('ShaderNodeValue'); val.name = 'time'; amt = T.nodes.new('ShaderNodeValue'); amt.name = 'amount'
    x, y, z = n.sep(n.obj()); tm = val.outputs[0]; edge = lambda q, a: n.sub(1.0, n.step(n.mul(n.sub(q, 0.0), n.sub(q, 0.0)), a, .25))
    if kind == 'rays':
        s = n.add(x, n.mul(y, .42)); w = n.noise(n.comb(n.add(n.mul(s, 7.0), n.mul(tm, .06)), n.mul(tm, .05), 0), 1.0, 2, .5); w2 = n.noise(n.comb(n.mul(s, 19.0), n.add(3.0, n.mul(tm, .09)), 0), 1.0, 2, .5)
        a = n.mul(n.add(n.mul(n.step(w, .46, .72), .8), n.mul(n.step(w2, .5, .75), .35)), n.mul(n.step(y, -.52, .35), edge(x, .10)))
    else: a = n.mul(n.add(.45, n.mul(n.noise(n.comb(n.add(n.mul(x, 2.2), n.mul(tm, .05)), n.mul(y, 3.2), 0), 1.0, 3, .5), 1.0)), n.sub(1.0, n.step(y, -.05, .5)))
    e = n.new('ShaderNodeEmission'); n.put(e.inputs[0], hexc(col)); e.inputs[1].default_value = 1.0
    if kind == 'rays':                       # beams add light instead of covering what is behind
        n.put(e.inputs[1], n.mul(a, amt.outputs[0])); ad = n.new('ShaderNodeAddShader'); tr = n.new('ShaderNodeBsdfTransparent'); T.links.new(tr.outputs[0], ad.inputs[0]); T.links.new(e.outputs[0], ad.inputs[1]); out = ad.outputs[0]
    else: tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); n.put(mx.inputs[0], n.mul(a, amt.outputs[0])); T.links.new(tr.outputs[0], mx.inputs[1]); T.links.new(e.outputs[0], mx.inputs[2]); out = mx.outputs[0]
    o = n.new('ShaderNodeOutputMaterial'); T.links.new(out, o.inputs['Surface']); m.cycles.emission_sampling = 'NONE'
    me = bpy.data.meshes.new(name); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); me.materials.append(m); o = place(me, name=name)
    for k in ('visible_shadow', 'visible_diffuse', 'visible_glossy', 'visible_transmission'): setattr(o, k, False)
    return o
AIR = {'haze': .42, 'rays': .62}   # over all shots: more than this lifts the blacks and washes the colours (measured against the reference)
def air(cam, tag, t, specs):
    """specs: (kind, colour, amount, distance)"""
    for i, (kind, col, amount, d) in enumerate(specs):
        nm = 'fxa_%s_%d' % (tag, i); o = bpy.data.objects.get(nm) or card(nm, kind, col); k = 2 * math.tan(cam.data.angle / 2) * d * 1.12; o.hide_render = False
        o.matrix_world = Matrix.Translation(screen(cam, .5, .5, d)) @ cam.matrix_world.to_3x3().normalized().to_4x4() @ Matrix.Diagonal((k * 9 / 16 * 1.05, k, 1, 1)); q = o.data.materials[0].node_tree.nodes; q['time'].outputs[0].default_value = t; q['amount'].outputs[0].default_value = amount * AIR[kind]
def sun(cam, tag, energy, col, az=.6, el=.55, angle=.06):
    """a sun placed against the camera: az to the right of the frame (+) or the left, el above the horizon; both in radians from the view axis. Behind the actors it draws a bright edge on them"""
    nm = 'fxl_' + tag; o = bpy.data.objects.get(nm)
    if not o: l = bpy.data.lights.new(nm, 'SUN'); o = bpy.data.objects.new(nm, l); bpy.context.scene.collection.objects.link(o)
    f = cam.matrix_world.to_3x3() @ Vector((0, 0, -1)); f.z = 0; f = f.normalized() if f.length > .05 else Vector((1, 0, 0)); d = Matrix.Rotation(-az, 3, 'Z') @ f; to = -(d * cos(el) + Vector((0, 0, sin(el)))); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = to.to_track_quat('-Z', 'Y'); o.data.energy = energy; o.data.color = hexc(col)[:3]; o.data.angle = angle; o.hide_render = False

def prop(name, build):
    """a prop made once per scene"""
    return bpy.data.objects.get(name) or build(name)
def cup(name):
    def f(nm): b = M([fmat('cup', '#58c02c', .4, .05), fmat('cupw', '#a8ecff', .08, .3)]); b.lathe([(.02, 0), (.2, .02), (.3, .3), (.34, .55), (.29, .55), (.25, .3), (.2, .1)], 0, 18); b.lathe([(.28, .44), (.01, .45)], 1, 16); return b.obj(nm)
    return prop(name, f)
def hoe(name):
    """tool along +Z, 4.2 long, blade at z 0 pointing to +X"""
    def f(nm): b = M([fmat('hoew', '#a8621c', .5), fmat('hoem', '#b8c4cc', .25, .05)]); b.tube([(0, 0, 0), (.02, 0, 2.1), (0, 0, 4.2)], [.09, .1, .09], 0, 10); b.box((.32, 0, .06), (.75, .62, .1), 1, b=.03); return b.obj(nm)
    return prop(name, f)
def aim_z(o, a, b, scale=1.0, roll=(1, 0, 0)):
    """put an object made along +Z with its foot in a and its axis towards b"""
    z = (Vector(b) - Vector(a)).normalized(); x = Vector(roll) - z * z.dot(Vector(roll)); x.normalize(); m = Matrix((x, z.cross(x), z)).transposed().to_4x4(); m.translation = Vector(a); o.matrix_world = m @ Matrix.Scale(scale, 4)
