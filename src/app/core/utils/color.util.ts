/**
 * color.util
 * Couleurs : éclaircir/assombrir, conversion hex → rgb.
 */
export const _lc: Record<string, any> = {};

export function lit(hex, a) {
  a = Math.round(a * 100) / 100;
  const k = hex + a;
  if (_lc[k]) return _lc[k];
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  if (a > 0) {
    r += (255 - r) * a;
    g += (255 - g) * a;
    b += (255 - b) * a;
  } else {
    r *= 1 + a;
    g *= 1 + a;
    b *= 1 + a;
  }
  return (_lc[k] = `rgb(${r | 0},${g | 0},${b | 0})`);
}

export const rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
