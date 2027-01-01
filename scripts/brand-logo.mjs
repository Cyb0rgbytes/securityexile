// Loads brand-src/Logo.png ready to use: the export has a faint tint (alpha ~7) where it should be
// clear, and white scraps of its old background along the outline. Both show on the dark site.
import sharp from "sharp";

const SRC = "brand-src/Logo.png";
const CLEAR = 40; // alpha at or below this is background
const FRINGE_DEPTH = 14; // px a scrap can reach in from the outline
const SPECK = 900; // a loose pale patch this small (px) near the outline is a scrap, not a highlight

/** The cleaned logo, trimmed to its artwork, as a PNG buffer. */
export async function loadLogo() {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let edge = [];
  for (let p = 0; p < w * h; p++) {
    const a = data[p * 4 + 3];
    data[p * 4 + 3] = a <= CLEAR ? 0 : Math.round(((a - CLEAR) * 255) / (255 - CLEAR));
    if (a <= CLEAR) edge.push(p);
  }
  // Peel pale grey pixels inwards from the clear area. The artwork's own highlights sit behind a black outline.
  const isScrap = (p) => {
    const [r, g, b] = data.subarray(p * 4, p * 4 + 3);
    const min = Math.min(r, g, b);
    return data[p * 4 + 3] > 0 && min > 70 && Math.max(r, g, b) - min < 50;
  };
  for (let depth = 0; depth < FRINGE_DEPTH; depth++) {
    const next = [];
    for (const p of edge) {
      const x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= w * h || !isScrap(q)) continue;
        data[q * 4 + 3] = 0;
        next.push(q);
      }
    }
    edge = next;
  }
  // What's left: loose dashes just inside the dark outline.
  const nearClear = (p) => {
    const x = p % w, y = (p - x) / w, d = FRINGE_DEPTH;
    return [[-d, 0], [d, 0], [0, -d], [0, d]].some(([dx, dy]) => {
      const X = x + dx, Y = y + dy;
      return X < 0 || Y < 0 || X >= w || Y >= h || data[(Y * w + X) * 4 + 3] === 0;
    });
  };
  const seen = new Uint8Array(w * h);
  const specks = [];
  for (let p = 0; p < w * h; p++) {
    if (seen[p] || !isScrap(p)) continue;
    seen[p] = 1;
    const patch = [p];
    for (let i = 0; i < patch.length; i++) {
      const q0 = patch[i];
      for (const q of [q0 - 1, q0 + 1, q0 - w, q0 + w]) {
        if (q < 0 || q >= w * h || seen[q] || !isScrap(q)) continue;
        seen[q] = 1;
        patch.push(q);
      }
    }
    if (patch.length <= SPECK && patch.every(nearClear)) specks.push(...patch);
  }
  // Painted black, not cut out, so the outline they sit in stays whole.
  for (const p of specks) data.fill(0, p * 4, p * 4 + 3);
  return sharp(data, { raw: info }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).png().toBuffer();
}
