"""Interleave the four drawn walk frames with their in-betweens (walk-12, walk-23, walk-34, walk-41).

Each in-between was drawn on the plate of the frame before it, so it lands in the sheet with that frame's placement.
Run: python3 tools/build_walk_sheet.py   (needs numpy and pillow)
"""
from pathlib import Path
from PIL import Image
from keying import key

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'assets/characters/kitten'
CELL, PLATE, ZOOM, GROUND = 256, 1400, 1.9, 1150

def solid(im): return im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()

source = Image.open(ART / 'kitten-walk-source.png').convert('RGBA')
drawn = Image.open(ART / 'kitten-feeding-motion.webp').convert('RGBA')
cells = []
for i in range(4):
    frame = drawn.crop((i * CELL, 0, (i + 1) * CELL, CELL)); cells.append(frame)
    extra = next((ART / 'layers-source').glob(f'walk-{i + 1}{(i + 1) % 4 + 1}.*'), None)
    if not extra: continue
    w = source.width // 4
    box = solid(source.crop((i * w, 0, (i + 1) * w, source.height)))
    left, _, right, bottom = solid(frame)
    plate_left = (PLATE - int((box[2] - box[0]) * ZOOM)) // 2
    scale = (right - left) / ((box[2] - box[0]) * ZOOM)          # sheet pixels per 1400px-plate pixel
    size = round(PLATE * scale)
    art = Image.fromarray(key(extra)).convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
    cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    cell.paste(art, (round(left - plate_left * scale), round(bottom - GROUND * scale)))
    cells.append(cell)
# Halfway between standing and sitting. Its front paws land where the walking frames plant theirs.
HALF_SIT = {'paws': 644, 'cell_x': 185, 'height': 210}
art = Image.fromarray(key(next((ART / 'layers-source').glob('half-sit.*'))))
_, top, _, bottom = solid(art)
scale = HALF_SIT['height'] / (bottom - top)
size = round(art.width * scale)
art = art.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
cell.paste(art, (round(HALF_SIT['cell_x'] - HALF_SIT['paws'] * scale), round(CELL - bottom * scale)))
cells.append(cell)

sheet = Image.new('RGBA', (CELL * 4, CELL * 3), (0, 0, 0, 0))
for i, cell in enumerate(cells): sheet.paste(cell, (i % 4 * CELL, i // 4 * CELL))
sheet.save(ART / 'kitten-walk.webp', quality=90, method=6)
print(len(cells), 'frames')
