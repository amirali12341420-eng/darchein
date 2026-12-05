"""Rebuild the food atlas alpha: the generated file wrapped every treat in a half-transparent white glow.

A pixel belongs to a treat when it is coloured or darker than the glow; holes inside a treat (pale highlights)
are filled, then the edge is softened by a pixel. Run: python3 tools/clean_food_atlas.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
FOOD = ROOT / 'assets/objects/food'

src = Image.open(FOOD / 'food-atlas.png').convert('RGBA')
c = np.asarray(src).astype(np.float32)
rgb, alpha = c[..., :3], c[..., 3]
# Over the glow, colour fades to white as alpha drops; seen on black it is dark. Judge each pixel on mid-grey.
seen = rgb * (alpha[..., None] / 255) + 128 * (1 - alpha[..., None] / 255)
chroma = seen.max(axis=2) - seen.min(axis=2)
solid = ((chroma > 22) | (seen.mean(axis=2) < 150)) & (alpha > 150)

mask = Image.fromarray(solid.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5))
# fill holes: flood the background from a corner, everything not reached is treat
holes = mask.copy(); ImageDraw.floodfill(holes, (0, 0), 128)
mask = Image.fromarray(np.where(np.asarray(holes) == 128, 0, 255).astype(np.uint8))
mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.4))

out = np.dstack([rgb, np.asarray(mask)]).astype(np.uint8)
clean = Image.fromarray(out)
clean.save(FOOD / 'food-atlas.png')
small = clean.convert('RGBa').resize((768, 256), Image.LANCZOS).convert('RGBA')
small.save(FOOD / 'food-atlas.webp', quality=92, method=6)
print('saved', clean.size, small.size)
