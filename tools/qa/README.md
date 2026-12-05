# Visual QA in a headless browser

These scripts drive the game in a headless Chromium of its own (session `qa`, via `playwright-cli`), so they never touch
the player's own save or screen. They need `playwright-cli` and a Python with `pillow` (`PY=/path/to/python`, default
`python3`). The dev server must be running on port 5188 (`npm run dev -- --port 5188`).

```bash
cd tools/qa
playwright-cli -s=qa open http://localhost:5188/
playwright-cli -s=qa run-code --filename=setup.js        # 390x844, fresh save, tutorial and first-meal marked seen
playwright-cli -s=qa --raw eval "window.__quiet = true"  # dev only: no wishes or idle antics during a test
```

- `zsh shot.sh '<js to run first>' '[["name",x,y,w,h]]'` saves `name.png`, a crop of the game canvas. The canvas is
  720x1160 canvas pixels; world y + 260 = canvas y (the wall strip sits above the room).
- `zsh act.sh name '<js that starts an action>' every_ms count '[x,y,w,h]' scale` runs the action and saves `name.jpg`,
  a grid of frames taken every `every_ms` (each labelled with its time). Example:
  `zsh act.sh wand "document.querySelector('#wand-button').click()" 150 40 '[0,560,720,560]' 0.5`
- The scene is `window.game.scene.scenes[0]`: `kittenRig.pose` (ears, tilt, lids…), `owner.arm`, `owner.reach(point, hand)`.

What to look for frame by frame: two kittens at once (a pose blend that lingers), a gap or line where parts meet
(ears, wrist, shoulder), a prop that is not in the hand, a day picture over an evening one, something drawn in front of
what should hide it, and a pose that jumps.
