"""Cut the yarn ball out of its blue plate as a clean circle, leaving the loose strand behind
(a strand would whirl around the ball as it rolls). Run: python3 tools/build_ball.py [yarn-ball | yarn-ball-blue]
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from keying import key

ROOT = Path(__file__).resolve().parent.parent
import sys
NAME = sys.argv[1] if len(sys.argv) > 1 else 'yarn-ball'
art = key(ROOT / f'assets/objects/toys/source/{NAME}.jpeg', warm=1.0)
solid = art[..., 3] > 128
rows = np.where(solid.any(axis=1))[0]
top, bottom = rows[0], rows[-1]
widths = [(y, np.where(solid[y])[0]) for y in range(top, top + int((bottom - top) * 0.6))]
y, xs = max(widths, key=lambda w: w[1][-1] - w[1][0])
diameter = xs[-1] - xs[0]
cx, cy, r = (xs[0] + xs[-1]) / 2, top + diameter / 2, diameter / 2 - 1

big = Image.new('L', (2048, 2048), 0)
ImageDraw.Draw(big).ellipse([(cx - r) * 2, (cy - r) * 2, (cx + r) * 2, (cy + r) * 2], fill=255)
circle = np.asarray(big.resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))) / 255
art[..., 3] = (np.minimum(art[..., 3] / 255, circle) * 255).astype(np.uint8)
ball = Image.fromarray(art).crop((int(cx - r - 3), int(cy - r - 3), int(cx + r + 4), int(cy + r + 4)))
ball = ball.convert('RGBa').resize((96, 96), Image.LANCZOS).convert('RGBA')
ball.save(ROOT / f'assets/objects/toys/{NAME}.webp', quality=92, method=6)
print('ball', round(cx), round(cy), round(r))
