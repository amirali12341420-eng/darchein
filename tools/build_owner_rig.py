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
parts = {'torso': (torso, .72)}
# The curtain of long hair on her left side sits above the arm, so the upper arm comes out from behind it as she reaches.
HAIR = [(290, 320), (446, 320), (456, 440), (450, 600), (440, 760), (420, 860), (290, 860)]
if HAIR:
    dark = (torso[..., :3].max(axis=2) < 118).astype(np.uint8) * 255
    dark = np.asarray(Image.fromarray(dark).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))) / 255
    parts['hair'] = (cut(torso, dark * mask(HAIR, 4)), .72)

# Faces: every expression plate is the body plate with only the face changed, so the face patch is wherever any of
# them differs from the body, inside the head, grown a little and feathered so its edge never shows.
FACES = {'faceBlink': 'face-blink', 'faceJoy': 'face-joy', 'faceWorried': 'face-worried', 'faceSurprised': 'face-surprised'}
HEAD = (300, 110, 640, 430)
faces = {part: plate(source) for part, source in FACES.items() if list(SRC.glob(source + '.*'))}
changed = np.zeros(torso.shape[:2], bool)
for art in faces.values():
    diff = np.abs(art[..., :3].astype(int) - torso[..., :3].astype(int)).sum(axis=2) > 60
    changed |= diff
box = np.zeros_like(changed); box[HEAD[1]:HEAD[3], HEAD[0]:HEAD[2]] = True
face_m = Image.fromarray((changed & box).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MaxFilter(9))
face_m = np.asarray(face_m.filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
for part, art in faces.items():
    parts[part] = (cut(art, face_m), .72)

arm = plate('arm'); H, W = arm.shape[:2]; size = (W, H)
def disc(x, y, r, feather=2):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(feather))).astype(np.float32) / 255
# Joints measured on the arm plate: shoulder (900, 450), elbow (600, 585), wrist (300, 560), palm (175, 550).
ELBOW = (600, 585)
hand_m = mask([(0, 300), (300, 300), (306, 520), (308, 560), (304, 640), (0, 700)], .8, size)
hand = cut(arm, hand_m)
# The hand carries the real wrist a little way up under the forearm, so turning it never opens a gap. Only the inside
# of the wrist goes along (the arm shrunk 10px from its outline): turned, it stays hidden under the forearm instead of
# showing a bump or a second outline. A flat-colour disc used to do this and showed as a knob and a seam.
inside = np.asarray(Image.fromarray(arm[..., 3]).filter(ImageFilter.MinFilter(21)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32) / 255
reach_in = mask([(290, 300), (338, 300), (338, 760), (290, 760)], 3, size)
hand = cut(arm, np.maximum(hand_m, inside * reach_in))
sleeve = cut(arm, 1 - hand_m)
left = mask([(0, 0), (ELBOW[0], 0), (ELBOW[0], H), (0, H)], 1, size)
fore = cut(sleeve, np.maximum(left, disc(*ELBOW, 62)))
upper = cut(sleeve, np.maximum(1 - left, disc(*ELBOW, 60)))
# The drawn shoulder is a big round cap; fade the upper arm out before it so the arm comes out from behind her hair.
fade = np.clip((885 - np.arange(W, dtype=np.float32)) / 30, 0, 1)[None, :]
upper = cut(upper, fade)
# The drawn deltoid bulges far above the line from the elbow to the shoulder joint; keep the upper arm a tapered tube
# there so nothing round swings out over her chest when the arm points down.
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
line = 525 - (xx - 600) * 0.25
hump = np.clip((yy - (line - 10)) / 14, 0, 1)
upper = cut(upper, np.where(xx > 660, hump, 1))
for name, art in {'hand': hand, 'forearm': fore, 'upperArm': upper}.items(): parts[name] = (art, .42)

pack(parts, ROOT / 'assets/characters/owner/owner-rig.webp', ROOT / 'src/game/owner-rig.json')
