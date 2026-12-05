"""Cut the drawn icon sheets (assets/ui/source) into one 128px PNG per icon in assets/ui/icons.
Each sheet is a 4x3 grid on flat blue; icons are found by the empty space between them.
Run: python3 tools/build_icons.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from keying import key

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/ui/source'
OUT = ROOT / 'assets/ui/icons'
SHEETS = {
    'icons.jpeg': ['bowl', 'moon', 'bath', 'heart', 'yarn', 'wand', 'camera', 'mic', 'shop', 'trophy', 'calendar', 'album'],
    'icons-2.jpeg': ['paw', 'bed', 'thermometer', 'medicine', 'flower', 'laser', 'fish', None, 'house', None, 'pencil', 'coin'],
    'icons-2b.jpeg': [None, None, None, None, None, None, None, 'tease', None, 'speaker', None, None],
    'icons-3.jpeg': ['chest', 'chest-open', 'stopwatch', 'beanie'],
    'icons-4.jpeg': ['butterfly', 'butterfly-side', 'dust', 'foam'],
}

def bands(profile, gap=6):
    out, start, quiet = [], None, 0
    for i, v in enumerate(profile > 0):
        if v:
            start = i if start is None else start
            quiet = 0
        elif start is not None:
            quiet += 1
            if quiet > gap:
                out.append((start, i - quiet)); start = None; quiet = 0
    if start is not None: out.append((start, len(profile) - 1))
    return [b for b in out if b[1] - b[0] > 30]

OUT.mkdir(parents=True, exist_ok=True)
for sheet, names in SHEETS.items():
    art = key(SRC / sheet)
    a = art[..., 3] > 40
    cells = [(r0, r1, c0, c1) for r0, r1 in bands(a.sum(axis=1)) for c0, c1 in bands(a[r0:r1 + 1].sum(axis=0))]
    assert len(cells) == len(names), (sheet, len(cells))
    for name, (r0, r1, c0, c1) in zip(names, cells):
        if not name: continue
        crop = Image.fromarray(art[r0:r1 + 1, c0:c1 + 1])
        side = max(crop.size) + 8
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
        sq.convert('RGBa').resize((128, 128), Image.LANCZOS).convert('RGBA').save(OUT / f'{name}.png', optimize=True)
print(sorted(p.stem for p in OUT.glob('*.png')))
