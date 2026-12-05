"""Key Claude's two Flow poses onto the owner's existing 1024px plate."""
from pathlib import Path

from PIL import Image

from keying import key

OWNER = Path(__file__).resolve().parents[1] / "assets/characters/owner"

for source, output in (
    ("sit.jpeg", "lap-nap-sit.webp"),
    ("sit-lap-nap.jpeg", "lap-nap-asleep.webp"),
):
    pose = Image.fromarray(key(OWNER / "layers-source" / source))
    pose.thumbnail((640, 640), Image.Resampling.LANCZOS)
    pose.save(OWNER / output, quality=90, method=6)
