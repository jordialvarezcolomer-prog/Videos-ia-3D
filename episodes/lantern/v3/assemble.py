"""frames + soundtrack + word-by-word captions + soft bloom  ->  renders/big_mouth_v3.mp4"""
import glob, json, math, os, subprocess, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '../../..')
SRC = os.path.join(ROOT, 'renders/bigmouth3_frames')
OUT = os.path.join(ROOT, 'renders/bigmouth3_final_frames')
HOOK = os.path.join(ROOT, 'renders/hook')
SCARES = json.load(open(os.path.join(HERE, 'audio/scares.json')))
FONT = next(f for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(f))
CAPS = json.load(open(os.path.join(HERE, 'audio/captions.json')))


def word_at(t):
    for i, (w, s, e) in enumerate(CAPS):
        nxt = CAPS[i + 1][1] if i + 1 < len(CAPS) else e + .5
        if s <= t < min(nxt, e + .45):
            return w.strip('.,…!?"').strip(), t - s
    return None, 0


def vignette(W, H, strength):
    y, x = np.mgrid[0:H // 8, 0:W // 8].astype(np.float32)
    r = np.sqrt(((x / (W // 8) - .5) * 1.7) ** 2 + ((y / (H // 8) - .5) * 1.5) ** 2)
    v = 1 - strength * np.clip((r - .42) / .75, 0, 1) ** 1.3
    return Image.fromarray((v * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR).convert('RGB')


def shaken(im, t):
    """zoom-jolt with a red/blue split on roars and slams"""
    for at in SCARES['shake']:
        age = t - at
        if 0 <= age < .6:
            k = (1 - age / .6) ** 2
            W, H = im.size
            z = 1 + .07 * k
            dx, dy = int(26 * k * math.sin(age * 91)), int(30 * k * math.cos(age * 73))
            big = im.resize((int(W * z), int(H * z)), Image.BILINEAR)
            x0, y0 = (big.width - W) // 2, (big.height - H) // 2
            im = big.crop((x0 + dx, y0 + dy, x0 + dx + W, y0 + dy + H))
            r, g, b = im.split()
            off = int(9 * k)
            im = Image.merge('RGB', (ImageChops.offset(r, off, 0), g, ImageChops.offset(b, -off, 0)))
    return im


def flash(im, t, face):
    """three frames of the open mouth, gone before you are sure you saw it"""
    for at in SCARES['flash']:
        if at <= t < at + .1:
            f = Image.open(face).convert('L').resize(im.size)
            f = ImageEnhance.Contrast(f).enhance(1.9)
            red = Image.merge('RGB', (f, f.point(lambda v: v * 22 // 100), f.point(lambda v: v * 18 // 100)))
            return Image.blend(im, red, .88)
    return im


def frame(job):
    n, path, face = job
    im = Image.open(path).convert('RGB')
    W, H = im.size
    t = n / 30
    # bloom from the bright parts only
    small = im.resize((W // 4, H // 4))
    hi = small.point(lambda v: max(0, v - 175) * 2)
    glow = hi.filter(ImageFilter.GaussianBlur(9)).resize((W, H), Image.BILINEAR)
    im = ImageChops.screen(im, glow.point(lambda v: v * 45 // 100))
    im = ImageEnhance.Color(im).enhance(1.07)
    im = ImageEnhance.Contrast(im).enhance(1.09)
    im = ImageEnhance.Brightness(im).enhance(.95)
    im = ImageChops.multiply(im, vignette(W, H, .5 if t < 5.3 or t > 57 else .36))
    im = shaken(flash(im, t, face), t)
    word, age = word_at(n / 30)
    if word:
        pop = 1.0 + .16 * max(0, 1 - age / .12)
        font = ImageFont.truetype(FONT, int(W * .085 * pop))
        d = ImageDraw.Draw(im)
        d.text((W / 2, H * .72), word, font=font, fill=(236, 255, 40), stroke_width=int(W * .011), stroke_fill=(10, 10, 10), anchor='mm')
    im.save(os.path.join(OUT, '%05d.jpg' % n), quality=95)


if __name__ == '__main__':
    frames = sorted(f for f in glob.glob(SRC + '/*.jpg') if 'part' not in f)
    hook = sorted(glob.glob(HOOK + '/00_hook_*.jpg'))
    hook = [f for f in hook if 'part' not in f]
    assert len(hook) == 159, f'hook frames: {len(hook)}'
    face = [f for f in frames if '_lunge_' in f][38]
    frames = hook + frames[len(hook):]          # the cold open replaces the two walking shots
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(frame, [(n, p, face) for n, p in enumerate(frames)], chunksize=8))
    mp4 = os.path.join(ROOT, sys.argv[2] if len(sys.argv) > 2 else 'renders/big_mouth_v6.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', OUT + '/%05d.jpg', '-i', os.path.join(HERE, 'audio/mix.wav'),
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', sys.argv[1] if len(sys.argv) > 1 else '22', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', mp4], check=True)
    print(len(frames), 'frames ->', mp4)
