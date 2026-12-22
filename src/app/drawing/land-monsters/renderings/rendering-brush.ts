/**
 * rendering-brush
 * Outils communs aux styles des monstres terrestres : contour régulier, petites touches posées le long d'un membre,
 * semis de motifs sur la peau.
 */
import type { BeastPen } from '../engraving/beast-pen.js';
import type { BeastPoint } from '../engraving/beast-points.js';
import { CELL_SIZE } from '../engraving/outline-depth.js';
import { NO_VOLUME, ownerAt, Relief } from '../engraving/relief.js';
import { Tube, tubePoint, Volume } from '../engraving/volumes.js';

/** Contour de même épaisseur tout autour d'un volume. */
export function strokeEvenOutline(pen: BeastPen, volume: Volume, width: number, color: string) {
  const { context } = pen;
  context.save();
  context.lineJoin = 'round';
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  pen.trace(volume.outline);
  context.stroke();
  context.restore();
}

/** Les volumes allongés d'un groupe, avec leur rang. */
export function tubesOf(volumes: Volume[]): { body: Tube; rank: number }[] {
  return volumes.flatMap((volume, rank) => ('centerline' in volume ? [{ body: volume as Tube, rank }] : []));
}

/** Points espacés de `spacing` le long d'un tube, sur le côté `side`, là où ce tube est visible. */
export function visiblePointsAlong(relief: Relief, body: Tube, rank: number, side: number, spacing: number) {
  const indexes: number[] = [];
  let travelled = 0;
  for (let i = 1; i < body.centerline.length - 1; i++) {
    const [x, y] = body.centerline[i],
      [previousX, previousY] = body.centerline[i - 1];
    travelled += Math.hypot(x - previousX, y - previousY);
    if (travelled < spacing) continue;
    travelled = 0;
    const [pointX, pointY] = tubePoint(body, i, side);
    if (ownerAt(relief, pointX, pointY) === rank) indexes.push(i);
  }
  return indexes;
}

/** Appelle `drawMotif` sur une grille en quinconce, aux points qui sont sur le corps. */
export function scatterMotif(relief: Relief, spacing: number, drawMotif: (place: BeastPoint, row: number) => void) {
  const { left, top, columns, rows } = relief.area,
    // La grille part de l'origine du dessin : le motif ne saute pas d'un membre à l'autre.
    firstRow = Math.floor((top * CELL_SIZE) / spacing),
    lastRow = Math.ceil(((top + rows) * CELL_SIZE) / spacing),
    firstColumn = Math.floor((left * CELL_SIZE) / spacing),
    lastColumn = Math.ceil(((left + columns) * CELL_SIZE) / spacing);
  for (let row = firstRow; row <= lastRow; row++)
    for (let column = firstColumn; column <= lastColumn; column++) {
      const x = (column + (row % 2 ? 0.5 : 0)) * spacing,
        y = row * spacing;
      if (ownerAt(relief, x, y) !== NO_VOLUME) drawMotif([x, y], row);
    }
}
