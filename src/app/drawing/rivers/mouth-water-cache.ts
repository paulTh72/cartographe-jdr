/**
 * mouth-water-cache
 * Garde l'image de l'eau de chaque embouchure (et de chaque sortie de lac) : la découper le long de la côte
 * est long, et elle ne change pas quand on déplace la carte.
 */
import { riverBankColor } from './river-water.js';
import { shoreColorsText } from './river-mouth-fade.js';
import type { RiverShape } from './river-shape.js';

/** Une image gardée ; `signature` : ce dont elle dépend, en plus de la forme de la rivière. */
interface KeptMouth {
  signature: string;
  image: HTMLCanvasElement;
}

/** Dernière image de chaque bout de rivière, rangée par point de départ : une seule échelle à la fois, pour la mémoire. */
const keptMouths = new WeakMap<RiverShape, Map<number, KeptMouth>>();

/**
 * Image de l'eau du bout de la rivière qui commence au point `from`, refaite par `paint` si l'échelle ou la largeur
 * (`dimensions`), la couleur de l'eau, celle de la rivière ou celle du rivage, ont changé.
 */
export function keptMouthWater(shape: RiverShape, from: number, dimensions: string, paint: () => HTMLCanvasElement) {
  const signature = [dimensions, riverBankColor(), shoreColorsText(shape)].join('|');
  let mouths = keptMouths.get(shape);
  if (!mouths) keptMouths.set(shape, (mouths = new Map()));
  let kept = mouths.get(from);
  if (kept?.signature !== signature) {
    kept = { signature, image: paint() };
    mouths.set(from, kept);
  }
  return kept.image;
}
