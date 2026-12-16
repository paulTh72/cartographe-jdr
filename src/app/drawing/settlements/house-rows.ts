/**
 * house-rows
 * Les maisons d'un lieu habité, posées à des places fixes rangée par rangée : chaque place peut
 * glisser un peu de côté, et chaque maison prend une couleur dans la famille de toits du lieu.
 */
import { drawHouse, type HouseShape } from './settlement-house.js';
import type { SortedDrawing } from './settlement-details.js';
import { pickRandomly, randomOffset } from './settlement-palette.js';

/** La place d'une maison : sa forme, de combien elle peut glisser de côté, et son sens. */
export interface HouseSpot extends HouseShape {
  jitter?: number;
  flip?: boolean;
}

/** Ajoute les maisons à la liste triée, dans l'ordre donné ; le glissement puis la couleur sont tirés tout de suite. */
export function addHouses(c: CanvasRenderingContext2D, drawings: SortedDrawing[], spots: HouseSpot[], roofs: string[]) {
  for (const spot of spots) {
    const x = spot.jitter ? spot.x + randomOffset(spot.jitter) : spot.x,
      roof = pickRandomly(roofs),
      shape = { x, y: spot.y, width: spot.width, height: spot.height, roofHeight: spot.roofHeight };
    drawings.push([spot.y, () => drawHouse(c, shape, roof, spot.flip)]);
  }
}

/** Dessine la liste triée, du fond vers le devant. */
export function drawFromBackToFront(drawings: SortedDrawing[]) {
  drawings.sort((a, b) => a[0] - b[0]);
  for (const [, draw] of drawings) draw();
}
