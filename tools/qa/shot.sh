#!/bin/zsh
# shot.sh '<js run in page first>' '[["name",x,y,w,h],...]'  -> writes name.png files in this folder
cd "${0:A:h}"
if [[ -n "$1" ]]; then playwright-cli -s=qa --raw eval "$1" > /dev/null; fi
playwright-cli -s=qa --raw eval "(window.__crops = $2, 1)" > /dev/null
playwright-cli -s=qa --raw run-code --filename=crop.js | ${PY:-python3} -c "
import sys, json, base64
d = json.loads(sys.stdin.read())
for k, v in d.items(): open(k + '.png', 'wb').write(base64.b64decode(v)); print(k)
"
