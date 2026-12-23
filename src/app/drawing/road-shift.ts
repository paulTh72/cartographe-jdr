/**
 * road-shift
 * Décale un arbre ou un repère de biome que toucherait une route : il va à la place libre la plus proche.
 */

/** Écart essayé d'un cercle au suivant, en unités de dessin : plus petit, le dessin reste plus près de sa place. */
const SHIFT_STEP = 2;
/** Plus grand décalage, en unités de dessin : au-delà, l'arbre quitterait son bosquet. */
const MAX_SHIFT = 32;
/** Directions essayées sur chaque cercle. */
const DIRECTION_COUNT = 16;

/** Le plus petit décalage [x, y] accepté par `isClearAt`, ou null s'il n'y en a pas d'assez proche. */
export function findShiftOffRoad(isClearAt: (shiftX: number, shiftY: number) => boolean): [number, number] | null {
  if (isClearAt(0, 0)) return [0, 0];
  for (let distance = SHIFT_STEP; distance <= MAX_SHIFT; distance += SHIFT_STEP)
    for (let i = 0; i < DIRECTION_COUNT; i++) {
      const angle = (i / DIRECTION_COUNT) * Math.PI * 2,
        shiftX = Math.cos(angle) * distance,
        shiftY = Math.sin(angle) * distance;
      if (isClearAt(shiftX, shiftY)) return [shiftX, shiftY];
    }
  return null;
}
