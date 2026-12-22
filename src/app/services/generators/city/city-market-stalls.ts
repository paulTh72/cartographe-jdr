/**
 * city-market-stalls
 * Génération d'une ville : les stands du marché, posés un par un, en rangées séparées par des allées.
 */
import { shuffle } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';
import { STALL_TYPES } from './city-plaza-items.js';
import { isSpotFree, type PlazaArea } from './city-plaza-spots.js';

/** Écart entre deux stands d'une rangée et entre deux rangées (l'allée où l'on marche), en unités de dessin. */
const STALL_SPACING = 25;
const ROW_SPACING = 30;
/** Rayon au sol d'un stand. */
const STALL_FOOTPRINT = 11;
/** Un stand n'est jamais tout à fait aligné : écart de position, et angle en radians. */
const STALL_SHIFT = 2.5;
const STALL_TURN = 0.1;

/** Pose jusqu'à `count` stands sur la place, rangée après rangée. Renvoie le nombre posé. */
export function placeMarketStalls(c: CityGen, area: PlazaArea, placed: number[][], count: number): number {
  const { addItem, rand } = c;
  let goods: string[] = [],
    placedCount = 0;
  for (const [slotX, slotY] of listStallSlots(area)) {
    if (placedCount >= count) break;
    const x = slotX + (rand() - 0.5) * STALL_SHIFT,
      y = slotY + (rand() - 0.5) * STALL_SHIFT;
    if (!isSpotFree(c, placed, x, y, STALL_FOOTPRINT)) continue;
    // chaque sorte de stand passe une fois avant qu'une autre revienne
    if (!goods.length) goods = shuffle(STALL_TYPES.slice());
    addItem(goods.pop(), x, y, (rand() - 0.5) * STALL_TURN, 1, STALL_FOOTPRINT);
    placed.push([x, y, STALL_FOOTPRINT]);
    placedCount++;
  }
  return placedCount;
}

/** Les emplacements d'une grille centrée sur la place : les rangées dans le désordre, chacune de gauche à droite. */
function listStallSlots({ x, y, halfWidth, halfHeight }: PlazaArea): number[][] {
  const centeredSteps = (half: number, spacing: number) => {
      const count = Math.max(1, Math.floor((2 * (half - STALL_FOOTPRINT)) / spacing) + 1);
      return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * spacing);
    },
    columns = centeredSteps(halfWidth, STALL_SPACING),
    rows = shuffle(centeredSteps(halfHeight, ROW_SPACING));
  return rows.flatMap((rowOffset: number) => columns.map((columnOffset) => [x + columnOffset, y + rowOffset]));
}
