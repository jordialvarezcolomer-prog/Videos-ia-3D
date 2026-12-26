"""Fails if the creature's mesh cuts through scenery or characters in any shot.
    xvfb-run -a python3 check_clip.py [shot ...]      (shot name prefixes; 'hook' for the cold open)"""
import sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import creature, core, film

FOUND = []
_init = creature.Monster.__init__


def _record(self, *a, **k):
    _init(self, *a, **k)
    FOUND.append(self)


creature.Monster.__init__ = _record
STEP = 4


def shown(o):
    while o:
        if o.hide_render:
            return False
        o = o.parent
    return True


def world(o):
    m = o.matrix_world
    v = [m @ x.co for x in o.data.vertices]
    lo = Vector([min(p[i] for p in v) for i in range(3)])
    hi = Vector([max(p[i] for p in v) for i in range(3)])
    return v, lo, hi


def held(o):
    while o:
        if o.get('held'):
            return True
        o = o.parent
    return False


def soft(o, lo, hi):
    """grass, ground, sky, clouds, far horizon: things a body is meant to stand in"""
    n = (o.name + ' ' + o.data.name).lower()
    size = hi - lo
    return (any(s in n for s in ('patch', 'turf', 'blade', 'cloud', 'sky', 'star', 'mote'))
            or (size.z < .25 and lo.z < .3)                 # ground, roads, pebbles
            or max(size) > 150)


def check(name, dur, fn):
    FOUND.clear()
    index = [i for i, s in enumerate(film.SHOTS) if s[2] is fn]
    anim = film.build(index[0], 270, 480, 1) if index else (core.reset(3), fn())[1]
    if not FOUND:
        return {}
    body = set()
    for mon in FOUND:
        body |= {o for o in mon.root.children_recursive if o.type == 'MESH'}
    n = round(dur * film.FPS)
    hits, static = {}, {}
    for i in sorted(set(range(0, n, STEP)) | {n - 1}):
        anim(i / max(1, n - 1), i / film.FPS)
        bpy.context.view_layer.update()
        parts = [(world(o), o) for o in body if shown(o)]
        trees = [(lo, hi, BVHTree.FromPolygons(v, [list(p.vertices) for p in o.data.polygons])) for (v, lo, hi), o in parts]
        blo = Vector([min(t[0][k] for t in trees) for k in range(3)])
        bhi = Vector([max(t[1][k] for t in trees) for k in range(3)])
        for o in core.sc.objects:
            if o.type != 'MESH' or o in body or not shown(o) or held(o):
                continue
            v, lo, hi = world(o)
            if any(lo[k] > bhi[k] or hi[k] < blo[k] for k in range(3)) or soft(o, lo, hi):
                continue
            tree = None
            for plo, phi, pt in trees:
                if any(lo[k] > phi[k] or hi[k] < plo[k] for k in range(3)):
                    continue
                tree = tree or BVHTree.FromPolygons(v, [list(p.vertices) for p in o.data.polygons])
                if pt.overlap(tree):
                    hits.setdefault(o.name, []).append(i)
                    break
    return hits


shots = list(film.SHOTS) + [('00_hook', 5.3, film._BY['v_hook'])]
only = sys.argv[1:]
bad = 0
for name, dur, fn in shots:
    if only and not any(o in name for o in only):
        continue
    hits = check(name, dur, fn)
    if hits:
        bad += 1
        print('CLIP', name, {k: f'{v[0]}-{v[-1]} ({len(v)})' for k, v in list(hits.items())[:8]}, len(hits), flush=True)
    elif FOUND:
        print('ok  ', name, flush=True)
print('DONE', bad, 'shots with clipping')
