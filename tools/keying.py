"""Blue-plate keying. Art contains no blue-dominant colour, so blue excess is exactly the plate showing through."""
import numpy as np
from PIL import Image, ImageFilter

def key(path, size=1024, warm=.86):
    im = Image.open(path).convert('RGB')
    if im.width == im.height and im.width != size: im = im.resize((size, size), Image.LANCZOS)
    return key_array(np.asarray(im), warm)

def key_array(rgb, warm=.86):
    """key() for an image already in memory, as an RGB uint8 array."""
    c = np.asarray(rgb).astype(np.float32)
    excess = np.clip(c[..., 2] - np.maximum(c[..., 0], c[..., 1]), 0, 255)
    a = 1 - np.clip((excess - 4) / 200, 0, 1)
    a = np.clip((a - .12) / .8, 0, 1)
    bg = np.array([0, 3, 253], np.float32)
    f = np.clip((c - (1 - a[..., None]) * bg) / np.maximum(a[..., None], .08), 0, 255)
    # JPEG smears the plate's blue a few pixels into the outline: cap blue near the edge only.
    solid = Image.fromarray((a >= .995).astype(np.uint8) * 255)
    edge = np.asarray(solid.filter(ImageFilter.MinFilter(11))) == 0
    f[..., 2] = np.where(edge, np.minimum(f[..., 2], f[..., 1] * warm), f[..., 2])
    # lost green in the same band reads as purple: pull it back toward red
    f[..., 1] = np.where(edge, np.maximum(f[..., 1], f[..., 0] * .70), f[..., 1])
    return np.dstack([f, a * 255]).astype(np.uint8)

def on(arr, colour=(176, 141, 98)):
    im = Image.fromarray(arr, 'RGBA'); p = Image.new('RGBA', im.size, colour + (255,)); p.alpha_composite(im); return p.convert('RGB')
