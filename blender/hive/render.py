"""usage: python render.py build | python render.py still <out> <W> <spp> t1 t2 … | python render.py seq <out> <W> <spp> <first> <last> <step>"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shots import *
CACHE = os.environ.get('HIVE_CACHE', '/tmp/hive_cache'); os.makedirs(CACHE, exist_ok=True)
def cfg(W, spp, thr=0):
    S = bpy.context.scene; S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = float(os.environ.get('ADAPT', .03)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.diffuse_bounces = int(os.environ.get('DIFF', 1)); c.max_bounces = c.diffuse_bounces + 3; c.glossy_bounces = 2; c.transparent_max_bounces = 12; c.transmission_bounces = 0; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 12
    c.use_fast_gi = True; c.fast_gi_method = 'ADD'; S.render.use_persistent_data = True
    if S.world: S.world.light_settings.distance = 9; S.world.light_settings.ao_factor = .75
    S.render.resolution_x = W; S.render.resolution_y = W * 16 // 9; S.render.resolution_percentage = 100; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.render.image_settings.file_format = 'PNG'
    if thr: S.render.threads_mode = 'FIXED'; S.render.threads = thr
def frame(t, out, W, spp, thr=0):
    pose(t); cfg(W, spp, thr); bpy.context.scene.render.filepath = out; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', out, round(time.time() - t0, 1), flush=True)
if __name__ == '__main__':
    import shots; shots.MAGIC = True; a = sys.argv[1:]
    if a[0] == 'build': t0 = time.time(); setup(); bpy.ops.wm.save_as_mainfile(filepath=CACHE + '/hive.blend', compress=False); print('BUILD', round(time.time() - t0, 1), sum(len(m.polygons) for m in bpy.data.meshes))
    else:
        bpy.ops.wm.open_mainfile(filepath=CACHE + '/hive.blend'); out, W, spp = a[1], int(a[2]), int(a[3]); os.makedirs(out, exist_ok=True)
        if a[0] == 'still': [frame(float(t), f'{out}/{t}.png', W, spp) for t in a[4:]]
        else:
            for k in range(int(a[4]), int(a[5]), int(a[6])):
                f = f'{out}/{k:04d}.png'
                if not os.path.exists(f): frame(k / 30, f, W, spp, int(os.environ.get('THR', 0)))
