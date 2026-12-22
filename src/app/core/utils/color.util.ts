/**
 * color.util
 * Couleurs : éclaircir/assombrir, conversion hex → rgb, mélange, clarté.
 */
const shadeCache: Record<string, any> = {};

export function lightenOrDarken(hex, a) {
  a = Math.round(a * 100) / 100;
  const k = hex + a;
  if (shadeCache[k]) return shadeCache[k];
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
  return (shadeCache[k] = `rgb(${r | 0},${g | 0},${b | 0})`);
}

export const hexToRgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

/** Mélange deux couleurs « #rrggbb » ; `share` est la part de la seconde. */
export function mixHexColors(first: string, second: string, share: number): string {
  const other = hexToRgb(second);
  return (
    '#' +
    hexToRgb(first)
      .map((channel, i) =>
        Math.round(channel + (other[i] - channel) * share)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Clarté d'une couleur, de 0 à 255 : l'œil voit surtout le vert. */
export function lightnessOf([red, green, blue]: number[]): number {
  return Math.round(red * 0.3 + green * 0.59 + blue * 0.11);
}
