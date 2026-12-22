/**
 * boughs
 * Les branches d'un conifère (ou les palmes, les rameaux) disposées en étoile autour du tronc.
 */
import { TAU } from '../../../core/constants.js';
import { lightToward } from '../foliage/clump-layouts.js';
import type { PlantPen } from '../plant-pen.js';

/** Une branche partie du tronc vers `angle`. */
export interface Bough {
  angle: number;
  length: number;
}

/**
 * `count` branches en étoile, dont la longueur varie de `variation`. Les plus à l'ombre viennent d'abord, pour que les
 * claires passent dessus ; sans `isSorted`, elles restent dans l'ordre du tour.
 */
export function createBoughs(
  pen: PlantPen,
  count: number,
  length: number,
  variation: number,
  isSorted = true,
): Bough[] {
  const startAngle = pen.random() * TAU,
    boughs = Array.from({ length: count }, (_, i) => ({
      angle: startAngle + ((i + (pen.random() - 0.5) * 0.45) / count) * TAU,
      length: length * (1 - variation + pen.random() * variation * 2),
    }));
  return isSorted ? boughs.sort((first, second) => lightToward(first.angle) - lightToward(second.angle)) : boughs;
}
