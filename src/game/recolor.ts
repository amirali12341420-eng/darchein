/**
 * Colour variants of the wearables, made in the browser: only pixels near the item's own hue move to the new hue,
 * so a collar's gold bell or a hat's cream pompom keep their colour.
 */
function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max ? d / max : 0, max / 255];
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

const distance = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/**
 * Copies a region of an image into a canvas with the hue band around `from` turned to `to`.
 * `whole`: the image holds only the item, so every coloured pixel turns (whites and greys stay), and colours paler
 * than `minSat` are brought up to it so a muted item still reads as the new colour.
 */
export function recolor(source: CanvasImageSource, sx: number, sy: number, w: number, h: number, from: number, to: number, band = 32,
  whole?: { minSat: number }): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(source, sx, sy, w, h, 0, 0, w, h);
  const image = c.getImageData(0, 0, w, h);
  const px = image.data;
  const shift = to - from;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [hue, sat, val] = rgbToHsv(px[i]!, px[i + 1]!, px[i + 2]!);
    if (whole) {
      // whites and creams (the pom-pom, the bow's dots) stay as they are
      if (sat < 0.1 || val < 0.12 || (sat < 0.3 && val > 0.78)) continue;
      // a muted, dark item is lifted a little too, or a bright new colour turns out dull (a red bow came out plum)
      const lift = sat < 0.35 ? 1.3 : 1;
      const [r, g, b] = hsvToRgb(to, Math.max(sat, whole.minSat * Math.min(1, sat / 0.25)), Math.min(1, val * lift));
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
      continue;
    }
    if (sat < 0.18) continue;
    const off = distance(hue, from);
    if (off > band) continue;
    // full shift inside the band, easing off at its edge so outlines blend
    const amount = off < band * 0.7 ? 1 : 1 - (off - band * 0.7) / (band * 0.3);
    const [r, g, b] = hsvToRgb((hue + shift * amount + 360) % 360, sat, val);
    px[i] = r;
    px[i + 1] = g;
    px[i + 2] = b;
  }
  c.putImageData(image, 0, 0);
  return canvas;
}
