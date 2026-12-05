"""Cut the cat bed, the curled-up sleeper and the blanket into layers that stack on the same plate.

bed-empty, bed-sleeper and bed-blanket are three edits of one picture, so each layer is simply what the next
edit added: the sleeper is where bed-sleeper differs from bed-empty, the blanket where bed-blanket differs from
bed-sleeper. Run: python3 tools/build_bedroom.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from keying import key
from rig_pack import cut, pack

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/objects/bedroom/source'
def plate(name): return key(next(SRC.glob(name + '.*')), warm=1.0)

empty, sleeper, blanket = plate('bed-empty'), plate('bed-sleeper'), plate('bed-blanket')

def added(after, before, grow=2):
    change = np.abs(after[..., :3].astype(int) - before[..., :3].astype(int)).sum(axis=2) > 54
    change |= (after[..., 3] > 128) & (before[..., 3] < 128)
    m = Image.fromarray(change.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5))
    m = m.filter(ImageFilter.MaxFilter(grow * 2 + 1)).filter(ImageFilter.MinFilter(grow * 2 + 1))
    # fill holes where the new layer's colour happens to match what was under it
    holes = m.copy(); ImageDraw.floodfill(holes, (0, 0), 128)
    m = Image.fromarray(np.where(np.asarray(holes) == 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    return np.asarray(m).astype(np.float32) / 255

parts = {'bed': (empty, .5), 'sleeper': (cut(sleeper, added(sleeper, empty)), .5), 'blanket': (cut(blanket, added(blanket, sleeper)), .5)}
json_path = ROOT / 'src/game/bedroom.json'
pack(parts, ROOT / 'assets/objects/bedroom/bedroom-props.webp', json_path)

ys, xs = np.where(empty[..., 3] > 128)
info = json.loads(json_path.read_text())
info.update(bedWidth=int(xs.max() - xs.min()), bedCentre=float((xs.max() + xs.min()) / 2), bedBottom=int(ys.max()))
json_path.write_text(json.dumps(info, indent=1) + '\n')
print('bed', info['bedWidth'], info['bedCentre'], info['bedBottom'])
