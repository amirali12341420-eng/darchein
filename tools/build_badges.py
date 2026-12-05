"""Cut the twelve medals out of the generated badge sheet into an even 4x3 grid. Run: python3 tools/build_badges.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from keying import key

ROOT = Path(__file__).resolve().parent.parent
art = key(ROOT / 'assets/badges/source/badges.jpeg', warm=1.0)
solid = art[..., 3] > 128
# medals are separated by background: find each one by flood filling
found, work = [], solid.copy()
canvas = Image.fromarray(solid.astype(np.uint8) * 255)
while work.any() and len(found) < 40:
    y, x = np.argwhere(work)[0]
    filled = canvas.copy(); ImageDraw.floodfill(filled, (int(x), int(y)), 128)
    region = np.asarray(filled) == 128
    work &= ~region; canvas = Image.fromarray(np.where(region, 0, np.asarray(canvas)).astype(np.uint8))
    if region.sum() > 5000: found.append(region)
assert len(found) == 12, len(found)
boxes = []
for region in found:
    ys, xs = np.where(region); boxes.append((xs.min(), ys.min(), xs.max(), ys.max()))
boxes.sort(key=lambda b: (round(b[1] / 150), b[0]))
CELL = 160
sheet = Image.new('RGBA', (CELL * 4, CELL * 3), (0, 0, 0, 0))
image = Image.fromarray(art)
for i, (l, t, r, b) in enumerate(boxes):
    size = max(r - l, b - t) + 8
    cx, cy = (l + r) / 2, (t + b) / 2
    medal = image.crop((int(cx - size / 2), int(cy - size / 2), int(cx + size / 2), int(cy + size / 2)))
    medal = medal.convert('RGBa').resize((CELL - 8, CELL - 8), Image.LANCZOS).convert('RGBA')
    sheet.paste(medal, (i % 4 * CELL + 4, i // 4 * CELL + 4))
sheet.save(ROOT / 'assets/badges/badges.webp', quality=90, method=6)
print('badges', sheet.size)
