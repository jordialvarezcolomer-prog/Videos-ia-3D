"""frames + soundtrack + word-by-word captions + soft bloom  ->  renders/big_mouth_v3.mp4"""
import glob, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '../../..')
SRC = os.path.join(ROOT, 'renders/bigmouth3_frames')
OUT = os.path.join(ROOT, 'renders/bigmouth3_final_frames')
FONT = next(f for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(f))
CAPS = json.load(open(os.path.join(HERE, 'audio/captions.json')))


def word_at(t):
    for i, (w, s, e) in enumerate(CAPS):
        nxt = CAPS[i + 1][1] if i + 1 < len(CAPS) else e + .5
        if s <= t < min(nxt, e + .45):
            return w.strip('.,…!?"').strip(), t - s
    return None, 0


def frame(job):
    n, path = job
    im = Image.open(path).convert('RGB')
    W, H = im.size
    # bloom from the bright parts only
    small = im.resize((W // 4, H // 4))
    hi = small.point(lambda v: max(0, v - 175) * 2)
    glow = hi.filter(ImageFilter.GaussianBlur(9)).resize((W, H), Image.BILINEAR)
    im = ImageChops.screen(im, glow.point(lambda v: v * 45 // 100))
    im = ImageEnhance.Color(im).enhance(1.07)
    im = ImageEnhance.Contrast(im).enhance(1.04)
    word, age = word_at(n / 30)
    if word:
        pop = 1.0 + .16 * max(0, 1 - age / .12)
        font = ImageFont.truetype(FONT, int(W * .085 * pop))
        d = ImageDraw.Draw(im)
        d.text((W / 2, H * .72), word, font=font, fill=(236, 255, 40), stroke_width=int(W * .011), stroke_fill=(10, 10, 10), anchor='mm')
    im.save(os.path.join(OUT, '%05d.jpg' % n), quality=95)


if __name__ == '__main__':
    frames = sorted(f for f in glob.glob(SRC + '/*.jpg') if 'part' not in f)
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(frame, enumerate(frames), chunksize=8))
    mp4 = os.path.join(ROOT, sys.argv[2] if len(sys.argv) > 2 else 'renders/big_mouth_v4.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', OUT + '/%05d.jpg', '-i', os.path.join(HERE, 'audio/mix.wav'),
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', sys.argv[1] if len(sys.argv) > 1 else '22', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', mp4], check=True)
    print(len(frames), 'frames ->', mp4)
