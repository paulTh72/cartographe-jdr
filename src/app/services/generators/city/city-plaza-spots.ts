/**
 * city-plaza-spots
 * Génération d'une ville : où un élément tient sur une place.
 */
import { appState } from '../../../core/state.js';
import { isSquarePaving } from '../../../models/terrain.model.js';
import type { CityGen } from './city-context.js';

/** Terre battue : le sol de quelques petites places. */
const BEATEN_EARTH = 'd';

/** Une place à aménager : centre, demi-largeur et demi-hauteur, en unités de dessin. */
export interface PlazaArea {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
}

/** L'élément est-il sur le sol de la place, sans toucher ceux de `placed` ([x, y, rayon]) ? */
export function isSpotFree(c: CityGen, placed: number[][], x: number, y: number, footprint: number): boolean {
  const corners = [
    [x - footprint, y],
    [x + footprint, y],
    [x, y - footprint],
    [x, y + footprint],
  ];
  return (
    corners.every(([cornerX, cornerY]) => isOnSquareGround(c, cornerX, cornerY)) &&
    placed.every(([otherX, otherY, otherRadius]) => Math.hypot(x - otherX, y - otherY) >= otherRadius + footprint)
  );
}

/** Ce point est-il sur le sol d'une place ? */
function isOnSquareGround(c: CityGen, x: number, y: number): boolean {
  const { cellSize } = appState,
    terrain = c.cityMap.cells[Math.floor(y / cellSize) * c.W + Math.floor(x / cellSize)];
  return terrain === BEATEN_EARTH || isSquarePaving(terrain);
}
