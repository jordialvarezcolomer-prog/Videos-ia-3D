"""'Big Mouth' v2 — shot list and renderer (EEVEE, 1080x1920, 30 fps). Run under xvfb-run.
  python3 film.py --preview OUTDIR [shot ...]          one still per shot (--at 0.2,0.8 to choose moments)
  python3 film.py --render OUTDIR [shot ...]           all frames, resumable; --budget SECONDS stops cleanly
"""
import math, os, random, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from core import *
import core
from avatar import *
from world import *
from creature import Monster, Goat

FPS = 30
SHOTS = []


def shot(name, dur):
    def deco(fn):
        SHOTS.append((name, dur, fn))
        return fn
    return deco


def dolly(c, p0, p1, t0, t1=None, lens=None, lens1=None):
    """smooth camera move; returns f(u, t)"""
    def f(u, t):
        k = smooth(u * .86 + .07)
        aim(c, lerp(p0, p1, k), lerp(t0, t1 or t0, k), t=t, lens=None if lens is None else lerp(lens, lens1 or lens, k))
    return f


def meadow(tone='yellow', ground_tone='green', clear=(), y1=60, height=1.0, road=True, half=22, density=1.0, deco=True):
    """ground + grass + small detail, shared by the outdoor sets"""
    ground(ground_tone, road)
    grass(tone, -8, y1, half, density, height, road, clear)
    if deco:
        turf('green' if ground_tone == 'green' else 'dry', clear, road)
        if ground_tone == 'green':
            flowers(clear=clear, road=road)
        rocks(road=road)


def town(clear, lit=False, extra_clear=()):
    """two hero houses framing the road"""
    a = house(road_x(13) - 6.6, 13, 'pink', .5, lit=lit, open_=0)
    b = house(road_x(15) + 6.8, 15, 'teal', -.5, lit=lit)
    return a, b


HERO = [(road_x(13) - 6.6, 12, 5.4), (road_x(15) + 6.8, 14, 5.4)]
BACK = [(-10, 28, 5), (11, 31, 5), (-11, 42, 5), (12, 45, 5)]


# ═════ 1 · the rule ═════
@shot('01_grass_eyes', 3.0)
def s01():
    sky('golden', (-20, 130, 50), sun=(36, 280, 20, 13, '#ffb860'))
    meadow('dry', 'dry', y1=55, height=1.75, road=False, deco=False)
    horizon(2)
    for x, y in ((-9, 34), (11, 40), (-15, 52)):
        palm(x, y, random.uniform(7, 9))
    mon = Monster((.7, 17), 0.0, 1.0)
    bake()
    c = camera(35)
    d = dolly(c, (0, -5.5, 2.6), (.3, 1.5, 2.5), (.2, 14, 3.2), (.6, 17, 3.0))

    def anim(u, t):
        d(u, t)
        mon.put(.7, 17, -7.6 + 2.0 * seg(u, .2, .95))
        mon.pose(t, mouth=.05, tilt=.16 * seg(u, .6, .9))
    return anim


@shot('02_girl_hears', 3.0)
def s02():
    sky('golden', (16, 130, 44))
    town(HERO)
    village()
    meadow(clear=HERO + BACK + [(road_x(4), 4, 2.3)])
    horizon()
    palm(-13, 22, 8.5)
    round_tree(14, 24, 6.5)
    g = Avatar('girl', (road_x(4), 4, 0), 0.0)
    bake()
    c = camera(42)
    d = dolly(c, (-1.0, -3.4, 2.3), (-.3, -1.4, 2.25), (road_x(4), 4, 1.85), (road_x(4), 4, 2.0))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .38, .60), 1.2)
        g.act('smile' if u < .46 else 'surprise', t, look=-1.0 * seg(u, .36, .46))
        g.pose({'neck': (0, 0, -.85 * k), 'waist': (0, 0, -.20 * k), 'sr': (.3 * k, .25 * k, 0), 'er': .7 * k}, t=t)
    return anim


# ═════ 2 · the creature ═════
@shot('03_rises', 2.5)
def s03():
    sky('golden', (-36, 130, 44))
    house(5.6, 17, 'teal', -.25)
    house(-9.0, 21, 'yellow', .35)
    meadow(clear=[(5.6, 16, 5.2), (-9, 20, 5)], road=True)
    horizon()
    palm(12, 26, 9)
    mon = Monster((-1.6, 18.5), 0.0, 1.3)
    bake()
    c = camera(28)
    d = dolly(c, (.6, -4.0, 1.5), (.3, -1.6, 1.35), (0, 16, 5.0), (0, 16, 7.2))

    def anim(u, t):
        d(u, t)
        mon.put(-1.6, 18.5, -7.5 * (1 - seg(u, .0, .72)))
        mon.pose(t, mouth=.08 + .95 * back(seg(u, .6, .9)), stoop=.35 * (1 - seg(u, .2, .8)))
    return anim


@shot('04_church', 2.5)
def s04():
    sky('dusk', (30, 130, 74))
    church(3.0, 30)
    house(-9.5, 27, 'pink', .35, lit=True)
    house(-12, 14, 'blue', .6, lit=True, porch=False)
    meadow(clear=[(4, 30, 9), (-9.5, 26, 5), (-12, 14, 5)])
    horizon()
    palm(14, 30, 9)
    mon = Monster((-8, 34), .9, 2.1)
    bake()
    c = camera(24)
    d = dolly(c, (2.0, -4.0, 1.2), (1.2, -2.0, 1.2), (0, 30, 9.0), (-.5, 30, 11.5))

    def anim(u, t):
        d(u, t)
        x = -9.5 + 4.6 * u
        mon.put(x, 36, 0, .55)
        mon.pose(t, walk=5.0 * u / 2.1 * 2, amp=.85, mouth=.35, turn=-.35 * seg(u, .35, .8))
    return anim


@shot('05_jaw', 2.5)
def s05():
    sky('dusk', (14, 130, 62))
    ground('green', False)
    horizon(9)
    mon = Monster((0, 12))
    bake()
    c = camera(55)
    d = dolly(c, (2.8, 4.0, 6.5), (.8, 5.2, 6.9), (0, 10.4, 7.6), (0, 10.4, 7.15))

    def anim(u, t):
        d(u, t)
        mon.pose(t, mouth=.05 + 1.2 * back(seg(u, .14, .62), 1.4), tilt=.2 * math.sin(u * 3.4), reach=.1 * seg(u, .4, 1))
    return anim


# ═════ 3 · how the village protects itself ═════
@shot('06_bell_door', 2.5)
def s06():
    sky('golden', (15, 130, 46))
    h = house(.4, 10, 'pink', 0.0, 7.4)
    house(-9.5, 14, 'yellow', .4, porch=False)
    house(10, 15, 'blue', -.4, porch=False)
    meadow(clear=[(.4, 9, 5.4), (-9.5, 13, 5), (10, 14, 5)], road=False)
    horizon()
    palm(-6.5, 13, 8)
    palm(7, 18, 9)
    bake()
    c = camera(36)
    d = dolly(c, (-3.2, -2.6, 1.3), (-.6, 1.8, 2.1), (0, 8, 2.3), (.1, 8, 2.35))

    def anim(u, t):
        d(u, t)
        h['bell'].rotation_euler.y = .6 * math.sin(t * 8) * (1 - .45 * u)
        if 'hammock' in h:
            h['hammock'].rotation_euler.x = .12 * math.sin(t * 2.2)
    return anim


@shot('07_secret', 3.0)
def s07():
    sky('golden', (-12, 130, 40))
    house(1.6, 11.5, 'teal', 0.0, 7.4)
    house(-8.6, 13, 'purple', .45, porch=False)
    meadow(clear=[(1.6, 10.5, 5.6), (-8.6, 12, 5), (0, 2.6, 2.6)], road=False)
    horizon()
    palm(8.5, 14, 8)
    gran = Avatar('gran', (.85, 3.0, 0), -.85, 1.08)
    girl = Avatar('girl', (-.75, 2.85, 0), .75, .90)
    bake()
    c = camera(48)
    d = dolly(c, (-.5, -5.2, 2.2), (.15, -3.5, 2.2), (0, 3, 1.6), (0, 3, 1.75))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .04, .34), 1.0)
        gran.act('quiet' if u < .2 else 'worried', t, talk=t if .24 < u < .9 else None, look=1)
        gran.pose({'waist': (.30 * k, 0, 0), 'neck': (-.12 * k, 0, 0), 'sl': (1.5 * k, .05, .35 * k), 'el': 1.9 * k,
                   'sr': (.2, .05, 0)}, t=t)
        girl.act('neutral' if u < .62 else 'surprise', t, look=-1)
        girl.pose({'neck': (-.08, .14 * seg(u, .1, .4), 0), 'waist': (0, .05 * seg(u, .1, .4), 0)}, t=t)
    return anim


def classroom():
    floor = mat('cfloor', '#c9a878', .6, tex=tex_wood('cfloor', '#cfae7c', '#a5814f', planks=8), tile=.35, spec=.3)
    wall = plaster('#f4ecd6')
    wood = wood_mat('desk', '#a4602c', '#5c3014', 1.4)
    beam = wood_mat('cbeam', '#7a3e1a', '#3c1e0c', .8)
    box((15, 15, .2), (0, 4, -.1), floor, bevel=0)
    box((15, .2, 7), (0, 8, 3.5), wall, bevel=0)
    for s in (-1, 1):
        box((.2, 15, 7), (s * 5.7, 4, 3.5), wall, bevel=0)
        box((.3, 15, 1.2), (s * 5.55, 4, .6), C('#14968c', .7))
    box((15, .26, 1.2), (0, 7.85, .6), C('#14968c', .7))
    box((15, .3, .1), (0, 7.82, 1.25), C('#f7f1e3', .7))

    def chalkboard():
        W, H = 1024, 512
        base = np.array(rgb('#1f5a3c')) * (.86 + .28 * fbm(W, H, 6, 5, 8))[..., None]
        im = Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
        dr = ImageDraw.Draw(im)
        chalk = (240, 240, 228, 235)
        cx, cy = 380, 260
        for sgn in (-1, 1):
            pts = [(cx + t * 270, cy + sgn * 170 * (1 - t * t)) for t in (i / 20 * 2 - 1 for i in range(21))]
            dr.line(pts, fill=chalk, width=12, joint='curve')
            for i in range(8):
                t = -.82 + i * .22
                x, y = cx + t * 270, cy + sgn * 170 * (1 - t * t)
                dr.line([(x, y), (x + 26, y - sgn * 70 * (1 - abs(t) * .4)), (x + 52, y - sgn * 4)], fill=chalk, width=8, joint='curve')
        # "shhh": a finger on lips
        dr.arc((740, 150, 940, 300), 20, 160, fill=chalk, width=12)
        dr.arc((740, 200, 940, 350), 200, 340, fill=chalk, width=12)
        dr.rounded_rectangle((815, 90, 865, 410), 24, outline=chalk, width=12)
        return image('chalk', np.asarray(im, dtype=np.float32) / 255)
    plane(6.4, 3.2, (0, 7.82, 3.15), mat('chalkm', rough=.9, tex=chalkboard(), coords='uv', spec=0))
    for z in (1.5, 4.8):
        box((6.8, .22, .16), (0, 7.8, z), wood)
    for s in (-1, 1):
        box((.16, .22, 3.3), (s * 3.3, 7.8, 3.15), wood)
    for k in range(9):
        box((.3, 15, .34), (-5.2 + k * 1.3, 4, 6.55), beam)
    box((15, 15, .1), (0, 4, 6.8), C('#c99a3c', .9), bevel=0)
    for k, col in enumerate(('#ff7ab0', '#ffd43b', '#6ec6ff', '#9be15d')):
        box((.8, .05, 1.0), (-5.0 + k * .12, 7.86, 4.9 - k * .1) if k == 0 else (3.8 + (k - 1) * .65, 7.86, 3.6 + (k % 2) * .5), C(col, .8), (0, .06 * (k - 1.5), 0))
    box((2.4, .4, .1), (-4.3, 7.75, 3.3), wood)
    for i in range(3):
        pot(-5.1 + i * .8, 7.72, 3.35, .8, ['#ff4f8b', '#ffd43b', '#ffffff'][i])
    chili(4.9, 7.7, 5.2)
    light('AREA', (-5.0, 1.0, 4.8), '#ffe7b8', 380, 2.5, (math.radians(65), 0, math.radians(-70)))
    light('AREA', (2.0, -2.0, 5.5), '#e8f0ff', 260, 5.0, (math.radians(45), 0, math.radians(15)), shadow=False)


def desk(x, y):
    wood = wood_mat('desk', '#a4602c', '#5c3014', 1.4)
    box((1.5, .85, .12), (x, y, 1.12), wood, bevel=.03)
    for dx in (-.65, .65):
        for dy in (-.32, .32):
            box((.11, .11, 1.08), (x + dx, y + dy, .54), wood)
    box((.55, .4, .03), (x - .15, y - .03, 1.20), C('#fbf8ee', .8), (0, 0, .15))
    box((.5, .035, .035), (x + .35, y - .05, 1.20), C('#f5c518', .5), (0, 0, -.5))


@shot('08_class_quiet', 3.5)
def s08():
    sky('golden', None)
    classroom()
    teacher = Avatar('teacher', (1.3, 6.3, 0), -.12, 1.3)
    kids = []
    for i, (x, y, look) in enumerate(((-1.7, 2.6, 'girl'), (1.9, 2.3, 'kid1'), (-2.7, 4.7, 'kid2'), (3.1, 4.5, 'boy'))):
        k = Avatar(look, (x, y + .72, -.30), -.22 if x < 0 else .22, .86)
        if look == 'boy':
            k = k
        desk(x, y)
        kids.append(k)
    bake()
    c = camera(30)
    d = dolly(c, (.4, -4.4, 4.3), (.2, -2.0, 3.9), (.2, 4.5, 2.0), (.3, 4.5, 2.1))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .06, .30), 1.3)
        # finger on lips, then the whole class copies
        teacher.act('quiet', t)
        teacher.pose({'sr': (1.80 * k, .50 * k, .50 * k), 'er': .62 * k, 'sl': (.15, .1, 0), 'waist': (.06 * k, 0, -.06 * k)}, t=t)
        for i, kid in enumerate(kids):
            v = back(seg(u, .38 + i * .08, .56 + i * .08), 1.3)
            kid.act('neutral' if v < .5 else 'quiet', t, look=1 if i % 2 == 0 else -1)
            side = 'sr' if i % 2 else 'sl'
            kid.pose(SIT, {side: (1.80 * v, .50 * v, .50 * v), 'e' + side[1]: .62 * v, 'sl' if i % 2 else 'sr': (.35, 0, 0),
                           'el' if i % 2 else 'er': .9, 'neck': (0, 0, .1 * math.sin(i * 2.0))}, t=t)
    return anim


# ═════ 4 · the legend (red sunset) ═════
def legend_set(clear=(), sun=True):
    sky('red', (18, 130, 44), sun=(-34, 280, 18, 14, '#ff9a3c') if sun else None)
    house(-9, 17, 'yellow', .45, lit=True, porch=False, deco=False)
    meadow('dry', 'dry', clear=list(clear) + [(-9, 16, 5)], road=False)
    horizon(21)
    palm(9, 22, 8)
    palm(14, 34, 9)


@shot('09_boy_mocks', 2.5)
def s09():
    legend_set([(0, 3, 3.6), (0, -1, 3)])
    boy = Avatar('boy', (.75, 3.0, 0), -.5)
    other = Avatar('kid1', (-.95, 3.2, 0), .8)
    bake()
    c = camera(45)
    d = dolly(c, (1.3, -4.6, 2.0), (.5, -3.2, 2.0), (0, 3, 1.6), (0, 3, 1.75))

    def anim(u, t):
        d(u, t)
        shake = math.sin(t * 17)
        boy.act('laugh', t)
        boy.pose({'sl': (1.45, .1, .1), 'el': .1, 'waist': (-.10 + .05 * shake, 0, 0), 'neck': (-.12 + .06 * shake, .1, 0),
                  'sr': (.3, .2, .5), 'er': 1.5, 'hips': (0, 0, .02 * shake)}, t=t)
        other.act('worried', t, look=1)
        other.pose({'neck': (.26 * seg(u, .1, .5), 0, 0), 'waist': (.10 * seg(u, .1, .5), 0, 0), 'sl': (.2, -.05, .3), 'sr': (.2, -.05, .3)}, t=t)
    return anim


def staff(x, y, color='#6dff9a'):
    """returns (pivot, halo card)"""
    piv = live(empty((x, y, 0)))
    with group(piv):
        tube([(0, 0, .02), (.06, 0, 1.3), (-.04, 0, 2.4), (.05, 0, 3.0)], [.07, .06, .055, .09], trunk_mat(), 2)
        ico(.16, (.05, 0, 3.15), glow(color, 3.0), 3, smooth_=True)
        h = halo((.05, -.25, 3.15), .8, color, 1.0, .75)
    return piv, h


@shot('10_old_woman', 2.5)
def s10():
    legend_set([(0, 3, 4), (-1, -1, 3)])
    crone = Avatar('crone', (-1.05, 3.6, 0), .45, 1.04)
    boy = Avatar('boy', (1.2, 3.0, 0), -.8, .95)
    piv, h = staff(-1.72, 3.1)
    h.scale = (.4, .4, .4)
    bake()
    c = camera(40)
    d = dolly(c, (-1.9, -4.8, 1.5), (-1.0, -3.4, 1.55), (-.1, 3.3, 1.75), (-.2, 3.3, 1.9))

    def anim(u, t):
        d(u, t)
        boy.act('laugh', t)
        shake = math.sin(t * 16)
        boy.pose({'sl': (1.5, .08, .1), 'waist': (.10 * shake, 0, 0), 'neck': (.06 * shake, 0, 0), 'sr': (.3, .2, .5), 'er': 1.5}, t=t)
        k = seg(u, .25, .7)
        crone.act('neutral' if u < .5 else 'angry', t, look=1)
        crone.pose({'waist': (.30 - .14 * k, 0, 0), 'neck': (-.05 - .22 * k, 0, 0), 'sl': (.6, .2, 0), 'el': .9}, t=t)
    return anim


@shot('11_curse', 3.0)
def s11():
    legend_set([(0, 2, 3.4), (0, -.5, 3.2), (.2, -3.6, 3.0)], sun=False)
    crone = Avatar('crone', (0, 3, 0), 0.0, 1.1)
    piv, h = staff(.80, 2.75)
    glow_ = light('POINT', (.9, 1.8, 3.4), '#6dff9a', 0, .3, shadow=False)
    fill = light('POINT', (-1.0, .6, 2.0), '#6dff9a', 0, .5, shadow=False)
    motes = [live(ico(.04, (0, 0, -5), glow('#3dff7a', 1.4), 1)) for _ in range(40)]
    bake()
    c = camera(45)
    d = dolly(c, (.3, -3.8, 1.0), (.12, -2.0, 1.0), (.1, 3, 2.2), (.05, 3, 2.45))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .06, .5), 1.1)
        crone.act('angry', t, talk=t if .3 < u < .85 else None)
        crone.pose({'sr': (1.1 * k, .5 * k, 0), 'er': .9 * k, 'sl': (.5 * k, 1.1 * k, 0), 'el': .7 * k, 'neck': (-.08 * k, 0, 0),
                    'waist': (.08 * (1 - k), 0, 0)}, t=t)
        piv.location = (.80 + .14 * k, 2.75 - .25 * k, .7 * k)
        p = seg(u, .28, .7)
        glow_.data.energy = 230 * p * (1 + .15 * math.sin(t * 21))
        fill.data.energy = 35 * p
        h.scale = (.4 + 1.4 * p + .12 * math.sin(t * 17),) * 3
        for i, m in enumerate(motes):
            a, r = i * 2.4 + t * (1.4 + (i % 5) * .2), .35 + (i % 9) * .14
            z = 1.0 + ((t * (.5 + (i % 4) * .15) + i * .23) % 3.0)
            m.location = (math.cos(a) * r * 1.6, 3 + math.sin(a) * r, z) if p > .05 else (0, 0, -5)
            m.scale = (.028 * p,) * 3
    return anim


@shot('12_mouth_grows', 3.0)
def s12():
    legend_set([(0, 3, 3.2), (0, 0, 2.6)])
    boy = Avatar('boy', (0, 3, 0), 0.0)
    gum = mat('mgum', '#7a1214', .28, spec=.6)
    tooth = C('#f2e6b8', .3, spec=.6)
    with group(boy.j['neck']):
        big = live(empty((0, -.36, .24), name='bigmouth'))
    with group(big):
        ico(.17, (0, .05, 0), C('#140202', 1.0, spec=0), 4, (1.5, .35, .95), smooth_=True)
        up = [(t * .27, -.035 + .09 * t * t, .15 - .13 * t * t) for t in (i / 8 * 2 - 1 for i in range(9))]
        lo = [(t * .25, -.035 + .09 * t * t, -.17 + .19 * t * t) for t in (i / 8 * 2 - 1 for i in range(9))]
        tube(up, .030, gum)
        tube(lo, .034, gum)
        for i in range(1, 8):
            cyl(up[i], (up[i][0], up[i][1] - .02, up[i][2] - .10), .020, .001, tooth, 6)
            cyl(lo[i], (lo[i][0], lo[i][1] - .02, lo[i][2] + .085), .020, .001, tooth, 6)
        tongue = live(tube([(0, -.02, -.10), (.02, -.09, -.17), (.04, -.12, -.27)], [.05, .045, .012], gum))
    light('POINT', (-1.5, 1.0, 1.0), '#6dff9a', 110, .3, shadow=False)
    bake()
    c = camera(70)
    d = dolly(c, (.35, -4.0, 2.35), (.05, -2.3, 2.25), (0, 3, 2.2), (0, 3, 2.15))
    blank = card('blank', lambda: None)

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .2, .82), 1.3)
        boy.face('surprise' if u < .22 else 'fear')
        if u > .22:
            boy.m_mouth.node_tree.nodes['TEX'].image = blank
        s = seg(u, .2, .3)
        big.scale = ((.35 + 1.55 * k) * s, s, (.3 + 2.0 * k) * s)
        jit = .05 * math.sin(t * 31) * k
        h = back(seg(u, .55, .85))
        boy.pose({'neck': (0, jit, 0), 'sl': (.9 * h, .2 * h, .3), 'sr': (.9 * h, .2 * h, .3), 'el': 1.5 * h, 'er': 1.5 * h}, t=t)
    return anim


@shot('13_silhouette', 3.0)
def s13():
    sky('red', (-18, 130, 66), sun=(2, 240, 24, 19, '#ffb040'))
    ground('dry', False)
    grass('dry', -6, 46, 24, 1.0, 1.1, False)
    horizon(31, 110, y0=90)
    for x, y in ((-13, 52), (-8, 60), (11, 48), (16, 63)):
        palm(x, y, random.uniform(7, 10))
    mon = Monster((-7.5, 36), math.pi / 2, 1.25)
    bake()
    c = camera(45)

    def anim(u, t):
        aim(c, (0, -5, 2.6), (-.6 + 1.2 * u, 36, 6.0), t=t, shake=.002)
        mon.walk_from(t, -7.5, 36, math.pi / 2, 10.0 * u, amp=1.0, mouth=.55 + .2 * math.sin(t * 2), stoop=.06)
    return anim


@shot('v_hook', 5.3)
def s_hook():
    """opening: the silhouette at sunset stops, notices the viewer and rushes in"""
    sky('red', (-18, 130, 66), sun=(2, 240, 24, 19, '#ffb040'))
    ground('dry', False)
    grass('dry', -6, 46, 24, 1.0, 1.1, False)
    horizon(31, 110, y0=90)
    for x, y in ((-13, 52), (-8, 60), (11, 48), (16, 63)):
        palm(x, y, random.uniform(7, 10))
    mon = Monster((-3.6, 36), math.pi / 2, 1.25)
    under = light('POINT', (0, 29, 5.0), '#ff5a20', 0, .6, shadow=False)
    bake()
    c = camera(45)

    def anim(u, t):
        dist = 4.2 * min(1.0, t / 2.3) - .5 * max(0.0, 1 - t / .4) * 0
        look = back(seg(t, 2.55, 2.95), 1.4)       # the head snaps round first
        body = seg(t, 3.15, 3.9)
        body = body * body * (3 - 2 * body)
        rush = seg(t, 3.75, 5.25) ** 2.2
        heading = math.pi / 2 * (1 - body)
        mon.put(-3.6 + 4.2 * min(1.0, t / 2.3), 36, 0.0, heading)
        mon.pose(t, walk=dist, amp=1.0, stoop=.06 + .22 * rush, reach=.5 * rush,
                 turn=-math.pi / 2 * look * (1 - body), tilt=.35 * look * (1 - rush),
                 mouth=.2 if t < 3.0 else .2 + .8 * seg(t, 3.5, 4.4))
        bpy.context.view_layer.update()
        head = mon.j['head'].matrix_world.translation
        start_pos, start_aim = V((0, -5, 2.6)), V((-.4, 36, 6.0))
        near_pos, near_aim = V((head.x, head.y - 6.2, head.z - 1.6)), V((head.x, head.y, head.z - .7))
        aim_k = max(.45 * seg(t, 2.5, 3.9), min(1.0, rush * 1.3))
        aim(c, tuple(start_pos.lerp(near_pos, rush)), tuple(start_aim.lerp(near_aim, aim_k)), t=t, shake=.002 + .05 * rush)
        under.location = (head.x + .8, head.y - 3.5, head.z - 2.8)
        under.data.energy = 520 * seg(t, 3.2, 4.4)
    return anim


@shot('14_hungry', 3.0)
def s14():
    sky('dusk', (-34, 130, 30))
    meadow('dry', 'green', height=1.3, road=False, deco=False)
    horizon(41)
    palm(-12, 30, 9)
    palm(13, 36, 8)
    mon = Monster((0, 18), 0.0)
    light('POINT', (3.0, 6.0, 2.5), '#ffb070', 420, .8, shadow=False)
    bake()
    c = camera(32)
    d = dolly(c, (3.0, -.2, 1.6), (1.5, 2.4, 1.45), (0, 14, 5.6), (0, 13, 6.6))

    def anim(u, t):
        d(u, t)
        y = 21 - 7.5 * u
        mon.put(0, y, 0, -.1)
        mon.pose(t, walk=21 - y, amp=.9, mouth=.4 + .75 * back(seg(u, .55, .82)), stoop=.12, tilt=.18 * seg(u, .5, .9))
    return anim


# ═════ 5 · yesterday ═════
def yard(skyk='sunset', cloud=(15, 130, 44), home=(6.0, 13), clear=()):
    sky(skyk, cloud, sun=None)
    house(*home, 'teal', -.3, lit=False)
    house(-10.5, 20, 'purple', .45, porch=False)
    meadow(clear=[(*home, 5.6), (-10.5, 19, 5)] + list(clear))
    horizon(51)
    palm(-7.5, 17, 8.5)
    round_tree(13.5, 22, 6.5)
    palm(-15, 30, 9)


@shot('15_girl_goat', 2.5)
def s15():
    yard(clear=[(0, 4, 2.6)])
    girl = Avatar('girl', (.65, 4.2, 0), -.5)
    goat = Goat((-.85, 3.7), .95)
    bake()
    c = camera(45)
    d = dolly(c, (.9, -3.8, 1.9), (.1, -2.0, 1.75), (-.1, 4, 1.25), (-.1, 4, 1.35))

    def anim(u, t):
        d(u, t)
        pet = math.sin(t * 7)
        girl.act('happy' if u > .45 else 'smile', t, look=-1)
        girl.pose({'waist': (.12, -.10, 0), 'neck': (.12, -.06, -.2), 'sl': (.75 + .10 * pet, .28, 0), 'el': .45 + .12 * pet,
                   'kl': .12, 'kr': .12, 'hl': (.06, 0), 'hr': (.06, 0)}, t=t)
        goat.pose(t, look=.35 * seg(u, .3, .6))
    return anim


@shot('16_goat_jumps', 2.5)
def s16():
    yard(home=(11, 21))
    for a, b in ((-12, -1.9), (-1.9, 1.9), (1.9, 3.4)):
        fence(a, b, 8.4)
    goat = Goat()
    bake()
    c = camera(42)

    def anim(u, t):
        y = 3.2 + 9.6 * (u * .9 + .1 * smooth(u))
        x = road_x(y)
        h = 1.9 * math.exp(-((y - 8.4) / 1.25) ** 2)
        goat.put(x, y, h, math.pi - .08)
        goat.root.rotation_euler.x = .34 * math.sin(clamp((y - 8.4) / 1.6, -1, 1) * math.pi) * -1
        goat.pose(t, gait=(y - 3.2) * 1.0, amp=1.0 - .6 * clamp(h / 1.5))
        aim(c, (-4.2, 4.6, 1.5), (x * .7 + .1, y * .7 + 2.5, 1.2 + h * .45), t=t)
    return anim


@shot('17_chase', 2.5)
def s17():
    yard(cloud=(-14, 130, 46), home=(10.5, 20))
    fence(-12, -2.0, 8.4)
    fence(2.0, 9, 8.4)
    girl = Avatar('girl')
    goat = Goat()
    bake()
    c = camera(35)

    def anim(u, t):
        y = 6.5 + 10 * u
        girl.put(road_x(y), y, 0, math.pi - .05)
        girl.act('surprise', t)
        girl.pose(run(y - 6.5, .85), t=t)
        gy = y + 9
        goat.put(road_x(gy), gy, 0, math.pi)
        goat.pose(t, gait=y - 6.5)
        aim(c, (road_x(y - 6.4) - 1.7, y - 6.4, 2.7), (road_x(y + 1), y + 1, 1.55), t=t, shake=.012)
    return anim


@shot('18_tall_grass', 3.0)
def s18():
    sky('dusk', (16, 130, 46))
    meadow('yellow', 'gold', height=1.85, road=False, deco=False, clear=[(0, 5.4, 1.2)])
    horizon(61)
    palm(-12, 28, 9)
    palm(10, 34, 8)
    girl = Avatar('girl')
    bake()
    c = camera(40)

    def anim(u, t):
        x, y = -.9 + 1.8 * u, 5 + u
        girl.put(x, y, 0, .2)
        girl.act('worried' if u > .4 else 'neutral', t, look=math.sin(u * 6.5))
        girl.pose(walk(2.0 * u, .65), {'neck': (0, 0, .75 * math.sin(u * 6.5)), 'sl': (.2, .4, 0), 'sr': (.2, .4, 0), 'el': .7, 'er': .7}, t=t)
        aim(c, (0, -4.6 + 1.8 * smooth(u), 3.8), (-.3 + .6 * u, 5.5, 1.55), t=t)
    return anim


@shot('19_voice', 2.5)
def s19():
    sky('dusk', (13, 130, 40))
    meadow('yellow', 'gold', height=1.2, road=False, deco=False, clear=[(0, 4, 1.7), (0, 0, 2.0)])
    horizon(61)
    girl = Avatar('girl', (0, 4, 0), .1)
    bake()
    c = camera(70)
    d = dolly(c, (.6, -3.8, 2.35), (.2, -2.0, 2.25), (0, 4, 2.1), (0, 4, 2.15))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .2, .38), 1.4) * (1 - seg(u, .64, .82))
        e = 'surprise' if .2 < u < .48 else 'happy' if u > .66 else 'smile' if u > .48 else 'neutral'
        girl.act(e, t, look=1.0 * k)
        girl.pose({'neck': (-.05 * k, .08 * k, .42 * k), 'waist': (0, 0, .12 * k)}, t=t)
    return anim


def home(lamp=True, window=True):
    """the inside of grandma's house; the window wall is at y=6"""
    wall = plaster('#e2a35c')
    low = plaster('#a9542c')
    floor = mat('hfloor', '#9a5a2c', .55, tex=tex_wood('hfloor', '#a86534', '#6c3a1a', planks=8), tile=.3, spec=.35)
    wood = wood_mat('hwood', '#7a3f1c', '#3a1c0a', 1.0)
    box((15, 15, .2), (0, 3, -.1), floor, bevel=0)
    if window == 'door':
        for x in (-3.9, 3.9):
            box((4.6, .3, 7), (x, 6, 3.5), wall, bevel=0)
            box((4.6, .34, 1.0), (x, 6, .5), low, bevel=0)
        box((3.2, .3, 2.4), (0, 6, 5.8), wall, bevel=0)
        for x in (-1.7, 1.7):
            box((.22, .42, 4.7), (x, 5.95, 2.35), wood)
        box((3.7, .5, .22), (0, 5.93, 4.65), wood)
    elif window:
        for x in (-4.0, 4.0):
            box((4.6, .3, 7), (x, 6, 3.5), wall, bevel=0)
            box((4.6, .34, 1.0), (x, 6, .5), low, bevel=0)
        box((3.4, .3, 1.0), (0, 6, .5), low, bevel=0)
        box((3.4, .3, 2.6), (0, 6, 5.4), wall, bevel=0)
        for x in (-1.75, 1.75):
            box((.22, .42, 3.3), (x, 5.95, 2.55), wood)
        for z in (1.0, 4.1):
            box((3.8, .5, .2), (0, 5.93, z), wood)
        for x in (-1.45, -1.12, 1.12, 1.45):
            box((.2, .12, 3.0), (x, 5.82, 2.55), C('#1c8c80', .6))
        for s in (-1, 1):
            box((.5, .12, 3.3), (s * 2.15, 5.76, 2.55), C('#1c8c80', .6), bevel=.03)
            for z in (1.3, 2.55, 3.8):
                box((.42, .04, .09), (s * 2.15, 5.68, z), wood)
        pot(-1.2, 5.75, 1.1, .7)
    else:
        box((14, .3, 7), (0, 6, 3.5), wall, bevel=0)
        box((14, .34, 1.0), (0, 6, .5), low, bevel=0)
    for s in (-1, 1):
        box((.3, 15, 7), (s * 6, 3, 3.5), wall, bevel=0)
    for k in range(8):
        box((.35, 15, .32), (-5.6 + k * 1.6, 3, 5.9), wood)
    box((15, 15, .1), (0, 3, 6.15), C('#8a5a26', .9), bevel=0)
    chili(-2.75, 5.7, 3.7)
    bell(2.7, 5.66, 4.1, 1.3)
    # a woven rug, a shelf with pots and a framed picture
    for i, col in enumerate(('#c92a2a', '#f4b81f', '#1c8c80', '#f7f1e3', '#c92a2a')):
        cyl((0, 2.8, .002 + i * .004), (0, 2.8, .008 + i * .004), 2.0 - i * .34, 2.0 - i * .34, C(col, .95), 36)
    box((1.8, .4, .1), (-4.0, 5.65, 2.7), wood)
    for i in range(3):
        pot(-4.6 + i * .6, 5.65, 2.75, .65, '#ffd43b')
    box((1.1, .08, .85), (3.9, 5.8, 3.3), wood)
    box((.9, .05, .65), (3.9, 5.75, 3.3), C('#86c4f7', .8), bevel=0)
    ico(.22, (3.75, 5.74, 3.2), C('#4f8a14', .8), 2, (1.6, .15, .8))
    if lamp:
        box((.95, .95, .1), (3.0, 3.8, 1.2), wood)
        box((.14, .14, 1.15), (3.0, 3.8, .6), wood)
        lantern(3.0, 3.8, 1.48, 0)
        light('POINT', (2.6, 3.0, 2.2), '#ffa640', 230, .25)
    light('AREA', (-2.0, -2.0, 4.6), '#8a9cff', 90, 3.0, (math.radians(60), 0, math.radians(-20)), shadow=False)


def night_yard():
    sky('night', (11, 130, 40))
    ground('green', False, z=-.06)
    fence(-9, 9, 14)
    horizon(71, 60)


def chair(x, y):
    wood = wood_mat('hwood', '#7a3f1c', '#3a1c0a', 1.0)
    piv = live(empty((x, y, 0)))
    with group(piv):
        box((1.35, 1.05, .12), (0, .1, .50), wood)
        for dx in (-.58, .58):
            box((.12, .12, 2.1), (dx, .62, 1.1), wood)
            box((.12, .12, .5), (dx, -.3, .28), wood)
            tube([(dx, -.75, .16), (dx, 0, .03), (dx, .85, .22)], .055, wood, 2)
        for z in (1.25, 1.6, 1.95):
            box((1.2, .09, .16), (0, .64, z), wood)
    return piv


@shot('20_gran_home', 2.5)
def s20():
    sky('dusk', None)
    home()
    night = plane(3.6, 3.2, (0, 6.3, 2.55), C('#2a2a6a', 1.0))
    ch = chair(.2, 3.5)
    with group(ch):
        gran = Avatar('gran', (0, -.05, .02), -.12, 1.06)
    cyl((.2, 2.56, 1.36), (.2, 2.53, 1.40), .27, .27, C('#a4602c', .6), 24)
    cyl((.2, 2.53, 1.40), (.2, 2.522, 1.411), .23, .23, C('#f4ecd8', .9), 24)
    for k_ in range(6):
        ico(.04, (.2 + math.cos(k_ * 1.047) * .11, 2.50, 1.41 + math.sin(k_ * 1.047) * .09), C('#d6336c', .7), 1)
    bake()
    c = camera(40)
    d = dolly(c, (-1.6, -4.0, 2.5), (-.7, -2.4, 2.3), (.3, 3.3, 1.55), (.25, 3.3, 1.7))

    def anim(u, t):
        d(u, t)
        ch.rotation_euler.x = .055 * math.sin(t * 2.6)
        a = math.sin(t * 6.5) * .16
        gran.act('happy' if 1.0 < t < 2.0 else 'smile', t)
        gran.pose(SIT, {'sl': (.85 + a, -.02, .42), 'sr': (.85 - a, -.02, .42), 'el': 1.05 + a, 'er': 1.05 - a,
                        'neck': (.16, .03 * math.sin(t * 2), 0), 'waist': (.05, 0, 0)}, t=t)
    return anim


@shot('21_fear', 2.0)
def s21():
    sky('dusk', (13, 130, 40))
    meadow('yellow', 'gold', height=1.2, road=False, deco=False, clear=[(0, 4, 1.7), (0, 0, 2.0)])
    horizon(61)
    girl = Avatar('girl', (0, 4, 0), 0.0)
    light('POINT', (-1.5, 2.4, 1.0), '#8a9cff', 90, .3, shadow=False)
    bake()
    c = camera(80)
    d = dolly(c, (.12, -3.2, 2.25), (0, -1.2, 2.25), (0, 4, 2.28), (0, 4, 2.3))

    def anim(u, t):
        d(u, t)
        girl.act('fear', 0.5)
        k = seg(u, 0, .25)
        girl.pose(scale_pose(HANDS_UP, k), {'neck': (0, .022 * math.sin(t * 34), 0), 'hips': (0, 0, -.02 * k)}, t=t)
    return anim


@shot('22_behind', 2.5)
def s22():
    sky('night', (30, 130, 56))
    meadow('yellow', 'gold', height=1.35, road=False, deco=False, clear=[(0, 5, 1.7)])
    horizon(81)
    girl = Avatar('girl', (-.4, 5, 0), 0.0)
    mon = Monster((.7, 12.5))
    light('POINT', (-2.5, 2.0, 3.0), '#ffc08a', 260, .5, shadow=False)
    light('POINT', (3.0, 6.0, 7.0), '#8a9cff', 800, .8, shadow=False)
    bake()
    c = camera(32)
    d = dolly(c, (0, -3.4, 1.4), (-.1, -1.8, 1.25), (0, 8, 3.8), (0, 8, 4.8))

    def anim(u, t):
        d(u, t)
        mon.put(.7, 12.5, -6.2 * (1 - seg(u, 0, .72)))
        mon.pose(t, mouth=.05 + 1.05 * back(seg(u, .58, .86)), stoop=.22 * seg(u, .6, 1.0), tilt=.2 * seg(u, .5, .9))
        k = seg(u, .74, .96)
        girl.act('fear', t, look=1.0 * k)
        girl.pose({'neck': (0, 0, .9 * k), 'waist': (0, 0, .2 * k), 'sl': (.2, .15, 0), 'sr': (.2, .15, 0)}, t=t)
    return anim


# ═════ 6 · the alarm (night) ═════
def night_village(open_=0.0, a_at=(-6.6, 12), b_at=(6.8, 13.5)):
    sky('night', (26, 130, 66))
    a = house(*a_at, 'pink', .45, lit=True, open_=open_)
    b = house(*b_at, 'teal', -.45, lit=True, open_=open_)
    house(-9, 25, 'yellow', .5, lit=True, porch=False)
    house(10, 27, 'purple', -.5, lit=True, porch=False)
    church(-2, 46)
    meadow('green', clear=[(a_at[0], a_at[1] - 1, 5.2), (b_at[0], b_at[1] - 1, 5.2), (-9, 24, 5), (10, 26, 5), (0, 46, 10)], y1=44)
    horizon(91, 60)
    palm(-13, 18, 8.5)
    palm(12, 30, 9)
    return a, b


@shot('23_run', 2.5)
def s23():
    night_village(a_at=(-10.4, 12), b_at=(10.6, 13.5))
    girl = Avatar('girl')
    mon = Monster((0, 26), 0, 1.15)
    key = live(empty((0, 0, 0)))
    with group(key):
        light('POINT', (.8, -2.4, 3.4), '#ffd0a0', 260, .8, shadow=False)
    light('POINT', (-4, 20, 9), '#8a9cff', 1500, 1.0, shadow=False)
    bake()
    c = camera(35)

    def anim(u, t):
        y = 16 - 9.5 * u
        girl.put(road_x(y), y, 0, .04)
        girl.act('fear', t)
        girl.pose(run(16 - y), t=t)
        key.location = (road_x(y), y, 0)
        my = y + 12 - 2.0 * u
        mon.put(road_x(my), my, 0)
        mon.pose(t, walk=28 - my, amp=1.15, mouth=.85 + .2 * math.sin(t * 5), stoop=.22, reach=.55 + .25 * seg(u, .4, 1))
        aim(c, (road_x(y - 6.2) + .7, y - 6.6, 1.55), (road_x(y), y + 3, 3.0), roll=.025 * math.sin(t * 9), t=t, shake=.014)
    return anim


@shot('24_doors', 2.5)
def s24():
    a, _ = night_village(open_=1.9, a_at=(-6.2, 12), b_at=(10, 18))
    r = a['root']
    bpy.context.view_layer.update()
    hinge_w = [a['door'][0].matrix_world.translation.copy(), a['door'][1].matrix_world.translation.copy()]
    mid = (hinge_w[0] + hinge_w[1]) / 2
    n = V((math.sin(.45), -math.cos(.45), 0))
    kid = Avatar('kid2', (0, 0, 0), 0, .88)
    kid2 = Avatar('kid1', (0, 0, 0), 0, .9)
    bake()
    c = camera(35)

    def anim(u, t):
        aim(c, tuple(lerp(mid + n * 9.0 + V((2.2, 0, 2.2)), mid + n * 6.4 + V((.9, 0, 2.0)), smooth(u))), tuple(mid + V((0, 0, 1.75))), t=t)
        for i, (k, delay) in enumerate(((kid, 0.0), (kid2, .16))):
            v = clamp((u - delay) / .42)
            start = mid + n * 4.6 + V((2.6 - i * 4.4, 0, 0))
            p = start.lerp(mid - n * .5, v)
            d = (mid - n * .5) - start
            k.put(p.x, p.y, .16 * seg(v, .6, .8), math.atan2(d.x, -d.y))
            if v >= .99:
                k.put(0, -80, 0)
            k.act('fear', t)
            k.pose(run(v * d.length, .9), t=t)
        shut = back(seg(u, .60, .70), .9)
        for s, h in zip((-1, 1), a['door']):
            h.rotation_euler.z = s * 1.9 * (1 - shut)
        ring = math.sin(t * 17) * seg(u, .66, .72) * (1 - .5 * seg(u, .72, 1.0))
        a['bell'].rotation_euler.y = .75 * ring
    return anim


@shot('25_church_bell', 2.0)
def s25():
    sky('night', (-26, 130, 66))
    pivot = church(-5.6, 12)
    ground('green', False)
    horizon(95, 70)
    palm(6, 14, 10)
    palm(9, 24, 9)
    light('POINT', (0, 6.4, 13.0), '#ffb860', 800, .4, shadow=False)
    light('POINT', (-7, 1, 8), '#8a9cff', 900, 1.0, shadow=False)
    bake()
    c = camera(50)
    d = dolly(c, (3.6, -14, 4.6), (1.6, -8.5, 6.2), (0, 9.1, 12.0), (0, 9.1, 12.3))

    def anim(u, t):
        d(u, t)
        pivot.rotation_euler.y = .7 * math.sin(t * 8.5)
    return anim


@shot('26_pulled_in', 2.0)
def s26():
    a, _ = night_village(open_=1.9, a_at=(-6.2, 12), b_at=(10, 18))
    bpy.context.view_layer.update()
    mid = (a['door'][0].matrix_world.translation + a['door'][1].matrix_world.translation) / 2
    n = V((math.sin(.45), -math.cos(.45), 0))
    side = V((n.y * -1, n.x, 0))
    face_out = math.atan2(n.x, -n.y)
    gran = Avatar('gran', (0, 0, 0), 0, 1.06)
    girl = Avatar('girl', (0, 0, 0), 0, .93)
    light('POINT', tuple(mid + n * .9 + V((0, 0, 2.6))), '#ffa640', 200, .3, shadow=False)
    bake()
    c = camera(35)

    def anim(u, t):
        aim(c, tuple(lerp(mid + n * 8.6 + side * 2.0 + V((0, 0, 2.3)), mid + n * 5.8 + side * .8 + V((0, 0, 2.2)), smooth(u))),
            tuple(mid + V((0, 0, 1.7))), t=t)
        pull = seg(u, .30, .72)
        gp = mid + n * (.55 - .9 * pull) - side * .55
        gran.put(gp.x, gp.y, .16, face_out + .15)
        gran.act('fear', t, talk=t if u < .35 else None)
        gran.pose({'sl': (1.5 * (1 - pull), .1, .4 * pull), 'el': .5 * pull, 'waist': (.22 * (1 - pull), 0, 0)}, t=t)
        start = mid + n * 3.4 + side * .9
        p = start.lerp(mid - n * .35, seg(u, .02, .74))
        girl.put(p.x, p.y, .16 * seg(u, .4, .6), face_out + math.pi * (1 - seg(u, .55, .72)))
        girl.act('fear', t)
        girl.pose(walk(3.4 * seg(u, .02, .74) * 2, 1.0 - seg(u, .72, .8)), {'sr': (.9 * (1 - pull), .1, 0)}, t=t)
        if u > .84:   # both are inside once the doors swing shut
            gran.put(0, -80, 0)
            girl.put(0, -80, 0)
        shut = back(seg(u, .80, .92), .9)
        for s, h in zip((-1, 1), a['door']):
            h.rotation_euler.z = s * 1.9 * (1 - shut)
        a['bell'].rotation_euler.y = .6 * math.sin(t * 17) * seg(u, .86, .92)
    return anim


# ═════ 7 · inside ═════
@shot('27_hiding', 2.5)
def s27():
    night_yard()
    home()
    gran = Avatar('gran', (.8, 3.4, 0), -.15, 1.1)
    girl = Avatar('girl', (-.6, 3.0, 0), .1, .9)
    bake()
    c = camera(35)
    d = dolly(c, (-.6, -3.6, 2.5), (-.25, -2.2, 2.3), (.1, 3.4, 1.7), (.1, 3.4, 1.8))

    def anim(u, t):
        d(u, t)
        jolt = pulse(u, .55, .035) + pulse(u, .76, .035)
        gran.act('fear', t, look=0)
        girl.act('fear', t)
        turn = back(seg(u, .57, .70), 1.2)
        # one arm around the girl, the girl's fists under her chin
        gran.pose({'sl': (.75, -.05, .95), 'el': .55, 'sr': (.25, .12, 0), 'er': .7,
                   'neck': (0, 0, .55 * turn), 'waist': (.08, 0, .15 * turn)}, t=t)
        girl.pose(HANDS_UP, {'hips': (0, 0, .13 * jolt), 'neck': (.08, 0, -.25 * turn), 'waist': (.06, 0, 0)}, t=t)
    return anim


@shot('28_window_mouth', 2.5)
def s28():
    night_yard()
    home()
    mon = Monster((0, 9.2), 0.0, 1.0)
    light('POINT', (-1.5, 6.9, 3.2), '#8aa4ff', 190, .4, shadow=False)
    bake()
    c = camera(40)
    d = dolly(c, (0, -2.4, 2.6), (0, -.4, 2.55), (0, 6, 2.55))

    def anim(u, t):
        d(u, t)
        # it stoops until the face fills the window
        k = smooth(u / .66)
        mon.put(3.6 * (1 - k), 9.2, -5.5 - .08 * math.sin(t * 2))
        mon.pose(t, mouth=.12 + .72 * back(seg(u, .56, .86)), tilt=.45 * (1 - k) + .04 * math.sin(t * 3))
    return anim


@shot('29_cover_mouth', 2.0)
def s29():
    sky('night', None)
    home(window=False)
    girl = Avatar('girl', (0, 3, 0), 0.0)
    eyes = live(empty((.66, 4.4, 3.30)))
    with group(eyes):
        for dx in (-.19, .19):
            ico(.065, (dx, 0, 0), glow('#ffd36a', 5.0), 3, smooth_=True)
            halo((dx, -.12, 0), .24, '#ffc04a', 1.0, .7)
    bake()
    c = camera(60)
    d = dolly(c, (-.4, -3.4, 2.3), (-.1, -1.9, 2.3), (.2, 3, 2.3), (.18, 3, 2.35))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .02, .3), 1.0)
        girl.act('fear', t)
        girl.pose(scale_pose(HUSH, k), {'neck': (0, .02 * math.sin(t * 32), 0)}, t=t)
        s = back(seg(u, .5, .58))
        eyes.scale = (s, s, s * (0.1 if .80 < u < .84 else 1.0))
    return anim


@shot('30_come_in', 2.0)
def s30():
    night_yard()
    home(lamp=False, window='door')
    doors = []
    for s in (-1, 1):
        hinge = live(empty((s * 1.6, 5.86, 0)))
        with group(hinge):
            box((1.58, .12, 4.55), (-s * .8, 0, 2.3), C('#2467b0', .6), bevel=.03)
            for z in (1.35, 3.25):
                box((1.1, .05, 1.45), (-s * .8, -.07, z), C('#1b4f8c', .6), bevel=.02)
            ico(.09, (-s * 1.42, -.13, 2.25), C('#f4b81f', .35), 2, smooth_=True)
        doors.append((hinge, s))
    mon = Monster((0, 9.0), 0.0, 1.0)
    light('POINT', (1.6, 3.4, 5.6), '#ff8a4a', 130, .4)
    light('POINT', (-1.5, 6.9, 3.2), '#8aa4ff', 190, .4, shadow=False)
    bake()
    c = camera(50)

    def anim(u, t):
        k = u * u
        swing = back(seg(u, .02, .24), 1.4)
        for hinge, s in doors:
            hinge.rotation_euler.z = s * 1.9 * swing
        mon.put(0, 9.0 - 2.3 * k, -5.0)
        mon.pose(t, mouth=.1 + 1.3 * back(seg(u, .2, .66), 1.2), tilt=.25 * (1 - seg(u, 0, .5)), stoop=.12 * k)
        aim(c, (0, -3.2 + 5.6 * k, 2.2), (0, 6.6, 2.25), roll=.055 * math.sin(t * 22) * u, t=t, shake=.02 * u)
    return anim



# ═════ v3 · new shots ═════
def golden_field(clear=(), height=1.35, half=24, y1=90, kind='golden', cloud=(-16, 150, 52), sun=None):
    sky(kind, cloud, sun)
    meadow('yellow', 'gold', height=height, road=False, deco=False, half=half, y1=y1, clear=clear)
    horizon(2, 110, y0=100, y1=240)


@shot('v_walk_far', 3.0)
def v1():
    golden_field([(0, -6, 2.6)], height=1.5)
    for x, y in ((-14, 46), (-19, 70), (17, 58), (24, 80)):
        palm(x, y, random.uniform(7, 9.5))
    mon = Monster((2.4, 50), 0.0, 1.25)
    bake()
    c = camera(50)

    def anim(u, t):
        mon.walk_from(t, 2.4, 50, 0.0, 2.6 * t, mouth=.12)
        aim(c, (-.3 + .5 * u, -9 + 4.2 * u, 1.75 + .15 * u), (.9, 48 - 2.6 * t, 6.4), t=t, shake=.0015)
    return anim


@shot('v_walk_close', 2.4)
def v2():
    golden_field([(4.6, 1.0, 2.4)], height=1.1, cloud=(20, 150, 50))
    palm(-13, 34, 9)
    palm(12, 44, 8)
    mon = Monster((-.6, 17), -.12, 1.25)
    bake()
    c = camera(30)

    def anim(u, t):
        dist = 2.6 * t + 1.1
        mon.walk_from(t, -.6, 17, -.12, dist, mouth=.14, turn=.38 * smooth(seg(u, .35, .95)))
        x, y = -.6 + math.sin(-.12) * dist, 17 - math.cos(.12) * dist
        aim(c, (5.2 - 1.6 * smooth(u), 1.2 + .8 * u, 1.25), (x * .55, y, 6.2 + .5 * u), t=t, shake=.003)
    return anim


@shot('v_name', 2.0)
def v3_():
    golden_field([(0, 12, 3)], height=1.0, y1=50, cloud=(16, 150, 62))
    mon = Monster((0, 12), 0.0, 1.0)
    light('POINT', (-3.0, 7.0, 8.0), '#ffc680', 520, .6, shadow=False)
    bake()
    c = camera(55)
    d = dolly(c, (-2.6, 2.6, 6.2), (-.7, 4.4, 6.6), (0, 10.6, 7.5), (0, 10.5, 7.2))

    def anim(u, t):
        d(u, t)
        mon.pose(t, mouth=.08 + 1.0 * back(seg(u, .3, .8), 1.1), tilt=.16 * smooth(u) - .08)
    return anim


def town_view(kind='golden', cloud=(60, 420, 96), keep=()):
    sky(kind, cloud)
    pale, shade = ('#33437e', '#1c2756') if kind == 'night' else ('#fff4e6', '#c6b4d4')
    for x, y, s in ((-130, 430, 1.0), (10, 470, .7)):
        o = plane(46 * s, 23 * s, (x, y, 70), flat('cloudm' + pale, cloud_art(pale, shade), .98))
        o.visible_shadow = False
    ground('gold', False)
    placed = big_village(keep_out=keep)
    plains(placed + list(keep))
    for x, y in ((-7, 45), (7, 45), (-8, 70), (8.5, 70)):
        if all((x - a) ** 2 + (y - b) ** 2 > c * c for a, b, c in keep):
            round_tree(x, y, 5.5)
    return placed


@shot('v_overlook', 2.3)
def v4():
    town_view()
    grass('yellow', -44, -6, 26, 1.0, .95, road=True)
    mon = Monster((1.6, -17), math.pi, 1.2)
    bake()
    c = camera(30)

    def anim(u, t):
        mon.walk_from(t, 1.6, -17, math.pi, 2.0 * t, mouth=.2, turn=.1 * math.sin(t))
        k = smooth(u)
        aim(c, (-2.6 + 1.0 * k, -33 + 3.5 * k, 12.6 - .8 * k), (.8, 30, 4.6), t=t, shake=.001)
    return anim


@shot('v_aerial', 2.0)
def v5():
    town_view(keep=[(1, 6, 7.5), (1, 12, 7.5), (1, 18, 7.5)])
    mon = Monster((2, 8), math.pi, 2.1)
    bake()
    c = camera(28)

    def anim(u, t):
        mon.walk_from(t, 2, 8, math.pi, 4.2 * t, mouth=.3)
        k = smooth(u * .8 + .1)
        aim(c, lerp((16, -34, 46), (5, -10, 33), k), lerp((-3, 60, 0), (-2, 66, 0), k), t=t, shake=.0008)
    return anim


@shot('v_tower', 3.8)
def v6():
    town_view('night', cloud=(-40, 400, 120), keep=[(-14, 72, 9), (4.5, 37, 9), (-1, 46, 6)])
    mon = Monster((-13.5, 72), .55, 1.95)
    light('POINT', (-9, 58, 13), '#8a9cff', 5200, 2.0, shadow=False)     # moonlight on the creature
    light('POINT', (0, 61, 2.6), '#ffb060', 1500, .8, shadow=False)      # lantern at the church door
    light('POINT', (6.0, 64, 11.0), '#ff9a40', 700, .5, shadow=False)    # the bell tower glows
    light('POINT', (-6, 40, 5), '#ffb878', 600, 1.0, shadow=False)
    bake()
    c = camera(26)
    d = dolly(c, (5.5, 33, 1.7), (3.0, 39, 1.5), (-2.6, 68, 10.0), (-4.6, 68, 13.0))

    def anim(u, t):
        d(u, t)
        mon.pose(t, mouth=.1 + .5 * smooth(seg(u, .55, .9)), tilt=.3 * smooth(seg(u, .3, .75)), turn=-.3 * smooth(seg(u, .2, .7)))
    return anim


@shot('v_lucia', 4.0)
def v7():
    town_view(cloud=(-30, 360, 90), keep=[(0, 2, 6)])
    house(-7.6, 7, 'pink', .55, porch=True)
    house(8.2, 9.5, 'teal', -.55, porch=True)
    turf('green', [(0, 2, 2)], False, -8, 18, 220, 12)
    grass('yellow', -4, 16, 9, .7, .8, road=True, clear=[(-7.6, 6, 5), (8.2, 8.5, 5), (0, 2, 3.2)])
    girl = Avatar('girl', (-.35, 2, 0), 0.0)
    goat = Goat((1.35, 2.7), -.35, 1.05)
    bake()
    c = camera(40)
    d = dolly(c, (1.6, -5.6, 2.9), (.2, -3.2, 2.35), (.2, 2, 1.9), (.1, 2, 1.95))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .06, .24), 1.1) * (1 - smooth(seg(u, .5, .62)))
        worried = u > .62
        girl.act('worried' if worried else 'happy', t, talk=t if .04 < u < .45 else None)
        girl.pose({'sr': (2.5 * k, .45 * k, 0), 'er': (.5 + .35 * math.sin(t * 9)) * k, 'neck': (0, .08 * k, 0)}, t=t)
        goat.pose(t, look=-.3 - .3 * smooth(seg(u, .3, .5)))
    return anim


@shot('v_whistle_far', 4.2)
def v8():
    golden_field([(0, 2, 2.2)], height=1.05, kind='amber', cloud=(-24, 170, 44), sun=(5, 300, 18, 17, '#ffc85a'))
    for x, y in ((-10, 44), (-16, 66), (14, 52), (20, 90), (7, 100)):
        palm(x, y, random.uniform(6.5, 9))
    girl = Avatar('girl', (-.38, 2, 0), math.pi)
    mon = Monster((-6.0, 74), math.pi / 2, 1.2)
    bake()
    c = camera(48)

    def anim(u, t):
        mon.walk_from(t, -6.0, 74, math.pi / 2, 2.2 * t, mouth=.1)
        k = smooth(seg(u, .12, .45))
        girl.act('neutral', t)
        girl.pose({'neck': (-.05 * k, .1 * k, -.25 * k)}, t=t)
        aim(c, (.5 - .3 * u, -5.8 + 2.2 * smooth(u), 3.0), (.1, 30, 3.4), t=t, shake=.002)
    return anim


@shot('v_click', 2.0)
def v9():
    sky('night', (-20, 130, 60))
    ground('green', False)
    horizon(9)
    mon = Monster((0, 12))
    light('POINT', (2.5, 7.0, 6.0), '#ffb070', 320, .5, shadow=False)
    bake()
    c = camera(70)
    d = dolly(c, (1.6, 2.6, 6.4), (.5, 3.6, 6.6), (0, 10.4, 7.2))

    def anim(u, t):
        d(u, t)
        chatter = abs(math.sin(t * math.pi * 3.2)) ** .35
        mon.pose(t, mouth=.04 + .42 * chatter, tilt=.3 * smooth(u) - .1)
    return anim


@shot('v_door_outside', 4.0)
def v10():
    sky('night', (26, 130, 66))
    house(-3.2, 10.0, 'pink', 0.0, 6.4, lit=True)
    house(-13, 21, 'yellow', .4, lit=True, porch=False)
    meadow('green', clear=[(-3.2, 8.5, 5.0), (-13, 20, 5), (3.9, 6.0, 2.4)], road=False)
    horizon(91, 60)
    mon = Monster((3.9, 6.0), -.3, .9)
    hand = live(empty((2.0, 4.0, 2.0)))
    hand['held'] = True                   # in its claw: allowed to touch it
    with group(hand):
        cyl((0, 0, 0), (0, 0, .7), .012, .012, C('#c92a2a', .6), 5)
        bell(0, 0, .05, 1.25)
    light('POINT', (-1.0, 3.0, 3.4), '#ffb070', 190, .5, shadow=False)
    light('POINT', (5.5, 3.0, 7.0), '#8a9cff', 700, .8, shadow=False)
    bake()
    c = camera(28)
    d = dolly(c, (-.5, -10.4, 1.9), (-.1, -9.2, 2.0), (-.1, 8, 5.5), (.1, 8, 5.6))

    def anim(u, t):
        d(u, t)
        talk = abs(math.sin(t * 8.5)) * abs(math.sin(t * 2.7 + .5))
        mon.pose(t, mouth=.08 + .45 * talk, stoop=.42 + .05 * math.sin(t * 1.3), tilt=.42 * math.sin(t * .9 + .5), reach=.06)
        bpy.context.view_layer.update()
        grip = mon.j['el'].matrix_world @ Vector((-.4, -.75, -2.5))     # the goat bell hangs from its left claw
        hand.location = (grip.x, grip.y, grip.z - .75)
        hand.rotation_euler.y = .45 * math.sin(t * 4.2)
    return anim


@shot('v_listen', 1.8)
def v11():
    sky('night', None)
    home(window=False)
    girl = Avatar('girl', (0, 3, 0), 0.0)
    bake()
    c = camera(70)
    d = dolly(c, (-.3, -2.8, 2.35), (-.1, -1.5, 2.3), (.05, 3, 2.3))

    def anim(u, t):
        d(u, t)
        k = smooth(seg(u, .1, .5))
        girl.act('surprise' if u < .55 else 'fear', t, look=.8 * k)
        girl.pose({'neck': (0, .05, .3 * k), 'sl': (.5 * k, .1, .4 * k), 'el': 1.6 * k}, t=t)
    return anim


HUSH_R = {'sr': HUSH['sr'], 'er': HUSH['er']}


@shot('v_gran_shh', 2.4)
def v12():
    sky('night', None)
    home()
    gran = Avatar('gran', (.4, 2.9, 0), -.25, 1.05)
    girl = Avatar('girl', (-.6, 2.6, 0), .55, .9)
    bake()
    c = camera(55)
    d = dolly(c, (-.6, -3.4, 2.5), (-.2, -2.0, 2.4), (.05, 2.9, 2.15), (.15, 2.8, 2.2))

    def anim(u, t):
        d(u, t)
        k = back(seg(u, .04, .3), 1.0)
        gran.act('quiet', t, talk=t if .45 < u < .85 else None, look=.9)
        gran.pose(scale_pose(HUSH_R, k), {'neck': (.05, 0, -.2 * k), 'waist': (.12 * k, 0, 0)}, t=t)
        girl.act('fear', t, look=-.8)
        girl.pose(HANDS_UP, t=t)
    return anim


@shot('v_crying', 5.6)
def v13():
    night_yard()
    home()
    real = Avatar('gran', (0, 7.4, 0), 0.0, 1.12)
    tears = live(empty((0, 0, 0)))
    with group(real.j['neck']):
        drops = [ico(.035, (sx * .2, -.47, .2), mat('tear', '#8ad4ff', .1, emit='#6ac0ff', strength=1.4), 2) for sx in (-1, 1)]
    for o in drops:
        live(o)
    mon = Monster((2.2, 26), 0.0, 1.35)
    light('POINT', (-1.2, 5.2, 3.3), '#ffc890', 120, .5, shadow=False)
    light('POINT', (3.0, 14, 9), '#8a9cff', 1500, 1.0, shadow=False)
    bake()
    c = camera(45)
    d = dolly(c, (-.3, -2.6, 2.55), (0, .1, 2.55), (0, 6.6, 2.45))

    def anim(u, t):
        d(u, t)
        real.act('worried' if u < .5 else 'fear', t, talk=t if .08 < u < .85 else None)
        knock = max(0, math.sin(t * 9)) if u < .42 else 0
        real.pose({'sr': (1.5 + .25 * knock, .2, .1), 'er': 1.25 - .5 * knock, 'sl': (.9, .1, .5), 'el': 1.5,
                   'neck': (.08 * math.sin(t * 6), 0, 0)}, t=t)
        for i, o in enumerate(drops):
            o.location.z = .2 - .3 * ((t * .8 + i * .45) % 1.0)
        k = smooth(seg(u, .45, .92))
        mon.put(2.2 - .5 * k, 26 - 9 * k, -6.5 * (1 - k))
        mon.pose(t, mouth=.1 + .7 * seg(u, .75, .95), tilt=.3 * k)
    return anim


@shot('v_turn', 1.8)
def v14():
    sky('night', None)
    home(window=False)
    girl = Avatar('girl', (0, 3, 0), 0.0)
    bake()
    c = camera(62)
    d = dolly(c, (.2, -2.6, 2.35), (0, -1.8, 2.3), (0, 3, 2.25))

    def anim(u, t):
        d(u, t)
        k = smooth(seg(u, .05, .95))
        girl.act('fear', t, look=-1.0 * k)
        girl.pose({'neck': (0, 0, -.8 * k), 'waist': (0, 0, -.45 * k), 'hips': (0, 0, -.2 * k)}, t=t)
    return anim


def big_mouth_on(av):
    """the impossible grin, parented to an avatar's head"""
    gum = mat('mgum', '#7a1214', .28, spec=.6)
    tooth = C('#f2e6b8', .3, spec=.6)
    with group(av.j['neck']):
        big = live(empty((0, -.47, .24), name='bigmouth'))
    with group(big):
        ico(.17, (0, .05, 0), C('#140202', 1.0, spec=0), 4, (1.5, .35, .95), smooth_=True)
        up = [(t * .27, -.035 + .09 * t * t, .15 - .13 * t * t) for t in (i / 8 * 2 - 1 for i in range(9))]
        lo = [(t * .25, -.035 + .09 * t * t, -.17 + .19 * t * t) for t in (i / 8 * 2 - 1 for i in range(9))]
        tube(up, .030, gum)
        tube(lo, .034, gum)
        for i in range(1, 8):
            cyl(up[i], (up[i][0], up[i][1] - .02, up[i][2] - .10), .020, .001, tooth, 6)
            cyl(lo[i], (lo[i][0], lo[i][1] - .02, lo[i][2] + .085), .020, .001, tooth, 6)
    return big


@shot('v_smile', 3.2)
def v15():
    sky('night', None)
    home(window=False)
    gran = Avatar('gran', (0, 2.8, 0), .0, 1.1)
    big = big_mouth_on(gran)
    blank = card('blank', lambda: None)
    under = light('POINT', (.3, 1.2, 1.0), '#ffb060', 0, .3, shadow=False)
    bake()
    c = camera(66)
    d = dolly(c, (.5, -3.6, 2.55), (.05, -1.6, 2.45), (0, 2.8, 2.45), (0, 2.8, 2.4))

    def anim(u, t):
        d(u, t)
        turn = smooth(seg(u, .0, .32))
        k = back(seg(u, .4, .82), 1.2)
        gran.face('smile')
        s = seg(u, .38, .46)
        if u > .4:
            gran.m_mouth.node_tree.nodes['TEX'].image = blank
        big.scale = ((.55 + .95 * k) * s, s, (.3 + .75 * k) * s)
        big.location.z = .2 - .08 * k
        gran.pose({'neck': (.05, .3 * k + .012 * math.sin(t * 29) * k, .85 * (1 - turn))}, t=t)
        under.data.energy = 140 * k
    return anim


@shot('v_lunge', 3.0)
def v16():
    sky('night', None)
    plane(120, 120, (0, 18, 2), glow('#040202', 1.0))
    mon = Monster((0, 9.0), 0.0, 1.0)
    light('POINT', (1.6, 3.4, 5.6), '#ff8a4a', 260, .4)
    light('POINT', (-3.0, 6.0, 4.0), '#6a80ff', 340, .5, shadow=False)
    bake()
    c = camera(50)

    def anim(u, t):
        k = seg(u, 0, .84) ** 2
        mon.put(0, 8.4 - 2.2 * k, -5.0)
        mon.pose(t, mouth=.1 + 1.3 * back(seg(u, .12, .55), 1.2), tilt=.25 * (1 - seg(u, 0, .5)), stoop=.14 * k)
        aim(c, (0, -2.4 + 5.4 * k, 2.2), (0, 6.6, 2.25), roll=.055 * math.sin(t * 22) * seg(u, .2, .7), t=t, shake=.015)
    return anim


# name, start time in the finished film (matched to the narration)
TIMELINE = [
    ('v_walk_far', 0.0), ('v_walk_close', 2.9), ('v_name', 5.3), ('v_overlook', 7.3), ('v_aerial', 9.6),
    ('v_tower', 11.5), ('05_jaw', 15.3), ('06_bell_door', 18.1), ('08_class_quiet', 20.6), ('v_lucia', 24.6),
    ('07_secret', 28.6), ('09_boy_mocks', 32.7), ('10_old_woman', 34.2), ('11_curse', 35.8),
    ('12_mouth_grows', 36.9), ('13_silhouette', 38.9), ('14_hungry', 42.4), ('16_goat_jumps', 44.4),
    ('17_chase', 46.6), ('18_tall_grass', 48.1), ('v_whistle_far', 50.4), ('19_voice', 54.6), ('22_behind', 57.9),
    ('v_click', 63.8), ('23_run', 65.4), ('25_church_bell', 66.3), ('24_doors', 67.6), ('26_pulled_in', 69.7),
    ('27_hiding', 72.7), ('v_door_outside', 75.2), ('v_listen', 79.3), ('v_gran_shh', 81.1),
    ('v_gran_shh', 83.6), ('v_crying', 85.9), ('v_turn', 91.5), ('v_smile', 93.2), ('v_lunge', 96.4),
]
END = 99.4
HAZE = {'golden': '#ffdfae', 'amber': '#f2a284', 'red': '#d8603c', 'dusk': '#8c6cae', 'night': '#1d3474', 'sunset': '#f0a8a0'}
_BY = {n: fn for n, _, fn in SHOTS}
# the second "gran" slot is replaced by the wide view of both of them
TIMELINE[TIMELINE.index(('v_gran_shh', 81.1))] = ('27_hiding', 81.1)
_starts = [s for _, s in TIMELINE] + [END]
SHOTS = []
for _i, (_n, _s) in enumerate(TIMELINE):
    SHOTS.append((f'{_i + 1:02d}_{_n.split("_", 1)[1]}', (round(_starts[_i + 1] * FPS) - round(_s * FPS)) / FPS, _BY[_n]))


# ───────────── renderer ─────────────
def build(index, width, height, samples):
    name, dur, fn = SHOTS[index]
    core.reset(index * 7 + 3)
    anim = fn()
    haze(HAZE.get(SKY[0], '#ffdfae'), 45.0, 520.0, .78 if SKY[0] != 'night' else .6)
    setup_render(width, height, samples)
    return anim


def main():
    args = sys.argv[1:]
    budget, at, res = None, [.7], None
    for flag in ('--budget', '--at', '--res'):
        if flag in args:
            i = args.index(flag)
            val = args[i + 1]
            del args[i:i + 2]
            if flag == '--budget':
                budget = float(val)
            elif flag == '--at':
                at = [float(x) for x in val.split(',')]
            else:
                res = tuple(int(x) for x in val.split('x'))
    mode, out, only = args[0], args[1], args[2:]
    os.makedirs(out, exist_ok=True)
    total = sum(d for _, d, _ in SHOTS)
    print(f'{len(SHOTS)} shots, {total:.1f} s', flush=True)
    start = time.time()
    if only and only[0] == 'hook':           # the cold open lives outside the timeline
        SHOTS[:] = [('00_hook', 5.3, _BY['v_hook'])]
        only = []
    part = [int(v) for v in os.environ.get('PART', '0/1').split('/')]
    for index, (name, dur, fn) in enumerate(SHOTS):
        if only and not any(name.startswith(o) for o in only):
            continue
        n = round(dur * FPS)
        if mode == '--preview':
            frames = [min(n - 1, int(n * a)) for a in at]
            paths = [os.path.join(out, f'{name}{"" if len(at) == 1 else "_%d" % k}.jpg') for k in range(len(at))]
        else:
            frames = list(range(n))
            paths = [os.path.join(out, f'{name}_{i:03d}.jpg') for i in frames]
            if all(os.path.exists(p) for p in paths):
                continue
        t0 = time.time()
        anim = build(index, *(res or ((360, 640) if mode == '--preview' else (1080, 1920))), 6)
        print(f'{name} built {time.time() - t0:.1f}s objects={len(core.sc.objects)}', flush=True)
        for i, p in list(zip(frames, paths))[part[0]::part[1]]:
            if mode != '--preview' and os.path.exists(p):
                continue
            if budget and time.time() - start > budget:
                print('BUDGET', flush=True)
                return
            t = i / FPS
            anim(i / max(1, n - 1), t)
            wind(t)
            tmp = p + '.part'
            core.sc.render.filepath = tmp + '.jpg'
            t0 = time.time()
            bpy.ops.render.render(write_still=True)
            os.replace(tmp + '.jpg', p)
            print(f'{os.path.basename(p)} {time.time() - t0:.1f}s', flush=True)
    print('DONE', flush=True)


if __name__ == "__main__":
    main()
