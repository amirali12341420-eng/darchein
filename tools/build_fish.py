"""Key the two fish for the fish-catch minigame and pack them side by side into fish.webp (two 192px cells).
Run: python3 tools/build_fish.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from keying import key

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/objects/fish-source'
CELL = 192
sheet = Image.new('RGBA', (CELL * 2, CELL), (0, 0, 0, 0))
for i, name in enumerate(['fish', 'fish-gold']):
    art = Image.fromarray(key(next(SRC.glob(name + '.*'))))
    a = np.asarray(art)[..., 3] > 30
    ys, xs = np.where(a)
    art = art.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    scale = (CELL - 12) / max(art.size)
    art = art.convert('RGBa').resize((round(art.width * scale), round(art.height * scale)), Image.LANCZOS).convert('RGBA')
    sheet.paste(art, (i * CELL + (CELL - art.width) // 2, (CELL - art.height) // 2))
sheet.save(ROOT / 'assets/objects/fish.webp', quality=90, method=6)
print('fish.webp', sheet.size)
