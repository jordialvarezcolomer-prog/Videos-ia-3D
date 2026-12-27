"""What every new Blender episode starts from: the house look (materials, light rigs, render settings), shots driven by the narration and the usual command line.
A new episode is one file: see example.py. Pieces come from ../hive (kit, assets, motion, hands, fx, canopy)."""
import sys, os, time, json; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hive'))
import canopy as C
from canopy import *                       # room, sos, end, kit, assets, motion, fx and the placement helpers: floor, atd, tall, person_at, house, foliage, deck, glowshroom…
from motion import rig, go, stay, climb, spring, sm, cruise, travel, forget
from fx import flock, drift, air, sun, spline, screen, prop, aim_z
V3 = Vector
class Film:
    """the plan of narration.py: which shot is on, how far into it, and when each word is said"""
    def __init__(s, plan): d = json.load(open(plan)); s.words, s.shots, s.frames = d['words'], d['shots'], d['frames']
    def at(s, t): return next((x for x in s.shots if x[1] / 30 - 1e-6 <= t < x[2] / 30 - 1e-6), s.shots[-1])
    def shot(s, t):
        """name, seconds since the cut, 0..1 through the shot"""
        n, a, b, _ = s.at(t); return n, t - a / 30, (t - a / 30) / max(1e-3, (b - a) / 30)
    def when(s, word, nth=0):
        """second at which the nth 'word' is said: anchor actions to it"""
        k = ''.join(c for c in word.lower() if c.isalnum() or c == '$'); L = [w[1] for w in s.words if ''.join(c for c in w[0].lower() if c.isalnum() or c == '$') == k]; return L[nth]

# ───────────── light rigs of the hive film (world colour seen / colour of the ambient, strengths, lamps relative to the set) ─────────────
RIGS_ = {
 # forest, terraces, daylight outdoors (act 4): one hard warm sun from the camera side, a weak green one from behind, bright cream ambient
 'forest': dict(sky='#e8f4d0', amb='#dfe8d2', k=.85, lamps=[('SUN', 3.6, '#fff0c4', .04, (.62, -.72, 0)), ('SUN', .9, '#e8ffd0', .04, (-.9, -.6, 0))]),
 # interior by a window (acts 6 and 8): sun through the glass, two huge warm areas in front, one cold area behind
 'room': dict(sky='#ffe2b4', amb='#ffe2b4', k=1.35, lamps=[('SUN', 4.2, '#ffd890', .02, ((40, -14, 40), (0, 6, 0))), ('AREA', 8600, '#ffecc8', 14, ((-34, 20, 30), (6, 0, 6))), ('AREA', 7000, '#ffe4bc', 20, ((-30, -26, 10), (6, 0, 4))), ('AREA', 2600, '#d8ecff', 26, ((27, 5, 22), (-20, 2, 2)))]),
 # night street (acts 2 and 7): faces lit by a warm lamp near the camera, blue rim from behind, warm top; the colour comes from the glowing props (emission .4-.6)
 'night': dict(sky='#0a1450', amb='#b0a4c0', k=.26, lamps=[('AREA', 1900, '#ffd4a0', 9, ((-14, 6, 16), (4, 0, 2))), ('AREA', 4200, '#60b0ff', 14, ((22, -8, 20), (4, 0, 0))), ('AREA', 700, '#ffc070', 20, ((8, 0, 24), (8, 0, 0)))])}
def rigs(sets):
    """sets: {shot: rig}. Lamps are made once per shot, at the origin of its set"""
    for s, name in sets.items():
        for i, (kind, en, col, size, pose_) in enumerate(RIGS_[name]['lamps']):
            l = bpy.data.lights.new('rig_%s_%d' % (s, i), kind); l.energy = en; l.color = hexc(col)[:3]
            if kind == 'SUN': l.angle = size
            else: l.shape = 'DISK'; l.size = size
            o = bpy.data.objects.new(l.name, l); bpy.context.scene.collection.objects.link(o)
            if len(pose_) == 3: o.rotation_euler = pose_
            else: a, b = (V3(p) + V3((0, C.OY[s], 0)) for p in pose_); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler()
def light_on(s, name):
    for o in bpy.data.objects:
        if o.name.startswith('rig_'): o.hide_render = not o.name.startswith('rig_%s_' % s)
    R = RIGS_[name]; S = bpy.context.scene; w = bpy.data.worlds.get('film') or bpy.data.worlds.new('film'); S.world = w; w.use_nodes = True; T = w.node_tree; T.nodes.clear(); n = N(T); lp = n.new('ShaderNodeLightPath').outputs['Is Camera Ray']
    bg = n.new('ShaderNodeBackground'); n.put(bg.inputs[0], n.mix(lp, hexc(R['amb']), hexc(R['sky']))); n.put(bg.inputs[1], n.add(R['k'], n.mul(lp, 1 - R['k']))); o = n.new('ShaderNodeOutputWorld'); T.links.new(bg.outputs[0], o.inputs[0]); set_globals(1.0 if name == 'night' else 0.0, 0.0, {'DLOW': 0.0, 'DHIGH': 0.0})

def start(cams):
    """empty file with the camera. cams: {shot: (position, point looked at, u, v of that point in the frame, vertical fov)}; every shot is its own small set, 200 units apart"""
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c; c.data.clip_start = .1; c.data.clip_end = 600; cut_sets(cams)
def pieces(seed=5, houses=('h_mush', 'h_double', 'h_acorn', 'h_berry', 'h_cottage', 'h_beehive', 'h_star', 'h_petal', 'h_pear')):
    """what house(), glowshroom(), foliage() and dust() place: call it once after start()"""
    import assets; r = random.Random(seed); C.HM = {f: getattr(assets, f)(r) for f in houses}; C.LM = leafmeshes(); C.DUST = C.dustmat('dust', '#ffe6a8', .8)
    C.SH = [mushmesh('cg%d' % i, simple('cyan%d' % i, c, .35, .55, .5, .08, .2, haze=False), random.Random(i)) for i, c in enumerate(('#22d8f4', '#4ae4f0'))]
def cut_sets(cams): C.CAMS.clear(); C.CAMS.update(cams); C.OY.clear(); C.OY.update({s: 200 * i for i, s in enumerate(cams)})
def camera(s, u, move=(0, 0, 0), zoom=1.0):
    """calm camera: from the pose of the shot, 'move' units over the whole shot with a soft start and stop. zoom multiplies the fov at the end"""
    p, P, x, y, fov = C.CAMS[s]; k = u * u * (3 - 2 * u); cam = bpy.data.objects['cam']; o = V3((0, C.OY[s], 0)); aim(cam, V3(p) + o + V3(move) * k, V3(P) + o, x, y, fov * (1 + (zoom - 1) * k), 0); bpy.context.view_layer.update(); return cam
def only(s):
    """hide the sets of the other shots and everything that flies until it is posed again"""
    for o in bpy.data.objects:
        if o.type == 'LIGHT' or o.type == 'CAMERA': continue
        c = next((q['cut'] for q in (o, o.parent, o.parent and o.parent.parent) if q and 'cut' in q), None); o.hide_render = o.name.startswith('fx') or (c is not None and c != s) or (c is None and o.name.split('_')[0] in C.CAMS and o.name.split('_')[0] != s)
def walk_in(R, base, start, t, t0, dur, face, **kw):
    """walk from base + start to base with planted feet, then turn to 'face' (radians) and stand there, alive"""
    base = V3(base); f = lambda x: base + V3(start) * (1 - cruise((x - t0) / dur)); d, v, h = travel(f, t, t0); k = sm((t - t0 - dur * .72) / (dur * .45)); go_h = atan2(-start[1], -start[0]); turn = (face - go_h + pi) % (2 * pi) - pi
    if t < t0 + dur: go(R, f, t, t0, z=base.z, face=go_h + turn * k, **kw)
    else: stay(R, t, base, **kw); R.root.rotation_euler.z = go_h + turn * k
def render(t, out, W, spp, thr, pose):
    pose(t); cfg(W, spp, thr); c = bpy.context.scene.cycles; c.use_fast_gi = False; c.diffuse_bounces = max(2, c.diffuse_bounces); c.max_bounces = c.diffuse_bounces + 3; c.transparent_max_bounces = 24
    bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)
def run(name, build, pose, film, cams):
    """build | still <dir> <width> <samples> t… | seq <dir> <width> <samples> <first> <last> <step>     (seq skips the frames that exist: cut it and launch it again at will)"""
    a = sys.argv[1:]; f = '%s/%s.blend' % (CACHE, name)
    if a[0] == 'build': build(); bpy.ops.wm.save_as_mainfile(filepath=f, compress=False); print('BUILD', sum(len(m.polygons) for m in bpy.data.meshes)); return
    bpy.ops.wm.open_mainfile(filepath=f); forget(); MATS.clear(); cut_sets(cams); out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True); thr = int(os.environ.get('THR', 0))
    if a[0] == 'still': [render(float(t), '%s/%s.png' % (out, t), W, spp, thr, pose) for t in a[4:]]
    else:
        for k in range(int(a[4]), min(int(a[5]), film.frames), int(a[6])):
            g = '%s/%04d.png' % (out, k)
            if not os.path.exists(g): render(k / 30, g, W, spp, thr, pose)
