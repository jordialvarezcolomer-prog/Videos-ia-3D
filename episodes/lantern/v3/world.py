"""Sets for 'Big Mouth' v2: sky, savanna, vegetation with wind, big colourful houses, church, props."""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from core import *
import core

SWAY = []   # (object, amplitude, phase) animated by wind()
SKY = ['golden']   # kind of the sky built last


def wind(t):
    for o, a, ph in SWAY:
        s = math.sin(t * 1.9 + ph) + .4 * math.sin(t * 4.3 + ph * 2.3)
        o.rotation_euler.x = a * s * .7
        o.rotation_euler.y = a * s


# ───────────── sky ─────────────
SKIES = {
    # gradient (height, colour), sun (colour, energy, elevation, azimuth), ambient, cloud tint
    'golden': ([(0, '#ffdc9a'), (.05, '#ffd8b4'), (.15, '#cfe2f6'), (.42, '#5cabf0'), (1, '#1f6ed4')], ('#ffbf62', 4.6, 67, -50), .78, ('#fff4e6', '#c6b4d4')),
    'amber': ([(0, '#ffd070'), (.07, '#ffa066'), (.19, '#e08aa8'), (.44, '#7672c4'), (1, '#2b4098')], ('#ffa347', 4.4, 74, -44), .74, ('#ffd9b4', '#b77aa4')),
    'day': ([(0, '#f7e6c4'), (.05, '#cfe6f7'), (.20, '#86c4f7'), (.55, '#3d93ea'), (1, '#2069cf')], ('#fff2da', 2.6, 46, -32), .85, ('#ffffff', '#b7cbe8')),
    'sunset': ([(0, '#ffd394'), (.06, '#ffb48c'), (.17, '#dc9cc0'), (.36, '#8d84c8'), (1, '#3f56a8')], ('#ffc27a', 2.7, 70, -42), .75, ('#ffe1cc', '#c98fb6')),
    'red': ([(0, '#ffc46a'), (.07, '#ff8a3c'), (.19, '#e24a3f'), (.40, '#8e2154'), (1, '#32103f')], ('#ff9440', 2.6, 72, -52), .65, ('#ff9a72', '#9c2f55')),
    'dusk': ([(0, '#f6a0a0'), (.07, '#b97fc0'), (.20, '#5a50a8'), (.45, '#27307c'), (1, '#101a4a')], ('#ffa0a8', 1.7, 74, -46), .75, ('#c9a0d8', '#5f4a94')),
    'night': ([(0, '#35579a'), (.10, '#233f86'), (.32, '#132766'), (.65, '#0a1644'), (1, '#050c2a')], ('#86a8ff', 1.15, 48, -30), .9, ('#4a5c96', '#26345f')),
}


def cloud_art(top, shade, seed=2):
    def art():
        W, H = 1024, 512
        mask = Image.new('L', (W, H), 0)
        d = ImageDraw.Draw(mask)
        for x, y, r in ((250, 330, 100), (370, 260, 135), (520, 215, 165), (665, 265, 135), (785, 335, 95), (450, 335, 125), (610, 345, 120)):
            d.ellipse((x - r, y - r, x + r, y + r), fill=255)
        d.rectangle((0, 405, W, H), fill=0)
        n = fbm(W, H, 8, 5, seed)
        m = np.asarray(mask.filter(ImageFilter.GaussianBlur(26)), dtype=float) / 255
        alpha = np.clip((m + (n - .5) * .75 - .42) * 4.5, 0, 1)
        shade_k = np.clip((np.arange(H)[:, None] - 210) / 190 + (n - .5) * 1.3, 0, 1)[..., None]
        col = np.array(rgb(top)) * (1 - shade_k) + np.array(rgb(shade)) * shade_k
        return image(f'cloud{top}{seed}', np.dstack([col, alpha]))
    key = f'cloud{top}{seed}'
    if key not in core.CACHE:
        core.CACHE[key] = art()
    return core.CACHE[key]


def disc_art(name, size, core_col, halo_col, core_r, halo=1.0, craters=False):
    if name not in core.CACHE:
        y, x = np.mgrid[0:size, 0:size] / (size / 2) - 1
        r = np.sqrt(x * x + y * y)
        disc = np.clip((core_r - r) * size / 3, 0, 1)
        h = np.clip(1 - (r - core_r) / (1 - core_r), 0, 1) ** 2.6 * halo
        alpha = np.clip(disc + h * (1 - disc), 0, 1)
        col = np.array(rgb(halo_col))[None, None] * np.ones((size, size, 3))
        body = np.array(rgb(core_col))[None, None] * np.ones((size, size, 3))
        if craters:
            body = body * (.80 + .34 * fbm(size, size, 9, 5, 4))[..., None]
        col = col * (1 - disc[..., None]) + body * disc[..., None]
        core.CACHE[name] = image(name, np.dstack([np.clip(col, 0, 1), alpha]))
    return core.CACHE[name]


def halo(loc, radius, color, strength=1.0, alpha=.7):
    """soft glow card that faces the camera (assumed to look roughly along +Y)"""
    img = disc_art(f'halo{color}{alpha}', 256, color, color, .02, alpha)
    o = plane(radius * 2, radius * 2, loc, flat(f'halom{color}{alpha}{strength}', img, strength))
    o.visible_shadow = False
    return o


def sky(kind, cloud=(14, 120, 46), sun=None):
    """gradient world + key light + one fluffy cloud; stars and moon at night"""
    stops, (scol, sen, el, az), amb, (ctop, cshade) = SKIES[kind]
    SWAY.clear()
    SKY[0] = kind
    w = core.sc.world = bpy.data.worlds.new('sky')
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
        e.position, e.color = pos, (*lin(col), 1)
    bg = nt.nodes['Background']
    nt.links.new(ramp.outputs[0], bg.inputs['Color'])
    # the camera sees the sky at full value, the scene receives a softer fill
    lp = nt.nodes.new('ShaderNodeLightPath')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = amb, 1.0
    nt.links.new(lp.outputs['Is Camera Ray'], mr.inputs['Value'])
    nt.links.new(mr.outputs[0], bg.inputs['Strength'])
    s = light('SUN', (0, 0, 30), scol, sen, math.radians(2.0), (math.radians(el), 0, math.radians(az)))
    s.data.use_shadow_jitter = False
    # warm/cool bounce from the other side so shadows stay coloured
    light('SUN', (0, 0, 30), stops[2][1], sen * .22, 0, (math.radians(68), 0, math.radians(az + 165)), shadow=False)
    if cloud:
        o = plane(34, 17, cloud, flat('cloudm' + ctop, cloud_art(ctop, cshade), .98))
        o.visible_shadow = False
    if sun:
        x, y, z, r, col = sun
        o = plane(r * 5, r * 5, (x, y, z), flat('bigsun', disc_art('sun' + col, 512, '#fff6cf', col, .34, .85), 1.15))
        o.visible_shadow = False
    if kind == 'night':
        star = glow('#dfe8ff', 1.6)
        for _ in range(420):
            r = random.uniform(.12, .34)
            o = ico(r, (random.uniform(-260, 260), 330, random.uniform(14, 330)), star, 1)
            o.visible_shadow = False
        o = plane(44, 44, (-46, 300, 112), flat('moonm', disc_art('moon', 512, '#fdf6dc', '#9db8ff', .40, .5, True), 1.05))
        o.visible_shadow = False
    return s


# ───────────── ground ─────────────
def road_x(y):
    return math.sin(y * 0.09) * 2.5


def ground(tone='green', road=True, width=2.3, z=0.0):
    lawn = {'green': ('#8cc21f', '#b9d631', '#6da313'), 'gold': ('#c9a02a', '#e6c043', '#8f9a1e'),
            'dry': ('#b7741f', '#d59a35', '#8a5516')}[tone]
    m = mat('ground' + tone, lawn[0], .95, tex=tex_noise('gr' + tone, *lawn, cells=6, speck=.14), tile=.16, bump=.5, spec=.1)
    mesh([(-600, -60, z), (600, -60, z), (600, 700, z), (-600, 700, z)], [(0, 1, 2, 3)], m)
    if road:
        dirt = mat('dirt', '#c4581f', .95, tex=tex_noise('dirt', '#b84a18', '#d97a34', '#8e3510', cells=10, speck=.2), tile=.3, bump=.7, spec=.1)
        edge = mat('dirte', '#9c5a1c', .95, tex=tex_noise('dirte', '#9a6a1c', '#b45a1e', '#7a8a18', cells=14, speck=.2), tile=.35, spec=.1)
        for wd, z, mm in ((width + .55, .012, edge), (width, .024, dirt)):
            v, f = [], []
            for i in range(220):
                y = -30 + i * .8
                j = math.sin(y * 1.7) * .1 + math.sin(y * .53) * .12
                v += [(road_x(y) - wd / 2 - j, y, z), (road_x(y) + wd / 2 + j, y, z)]
                if i:
                    n = 2 * i
                    f.append((n - 2, n - 1, n + 1, n))
            mesh(v, f, mm)


def _blades(name, colors, count, spread, hmin, hmax, wmin, wmax, seed):
    """one patch of curved blades with a dark-to-light colour ramp"""
    rng = random.Random(seed)
    size = 64
    ramp = np.zeros((size, 8, 3))
    lo, mid, hi = (np.array(rgb(c)) for c in colors)
    for i in range(size):
        t = 1 - i / (size - 1)
        ramp[i] = lo * (1 - min(1, t * 2)) + mid * min(1, t * 2) if t < .5 else mid * (1 - (t - .5) * 2) + hi * (t - .5) * 2
    tex = core.CACHE.get('ramp' + name) or image('ramp' + name, ramp)
    core.CACHE['ramp' + name] = tex
    m = mat('blade' + name, colors[1], .8, tex=tex, coords='uv', spec=.1)
    v, f, uv = [], [], []
    for _ in range(count):
        a, r = rng.uniform(0, TAU), math.sqrt(rng.random()) * spread
        x, y = math.cos(a) * r, math.sin(a) * r
        h, w = rng.uniform(hmin, hmax), rng.uniform(wmin, wmax)
        yaw = rng.uniform(0, TAU)
        ax, ay = math.cos(yaw) * w, math.sin(yaw) * w
        lx, ly = rng.uniform(-.32, .32) * h, rng.uniform(-.32, .32) * h
        n = len(v)
        v += [(x - ax, y - ay, 0), (x + ax, y + ay, 0),
              (x + lx * .3 + ax * .7, y + ly * .3 + ay * .7, h * .62), (x + lx * .3 - ax * .7, y + ly * .3 - ay * .7, h * .62),
              (x + lx, y + ly, h * .96)]
        uv += [(0, 0), (1, 0), (1, .62), (0, .62), (.5, 1)]
        f += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
    me = bpy.data.meshes.new('patch' + name)
    me.from_pydata(v, [], f)
    layer = me.uv_layers.new()
    flat_uv = [c for face in f for i in face for c in uv[i]]
    layer.data.foreach_set('uv', flat_uv)
    me.materials.append(m)
    return me


GRASS = {
    'yellow': ('#9a6a0c', '#e2b21f', '#ffe36a'),
    'green': ('#3f7a0c', '#7fb518', '#cfe545'),
    'dry': ('#6e3c06', '#c57f14', '#ffc14a'),
}


def _free(x, y, clear, road, margin):
    if road and abs(x - road_x(y)) < margin:
        return False
    return all((x - cx) ** 2 + (y - cy) ** 2 >= r * r for cx, cy, r in clear)


def grass(tone='yellow', y0=-8, y1=60, half=22, density=1.0, height=1.0, road=True, clear=(), step=1.25, sway=.045):
    """instanced patches: dense near the camera, sparser far away"""
    near = [_blades(f'{tone}n{k}', GRASS[tone], 55, .82, .42, 1.05, .016, .032, 10 + k) for k in range(5)]
    far = [_blades(f'{tone}f{k}', GRASS[tone], 22, .95, .45, 1.0, .04, .07, 30 + k) for k in range(4)]
    y = y0
    while y < y1:
        d = step * (1 if y < 26 else 1.6)
        x = -half - max(0, y) * .25
        while x < half + max(0, y) * .25:
            px, py = x + random.uniform(-.4, .4), y + random.uniform(-.4, .4)
            if random.random() < density and _free(px, py, clear, road, 2.25):
                s = random.uniform(.75, 1.2)
                o = obj(random.choice(near if y < 26 else far), None, (px, py, 0), (0, 0, random.uniform(0, TAU)), (s, s, s * height))
                o.visible_shadow = y < 16
                if y < 30:
                    SWAY.append((o, sway, px * .5 + py * .35))
            x += d
        y += d


def turf(tone='green', clear=(), road=True, y0=-6, y1=26, count=260, half=16):
    """short tufts that break up the lawn and hide the road edges"""
    me = [_blades(f'turf{tone}{k}', GRASS[tone], 26, .34, .10, .26, .012, .022, 50 + k) for k in range(3)]
    for _ in range(count):
        x, y = random.uniform(-half, half), random.uniform(y0, y1)
        if _free(x, y, clear, road, 1.45):
            obj(random.choice(me), None, (x, y, 0), (0, 0, random.uniform(0, TAU))).visible_shadow = False


def flowers(n=90, y0=-4, y1=24, half=12, clear=(), road=True):
    cols = [C(c, .7) for c in ('#ff4f8b', '#ffd43b', '#ffffff', '#ff7b2e')]
    for _ in range(n):
        x, y = random.uniform(-half, half), random.uniform(y0, y1)
        if _free(x, y, clear, road, 1.8):
            h = random.uniform(.18, .34)
            cyl((x, y, 0), (x, y, h), .012, .01, C('#4f8a14', .8), 5)
            ico(.055, (x, y, h), random.choice(cols), 1, (1, 1, .6))


def rocks(n=30, y0=-4, y1=30, half=12, road=True):
    m = mat('rock', '#a89484', .9, tex=tex_noise('rock', '#8e7a6a', '#c4b09c', cells=8), tile=1.2)
    for _ in range(n):
        x, y = random.uniform(-half, half), random.uniform(y0, y1)
        if not road or abs(x - road_x(y)) > 1.3:
            ico(random.uniform(.08, .28), (x, y, .03), m, 2, (1.3, 1, .65), jitter=.18)


# ───────────── trees ─────────────
def _leafm(k):
    cols = ['#3f8f1e', '#5aa81f', '#2f7a22', '#86bf24']
    return mat(f'leaf{k}', cols[k], .8, tex=tex_noise(f'leaft{k}', cols[k], ['#77bb2c', '#9ed030', '#4e9a2a', '#b8d63a'][k], cells=12, size=256), tile=.9, spec=.15)


def trunk_mat():
    return mat('trunk', '#8a5228', .9, tex=tex_wood('trunkw', '#96602e', '#4e2c12'), tile=.7, bump=.7)


def round_tree(x, y, h=4.5, k=None):
    """layered faceted canopy"""
    wood = trunk_mat()
    k = random.randrange(4) if k is None else k
    top = V((x + random.uniform(-.3, .3), y, h * .72))
    tube([(x, y, -.1), (x + .1, y, h * .35), tuple(top)], [h * .06, h * .045, h * .03], wood, 2)
    for i in range(9):
        a = random.uniform(0, TAU)
        r = h * random.uniform(0, .27)
        p = top + V((math.cos(a) * r, math.sin(a) * r, random.uniform(-.02, .26) * h))
        o = ico(h * random.uniform(.15, .24), p, _leafm((k + (i % 3 == 0)) % 4), 2, (1.15, 1.15, .75), jitter=.16)
        if i < 4:
            SWAY.append((live(o), .03, x + i))


def _frond_mesh():
    if 'frond' in core.MESHES:
        return core.MESHES['frond']
    v, f = [], []
    n = 14
    spine = [V((i / n * 3.0, 0, .9 * math.sin(i / n * 2.2) - .9 * (i / n) ** 2)) for i in range(n + 1)]
    for i in range(1, n):
        p, q = spine[i], spine[i + 1]
        L = .85 * math.sin(i / n * math.pi) ** .6 + .12
        for s in (-1, 1):
            b = len(v)
            v += [tuple(p), tuple(q), tuple((p + q) / 2 + V((L * .45, s * L, -L * .35)))]
            f.append((b, b + 1, b + 2) if s > 0 else (b + 1, b, b + 2))
    for i in range(n):
        b = len(v)
        v += [tuple(spine[i] + V((0, -.045, .01))), tuple(spine[i] + V((0, .045, .01))),
              tuple(spine[i + 1] + V((0, .03, .01))), tuple(spine[i + 1] + V((0, -.03, .01)))]
        f.append((b, b + 1, b + 2, b + 3))
    me = bpy.data.meshes.new('frond')
    me.from_pydata(v, [], f)
    me.materials.append(C('#4e9e1c', .75))
    core.MESHES['frond'] = me
    return me


def palm(x, y, h=7.5):
    wood = trunk_mat()
    lean = random.uniform(-.5, .5)
    top = (x + lean, y, h)
    tube([(x, y, -.1), (x + lean * .3, y, h * .5), top], [.27, .19, .15], wood, 2)
    for i in range(int(h / .45)):
        t = i * .45 / h
        cyl((x + lean * t * t, y, i * .45), (x + lean * t * t, y, i * .45 + .07), .26 - .1 * t, .25 - .1 * t, C('#6e3f1c', .9), 8)
    for i in range(11):
        piv = live(empty(top, (0, 0, i / 11 * TAU + random.uniform(-.2, .2))))
        with group(piv):
            o = obj(_frond_mesh(), None, (0, 0, 0), (0, random.uniform(-.45, .35), 0), (1.05,) * 3)
        SWAY.append((o, .05, x + i))
    for i in range(5):
        ico(.17, (x + lean + math.cos(i * 1.3) * .22, y + math.sin(i * 1.3) * .22, h - .22), C('#8a5a1a', .7), 2, smooth_=True)


def horizon(seed=5, n=90, palms=True, y0=75, y1=190):
    """distant tree line that closes the world"""
    rng = random.Random(seed)
    wood = trunk_mat()
    for _ in range(n):
        x, y = rng.uniform(-150, 150), rng.uniform(y0, y1)
        h = rng.uniform(4, 9)
        cyl((x, y, 0), (x, y, h), .22, .14, wood, 5, cap=False)
        leaf = _leafm(rng.randrange(3))
        if palms and rng.random() < .5:
            piv = empty((x, y, h))
            with group(piv):
                for i in range(7):
                    obj(_frond_mesh(), None, (0, 0, 0), (0, rng.uniform(-.3, .3), i / 7 * TAU), (.9,) * 3).visible_shadow = False
        else:
            for i in range(3):
                ico(h * rng.uniform(.18, .3), (x + rng.uniform(-1.5, 1.5), y, h + rng.uniform(-.3, .9)), leaf, 1, (1.5, 1.2, .55), jitter=.2)


# ───────────── buildings ─────────────
WALLS = {'pink': '#e85a9b', 'teal': '#19b3b0', 'purple': '#9c3fb8', 'red': '#d8382c', 'blue': '#2a72d8', 'yellow': '#f4b81f', 'cream': '#f3e2bd', 'green': '#58a83a'}


def plaster(color):
    base = rgb(color)
    lo = '#%02x%02x%02x' % tuple(int(c * 232) for c in base)
    return mat('pl' + color, color, .9, tex=tex_noise('plt' + color, lo, color, cells=5, speck=.05), tile=.45, bump=.25, spec=.1)


def wood_mat(name='beam', base='#8a4a20', dark='#4a2410', tile=1.2):
    return mat(name, base, .65, tex=tex_wood('t' + name, base, dark), tile=tile, spec=.25)


def tile_roof(x0, x1, y_eave, z_eave, y_ridge, z_ridge, colors=('#d2531f', '#b9421a', '#e06c2a', '#a8391a')):
    """one slope covered with rows of barrel tiles"""
    ms = [C(c, .6) for c in colors]
    run_ = V((0, y_ridge - y_eave, z_ridge - z_eave))
    L = run_.length
    d = run_ / L
    ang = math.atan2(d.z, d.y)
    pitch = .30
    cols = int((x1 - x0) / pitch) + 1
    rows = int(L / .50) + 1
    up = V((0, -d.z, d.y))
    if up.z < 0:
        up = -up
    mid = V(((x0 + x1) / 2, (y_eave + y_ridge) / 2, (z_eave + z_ridge) / 2))
    box((x1 - x0 + .1, L, .09), mid - up * .07, C('#8c3216', .8), (ang, 0, 0), bevel=0)
    for c in range(cols):
        x = x0 + c * (x1 - x0) / (cols - 1)
        for r in range(rows):
            a = V((x, y_eave, z_eave)) + d * (r * L / rows - .06) + up * .075
            b = a + d * (L / rows + .12) - up * .035
            cyl(a, b, .125, .105, ms[(c * 7 + r * 3 + (c * r) % 5) % len(ms)], 8)
    cyl((x0 - .15, y_ridge, z_ridge + .10), (x1 + .15, y_ridge, z_ridge + .10), .17, .17, ms[1], 10)


def shutter_window(x, y, z, w=1.0, h=1.25, lit=False, frame='#6a3416'):
    wm = wood_mat('wf' + frame, frame, '#2e1608')
    inner = mat('lit', '#ffd27a', 1, emit='#ffb445', strength=2.2) if lit else C('#1c2c44', .25, spec=.6)
    box((w, .06, h), (x, y - .03, z), inner, bevel=0)
    for dx in (-w / 2, w / 2):
        box((.12, .16, h + .16), (x + dx, y - .07, z), wm)
    for dz in (-h / 2, h / 2):
        box((w + .34, .20, .13), (x, y - .09, z + dz), wm)
    for k in range(5):
        box((.045, .045, h), (x - w / 2 + (k + 1) * w / 6, y - .11, z), wm, bevel=.008)
    box((w, .05, .05), (x, y - .13, z), wm, bevel=0)
    box((w + .5, .30, .10), (x, y - .15, z - h / 2 - .11), C('#f7f1e3', .8))


def door(x, y, w=1.35, h=2.55, color='#1d5fae', open_=0.0, trim='#f7f1e3', solid=True):
    """double door; returns (left hinge, right hinge). rotate z negative/positive to open inwards"""
    wm = wood_mat('door' + color, color, color, 1.0)
    if solid:
        box((w + .34, .12, h + .2), (x, y - .03, (h + .2) / 2), C(trim, .8))
        box((w, .06, h), (x, y - .075, h / 2), C('#120a06', 1.0), bevel=0)
    else:
        for s in (-1, 1):
            box((.17, .14, h + .2), (x + s * (w / 2 + .085), y - .04, (h + .2) / 2), C(trim, .8))
        box((w + .34, .14, .18), (x, y - .04, h + .11), C(trim, .8))
    hinges = []
    for s in (-1, 1):
        e = live(empty((x + s * w / 2, y - .14, 0)))
        with group(e):
            box((w / 2 - .015, .08, h - .04), (-s * w / 4, 0, h / 2), wm, bevel=.012)
            for z, hh in ((h * .74, h * .32), (h * .29, h * .40)):
                box((w / 2 - .2, .05, hh), (-s * w / 4, -.045, z), wm, bevel=.03)
            ico(.055, (-s * (w / 2 - .12), -.10, h * .46), C('#e8b13a', .3, metal=1.0), 2, smooth_=True)
        e.rotation_euler.z = s * open_
        hinges.append(e)
    return hinges


def chili(x, y, z, n=24):
    reds = [C('#d8201a', .35, spec=.6), C('#a81410', .4)]
    cyl((x, y, z + .14), (x, y, z - n * .022), .012, .012, C('#c9a86a', .9), 5)
    for i in range(n):
        a = i * 2.4
        p = V((x + math.cos(a) * .085, y + math.sin(a) * .06, z - i * .027))
        cyl(p, p + V((math.cos(a) * .10, math.sin(a) * .06, -.15)), .040, .006, reds[i % 2], 7)


def bell(x, y, z, s=1.0, m=None):
    """returns the pivot; swing it by rotating y"""
    brass = m or C('#e0a021', .28, metal=1.0)
    e = live(empty((x, y, z)))
    with group(e):
        cyl((0, 0, -.06 * s), (0, 0, -.30 * s), .09 * s, .15 * s, brass, 18, cap=False)
        cyl((0, 0, -.29 * s), (0, 0, -.36 * s), .15 * s, .21 * s, brass, 18, cap=False)
        ico(.092 * s, (0, 0, -.07 * s), brass, 3, smooth_=True)
        ico(.05 * s, (0, 0, -.36 * s), brass, 2, smooth_=True)
        cyl((0, 0, .03), (0, 0, -.05 * s), .022 * s, .022 * s, C('#2a1a10', .6), 8)
    return e


def lantern(x, y, z, power=40):
    iron = C('#2b1c12', .5, metal=.6)
    box((.26, .26, .05), (x, y, z + .22), iron)
    box((.20, .20, .34), (x, y, z), mat('lampg', '#ffd98a', .4, emit='#ffb236', strength=4.5), bevel=.05)
    box((.24, .24, .05), (x, y, z - .20), iron)
    for dx in (-.11, .11):
        for dy in (-.11, .11):
            box((.022, .022, .40), (x + dx, y + dy, z), iron, bevel=0)
    halo((x, y - .2, z), .75, '#ffb850', 1.0, .55)
    if power:
        light('POINT', (x, y - .45, z), '#ffb45a', power, .3, shadow=False)


def pot(x, y, z=0, s=1.0, flower='#ff4f8b'):
    clay = C('#c4602a', .8)
    cyl((x, y, z), (x, y, z + .34 * s), .14 * s, .21 * s, clay, 14)
    cyl((x, y, z + .32 * s), (x, y, z + .39 * s), .23 * s, .23 * s, clay, 14)
    for i in range(14):
        a = i * 2.4
        p = (x + math.cos(a) * .14 * s * (i % 3) / 2, y + math.sin(a) * .14 * s * (i % 3) / 2, z + (.46 + .02 * i) * s)
        ico(.11 * s, p, _leafm(i % 3), 1, jitter=.3)
        if i % 3 == 0:
            ico(.055 * s, (p[0], p[1] - .09 * s, p[2] + .06), C(flower, .6), 1)


def bougainvillea(x, y, z0=0.0, z1=3.1, spread=.55, seed=3):
    rng = random.Random(seed)
    tube([(x, y, z0), (x - .1, y - .05, (z0 + z1) / 2), (x + .2, y - .05, z1)], [.07, .05, .02], trunk_mat(), 2)
    pinks = [C('#e8207a', .7), C('#ff4fa0', .7), C('#c41466', .7)]
    for i in range(300):
        t = rng.random()
        w = spread * (.35 + .8 * t)
        px, pz = x + rng.uniform(-w, w) + .2 * t, z0 + .2 + t * (z1 - z0) + rng.uniform(-.2, .2)
        leaf = i % 3 == 0
        ico(rng.uniform(.055, .11), (px, y - rng.uniform(.0, .22), pz), _leafm(i % 3) if leaf else rng.choice(pinks), 1,
            (1, .6, .85), jitter=.3)


def hammock(x0, y, x1, z=1.35, colors=('#e23b2e', '#ffd43b', '#1f9a8a', '#f4f0e0', '#2a6fd0')):
    """returns the pivot, swing by rotating x"""
    mid = (x0 + x1) / 2
    e = live(empty((mid, y, z + .35)))
    with group(e):
        half = (x1 - x0) / 2
        n, m = 18, len(colors) * 2
        for s in range(m):
            v, f = [], []
            for i in range(n + 1):
                u = i / n * 2 - 1
                wd = .50 * (1 - u * u) + .03
                zz = -.35 - .55 * (1 - u * u)
                for k in (s, s + 1):
                    a = k / m * 2 - 1
                    v.append((u * half * .82, a * wd, zz + a * a * .30 * (1 - u * u)))
                if i:
                    b = 2 * i
                    f.append((b - 2, b - 1, b + 1, b))
            mesh(v, f, C(colors[s % len(colors)], .85), smooth_=True)
        for sgn in (-1, 1):
            for dy in (-.04, .04):
                tube([(sgn * half * .82, dy, -.35), (sgn * half, 0, 0)], .012, C('#d8c08a', .9), 1)
    return e


def house(x, y, color='pink', rot=0.0, w=6.6, d=4.6, h=3.5, lit=False, open_=0.0, porch=True, deco=True,
          door_color='#1d5fae', seed=None):
    """big colonial house; local front is -Y at y=-d/2. Returns dict(root, door=(hinges), bell, hammock)."""
    rng = random.Random(seed if seed is not None else int(abs(x * 13 + y * 7)))
    root = empty((x, y, 0), (0, 0, rot))
    out = {'root': root}
    wall = plaster(WALLS[color])
    white = C('#f7f1e3', .85)
    beam = wood_mat()
    f = -d / 2
    with group(root):
        base = plaster('#%02x%02x%02x' % tuple(int(c * 150) for c in rgb(WALLS[color])))
        if open_:
            dx0, hw, dh, deep = -w * .16, .70, 2.6, 2.0
            box((w, d - deep, h), (0, deep / 2, h / 2), wall, bevel=.02)
            for a, b in ((-w / 2, dx0 - hw), (dx0 + hw, w / 2)):
                box((b - a, deep, h), ((a + b) / 2, f + deep / 2, h / 2), wall, bevel=.02)
                box((b - a + .02, deep + .1, .75), ((a + b) / 2, f + deep / 2, .375), base, bevel=.02)
                box((b - a + .04, deep + .12, .10), ((a + b) / 2, f + deep / 2, .80), white)
            box((hw * 2, deep, h - dh), (dx0, f + deep / 2, (h + dh) / 2), wall, bevel=0)
            box((hw * 2, deep, .1), (dx0, f + deep / 2, .11), wood_mat(), bevel=0)
            box((hw * 2, .05, dh), (dx0, f + deep - .03, dh / 2), C('#a8641f', .9), bevel=0)
            light('POINT', (dx0, f + 1.1, 2.1), '#ffa640', 45, .2, shadow=False)
        else:
            box((w, d, h), (0, 0, h / 2), wall, bevel=.03)
            box((w + .14, d + .14, .75), (0, 0, .375), base, bevel=.02)
            box((w + .2, d + .2, .10), (0, 0, .80), white)
        box((w + .16, d + .16, .16), (0, 0, h - .08), white)
        for sx in (-1, 1):
            box((.24, .24, h), (sx * w / 2, f, h / 2), white)
        # gables + roof
        rz = h + 1.45
        gv = [(-w / 2, f, h), (-w / 2, -f, h), (-w / 2, 0, rz), (w / 2, f, h), (w / 2, -f, h), (w / 2, 0, rz)]
        mesh(gv, [(0, 2, 1), (3, 4, 5)], wall)
        tile_roof(-w / 2 - .45, w / 2 + .45, f - .55, h - .12, 0, rz)
        tile_roof(-w / 2 - .45, w / 2 + .45, -f + .55, h - .12, 0, rz)
        for i in range(int(w / .7) + 1):
            box((.13, .62, .15), (-w / 2 + .1 + i * .7, f - .28, h - .30), beam, (.0, 0, 0))
        dx = -w * .16
        out['door'] = door(dx, f, color=door_color, open_=open_, solid=not open_)
        for wx in (w * .14, w * .36, -w * .40):
            shutter_window(wx, f, 1.95, .95 if wx > -w * .3 else .8, 1.3, lit)
        for sx in (-1, 1):
            side = empty((sx * w / 2, 0, 0), (0, 0, sx * math.pi / 2))
            with group(side):
                shutter_window(0, 0, 1.95, 1.0, 1.25, lit)
        cyl((dx + 1.05, f - .02, 2.95), (dx + 1.05, f - .42, 2.95), .025, .025, beam, 6)
        out['bell'] = bell(dx + 1.05, f - .42, 2.95, 1.25)
        if deco:
            chili(dx - .95, f - .16, 2.62)
            lantern(dx + .98, f - .24, 1.95, 30 if lit else 0)
            bougainvillea(w / 2 - .35, f - .12, .0, h - .1, .45, rng.randrange(99))
        if porch:
            pd = 2.0
            brick = mat('brick', '#c9602e', .85, tex=tex_noise('brickt', '#b8521f', '#d97a3c', cells=14, speck=.2), tile=1.0)
            box((w + .5, pd, .16), (0, f - pd / 2, .08), brick, bevel=.03)
            for i in range(int((w + .5) / .55)):
                box((.012, pd, .012), (-w / 2 - .2 + i * .55, f - pd / 2, .166), C('#8a3a18', .9), bevel=0)
            posts = (-w / 2 + .1, -w * .34, w * .02, w / 2 - .1)
            for px in posts:
                box((.19, .19, h - .55), (px, f - pd + .18, (h - .55) / 2 + .12), beam, bevel=.03)
                box((.34, .34, .14), (px, f - pd + .18, .23), white)
                box((.34, .26, .13), (px, f - pd + .18, h - .48), beam)
            box((w + .5, .2, .20), (0, f - pd + .18, h - .34), beam, bevel=.03)
            tile_roof(-w / 2 - .4, w / 2 + .4, f - pd - .35, h - .34, f - .05, h + .22)
            for px in (-w / 2 - .05, w / 2 + .05):
                pot(px, f - pd - .25, 0, 1.15, rng.choice(['#ff4f8b', '#ffd43b', '#ff7b2e']))
            pot(dx - 1.45, f - .35, .16, .9)
            if deco and rng.random() < .8:
                out['hammock'] = hammock(w * .02, f - pd * .55, w / 2 - .1, 1.05)
    return out


def church(x, y, rot=0.0):
    """whitewashed church with a tall bell tower; returns the bell pivot"""
    root = empty((x, y, 0), (0, 0, rot))
    with group(root):
        white, trim, red = plaster('#f6efdc'), C('#e0a53a', .7), plaster('#b8432a')
        box((8.4, 9, 6.4), (0, 0, 3.2), white, bevel=.04)
        box((8.7, 9.3, .9), (0, 0, .45), red)
        rz = 8.9
        mesh([(-4.2, -4.5, 6.4), (4.2, -4.5, 6.4), (0, -4.5, rz), (-4.2, 4.5, 6.4), (4.2, 4.5, 6.4), (0, 4.5, rz)], [(0, 1, 2), (3, 5, 4)], white)
        for s in (-1, 1):
            L = math.hypot(4.7, rz - 6.3)
            box((L, 10.0, .24), (s * 2.3, 0, (6.3 + rz) / 2 + .06), C('#c04a1e', .7), (0, s * math.atan2(rz - 6.3, 4.7), 0), bevel=.03)
            for k in range(20):
                t = (k + .5) / 20
                cyl((s * .0, -5.0 + k * .5 + .25, rz + .18), (s * 4.75, -5.0 + k * .5 + .25, 6.42), .09, .11, C('#d2621f', .65), 6)
        for k in range(14):
            a = math.pi * k / 13
            box((.34, .2, .24), (math.cos(a) * 1.35, -4.55, 3.1 + math.sin(a) * 1.35), trim, (0, -a + math.pi / 2, 0))
        door(0, -4.5, 2.3, 3.1, '#6a3416')
        cyl((0, -4.55, 5.2), (0, -4.48, 5.2), .62, .62, mat('rose', '#ffd27a', 1, emit='#ffb445', strength=1.5), 24)
        for k in range(6):
            a = k * math.pi / 6
            box((1.25, .05, .07), (0, -4.6, 5.2), trim, (0, a, 0))
        tx = 5.6
        box((3.2, 3.2, 10.6), (tx, -2.9, 5.3), white, bevel=.05)
        for z in (.45, 6.6, 10.4):
            box((3.5, 3.5, .3), (tx, -2.9, z), trim if z > 1 else red)
        for z in (4.0, 8.4):
            shutter_window(tx, -4.5, z, .8, 1.2)
        for ddx in (-1.3, 1.3):
            for ddy in (-1.3, 1.3):
                box((.5, .5, 2.7), (tx + ddx, -2.9 + ddy, 11.95), white, bevel=.05)
        box((3.7, 3.7, .35), (tx, -2.9, 13.45), trim)
        for s in range(4):
            a = s * math.pi / 2
            v = [(tx + math.cos(a + k) * 2.45, -2.9 + math.sin(a + k) * 2.45, 13.6) for k in (-math.pi / 4, math.pi / 4)]
            mesh([v[0], v[1], (tx, -2.9, 16.0)], [(0, 1, 2)], C(('#b53a18', '#c9481f')[s % 2], .7))
        box((.13, .13, 1.2), (tx, -2.9, 16.4), trim)
        box((.65, .13, .13), (tx, -2.9, 16.6), trim)
        pivot = bell(tx, -2.9, 13.25, 4.6)
    return pivot


def fence(x0, x1, y, step=1.5):
    wood = wood_mat('fencew', '#9a5a2a', '#5a3014', 1.5)
    n = max(1, int(abs(x1 - x0) / step))
    for i in range(n + 1):
        x = x0 + i * (x1 - x0) / n
        box((.17, .17, 1.45), (x, y, .70), wood, (0, random.uniform(-.04, .04), random.uniform(-.1, .1)), bevel=.035)
        box((.23, .23, .07), (x, y, 1.44), wood)
    for z in (.55, 1.12):
        box((abs(x1 - x0), .08, .14), ((x0 + x1) / 2, y - .1, z), wood, bevel=.025)


def village(seed=11, lit=False, far=True):
    """houses on both sides of the road, church at the end. returns the church bell pivot"""
    colors = ['teal', 'pink', 'yellow', 'purple', 'blue', 'red', 'cream', 'green']
    rng = random.Random(seed)
    spots = [(-10.5, 28, .45), (10.5, 31, -.45), (-11.5, 42, .55), (12, 45, -.55)]
    if far:
        spots += [(-20, 55, .4), (20, 58, -.4), (-13, 62, .3), (15, 70, -.3), (-28, 40, .7), (28, 38, -.7)]
    houses = []
    for i, (x, y, r) in enumerate(spots):
        houses.append(house(x + road_x(y), y, colors[(i * 3 + seed) % 8], r, rng.uniform(5.6, 7.2), 4.4, rng.uniform(3.1, 3.8),
                            lit=lit, porch=i < 4, deco=i < 4, seed=seed + i))
    bell_ = church(-1.5, 76)
    return bell_


# ───────────── atmosphere ─────────────
def haze(color, near=30.0, far=380.0, most=.72):
    """distance fog baked into every material: depth for the big views"""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.startswith(('cloudm', 'bigsun', 'moonm', 'glow')) or 'HAZE' in m.node_tree.nodes:
            continue
        nt = m.node_tree
        out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.inputs['Surface'].is_linked), None)
        if not out:
            continue
        src = out.inputs['Surface'].links[0].from_socket
        cam = nt.nodes.new('ShaderNodeCameraData')
        mr = nt.nodes.new('ShaderNodeMapRange')
        mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = near, far
        mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 0.0, most
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = (*lin(color), 1)
        mix = nt.nodes.new('ShaderNodeMixShader')
        mix.name = 'HAZE'
        nt.links.new(cam.outputs['View Z Depth'], mr.inputs['Value'])
        nt.links.new(mr.outputs[0], mix.inputs['Fac'])
        nt.links.new(src, mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs['Surface'])


# ───────────── the whole town ─────────────
def prototype(build):
    """run build() at the origin, fuse its meshes per material and return them for cheap instancing"""
    before = set(core.sc.collection.objects)
    build()
    bpy.context.view_layer.update()
    new = [o for o in core.sc.collection.objects if o not in before]
    groups = {}
    for o in new:
        if o.type == 'MESH' and o.data.materials and not o.modifiers and not o.data.uv_layers:
            groups.setdefault(o.data.materials[0].name, []).append(o)
    parts = []
    for mname, objs in groups.items():
        verts, faces, smooth_, nv = [], [], [], 0
        for o in objs:
            M = o.matrix_world
            verts += [M @ v.co for v in o.data.vertices]
            faces += [[i + nv for i in p.vertices] for p in o.data.polygons]
            smooth_ += [p.use_smooth for p in o.data.polygons]
            nv += len(o.data.vertices)
        me = bpy.data.meshes.new('inst')
        me.from_pydata(verts, [], faces)
        me.polygons.foreach_set('use_smooth', smooth_)
        me.materials.append(bpy.data.materials[mname])
        me.set_sharp_from_angle(angle=math.radians(50))
        parts.append(me)
    bpy.data.batch_remove(new)
    SWAY[:] = [s for s in SWAY if s[0] not in new]
    return parts


def place(parts, x, y, rot=0.0, s=1.0, shadow=True):
    for me in parts:
        o = obj(me, None, (x, y, 0), (0, 0, rot), (s, s, s))
        o.visible_shadow = shadow


def thatch_hut():
    wall, straw = plaster('#f3e2bd'), mat('straw', '#c79a3c', .95, tex=tex_noise('straw', '#a87c28', '#dcb45a', cells=16, speck=.2), tile=1.2, bump=.8)
    wood = wood_mat()
    box((4.2, 3.6, 2.4), (0, 0, 1.2), wall, bevel=.05)
    box((1.0, .1, 1.8), (-.6, -1.82, .9), wood)
    cyl((0, 0, 2.3), (0, 0, 4.4), 3.7, .15, straw, 14)
    for sx in (-2.3, 2.3):
        box((.16, .16, 2.3), (sx, -2.4, 1.15), wood)


def plaza_tree():
    round_tree(0, 0, 7.5, 0)


ROADS = [((0, -40), (0, 52)), ((-70, 34), (70, 34)), ((-56, 66), (60, 60)), ((0, 66), (0, 130)), ((-4, 52), (-52, 100)), ((4, 52), (58, 104))]


def _near_road(x, y, m):
    for (ax, ay), (bx, by) in ROADS:
        dx, dy = bx - ax, by - ay
        t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
        if (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2 < m * m:
            return True
    return False


def big_village(seed=4, keep_out=()):
    """a whole town seen from far and from the air: plaza, church, roads and some seventy houses"""
    rng = random.Random(seed)
    colors = ['teal', 'pink', 'yellow', 'purple', 'blue', 'red', 'cream', 'green']
    protos = [prototype(lambda c=c, i=i: house(0, 0, c, 0, 6.2, 4.4, 3.3, porch=i % 2 == 0, deco=i % 4 == 0, seed=i))
              for i, c in enumerate(colors)]
    hut = prototype(thatch_hut)
    ms = mat('dirt', '#c4581f', .95, tex=tex_noise('dirt', '#b84a18', '#d97a34', '#8e3510', cells=10, speck=.2), tile=.3, bump=.7, spec=.1)
    for k, ((ax, ay), (bx, by)) in enumerate(ROADS):
        d = V((bx - ax, by - ay, 0)).normalized()
        n = V((-d.y, d.x, 0)) * (1.9 if k in (0, 1) else 1.4)
        a, b = V((ax, ay, .02 + k * .002)), V((bx, by, .02 + k * .002))
        mesh([a - n, b - n, b + n, a + n], [(0, 1, 2, 3)], ms)
    cyl((0, 57, .0), (0, 57, .035), 13, 13, ms, 48)
    church(0, 68)
    placed = [(0, 68, 9), (0, 57, 11)]

    def free(x, y, r):
        return all((x - a) ** 2 + (y - b) ** 2 > (r + c) ** 2 for a, b, c in list(placed) + list(keep_out))
    for (ax, ay), (bx, by) in ROADS:
        d = V((bx - ax, by - ay, 0))
        L = d.length
        d.normalize()
        n = V((-d.y, d.x, 0))
        for i in range(int(L / 7.6)):
            for side in (-1, 1):
                p = V((ax, ay, 0)) + d * (i * 7.6 + 4 + rng.uniform(-1, 1)) + n * side * rng.uniform(6.2, 8.0)
                if p.y < -4 or not free(p.x, p.y, 3.9) or _near_road(p.x, p.y, 4.4) or rng.random() < .12:
                    continue
                # the door faces the road
                face = -n * side
                rot = math.atan2(face.x, -face.y)
                far = abs(p.x) > 34 or p.y > 92
                place(hut if far and rng.random() < .5 else rng.choice(protos), p.x, p.y, rot, rng.uniform(.9, 1.1), shadow=p.y < 100)
                placed.append((p.x, p.y, 3.9))
    return placed


def plains(placed=(), seed=9):
    """trees and palm groves out to the horizon"""
    rng = random.Random(seed)
    palms = [prototype(lambda h=h: palm(0, 0, h)) for h in (7.0, 8.5, 9.5)]
    trees = [prototype(lambda k=k: round_tree(0, 0, 4.6, k)) for k in range(4)]

    def free(x, y):
        return not _near_road(x, y, 3.2) and all((x - a) ** 2 + (y - b) ** 2 > (c + 2) ** 2 for a, b, c in placed)
    n = 0
    while n < 260:
        x, y = rng.uniform(-90, 90), rng.uniform(4, 150)
        if free(x, y):
            place(rng.choice(trees if rng.random() < .55 else palms), x, y, rng.uniform(0, TAU), rng.uniform(.7, 1.1), shadow=y < 110)
            n += 1
    # a long river grove running to the horizon
    for _ in range(420):
        t = rng.random()
        x, y = 34 + t * 90 + rng.gauss(0, 6), 70 + t * 330 + rng.gauss(0, 8)
        place(rng.choice(palms + trees), x, y, rng.uniform(0, TAU), rng.uniform(.8, 1.3), shadow=False)
    for _ in range(700):
        x, y = rng.uniform(-320, 320), rng.uniform(140, 520)
        place(rng.choice(trees), x, y, rng.uniform(0, TAU), rng.uniform(.5, 1.0), shadow=False)
