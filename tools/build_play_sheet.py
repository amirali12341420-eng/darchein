"""Pack the ball-play poses (crouch, wiggle, leap, pin, bat) into kitten-play.webp and measure where their paws are.

They were drawn from the standing reference, so they share the walk frames' scale. Grounded poses line up the tip
of the front paw; the leap is centred and lifted. Run: python3 tools/build_play_sheet.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from keying import key

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'assets/characters/kitten'
W, H, TOE_X = 384, 288, 300
PLATE_SCALE = 0.357            # cell pixels per 1024px plate pixel, same as the walk frames
# Each pose came back at a slightly different size; these factors match the head sizes.
POSES = {'crouch': 1.0, 'wiggle': 1.0, 'leap': 0.91, 'pin': 0.8, 'bat': 0.96, 'stretch': 0.94}

def mask(im): return np.asarray(im.getchannel('A')) > 60

def toe(a):
    rows = np.where(a.any(axis=1))[0]
    low = a[rows[-1] - max(4, (rows[-1] - rows[0]) // 14):rows[-1] + 1]
    return int(np.where(low.any(axis=0))[0][-1]), int(rows[-1])

sheet = Image.new('RGBA', (W * len(POSES), H), (0, 0, 0, 0))
info = {'cell': {'width': W, 'height': H}, 'frames': {}}
for i, (name, match) in enumerate(POSES.items()):
    art = Image.fromarray(key(next((ART / 'layers-source').glob(f'play-{name}.*'))))
    size = round(art.width * PLATE_SCALE * match)
    art = art.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
    a = mask(art); ys, xs = np.where(a)
    if name == 'leap':
        at = (round(W / 2 - (xs.min() + xs.max()) / 2), round(H * 0.84 - ys.max()))
    else:
        x, bottom = toe(a); at = (TOE_X - x, H - 1 - bottom)
    sheet.paste(art, (i * W + at[0], at[1]))
    placed = mask(sheet.crop((i * W, 0, (i + 1) * W, H)))
    ys, xs = np.where(placed)
    # the front-most point of the silhouette below its middle: the swiping or reaching paw
    lower = ys > (ys.min() + ys.max()) / 2
    reach_x = int(xs[lower].max()); reach_y = int(ys[lower][xs[lower].argmax()])
    info['frames'][name] = {'index': i, 'reach': {'x': reach_x - W / 2, 'y': reach_y - H}, 'clipped': bool(placed[:, 0].any() or placed[:, -1].any() or placed[0].any())}
sheet.save(ART / 'kitten-play.webp', quality=90, method=6)
(ROOT / 'src/game/kitten-play.json').write_text(json.dumps(info, indent=1) + '\n')
print(json.dumps(info['frames']))
