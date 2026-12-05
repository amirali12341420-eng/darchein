"""Cut the owner plates into torso, hair, face and a three-piece arm, and pack them into one atlas.
Run: python3 tools/build_owner_rig.py   (needs numpy and pillow)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from keying import key
from rig_pack import blend, cut, mask, pack

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/characters/owner/layers-source'
def plate(name): return key(next(SRC.glob(name + '.*')), warm=1.0)

torso = plate('torso')
# Hair that falls in front of the shoulder has to stay above the arm.
dark = (torso[..., :3].max(axis=2) < 118).astype(np.uint8) * 255
dark = np.asarray(Image.fromarray(dark).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))) / 255
HAIR = [(300, 150), (380, 250), (400, 300), (440, 345), (480, 330), (496, 380), (496, 500), (486, 560), (494, 600), (480, 650), (300, 650)]
parts = {'torso': (torso, .72), 'hair': (cut(torso, dark * mask(HAIR, 2)), .72)}

FACE = [(345, 190), (400, 175), (470, 180), (500, 215), (505, 290), (470, 330), (440, 330), (385, 285), (362, 245)]
for part, source in {'faceBlink': 'face-blink', 'faceJoy': 'face-joy', 'faceWorried': 'face-worried'}.items():
    if list(SRC.glob(source + '.*')): parts[part] = (cut(plate(source), mask(FACE, 5)), .72)

arm = plate('arm'); H, W = arm.shape[:2]; size = (W, H)
def disc(x, y, r, feather=2):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(feather))).astype(np.float32) / 255
ELBOW = (720, 482)
hand_m = mask([(0, 300), (396, 300), (400, 394), (402, 440), (398, 462), (340, 470), (338, 600), (0, 600)], .8, size)
hand = cut(arm, hand_m)
# a little wrist under the cuff so turning the hand never opens a gap
cap = np.zeros_like(arm); cap[..., :3] = arm[430, 350, :3]; cap[..., 3] = (disc(392, 428, 31) * 255).astype(np.uint8)
hand = blend(cap, hand, (hand[..., 3] / 255).astype(np.float32))
sleeve = cut(arm, 1 - hand_m)
left = mask([(0, 0), (ELBOW[0], 0), (ELBOW[0], H), (0, H)], 1, size)
fore = cut(sleeve, np.maximum(left, disc(*ELBOW, 82)))
upper = cut(sleeve, np.maximum(1 - left, disc(*ELBOW, 80)))
for name, art in {'hand': hand, 'forearm': fore, 'upperArm': upper}.items(): parts[name] = (art, .42)

pack(parts, ROOT / 'assets/characters/owner/owner-rig.webp', ROOT / 'src/game/owner-rig.json')
