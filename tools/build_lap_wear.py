"""Cut the hat, collar and bow out of Flow edits of the lap-nap plate, as layers that sit on that plate.

Each edit (layers-source/sit-lap-nap-wear-<item>.jpeg) is the lap-nap plate with one item added, pixel-aligned with it,
so the item is what changed. Only changes around the kitten count, which drops the JPEG noise elsewhere.
Run: python3 tools/build_lap_wear.py   (needs numpy and pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from keying import key

OWNER = Path(__file__).resolve().parents[1] / "assets/characters/owner"
SRC = OWNER / "layers-source"
# where the sleeping kitten lies on the 1024px plate
KITTEN = (240, 520, 660, 900)

base = key(SRC / "sit-lap-nap.jpeg").astype(np.int32)
for item in ("hat", "collar", "bow"):
    source = SRC / f"sit-lap-nap-wear-{item}.jpeg"
    if not source.exists():
        continue
    edit = key(source)
    diff = np.abs(edit[..., :3].astype(np.int32) - base[..., :3]).sum(axis=2)
    changed = np.zeros(diff.shape, np.uint8)
    x0, y0, x1, y1 = KITTEN
    changed[y0:y1, x0:x1] = (diff[y0:y1, x0:x1] > 70) * 255
    # drop specks, close small holes, then a soft edge
    m = Image.fromarray(changed).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(3))
    # parts of the item that happen to match the fur under them leave holes: fill everything the outline encloses
    outside = m.point(lambda v: 0 if v > 127 else 255)
    ImageDraw.floodfill(outside, (0, 0), 128)
    m = Image.fromarray(np.where(np.asarray(outside) == 128, 0, 255).astype(np.uint8))
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    # inside the item's outline, pixels the edit did not change (an ear in front of the hat) are left to the plate,
    # so recolouring the item never tints them
    m *= np.clip((diff - 18) / 30, 0, 1) * 0.85 + 0.15 * (diff > 18)
    layer = edit.copy()
    layer[..., 3] = (edit[..., 3] * m).astype(np.uint8)
    image = Image.fromarray(layer)
    image.thumbnail((640, 640), Image.Resampling.LANCZOS)  # same size as lap-nap-asleep.webp
    image.save(OWNER / f"lap-nap-wear-{item}.webp", quality=92, method=6)
    print(item, int((m > 0.5).sum()), "px")
