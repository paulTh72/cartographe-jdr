/**
 * pack-ice-ground
 * La mer que l'on voit entre les plaques de la banquise : celle qui entoure la banquise, de proche en proche.
 */
import { isPackIce } from '../models/terrain.model.js';

/** Eaux qui passent sous la glace : océan, haute mer, abysses et lac. */
const WATERS_UNDER_ICE = 'oxzl';
/** Eau d'une banquise qui ne touche aucune de celles-là. */
const OCEAN = 'o';

/** Les cases de la carte, où chaque case de banquise est remplacée par l'eau libre la plus proche. */
export function seaUnderPackIce(cells: string[], width: number): string[] {
  if (!cells.some(isPackIce)) return cells;
  const water = cells.map((cell) => (isPackIce(cell) ? '' : cell)),
    queue: number[] = [];
  water.forEach((cell, index) => {
    if (WATERS_UNDER_ICE.includes(cell) && cell) queue.push(index);
  });
  // la file s'allonge pendant qu'on la parcourt : l'eau gagne sous la glace, de voisine en voisine
  for (const index of queue) {
    const column = index % width,
      neighbors = [index - width, index + width];
    if (column > 0) neighbors.push(index - 1);
    if (column < width - 1) neighbors.push(index + 1);
    for (const next of neighbors)
      if (water[next] === '') {
        water[next] = water[index];
        queue.push(next);
      }
  }
  return water.map((cell) => cell || OCEAN);
}
