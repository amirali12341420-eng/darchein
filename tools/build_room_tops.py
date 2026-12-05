"""Build the wall-and-ceiling strip that sits above each 720x900 room, so the room fills a tall phone screen.

Flow extended each room upward (assets/environment/<room>/source/<room>-tall.jpeg): a 1024 square whose lower
654 px are the top of the room as the game shows it and whose top 370 px are new. The strip is the new part plus a
short overlap that fades into the room, scaled to the game's 720 px width. The night bedroom strip is the day strip
with the same per-channel colour shift that turns the day bedroom into the night one.
Run: python3 tools/build_room_tops.py
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ENV = ROOT / 'assets/environment'
EXTRA = 260                  # world pixels above the room
NEW = round(EXTRA * 1024 / 720)
OVERLAP = 60                 # square pixels blended into the room

def shown(path):
    im = Image.open(path).convert('RGB')
    s = max(720 / im.width, 900 / im.height)
    w, h = round(im.width * s), round(im.height * s)
    return im.resize((w, h), Image.LANCZOS).crop(((w - 720) // 2, (h - 900) // 2, (w - 720) // 2 + 720, (h - 900) // 2 + 900))

def strip(room, background, tall_name=None):
    tall = ENV / room / 'source' / (tall_name or f'{room}-tall.jpeg')
    if not tall.exists():
        return None
    out = Image.open(tall).convert('RGB').resize((1024, 1024), Image.LANCZOS)
    # match the colours of the kept part to the original room, in case Flow drifted
    original = shown(background).resize((1024, 1280), Image.LANCZOS).crop((0, 0, 1024, 1024 - NEW))
    kept = np.asarray(out.crop((0, NEW, 1024, 1024)), np.float32)
    ref = np.asarray(original, np.float32)
    gain = (ref.reshape(-1, 3).mean(0) + 1) / (kept.reshape(-1, 3).mean(0) + 1)
    top = np.clip(np.asarray(out.crop((0, 0, 1024, NEW + OVERLAP)), np.float32) * gain, 0, 255).astype(np.uint8)
    art = Image.fromarray(top).resize((720, round((NEW + OVERLAP) * 720 / 1024)), Image.LANCZOS).convert('RGBA')
    a = np.asarray(art).copy()
    fade = a.shape[0] - EXTRA
    a[EXTRA:, :, 3] = (np.linspace(255, 0, fade)[:, None]).astype(np.uint8)
    return Image.fromarray(a)

def save(img, path):
    img.save(path, quality=88, method=6)
    print(path.relative_to(ROOT), img.size)

kitchen = strip('kitchen', ENV / 'kitchen/kitchen-background.webp')
if kitchen: save(kitchen, ENV / 'kitchen/kitchen-top.webp')
bathroom = strip('bathroom', ENV / 'bathroom/bathroom.webp')
if bathroom: save(bathroom, ENV / 'bathroom/bathroom-top.webp')
day = strip('bedroom', ENV / 'bedroom/bedroom-day.webp')
if day:
    save(day, ENV / 'bedroom/bedroom-day-top.webp')
    d = np.asarray(shown(ENV / 'bedroom/bedroom-day.webp'), np.float32).reshape(-1, 3)
    n = np.asarray(shown(ENV / 'bedroom/bedroom-night.webp'), np.float32).reshape(-1, 3)
    # the upper part of the room (wall) is what the strip continues, so fit on the top third only
    rows = d.shape[0] // 3
    night = np.asarray(day, np.float32).copy()
    for c in range(3):
        slope, offset = np.polyfit(d[:rows, c], n[:rows, c], 1)
        night[..., c] = np.clip(night[..., c] * slope + offset, 0, 255)
    save(Image.fromarray(night.astype(np.uint8)), ENV / 'bedroom/bedroom-night-top.webp')

# Night versions of the kitchen and bathroom: Flow relit the room (padded to a square with blue bars, cropped back here)
# and its tall version; the strip comes from the tall night image like the day one.
def unpad(src, width, height):
    side = max(width, height)
    img = Image.open(src).convert('RGB').resize((side, side), Image.LANCZOS)
    return img.crop(((side - width) // 2, (side - height) // 2, (side - width) // 2 + width, (side - height) // 2 + height))

for room, bg_name, size in (('kitchen', 'kitchen-background.webp', (800, 1000)), ('bathroom', 'bathroom.webp', (896, 1200))):
    padded = ENV / room / 'source' / f'{room}-night-padded.jpeg'
    if padded.exists():
        night_bg = ENV / room / f'{room}-night.webp'
        save(unpad(padded, *size), night_bg)
        top = strip(room, night_bg, f'{room}-night-tall.jpeg')
        if top: save(top, ENV / room / f'{room}-night-top.webp')

