/**
 * relief-palette
 * Couleurs du relief d'un plan de ville, tirées de l'herbe du style : la roche et l'ombre imitent le sol en
 * plus clair ou plus foncé ; sur les cartes à l'encre (pirate, encre), le trait est brun et la roche parchemin.
 */
import { activeMapStyle, cityTerrainColor, toRGB } from '../../core/render-style.js';
import { CITY_TERRAINS } from '../../models/terrain.model.js';
import { randomAt } from '../../core/utils/math.util.js';

/** Les tons d'un dessin de relief. */
export interface ReliefPalette {
  shadow: string;
  deepShadow: string;
  light: string;
  line: string;
  hatch: string;
  rockLight: string;
  rockMid: string;
  rockDark: string;
  water: string;
}

type Color = [number, number, number];
const mix = (from: Color, to: Color, share: number): Color => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share,
];
const rgba = (color: Color, alpha = 1) => `rgba(${color[0] | 0},${color[1] | 0},${color[2] | 0},${alpha})`;

/** Lettre de l'herbe dans les cases d'un plan de ville (valeur enregistrée). */
const GRASS = 'g';
/** Encre brune des cartes à l'encre. */
const INK_BROWN: Color = [70, 48, 28];

/** Les couleurs du relief posé sur un sol de cette couleur. */
export function reliefPalette(ground: Color): ReliefPalette {
  const isInk = activeMapStyle.current.icon === 'ink',
    ink = isInk ? INK_BROWN : mix(ground, [30, 40, 25], 0.62);
  return {
    shadow: rgba(mix(ground, isInk ? [90, 60, 30] : [35, 55, 40], 0.5), isInk ? 0.3 : 0.38),
    deepShadow: rgba(mix(ground, [25, 25, 20], 0.7), isInk ? 0.5 : 0.55),
    light: rgba(mix(ground, [255, 250, 230], 0.6), isInk ? 0.35 : 0.45),
    line: rgba(ink, isInk ? 0.9 : 0.85),
    hatch: rgba(ink, isInk ? 0.75 : 0.58),
    rockLight: rgba(mix(ground, isInk ? [235, 220, 185] : [215, 210, 195], 0.75)),
    rockMid: rgba(mix(ground, isInk ? [170, 150, 110] : [150, 148, 135], 0.75)),
    rockDark: rgba(mix(ground, isInk ? [105, 85, 55] : [90, 92, 85], 0.8)),
    water: isInk ? 'rgba(80,95,90,.55)' : 'rgba(95,147,173,.85)',
  };
}

/** Les couleurs du relief d'un plan de ville, tirées de la couleur de l'herbe du style de la carte. */
export function cityReliefPalette(): ReliefPalette {
  const [red, green, blue] = toRGB(cityTerrainColor(GRASS, CITY_TERRAINS[GRASS].c));
  return reliefPalette([red, green, blue]);
}

/** Suite de nombres entre 0 et 1, toujours la même pour une même graine : le relief se redessine pareil. */
export function fixedSequence(seed: number): () => number {
  let index = 0;
  return () => randomAt(index++, seed, 125);
}
