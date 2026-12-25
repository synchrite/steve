"""Draws the app icons and the store feature graphic. Pure Python, no packages.

Run from anywhere:  python icons/make_icons.py
Everything is drawn on a small pixel grid and scaled up by whole numbers, so
the pixels stay square. Original art: a space-ranger helmet on a couch with a
small crown.
"""
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


class Grid:
    def __init__(self, w, h, fill):
        self.w, self.h = w, h
        self.px = [[rgb(fill)] * w for _ in range(h)]

    def dot(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = rgb(c) if isinstance(c, str) else c

    def rect(self, x, y, w, h, c):
        c = rgb(c)
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.dot(i, j, c)

    def box(self, x, y, w, h, c, line):
        self.rect(x, y, w, h, line)
        self.rect(x + 1, y + 1, w - 2, h - 2, c)

    def disc(self, cx, cy, r, c, sx=1.0, sy=1.0):
        c = rgb(c)
        for j in range(int(cy - r * sy) - 1, int(cy + r * sy) + 2):
            for i in range(int(cx - r * sx) - 1, int(cx + r * sx) + 2):
                if ((i + .5 - cx) / sx) ** 2 + ((j + .5 - cy) / sy) ** 2 <= r * r:
                    self.dot(i, j, c)

    def paste(self, other, ox, oy, key=None):
        k = rgb(key) if key else None
        for j in range(other.h):
            for i in range(other.w):
                if other.px[j][i] != k:
                    self.dot(ox + i, oy + j, other.px[j][i])

    def scaled(self, n):
        g = Grid(1, 1, '#000000')
        g.w, g.h = self.w * n, self.h * n
        g.px = []
        for row in self.px:
            wide = [p for p in row for _ in range(n)]
            g.px.extend([wide] * n)
        return g

    def save(self, name):
        raw = b''.join(b'\0' + bytes(v for p in row for v in p) for row in self.px)

        def chunk(tag, data):
            return (struct.pack('>I', len(data)) + tag + data +
                    struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))
        png = (b'\x89PNG\r\n\x1a\n' +
               chunk(b'IHDR', struct.pack('>IIBBBBB', self.w, self.h, 8, 2, 0, 0, 0)) +
               chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
        with open(os.path.join(HERE, name), 'wb') as f:
            f.write(png)
        print(name, self.w, 'x', self.h, len(png), 'bytes')


INK, KEY = '#14161c', '#ff00ff'


def ranger():
    """32 x 32: couch, ranger, helmet, crown. KEY is transparent."""
    g = Grid(32, 32, KEY)
    # couch back, cushions, arms, feet
    g.box(3, 16, 26, 12, '#c98f4e', INK)
    g.rect(4, 17, 24, 2, '#e0aa66')
    g.rect(15, 17, 2, 7, '#a8733a')
    g.box(1, 19, 7, 11, '#d49a58', INK)
    g.box(24, 19, 7, 11, '#d49a58', INK)
    g.rect(2, 20, 5, 2, '#f0bc78')
    g.rect(25, 20, 5, 2, '#f0bc78')
    g.box(7, 24, 18, 6, '#b87c3e', INK)
    g.rect(8, 25, 16, 1, '#d49a58')
    g.rect(3, 30, 3, 1, INK)
    g.rect(26, 30, 3, 1, INK)
    # suit
    g.box(9, 18, 14, 9, '#f4f4f4', INK)
    g.rect(10, 24, 12, 2, '#cfd6de')
    g.rect(10, 19, 2, 5, '#ff8a2a')
    g.rect(20, 19, 2, 5, '#ff8a2a')
    # controller
    g.box(11, 22, 10, 5, '#3a4052', INK)
    g.rect(13, 24, 2, 1, '#ffffff')
    g.dot(18, 24, '#e23b3b')
    g.dot(17, 24, '#46c46e')
    # helmet: outline, shell, glass, face
    g.disc(16, 11.5, 8.1, INK)
    g.disc(16, 11.5, 7.1, '#ffffff')
    g.disc(16, 12, 6.2, '#2d5fa8')
    g.disc(16, 12, 5.2, '#9ad4f5')
    g.rect(13, 10, 6, 6, '#c08a5a')
    g.rect(13, 9, 6, 2, '#3a2a1a')
    g.rect(13, 11, 1, 1, '#3a2a1a')
    g.dot(14, 12, INK)
    g.dot(17, 12, INK)
    g.dot(13, 13, '#7a4a2a')
    g.dot(18, 13, '#7a4a2a')
    g.rect(14, 14, 4, 1, '#7a4a2a')
    g.rect(11, 9, 1, 3, '#ffffff')
    g.dot(12, 8, '#ffffff')
    # crown
    g.rect(11, 1, 10, 5, INK)
    g.rect(12, 3, 8, 2, '#ffd25a')
    for x in (12, 15, 16, 19):
        g.dot(x, 2, '#ffd25a')
    g.dot(13, 1, KEY), g.dot(14, 1, KEY), g.dot(17, 1, KEY), g.dot(18, 1, KEY)
    g.dot(13, 4, '#e23b3b'), g.dot(18, 4, '#e23b3b')
    g.dot(15, 4, '#5ab0ff'), g.dot(16, 4, '#5ab0ff')
    return g


def backdrop(n):
    """A TV-blue square with scanlines and a soft glow behind the helmet."""
    g = Grid(n, n, '#2a6ab0')
    for y in range(n):
        for x in range(n):
            d = ((x - n / 2) ** 2 + (y - n * .4) ** 2) ** .5 / n
            base = (78, 160, 226) if d < .27 else (58, 134, 204) if d < .4 else (42, 106, 176) if d < .56 else (31, 82, 146)
            k = .95 if y % 2 else 1
            g.px[y][x] = tuple(int(v * k) for v in base)
    return g


FONT = {
    'A': '01110 10001 10001 11111 10001 10001 10001', 'C': '01111 10000 10000 10000 10000 10000 01111',
    'D': '11110 10001 10001 10001 10001 10001 11110', 'E': '11111 10000 10000 11110 10000 10000 11111',
    'F': '11111 10000 10000 11110 10000 10000 10000', 'H': '10001 10001 10001 11111 10001 10001 10001',
    'J': '00111 00010 00010 00010 00010 10010 01100', 'M': '10001 11011 10101 10101 10001 10001 10001',
    'N': '10001 11001 10101 10101 10011 10001 10001', 'O': '01110 10001 10001 10001 10001 10001 01110',
    'R': '11110 10001 10001 11110 10100 10010 10001', 'S': '01111 10000 10000 01110 00001 00001 11110',
    'T': '11111 00100 00100 00100 00100 00100 00100', 'U': '10001 10001 10001 10001 10001 10001 01110',
    'V': '10001 10001 10001 10001 10001 01010 00100', 'Y': '10001 10001 01010 00100 00100 00100 00100',
    "'": '00100 00100 01000 00000 00000 00000 00000', '.': '00000 00000 00000 00000 00000 01100 01100',
    ' ': '00000 00000 00000 00000 00000 00000 00000',
}


def text(g, s, x, y, n, c, shadow=None):
    for off, col in (((n, n), shadow), ((0, 0), c)):
        if not col:
            continue
        cx = x
        for ch in s:
            for j, row in enumerate(FONT[ch].split()):
                for i, bit in enumerate(row):
                    if bit == '1':
                        g.rect(cx + i * n + off[0], y + j * n + off[1], n, n, col)
            cx += 6 * n


def feature():
    g = Grid(256, 125, '#e5ddd0')
    for y in range(0, 100, 10):                         # wallpaper ticks
        for x in range((y // 10 % 2) * 12, 256, 24):
            g.rect(x, y + 4, 8, 1, '#d6ccbc')
    g.rect(0, 100, 256, 25, '#8a6a4a')
    for x in range(0, 256, 32):
        g.rect(x, 101, 1, 24, '#75583c')
    g.rect(0, 99, 256, 2, '#5a4636')
    g.rect(0, 0, 256, 44, '#1a1d28')                    # title band
    g.rect(0, 44, 256, 2, '#ffd25a')
    # television with an island on it
    g.box(154, 52, 92, 50, '#14161c', '#000000')
    g.rect(158, 56, 84, 42, '#5ab0ea')
    g.rect(158, 74, 84, 24, '#2a6ab0')
    g.rect(164, 60, 14, 3, '#ffffff'), g.rect(168, 58, 7, 2, '#ffffff')
    g.rect(216, 64, 16, 3, '#ffffff'), g.rect(220, 62, 8, 2, '#ffffff')
    g.disc(200, 84, 10, '#e8cf8a', 2.9, .8)
    g.disc(200, 82, 10, '#46a83e', 2.5, .65)
    g.rect(180, 66, 2, 14, '#7a5a3a'), g.rect(174, 64, 14, 3, '#2f8a3a'), g.rect(177, 62, 8, 2, '#2f8a3a')
    g.box(208, 68, 18, 12, '#8a5a3a', '#4a2f1c'), g.rect(206, 66, 22, 3, '#5a3a26'), g.rect(214, 73, 5, 6, '#2a1a10')
    g.rect(193, 74, 5, 6, '#f4f4f4'), g.rect(193, 71, 5, 4, '#9ad4f5')          # tiny ranger
    g.rect(186, 77, 4, 6, '#ff5a9a'), g.rect(186, 75, 4, 2, '#e8b890')
    g.rect(170, 102, 60, 7, '#5a3422'), g.rect(170, 102, 60, 1, '#7a4a30')
    # couch and ranger, twice the icon size
    big = ranger().scaled(2)
    g.paste(big, 34, 50, KEY)
    # a tan dog watching the screen
    d = '#c98f4e'
    g.rect(112, 97, 16, 11, d), g.rect(124, 88, 10, 10, d), g.rect(133, 92, 5, 4, d)
    g.rect(125, 84, 3, 5, '#8a5a2e'), g.rect(131, 85, 2, 4, '#8a5a2e')
    g.rect(137, 92, 2, 2, INK), g.rect(131, 91, 1, 2, INK)
    g.rect(112, 107, 4, 5, d), g.rect(123, 107, 4, 5, d), g.rect(108, 94, 4, 3, d), g.rect(124, 98, 9, 2, '#b06ae0')
    # title
    text(g, "STEVE'S DAY OFF", 39, 8, 2, '#ffd25a', '#000000')
    text(g, 'JUST ONE MORE MATCH.', 69, 29, 1, '#cfe9ff', '#000000')
    return g


def main():
    art = ranger()
    icon = backdrop(32)
    icon.paste(art, 0, 0, KEY)
    icon.scaled(6).save('icon-192.png')
    icon.scaled(16).save('icon-512.png')
    # maskable: 10x art centred in a full-bleed 512 square, inside the 80% safe circle
    m = backdrop(64).scaled(8)
    m.paste(art.scaled(10), 96, 92, KEY)
    m.save('maskable-512.png')
    a = backdrop(36)
    a.paste(art, 2, 2, KEY)
    a.scaled(5).save('apple-180.png')
    f = feature().scaled(4)
    f.save('feature.png')                               # 1024 x 500


if __name__ == '__main__':
    main()
