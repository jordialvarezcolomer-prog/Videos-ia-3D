"""Act 4, cut A4: the mayor declares the emergency on the lantern balcony (reuses the act 1 hive and its deck).
usage: python mayor.py still out W spp t… | seq out W spp first last step   (t = seconds inside act 4; needs hive.blend)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shots
from shots import *
from render import cfg, CACHE
from room import mt, empty, child, ease
from end import mayor
T0, T1 = 7.2, 9.6
CAM = ((-50.0, 0.0, 52.0), (0, 0, 55.6), .55, .32, 43)

def build_mayor():
    cam = bpy.data.objects['cam']; aim(cam, *CAM, 0); bpy.context.view_layer.update()
    base = unproject(cam, .47, .875, DECK)
    wood = [mt('pod%d' % i, c, .5, .08, .15) for i, c in enumerate(('#a0380c', '#c0541a'))] + [mt('podrim', '#e8862c', .4, .1)]
    b = M(wood); R, H = 2.9, 1.5
    for k in range(28):
        a = 2 * pi * k / 28; X = b.X; b.X = Matrix.Translation((base.x, base.y, DECK)) @ Matrix.Rotation(a, 4, 'Z'); b.box((R - .25, 0, H / 2), (.5, 2 * pi * R / 28 - .05, H), k % 2, b=.05); b.X = X
    b.lathe([(R + .12, H - .1), (R + .12, H + .1), (.01, H + .1)], 2, 56, c=(base.x, base.y, DECK)); b.obj('mx_podium')
    P = mayor(); r = P['root']; r.name = 'mx_mayor'; r.location = (base.x, base.y, DECK + H + .1); r.scale = (.76,) * 3; r.rotation_euler.z = pi
    bm = mt('bulbpink', '#ff8a80', .4, 1.0, 0); pm = mt('lpost', '#d8321c', .4, .12)
    for i, (u, v, top) in enumerate(((.10, .86, .40), (.92, .84, .36))):
        p = unproject(cam, u, v, DECK); d = -(cam.matrix_world.inverted() @ p).z; h = (v - top) * 2 * math.tan(cam.data.angle / 2) * d
        b = M([pm, bm]); b.tube([(p.x, p.y, DECK), (p.x, p.y, DECK + h)], .18, 0, 12); b.ball((p.x, p.y, DECK + h + .5), .72, 1, 28, 20); b.obj('mx_lamp%d' % i)
        l = bpy.data.lights.new('mx_l%d' % i, 'POINT'); l.energy = 900; l.color = (1.0, .35, .25); l.shadow_soft_size = 1.2; o = bpy.data.objects.new('mx_l%d' % i, l); bpy.context.scene.collection.objects.link(o); o.location = (p.x - .5, p.y, DECK + h + .5)
    for i, (u, v, c, d, hr) in enumerate(((.02, .975, '#2a60d8', '#1a2a5a', '#140c0a'), (.95, .945, '#ffc414', '#6a3a14', '#a85410'))):
        Q = person('mx_back%d' % i, c, c, d, hair=hr); q = Q['root']; p = unproject(cam, u, v, DECK); q.location = p; q.scale = (.55,) * 3; q.rotation_euler.z = atan2(base.y - p.y, base.x - p.x)

def pose_mayor(t):
    u = min(max((t - T0) / (T1 - T0), 0), 1); shots.pose(1.3 + .5 * u); cam = bpy.data.objects['cam']; O = bpy.data.objects
    for o in O:
        if o.type in ('MESH', 'EMPTY') and (o.name.startswith(('hero', 'arm', 'flowers', 'ladybug', 'dragonfly', 'lw', 'dw'))): o.hide_render = True
        if o.name.startswith('mx_'):
            for q in [o] + list(o.children_recursive): q.hide_render = False
    for n in ('mayor',):
        r = O['mx_' + n]
        for q in r.children_recursive: q.hide_render = False
    # slow push towards the podium
    aim(cam, Vector(CAM[0]) + Vector((2.6 * ease(u), 0, -.2 * ease(u))), *CAM[1:], 0)
    r = O['mx_mayor']; kids = {k: next(c for c in r.children if c.name.split('.')[0].endswith(k)) for k in ('armL', 'armR')}
    w = ease((t - T0) / .45); j = .16 * sin(t * 9); kids['armL'].rotation_euler = (.15 + (1.75 + j) * w, -.55, 0); kids['armR'].rotation_euler = (-.15 - (1.75 - j) * w, -.55, 0)
    r.scale = (.76, .76, .76 * (1 + .025 * sin(t * 12)))

def frame_mayor(t, out, W, spp, thr=0):
    pose_mayor(t); cfg(W, spp, thr); bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]; bpy.ops.wm.open_mainfile(filepath=CACHE + '/hive.blend'); build_mayor(); out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
    if a[0] == 'still': [frame_mayor(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
    else:
        for k in range(int(a[4]), int(a[5]), int(a[6])):
            f = f'{out}/{k:04d}.png'
            if T0 <= k / 30 < T1 and not os.path.exists(f): frame_mayor(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
