"""Cut the aligned kitten plates into puppet layers and pack them into one atlas.

Every plate shares one 1024px frame, so a part's plate position is also its rig position.
Run: python3 tools/build_kitten_rig.py   (needs numpy and pillow)
"""
from pathlib import Path
import numpy as np
from keying import key
from rig_pack import blend, cut, mask, pack

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/characters/kitten/layers-source'
SCALE = .56

def plate(name):
    return key(next(SRC.glob(name + '.*')))

JAW = [(367, 420), (380, 427), (400, 438), (420, 443), (450, 446), (480, 448), (510, 451), (530, 454), (546, 455), (562, 453), (576, 446), (586, 439)]
HEAD = [(0, 0), (1024, 0), (1024, 439)] + JAW[::-1] + [(0, 420)]
EAR_L = [(240, 60), (437, 60), (437, 186), (441, 205), (420, 231), (385, 243), (365, 262), (357, 285), (349, 303), (342, 322), (331, 344), (240, 344)]
EAR_R = [(524, 60), (524, 183), (555, 194), (583, 204), (605, 217), (625, 237), (640, 262), (652, 292), (720, 292), (720, 60)]
TAIL = [(722, 690), (719, 745), (712, 769), (695, 787), (670, 795), (617, 799), (590, 803), (560, 812), (540, 826), (525, 842), (514, 862), (508, 890), (500, 940), (820, 940), (820, 690)]
EYES = [(392, 285), (440, 262), (500, 262), (560, 275), (575, 262), (610, 250), (640, 268), (648, 300), (636, 350), (585, 362), (548, 352), (520, 376), (470, 382), (425, 368)]
FACE_YAWN = [(392, 262), (470, 236), (560, 240), (650, 246), (690, 296), (722, 352), (668, 424), (606, 474), (560, 506), (498, 494), (446, 444), (398, 384), (380, 318)]
MOUTH = [(496, 398), (530, 388), (560, 396), (600, 388), (608, 412), (590, 432), (560, 446), (520, 442), (496, 424)]

base = plate('base')
head_m, ear_l, ear_r = mask(HEAD, .8), mask(EAR_L, 1.6), mask(EAR_R, 1.6)

def from_cut(line):
    """Distance of every plate pixel from the line an ear is cut along (where it meets the skull)."""
    yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32)
    best = np.full((1024, 1024), 1e9, np.float32)
    for (x1, y1), (x2, y2) in zip(line, line[1:]):
        dx, dy = x2 - x1, y2 - y1
        t = np.clip(((xx - x1) * dx + (yy - y1) * dy) / (dx * dx + dy * dy), 0, 1)
        best = np.minimum(best, np.hypot(xx - x1 - t * dx, yy - y1 - t * dy))
    return best

# The ears' roots stay drawn on the head and the moving ear fades in above them, so a folded ear
# never shows the straight line it was cut along. Ear: transparent at the cut, solid 24px out.
# Head: keeps the real ear root up to 16px from the cut, then melts into the earless skull by 28px.
ear_in = {'l': from_cut(EAR_L[2:11]), 'r': from_cut(EAR_R[1:8])}
ear_fade = {k: np.clip((d - 3) / 21, 0, 1) for k, d in ear_in.items()}
root_keep = {k: 1 - np.clip((d - 16) / 12, 0, 1) for k, d in ear_in.items()}
ears = np.clip(ear_l * (1 - root_keep['l']) + ear_r * (1 - root_keep['r']), 0, 1)

parts = {}
parts['tail'] = cut(base, mask(TAIL, .8))
body = plate('no-tail')
# Fur hidden behind the chin, darkened to match the shadow the head casts on it.
neck = plate('neck'); neck[..., :3] = (neck[..., :3] * [.87, .83, .79]).astype(np.uint8)
parts['body'] = blend(body, neck, head_m)
parts['head'] = cut(blend(plate('no-ears'), base, 1 - ears), head_m)
parts['earLeft'] = cut(base, ear_l * ear_fade['l'])
parts['earRight'] = cut(base, ear_r * ear_fade['r'])
for part, source in {'eyesHalf': 'eyes-half', 'eyesClosed': 'eyes-closed', 'eyesUp': 'eyes-up'}.items():
    if list(SRC.glob(source + '.*')): parts[part] = cut(plate(source), mask(EYES, 5))
parts['mouthSmile'] = cut(plate('eyes-closed'), mask(MOUTH, 4))
parts['mouthOpen'] = cut(plate('mouth-open'), mask(MOUTH, 4))
parts['faceYawn'] = cut(plate('yawn'), mask(FACE_YAWN, 6))
for part, source in {'faceSick': 'sick', 'faceYuck': 'yuck', 'faceAngry': 'angry'}.items():
    if list(SRC.glob(source + '.*')): parts[part] = cut(plate(source), mask(FACE_YAWN, 6))
# Dust from play: whatever the dirty edit changed, split at the jaw so it follows the head.
if list(SRC.glob('dirty.*')):
    dirty = plate('dirty')
    change = np.abs(dirty[..., :3].astype(int) - base[..., :3].astype(int)).sum(axis=2) > 36
    change &= (dirty[..., 3] > 200) & (base[..., 3] > 200)
    from PIL import Image, ImageFilter
    dust = np.asarray(Image.fromarray(change.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(2))) / 255
    parts['dirtHead'] = cut(dirty, dust * head_m)
    parts['dirtBody'] = cut(dirty, dust * (1 - head_m))

# Shop wearables: what each edit added, kept to the area the item can be in.
WEAR = {
    'wearCollar': ('wear-collar', [(330, 400), (690, 400), (690, 620), (330, 620)], False),
    'wearBow': ('wear-bow', [(330, 400), (690, 400), (690, 620), (330, 620)], False),
    'wearHat': ('wear-hat', [(330, 0), (700, 0), (700, 330), (330, 330)], True),
}
for part, (source, area, on_head) in WEAR.items():
    if not list(SRC.glob(source + '.*')): continue
    worn = plate(source)
    change = np.abs(worn[..., :3].astype(int) - base[..., :3].astype(int)).sum(axis=2) > 60
    change |= (worn[..., 3] > 128) & (base[..., 3] < 128)
    from PIL import Image, ImageDraw, ImageFilter
    m = Image.fromarray(change.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(5))
    holes = m.copy(); ImageDraw.floodfill(holes, (0, 0), 128)
    m = np.asarray(Image.fromarray(np.where(np.asarray(holes) == 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) / 255
    parts[part] = cut(worn, m * mask(area, 2) * (head_m if on_head else 1))

pack({name: (art, SCALE) for name, art in parts.items()},
     ROOT / 'assets/characters/kitten/kitten-rig.webp', ROOT / 'src/game/kitten-rig.json')
