"""Pack the «گل یا پوچ» poses into kitten-guess.webp.

Every pose was drawn as a pixel-aligned edit of the seated rig's base plate, so all of them share the rig's 1024px
frame: the sheet keeps one crop of that frame (the union of all poses) at the rig's scale, and the game draws a pose
inside the rig exactly where the seated kitten is. It also measures where the two closed paws are, for tapping.
Run: python3 tools/build_guess_sheet.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from keying import key

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/characters/kitten/layers-source'
SCALE = .56                    # same storage scale as the rig atlas
POSES = ['fists', 'behind', 'left-flower', 'left-empty', 'right-flower', 'right-empty']
PAD = 6

plates = {name: key(next(SRC.glob(f'golpooch-{name}.*'))) for name in POSES}
alpha = {name: p[:, :, 3] > 40 for name, p in plates.items()}
union = np.logical_or.reduce(list(alpha.values()))
ys, xs = np.where(union)
x0, y0 = max(0, xs.min() - PAD), max(0, ys.min() - PAD)
x1, y1 = min(1024, xs.max() + PAD + 1), min(1024, ys.max() + PAD + 1)
cw, ch = round((x1 - x0) * SCALE), round((y1 - y0) * SCALE)

sheet = Image.new('RGBA', (cw * len(POSES), ch), (0, 0, 0, 0))
for i, name in enumerate(POSES):
    art = Image.fromarray(plates[name]).crop((x0, y0, x1, y1))
    art = art.convert('RGBa').resize((cw, ch), Image.LANCZOS).convert('RGBA')
    sheet.paste(art, (i * cw, 0))
sheet.save(ROOT / 'assets/characters/kitten/kitten-guess.webp', quality=90, method=6)

# The forelegs are what the fists pose has and the hidden-paws pose does not; split them left and right.
# (colour difference, because one fist sits over the chest and does not change the outline)
diff = np.abs(plates['fists'][:, :, :3].astype(int) - plates['behind'][:, :, :3].astype(int)).sum(axis=2)
legs = alpha['fists'] & (diff > 90)
# paws only: below the chin and above the hind legs (tiny differences in the head and tail don't count)
rows = np.arange(1024)[:, None]
legs &= (rows > 450) & (rows < 660)
ly, lx = np.where(legs)
# split at the emptiest column between the two paws
cols = np.bincount(lx, minlength=1024)
lo, hi = int(np.percentile(lx, 25)), int(np.percentile(lx, 75))
middle = lo + int(np.argmin(cols[lo:hi + 1]))
paws = {}
for side, pick in (('left', lx < middle), ('right', lx >= middle)):
    sy, sx = ly[pick], lx[pick]
    top = sy < sy.min() + 110                    # the fist itself, not the whole arm
    paws[side] = {'x': int(sx[top].mean()), 'y': int(sy[top].mean()), 'r': int(max(np.ptp(sx[top]), np.ptp(sy[top])) / 2 + 18)}

info = {'cell': {'width': cw, 'height': ch}, 'crop': {'x': int(x0), 'y': int(y0)}, 'scale': SCALE,
        'frames': {name: i for i, name in enumerate(POSES)}, 'paws': paws}
(ROOT / 'src/game/kitten-guess.json').write_text(json.dumps(info, indent=1) + '\n')
print(json.dumps(info))
