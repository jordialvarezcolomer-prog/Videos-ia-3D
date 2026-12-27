"""Template episode: copy this file, change the sets and the acting. Two shots, a village morning and the same street at night.
usage: PLAN=<workdir>/plan.json python example.py build | still <dir> 360 8 0.5 2.0 | seq <dir> 1080 10 <first> <last> <step>"""
from scene import *
from climb import buddy, friend            # the narrator and the best friend: one model for the whole film
F = Film(os.environ['PLAN']); LOOK = {'S1': 'forest', 'S2': 'night'}
CAMS = {'S1': ((-19, 0, 5.2), (0, 0, 3.0), .5, .60, 42), 'S2': ((-17, 1.5, 4.6), (0, 0, 3.0), .5, .60, 42)}
def build():
    start(CAMS); pieces()
    for s in CAMS:                                                     # everything is placed by where it falls in the frame (u, v) and how tall it looks (fraction of the height)
        setcam(s); deck(s, (-.05, .93), (1.05, .90))
        house(s, 'h_double', .08, .70, .42, 3.9, '#f5b81c', .15); house(s, 'h_acorn', .55, .665, .26, 3.55, '#b4561c'); house(s, 'h_cottage', .97, .69, .34, 3.35, '#d8641c', -.2)
        glowshroom(s, .90, .90, .17, 0); glowshroom(s, .81, .93, .07, 1); glowshroom(s, .05, .92, .10, 1); foliage(s, .60, 101 + len(s))
        person_at(s, buddy(s + 'hero'), .36, .84, .25, .1); person_at(s, friend(s + 'pal'), .66, .83, .245, -.1)
    g = M([grass()]); g.add([(-200, -200, C.GZ), (260, -200, C.GZ), (260, 1100, C.GZ), (-200, 1100, C.GZ)], [(0, 1, 2, 3)], 0, False); g.obj('ground'); rigs(LOOK)
def pose(t):
    s, q, u = F.shot(t); only(s); light_on(s, LOOK[s]); cam = camera(s, u, (1.6, 0, -.1)); O = bpy.data.objects
    a, b = (next(o for o in O if o.name.split('.')[0].endswith(s + n) and not o.parent) for n in ('hero', 'pal'))
    for i, r in enumerate((a, b)):
        if 'x0' not in r: r['x0'] = tuple(r.location); r['a0'] = r.rotation_euler.z
        if s == 'S1' and i == 0: walk_in(rig(r), r['x0'], (0, 5.0, 0), t, F.at(t)[1] / 30 - .4, 1.7, r['a0'])   # already walking at the cut
        else: stay(rig(r), t, r['x0'], look=(-.04, .12 * (-1) ** i, 0))
    R = rig(b); w = spring((q - .3) / .6, 1.4, 5.5) if q > .3 else 0; R.bend('armR', (-.3 - 1.7 * w + .12 * sin(q * 9) * w, -.4 * w, 0), .4, .1)        # waves
    t0 = F.at(t)[1] / 30; day = s == 'S1'
    flock(cam, s, t, [('blue' if day else 'violet', .055, [(t0 - .3, 1.05, .50, 14), (t0 + .9, .80, .42, 15), (t0 + 2.2, .58, .36, 17), (t0 + 4, .30, .26, 20)]), ('orange', .045, [(t0 - .3, -.05, .36, 18), (t0 + 1.4, .18, .30, 19), (t0 + 4, .34, .20, 22)])])
    drift(cam, s, t, 26, ('#ffd850', '#ff9ac8', '#a8e040') if day else ('#ffe08a', '#7af0ff'), .0075 if day else .0036, (12, 34), .06 if day else -.04, 5, glow=0 if day else 6.0)
    sun(cam, 'rim', 2.6 if day else .8, '#ffe0a0' if day else '#80b0ff', .5, .6); air(cam, s, t, [('rays', '#ffe6b0' if day else '#6ab0ff', .28 if day else .14, 40)])
if __name__ == '__main__': run('example', build, pose, F, CAMS)
