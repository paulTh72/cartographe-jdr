/**
 * quay-tones
 * Couleurs des quais : une teinte franche dans les styles en couleurs, un ton de parchemin ou un gris, selon sa
 * clarté, dans les styles à l'encre et en noir et blanc.
 */
import { paintColor, toRGB } from '../../core/render-style.js';
import type { CountrysideTones, MaterialTones } from '../countryside/countryside-tones.js';
import { blendColors, dyedMaterial, isUncolored } from '../plazas/plaza-colors.js';

/** Tons le plus foncé et le plus clair d'une matière, dans les styles sans couleurs. */
const PARCHMENT_RANGE = ['#8d6f45', '#f1e5c4'];
const GRAY_RANGE = ['#5c5c58', '#ecece9'];
/** Clarté (0 à 1) rendue par le ton le plus foncé, et étendue jusqu'au plus clair. */
const DARKEST_LUMINANCE = 0.2;
const LUMINANCE_SPAN = 0.62;
/** Écart entre le ton moyen d'une matière et son rehaut, puis son ombre. */
const LIGHT_SHIFT = 0.14;
const DARK_SHIFT = -0.26;

/** Clarté d'une couleur, de 0 (noir) à 1 (blanc). */
function luminanceOf(color: string): number {
  const [red, green, blue] = toRGB(color);
  return (0.3 * red + 0.59 * green + 0.11 * blue) / 255;
}

/** Une couleur de pierre ou de bois, dans le style de la carte. */
export function quayTone(tones: CountrysideTones, color: string): string {
  if (!isUncolored(tones)) return tones.mode === 'atlas' ? paintColor(color) : color;
  const [darkest, lightest] = tones.mode === 'mono' ? GRAY_RANGE : PARCHMENT_RANGE,
    lightness = (luminanceOf(color) - DARKEST_LUMINANCE) / LUMINANCE_SPAN;
  return blendColors(darkest, lightest, Math.min(1, Math.max(0, lightness)));
}

/** Les trois tons d'une pierre ou d'une pièce de bois, à partir de son ton moyen. */
export const quayMaterial = (color: string): MaterialTones => dyedMaterial(color, LIGHT_SHIFT, DARK_SHIFT);
