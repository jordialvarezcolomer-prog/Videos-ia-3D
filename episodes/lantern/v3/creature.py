"""Big Mouth (tall, thin, all mouth) and the goat Pepa, jointed for smooth motion."""
import math, random
from core import *
import core


class Rig:
    """geometry is written in rest-pose coordinates; joint() converts to local ones"""

    def _start(self, pos, rot, scale):
        self.j, self.rest = {}, {None: V((0, 0, 0))}
        self.root = live(empty(pos if len(pos) == 3 else (*pos, 0), (0, 0, rot)))
        self.root.scale = (scale,) * 3
        self.rest[self.root] = V((0, 0, 0))

    def J(self, name, at, parent):
        e = empty(name=name)
        e.parent = parent
        e.location = V(at) - self.rest[parent]
        self.rest[e] = V(at)
        self.j[name] = e
        return e

    def at(self, joint):
        """context + offset: use `with self.at(j) as P:` then P(world_rest_point) → local"""
        rest = self.rest[joint]

        class Ctx:
            def __enter__(s):
                STACK.append(joint)
                return lambda p: V(p) - rest

            def __exit__(s, *a):
                STACK.pop()
        return Ctx()


class Monster(Rig):
    """feet at the origin, faces -Y, about 9 units tall"""

    def __init__(self, pos=(0, 0), rot=0.0, scale=1.0, glow_eyes=1.0):
        skin = mat('mskin', '#57504c', .48, tex=tex_noise('mskin', '#2c2624', '#6e625a', '#4a4a30', cells=7, speck=.12), tile=1.1, bump=1.0, spec=.35)
        gum = mat('mgum', '#7a1214', .28, tex=tex_noise('mgum', '#4a0608', '#97181c', cells=12), tile=2.0, bump=.5, spec=.6)
        throat = mat('mthroat', '#140202', 1.0, spec=0)
        tooth = mat('mtooth', '#e8d9a6', .3, tex=tex_noise('mtooth', '#c9ac68', '#f6ecc8', cells=10, size=256), tile=4.0, spec=.6)
        claw = mat('mclaw', '#241a14', .3, spec=.6)
        eyem = glow('#ffd36a', 6.0 * glow_eyes)
        hair = mat('mhair', '#17100e', .7)
        self._start(pos, rot, scale)
        root = self.root
        hips = self.J('hips', (0, .1, 4.6), root)
        for n, sx, knee, ankle, toe in (('l', -1, (-1.15, -.55, 2.85), (-1.0, .25, 1.0), (-1.3, -.55, .08)),
                                        ('r', 1, (1.15, -.55, 2.85), (1.0, .25, 1.0), (1.3, -.55, .08))):
            h = self.J('h' + n, (sx * .3, .1, 4.55), hips)
            with self.at(h) as P:
                self._skin([(P((sx * .2, .1, 4.6)), .30), (P((sx * .55, .0, 4.3)), .17), (P(knee), .12)], skin)
                ico(.19, P(knee), skin, 3, jitter=.12, smooth_=True)
            k = self.J('k' + n, knee, h)
            with self.at(k) as P:
                self._skin([(P(knee), .14), (P((knee[0] * .95, knee[1] + .35, 2.1)), .085), (P(ankle), .09), (P(toe), .07)], skin)
                for c in (-1, 0, 1):
                    end = V(toe) + V((c * .24, -.45, -.04))
                    cyl(P(toe), P(end), .06, .03, skin, 7)
                    cyl(P(end), P(end + V((0, -.24, -.06))), .035, .002, claw, 6)
        torso = self.J('torso', (0, .1, 4.6), hips)
        with self.at(torso) as P:
            self._skin([(P((0, .1, 4.6)), .36), (P((0, .35, 5.5)), .17), (P((0, .25, 6.7)), .56), (P((0, .15, 7.6)), .47),
                        (P((0, -.75, 8.0)), .21), (P((0, -1.25, 7.75)), .18)], skin)
            for p, r in (((0, .35, 5.5), .2), ((0, .55, 6.2), .2), ((0, .75, 6.9), .22), ((0, .7, 7.5), .2), ((0, .25, 8.05), .16)):
                ico(r, P(p), skin, 3, jitter=.14, smooth_=True)
                cyl(P(V(p) + V((0, .1, .05))), P(V(p) + V((0, .46, .22))), .07, .002, claw, 7)
            for k_ in range(5):
                z, w = 6.05 + k_ * .26, .48 + .17 * math.sin((k_ + 1) / 6 * math.pi)
                for sx in (-1, 1):
                    pts = [P((sx * .06, -.37, z - .1))]
                    for i in range(1, 7):
                        an = i / 6 * 2.2
                        pts.append(P((sx * math.sin(an) * w, .1 - math.cos(an) * .51, z - .1 + i * .035)))
                    tube(pts, [.025, .045, .052, .05, .042, .03, .012], skin)
        for n, sx, elbow, wrist in (('l', -1, (-2.05, .1, 5.25), (-2.45, -.65, 2.75)), ('r', 1, (2.05, .1, 5.25), (2.45, -.65, 2.75))):
            s = self.J('s' + n, (sx * .7, .1, 7.45), torso)
            with self.at(s) as P:
                self._skin([(P((0, .15, 7.6)), .40), (P((sx * .85, .1, 7.35)), .24), (P(elbow), .11)], skin)
                ico(.16, P(elbow), skin, 3, jitter=.12, smooth_=True)
            e = self.J('e' + n, elbow, s)
            with self.at(e) as P:
                self._skin([(P(elbow), .12), (P((elbow[0] + sx * .1, elbow[1] - .25, elbow[2] - .7)), .085), (P(wrist), .08)], skin)
                W = V(wrist)
                ico(.13, P(W), skin, 3, smooth_=True)
                for f in range(4):
                    spread = (f - 1.5) * .22
                    k1 = W + V((spread, -.2, -.5))
                    k2 = k1 + V((spread * .7, -.05, -.58 - .1 * (f in (1, 2))))
                    cyl(P(W), P(k1), .062, .046, skin, 7)
                    cyl(P(k1), P(k2), .046, .033, skin, 7)
                    ico(.058, P(k1), skin, 2, smooth_=True)
                    cyl(P(k2), P(k2 + V((0, .15, -.4))), .036, .002, claw, 6)
        head = self.J('head', (0, -1.2, 7.8), torso)
        self._face(head, skin, gum, throat, tooth, claw, eyem, hair)
        self._apply()
        self.mouth(1.0)

    def _skin(self, chain, m):
        me = bpy.data.meshes.new('skinm')
        me.from_pydata([p for p, _ in chain], [(i, i + 1) for i in range(len(chain) - 1)], [])
        o = obj(me, m)
        sk = o.modifiers.new('skin', 'SKIN')
        for i, d in enumerate(me.skin_vertices[0].data):
            d.radius = (chain[i][1],) * 2
            d.use_root = i == 0
        o.modifiers.new('sub', 'SUBSURF').levels = 2
        tx = bpy.data.textures.new('n', 'CLOUDS')
        tx.noise_scale = 0.2
        dp = o.modifiers.new('disp', 'DISPLACE')
        dp.texture, dp.strength, dp.mid_level = tx, 0.075, 0.5
        self.skins.append(o) if hasattr(self, 'skins') else setattr(self, 'skins', [o])

    def _apply(self):
        """freeze the modifier stacks once so they are not re-evaluated every frame"""
        dg = bpy.context.evaluated_depsgraph_get()
        for o in self.skins:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
            o.modifiers.clear()
            o.data = me
            shade_smooth(me)

    def _face(self, head, skin, gum, throat, tooth, claw, eyem, hair):
        H = V((0, -1.55, 7.75))
        with self.at(head) as P:
            ico(.62, P(H + V((0, .1, .42))), skin, 5, (1.0, 1.05, .92), .01, smooth_=True)
            for sx in (-1, 1):
                ico(.17, P(H + V((sx * .25, -.45, .53))), throat, 4, (1.15, .75, .75), smooth_=True)
                ico(.045, P(H + V((sx * .24, -.60, .52))), eyem, 3, smooth_=True)
                tube([P(H + V((sx * x, y, z))) for x, y, z in ((.03, -.60, .57), (.24, -.63, .68), (.47, -.46, .72), (.60, -.15, .62))], [.025, .065, .048, .008], skin)
                tube([P(H + V((sx * .05, -.66, .36))), P(H + V((sx * .10, -.66, .27)))], [.022, .01], throat)
            for k in range(9):
                a = k / 8
                base = H + V((0, -.1 + a * 1.5, .98 - a * a * .9))
                cyl(P(base), P(base + V((0, .24, .55 - .2 * a))), .095, .002, claw, 7)
            for i in range(150):
                a = random.uniform(-.2, 3.34)
                p = H + V((math.cos(a) * random.uniform(.3, .58), .1 + math.sin(a) * .5, .75 + random.uniform(-.1, .25)))
                q = p + V((math.cos(a) * random.uniform(.15, .45), random.uniform(-.1, .2), -random.uniform(.8, 2.4)))
                cyl(P(p), P(q), .013, .002, hair, 4)
            up = [H + V((t * .56, -.60 + .36 * t * t, .12 - .07 * t * t + .03 * math.cos(t * 9))) for t in (i / 24 * 2 - 1 for i in range(25))]
            lo = [H + V((t * .50, -.56 + .34 * t * t, -1.30 + .46 * t * t)) for t in (i / 24 * 2 - 1 for i in range(25))]
            for i in range(1, 24):
                ln = random.uniform(.15, .36) * (1.55 if i in (7, 17) else 1)
                cyl(P(up[i] + V((0, -.04, -.03))), P(up[i] + V((random.uniform(-.04, .04), -.07, -ln))), .042, .002, tooth, 8)
            tube([P(p) for p in up], .082, gum)
            tube([P(p + V((0, .03, .068))) for p in up], .056, skin)
        jaw = self.J('jaw', (0, -1.5, 7.8), head)
        self.jaw_base = jaw.location.copy()
        with self.at(jaw) as P:
            for i in range(1, 24):
                ln = random.uniform(.15, .36) * (1.55 if i in (7, 17) else 1)
                cyl(P(lo[i] + V((0, -.04, .05))), P(lo[i] + V((random.uniform(-.04, .04), -.08, ln * .9))), .042, .002, tooth, 8)
            tube([P(p) for p in lo], .108, gum)
            tube([P(p + V((0, .05, -.09))) for p in lo], .082, skin)
        root_t = H + V((0, -.25, -.95))
        tongue = self.J('tongue', root_t, jaw)
        with self.at(tongue) as P:
            pts = [P(root_t)] + [P(H + V((math.sin(k * .8) * .09, -.3 - k * .085, -.9 - (k * .14) ** 1.6))) for k in range(1, 8)]
            tube(pts, [.155, .145, .125, .11, .092, .072, .052, .012], gum)
        gape = self.J('gape', H + V((0, 0, .15)), head)
        with self.at(gape) as P:
            for sx in (-1, 1):
                tube([P(H + V((sx * x, y, z))) for x, y, z in ((.54, -.12, .34), (.58, -.30, -.1), (.50, -.30, -.7), (.48, -.26, -1.12))], [.135, .068, .052, .092], skin)
                for k in range(3):
                    z = -.1 - k * .34
                    tube([P(H + V((sx * .57, -.34, z))), P(H + V((sx * .66, -.30, z + .10))), P(H + V((sx * .72, -.18, z + .06)))], [.03, .018, .002], skin)
            ico(.52, P(H + V((0, -.02, -.45))), throat, 4, (1.0, .6, 1.45), smooth_=True)
        with self.at(head) as P:
            light('POINT', P(H + V((0, -1.8, -.9))), '#ffc48c', 45, .4, shadow=False)
            light('POINT', P(H + V((-2.5, .5, 1.2))), '#8ea4ff', 160, .4, shadow=False)

    def mouth(self, k):
        """0 = almost closed, 1 = wide open, >1 = stretched"""
        g = .22 + .78 * k
        self.j['gape'].scale = (1, 1, g)
        self.j['jaw'].location = self.jaw_base + V((0, 0, 1.45 * (1 - g)))
        self.j['tongue'].scale = (1, 1, clamp(k, .05, 1.0))

    STEP, DUTY = 4.4, .66        # local distance per full cycle, share of the cycle each foot is planted

    def pose(self, t, walk=None, amp=1.0, mouth=None, tilt=0.0, turn=0.0, stoop=0.0, reach=0.0):
        """walk = world distance travelled (None = standing). Planted feet never slide as long
        as the root advances by the same distance (use walk_from)."""
        j = self.j
        b = math.sin(t * 1.5)
        if walk is None:
            p, w = 0.0, 0.0
        else:
            p, w = walk / self.root.scale.x / self.STEP, 1.0
        drop = .55 * w
        hips = V((0, .1, 4.6)) + V((-.24 * w * math.sin(TAU * (p - .08)), 0,
                                     -drop - .11 * w * math.cos(2 * TAU * p) + .03 * b * (1 - w)))
        j['hips'].location = hips
        for n, sx, off in (('l', -1, 0.0), ('r', 1, .5)):
            if walk is None:
                toe = V((sx * 1.3, -.55, .08))
            else:
                toe = self._foot(sx, (p + off) % 1.0, amp)
            self._ik(n, sx, hips, toe)
        c = math.cos(TAU * p - .6) * w
        cl = math.cos(TAU * p - 1.1) * w
        for n, ph in (('l', 1), ('r', -1)):
            j['s' + n].rotation_euler = (.23 * ph * c - reach, ph * (.05 + .035 * b + reach * .3), 0)
            j['e' + n].rotation_euler = (-.2 - .16 * max(0, -ph * cl) - reach * .5 + .03 * math.sin(t * 2.1 + ph), 0, 0)
        sway = math.sin(TAU * p) * w
        j['torso'].rotation_euler = (stoop + .02 * b + .06 * w + .025 * math.cos(2 * TAU * p - .7) * w,
                                     .045 * sway, .085 * math.cos(TAU * p - .3) * w)
        j['head'].rotation_euler = (-stoop * .8 - .05 * w - .03 * math.cos(2 * TAU * p - 1.4) * w + .025 * math.sin(t * 1.1),
                                    tilt + .06 * math.sin(t * .8 + 1) - .035 * sway,
                                    turn - .07 * math.cos(TAU * p - .9) * w)
        j['tongue'].rotation_euler = (.08 * math.sin(t * 5.3), .22 * math.sin(t * 4.1), 0)
        if mouth is not None:
            self.mouth(mouth)

    def _foot(self, sx, ph, amp):
        L, d = self.STEP, self.DUTY
        y0, z0 = -.3, .08
        if ph < d:
            return V((sx * 1.05, y0 + L * (ph - d / 2), z0))
        u = (ph - d) / (1 - d)
        u2, u3 = u * u, u * u * u
        p0, p1, m = y0 + L * d / 2, y0 - L * d / 2, L * (1 - d)
        y = (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m
        lift = math.sin(math.pi * u) ** 1.6 * .95 * amp
        return V((sx * (1.05 + .28 * math.sin(math.pi * u)), y, z0 + lift))

    def _ik(self, n, sx, hips, toe):
        h, k = self.j['h' + n], self.j['k' + n]
        rest_toe = V((sx * 1.3, -.55, .08))
        va = self.rest[k] - self.rest[h]
        vb = rest_toe - self.rest[k]
        a, b = va.length, vb.length
        H = hips + self.rest[h] - self.rest[self.j['hips']]
        line = toe - H
        d = clamp(line.length, abs(a - b) + .02, a + b - .015)
        line.normalize()
        pole = V((sx * .45, -1.0, 0))
        perp = (pole - line * pole.dot(line)).normalized()
        cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)
        K = H + line * (a * cosA) + perp * (a * math.sqrt(1 - cosA * cosA))

        def frame(v):
            x = v.normalized()
            y = (pole - x * pole.dot(x)).normalized()
            return Matrix((x, y, x.cross(y))).transposed()
        qh = (frame(K - H) @ frame(va).transposed()).to_quaternion()
        qk = (frame(H + line * d - K) @ frame(vb).transposed()).to_quaternion()
        h.rotation_mode = k.rotation_mode = 'QUATERNION'
        h.rotation_quaternion = qh
        k.rotation_quaternion = qh.inverted() @ qk

    def walk_from(self, t, x, y, heading, dist, z=0.0, **kw):
        """walk in a straight line from (x, y); heading 0 = towards -Y"""
        self.put(x + math.sin(heading) * dist, y - math.cos(heading) * dist, z, heading)
        self.pose(t, walk=dist, **kw)

    def put(self, x, y, z=0.0, rot=None):
        self.root.location = (x, y, z)
        if rot is not None:
            self.root.rotation_euler.z = rot


class Goat(Rig):
    def __init__(self, pos=(0, 0), rot=0.0, scale=1.15):
        fur = mat('fur', '#f4ecd8', .95, tex=tex_noise('fur', '#e2d4b4', '#fffaf0', cells=18, speck=.16), tile=2.2, bump=.8, spec=.1)
        brown, cream = C('#7a4a24', .85), C('#d9bd8c', .85)
        black = C('#0c0806', .2, spec=.7)
        self._start(pos, rot, scale)
        body = self.J('body', (0, .1, .75), self.root)
        with self.at(body) as P:
            box((.62, 1.15, .62), P((0, .1, .86)), fur, bevel=.2, seg_=4)
            box((.40, .50, .10), P((0, .30, 1.15)), brown, bevel=.05)
        tail = self.J('tail', (0, .66, 1.05), body)
        with self.at(tail) as P:
            tube([P((0, .66, 1.05)), P((0, .84, 1.32))], [.09, .025], fur)
        neck = self.J('neck', (0, -.42, 1.02), body)
        with self.at(neck) as P:
            box((.34, .34, .52), P((0, -.48, 1.16)), fur, (.5, 0, 0), bevel=.12, seg_=3)
            tube([P((-.21, -.47, 1.17)), P((0, -.67, 1.04)), P((.21, -.47, 1.17))], .045, C('#e8232f', .5))
            self.bell = live(empty(P((0, -.70, 1.02))))
            with group(self.bell):
                cyl((0, 0, 0), (0, 0, -.20), .05, .12, C('#e0a021', .28, metal=1.0), 14)
        head = self.J('head', (0, -.56, 1.36), neck)
        with self.at(head) as P:
            box((.52, .50, .46), P((0, -.64, 1.50)), fur, bevel=.17, seg_=4)
            box((.34, .34, .27), P((0, -.94, 1.39)), cream, bevel=.11, seg_=3)
            box((.14, .04, .08), P((0, -1.12, 1.45)), brown, bevel=.02)
            tube([P((-.09, -1.11, 1.33)), P((0, -1.12, 1.31)), P((.09, -1.11, 1.33))], .012, black, 1)
            for s in (-1, 1):
                ico(.092, P((s * .17, -.875, 1.60)), black, 3, smooth_=True)
                ico(.026, P((s * .14, -.96, 1.635)), glow('#ffffff', 1.3), 2)
                tube([P((s * .14, -.52, 1.72)), P((s * .20, -.34, 2.02)), P((s * .28, -.13, 1.96))], [.08, .052, .008], cream)
                box((.32, .09, .18), P((s * .42, -.58, 1.55)), brown, (0, s * .38, 0), bevel=.05)
            tube([P((0, -.90, 1.24)), P((0, -.86, 1.00))], [.07, .006], cream)
        for i, (s, y) in enumerate(((-1, -.3), (1, -.3), (-1, .48), (1, .48))):
            h = self.J(f'h{i}', (s * .2, y, .68), body)
            with self.at(h) as P:
                box((.18, .20, .34), P((s * .2, y, .52)), fur, bevel=.07)
            k = self.J(f'k{i}', (s * .2, y, .37), h)
            with self.at(k) as P:
                box((.15, .17, .30), P((s * .2, y, .24)), fur, bevel=.05)
                box((.19, .22, .14), P((s * .2, y - .01, .07)), brown, bevel=.04)

    def pose(self, t, gait=None, amp=1.0, look=0.0):
        """gait = distance travelled, None = standing"""
        j = self.j
        a = 0.0 if gait is None else amp
        p = 0.0 if gait is None else gait / 1.5 * TAU
        for i in range(4):
            ph = p + (0, math.pi, math.pi, 0)[i]
            j[f'h{i}'].rotation_euler.x = math.sin(ph) * .55 * a
            j[f'k{i}'].rotation_euler.x = max(0, math.cos(ph)) * 1.0 * a * (1 if i < 2 else -.5)
        j['body'].location = V((0, .1, .75 + abs(math.sin(p)) * .10 * a + .008 * math.sin(t * 2.4)))
        j['neck'].rotation_euler = (.12 * math.sin(t * 1.9) * (1 - a) + .08 * math.sin(2 * p) * a, 0, look)
        j['head'].rotation_euler = (.06 * math.sin(t * 3.1), .12 * math.sin(t * 1.3), look * .6)
        j['tail'].rotation_euler.y = .5 * math.sin(t * 9)
        self.bell.rotation_euler.y = .35 * math.sin(t * 8 + p)

    def put(self, x, y, z=0.0, rot=None):
        self.root.location = (x, y, z)
        if rot is not None:
            self.root.rotation_euler.z = rot
