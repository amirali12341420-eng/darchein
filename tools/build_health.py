"""Health props: the ear thermometer and the medicine bottle. Run: python3 tools/build_health.py"""
from pathlib import Path
import numpy as np
from keying import key
from rig_pack import pack

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/objects/health/source'
parts = {}
for name in ('thermometer', 'medicine'):
    art = key(next(SRC.glob(name + '.*')), warm=1.0)
    ys, xs = np.where(art[..., 3] > 128)
    parts[name] = (art, 120 / max(xs.max() - xs.min(), ys.max() - ys.min()))
pack(parts, ROOT / 'assets/objects/health/health-props.webp', ROOT / 'src/game/health.json')
