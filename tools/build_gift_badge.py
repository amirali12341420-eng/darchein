"""The «اولین هدیه» badge, made from art the game already has (all of it from Flow): the gold medal of the tic-tac-toe
badge with its face cleared, and Darchein's paw holding out the flower from the guessing-game sheet.
Writes assets/badges/badges-3.webp (one row of four 160px cells; the badge is cell 0, icon 20).
Run: python3 tools/build_gift_badge.py   (needs numpy and pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
CELL = 160
BIG = 4  # work at 4x, then scale down

medal = Image.open(ROOT / "assets/badges/badges-2.webp").convert("RGBA").crop((0, 0, CELL, CELL))
medal = medal.resize((CELL * BIG, CELL * BIG), Image.Resampling.LANCZOS)
centre, face_r = CELL * BIG / 2, 54 * BIG

# clear the face: keep its own colour and soft shading, take the symbol away
arr = np.asarray(medal).astype(np.float32)
yy, xx = np.mgrid[0:CELL * BIG, 0:CELL * BIG]
dist = np.hypot(xx - centre, yy - centre)
ring = (dist > face_r - 10 * BIG) & (dist < face_r - 4 * BIG)
face_colour = np.median(arr[ring][:, :3], axis=0)
shade = 1 - 0.05 * np.clip((dist / face_r) ** 2, 0, 1)
inside = np.clip((face_r - 3 * BIG - dist) / (2 * BIG), 0, 1)[..., None]
cleared = arr.copy()
cleared[..., :3] = arr[..., :3] * (1 - inside) + (face_colour * shade[..., None]) * inside
medal = Image.fromarray(cleared.astype(np.uint8))

# the paw holding out the flower (guess sheet frame 4, «right-flower»), reaching in from the lower left
sheet = Image.open(ROOT / "assets/characters/kitten/kitten-guess.webp").convert("RGBA")
paw = sheet.crop((4 * 368 + 262, 150, 4 * 368 + 368, 292))
# fade the forearm out where it would be cut by the crop
alpha = np.asarray(paw)[..., 3].astype(np.float32)
fade = np.clip((np.arange(paw.width) - 4) / 26, 0, 1)[None, :]
paw.putalpha(Image.fromarray((alpha * fade).astype(np.uint8)))
size = int(face_r * 1.45)
paw = paw.resize((size, int(size * paw.height / paw.width)), Image.Resampling.LANCZOS)
shadow = Image.new("RGBA", paw.size, (90, 60, 30, 0))
shadow.putalpha(paw.getchannel("A").point(lambda v: v * 0.25).filter(ImageFilter.GaussianBlur(3 * BIG)))
x, y = int(centre - size / 2 + 2 * BIG), int(centre - paw.height / 2 + 2 * BIG)
medal.alpha_composite(shadow, (x + 2 * BIG, y + 3 * BIG))
medal.alpha_composite(paw, (x, y))

out = Image.new("RGBA", (CELL * 4, CELL), (0, 0, 0, 0))
out.paste(medal.resize((CELL, CELL), Image.Resampling.LANCZOS), (0, 0))
out.save(ROOT / "assets/badges/badges-3.webp", quality=92, method=6)
print("badges-3", out.size)
