/**
 * plaza-colors
 * Couleurs des éléments de place : mélanges, et teintes vives (feuillage, étoffes, fruits) qui deviennent des tons
 * de parchemin ou des gris dans les styles à l'encre et en noir et blanc.
 */
import { toRGB } from '../../core/render-style.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';
import type { CountrysideTones, MaterialTones } from '../countryside/countryside-tones.js';

/** Vrai pour les styles sans couleurs vives : encre sur parchemin, et noir et blanc. */
export const isUncolored = (tones: CountrysideTones) => tones.mode === 'ink' || tones.mode === 'mono';

/** Mélange de deux couleurs : 0 donne la première, 1 la seconde. */
export function blendColors(first: string, second: string, amount: number): string {
  const end = toRGB(second),
    channels = toRGB(first).map((start, channel) => Math.round(start + (end[channel] - start) * amount));
  return '#' + channels.map((channel) => channel.toString(16).padStart(2, '0')).join('');
}

/** Couleur éclaircie (`amount` positif) ou assombrie (négatif), quelle que soit son écriture. */
export const shadeColor = (color: string, amount: number): string =>
  lightenOrDarken(blendColors(color, color, 0), amount);

/** La même couleur, transparente. */
export const fadeColor = (color: string, opacity: number) => `rgba(${toRGB(color).join(',')},${opacity})`;

/** Les trois tons d'une matière teinte, à partir de son ton moyen. */
export const dyedMaterial = (color: string, light = 0.15, dark = -0.3): MaterialTones => [
  shadeColor(color, light),
  color,
  shadeColor(color, dark),
];

/** `vivid` dans les styles en couleurs, `plain` dans les autres. */
export const vividOrPlain = <Color>(tones: CountrysideTones, vivid: Color, plain: Color): Color =>
  isUncolored(tones) ? plain : vivid;

/** Dorures : cadran solaire, boule du kiosque. */
export const goldTones = (tones: CountrysideTones): MaterialTones =>
  vividOrPlain(tones, ['#f0d27a', '#d9a441', '#94713a'], tones.stone);

/** Feuillage des tilleuls. */
export const foliageTones = (tones: CountrysideTones): MaterialTones =>
  vividOrPlain(tones, ['#b3c66f', '#80a04c', '#4d6d36'], tones.stone);
