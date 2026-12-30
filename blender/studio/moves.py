"""Library of approved moves: camera, big objects and reactions, as plain functions of time (no scene inside). First filled from the four-view hook approved on 2026-12-30.
usage in an episode:   from moves import *;  v = zenith(u, (0, 190, 0));  look(cam, v);  aim(hand, v.obj, v.dir)
usage to see them:     python moves.py demo <dir>        → one small still per moment of every move, with grey boxes, to check a framing before dressing it
Units are metres, z is up, u runs 0..1 through the shot and s is seconds since the cut. Every frame depends only on time, so any machine renders any frame.

THE FOUR-VIEW HOOK: one point of view for every chunk of the first sentence, .75 to 1.3 s each, cut in a pause or between two words. Never the same action twice from one place.
    1 eyes            in the street, the impossible thing already under way in frame 0
    2 into_lens       it comes straight at us until it fills the frame: the filled frame hides the cut
    3 zenith          from the very top, falling along it through the clouds
    4 behind_window   warm room, calm faces, and behind them what only the viewer can see. They notice in the pause before the verb
    then the action itself, cut exactly on the verb of the sentence"""
import math
from types import SimpleNamespace as View
def L(a, b, k): return a + (b - a) * k
def mix(a, b, k): return tuple(L(x, y, k) for x, y in zip(a, b))
def ease(k): k = min(max(k, 0), 1); return k * k * k * (k * (6 * k - 15) + 10)
def add(*v): return tuple(map(sum, zip(*v)))
def unit(v): n = math.sqrt(sum(x * x for x in v)); return tuple(x / n for x in v)
def path(s, *K):
    """smooth path through (time, x, y, z) points: it rests at every point, so the look never jerks"""
    for (a, *p), (b, *q) in zip(K, K[1:]):
        if s <= b: return mix(p, q, ease((s - a) / (b - a)))
    return tuple(K[-1][1:])

# ───────────── where we look from ─────────────
def eyes(s, start, looks, speed=1.5, fov=78, step=5.2):
    """first person: eyes at 1.85 m walking along +y, 4 cm up and down at every step. looks: (time, x, y, z) of what we look at. The horizon stays level and there is no zoom"""
    x, y = start; return View(cam=(x + .10 * math.sin(s * step), y + speed * s, 1.85 + .045 * abs(math.sin(s * step))), look=path(s, *looks), fov=fov, roll=0.0)
def zenith(u, at=(0, 0, 0), high=800, low=330, obj=(330, 58), fov=58):
    """from the top of the sky, falling beside something endless that comes down on 'at'. The camera starts fast and brakes; it stays off the axis (70 m) or the thing hides its own tip.
    What is on the ground must be finished from above: gardens in the courtyards, things on the roofs. Clouds in a loose ring between 240 and 330 m give the speed"""
    e = 1 - (1 - u) ** 1.7; x, y, z = at; hit = (x, y, z + L(*obj, e))
    return View(cam=(x + L(-70, -52, e), y + L(-310, -180, e), z + L(high, low, e)), look=(x, y + L(-10, 6, e), z + L(150, 60, e)), fov=fov, roll=L(-.10, .06, u), obj=hit, dir=unit((.10, .16, -1)))
def ring(i, at=(0, 0, 0)):
    """cloud number i around the fall of zenith(): position and radius"""
    a = i * 2.4; return (at[0] + (165 + 26 * (i % 9)) * math.cos(a), at[1] + (185 + 30 * (i % 9)) * math.sin(a), at[2] + 240 + 22 * (i % 5)), 24 + 7 * (i % 4)
def into_lens(u, eye=(0, 0, 50), root=(215, 560, 610), fov=82):
    """something with a long body comes at the camera along +y until it fills the frame. 'root' is where the body is lost: put five big clouds there or its end shows as a point in the sky.
    Slow start, violent end (u ** 1.3 on a perspective approach); it closes in the last 14 % (grip). A strip of town below gives the scale"""
    k = u ** 1.3; p = add(eye, mix((-6, 190, 105), (2, 20, 15), k)); w = add(eye, root)
    return View(cam=eye, look=add(eye, (L(16, 8, k), 100, L(62, 58, k))), fov=fov, roll=0.0, obj=p, dir=unit(tuple(a - b for a, b in zip(p, w))), root=w, grip=L(.25, -.10, ease(u / .7)) + .75 * ease((u - .86) / .14))
def behind_window(s, reach=1.22, far=150, near=15):
    """a warm room seen from the back wall, two faces looking at us and something growing behind the glass. Coordinates of the room: x right, y towards the camera, z up, the window at y = 0.
    The thing must be seen WHOLE AND SMALL first (far): if it enters already huge it is only lumps. Give it steady growth (s ** .8), never an ease-out.
    The camera stands behind the back wall and cuts through it with clip=5.05. Hide the houses across the street: sky behind, blue against orange. scale .42 for a hand of a 75 m giant.
    obj and dir are those of the FINGERTIPS, hanging down so that all four are read; a hand with bent fingers needs its palm pitched only 10 to 25 degrees"""
    k = min(1, max(0, s) / reach) ** .8; q = shake(s - 1.0, .07)
    return View(cam=(0, 15.4 - .12 * s, 2.35 + q * math.sin(s * 53)), look=(0, 6.5, 2.05), fov=37.5, roll=0.0, clip=5.05, obj=(0, -L(far, near, k), L(9.5, 1.5, k)), dir=unit((0, .35, -.94)), notice=ease((s - .50) / .3))
def notice_at(i, first=.54, gap=.08):
    """second at which person number i of the room changes face. Never both at once; the thing must already be easy to recognise"""
    return first + gap * i

# ───────────── how things move ─────────────
def shake(d, size=1.0, fade=5.5):
    """camera shake d seconds after a blow: only then, gone in half a second. Multiply by sin(t * 47) sideways and sin(t * 39 + 1) up. Grow it with how near the blow is"""
    return 0.0 if d <= 0 else size * math.exp(-d * fade)
def pull_out(d, away=1.0, height=205):
    """height of something torn from the ground d seconds after the grab: it gives 1.1 m at once, sticks, and then goes, faster and faster"""
    return 0.0 if d <= 0 else 1.1 * min(1, d / .10) + height * (max(0, d - .10) / away) ** 2.1
def takeover(s, frames=8):
    """0..1 weight of the new pose when a face is swapped in the middle of a shot (each face breathes on its own: without this the head jumps for one frame). Eyes and mouth do change at once"""
    k = min(max((s * 30 + 1) / (frames + 1), 0), 1); return k * k * (3 - 2 * k)
def step_aside(x, dy, cx, half=3.4):
    """x of someone who runs at the camera (cx) and passes it by the side they were on; dy metres left to reach us"""
    side = -1 if x < cx else 1; want = min(x, cx - half) if side < 0 else max(x, cx + half); return x + (want - x) * ease((17 - dy) / 11)

# ───────────── Blender ─────────────
def look(cam, v):
    """put the camera of a View. Vertical fov, as in all the episodes"""
    from mathutils import Vector as V, Quaternion as Q
    p, q = V(v.cam), V(v.look); cam.location = p; cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (q - p).to_track_quat('-Z', 'Y') @ Q((0, 0, 1), v.roll); c = cam.data; c.sensor_fit = 'VERTICAL'; c.angle = math.radians(v.fov); c.clip_start = getattr(v, 'clip', max((q - p).length * .002, .001)); c.clip_end = 5000
def aim(o, p, d, roll=0.0, s=1.0):
    """object at p whose -z axis (the fingers of a hand, the tip of anything) points along d; its body runs the other way"""
    from mathutils import Vector as V, Quaternion as Q
    o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V(d).to_track_quat('-Z', 'Y') @ Q((0, 0, 1), roll); o.scale = (s,) * 3
def demo(out):
    import bpy, os, random
    os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 6; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 216, 384
    w = S.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .6, 1, 1); r = random.Random(3)
    def mat(n, c): m = bpy.data.materials.new(n); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (*c, 1); return m
    def box(n, p, d, m): bpy.ops.mesh.primitive_cube_add(size=1, location=p); o = bpy.context.object; o.name = n; o.scale = d; o.data.materials.append(m); return o
    l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); l.data.energy = 3; l.rotation_euler = (.7, .4, 0); S.collection.objects.link(l); c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(c); S.camera = c
    M = {k: mat(k, v) for k, v in dict(stone=(.7, .45, .3), road=(.12, .12, .2), skin=(.9, .5, .35), sleeve=(0, .4, .35), room=(1, .4, .12), white=(1, 1, 1)).items()}
    town = [box('road', (0, 200, -.5), (3000, 3000, 1), M['road'])] + [box('h', (i * 31 + 14 * (1 if i >= 0 else -1), j * 30, h / 2), (22, 22, h), M['stone']) for i in range(-8, 9) if i for j in range(-6, 22) for h in [r.uniform(18, 44)]]
    # a hand made of boxes: the fingers end at the origin and point to -z, the arm goes up
    e = bpy.data.objects.new('hand', None); S.collection.objects.link(e); hand = [box('p', (0, 0, 62), (50, 18, 40), M['skin']), box('a', (0, 0, 480), (44, 44, 760), M['sleeve'])] + [box('f', (-18 + 12 * i, 0, 21), (10, 10, 42), M['skin']) for i in range(4)]
    for o in hand: o.parent = e
    puffs = []
    for i in range(18): bpy.ops.mesh.primitive_uv_sphere_add(radius=1); o = bpy.context.object; o.data.materials.append(M['white']); puffs.append(o)
    B = 1000; room = [box('floor', (B, 4, -.1), (12, 9, .2), M['room']), box('sill', (B, 0, .6), (12, .3, 1.2), M['room']), box('lintel', (B, 0, 6.6), (12, .3, 2.4), M['room'])] + [box('kid', (B + 1.0 * k, 5, 1.2), (.9, .9, 2.4), M['stone']) for k in (-1, 1)]
    for name, fn, T in (('1_eyes', lambda s: eyes(s, (-2, -66), ((0, 13, 13, 25), (1, 12, 0, 27))), (0, .5, 1)), ('2_into_lens', into_lens, (.1, .6, 1)), ('3_zenith', lambda u: zenith(u, (0, 190, 0)), (.1, .5, 1)), ('4_behind_window', behind_window, (0, .6, 1.2))):
        for t in T:
            v = fn(t); inside = name[0] == '4'
            if inside: v.cam, v.look, v.obj = (add((B, 0, 0), q) for q in (v.cam, v.look, v.obj))
            for o in town[1:]: o.hide_render = inside
            for i, o in enumerate(puffs): p, q = ring(i, (0, 190, 0)) if name[0] == '3' else (add(getattr(v, 'root', (0, 900, 260)), (r.uniform(-90, 90), r.uniform(-60, 60), r.uniform(-30, 60))), 60); o.location = p; o.scale = (q,) * 3; o.hide_render = inside
            for o in hand: o.hide_render = not hasattr(v, 'obj') and t > .9
            aim(e, getattr(v, 'obj', (14, -10, 24 + pull_out(t - .3, .7))), getattr(v, 'dir', (0, 0, -1)), s=.42 if inside else 1); look(c, v); S.render.filepath = '%s/%s_%.1f.png' % (out, name, t); bpy.ops.render.render(write_still=True)
def test():
    f = [i / 200 for i in range(201)]
    for n, fn in (('zenith', zenith), ('into_lens', into_lens), ('behind_window', behind_window)):
        d = lambda v: math.dist(v.cam, v.obj); assert d(fn(1)) < d(fn(0)), n; Z = [fn(u).cam for u in f]; assert max(math.dist(a, b) for a, b in zip(Z, Z[1:])) < 8, n + ' jumps'
    assert pull_out(0) == 0 and takeover(1) == 1 and shake(-1) == 0 and step_aside(-1, 0, 0) == -3.4 and path(9, (0, 1, 2, 3), (1, 4, 5, 6)) == (4, 5, 6); print('moves ok')
if __name__ == '__main__':
    import sys
    demo(sys.argv[2]) if sys.argv[1:2] == ['demo'] else test()
