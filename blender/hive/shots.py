"""Cameras, looks and character animation for the hook. Times are those of the reference video."""
from hive import *
import street
CUTS = [(-1, 2.599, 'S1'), (2.599, 4.466, 'S2'), (4.466, 6.316, 'S3'), (6.316, 8.366, 'S4'), (8.366, 11, 'S5')]
def shot_of(t): return next((s for a, b, s in CUTS if a <= t < b), 'S5')
KID = Vector((-29.2, 2.8, 0)); DECK = 44.5

# (t, camera, target point, where that point falls in the frame (u,v from top-left), vertical fov, roll)
KEYS = {
 'S1': [(0.0, (-34.9, 1.6, 50.1), (0, 0, 55.6), .63, .42, 71, 0), (.35, (-35.7, 1.5, 50.3), (0, 0, 55.6), .63, .42, 70, 0), (.9, (-41.2, -.1, 53.0), (0, 0, 55.6), .625, .425, 62.5, 0), (1.3, (-46.0, -1.0, 55.2), (0, 0, 55.6), .62, .43, 56, 0), (2.4, (-53.0, -2.1, 58), (0, 0, 55.6), .61, .44, 52, 0), (2.6, (-54, -2.3, 58.4), (0, 0, 55.6), .61, .44, 51.5, 0)],
 'S2': [(2.6, (-23.0, 1.5, 34.5), (0, 0, 54.5), .52, .47, 86, 0), (3.5, (-23.4, 1.2, 36.5), (0, 0, 54.5), .53, .545, 85, 0), (4.4, (-23.6, .8, 39), (0, 0, 54.5), .53, .60, 84, 0)],
 'S3': [(4.4, (-22.6, 7.9, 57), (0, 0, 55.4), .50, .465, 53, 0), (5.2, (-21.5, 1.1, 60.5), (0, 0, 55.4), .50, .455, 51.5, 0), (6.3, (-18.2, -8.2, 63.4), (0, 0, 55.4), .50, .46, 51, 0)],
 'S4': [(6.2, (-20.5, 3, 96), (0, 0, 57), .52, .465, 74, 5), (7.2, (-19.8, 0, 96.5), (0, 0, 57), .50, .485, 73, 0), (8.4, (-19.0, -3, 96.5), (0, 0, 57), .48, .51, 72, -5)],
}
def lerp(ks, t):
    ts = [k[0] for k in ks]; t = min(max(t, ts[0]), ts[-1]); i = max(0, min(len(ks) - 2, int(np.searchsorted(ts, t, 'right')) - 1)); F = lambda k: np.array([x for q in k[1:] for x in (q if hasattr(q, '__len__') else (q,))], float)
    V = [F(k) for k in ks]; h = ts[i + 1] - ts[i]; u = (t - ts[i]) / h
    def tan(j): return (V[1] - V[0]) / (ts[1] - ts[0]) if j == 0 else (V[-1] - V[-2]) / (ts[-1] - ts[-2]) if j == len(V) - 1 else (V[j + 1] - V[j - 1]) / (ts[j + 1] - ts[j - 1])
    a, b = tan(i) * h, tan(i + 1) * h; v = (2 * u**3 - 3 * u**2 + 1) * V[i] + (u**3 - 2 * u**2 + u) * a + (-2 * u**3 + 3 * u**2) * V[i + 1] + (u**3 - u**2) * b
    return v[:3], v[3:6], v[6], v[7], v[8], v[9]
def aim(cam, pos, P, u, v, fov, roll):
    """places P at (u,v) of the 9:16 frame"""
    cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(fov); ty = math.tan(math.radians(fov) / 2); tx = ty * 9 / 16; d = (Vector(P) - Vector(pos)).normalized(); x = (u - .5) * 2 * tx; y = (.5 - v) * 2 * ty
    yaw = atan2(d.y, d.x) + math.atan(x / math.sqrt(1 + y * y) if abs(x) > 1e-6 else 0); pit = math.asin(d.z) - math.atan(y)
    for _ in range(8): # refine
        f = Vector((cos(pit) * cos(yaw), cos(pit) * sin(yaw), sin(pit))); r = Vector((sin(yaw), -cos(yaw), 0)); up = r.cross(f); k = d.dot(f); yaw += math.atan(x - d.dot(r) / k) / max(.35, cos(pit)); pit += math.atan(d.dot(up) / k - y)
    f = Vector((cos(pit) * cos(yaw), cos(pit) * sin(yaw), sin(pit))); r = Vector((sin(yaw), -cos(yaw), 0)); up = r.cross(f); a = math.radians(roll); r, up = r * cos(a) + up * sin(a), up * cos(a) - r * sin(a); m = Matrix((r, up, -f)).transposed().to_4x4(); m.translation = Vector(pos); cam.matrix_world = m

def light(name, kind, loc, energy, color, size=1.0, rot=None, shadow=True, angle=None):
    L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = hexc(color)[:3]; L.use_shadow = shadow
    if kind == 'AREA': L.shape = 'DISK'; L.size = size
    elif kind == 'SUN': L.angle = angle or .02
    else: L.shadow_soft_size = size
    o = bpy.data.objects.new(name, L); o.location = loc; o.rotation_euler = rot or (0, 0, 0); bpy.context.scene.collection.objects.link(o); return o
def build_lights():
    light('D_sun', 'SUN', (0, 0, 130), 3.6, '#ffe2a0', rot=(.30, .34, 0), angle=.03); light('X_sun', 'SUN', (0, 0, 130), 10, '#ffdca0', rot=street.SUNROT, angle=.012); light('D_top', 'AREA', (0, 0, 118), 90000, '#ffe4a4', 40); light('D_fill', 'POINT', (-10, 0, 72), 9000, '#ffd9a0', 6, shadow=False)
    light('N_lan', 'POINT', (0, 0, 57), 6000, '#ff9230', 2.2); light('N_moon', 'AREA', (0, 0, 118), 26000, '#5a80ff', 38); light('N_low', 'POINT', (0, 0, 16), 26000, '#2a8ad8', 5); light('N_fill', 'POINT', (-14, 0, 80), 5200, '#8a78ff', 7, shadow=False)
LOOKS = {
 'day': dict(sky='#fff0c4', amb=('#fff0c0', .62), haze=dict(Z0=60, Z1=114, DLOW=.002, DHIGH=.016, NEAR=16, CLOW='#8a7a24', CHIGH='#dcc070'), night=0),
 'up': dict(sky='#fff6dc', amb=('#fff0c0', .62), haze=dict(Z0=66, Z1=118, DLOW=.002, DHIGH=.010, NEAR=16, CLOW='#8a7a24', CHIGH='#dcc070'), night=0),
 'night': dict(sky='#0a1450', amb=('#b0a4c0', .26), haze=dict(Z0=20, Z1=100, DLOW=.007, DHIGH=.001, NEAR=24, CLOW='#0a3a50', CHIGH='#301c50'), night=1),
 'street': dict(sky='#ffe0a0', amb=('#ffdcb0', .58), haze=dict(Z0=60, Z1=100, DLOW=0, DHIGH=0, NEAR=100, CLOW='#a86a24', CHIGH='#ffd878'), night=0),
 'down': dict(sky='#0a1450', amb=('#c0b8d0', .28), haze=dict(Z0=2, Z1=60, DLOW=.0035, DHIGH=.0, NEAR=40, CLOW='#0a3a48', CHIGH='#1a1c50'), night=1)}
SHOTLOOK = {'S1': 'day', 'S2': 'up', 'S3': 'night', 'S4': 'down', 'S5': 'street'}
def look(name, t):
    L = LOOKS[name]; set_globals(L['night'], t, L['haze']); S = bpy.context.scene; w = S.world or bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True; T = w.node_tree; T.nodes.clear(); n = N(T); lp = n.new('ShaderNodeLightPath'); bg = n.new('ShaderNodeBackground'); n.put(bg.inputs[0], n.mix(lp.outputs['Is Camera Ray'], hexc(L['amb'][0]), hexc(L['sky']))); n.put(bg.inputs[1], n.math('ADD', n.mul(lp.outputs['Is Camera Ray'], 1.0 - L['amb'][1]), L['amb'][1])); o = n.new('ShaderNodeOutputWorld'); T.links.new(bg.outputs[0], o.inputs[0])
    for ob in S.objects:
        if ob.name[:2] in ('D_', 'N_', 'X_'): ob.hide_render = ob.name[0] != ('X' if name == 'street' else 'N' if L['night'] else 'D')

def split_back(names, half=.75, z0=30, z1=100):
    """moves what lies behind the hook camera to *_back objects so S1 can look through the trunk"""
    import bmesh
    for nm in names:
        o = bpy.data.objects[nm]; me = o.data; inb = lambda c: abs(atan2(c.y, c.x)) > pi - half and z0 < c.z < z1 and c.x < -17; me2 = me.copy()
        for m, keep in ((me, False), (me2, True)):
            bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.delete(bm, geom=[f for f in bm.faces if inb(f.calc_center_median()) != keep], context='FACES'); bm.to_mesh(m); bm.free()
        place(me2, name=nm + '_back')

def build_deck(cam):
    """plank balcony of the hook with its rail, flowers and berries"""
    b = M([planks('deckp', .8, ('#a8541a', '#d8842c', '#f0a848')), simple('drail', '#7a3a10', .6, 0, 0, .3), simple('rope', '#f0d8a0', .7, .06, .16), simple('dlip', '#8a4a18', .6, 0, 0, .3)])
    # the reference balcony is a pointed prow: its floor edge was projected from the frames at 1.8 and 2.4 s
    EDGE = [(-52, 11.0), (-36, 9.6), (-28.4, 7.7), (-22.6, 5.8), (-14.5, 3.15), (-19.7, -1.9), (-24.5, -6.6), (-32, -10.8), (-52, -12.0)]; TIP = 4
    left = np.array(EDGE[:TIP + 1]); right = np.array(EDGE[TIP:]); yl = lambda x: np.interp(x, left[:, 0], left[:, 1]); yr = lambda x: np.interp(x, right[::-1, 0], right[::-1, 1])
    X0 = 6.0; G = np.array([[[x, yr(x) * (1 - f) + yl(x) * f, DECK] for f in np.linspace(0, 1, 40)] for x in np.linspace(-70, -14.5, 70)]); b.grid(G, 0, False, uv=[[(atan2(p[1], X0 - p[0]) * 34, p[0]) for p in row] for row in G])
    Q = lambda p, z: (float(p[0]), float(p[1]), DECK + z); posts = []
    for p0, p1 in zip(EDGE[:-1], EDGE[1:]):
        p0, p1 = np.array(p0), np.array(p1); L = np.linalg.norm(p1 - p0); n = max(1, int(round(L / 6.8)))
        posts += [p0 * (1 - k / n) + p1 * k / n for k in range(n)]
    posts.append(np.array(EDGE[-1]))
    for p in posts: b.tube([Q(p, 0), Q(p, 2.45)], .34, 1, 16); b.ball(Q(p, 2.75), .52, 1, 20, 14); b.tube([Q(p, 2.2), Q(p, 2.34)], .44, 1, 16)
    b.tube([Q(p, -.25) for p in posts], .34, 3, 10); b.tube([Q(p, .4) for p in posts], .36, 1, 10)
    for p0, p1 in zip(posts[:-1], posts[1:]):
        for z, sag in ((1.2, .35), (2.05, .45)): b.tube([Q(p0 * (1 - u) + p1 * u, z - 4 * sag * u * (1 - u)) for u in np.linspace(0, 1, 16)], .2, 2, 10)
    b.obj('deck'); r = random.Random(3); aim(cam, *lerp(KEYS['S1'], 2.4)); mats = [simple('stemG', '#3c8a24', .6), simple('fl0', '#f0641c', .5, .06), simple('fl1', '#e0282c', .5, .06), simple('fl2', '#f04a6a', .5, .06), simple('fl3', '#fff4e4', .5, .06), simple('ball', '#ffc21c', .35, .2, .7), simple('cr', '#a8601c', .7, 0, 0, .3), leafmat()]; b = M(mats)
    for k in range(20):
        q = unproject(cam, r.uniform(.70, .90), r.uniform(.862, .895), DECK); x, y = q.x, q.y; h = r.uniform(.45, 1.2); b.tube([(x, y, DECK), (x + r.uniform(-.2, .2), y + r.uniform(-.2, .2), DECK + h)], .035, 0, 4); c = 1 + r.randrange(4); X = b.X; b.X = Matrix.Translation((x, y, DECK + h)) @ Matrix.Rotation(-.5, 4, 'Y')
        for q in range(6): b.ball((.25 * cos(q * pi / 3), .25 * sin(q * pi / 3), 0), (.19, .19, .06), c, 8, 5)
        b.ball((0, 0, .04), .13, 5, 8, 6); b.X = X
        for q in range(3): a = r.uniform(0, 6.3); d = Vector((cos(a), sin(a), 0)); w = Vector((-d.y, d.x, 0)) * .14; p0 = Vector((x, y, DECK)); b.add([p0 - w * .4, p0 + d * .75 + Vector((0, 0, h * .6)) - w * 1.3, p0 + d * 1.6 + Vector((0, 0, h * .55)), p0 + d * .75 + Vector((0, 0, h * .6)) + w * 1.3, p0 + w * .4], [(0, 1, 2, 3, 4)], 7, False)
        for q in range(3): a = r.uniform(0, 6.3); b.add([(x, y - .05, DECK), (x, y + .05, DECK), (x + .3 * cos(a), y + .3 * sin(a), DECK + h * .8)], [(0, 1, 2)], 7, False)
    q = unproject(cam, .845, .955, DECK); cx, cy = q.x, q.y
    for s in (-1, 1): b.box((cx + s * .85, cy, DECK + .55), (.12, 1.8, 1.0), 6, b=.03); b.box((cx, cy + s * .85, DECK + .55), (1.8, .12, 1.0), 6, b=.03)
    for k in range(60): b.ball((cx + r.uniform(-.7, .7), cy + r.uniform(-.7, .7), DECK + .95 + r.uniform(0, .3)), .2, 2, 9, 7)
    b.obj('flowers')

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True); H = build_hive(); c = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(co); bpy.context.scene.camera = co; c.clip_start = .1; c.clip_end = 400; build_deck(co); split_back(['wall', 'terraces', 'mossbrackets', 'fences', 'vines']); build_lights()
    o, arms = hero_back(); o.location = (KID.x, KID.y, DECK + .02)
    for a, s in arms: a.rotation_euler = (0, 0, 0)
    df, W = dragonfly(); l1, _ = ladybug('#d81c14', '#2a50d0', 'red'); l2, _ = ladybug('#f07a14', '#e8d8b0', 'org'); street.build(H)
    foreground(H); night_extras(bpy.data.objects['cam'])
    for ob in bpy.data.objects:
        if ob.name.startswith(('lantern_', 'flies', 'rays')): ob.visible_shadow = False
def show(names, on):
    for ob in bpy.data.objects:
        if ob.name.startswith(names): ob.hide_render = not on
def unproject(cam, u, v, z):
    """world point at height z seen at (u,v)"""
    ty = math.tan(cam.data.angle / 2); m = cam.matrix_world; d = m.to_3x3() @ Vector(((u - .5) * 2 * ty * 9 / 16, (.5 - v) * 2 * ty, -1)); o = m.translation; return o + d * ((z - o.z) / d.z)
def at(cam, u, v, dist):
    ty = math.tan(cam.data.angle / 2); m = cam.matrix_world; return m.translation + m.to_3x3() @ Vector(((u - .5) * 2 * ty * 9 / 16, (.5 - v) * 2 * ty, -1)) * dist
def night_extras(cam):
    """branch roots that grip the lantern cap, and the hollow that opens to the night sky (shots 3 and 4)"""
    b = M([bpy.data.materials['branch']])
    for a, R, H in BR:
        P = lambda t: np.array(((.78 + (R - .78) * t) * cos(a + .05 * sin(5 * t)), (.78 + (R - .78) * t) * sin(a + .05 * sin(5 * t)), LAN + 5.45 + H * t ** .92 + .35 * sin(9 * t + a))); q = P(0); b.tube([(.22 * cos(a), .22 * sin(a), LAN + 4.75), (.5 * cos(a), .5 * sin(a), LAN + 4.95), tuple(q), tuple(P(.03))], [.10, .15, .18, .185], 0, 9)
    b.obj('brroot'); b = M([glowball('nightsky', '#0c3ab0', .55), simple('hollow', '#3a1a0a', .8, 0, 0, .3), glowball('nightstar', '#e8f4ff', 1.2)]); r = random.Random(2)
    for t, u, v, w, h in ((5.2, .635, .10, 2.3, 4.2), (4.6, .27, .22, 1.8, 3.4), (5.9, .16, .13, 2.0, 3.6)):
        aim(cam, *lerp(KEYS['S3'], t)); p = at(cam, u, v, 40); a = atan2(p.y, p.x); R = float(wall_r(a, p.z)) - .75; b.X = facing((R * cos(a), R * sin(a), p.z), (-cos(a), -sin(a), 0)); E = [(0, w * cos(q) * (1 + .1 * sin(3 * q)), h * sin(q) * (1 + .06 * sin(5 * q))) for q in np.linspace(0, 2 * pi, 40)]
        b.add([(.05, y, z) for _, y, z in E[:-1]], [tuple(range(39))], 0, False); b.tube(E, .55, 1, 9, False); [b.ball((.12, r.uniform(-.7, .7) * w, r.uniform(-.7, .7) * h), .07, 2, 6, 5) for _ in range(9)]
    b.X = Matrix(); b.obj('hollows')
def foreground(H):
    """big roofs and glowing mushrooms right under the overhead camera, placed where the reference has them"""
    cam = bpy.data.objects['cam']; aim(cam, *lerp(KEYS['S2'], 3.5)); b = M([simple('bp', '#c8812e', .65, 0, .05, .3), simple('rope', '#f0d8a0', .7, .06, .16), simple('bp2', '#a86220', .65, 0, .05, .3)])
    bridge(b, at(cam, .16, -.10, 17), at(cam, 1.2, .24, 13), .3, 2.6, step=.62, big=True); bridge(b, at(cam, -.12, .36, 22), at(cam, .24, -.08, 26), .5, 1.6); b.obj('bridge_S2')
    aim(cam, *lerp(KEYS['S4'], 7.2)); g = dict(zip(('cyan', 'violet', 'orange', 'pink', 'blue'), H['glows'])); hd = {m.name: m for m in H['houses']}
    b = M([planks(), simple('lipwood', '#6e3414', .7, 0, .03, .3), moss(), grass()]); A = np.linspace(pi - 1.25, pi + 1.25, 90); lip = 24.6 + 1.5 * np.sin(A * 7) + .8 * np.sin(A * 13); z = 74 + .5 * np.sin(A * 5); rows = []; uv = []
    for f in np.linspace(0, 1, 6): r = lip * (1 - f) + 34 * f; rows.append(np.stack([r * np.cos(A), r * np.sin(A), z], 1)); uv.append(np.stack([A * 27, r], 1))
    b.grid(rows, lambda r, c: 3 if (r > 1) == (sin(c * .22) > .55) and sin(c * .22) > .1 else 0, False, uv=uv); b.tube(rows[0] - np.array((0, 0, .15)), .3, 1, 8); b.obj('fg4_shelf')
    for k, u, v, s in (('cyan', .83, .855, 1.75), ('violet', .945, .895, .9), ('cyan', .99, .96, 1.5), ('orange', .655, .89, .75), ('pink', .375, .955, .65), ('violet', .44, .82, .55), ('orange', .65, .80, .55)): s *= .38; p = unproject(cam, u, v, 74 + 2.4 * s); place(g[k], (p.x, p.y, 74), .4, s, name='fg4_' + k)
    for k, u, v, s, c in (('h_star', .06, .855, 2.0, '#e0187a'), ('h_mush', .29, .845, 1.0, '#8a2a14'), ('h_star', .215, .795, .9, '#2fae3e'), ('h_star', .145, .755, 1.1, '#2a7ae0'), ('h_star', .65, .845, 1.15, '#d02a90'), ('h_beehive', .35, .985, 1.6, '#7a36d8'), ('h_beehive', .51, .985, 1.35, '#e0389a'), ('h_cottage', .91, .82, 1.0, '#a02ac8'), ('h_cottage', .69, .955, 1.1, '#8a2a14')): s *= .39; p = unproject(cam, u, v, 74 + 3 * s); place(hd[k], (p.x, p.y, 74), .3 * (u > .5) - .15, s, hexc(c), 'fg4_' + k); [place(g[q], (p.x + dx, p.y + dy, 74), 0, .22, name='fg4_tiny') for q, dx, dy in (('violet', .9, .4), ('cyan', -.7, -.9), ('blue', .2, 1.1))]
    aim(cam, *lerp(KEYS['S4'], 8.2)); p0, p1 = at(cam, -.04, 1.04, 17), Vector((0, 0, LAN + 5.6)); r = random.Random(8); b = M([bpy.data.materials['branch'], leafmat()]); P = [p0.lerp(p1, u) + Vector((0, 0, .5 * sin(u * 7))) for u in np.linspace(0, 1, 24)]; b.tube([p0.lerp(p1, u) + Vector((0, 0, .5 * sin(u * 7) if u > 0 else 0)) for u in np.linspace(-.42, -.03, 8)] + P, [.6 - .34 * u for u in np.linspace(-.42, -.03, 8)] + [.6 - .34 * u for u in np.linspace(0, 1, 24)], 0, 10)
    for q in P[1:14]: [leaf(b, np.array(q) + (r.uniform(-.3, .3), r.uniform(-.3, .3), .2), r.uniform(.4, .8), 1) for _ in range(3)]
    b.obj('fg4_branch')
def heading(p0, p1): return atan2(p1[1] - p0[1], p1[0] - p0[0])
MAGIC = False                        # switched on when act 1 itself is rendered, not when other acts borrow its cameras
def magic(s, t, cam):
    """what floats in the air of every shot of act 1: butterflies crossing in front of the camera, petals or fireflies, light"""
    if not MAGIC: return
    from fx import flock, drift, air, sun
    bpy.context.view_layer.update()
    if s == 'S1':
        flock(cam, s, t, [('blue', .052, [(-.3, 1.08, .60, 15), (.6, .86, .50, 17), (1.4, .66, .42, 20), (2.0, .56, .30, 23), (2.8, .36, .16, 26)]), ('orange', .046, [(-.3, -.06, .38, 20), (.7, .14, .32, 21), (1.6, .26, .38, 23), (2.8, .10, .30, 24)]), ('pink', .030, [(-.3, .45, .60, 30), (1, .60, .56, 30), (2.8, .78, .50, 32)]), ('yellow', .030, [(-.3, .3, .16, 30), (1.2, .44, .20, 32), (2.8, .62, .12, 34)])])
        drift(cam, s, t, 26, ('#ffd850', '#ff9ac8', '#a8e040'), .0075, (14, 44), .06, 3); air(cam, s, t, [('rays', '#ffe49a', .22, 46), ('rays', '#fff0c0', .08, 13)])
    if s == 'S2':
        flock(cam, s, t, [('yellow', .046, [(2.4, .10, .78, 18), (3.2, .26, .66, 20), (4.0, .30, .52, 24), (4.7, .44, .40, 28)]), ('blue', .042, [(2.4, 1.05, .62, 20), (3.3, .84, .54, 22), (4.7, .66, .36, 28)]), ('pink', .030, [(2.4, .6, .8, 28), (4.7, .74, .66, 30)])]); drift(cam, s, t, 22, ('#ffd850', '#a8e040'), .0075, (14, 44), .06, 4)
    if s in ('S3', 'S4'):
        flock(cam, s, t, [('blue', .046, [(4.3, -.05, .56, 18), (5.2, .16, .46, 19), (6.2, .20, .30, 22), (7.4, .16, .44, 22), (8.6, .30, .30, 26)]), ('violet', .042, [(4.3, 1.06, .62, 20), (5.4, .86, .56, 21), (6.2, .80, .44, 23), (7.2, .84, .34, 24), (8.6, .66, .24, 28)])]); drift(cam, s, t, 44, ('#ffe08a', '#7af0ff'), .0036, (12, 44), -.05, 5, glow=6.0); air(cam, 'S3', t, [('rays', '#6ab0ff', .16, 40)])
    if s == 'S5':
        flock(cam, s, t, [('blue', .062, [(8.2, -.08, .52, 10), (8.9, .16, .42, 11), (9.6, .34, .34, 13), (10.6, .56, .22, 16)]), ('pink', .046, [(8.2, .55, .40, 18), (9.2, .40, .30, 18), (10.6, .16, .20, 18)]), ('orange', .046, [(8.2, 1.1, .30, 14), (9.4, .84, .36, 15), (10.6, .70, .30, 17)])]); drift(cam, s, t, 24, ('#ffd850', '#ff9ac8', '#a8e040'), .0080, (9, 30), .07, 6); air(cam, s, t, [('rays', '#ffe49a', .26, 40), ('rays', '#fff0c0', .09, 10)])
def pose(t):
    s = shot_of(t); look(SHOTLOOK[s], t); cam = bpy.data.objects['cam']
    for ob in bpy.data.objects:
        if ob.type in ('MESH', 'EMPTY'): ob.hide_render = ob.name.startswith('fx') or ob.name.startswith('st_') != (s == 'S5')
    if s == 'S5': street.pose(t, cam, aim); magic(s, t, cam); return
    aim(cam, *lerp(KEYS[s], t)); magic(s, t, cam); S1 = s == 'S1'; night = s in ('S3', 'S4')
    show(('deck', 'flowers', 'hero'), S1); show(('arm',), S1); show(('wall_back', 'terraces_back', 'mossbrackets_back', 'fences_back', 'vines_back'), s not in ('S1', 'S2')); show(('rays',), not night); show(('dbridges',), s == 'S1'); show(('bridge_S2',), s == 'S2'); show(('nbridges',), s in ('S1', 'S4'))
    show(('fg4_',), s == 'S4'); show(('brroot',), s in ('S2', 'S3', 'S4')); show(('hollows',), s == 'S3')
    for q in ('S1', 'S2', 'S3', 'S4'): show(('fall_' + q, 'foam_' + q), q == s)
    for ob in bpy.data.objects:
        if ob.name.startswith(('h_', 'tree_')): c = ob.location; ob.hide_render = (s in ('S1', 'S2') and abs(atan2(c.y, c.x)) > pi - .79 and 30 < c.z < 100) or (s == 'S4' and c.z > 82 and c.x < 0)
    show(('low_',), night)
    for ob in bpy.data.objects: # the night shots see the lower town from farther: smaller houses, as in the reference
        if ob.name.startswith(('h_', 'tree_')) and ob.location.z < 46: s0 = ob.get('s0') or ob.scale[0]; ob['s0'] = s0; ob.scale = (s0 * (.72 if night else 1),) * 3
    f = sin(t * 70) * .5
    for ob in bpy.data.objects:
        if ob.name.startswith(('dw', 'lw')): sg = 1 if ob.location.y > 0 else -1; ob.rotation_euler = (0, 0, 0); ob.matrix_basis = Matrix.Translation(ob.location) @ Matrix.Rotation(sg * ((1.05 if ob.name[0] == 'd' else .7) + f * .5), 4, 'X') @ Matrix.Rotation(sg * (1.45 if ob.name[0] == 'd' else 1.9), 4, 'Z')
    B = bpy.data.objects; D, R, O = B['dragonfly'], B['ladybug_red'], B['ladybug_org']
    def fly(o, a, b, u, sc=1.0): o.location = Vector(a).lerp(Vector(b), u) + Vector((0, 0, .25 * sin(t * 6))); o.rotation_euler = (.12 * sin(t * 5), 0, heading(a, b)); o.scale = (sc,) * 3
    far = (0, 0, -60); D.location = R.location = O.location = far
    # insects follow screen-space tracks measured on the reference: (u, v, distance) at two times
    for o, sh, t0, a, t1, b_, sc in ((D, 'S1', 1.3, (.97, .195, 22), 2.4, (.68, .23, 22), 1.0), (R, 'S1', 1.3, (.30, .35, 34), 2.4, (.84, .405, 34), 1.25), (O, 'S1', 1.3, (.72, .61, 34), 2.4, (.23, .665, 34), 1.2), (R, 'S2', 2.7, (.05, .47, 11), 3.5, (.36, .52, 11), .75), (O, 'S3', 4.5, (.10, .23, 24), 5.2, (.24, .23, 24), 1.0), (R, 'S4', 6.3, (.38, .42, 37), 7.2, (.42, .445, 37), 1.5), (R, 'S3', 5.9, (.86, .19, 22), 6.3, (.82, .15, 27), 1.1)):
        if sh != s or (o is R and s == 'S3' and t < 5.5): continue  # that ladybug flies in late
        q = (t - t0) / (t1 - t0); u, v, d = (a[k] + (b_[k] - a[k]) * q for k in range(3)); p = at(cam, u, v, max(d, min(a[2], b_[2]))); e = at(cam, u + (b_[0] - a[0]) * .1, v, d); fly(o, p, e, 0, sc)
    if S1: # breathing + a small look-around
        h = B['hero']; h.rotation_euler = (0, 0, -.16 * sin(min(1, t / 1.3) * pi / 2) + .04 * sin(t * 1.4)); [setattr(a, 'rotation_euler', ((1 if a.location.y > 0 else -1) * (.10 + .03 * sin(t * 2)), .05 * sin(t * 2), 0)) for a in bpy.data.objects if a.name.startswith('arm')]
