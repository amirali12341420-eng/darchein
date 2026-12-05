"""Shop art: decor and the feather wand in one atlas, plus a small thumbnail per shop card.

Wearables are drawn on the seated kitten (see build_kitten_rig.py); their thumbnails are crops of those plates.
Run: python3 tools/build_shop.py   (after build_ball.py and build_blue_ball.py)
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from keying import key
from rig_pack import pack

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/objects/shop/source'
KITTEN = ROOT / 'assets/characters/kitten/layers-source'
THUMBS = ROOT / 'assets/shop'
THUMBS.mkdir(exist_ok=True)

def plate(folder, name, warm=1.0): return key(next(folder.glob(name + '.*')), warm=warm)

def thumb(art, name, box=None):
    im = Image.fromarray(art)
    im = im.crop(box or im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    im.thumbnail((144, 144), Image.LANCZOS)
    im.save(THUMBS / f'{name}.webp', quality=88, method=6)

parts = {}
wand = plate(SRC, 'wand')
solid = wand[..., 3] > 128
ys, xs = np.where(solid)
# grip: the stick's lower end; tip: the feather bunch, the most saturated colour on the toy
grip = int(np.argmax(xs + ys))
sat = wand[..., :3].max(axis=2).astype(int) - wand[..., :3].min(axis=2)
feather = solid & (sat > 70) & (xs.mean() > 0)
fy, fx = np.where(feather & (np.arange(1024)[None, :] < xs.mean()))
crop_x, crop_y = xs.min(), ys.min()
parts['wand'] = (wand, 1.0)
for name in ('plant', 'rug'):
    if list(SRC.glob(name + '.*')):
        parts[name] = (plate(SRC, name), 0.5)
        thumb(parts[name][0], name)
json_path = ROOT / 'src/game/shop.json'
pack(parts, ROOT / 'assets/objects/shop/shop-props.webp', json_path)
info = json.loads(json_path.read_text())
f = info['frames']['wand']
info['wandGrip'] = {'x': int(xs[grip] - f['x']), 'y': int(ys[grip] - f['y'])}
info['wandTip'] = {'x': int(fx.mean() - f['x']), 'y': int(fy.mean() - f['y'])}
json_path.write_text(json.dumps(info, indent=1) + '\n')
thumb(wand, 'wand')

for name, box in {'collar': (330, 300, 690, 640), 'bow': (330, 300, 690, 640), 'hat': (300, 20, 720, 440)}.items():
    if list(KITTEN.glob(f'wear-{name}.*')): thumb(plate(KITTEN, f'wear-{name}', .86), name, box)
blue = Image.open(ROOT / 'assets/objects/toys/yarn-ball-blue.webp').convert('RGBA')
blue.save(THUMBS / 'blue-yarn.webp', quality=88, method=6)
print('wand grip', info['wandGrip'], 'tip', info['wandTip'], sorted(p.name for p in THUMBS.iterdir()))
