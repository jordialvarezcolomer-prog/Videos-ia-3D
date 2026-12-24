"""Blocky game-avatar characters (original designs): jointed rig, painted faces and clothes, procedural motion.
Faces -Y. Standing height ≈ 2.55 (plus hair/hat). Pose values are semantic: fwd/out/bend are positive forward,
away from the body and flexing."""
import math, random
from PIL import Image, ImageDraw, ImageFilter
from core import *
import core

# ───────────── painted faces ─────────────
FW, FH = 640, 560          # face canvas (maps to 0.60 x 0.525 on the head)
INK = (28, 18, 14, 255)


def _canvas():
    return Image.new('RGBA', (FW, FH), (0, 0, 0, 0))


def _down(im):
    return im.resize((FW // 2, FH // 2), Image.LANCZOS)


def _arc(d, box, a0, a1, w, fill=INK):
    d.arc(box, a0, a1, fill=fill, width=w)
    cx, cy, rx, ry = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2, (box[2] - box[0]) / 2 - w / 2, (box[3] - box[1]) / 2 - w / 2
    for a in (a0, a1):
        x, y = cx + rx * math.cos(math.radians(a)), cy + ry * math.sin(math.radians(a))
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=fill)


def _line(d, pts, w, fill=INK):
    d.line(pts, fill=fill, width=w, joint='curve')
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=fill)


def eyes_art(kind, brow_col, look=0, female=False):
    im = _canvas()
    d = ImageDraw.Draw(im)
    for s in (-1, 1):
        cx, cy = 320 + s * 130, 250
        bx = (cx - 62, cx + 62)
        if kind in ('open', 'angry', 'sad'):
            d.ellipse((cx - 43 + look, cy - 58, cx + 43 + look, cy + 58), fill=INK)
            d.ellipse((cx - 16 + look + 8, cy - 38, cx + 18 + look + 8, cy - 4), fill=(255, 255, 255, 255))
            d.ellipse((cx - 20 + look, cy + 18, cx - 4 + look, cy + 34), fill=(255, 255, 255, 220))
        elif kind == 'wide':
            d.ellipse((cx - 62, cy - 72, cx + 62, cy + 72), fill=(255, 255, 255, 255), outline=INK, width=12)
            d.ellipse((cx - 24 + look, cy - 28, cx + 24 + look, cy + 28), fill=INK)
            d.ellipse((cx + look, cy - 18, cx + 14 + look, cy - 4), fill=(255, 255, 255, 255))
        elif kind == 'blink':
            _arc(d, (cx - 42, cy - 40, cx + 42, cy + 20), 25, 155, 16)
        elif kind == 'happy':
            _arc(d, (cx - 46, cy - 24, cx + 46, cy + 52), 200, 340, 18)
        if female and kind in ('open', 'wide', 'blink'):
            top = cy - (48 if kind == 'open' else 72 if kind == 'wide' else -6)
            for k in (0, 1):
                _line(d, [(cx + s * (28 + k * 10), top + 14 + k * 20), (cx + s * (56 + k * 8), top - 4 + k * 22)], 10)
        # brows: positive slope = inner end raised
        inner, outer = (cx - s * 50, cx + s * 55)
        yi, yo = {'open': (150, 150), 'blink': (152, 152), 'happy': (140, 144), 'wide': (100, 128),
                  'angry': (188, 132), 'sad': (128, 172)}[kind]
        _line(d, [(inner, yi), (cx, (yi + yo) / 2 - 12), (outer, yo)], 22, brow_col)
    return _down(im)


def mouth_art(kind):
    im = _canvas()
    d = ImageDraw.Draw(im)
    cx, cy = 320, 410
    red, tongue, white = (110, 22, 24, 255), (222, 92, 96, 255), (255, 255, 255, 255)
    if kind == 'smile':
        _arc(d, (cx - 78, cy - 100, cx + 78, cy + 30), 35, 145, 16)
    elif kind == 'flat':
        _line(d, [(cx - 45, cy), (cx + 45, cy)], 15)
    elif kind == 'frown':
        _arc(d, (cx - 62, cy - 10, cx + 62, cy + 90), 220, 320, 15)
    elif kind == 'wavy':
        _line(d, [(cx - 84, cy + 8), (cx - 50, cy - 16), (cx - 16, cy + 10), (cx + 18, cy - 16), (cx + 52, cy + 10), (cx + 82, cy - 10)], 15)
    elif kind in ('o', 'talk1', 'talk2'):
        rx, ry = {'o': (42, 56), 'talk1': (46, 24), 'talk2': (38, 40)}[kind]
        d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=red, outline=INK, width=10)
        d.ellipse((cx - rx * .6, cy + ry * .15, cx + rx * .6, cy + ry * .85), fill=tongue)
    elif kind == 'laugh':
        d.chord((cx - 105, cy - 110, cx + 105, cy + 80), 0, 180, fill=red, outline=INK, width=12)
        d.rounded_rectangle((cx - 82, cy - 16, cx + 82, cy + 10), 10, fill=white)
        d.ellipse((cx - 52, cy + 34, cx + 52, cy + 74), fill=tongue)
    return _down(im)


def blush_art():
    im = Image.new('RGBA', (FW // 2, FH // 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for s in (-1, 1):
        x, y = 160 + s * 100, 175
        d.ellipse((x - 26, y - 14, x + 26, y + 14), fill=(235, 80, 70, 120))
    return im.filter(ImageFilter.GaussianBlur(7))


def wrinkle_art():
    im = _canvas()
    d = ImageDraw.Draw(im)
    for s in (-1, 1):
        cx = 320 + s * 130
        for k, y in enumerate((322, 340)):
            _arc(d, (cx - 40 + k * 8, y - 30, cx + 40 - k * 8, y), 40, 140, 6, (90, 45, 30, 170))
        _line(d, [(320 + s * 80, 350), (320 + s * 112, 440)], 6, (90, 45, 30, 150))
    _line(d, [(250, 70), (390, 70)], 6, (90, 45, 30, 130))
    return _down(im)


def card(name, art):
    key = 'art_' + name
    if key not in core.CACHE:
        core.CACHE[key] = pil_image(key, art() if callable(art) else art)
    return core.CACHE[key]


# ───────────── clothes ─────────────
def cloth_art(look, L):
    """front of the torso, 512x512"""
    base = tuple(int(c * 255) for c in rgb(L['shirt']))
    acc = tuple(int(c * 255) for c in rgb(L['accent']))
    im = Image.new('RGBA', (1024, 1024), base + (255,))
    d = ImageDraw.Draw(im)
    dark = tuple(int(c * .72) for c in base) + (255,)
    style = L['outfit']
    skin = tuple(int(c * 255) for c in rgb(L['skin'])) + (255,)
    if style in ('embroidered', 'blouse', 'dress'):
        d.polygon([(390, 0), (512, 190), (634, 0)], fill=skin)
        _line(d, [(370, 0), (512, 214), (654, 0)], 26, dark)
        for side in (170, 854):
            pts = [(side - 130 + i * 32, 330 + (28 if i % 2 else 0)) for i in range(9)]
            d.line(pts, fill=acc + (255,), width=18)
            for k in range(3):
                x, y = side - 90 + k * 90, 430
                for a in range(5):
                    px, py = x + 24 * math.cos(a * 1.2566), y + 24 * math.sin(a * 1.2566)
                    d.ellipse((px - 15, py - 15, px + 15, py + 15), fill=acc + (255,))
                d.ellipse((x - 10, y - 10, x + 10, y + 10), fill=(250, 210, 60, 255))
        for y in range(300, 900, 130):
            d.ellipse((492, y, 532, y + 40), fill=(235, 232, 225, 255), outline=dark, width=6)
        d.rectangle((0, 935, 1024, 1024), fill=tuple(int(c * 255) for c in rgb(L['legs'])) + (255,))
        d.rectangle((0, 918, 1024, 950), fill=acc + (255,))
    else:  # shirt with pockets and buttons
        d.polygon([(380, 0), (512, 150), (644, 0)], fill=skin)
        for x0, x1 in ((380, 512), (644, 512)):
            d.polygon([(x0, 0), (x1, 150), (x0 + (-50 if x0 < 512 else 50), 130)], fill=dark)
        _line(d, [(512, 150), (512, 1024)], 12, dark)
        for y in range(230, 900, 135):
            d.ellipse((488, y, 536, y + 48), fill=acc + (255,), outline=(40, 24, 10, 255), width=7)
        for x in (110, 640):
            d.rounded_rectangle((x, 330, x + 274, 610), 26, outline=dark, width=14)
            d.rectangle((x, 392, x + 274, 408), fill=dark)
        d.rectangle((0, 900, 1024, 960), fill=(60, 34, 18, 255))
        d.rounded_rectangle((470, 892, 554, 968), 14, outline=(230, 190, 80, 255), width=16)
    return im.resize((512, 512), Image.LANCZOS)


LOOKS = {
    'girl': dict(skin='#f0a868', hair='#4a2410', shirt='#fbf3e2', legs='#c92a20', shoes='#8a4a20', accent='#d81f26', hairstyle='tails', outfit='embroidered', female=True),
    'gran': dict(skin='#d99462', hair='#d9d9de', shirt='#6d3fa8', legs='#43276a', shoes='#33221a', accent='#f0b429', hairstyle='bun', outfit='dress', female=True, old=True),
    'teacher': dict(skin='#e8a272', hair='#1d1512', shirt='#f7f6f0', legs='#0f8f86', shoes='#5a3418', accent='#d6336c', hairstyle='bun', outfit='blouse', female=True, glasses=True, flower=True),
    'boy': dict(skin='#e09a5c', hair='#1c120c', shirt='#2f6fb5', legs='#5c3a22', shoes='#3a2414', accent='#e8a13a', hairstyle='short', outfit='shirt', hat='#e9cf8a'),
    'kid1': dict(skin='#a5663a', hair='#140d09', shirt='#f4f1e8', legs='#27407a', shoes='#4a2c14', accent='#2866c4', hairstyle='short', outfit='embroidered'),
    'kid2': dict(skin='#f2b27c', hair='#8a3d16', shirt='#f2c14e', legs='#b5362a', shoes='#5a3418', accent='#c2255c', hairstyle='tails', outfit='embroidered', female=True),
    'crone': dict(skin='#a9806a', hair='#c9c9c4', shirt='#24232b', legs='#141318', shoes='#140d0b', accent='#7a1f1f', hairstyle='hood', outfit='shirt', old=True),
    'man': dict(skin='#c9804c', hair='#2a1a0e', shirt='#8a6a44', legs='#3a2a1c', shoes='#241408', accent='#e0b050', hairstyle='short', outfit='shirt', hat='#efe4c8'),
}

EXPR = {  # eyes, mouth
    'smile': ('open', 'smile'), 'neutral': ('open', 'flat'), 'happy': ('happy', 'smile'), 'laugh': ('happy', 'laugh'),
    'surprise': ('wide', 'o'), 'fear': ('wide', 'wavy'), 'angry': ('angry', 'frown'), 'sad': ('sad', 'frown'),
    'quiet': ('open', 'flat'), 'blink': ('blink', 'flat'), 'worried': ('sad', 'flat'), 'sly': ('angry', 'smile'),
}


class Avatar:
    def __init__(self, look, pos=(0, 0, 0), rot=0.0, scale=1.0, seed=None):
        L = self.L = LOOKS[look]
        self.look = look
        self.phase = random.random() * 7 if seed is None else seed
        skin = C(L['skin'], .55)
        shirt = C(L['shirt'], .8)
        legs = C(L['legs'], .8)
        shoes = C(L['shoes'], .5)
        acc = C(L['accent'], .6)
        cloth = mat('cloth_' + look, rough=.8, tex=card('cloth_' + look, lambda: cloth_art(look, L)), coords='uv')
        self.j = {}

        def J(name, loc):
            self.j[name] = empty(loc, name=name)
            return group(self.j[name])

        self.root = live(empty((pos[0], pos[1], pos[2] if len(pos) > 2 else 0), (0, 0, rot)))
        self.root.scale = (scale,) * 3
        with group(self.root), J('hips', (0, 0, .97)):
            box((.95, .48, .16), (0, 0, .02), legs, bevel=.04)
            for s, n in ((-1, 'l'), (1, 'r')):
                with J('h' + n, (s * .24, 0, 0)):
                    box((.465, .475, .52), (0, 0, -.24), legs, bevel=.045)
                    with J('k' + n, (0, 0, -.49)):
                        box((.455, .46, .36), (0, 0, -.16), legs, bevel=.04)
                        box((.47, .55, .17), (0, -.035, -.40), shoes, bevel=.06)
                        box((.47, .55, .03), (0, -.035, -.468), C('#8a6a48', .8), bevel=.01)
                        box((.17, .012, .026), (0, -.313, -.375), C('#f5ead2', .6), bevel=.003)
            with J('waist', (0, 0, .08)):
                box((.96, .48, .90), (0, 0, .45), shirt, bevel=.07)
                plane(.86, .84, (0, -.2425, .45), cloth)
                if L['outfit'] == 'embroidered' and look in ('girl', 'boy'):  # neckerchief
                    mesh([(-.25, -.262, .90), (.25, -.262, .90), (0, -.28, .60)], [(0, 2, 1)], acc)
                    ico(.085, (0, -.28, .86), acc, 2, (1.2, .8, .85), smooth_=True)
                if L['outfit'] == 'dress':
                    self._skirt(legs, acc)
                for s, n in ((-1, 'l'), (1, 'r')):
                    with J('s' + n, (s * .715, 0, .74)):
                        box((.455, .475, .55), (0, 0, -.135), shirt, bevel=.06)
                        box((.465, .485, .045), (0, 0, -.385), acc, bevel=.008)
                        with J('e' + n, (0, 0, -.40)):
                            box((.43, .45, .42), (0, 0, -.17), skin, bevel=.05)
                            box((.44, .46, .17), (0, 0, -.46), skin, bevel=.075)
                            self.j['hand' + n] = empty((0, 0, -.50), name='hand')
                with J('neck', (0, 0, .91)):
                    box((.30, .28, .08), (0, 0, .02), skin, bevel=.03)
                    self._head(L, skin, acc)
        self.expr = None
        self.face('smile')

    def _skirt(self, legs, acc):
        v, f = [], []
        for i, (w, d, z) in enumerate(((.50, .26, .04), (.66, .42, -.62))):
            v += [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)]
        f = [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        mesh(v, f, legs)
        box((1.34, .86, .05), (0, 0, -.57), acc, bevel=.01)

    def _head(self, L, skin, acc):
        hair = C(L['hair'], .38, spec=.5)
        box((.70, .62, .60), (0, 0, .36), skin, bevel=.15, seg_=4)
        m_eyes = mat(f'eyes_{id(self)}', rough=.6, tex=card('blank', _canvas), coords='uv', alpha=True, spec=0)
        m_mouth = mat(f'mouth_{id(self)}', rough=.6, tex=card('blank', _canvas), coords='uv', alpha=True, spec=0)
        self.m_eyes, self.m_mouth = m_eyes, m_mouth
        plane(.60, .525, (0, -.3125, .35), m_eyes)
        plane(.60, .525, (0, -.314, .35), m_mouth)
        if L.get('female') or self.look in ('boy', 'kid1'):
            plane(.60, .525, (0, -.3118, .35), mat('blush', rough=.7, tex=card('blush', blush_art), coords='uv', alpha=True, spec=0))
        if L.get('old'):
            plane(.60, .525, (0, -.3121, .35), mat('wrinkle', rough=.7, tex=card('wrinkle', wrinkle_art), coords='uv', alpha=True, spec=0))
        for s in (-1, 1):
            box((.06, .16, .18), (s * .37, .02, .33), skin, bevel=.03)
        st = L['hairstyle']
        if st != 'hood':
            box((.76, .68, .17), (0, .02, .68), hair, bevel=.075, seg_=3)
            box((.76, .16, .50), (0, .28, .45), hair, bevel=.07, seg_=3)
            for s in (-1, 1):
                box((.07, .42, .30), (s * .355, .12, .54), hair, bevel=.03)
            for i in range(7):
                x = -.30 + i * .10
                box((.135, .13, .14 + (.025 if i % 2 else 0)), (x, -.265, .665 - (.012 if i % 2 else 0)), hair,
                    (.12, (i - 3) * .09, 0), bevel=.055, seg_=3)
        if st == 'tails':
            for s in (-1, 1):
                t = empty((s * .40, .12, .55), name='tail')
                self.j['tail' + ('l' if s < 0 else 'r')] = t
                with group(t):
                    tube([(0, 0, 0), (s * .17, 0, -.14), (s * .15, -.01, -.40), (s * .20, -.02, -.54)], [.09, .15, .10, .02], hair)
                    ico(.085, (0, 0, 0), acc, 2, smooth_=True)
        elif st == 'bun':
            ico(.20, (0, .14, .84), hair, 3, (1, 1, .85), smooth_=True)
            cyl((0, .14, .76), (0, .14, .80), .15, .15, acc, 14)
        elif st == 'short':
            for i in range(10):
                box((.13, .13, .12), (random.uniform(-.27, .27), random.uniform(-.16, .24), .77), hair,
                    (random.uniform(-.4, .4), random.uniform(-.4, .4), random.uniform(-.6, .6)), bevel=.045)
        elif st == 'hood':
            cape = C(L['shirt'], .9)
            box((.86, .72, .16), (0, .06, .72), cape, bevel=.075, seg_=3)
            box((.86, .16, .78), (0, .34, .36), cape, bevel=.07)
            for s in (-1, 1):
                box((.12, .66, .76), (s * .40, .08, .34), cape, bevel=.05)
                tube([(s * .30, -.30, .64), (s * .33, -.34, .35), (s * .28, -.33, .06)], [.035, .045, .012], C(L['hair'], .7))
            box((.60, .05, .08), (0, -.31, .66), C(L['hair'], .7), bevel=.02)
        if L.get('flower'):
            for a in range(5):
                ico(.06, (.34 + math.cos(a * 1.257) * .065, -.22, .72 + math.sin(a * 1.257) * .065), C('#ff5d8f', .5), 2, (1, .5, 1))
            ico(.035, (.34, -.265, .72), C('#ffd43b', .5), 2)
        if L.get('glasses'):
            rim = C('#20140e', .3)
            for s in (-1, 1):
                pts = [(s * .122 + math.cos(k / 12 * TAU) * .088, -.335, .37 + math.sin(k / 12 * TAU) * .082) for k in range(13)]
                tube(pts, .010, rim, 1)
            tube([(-.035, -.338, .39), (0, -.345, .40), (.035, -.338, .39)], .008, rim, 1)
        if L.get('hat'):
            straw = mat('straw' + L['hat'], L['hat'], .8, tex=tex_noise('strawt' + L['hat'], L['hat'], '#b89658', cells=24, size=256), tile=2.0)
            cyl((0, .02, .755), (0, .02, .79), .72, .72, straw, 28)
            cyl((0, .02, .79), (0, .02, 1.07), .37, .30, straw, 24)
            cyl((0, .02, .82), (0, .02, .89), .374, .362, C('#5a2e14', .6), 24, cap=False)

    # ───────────── acting ─────────────
    def face(self, expr, talk=None, look=0.0):
        """expr from EXPR; talk: seconds → animated mouth; look: -1..1 eye direction"""
        e, m = EXPR[expr]
        if talk is not None:
            m = ('talk1', m if m in ('smile', 'flat') else 'flat', 'talk2', 'talk1')[int(talk * 9) % 4]
        L = self.L
        col = tuple(int(c * 140) for c in rgb(L['hair'])) + (255,) if self.look not in ('gran', 'crone') else (105, 90, 85, 255)
        ek = f"eyes_{e}_{col[0]}_{int(look * 2)}_{int(bool(L.get('female')))}"
        self.m_eyes.node_tree.nodes['TEX'].image = card(ek, lambda: eyes_art(e, col, int(look * 2) * 9, L.get('female')))
        self.m_mouth.node_tree.nodes['TEX'].image = card('mouth_' + m, lambda: mouth_art(m))

    def act(self, expr, t, talk=None, look=0.0):
        """face with natural blinking"""
        cycle = (t + self.phase) % 3.4
        if cycle < .12 and EXPR[expr][0] in ('open', 'wide', 'sad'):
            e, m = EXPR[expr]
            self.face(expr, talk, look)
            L = self.L
            col = tuple(int(c * 140) for c in rgb(L['hair'])) + (255,) if self.look not in ('gran', 'crone') else (105, 90, 85, 255)
            self.m_eyes.node_tree.nodes['TEX'].image = card(f"eyes_blink_{col[0]}_0_{int(bool(L.get('female')))}",
                                                            lambda: eyes_art('blink', col, 0, L.get('female')))
        else:
            self.face(expr, talk, look)

    def pose(self, *layers, t=0.0):
        """sum of pose dicts + breathing. keys: hips(x,y,z offset), waist/neck(x,y,z), sl/sr(fwd,out,twist),
        el/er(bend), hl/hr(fwd,out), kl/kr(bend)"""
        p = {}
        for layer in (idle(t + self.phase), *layers):
            for k, v in layer.items():
                if isinstance(v, (tuple, list)):
                    old = p.get(k, (0,) * len(v))
                    p[k] = tuple(a + b for a, b in zip(old, v))
                else:
                    p[k] = p.get(k, 0) + v
        j = self.j
        h = p.get('hips', (0, 0, 0))
        j['hips'].location = (h[0], h[1], .97 + h[2])
        j['waist'].rotation_euler = p.get('waist', (0, 0, 0))
        j['neck'].rotation_euler = p.get('neck', (0, 0, 0))
        for n, sign in (('l', 1), ('r', -1)):
            fwd, out, tw = (tuple(p.get('s' + n, (0, 0, 0))) + (0, 0))[:3]
            j['s' + n].rotation_euler = (-fwd, sign * out, sign * tw)
            j['e' + n].rotation_euler = (-max(0, p.get('e' + n, 0)), 0, 0)
            f, o = (tuple(p.get('h' + n, (0, 0))) + (0,))[:2]
            j['h' + n].rotation_euler = (-f, sign * o, 0)
            j['k' + n].rotation_euler = (max(0, p.get('k' + n, 0)), 0, 0)
            if 'tail' + n in j:
                sw = p.get('tail', 0)
                j['tail' + n].rotation_euler = (sw * .5, sign * abs(sw) * .9 + math.sin(t * 2.1 + self.phase) * .03, 0)

    def put(self, x, y, z=0.0, rot=None):
        self.root.location = (x, y, z)
        if rot is not None:
            self.root.rotation_euler.z = rot


# ───────────── motion library ─────────────
def idle(t):
    b = math.sin(t * 2.3)
    return {'waist': (.012 * b, .008 * math.sin(t * .9), 0), 'neck': (-.008 * b, .02 * math.sin(t * .7 + 1), .03 * math.sin(t * .5)),
            'sl': (0, .055 + .018 * b, 0), 'sr': (0, .055 + .018 * b, 0), 'el': .10 + .03 * b, 'er': .10 + .03 * b}


STEP = 1.55   # ground covered by one walk cycle (both feet) at scale 1
RUN = 2.9


def walk(dist, amp=1.0):
    """pose for a walk; drive with the distance travelled so feet do not slide"""
    p = dist / STEP * TAU
    s, c = math.sin(p), math.cos(p)
    return {'hips': (0, 0, (abs(c) - .7) * .10 * amp), 'waist': (.05 * amp, .035 * s * amp, .10 * s * amp),
            'neck': (-.03 * amp, -.02 * s, -.08 * s * amp),
            'hl': (.52 * s * amp, 0), 'hr': (-.52 * s * amp, 0),
            'kl': (.08 + .85 * max(0, c) ** 1.4) * amp, 'kr': (.08 + .85 * max(0, -c) ** 1.4) * amp,
            'sl': (-.55 * s * amp, 0, 0), 'sr': (.55 * s * amp, 0, 0),
            'el': (.30 + .30 * max(0, -s)) * amp, 'er': (.30 + .30 * max(0, s)) * amp, 'tail': .18 * math.sin(2 * p)}


def run(dist, amp=1.0):
    p = dist / RUN * TAU
    s, c = math.sin(p), math.cos(p)
    return {'hips': (0, 0, (abs(s) * .24 - .10) * amp), 'waist': (.30 * amp, .06 * s, .18 * s * amp),
            'neck': (-.24 * amp, 0, -.14 * s * amp),
            'hl': ((.20 + .85 * s) * amp, 0), 'hr': ((.20 - .85 * s) * amp, 0),
            'kl': (.25 + 1.45 * max(0, c)) * amp, 'kr': (.25 + 1.45 * max(0, -c)) * amp,
            'sl': (-1.05 * s * amp, .14, 0), 'sr': (1.05 * s * amp, .14, 0),
            'el': 1.35 * amp, 'er': 1.35 * amp, 'tail': .55 + .25 * math.sin(2 * p)}


def scale_pose(pose, k):
    return {n: tuple(x * k for x in v) if isinstance(v, (tuple, list)) else v * k for n, v in pose.items()}


SIT = {'hips': (0, 0, -.42), 'hl': (1.52, .06), 'hr': (1.52, .06), 'kl': 1.5, 'kr': 1.5}
POINT_L = {'sl': (1.5, .18, 0), 'el': -.1}
POINT_R = {'sr': (1.5, .18, 0), 'er': -.1}
RAISE_R = {'sr': (.25, 2.55, 0), 'er': .15}
RAISE_L = {'sl': (.25, 2.55, 0), 'el': .15}
COWER = {'waist': (.20, 0, 0), 'neck': (-.10, 0, 0), 'sl': (.55, .12, .5), 'sr': (.55, .12, .5), 'el': 1.9, 'er': 1.9,
         'kl': .18, 'kr': .18, 'hl': (.09, 0), 'hr': (.09, 0), 'hips': (0, 0, -.05)}
# both hands in front of the mouth
HUSH = {'sl': (1.80, .50, .52), 'sr': (1.80, .50, .52), 'el': .61, 'er': .61, 'neck': (.06, 0, 0)}
HANDS_UP = {'sl': (.89, .46, .58), 'sr': (.89, .46, .58), 'el': 1.45, 'er': 1.45}   # fists under the chin
