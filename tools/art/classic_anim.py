"""Animation frames for the CLASSIC characters (Pillow). Same art scale as classic_pass2.py.

The still sprites are recorded as lists of polygons, then replayed with new legs, arms,
bob and tail so every frame keeps the original head, torso, palette and centre line.
"""
import json
from math import acos, atan2, cos, hypot, radians, sin

from PIL import Image, ImageDraw

import classic_chars as cc
import classic_pass2 as cp
from classic_chars import ART, OUT, PALETTE

ANIM = OUT / 'anim'
OX = 24  # room on the left for the back foot
INDEX = {'frames': {}, 'single': [], 'size': {}}
SHEET = []
INK = '2a2a30'


class Rec:
    """Stands in for Sprite: remembers the drawing calls instead of painting."""
    def __init__(self, height, scale=1):
        self.h, self.scale, self.calls = round(height * scale), scale, []
        self.ys = (self.h - 1) / (height - 1)

    def poly(self, color, *points):
        self.calls.append((color, [(x * self.scale, y * self.ys) for x, y in points]))

    def box(self, color, x, y, right, bottom):
        self.poly(color, (x, y), (right, y), (right, bottom), (x, bottom))

    def finish(self):
        return self


def record(fn, *args):
    keep = cc.Sprite, cp.Sprite
    cc.Sprite = cp.Sprite = Rec
    try:
        return fn(*args)
    finally:
        cc.Sprite, cp.Sprite = keep


def turn(points, pivot, degrees):
    """Positive swings a hanging arm backwards (left)."""
    a, (px, py) = radians(degrees), pivot
    return [(px + cos(a) * (x - px) - sin(a) * (y - py), py + sin(a) * (x - px) + cos(a) * (y - py)) for x, y in points]


class Frame:
    def __init__(self, height, top=0):
        self.top, self.h = top, height + top
        self.image = Image.new('RGBA', (200, self.h))
        self.draw = ImageDraw.Draw(self.image)

    def pt(self, x, y):
        return round(x + OX), round(y + self.top)

    def poly(self, color, points):
        assert '#' + color in PALETTE, color
        self.draw.polygon([self.pt(x, y) for x, y in points], fill='#' + color)

    def box(self, color, x, y, r, b):
        assert '#' + color in PALETTE, color
        self.draw.rectangle((*self.pt(x, y), *self.pt(r, b)), fill='#' + color)

    def play(self, calls, dx=0, dy=0, pivot=None, deg=0):
        for color, pts in calls:
            if deg:
                pts = turn(pts, pivot, deg)
            self.poly(color, [(x + dx, y + dy) for x, y in pts])

    def limb(self, color, points, width):
        assert '#' + color in PALETTE, color
        pts = [self.pt(x, y) for x, y in points]
        for a, b in zip(pts, pts[1:]):
            self.draw.line((*a, *b), fill='#' + color, width=width)
        r = width // 2
        for x, y in pts:
            self.draw.rectangle((x - r + (width % 2 == 0), y - r + (width % 2 == 0), x + r - (width % 2 == 0) * 0 - (1 if width % 2 == 0 else 0), y + r - (1 if width % 2 == 0 else 0)), fill='#' + color)


def knee(hip, foot, l1, l2, bend=1):
    dx, dy = foot[0] - hip[0], foot[1] - hip[1]
    d = max(.1, min(hypot(dx, dy), l1 + l2 - .05))
    a = acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    k = atan2(dy, dx) - bend * a
    return hip[0] + l1 * cos(k), hip[1] + l1 * sin(k)


def leg(f, hip, ankle, heel_up, look, bend=1):
    """look: outline width, fill width, thigh colour, shin colour, shoe colour, foot length, leg length, shine"""
    wo, wi, thigh, shin, shoe, foot, length, shine = look
    k = knee(hip, ankle, length / 2, length / 2, bend)
    x, y = ankle
    heel, toe = (x - 2, y + 2 - heel_up), (x + foot, y + 2)
    f.limb(INK, [hip, k, (x, y - heel_up * .6)], wo)
    f.limb(INK, [heel, toe], 4)
    f.limb(thigh, [hip, k], wi)
    f.limb(shin, [k, (x, y - 1 - heel_up * .6)], max(2, wi - 1))
    if shine:
        f.limb(shine, [(hip[0] + 1, hip[1] + 2), (k[0] + wi / 2 - 1.5, k[1] - 1)], 1)
    f.limb(shoe, [(heel[0] + .5, heel[1]), (toe[0] - 1, toe[1])], 2)


def save(name, frames, src):
    """Same centre line as the still sprite for every frame."""
    base = src.getbbox()
    c2 = base[0] + base[2]
    boxes = [f.image.getbbox() for f in frames]
    w = 2 + max(max(c2 - 2 * b[0], 2 * b[2] - c2) for b in boxes)
    w += (w - c2) % 2
    left = (c2 - w) // 2
    out = []
    for i, f in enumerate(frames):
        im = f.image.crop((left, 0, left + w, f.h))
        if not name.startswith('simba'):
            px, first = im.load(), im.getbbox()[1]
            for y in range(first, first + round((im.height - first) * .42)):
                for x in range(1, im.width - 1):
                    if not px[x, y][3] and px[x - 1, y][3] and px[x + 1, y][3]:
                        px[x, y] = px[x - 1, y]
        assert {a for _, a in im.getchannel('A').getcolors(256)} <= {0, 255}, name
        assert im.getbbox()[3] == im.height, (name, i, 'feet not on the bottom row', im.getbbox(), im.height)
        single = len(frames) == 1
        im.save(ANIM / (f'{name}.png' if single else f'{name}_{i}.png'))
        out.append(im)
    if len(frames) == 1:
        INDEX['single'].append(name)
    else:
        INDEX['frames'][name] = len(frames)
    INDEX['size'][name] = [w, frames[0].h]
    SHEET.append((name, out))
    (ANIM / 'index.json').write_text(json.dumps(INDEX, indent=1) + '\n', encoding='utf8')
    print(f'{name:<20} {len(frames)} x {w} x {frames[0].h}')


def still(rec, top=0):
    f = Frame(rec.h, top)
    f.play(rec.calls)
    return f


# ---------------------------------------------------------------- people drawn by person()
def split(rec, role):
    legs = 9 if role == 'kid' else 7
    body = {'short': 3, 'tall': 3, 'pizza': 2}.get(role, 0) + 5
    arm = 6 if role == 'pizza' else 5
    c = rec.calls
    rest = c[legs + body + arm:]
    if role != 'steve':
        w, gy = {'short': 1.22, 'tall': .79, 'kid': .83}.get(role, 1), (rec.h - 1) / 107
        tip = (50 + 41.4 * w) * rec.scale
        rest = [(col, [(x - 2.2 * w * rec.scale if x >= tip and 19.5 * gy < y < 22.6 * gy else x, y) for x, y in pts])
                for col, pts in rest[:2]] + rest[2:]
    return c[:legs], c[legs:legs + body], c[legs + body:legs + body + arm], rest


STEP = [  # near ankle dx, near lift, near heel, far ankle dx, far lift, far heel, body down, arm
    (1.0, 0, 0, -1.0, 0, 3, 1, 1),
    (0.05, 0, 0, -.25, 4, 2, 0, 0),
    (-1.0, 0, 3, 1.0, 0, 0, 1, -1),
    (-.25, 4, 2, 0.05, 0, 0, 0, 0),
]


def walker(role, scale, look, far_colors, stride, swing=24, hold=0, crouch=0):
    rec = record(cc.person, role, scale)
    _, body, arm, rest = split(rec, role)
    width = {'short': 1.22, 'tall': .79, 'kid': .83}.get(role, 1)
    gy = (rec.h - 1) / 107
    gx = lambda x: (50 + x * width) * scale
    near_hip, far_hip = (gx(28), 69 * gy), (gx(20), 69 * gy)
    pivot = (gx(16), 43 * gy)
    floor = rec.h - 3
    far = list(look)
    far[2], far[3], far[7] = far_colors[0], far_colors[1], None
    frames = []
    for ndx, nup, nheel, fdx, fup, fheel, down, sw in STEP:
        f = Frame(rec.h)
        d = down + crouch
        mid = (near_hip[0] + far_hip[0]) / 2
        leg(f, (far_hip[0], far_hip[1] + d), (mid + fdx * stride, floor - fup), fheel, far)
        leg(f, (near_hip[0], near_hip[1] + d), (mid + ndx * stride + 1, floor - nup), nheel, look)
        f.play(body, dy=d)
        pack = 3 if role == 'steve' else 0
        f.play(rest[:pack], dy=d)
        deg = 0 if role == 'pizza' else hold + swing * sw
        if role == 'steve' and deg:
            (hx, hy), = turn([(gx(13), 66 * gy)], pivot, deg)
            f.limb(INK, [(hx, hy + d)], 7)
        f.play(arm, dy=d, pivot=pivot, deg=deg)
        f.play(rest[pack:], dy=d)
        frames.append(f)
    return rec, frames


def idle(rec, role):
    legs, body, arm, rest = split(rec, role)
    a, b = Frame(rec.h), Frame(rec.h)
    a.play(legs + body + arm + rest)
    b.play(legs)
    b.play(body, dy=1)
    b.play(arm, dy=1)
    # blink: drop the eye block and leave a lash line
    eye = next(i for i, (c, p) in enumerate(rest) if c == '1a1a1a' and p[1][0] - p[0][0] < 3)
    b.play(rest[:eye] + rest[eye + 1:], dy=1)
    (x, y), (r, _), (_, z), _ = rest[eye][1]
    b.box('8a5a30', x, (y + z) / 2 + 1, r, (y + z) / 2 + 1)
    return [a, b]


# ---------------------------------------------------------------- girlfriend
def girl():
    rec = record(cp.wife)
    c = rec.calls
    legs, torso, far_hand, arm, head = c[:7], c[7:14], c[14:15], c[15:18], c[18:]
    head = [(col, [(26 if x > 26 and 13 < y < 17 else x, y) for x, y in pts]) for col, pts in head]
    plain = still(rec)  # the still frame, redrawn with the small nose
    plain = Frame(rec.h)
    plain.play(legs + torso + far_hand + arm + head)
    look = (7, 5, '3a6aa0', '3a6aa0', 'e8ecf0', 6, 19.6, '5a8ac0')
    far = (7, 5, '2d5fa8', '2d5fa8', 'b0b4b8', 6, 19.6, None)
    frames = []
    for ndx, nup, nheel, fdx, fup, fheel, down, sw in STEP:
        f = Frame(rec.h)
        leg(f, (14, 39.5 + down), (15 + fdx * 7.5, 59 - fup), fheel, far)
        leg(f, (17, 39.5 + down), (16 + ndx * 7.5, 59 - nup), nheel, look)
        f.play(far_hand, dy=down, pivot=(21, 24), deg=-14 * sw)
        f.play(torso, dy=down)
        f.play(arm, dy=down, pivot=(9, 27), deg=22 * sw)
        f.play(head, dy=down)
        frames.append(f)
    save('wife_walk', frames, still(rec).image)

    eye = [i for i, (col, p) in enumerate(head) if (col == '2a2a30' and p[0] == (22, 12)) or (col == 'ffffff' and p[0] == (22, 12))]
    breathe = Frame(rec.h)
    breathe.play(legs)
    breathe.play(torso + far_hand + arm, dy=1)
    breathe.play([h for i, h in enumerate(head) if i not in eye], dy=1)
    breathe.box('2a2a30', 21, 14, 24, 14)
    save('wife_idle', [plain, breathe], still(rec).image)

    def busy(deg, tool, lift):
        f = Frame(rec.h)
        f.play(legs)
        f.play(torso)
        f.play(far_hand, dx=3, dy=-1 - lift)
        # near arm reaches forward over the bench
        hand = (27, 28 - lift)
        f.limb(INK, [(10, 25), (15, 32), hand], 6)
        f.limb('3a3a40', [(10, 25), (13, 29)], 4)
        f.limb('e8c0a0', [(14, 31), hand], 3)
        f.play(head, dy=1 if lift == 0 else 0)
        tool(f, hand)
        return f

    def paint(f, hand):
        x, y = hand
        f.limb('8a6a3a', [(x - 1, y + 2), (x + 4, y - 3)], 2)
        f.box('ff9ac0', x + 4, y - 6, x + 6, y - 4)
        f.box('e0509a', x + 4, y - 4, x + 5, y - 4)
        f.box('e8c0a0', x - 1, y - 1, x + 1, y + 1)
    save('wife_craft', [busy(0, paint, 0), busy(0, paint, 3)], still(rec).image)

    def stir(f, hand):
        x, y = hand
        f.limb('8a6a3a', [(x + 1, y - 3), (x + 3, y + 6)], 1)
        f.box('e8c0a0', x - 1, y - 1, x + 1, y + 1)
    save('wife_cook', [busy(0, stir, 0), busy(0, stir, 2)], still(rec).image)


# ---------------------------------------------------------------- Simba
EDGE, BASE, SHADE, LIGHT, BELLY = '5a3a22', 'c98f4e', '8a5a2e', 'd8a060', 'd8b080'


def paw(f, hip, foot, near, bend, length):
    k = knee(hip, foot, length * .52, length * .52, bend)
    fill = BASE if near else SHADE
    f.limb(EDGE, [hip, k, foot], 5 if near else 4)
    f.limb(EDGE, [(foot[0] - 1, foot[1]), (foot[0] + 3, foot[1])], 3)
    f.limb(fill, [hip, k, foot], 3 if near else 2)
    f.limb(fill, [(foot[0], foot[1]), (foot[0] + 2, foot[1])], 1)


def dog_frames(steps, tail, run=False):
    rec = record(cc.dog, 'stand', 34 / 61)
    s, ys, c = 34 / 61, 33 / 60, rec.calls
    head = c[8:]
    g = lambda pts: [(x * s, y * ys) for x, y in pts]
    tails = {
        'mid': [(19, 28), (12, 26), (8, 22), (8, 18), (12, 24), (23, 28)],
        'up': [(19, 27), (11, 22), (8, 15), (9, 11), (12, 19), (23, 27)],
        'low': [(19, 29), (11, 30), (5, 28), (3, 25), (10, 27), (23, 29)],
        'flow': [(19, 27), (9, 25), (0, 26), (0, 23), (10, 22), (23, 25)],
    }
    frames = []
    for i, (fl, fr, bl, br, dy, hy) in enumerate(steps):
        f = Frame(rec.h, 0)
        fl, fr, bl, br = [(x, 32 - up) for x, up in (fl, fr, bl, br)]
        paw(f, (13, 21 + dy), br, False, -1, 12.5)
        paw(f, (35, 21 + dy), fr, False, 1, 12)
        t = g(tails[tail[i]])
        f.limb(EDGE, [(x, y + dy) for x, y in (t[0], t[1], t[2], t[3])], 4)
        f.limb(BASE, [(x, y + dy) for x, y in (t[0], t[1], t[2], t[3])], 2)
        body = [(17, 30), (23, 23), (40, 23), (53, 21), (60, 20), (70, 29), (69, 39), (62, 44), (55, 43), (40, 43), (31, 42), (24, 44), (17, 43), (15, 37)]
        inner = [(19, 31), (24, 25), (41, 25), (55, 23), (60, 23), (68, 30), (67, 38), (61, 42), (55, 41), (40, 41), (31, 40), (24, 42), (19, 41), (17, 37)]
        f.poly(EDGE, [(x, y + dy) for x, y in g(body)])
        f.poly(BASE, [(x, y + dy) for x, y in g(inner)])
        paw(f, (12, 21 + dy), bl, True, -1, 12.5)
        paw(f, (34, 21 + dy), fl, True, 1, 12)
        f.poly(BASE, [(x, y + dy) for x, y in g([(18, 32), (24, 27), (30, 30), (28, 38), (23, 41), (19, 39)])])
        f.poly(LIGHT, [(x, y + dy) for x, y in g([(22, 29), (25, 26), (40, 26), (52, 23), (57, 24), (43, 29), (29, 29), (23, 33)])])
        f.poly(BELLY, [(x, y + dy) for x, y in g([(39, 40), (51, 38), (57, 32), (64, 32), (65, 37), (59, 41), (55, 41), (42, 41)])])
        f.play(head, dx=1 if run else 0, dy=hy)
        frames.append(f)
    return rec, frames


def simba():
    # (near front, far front, near back, far back) as (x, lift); body dy, head dy
    walk = [((38, 0), (31, 0), (8, 0), (17, 0), 0, 0),
            ((35, 0), (34, 3), (12, 0), (13, 3), -0, 1),
            ((31, 0), (38, 0), (17, 0), (8, 0), 0, 0),
            ((34, 3), (35, 0), (13, 3), (12, 0), 0, 1)]
    rec, frames = dog_frames(walk, ['mid', 'up', 'mid', 'up'])
    save('simba_walk', frames, still(rec).image)
    run = [((29, 0), (32, 2), (19, 0), (22, 2), 0, 1),
           ((37, 4), (40, 5), (9, 0), (6, 0), -1, 0),
           ((43, 1), (40, 0), (2, 0), (5, 1), 1, 1),
           ((36, 0), (33, 0), (12, 4), (15, 5), 0, 2)]
    rec, frames = dog_frames(run, ['up', 'flow', 'flow', 'mid'], run=True)
    save('simba_run', frames, still(rec).image)

    rec = record(cc.dog, 'sit', 34 / 61)
    wag = still(rec)
    f = Frame(rec.h)
    s, ys = 34 / 61, 33 / 60
    t = [(28, 49), (17, 49), (9, 42), (6, 35)]
    f.limb(EDGE, [(x * s, y * ys) for x, y in t], 4)
    f.limb(BASE, [(x * s, y * ys) for x, y in t], 2)
    f.play(rec.calls[2:])
    save('simba_sit', [wag, f], still(rec).image)

    rec = record(cc.dog, 'sleep', 17 / 30)
    a, f = still(rec, 1), Frame(rec.h, 1)
    f.play(rec.calls[:2], dy=-1)
    f.play(rec.calls[:2])
    f.play([rec.calls[2]], dy=-1)
    f.play(rec.calls[3:])
    save('simba_sleep', [a, f], still(rec, 1).image)


# ---------------------------------------------------------------- Steve on the couch, kid on the floor
def couch():
    rec = record(cp.seated_steve)
    c = rec.calls
    legs, body, arm, pad, dome = c[:4], c[4:9], c[9:12], c[12:14], c[14:]
    f = Frame(rec.h)
    f.play(legs + body)
    f.play(arm)
    f.play(pad, dy=-1)
    f.box('e8b890', 33, 25, 34, 26)
    f.play(dome, dy=1)
    save('steve_couch', [still(rec), f], still(rec).image)

    f = Frame(rec.h, 6)
    f.play(legs)
    f.limb('5a7a9a', [(24, 21), (33, 13), (34, 1)], 7)
    f.limb('c0c4ca', [(24, 21), (33, 13), (34, 1)], 5)
    f.box('5a7a9a', 31, -6, 37, -1)
    f.box('e8b890', 32, -5, 36, -1)
    f.play(body)
    f.play(dome)
    f.limb('5a7a9a', [(13, 23), (4, 14), (3, 1)], 7)
    f.limb('f4f4f4', [(13, 23), (4, 14), (3, 1)], 5)
    f.box('5a7a9a', 0, -6, 6, -1)
    f.box('e8b890', 1, -5, 5, -1)
    f.play([('46c46e', [(8, 20), (15, 18), (17, 24), (12, 27), (7, 24)]), ('5aff8a', [(7, 24), (12, 27), (17, 24), (17, 25), (12, 28), (7, 26)])])
    save('steve_couch_win', [f], still(rec, 6).image)

    f = Frame(rec.h)
    f.play(legs + body)
    f.play(dome)
    f.limb('5a7a9a', [(15, 24), (22, 31), (31, 25)], 6)
    f.limb('f4f4f4', [(15, 24), (22, 31), (31, 25)], 4)
    f.box(INK, 31, 15, 36, 25)
    f.box('9ad4f5', 32, 16, 35, 23)
    f.box('ffffff', 33, 17, 34, 17)
    f.box('5aff8a', 33, 19, 35, 20)
    f.box('e8b890', 30, 22, 32, 26)
    save('steve_couch_phone', [f], still(rec).image)


def kid_play():
    rec = record(cc.person, 'kid', 47 / 76)
    _, body, arm, rest = split(rec, 'kid')
    drop = 9
    frames = []
    for i in (0, 1):
        f = Frame(rec.h)
        f.limb(INK, [(47, 41), (54, 38), (58, 43)], 6)
        f.limb('3a3a5a', [(47, 41), (54, 38)], 4)
        f.limb('d9a880', [(55, 39), (58, 43)], 3)
        f.limb(INK, [(57, 45), (63, 45)], 4)
        f.limb('3a3a40', [(58, 45), (62, 45)], 2)
        f.limb(INK, [(43, 43), (50, 44)], 6)
        f.limb('3a3a5a', [(43, 43), (50, 44)], 4)
        f.play(body, dy=drop)
        y = 33 - i
        f.limb(INK, [(39, 28), (43, 35), (50, y)], 5)
        f.limb('e8c33a', [(39, 28), (42, 33)], 3)
        f.limb('d9a880', [(43, 35), (50, y)], 3)
        f.box(INK, 50, y - 2, 56, y + 1)
        f.box('5a5a70', 51, y - 2, 55, y - 2)
        f.box('5aff8a', 55, y - 1, 55, y - 1)
        f.play(rest, dy=drop + i)
        frames.append(f)
    save('kid_play', frames, still(rec).image)


def contact_sheet():
    z, pad = 4, 6
    rows, x, y, row_h, W = [], pad, pad + 10, 0, 520
    for name, ims in SHEET:
        w = sum(im.width + 4 for im in ims) + pad
        h = max(im.height for im in ims)
        if x + w > W:
            x, y, row_h = pad, y + row_h + 18, 0
        rows.append((name, ims, x, y))
        x, row_h = x + w, max(row_h, h)
    H = y + row_h + 10
    sheet = Image.new('RGB', (W * z, H * z), '#e4ddd0')
    d = ImageDraw.Draw(sheet)
    base = {}
    for name, ims, x, y in rows:
        base.setdefault(y, 0)
        base[y] = max(base[y], max(im.height for im in ims))
    for name, ims, x, y in rows:
        d.text((x * z, (y - 9) * z), name, fill='#2a2a30')
        for im in ims:
            big = im.resize((im.width * z, im.height * z), Image.Resampling.NEAREST)
            top = y + base[y] - im.height
            sheet.paste(big, (x * z, top * z), big)
            d.line((x * z, (y + base[y]) * z, (x + im.width) * z, (y + base[y]) * z), fill='#8a8580', width=2)
            x += im.width + 4
    sheet.save(ART / 'sheet_classic_anim.png')
    print('sheet', sheet.size)


def main():
    ANIM.mkdir(parents=True, exist_ok=True)
    s = 66 / 108
    rec, fr = walker('steve', s, (8, 6, 'e8e8e8', 'e8e8e8', '8a8e94', 7, 21.5, None), ('c0c4ca', 'c0c4ca'), 8.5, 20)
    save('steve_walk', fr, still(rec).image)
    girl()
    rec, fr = walker('kid', 47 / 76, (6, 4, '3a3a5a', 'd9a880', '3a3a40', 5, 15.6, None), ('3a3a5a', 'a8744a'), 6)
    save('kid_walk', fr, still(rec).image)
    save('kid_idle', idle(rec, 'kid'), still(rec).image)
    simba()
    couch()
    rec, fr = walker('short', 57 / 92, (8, 6, '3a3a40', '3a3a40', '3a3a40', 6, 17.4, '5a5a70'), ('1a1a1a', '1a1a1a'), 7.5, 7, -34, 1)
    save('burglar_short_walk', fr, still(rec).image)
    rec, fr = walker('tall', s, (6, 4, '3a3a5a', '3a3a5a', '3a3a40', 6, 21.5, '5a5a70'), ('2a2a40', '2a2a40'), 7.5, 7, -34, 1)
    save('burglar_tall_walk', fr, still(rec).image)
    rec, fr = walker('pizza', s, (8, 6, '2a2a40', '2a2a40', '3a3a40', 7, 21.5, '5a5a70'), ('1a1a2a' if '#1a1a2a' in PALETTE else '2a2a30', '2a2a30'), 8)
    save('pizza_driver_walk', fr, still(rec).image)
    kid_play()
    contact_sheet()


if __name__ == '__main__':
    main()
