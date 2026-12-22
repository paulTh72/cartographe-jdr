/**
 * decoration-designs
 * Les nouveaux décors à poser au pinceau, chacun en trois variantes fixes, dans les cinq styles de carte.
 */
import type { TreePen } from '../forest/trees/tree-pen.js';
import { drawBones } from './bones.js';
import { drawBushes } from './bushes.js';
import { drawDeadTrees } from './dead-trees.js';
import { decorationLookOf, type DecorationLook } from './decoration-looks.js';
import { drawRocks, drawStandingStones } from './stones.js';
import { drawStumps } from './stumps.js';

/** Un décor dessiné ici. */
export type DecorationDesign = 'bush' | 'rock' | 'stump' | 'deadTree' | 'standingStones' | 'bones';

/** Nombre de variantes fixes de chaque décor. */
export const DECORATION_VARIANT_COUNT = 3;

const DRAWINGS: Record<DecorationDesign, (pen: TreePen, look: DecorationLook, variant: number) => void> = {
  bush: drawBushes,
  rock: drawRocks,
  stump: drawStumps,
  deadTree: drawDeadTrees,
  standingStones: drawStandingStones,
  bones: drawBones,
};

/** Dessine la variante `variant` d'un décor dans le style `styleId`, le pied en (0, 0). */
export function drawDecorationDesign(pen: TreePen, styleId: string, design: DecorationDesign, variant: number) {
  DRAWINGS[design](pen, decorationLookOf(styleId), variant);
}
