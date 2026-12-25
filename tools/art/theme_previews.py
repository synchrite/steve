"""Make the theme card pictures (assets/ui/themes/<id>.png) from each theme's own room and sprites."""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets')
OUT = os.path.join(ROOT, 'ui', 'themes')
os.makedirs(OUT, exist_ok=True)
W, H = 200, 96                      # game units shown: living room and the edge of the kitchen
CAST = [('steve_couch', 36, 72), ('simba_sit', 84, 96), ('wife', 118, 96)]   # sprite, x centre, y of the feet
def load(theme, name):
    for d in (theme, '16bit', ''):
        p = os.path.join(ROOT, d, name + '.png')
        if os.path.exists(p):
            return Image.open(p).convert('RGBA'), d
    return None, None
for theme in ('classic', '16bit', 'rpg', 'gritty', 'modern', 'halloween'):
    bg, _ = load(theme, 'house_bg')
    k = bg.width / 660
    img = bg.crop((0, 0, round(W * k), bg.height))
    for name, x, y in CAST:
        spr, d = load(theme, name)
        if not spr:
            continue
        ppu = 1.5 if d == 'classic' else 2
        size = (max(1, round(spr.width / ppu * k)), max(1, round(spr.height / ppu * k)))
        spr = spr if size == spr.size else spr.resize(size, Image.NEAREST)
        img.alpha_composite(spr, (round(x * k - spr.width / 2), round(y * k - spr.height)))
    out = img.convert('RGB').resize((600, 288), Image.NEAREST)
    out.save(os.path.join(OUT, theme + '.png'), optimize=True)
    print(theme, out.size)
sheet = Image.new('RGB', (1200, 864))
for i, theme in enumerate(('classic', '16bit', 'rpg', 'gritty', 'modern', 'halloween')):
    sheet.paste(Image.open(os.path.join(OUT, theme + '.png')), ((i % 2) * 600, (i // 2) * 288))
sheet.save(os.path.join(os.path.dirname(__file__), 'sheet_theme_previews.png'))
