// Runs window.__act (a JS string) and grabs the room every window.__every ms, window.__count times; returns base64 frames.
async page => {
  return await page.evaluate(async () => {
    const c = document.querySelector('canvas');
    const [x, y, w, h] = window.__box || [0, 260, 720, 900];
    const frames = [];
    const grab = () => {
      const o = document.createElement('canvas'); const k = window.__scale || 0.5; o.width = w * k; o.height = h * k;
      o.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w * k, h * k);
      frames.push(o.toDataURL('image/jpeg', 0.8).split(',')[1]);
    };
    (0, eval)(window.__act);
    for (let i = 0; i < window.__count; i++) {
      await new Promise((r) => setTimeout(r, window.__every));
      grab();
    }
    return frames;
  });
}
