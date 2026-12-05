"""Bathroom layers: the tub, the kitten in it, the foam, the sponge, and three whole-kitten poses (wet, shake,
towel) drawn on the seated rig's plate so they stand exactly where the rig stands.

tub, tub-bather and tub-foam are successive edits of one picture; each layer is what the next edit added.
Run: python3 tools/build_bath.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from keying import key
from rig_pack import cut, pack

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/objects/bath/source'
KITTEN = ROOT / 'assets/characters/kitten/layers-source'
def plate(folder, name, warm=1.0): return key(next(folder.glob(name + '.*')), warm=warm)

def added(after, before, grow=2):
    change = np.abs(after[..., :3].astype(int) - before[..., :3].astype(int)).sum(axis=2) > 54
    change |= (after[..., 3] > 128) & (before[..., 3] < 128)
    m = Image.fromarray(change.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5))
    m = m.filter(ImageFilter.MaxFilter(grow * 2 + 1)).filter(ImageFilter.MinFilter(grow * 2 + 1))
    holes = m.copy(); ImageDraw.floodfill(holes, (0, 0), 128)
    m = Image.fromarray(np.where(np.asarray(holes) == 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    return np.asarray(m).astype(np.float32) / 255

tub, bather, foam = plate(SRC, 'tub-empty'), plate(SRC, 'tub-bather'), plate(SRC, 'tub-foam')
sponge = plate(SRC, 'sponge')
ys, xs = np.where(sponge[..., 3] > 128)
parts = {
    'tub': (tub, .5), 'bather': (cut(bather, added(bather, tub)), .5), 'foam': (cut(foam, added(foam, bather)), .5),
    'sponge': (sponge, 46 / (xs.max() - xs.min())),
    'wet': (plate(KITTEN, 'wet', .86), .5), 'shake': (plate(KITTEN, 'shake', .86), .5), 'towel': (plate(KITTEN, 'towel', .86), .5),
}
json_path = ROOT / 'src/game/bath.json'
pack(parts, ROOT / 'assets/objects/bath/bath-props.webp', json_path)
ys, xs = np.where(tub[..., 3] > 128)
info = json.loads(json_path.read_text())
info.update(tubWidth=int(xs.max() - xs.min()), tubCentre=float((xs.max() + xs.min()) / 2), tubBottom=int(ys.max()))
json_path.write_text(json.dumps(info, indent=1) + '\n')
print('tub', info['tubWidth'], info['tubCentre'], info['tubBottom'])

room = Image.open(next((ROOT / 'assets/environment/bathroom/source').glob('bathroom.*'))).convert('RGB')
room.save(ROOT / 'assets/environment/bathroom/bathroom.webp', quality=86, method=6)
