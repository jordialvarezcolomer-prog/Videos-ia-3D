"""Character motion: bending limbs, planted feet, gripping hands, torso, head and blinking for the block characters of assets.person.
A Rig wraps a person already in the scene (any cache): the limb meshes are cut into rings and bent along a smooth centre line, so an
elbow or a knee folds like soft rubber.  Everything is a pure function of time: no state between frames, any frame can be rendered alone.
Local space of a character: feet z 0, face +X, left +Y, hips z 2.0, shoulders z 3.55."""
import bpy, bmesh, math, random
import numpy as np
from math import sin, cos, pi, atan2
from mathutils import Vector, Matrix, Euler, Quaternion
from kit import simple, M

LEG, ARM = 2.0, 1.42                                 # pivot → sole, pivot → middle of the palm
def sm(u): u = min(max(u, 0.0), 1.0); return u * u * u * (u * (u * 6 - 15) + 10)   # C2 ease
def ss(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def wob(t, seed, f=1.0): return (sin(t * 1.9 * f + seed * 1.7) + .6 * sin(t * 3.1 * f + seed * 2.9 + 1) + .35 * sin(t * 5.3 * f + seed * 4.1)) / 1.95
def spring(u, f=2.2, d=5.0): return 0.0 if u <= 0 else 1 - math.exp(-d * u) * cos(2 * pi * f * u)        # overshoots, then settles on 1

S_ = np.linspace(0, 2.6, 261)
def curve(leg, bend, foot):
    """angle and centre line of a limb against the distance below its pivot"""
    a = bend * (ss((S_ - .42) / 1.0) if leg else ss((S_ - .12) / 1.0)) + foot * (ss((S_ - 1.30) / .42) if leg else ss((S_ - .95) / .35))
    dx, dz = np.sin(a), -np.cos(a); h = S_[1]; x = np.concatenate([[0], np.cumsum((dx[1:] + dx[:-1]) / 2 * h)]); z = np.concatenate([[0], np.cumsum((dz[1:] + dz[:-1]) / 2 * h)]); return a, x, z
_REACH = {}
def reach_table(leg):
    if leg not in _REACH:
        L = LEG if leg else ARM; B = np.linspace(0, 2.5, 60); E = []
        for b in B: a, x, z = curve(leg, -b if leg else b, 0); E.append((np.interp(L, S_, x), np.interp(L, S_, z)))
        E = np.array(E); _REACH[leg] = (B, np.hypot(E[:, 0], E[:, 1]), E)
    return _REACH[leg]

def islands(me):
    n = len(me.vertices); p = list(range(n))
    def f(i):
        while p[i] != i: p[i] = p[p[i]]; i = p[i]
        return i
    for e in me.edges:
        a, b = f(e.vertices[0]), f(e.vertices[1])
        if a != b: p[a] = b
    return np.array([f(i) for i in range(n)])

class Rig:
    def __init__(s, root, seed=None, detail=True):
        s.root = root; s.seed = (sum(map(ord, root.name)) % 97) * .37 if seed is None else seed; s.L = {}
        for k in ('armL', 'armR', 'legL', 'legR'):
            o = next(c for c in root.children if c.name.split('.')[0].endswith(k)); s.L[k] = o; leg = k[0] == 'l'; me = o.data
            if not me.get('soft'):
                me = me.copy(); bm = bmesh.new(); bm.from_mesh(me)
                if detail: s.dress(bm, me, leg)
                for z in (np.linspace(-.42, -1.72, 14) if leg else np.linspace(-.1, -1.3, 13)):
                    g = bm.verts[:] + bm.edges[:] + bm.faces[:]; bmesh.ops.bisect_plane(bm, geom=g, plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=1e-5)
                bm.to_mesh(me); bm.free(); me['soft'] = 1; o.data = me
        s.body_ = next(c for c in root.children if c.type == 'MESH' and c.name.split('.')[0].endswith('_b'))
        if not s.body_.data.get('soft'): s.body_.data = s.body_.data.copy(); s.body_.data['soft'] = 1; s.cut_torso(s.body_)
        s.V = {}
        for k, o in list(s.L.items()) + [('body', s.body_)]:
            if 'rest' not in o.data.attributes:
                v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); a = o.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', v)
            v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.attributes['rest'].data.foreach_get('vector', v); s.V[k] = v.reshape(-1, 3).astype(float)
        B = s.V['body']; isl = islands(s.body_.data); s.head = np.zeros(len(B), bool); s.eyes = []
        for i in np.unique(isl):
            q = isl == i; c = B[q].mean(0); ext = np.ptp(B[q], axis=0)
            if c[2] > 4.16: s.head |= q
            if c[0] > .5 and .1 < abs(c[1]) < .34 and 4.55 < c[2] < 4.8 and ext[2] < .5: s.eyes.append((q, c[2] if ext[2] > .25 else 4.66))
        s.pack = [(c, Matrix(c['rest_m']) if 'rest_m' in c else c.matrix_basis.copy()) for c in root.children if c is not s.body_ and c not in s.L.values()]
        for c, r in s.pack: c['rest_m'] = [list(q) for q in r]
        s.chest = Matrix(); s.turn()
    @staticmethod
    def dress(bm, me, leg):
        """small tailoring every limb gets: cuff, knuckles, sole and laces"""
        n = len(me.materials); shade = lambda m, k, nm: simple(nm, '#%02x%02x%02x' % tuple(int(min(255, max(0, 255 * (c * k) ** (1 / 2.2)))) for c in m), .5, .04, 0, .06)
        col = lambda i: Rig.colour(me.materials[i])
        if leg:
            ex = [simple('sole_w', '#fff4dc', .5, .06), shade(col(2), .55, 'hem_%x' % (hash(tuple(col(2))) & 0xffff))]; b = M(ex)
            b.box((.05, 0, -1.965), (1.14, 1.03, .1), 0, b=.03); b.box((0, 0, -1.6), (1.03, 1.01, .13), 1, b=.03); [b.box((.6, 0, z), (.04, .5, .05), 0, b=.01) for z in (-1.76, -1.85)]
        else:
            ex = [shade(col(1), 1.7, 'cuffl_%x' % (hash(tuple(col(1))) & 0xffff)), shade(col(1), .5, 'cuffd_%x' % (hash(tuple(col(1))) & 0xffff))]; b = M(ex)
            b.box((0, 0, -1.13), (1.05, 1.03, .17), 0, b=.04); b.box((0, 0, -1.0), (1.02, 1.0, .06), 1, b=.02); b.box((0, 0, .3), (1.01, .99, .07), 1, b=.02)
        for m in ex: me.materials.append(m)
        t = b.mesh('tmp_dress')
        for p in t.polygons: p.material_index += n
        bm.from_mesh(t); bpy.data.meshes.remove(t)
    @staticmethod
    def colour(m):
        c = [tuple(i.default_value[:3]) for x in (m.node_tree.nodes if m and m.node_tree else []) if x.type in ('MIX', 'MIX_RGB') for i in x.inputs if i.type == 'RGBA' and not i.is_linked]
        c = [q for q in c if q != (.5, .5, .5)][:2]; return tuple(np.mean(c, axis=0)) if c else (.5, .5, .5)
    @staticmethod
    def cut_torso(o):
        bm = bmesh.new(); bm.from_mesh(o.data)
        for z in np.linspace(2.35, 3.7, 7): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=1e-5)
        bm.to_mesh(o.data); bm.free()

    # ── torso and head ──
    def turn(s, twist=0.0, lean=0.0, side=0.0, look=(0.0, 0.0, 0.0), puff=0.0, blink=0.0, hip=0.0):
        """twist: shoulders to the left; lean: forward; side: to the left; look: pitch down, yaw left, roll; puff: breath 0..1"""
        V = s.V['body'].copy(); z = V[:, 2]
        for q, c in s.eyes: V[q, 2] = c + (V[q, 2] - c) * (1 - .92 * blink)
        k = 1 + .02 * puff * np.exp(-((z - 3.2) / .55) ** 2); V[~s.head, 0] *= k[~s.head]; V[~s.head, 1] *= (1 + (k - 1) * .5)[~s.head]
        w = np.where(s.head, 1.0, ss((z - 1.95) / 1.35)); W = V.copy(); R = Matrix.Translation((0, 0, 2.1)) @ Matrix.Rotation(twist, 4, 'Z') @ Matrix.Rotation(-side, 4, 'X') @ Matrix.Rotation(lean, 4, 'Y') @ Matrix.Translation((0, 0, -2.1))
        s.chest = R; H = R @ Matrix.Translation((0, 0, 4.0)) @ Euler((look[2], look[0], look[1]), 'XYZ').to_matrix().to_4x4() @ Matrix.Translation((0, 0, -4.0))
        A = np.array(R); B = np.array(H); T = V @ A[:3, :3].T + A[:3, 3]; Hd = V @ B[:3, :3].T + B[:3, 3]; W = V + (T - V) * w[:, None]; W[s.head] = Hd[s.head]
        s.put('body', s.body_, W); s.headm = H
        for c, r in s.pack: c.matrix_basis = R @ r                       # leaves, rucksacks: whatever hangs on the back
        for k, y in (('armL', 1.5), ('armR', -1.5)): s.L[k].location = R @ Vector((0, y, 3.55))
    def put(s, k, o, V): o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o.data.update()

    # ── limbs ──
    def bend(s, k, rot, bend=0.0, foot=0.0, stretch=1.0):
        """rot: Matrix 3x3 or euler of the root of the limb; bend > 0 folds an elbow forward or a knee back; foot > 0 lifts the toe / palm"""
        o = s.L[k]; leg = k[0] == 'l'; V = s.V[k]; a, x, z = curve(leg, -bend if leg else bend, foot); d = np.maximum(-V[:, 2], 0); A = np.interp(d, S_, a); W = V.copy()
        W[:, 0] = np.interp(d, S_, x) * stretch + V[:, 0] * np.cos(A); W[:, 2] = np.interp(d, S_, z) * stretch + V[:, 0] * np.sin(A) + np.maximum(V[:, 2], 0)
        s.put(k, o, W); R = rot if isinstance(rot, Matrix) else Euler(rot, 'XYZ').to_matrix(); base = Matrix.Identity(3) if leg else s.chest.to_3x3(); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (base @ R).to_quaternion()
    def ik(s, k, target, pole=None, foot=None, maxs=1.22, wrist=1.1):
        """bring the palm / the sole to a point given in the local space of the character"""
        o = s.L[k]; leg = k[0] == 'l'; B, D, E = reach_table(leg); side = 1 if k[-1] == 'L' else -1
        if leg: o.location = (0, side * .5, 2.0)
        v = Vector(target) - o.location; d = max(v.length, 1e-4); st = min(maxs, max(1.0, d / D[0])); b = float(np.interp(-d / st, -D, B)); e = Vector((float(np.interp(b, B, E[:, 0])), 0, float(np.interp(b, B, E[:, 1])))).normalized()
        zaxis = v.normalized(); pole = Vector(pole or ((1, 0, .1) if leg else (-.5, side * .55, -1)))          # where the knee / elbow points
        px = pole - zaxis * pole.dot(zaxis); px = px.normalized() if px.length > 1e-4 else Vector((1, 0, 0)); bow = 1 if leg else -1                    # knee is on +x of the chord, elbow on -x
        W = Matrix((px * bow, zaxis.cross(px * bow) * -1, -zaxis)).transposed()
        if W.determinant() < 0: W.col[1] = -W.col[1]
        ez = -e; ex = Vector((0, 1, 0)).cross(ez); L = Matrix((ex, Vector((0, 1, 0)), ez)).transposed(); R = W @ L.transposed()
        f = 0.0
        if foot is not None:                                                                        # foot: wanted pitch of the sole, 0 = flat
            xz = R @ Vector((sin(-b), 0, -cos(-b))) if leg else R @ Vector((sin(b), 0, -cos(b))); cur = atan2(xz.x, -xz.z); f = max(-wrist, min(wrist, foot - cur))
        base = Matrix.Identity(3) if leg else s.chest.to_3x3().inverted(); s.bend(k, base @ R, b, f, st)
        return st

    # ── ready made acting ──
    def blinkat(s, t): c = (t * .37 + s.seed * .618) % 1.0; return max(0.0, 1 - abs(c - .5) / .028)
    def plant(s, dz=0.0, spread=0.0, x=(0, 0)):
        """both soles on the ground while the hips move by dz (the root must have been moved by dz x scale)"""
        for i, (k, sd) in enumerate((('legL', 1), ('legR', -1))): s.ik(k, (x[i], sd * (.5 + spread), -dz), foot=0)
    def idle(s, t, energy=1.0, look=(0, 0, 0), arms=True, twist=0.0, lean=0.0):
        """standing alive: breath, weight going from one leg to the other, head following a thought"""
        e = energy; q = s.seed; br = .5 + .5 * sin(t * 2.3 + q); sh = wob(t * .55, q); s.dip = -.03 - .035 * br * e
        s.turn(twist + .05 * e * wob(t * .5, q + 3), lean + .015 * br, .035 * e * sh, (look[0] + .05 * e * wob(t * .7, q + 5), look[1] + .13 * e * wob(t * .45, q + 7), look[2] + .05 * e * wob(t * .6, q + 9)), br, s.blinkat(t))
        for k, sd in (('legL', 1), ('legR', -1)): s.ik(k, (.02 * sd, sd * .53 - .04 * sh * e, -s.dip), foot=0)
        if arms:
            for k, sd in (('armL', 1), ('armR', -1)): s.bend(k, (sd * (.10 + .025 * br), -.05 + .07 * e * wob(t * .6, q + sd * 2), 0), .30 + .08 * e * wob(t * .5, q + sd))
        return s.dip
    def walk(s, dist, speed, t, arms=True, look=(0, 0, 0), carry=0.0, heavy=1.0):
        """dist: ground covered so far (local units), speed: local units per second. Returns the height of the hips; soles never slide"""
        v = abs(speed); g = sm(v / 1.1); run = sm((v - 4.6) / 3.5); duty = lerp(.60, .42, run); a = lerp(.35, lerp(.86, 1.12, run), sm(v / 3.4)); cyc = 2 * a / duty; ph = dist / cyc
        c2 = 2 * pi * ph; low = LEG - math.sqrt(LEG * LEG - (a * .97) ** 2); dz = -g * (low * .93 * (.5 + .5 * cos(2 * c2 + .55)) * (1 - .55 * run) + .06) + g * run * .20 * max(0, -cos(2 * c2)) - .03 * (1 - g); sway = g * .07 * sin(c2 + .4)
        for k, sd, o in (('legL', 1, 0.0), ('legR', -1, .5)):
            f = (ph + o) % 1.0
            if f < duty: u = f / duty; x = lerp(a, -a, u); z = 0.0; roll = .38 * (1 - sm(u / .16)) - .62 * sm((u - .72) / .28)
            else: u = (f - duty) / (1 - duty); x = lerp(-a, a, u * u * (3 - 2 * u)) + .10 * a * sin(pi * u); z = (lerp(.42, .75, run)) * sin(pi * u ** .8) ** 1.1; roll = lerp(-.62, .38, sm(u * 1.15))
            heel = max(0.0, -roll) * .42                                   # the ankle rises when the heel comes off
            s.ik(k, (x * g, sd * (.46 - .06 * run) - sway * .5, (z + heel) * g * heavy - dz), foot=roll * g)
        tw = -.17 * g * cos(c2 + .25); s.turn(tw, g * lerp(.045, .20, run) + .02 * sin(2 * c2), -.05 * g * sin(c2 + .4), (look[0] - g * lerp(.03, .14, run) + .035 * g * sin(2 * c2 - .7), look[1] - tw * .85, look[2] + .03 * g * sin(c2)), .5 + .5 * sin(t * 3 + s.seed), s.blinkat(t))
        if arms:
            for k, sd, o in (('armL', 1, 0.0), ('armR', -1, pi)):
                w = cos(c2 + o - .28); s.bend(k, (sd * (.12 + .04 * run), g * lerp(.62, .95, run) * w, 0), g * (lerp(.42, 1.25, run) - .30 * w) + .28 * (1 - g), -.12 * g * cos(c2 + o - .9))
        s.dip = dz; return dz

def travel(path, t, t0=0.0, n=None):
    """path(t) -> Vector. Ground covered since t0, speed and heading at t"""
    n = n or max(2, int(abs(t - t0) * 60)); T = np.linspace(t0, t, n + 1); P = np.array([tuple(path(float(q)))[:2] for q in T]); d = float(np.hypot(*(P[1:] - P[:-1]).T).sum()); h = 1 / 60; a, b = path(t - h), path(t + h); v = Vector((b[0] - a[0], b[1] - a[1])) / (2 * h); return d, v.length, atan2(v.y, v.x)

RIGS = {}
def rig(name_or_obj):
    o = bpy.data.objects[name_or_obj] if isinstance(name_or_obj, str) else name_or_obj; k = o.as_pointer()
    if k not in RIGS: RIGS[k] = Rig(o)
    return RIGS[k]
def forget(): RIGS.clear()                                       # call after opening another .blend

def go(R, path, t, t0, z=None, face=None, **kw):
    """walk a rig along a path of world positions with planted feet; stands still, alive, when the path stops"""
    r = R.root; sc = r.scale[0]; d, v, h = travel(path, t, t0); p = Vector(path(t)); dz = R.walk(d / sc, v / sc, t, **kw); r.location = (p.x, p.y, (p.z if z is None else z) + dz * sc); r.rotation_euler.z = h if face is None else face; return d
def stay(R, t, base, **kw):
    r = R.root; dz = R.idle(t, **kw); r.location = Vector(base) + Vector((0, 0, dz * r.scale[0]))

def climb(R, h, g, t, ladder_x=.86, amp=1.0):
    """climber on a ladder in its own axes: h = height climbed in local units, g = distance between rungs, rungs at z = k g + const.
    The limbs go two rungs at a time and in diagonals (left hand with right foot). Rungs sit at z ≡ 0 (mod g) for the height h=0"""
    cyc = h / (2 * g); hold = .56; w2 = 2 * pi * cyc
    side = .085 * sin(w2 + .5); tw = .16 * sin(w2 + .9); R.turn(tw, .05 + .03 * sin(2 * w2), side, (-.16 + .05 * sin(2 * w2), .12 * sin(w2 - .3) - tw * .6, .05 * sin(w2)), .5 + .5 * sin(t * 5), R.blinkat(t))
    top = {}
    def limb(o, first):
        c = cyc + o; n = math.floor(c); f = c - n; u = 0.0 if f < hold else (f - hold) / (1 - hold); e = sm(u); return (n + e - o) * 2 * g + first - h, sin(pi * e), u
    zh, zf = round(4.5 / g) * g + g, max(1, round(1.05 / g)) * g
    for k, sd, o in (('armL', 1, 0.0), ('armR', -1, .5)):
        z, out, u = limb(o, zh); R.ik(k, (ladder_x - .10 * out * amp, sd * (1.02 + .85 * out ** .8), z + .16 + .42 * out), pole=(-.35, sd * 1.0, -.7), foot=1.35 - .8 * out, maxs=1.5, wrist=.40)          # the free hand swings round the outside of the rope with an open elbow
    for k, sd, o in (('legL', 1, .5), ('legR', -1, 0.0)):
        z, out, u = limb(o, zf); R.ik(k, (ladder_x - .46 - .34 * out, sd * (.48 + .08 * out), z + .09), pole=(1, sd * .35, .2), foot=-.05 - .25 * out, maxs=1.3)

def cruise(u, a=.22):
    """0..1 at constant speed with a soft start and a soft stop (C1)"""
    u = min(max(u, 0.0), 1.0); v = 1 / (1 - a)
    return v * u * u / (2 * a) if u < a else 1 - v * (1 - u) ** 2 / (2 * a) if u > 1 - a else v * (u - a / 2)

