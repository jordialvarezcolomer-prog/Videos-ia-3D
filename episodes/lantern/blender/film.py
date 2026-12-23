"""'Big Mouth' — shot list and renderer.
  python3 film.py --preview OUTDIR            one mid frame per shot, small and quick
  python3 film.py --render OUTDIR [shot ...]  all frames at 15 fps (skips the ones already on disk)
"""
import math, os, random, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, Quaternion
from lib import *
import lib

FPS = 15
SHOTS = []


def shot(name, dur):
    def deco(fn):
        SHOTS.append((name, dur, fn))
        return fn
    return deco


def ease(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3 - 2 * u)


def L(a, b, u):
    return tuple(x + (y - x) * u for x, y in zip(a, b))


def dolly(c, p0, p1, t0, t1=None):
    """animation helper: camera from p0 to p1 looking t0 -> t1"""
    return lambda u: aim(c, L(p0, p1, ease(u)), L(t0, t1 or t0, ease(u)))


def both(*fns):
    def run(u, t):
        for f in fns:
            f(u, t)
    return run


# ═════ 1 · the rule ═════
@shot('01_grass_eyes', 3.0)
def s01():
    sky('sunset', (-10, 90, 30))
    field(9000, road=False, height=1.35)
    mon = Creature((0.6, 17), 0.0, 1.0)
    mon.mouth(0.05)
    c = camera(35)
    d = dolly(c, (0, -4, 2.3), (0.2, 1.0, 2.2), (0, 12, 2.4))

    def anim(u, t):
        d(u)
        mon.put(0.6, 17, -7.4 + 1.5 * ease((u - .25) / .6))
    return anim


@shot('02_girl_hears', 3.0)
def s02():
    sky('sunset', (9, 90, 30))
    field(7000, clear=[(0, 4, 2.2)])
    g = Person('girl', (road_x(4), 4), 0.0)
    g.face('smile')
    c = camera(45)
    d = dolly(c, (-0.6, -2.6, 2.1), (-0.2, -1.2, 2.1), (road_x(4), 4, 1.9))

    def anim(u, t):
        d(u)
        k = ease((u - .35) / .25)
        g.head.rotation_euler.z = -0.85 * k
        g.face('surprise' if u > .45 else 'smile')
    return anim


# ═════ 2 · the creature ═════
@shot('03_rises', 2.5)
def s03():
    sky('sunset')
    field(8000, clear=[(4.6, 17, 4.0)])
    house(4.6, 17, 0)
    mon = Creature((-1.2, 14))
    c = camera(30)
    d = dolly(c, (0.4, -3.2, 1.6), (0.3, -1.6, 1.5), (0, 14, 4.6), (0, 14, 5.6))

    def anim(u, t):
        d(u)
        mon.put(-1.2, 14, -4.2 * (1 - ease(u / .75)))
        mon.mouth(.1 + .9 * ease((u - .55) / .35))
    return anim


@shot('04_church', 2.5)
def s04():
    sky('dusk', (-13, 90, 38))
    field(5500, clear=[(5, 24, 8)])
    church(3.5, 24)
    house(-9, 26, 1)
    palm(12, 28, 8)
    mon = Creature((-2.2, 19), 0.35, 1.25)
    mon.mouth(.3)
    c = camera(28)
    d = dolly(c, (1.5, -2.5, 1.0), (1.0, -1.0, 1.0), (0, 20, 3.5), (-0.5, 20, 8.5))

    def anim(u, t):
        d(u)
        mon.head.rotation_euler.y = .25 * math.sin(u * 3)
    return anim


@shot('05_jaw', 2.5)
def s05():
    sky('dusk', (9, 90, 40))
    field(3000, road=False)
    mon = Creature((0, 12))
    c = camera(55)
    d = dolly(c, (2.6, 4.2, 6.6), (0.9, 5.4, 6.9), (0, 10.4, 7.6), (0, 10.4, 7.2))

    def anim(u, t):
        d(u)
        mon.mouth(.05 + 1.15 * ease((u - .15) / .5))
        mon.head.rotation_euler.y = .18 * math.sin(u * 4)
        mon.tongue.rotation_euler.y = .2 * math.sin(t * 9)
    return anim


# ═════ 3 · how the village protects itself ═════
@shot('06_bell_door', 2.5)
def s06():
    sky('day', (8, 90, 30))
    field(5000, clear=[(0, 9, 4.5)], grass=((0.55, 0.45, 0.06), (0.25, 0.36, 0.03), (0.14, 0.30, 0.02)))
    _, bell = house(1.0, 9, 1, lit=False)
    palm(-5, 14)
    palm(8, 20, 8)
    c = camera(40)
    d = dolly(c, (-2.2, -1.5, 1.6), (-0.6, 2.6, 2.2), (0.2, 7, 1.9), (0.6, 7, 2.4))

    def anim(u, t):
        d(u)
        bell.rotation_euler.y = .55 * math.sin(t * 7) * (1 - .4 * u)
    return anim


@shot('07_secret', 3.0)
def s07():
    sky('day', (-6, 90, 26))
    field(5000, clear=[(0, 3, 3), (1.5, 10, 4.5)], grass=((0.55, 0.45, 0.06), (0.25, 0.36, 0.03), (0.14, 0.30, 0.02)))
    house(1.5, 10, 0, lit=False)
    gran = Person('gran', (.85, 3.0), -0.9, 1.15)
    girl = Person('girl', (-.75, 2.9), 0.8, .92)
    c = camera(48)
    d = dolly(c, (-0.2, -4.2, 2.1), (0.1, -2.9, 2.1), (0, 3, 1.75))

    def anim(u, t):
        d(u)
        gran.torso.rotation_euler.y = -.14 * ease(u * 3)
        gran.arm(0, 1.9 * ease(u * 3), -.3)
        gran.face('quiet' if int(t * 6) % 2 else 'surprise')
        girl.face('neutral' if u < .6 else 'surprise')
        girl.head.rotation_euler.y = .12 * ease(u * 2)
    return anim


def classroom():
    floor, wall, wood = C((.28, .17, .09), .7), C((.62, .66, .58), .9, bump=.1, scale=30), C((.17, .065, .02), .55, bump=.5, scale=10)
    box((14, 14, .2), (0, 4, -.1), floor, bevel=0)
    box((14, .2, 7), (0, 8, 3.5), wall, bevel=0)
    box((.2, 14, 7), (-5.5, 4, 3.5), wall, bevel=0)
    box((.2, 14, 7), (5.5, 4, 3.5), wall, bevel=0)
    box((14, .25, 1.1), (0, 7.85, .55), C((.01, .22, .2), .7))
    box((6.2, .12, 3.0), (0, 7.85, 3.1), C((.012, .07, .035), .9), bevel=.02)
    for z in (1.55, 4.65):
        box((6.5, .2, .14), (0, 7.8, z), wood)
    chalk = C((.85, .85, .8), .9, emit=(.8, .8, .75), strength=.25)
    y = 7.75
    # a huge toothy mouth drawn in chalk
    tube([(-2.6, y, 3.3), (-1.7, y, 4.1), (-.8, y, 4.2), (0, y, 3.4)], .035, chalk)
    tube([(-2.6, y, 3.3), (-1.7, y, 2.1), (-.8, y, 2.0), (0, y, 3.4)], .035, chalk)
    for i in range(7):
        x = -2.3 + i * .27
        tube([(x, y, 3.95), (x + .10, y, 3.45), (x + .2, y, 3.95)], .022, chalk)
        tube([(x, y, 2.30), (x + .10, y, 2.75), (x + .2, y, 2.30)], .022, chalk)
    for s in (-1, 1):
        tube([(1.9 + s * .5, y, 4.2), (2.4, y, 3.6), (1.9 + s * .5, y, 3.0)], .03, chalk)
    for k in range(9):
        box((.3, 14, .3), (-5.2 + k * 1.3, 4, 6.6), wood)
    for k in range(6):
        px = -5.25
        box((.35, .35, .3), (px, 1.0 + k * .9, 3.3), C((.4, .08, .02), .7))
        ico(.3, (px, 1.0 + k * .9, 3.65), C((.03, .2, .03), .8), 2, jitter=.3)
    light('AREA', (-4.6, 1.0, 4.5), (1.0, .86, .62), 420, 2.0, (math.radians(65), 0, math.radians(-70)))
    light('AREA', (1.0, -1.0, 5.5), (.85, .9, 1.0), 220, 4.0, (math.radians(40), 0, 0))


def desk(x, y):
    wood = C((.20, .08, .022), .5, bump=.5, scale=10)
    box((1.5, .85, .14), (x, y, 1.12), wood)
    for dx in (-.65, .65):
        for dy in (-.32, .32):
            box((.11, .11, 1.08), (x + dx, y + dy, .54), wood)
    box((.55, .4, .04), (x - .2, y, 1.22), C((.85, .83, .75), .7))


@shot('08_class_quiet', 3.5)
def s08():
    sky('day', None)
    classroom()
    teacher = Person('teacher', (1.0, 6.3), -.1, 1.4)
    kids = []
    for i, (x, y, look) in enumerate(((-1.7, 2.6, 'girl'), (2.0, 2.3, 'kid1'), (-2.7, 4.6, 'kid2'), (3.0, 4.4, 'boy'))):
        k = Person(look, (x, y + .75), 0.0 if i > 1 else (-.25 if x < 0 else .25), .88)
        desk(x, y)
        k.face('neutral')
        kids.append(k)
    c = camera(30)
    d = dolly(c, (0.3, -3.6, 4.0), (0.2, -1.6, 3.8), (0, 4.5, 1.9))

    def anim(u, t):
        d(u)
        teacher.arm(1, 2.55 * ease(u * 3), -.55)
        teacher.face('quiet')
        for i, k in enumerate(kids):
            v = u > .3 + i * .1
            k.arm(1 if i % 2 else 0, 2.55 if v else 0, -.55 if v else 0)
            k.face('quiet' if v else 'neutral')
    return anim


# ═════ 4 · the legend (red sunset) ═════
def legend_set(clear=()):
    sky('red', (11, 90, 30))
    field(6500, road=False, clear=list(clear))


@shot('09_boy_mocks', 2.5)
def s09():
    legend_set([(0, 3, 3.5)])
    house(-5, 10, 3, bell=False, deco=False)
    boy = Person('boy', (.7, 3), -.5)
    other = Person('kid1', (-1.0, 3.1), .9)
    other.face('fear')
    c = camera(45)
    d = dolly(c, (1.2, -3.6, 1.9), (0.5, -2.6, 1.9), (0, 3, 1.75))

    def anim(u, t):
        d(u)
        boy.face('laugh')
        boy.arm(0, 1.55, .15)
        boy.torso.rotation_euler.x = .10 * math.sin(t * 14)
        boy.head.rotation_euler.x = -.12 + .08 * math.sin(t * 14)
        other.head.rotation_euler.x = .28 * ease(u * 2)
    return anim


@shot('10_old_woman', 2.5)
def s10():
    legend_set([(0, 3, 4)])
    crone = Person('crone', (-1.1, 3.6), .75, 1.05)
    boy = Person('boy', (1.3, 3.0), -.8, .95)
    limb((-1.9, 3.1, 0), (-1.75, 3.0, 2.2), .07, .05, C((.08, .03, .01), .9))
    crone.torso.rotation_euler.x = .28
    crone.face('neutral')
    c = camera(40)
    d = dolly(c, (-1.6, -3.8, 1.5), (-0.9, -2.9, 1.5), (0.1, 3.3, 1.8))

    def anim(u, t):
        d(u)
        boy.face('laugh')
        boy.arm(0, 1.6, .1)
        boy.torso.rotation_euler.x = .12 * math.sin(t * 13)
        crone.head.rotation_euler.x = -.22 * ease((u - .3) / .4)
    return anim


@shot('11_curse', 3.0)
def s11():
    legend_set([(0, 2, 3.2), (0, -.5, 3.0)])
    crone = Person('crone', (0, 3), 0.0, 1.1)
    crone.face('angry')
    staff = empty((.75, 2.6, 1.0))
    with group(staff):
        limb((.75, 2.6, .2), (.75, 2.6, 3.4), .07, .05, C((.08, .03, .01), .9))
        ico(.22, (.75, 2.6, 3.55), mat('orb', (.4, 1, .5), .3, emit=(.3, 1.0, .45), strength=8), 3)
    glow = light('POINT', (.75, 2.0, 3.6), (.3, 1.0, .45), 0, .3)
    c = camera(45)
    d = dolly(c, (0.2, -2.6, 0.9), (0.1, -1.6, 0.9), (0, 3, 2.3))

    def anim(u, t):
        d(u)
        k = ease(u / .55)
        crone.arm(1, 1.4 * k, .2 * k)
        staff.location.z = 1.0 + .7 * k
        glow.data.energy = 900 * ease((u - .35) / .3)
        glow.location = (.75, 1.9, 3.6 + .7 * k)
    return anim


@shot('12_mouth_grows', 3.0)
def s12():
    legend_set([(0, 3, 3)])
    boy = Person('boy', (0, 3), 0.0)
    g = C((.10, .004, .004), .35)
    tooth = C((.75, .65, .42), .4)
    big = empty((0, 2.50, 2.14))
    with group(big):
        ico(.30, (0, 2.60, 2.14), C((.008, 0, 0), .9), 4, (1.0, .35, .75))
        up = [(t * .33, 2.50 + .09 * t * t, 2.34 - .14 * t * t) for t in (i / 8 * 2 - 1 for i in range(9))]
        lo = [(t * .31, 2.50 + .09 * t * t, 1.93 + .17 * t * t) for t in (i / 8 * 2 - 1 for i in range(9))]
        tube(up, .035, g)
        tube(lo, .04, g)
        for i in range(1, 8):
            limb(up[i], (up[i][0], 2.47, up[i][2] - .13), .022, .001, tooth, 6)
            limb(lo[i], (lo[i][0], 2.47, lo[i][2] + .11), .022, .001, tooth, 6)
    light('POINT', (-1.5, 1.0, 1.0), (.35, 1.0, .45), 90, .3)
    c = camera(70)
    d = dolly(c, (0.3, -2.8, 2.25), (0.05, -1.4, 2.2), (0, 3, 2.2))

    def anim(u, t):
        d(u)
        k = ease((u - .2) / .65)
        boy.face('surprise' if u < .2 else 'fear')
        for e in boy.mouths.values():
            e.scale = (0, 0, 0)
        big.scale = (.15 + 1.55 * k, 1, .1 + 1.9 * k)
        boy.head.rotation_euler.y = .06 * math.sin(t * 25) * k
    return anim


@shot('13_silhouette', 3.0)
def s13():
    sky('red', None)
    field(5000, road=False)
    ico(17, (0, 230, 16), mat('bigsun', (1, .7, .3), 1, emit=(1.0, .62, .18), strength=2.0), 5)
    for x, y in ((-14, 50), (-9, 58), (12, 46), (17, 62)):
        palm(x, y, random.uniform(6, 9))
    mon = Creature((-5, 34), 1.15, 1.1)
    mon.mouth(.6)
    c = camera(45)

    def anim(u, t):
        aim(c, (0, -4, 2.2), (0, 34, 5.0))
        mon.put(-5 + 9 * u, 34, 0, 1.15)
        mon.walk(t, 3.6, .34)
    return anim


@shot('14_hungry', 3.0)
def s14():
    sky('dusk', (-12, 90, 30))
    field(7000, road=False, height=1.2)
    mon = Creature((0, 16), -.15)
    c = camera(32)
    d = dolly(c, (2.8, 1.0, 1.4), (1.6, 2.6, 1.3), (0, 14, 5.8), (0, 14, 6.6))

    def anim(u, t):
        d(u)
        mon.put(0, 19 - 5 * u, 0)
        mon.walk(t, 3.2, .26)
        mon.mouth(.45 + .65 * ease((u - .5) / .3))
    return anim


# ═════ 5 · yesterday ═════
def yard(skyk, cloud=(9, 90, 30), home=(5.5, 11), **kw):
    sky(skyk, cloud)
    field(clear=[(0, 4, 2.5), (*home, 4.2)], grass=((0.55, 0.45, 0.06), (0.35, 0.36, 0.03), (0.16, 0.28, 0.02)), **kw)
    house(*home, 0)
    palm(-7, 16, 8)


@shot('15_girl_goat', 2.5)
def s15():
    yard('sunset', count=6000)
    girl = Person('girl', (.6, 4.2), -.45)
    goat = Goat((-.75, 3.7), .9)
    c = camera(45)
    d = dolly(c, (0.6, -2.6, 1.8), (0.1, -1.6, 1.7), (0, 4, 1.35))

    def anim(u, t):
        d(u)
        girl.face('smile')
        girl.arm(0, .9 + .2 * math.sin(t * 6), .2)
        girl.torso.rotation_euler.y = -.12
        goat.head.rotation_euler.x = .2 * math.sin(t * 5)
    return anim


@shot('16_goat_jumps', 2.5)
def s16():
    yard('sunset', home=(10, 19), count=6500)
    fence(-9, -1.8, 8)
    fence(1.8, 3.0, 8)
    fence(-1.8, 1.8, 8)
    goat = Goat()
    c = camera(45)

    def anim(u, t):
        y = 3.5 + 8.5 * u
        x = road_x(y)
        goat.put(x, y, 2.1 * math.exp(-((y - 8) / 1.1) ** 2), math.pi - .1)
        goat.walk(t, 14, .65)
        aim(c, (-3.0, 5.0, 1.5), (x * .8, y * .75 + 2.0, 1.25))
    return anim


@shot('17_chase', 2.5)
def s17():
    yard('sunset', (-9, 90, 32), home=(9.5, 18), count=7000)
    fence(-9, -1.8, 8)
    fence(1.8, 8, 8)
    girl = Person('girl')
    c = camera(35)

    def anim(u, t):
        y = 7.5 + 8 * u
        girl.put(road_x(y), y, 0, math.pi)
        girl.walk(t, .8, 11)
        girl.face('surprise')
        aim(c, (road_x(y - 6) - 1.6, y - 6, 2.4), (road_x(y), y + 1, 1.6))
    return anim


@shot('18_tall_grass', 3.0)
def s18():
    sky('dusk', (10, 90, 30))
    field(9000, road=False, height=1.55, clear=[(0, 5, 1.4)])
    girl = Person('girl')
    c = camera(40)

    def anim(u, t):
        girl.put(-.8 + 1.6 * u, 5 + u, 0, .15)
        girl.walk(t, .4, 6.5)
        girl.face('neutral')
        girl.head.rotation_euler.z = .7 * math.sin(u * 7)
        aim(c, (0, -3.5 + 1.0 * u, 3.4), (-.3 + .6 * u, 5.5, 1.4))
    return anim


@shot('19_voice', 2.5)
def s19():
    sky('dusk', (8, 90, 26))
    field(6000, road=False, clear=[(0, 4, 1.8)])
    girl = Person('girl', (0, 4), .1)
    c = camera(70)
    d = dolly(c, (0.5, -2.6, 2.25), (0.2, -1.4, 2.2), (0, 4, 2.15))

    def anim(u, t):
        d(u)
        k = ease((u - .2) / .2)
        girl.head.rotation_euler.z = .35 * (1 - ease((u - .65) / .2)) * k
        girl.face('surprise' if .2 < u < .45 else 'smile' if u < .85 else 'blink')
    return anim


@shot('20_gran_home', 2.5)
def s20():
    interior(lamp=True)
    gran = Person('gran', (.3, 3.2), -.2, 1.1)
    gran.sit()
    gran.put(.3, 3.2, -.25)
    box((1.3, 1.0, .14), (.3, 3.45, .62), C((.16, .06, .02), .6))
    for dx in (-.55, .55):
        box((.12, .12, 1.9), (.3 + dx, 3.95, .95), C((.16, .06, .02), .6))
    box((1.3, .12, .9), (.3, 3.95, 1.55), C((.16, .06, .02), .6))
    c = camera(40)
    d = dolly(c, (-1.0, -3.4, 2.3), (-0.4, -2.3, 2.2), (0.3, 3.2, 1.7))

    def anim(u, t):
        d(u)
        gran.face('smile')
        a = math.sin(t * 7) * .15
        gran.arm(0, 1.15 + a, -.35)
        gran.arm(1, 1.15 - a, -.35)
        gran.head.rotation_euler.x = .18
    return anim


@shot('21_fear', 2.0)
def s21():
    sky('dusk', (8, 90, 26))
    field(5000, road=False, clear=[(0, 4, 1.8)])
    girl = Person('girl', (0, 4), 0.0)
    light('POINT', (-1.5, 2.4, 1.0), (.35, .45, 1.0), 60, .3)
    c = camera(80)
    d = dolly(c, (0.1, -2.4, 2.2), (0.0, -0.9, 2.2), (0, 4, 2.3))

    def anim(u, t):
        d(u)
        girl.face('fear')
        girl.head.rotation_euler.y = .025 * math.sin(t * 30)
    return anim


@shot('22_behind', 2.5)
def s22():
    sky('night', (10, 90, 30))
    field(7000, road=False, height=1.3, clear=[(0, 5, 1.6)])
    girl = Person('girl', (-.35, 5), 0.0)
    girl.face('fear')
    mon = Creature((.6, 12))
    light('POINT', (-2.5, 2.0, 3.0), (1.0, .55, .3), 180, .5)
    light('POINT', (2.5, 6.0, 7.0), (.4, .5, 1.0), 500, .8)
    c = camera(32)
    d = dolly(c, (0.0, -2.6, 1.3), (-0.1, -1.4, 1.2), (0, 8, 3.8), (0, 8, 4.6))

    def anim(u, t):
        d(u)
        mon.put(.6, 12, -5.5 * (1 - ease(u / .7)))
        mon.mouth(.05 + 1.0 * ease((u - .55) / .3))
        girl.head.rotation_euler.z = 2.6 * ease((u - .75) / .2) * .35
    return anim


# ═════ 6 · the alarm (night) ═════
def village(door_open=False):
    sky('night', (-14, 90, 36))
    field(5000, clear=[(-6.5, 12, 4.5), (6.5, 13, 4.5), (-7, 22, 4.5), (7.5, 23, 4.5), (0, 36, 9)], grass=((0.16, 0.26, 0.05), (0.10, 0.18, 0.03), (0.22, 0.24, 0.06)))
    a = house(-6.5, 12, 1, door_open=door_open)
    b = house(6.5, 13, 0, door_open=door_open)
    house(-7, 22, 3)
    house(7.5, 23, 4)
    bell = church(-2, 36)
    palm(-12, 18, 8)
    palm(12, 30, 9)
    return a, b, bell


@shot('23_run', 2.5)
def s23():
    village()
    girl = Person('girl')
    mon = Creature((0, 26))
    light('POINT', (0, 3, 4), (1.0, .7, .45), 220, .8)
    c = camera(35)

    def anim(u, t):
        y = 15 - 9 * u
        girl.put(road_x(y), y, 0, 0.05)
        girl.walk(t, .95, 14)
        girl.face('fear')
        mon.put(road_x(y + 13), y + 13, 0)
        mon.walk(t, 4.2, .36)
        mon.mouth(1.0)
        aim(c, (road_x(y - 6) + .6, y - 6.2, 1.7), (road_x(y), y + 3, 2.9))
    return anim


@shot('24_doors', 2.5)
def s24():
    (da, ba), (db, bb), _ = village(door_open=True)
    n = [Person('kid2', (-6.6, 8.6), 0, .9), Person('kid1', (6.4, 9.6), 0, .9)]
    n[1].put(0, -60)
    c = camera(35)
    d = dolly(c, (-4.6, 2.2, 2.3), (-5.8, 3.8, 2.1), (-7.3, 10, 1.7))

    def anim(u, t):
        d(u)
        v = ease(u / .6)
        n[0].put(-6.4 - 1.2 * v, 7.4 + 2.5 * v, 0, math.pi + .4)
        n[0].walk(t, .8, 12)
        if v > .97:
            n[0].put(0, -60)
        da.rotation_euler.z = -1.9 * (1 - ease((u - .62) / .12))
        ba.rotation_euler.y = .6 * math.sin(t * 14) * (u > .7)
    return anim


@shot('25_church_bell', 2.0)
def s25():
    sky('night', (-20, 90, 46))
    bell = church(-3.9, 8)
    box((200, 200, .2), (0, 90, -.1), C((.03, .06, .02), 1.0), bevel=0)
    palm(4, 9, 9)
    light('POINT', (0, 5.0, 10.3), (1.0, .65, .3), 260, .4)
    light('POINT', (-4, 0, 6), (.5, .6, 1.0), 300, 1.0)
    c = camera(50)
    d = dolly(c, (2.2, -9, 4.0), (1.0, -5.5, 5.0), (0, 6.5, 9.4))

    def anim(u, t):
        d(u)
        bell.rotation_euler.y = .65 * math.sin(t * 9)
    return anim


@shot('26_pulled_in', 2.0)
def s26():
    a, b, _ = village(door_open=True)
    hinge = a[0]
    gran = Person('gran', (-8.5, 9.4), .5, 1.1)
    girl = Person('girl', (-6.5, 8.0), 0, .95)
    gran.face('fear')
    girl.face('fear')
    light('POINT', (-7.6, 10.4, 2.2), (1.0, .55, .2), 160, .3)
    c = camera(35)
    d = dolly(c, (-5.6, 2.6, 2.2), (-6.4, 3.8, 2.2), (-7.4, 9.4, 1.6))

    def anim(u, t):
        d(u)
        v = ease((u - .2) / .55)
        gran.arm(1, 1.5, .1)
        gran.put(-8.5, 9.4 + .3 * v, 0)
        girl.put(-6.3 - 1.2 * v, 7.4 + 2.2 * v, 0, -2.4 if v < .6 else 0.0)
        girl.walk(t, .5, 11)
        hinge.rotation_euler.z = -1.9 * (1 - ease((u - .8) / .15))
    return anim


# ═════ 7 · inside ═════
def interior(lamp=True, window=True, door=False):
    wall = C((.33, .16, .08), .9, bump=.3, scale=18)
    floor = C((.12, .05, .018), .6, bump=.4, scale=8)
    wood = C((.14, .055, .018), .6, bump=.5, scale=10)
    box((14, 14, .2), (0, 3, -.1), floor, bevel=0)
    for i in range(14):
        box((.03, 14, .02), (-7 + i, 3, .005), C((.03, .012, .004), .9), bevel=0)
    if window:
        for x, w in ((-4.0, 4.6), (4.0, 4.6)):
            box((w, .3, 7), (x, 6, 3.5), wall, bevel=0)
        box((3.4, .3, 1.0), (0, 6, .5), wall, bevel=0)
        box((3.4, .3, 2.6), (0, 6, 5.4), wall, bevel=0)
        for x in (-1.75, 1.75):
            box((.22, .4, 3.2), (x, 5.95, 2.55), wood)
        for z in (1.0, 4.1):
            box((3.7, .45, .2), (0, 5.93, z), wood)
        for x in (-1.45, -1.12, 1.12, 1.45):
            box((.2, .12, 3.0), (x, 5.82, 2.55), C((.015, .14, .12), .6))
    else:
        box((14, .3, 7), (0, 6, 3.5), wall, bevel=0)
    box((.3, 14, 7), (-6, 3, 3.5), wall, bevel=0)
    box((.3, 14, 7), (6, 3, 3.5), wall, bevel=0)
    for k in range(7):
        box((.35, 14, .3), (-5.4 + k * 1.8, 3, 6.2), wood)
    chili(-2.5, 5.7, 3.6)
    bell_small(2.5, 5.7, 3.6, 1.6)
    if lamp:
        box((.28, .28, .45), (3.0, 3.6, 1.55), mat('lampglass', (1, .7, .3), .3, emit=(1.0, .55, .15), strength=12), bevel=.08)
        box((.9, .9, .1), (3.0, 3.6, 1.26), wood)
        box((.12, .12, 1.2), (3.0, 3.6, .62), wood)
        light('POINT', (2.7, 3.0, 1.9), (1.0, .5, .17), 190, .25)
    light('AREA', (-1.0, -2.0, 4.0), (.4, .5, 1.0), 45, 3.0, (math.radians(60), 0, 0))


def outside_night():
    sky('night', (6, 90, 26))
    box((60, 40, .1), (0, 26, -.15), C((.02, .07, .02), 1.0), bevel=0)
    fence(-7, 7, 14)


@shot('27_hiding', 2.5)
def s27():
    outside_night()
    interior()
    gran = Person('gran', (.75, 3.4), -.15, 1.15)
    girl = Person('girl', (-.55, 3.0), .1, .9)
    c = camera(35)
    d = dolly(c, (-0.4, -2.6, 2.3), (-0.2, -1.6, 2.2), (0.1, 3.4, 1.8))

    def anim(u, t):
        d(u)
        gran.face('fear')
        girl.face('fear')
        gran.arm(0, .9, -.45)
        jolt = math.exp(-((u - .55) * 22) ** 2) + math.exp(-((u - .75) * 22) ** 2)
        girl.put(-.55, 3.0, .22 * jolt)
        gran.head.rotation_euler.z = -.3 * ease((u - .55) / .1)
    return anim


@shot('28_window_mouth', 2.5)
def s28():
    outside_night()
    interior(lamp=True)
    mon = Creature((0, 9.2), 0.0, 1.0)
    mon.mouth(.2)
    light('POINT', (-1.5, 6.8, 3.2), (.4, .55, 1.0), 120, .4)
    c = camera(40)
    d = dolly(c, (0.0, -1.8, 2.5), (0.0, 0.0, 2.5), (0, 6, 2.55))

    def anim(u, t):
        d(u)
        # it stoops until the face fills the window
        k = ease(u / .65)
        mon.put(3.4 * (1 - k), 9.2, -5.4)
        mon.head.rotation_euler.y = .35 * (1 - k) + .03 * math.sin(t * 8)
        mon.mouth(.15 + .65 * ease((u - .55) / .35))
    return anim


@shot('29_cover_mouth', 2.0)
def s29():
    interior(lamp=True, window=False)
    girl = Person('girl', (0, 3), 0.0)
    eyes = empty((.72, 4.4, 3.42))
    with group(eyes):
        for dx in (-.2, .2):
            ico(.085, (.72 + dx, 4.4, 3.42), mat('ceye', (1, .9, .6), .3, emit=(1.0, .75, .25), strength=25), 3)
    c = camera(60)
    d = dolly(c, (-0.3, -2.4, 2.2), (-0.1, -1.4, 2.2), (0.2, 3, 2.25))

    def anim(u, t):
        d(u)
        girl.face('fear')
        k = ease(u / .25)
        for i, side in enumerate((-1, 1)):
            # aim each arm from the shoulder to the front of the mouth
            hand = Vector((-side * .53, -.60, .40)).normalized()
            q = Vector((0, 0, -1)).rotation_difference(hand)
            arm = girl.arms[i]
            arm.rotation_mode = 'QUATERNION'
            arm.rotation_quaternion = Quaternion().slerp(q, k)
            arm.scale = (1, 1, 1 + .15 * k)
        s = 1.0 if u > .5 else 0.0
        eyes.scale = (s, s, s)
    return anim


@shot('30_come_in', 2.0)
def s30():
    interior(lamp=False, window=False)
    mon = Creature((0, 8.2), 0.0, 1.0)
    light('POINT', (1.6, 3.4, 6.0), (1.0, .4, .2), 90, .4)
    c = camera(50)

    def anim(u, t):
        k = u * u
        mon.put(0, 8.2 - 1.5 * k, -5.0)
        mon.mouth(.1 + 1.25 * ease((u - .15) / .5))
        aim(c, (0, -1.0 + 3.6 * k, 2.2), (0, 6.6, 2.2), .05 * math.sin(t * 20) * u)
    return anim


# ───────────── renderer ─────────────
def build(fn, width, height, samples):
    lib.reset(int(fn.__name__[1:]) + 4)
    anim = fn()
    lib.setup_render(width, height, samples)
    return anim


def main():
    args = sys.argv[1:]
    mode, out, only = args[0], args[1], args[2:]
    os.makedirs(out, exist_ok=True)
    total = sum(d for _, d, _ in SHOTS)
    print(f'{len(SHOTS)} shots, {total:.1f} s')
    for name, dur, fn in SHOTS:
        if only and not any(name.startswith(o) for o in only):
            continue
        n = round(dur * FPS)
        if mode == '--preview':
            frames = [int(n * .75)]
            paths = [os.path.join(out, name + '.jpg')]
        else:
            frames = list(range(n))
            paths = [os.path.join(out, f'{name}_{i:03d}.jpg') for i in frames]
        if mode != '--preview' and all(os.path.exists(p) for p in paths):
            continue
        anim = build(fn, *((288, 512, 10) if mode == '--preview' else (576, 1024, 16)))
        for i, p in zip(frames, paths):
            if mode != '--preview' and os.path.exists(p):
                continue
            u = i / max(1, n - 1)
            anim(u, i / FPS)
            sc_ = bpy.context.scene
            tmp = p + '.tmp.jpg'
            sc_.render.filepath = tmp
            t0 = time.time()
            bpy.ops.render.render(write_still=True)
            os.replace(tmp, p)
            print(f'{os.path.basename(p)} {time.time() - t0:.1f}s', flush=True)


main()
