"""The blue yarn ball is the terracotta one with its hue turned, so it rolls and lines up exactly the same.
Run after build_ball.py: python3 tools/build_blue_ball.py"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ball = Image.open(ROOT / 'assets/objects/toys/yarn-ball.webp').convert('RGBA')
alpha = ball.getchannel('A')
h, s, v = ball.convert('RGB').convert('HSV').split()
h = Image.fromarray(((np.asarray(h).astype(int) + 128) % 256).astype(np.uint8))      # orange -> sky blue
s = Image.fromarray((np.asarray(s) * 0.62).astype(np.uint8))                          # dustier
v = Image.fromarray(np.clip(np.asarray(v).astype(int) * 1.08, 0, 255).astype(np.uint8))
blue = Image.merge('HSV', (h, s, v)).convert('RGB')
blue.putalpha(alpha)
blue.save(ROOT / 'assets/objects/toys/yarn-ball-blue.webp', quality=92, method=6)
print('blue ball', blue.size)
