"""Put the shop wearables on every sprite frame, not only on the seated rig.

Seven key poses were edited in Flow to wear the items (one edit with hat + collar, one with the bow tie). The
accessory is whatever an edit added. Every other frame borrows the accessory of its key pose, moved and turned to
where that frame's head is, found by matching the head area. Output: one overlay sheet per kitten sheet and item,
laid out exactly like the kitten sheet, so the game can show frame N of both together.

Run: python3 tools/build_wear_frames.py   (needs numpy and pillow)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from keying import key_array

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'assets/characters/kitten'
SRC = ART / 'wear/source'
SHEETS = {
    'walk': (ART / 'kitten-walk.webp', 256, 256),
    'motion': (ART / 'kitten-feeding-motion.webp', 256, 256),
    'play': (ART / 'kitten-play.webp', 384, 288),
}
# key pose -> (sheet, frame)
KEYS = {'walk0': ('walk', 0), 'halfsit': ('walk', 8), 'sniff': ('motion', 6), 'crouch': ('play', 0),
        'leap': ('play', 2), 'pin': ('play', 3), 'bat': ('play', 4)}
# every frame that should wear items, and the key poses it may borrow them from (best head match wins)
FRAMES = {('walk', i): ('walk0',) for i in range(8)} | {('walk', 8): ('halfsit',)} \
    | {('motion', 4): ('walk0', 'halfsit'), ('motion', 5): ('halfsit', 'sniff'), ('motion', 6): ('sniff',), ('motion', 7): ('sniff',)} \
    | {('play', 0): ('crouch',), ('play', 1): ('crouch',), ('play', 5): ('crouch', 'pin'), ('play', 2): ('leap',), ('play', 3): ('pin',), ('play', 4): ('bat',)}
ITEMS = ('hat', 'collar', 'bow')

sheets = {name: Image.open(path).convert('RGBA') for name, (path, _, _) in SHEETS.items()}

def cell(sheet, index):
    image = sheets[sheet]; _, w, h = SHEETS[sheet]; cols = image.width // w
    return image.crop((index % cols * w, index // cols * h, index % cols * w + w, index // cols * h + h))

def components(mask):
    """Connected regions of a boolean mask, largest first, as boolean masks."""
    m = Image.fromarray(mask.astype(np.uint8) * 255)
    found, work = [], np.array(mask)
    while work.any():
        y, x = np.argwhere(work)[0]
        filled = m.copy(); ImageDraw.floodfill(filled, (int(x), int(y)), 128)
        region = np.asarray(filled) == 128
        found.append(region); work &= ~region; m = Image.fromarray(np.where(region, 0, np.asarray(m)).astype(np.uint8))
    return sorted(found, key=lambda r: -r.sum())

def added(edit, ref):
    """What the edit added, with a soft edge. Small specks (redrawn fur) are dropped."""
    change = np.abs(edit[..., :3].astype(int) - ref[..., :3].astype(int)).sum(axis=2) > 70
    change = np.asarray(Image.fromarray(change.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5))) > 0
    keep = [r for r in components(change) if r.sum() > 350]
    return keep

def overlay(edit, region):
    """The added region of an edit, with its colour cleaned of the blue plate where it meets the background."""
    keyed = key_array(edit, .9)
    m = np.asarray(Image.fromarray(region.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2)))
    keyed[..., 3] = np.minimum(keyed[..., 3], m)
    return keyed

def key_overlays(key):
    sheet, index = KEYS[key]
    _, w, h = SHEETS[sheet]
    zoom = 1024 / w
    ref_cell = cell(sheet, index).resize((1024, round(h * zoom)), Image.LANCZOS)
    plate = Image.new('RGBA', ref_cell.size, (0, 0, 255, 255)); plate.alpha_composite(ref_cell)
    ref = np.asarray(plate.convert('RGB'))
    def load(tag):
        im = Image.open(next(SRC.glob(f'{key}-{tag}.*'))).convert('RGB')
        if im.width == im.height and ref_cell.height < ref_cell.width:
            # wide poses were sent padded to a square; cut the padding back off
            im = im.resize((1024, 1024), Image.LANCZOS)
            pad = (1024 - ref_cell.height) // 2
            im = im.crop((0, pad, 1024, pad + ref_cell.height))
        return np.asarray(im.resize(ref_cell.size, Image.LANCZOS))
    result = {}
    a = load('a')
    b = load('b') if list(SRC.glob(f'{key}-b.*')) else None
    regions = added(a, ref)
    if regions:
        # the hat is the added region highest in the picture, the collar (with its bell) the rest
        regions.sort(key=lambda r: np.argwhere(r)[:, 0].mean())
        if key == 'pin' and len(regions) == 1:
            # The tip of this hat and the top of the strap touch in the source edit.
            # Split the keyed overlay at their join in the pin frame before transferring it to stretch.
            split = round(204 * zoom)
            combined = overlay(a, regions[0])
            hat = combined.copy()
            hat[split:, :, 3] = 0
            collar = combined.copy()
            collar[:split, :, 3] = 0
            result.update(hat=hat, collar=collar)
        else:
            result['hat'] = overlay(a, regions[0])
            result['collar'] = overlay(a, np.any(regions[1:], axis=0)) if len(regions) > 1 else None
    bow = added(b, ref) if b is not None else []
    result['bow'] = overlay(b, np.any(bow, axis=0)) if bow else None
    # back to cell size, alpha from the soft mask
    back = {}
    for item, art in result.items():
        if art is None: continue
        im = Image.fromarray(art.astype(np.uint8), 'RGBA')
        back[item] = im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    return back

def head_box(overlays, w, h):
    boxes = [o.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox() for o in overlays.values()]
    boxes = [b for b in boxes if b]
    l, t = min(b[0] for b in boxes), min(b[1] for b in boxes)
    r, bt = max(b[2] for b in boxes), max(b[3] for b in boxes)
    pad = 26
    return max(0, l - pad), max(0, t - pad), min(w, r + pad), min(h, bt + pad)

def gray(im):
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    return a[..., :3].mean(axis=2) * (a[..., 3] / 255) + 40 * (1 - a[..., 3] / 255)

def match(key_cell, frame_cell, box):
    """Shift and turn that carries the key pose's head area onto the frame's head: a coarse search, then a fine one."""
    l, t, r, b = box
    cx, cy = (l + r) / 2, (t + b) / 2
    target = gray(frame_cell)
    def score(angle, dx, dy):
        if l + dx < 0 or t + dy < 0 or r + dx > target.shape[1] or b + dy > target.shape[0]: return -1e9
        patch = turned[angle]
        q = target[t + dy:b + dy, l + dx:r + dx]; q = q - q.mean()
        return (patch * q).sum() / (np.sqrt((patch * patch).sum() * (q * q).sum()) + 1e-6)
    turned = {}
    for angle in range(-30, 31, 2):
        p = gray(key_cell.rotate(angle, resample=Image.BILINEAR, center=(cx, cy)).crop(box)); turned[angle] = p - p.mean()
    best = max(((score(a, dx, dy), dx, dy, a) for a in range(-30, 31, 6) for dy in range(-70, 71, 5) for dx in range(-70, 71, 5)))
    _, bx, by, ba = best
    best = max(((score(a, dx, dy), dx, dy, a) for a in range(max(-30, ba - 6), min(30, ba + 6) + 1, 2)
                for dy in range(by - 5, by + 6) for dx in range(bx - 5, bx + 6)))
    return best, (cx, cy)

key_art = {key: key_overlays(key) for key in KEYS if list(SRC.glob(f'{key}-a.*'))}
out = {(sheet, item): Image.new('RGBA', sheets[sheet].size, (0, 0, 0, 0)) for sheet in SHEETS for item in ITEMS}
for (sheet, index), candidates in FRAMES.items():
    candidates = [c for c in candidates if c in key_art]
    if not candidates: continue
    key = candidates[0]
    _, w, h = SHEETS[sheet]
    overlays = key_art[key]
    key_sheet, key_index = KEYS[key]
    box = head_box(overlays, w, h)
    if (sheet, index) == (key_sheet, key_index):
        moves = (1.0, 0, 0, 0); centre = (0, 0)
    else:
        # try every key pose of the same size and keep the one whose head lines up best
        best = None
        for other in candidates:
            o_sheet, o_index = KEYS[other]
            if SHEETS[o_sheet][1:] != (w, h): continue
            o_box = head_box(key_art[other], w, h)
            found, o_centre = match(cell(o_sheet, o_index), cell(sheet, index), o_box)
            if best is None or found[0] > best[0][0]: best = (found, o_centre, other)
        moves, centre, key = best
        overlays = key_art[key]
        if moves[0] < 0.7:
            print(f'{sheet}:{index} no reliable head match ({moves[0]:.2f}); left bare')
            continue
    _, dx, dy, angle = moves
    cols = sheets[sheet].width // w
    for item, art in overlays.items():
        placed = art.rotate(angle, resample=Image.BICUBIC, center=centre) if angle else art
        canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        canvas.paste(placed, (dx, dy), placed)
        out[(sheet, item)].paste(canvas, (index % cols * w, index // cols * h))
    print(f'{sheet}:{index} <- {key}  shift {dx},{dy}  turn {angle}  score {moves[0]:.2f}')
dest = ART / 'wear'
for (sheet, item), image in out.items():
    image.save(dest / f'{sheet}-{item}.webp', quality=90, method=6)
print('saved', len(out), 'overlay sheets')
