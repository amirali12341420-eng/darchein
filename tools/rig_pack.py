"""Shared helpers: soft masks, layer cutting and atlas packing."""
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

def mask(points, feather=1.2, size=(1024, 1024)):
    big = Image.new('L', (size[0] * 2, size[1] * 2), 0)
    ImageDraw.Draw(big).polygon([(x * 2, y * 2) for x, y in points], fill=255)
    return np.asarray(big.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(feather))).astype(np.float32) / 255

def cut(art, m):
    out = art.copy(); out[..., 3] = (art[..., 3] * m).astype(np.uint8); return out

def blend(a, b, m):
    """b over a through m, on premultiplied colour so soft edges stay clean."""
    m = m[..., None]; pa, pb = a.astype(np.float32), b.astype(np.float32)
    aa, ab = pa[..., 3:] / 255, pb[..., 3:] / 255
    alpha = aa * (1 - m) + ab * m
    rgb = (pa[..., :3] * aa * (1 - m) + pb[..., :3] * ab * m) / np.maximum(alpha, 1e-3)
    return np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)

def pack(parts, image_path, json_path, width=1024, quality=90):
    """parts: {name: (rgba array, texture pixels per source pixel)}"""
    cells = {}
    for name, (art, scale) in parts.items():
        im = Image.fromarray(art); box = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
        im = im.crop(box); w, h = round(im.width * scale), round(im.height * scale)
        cells[name] = (box, scale, im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'))
    frames, x, y, row = {}, 0, 0, 0
    for name in sorted(cells, key=lambda n: -cells[n][2].height):
        box, scale, im = cells[name]
        if x + im.width + 2 > width: x, y, row = 0, y + row + 2, 0
        frames[name] = {'u': x, 'v': y, 'w': im.width, 'h': im.height, 'x': box[0], 'y': box[1], 'scale': scale}
        x += im.width + 2; row = max(row, im.height)
    sheet = Image.new('RGBA', (width, y + row), (0, 0, 0, 0))
    for name, f in frames.items(): sheet.paste(cells[name][2], (f['u'], f['v']))
    sheet.save(image_path, quality=quality, method=6)
    json_path.write_text(json.dumps({'frames': frames}, indent=1) + '\n')
    print(image_path.name, sheet.size, image_path.stat().st_size // 1024, 'KB', list(frames))
