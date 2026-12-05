#!/bin/zsh
# act.sh name 'js action' every_ms count ['[x,y,w,h]']  -> name.jpg: a grid of room frames (4 per row)
Q=${0:A:h}; PY=${PY:-python3}
cd $Q
BOX=${5:-'[0,260,720,900]'}
playwright-cli -s=qa --raw eval "(window.__act = $(printf '%s' "$2" | $PY -c 'import json,sys; print(json.dumps(sys.stdin.read()))'), window.__every = $3, window.__count = $4, window.__box = $BOX, window.__scale = ${6:-0.5}, 1)" > /dev/null
playwright-cli -s=qa --raw run-code --filename=film.js | $PY -c "
import sys, json, base64, io
from PIL import Image, ImageDraw
frames = [Image.open(io.BytesIO(base64.b64decode(f))) for f in json.loads(sys.stdin.read())]
w, h = frames[0].size; cols = 4; rows = (len(frames) + cols - 1) // cols
o = Image.new('RGB', (w * cols, h * rows), 'white'); d = ImageDraw.Draw(o)
for i, f in enumerate(frames):
    o.paste(f, ((i % cols) * w, (i // cols) * h)); d.text(((i % cols) * w + 6, (i // cols) * h + 6), str((i + 1) * $3), fill='yellow')
o.save('$1.jpg', quality=85); print('$1', len(frames))
"
