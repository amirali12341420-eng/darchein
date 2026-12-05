// Crops of the game canvas (720x1160 canvas pixels), listed in window.__crops by a previous eval; returns name -> base64 png.
async page => {
  return await page.evaluate(() => {
    const out = {};
    const c = document.querySelector('canvas');
    for (const [name, x, y, w, h] of window.__crops) {
      const o = document.createElement('canvas');
      o.width = w; o.height = h;
      o.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h);
      out[name] = o.toDataURL('image/png').split(',')[1];
    }
    return out;
  });
}
