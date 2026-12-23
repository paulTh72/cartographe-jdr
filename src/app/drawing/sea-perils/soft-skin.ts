/**
 * soft-skin
 * La lumière et les taches fondues d'une grande forme (tête de kraken, baudroie, nuage, banc de sable) : rien n'y a de
 * bord net, seuls le trait et les détails dessinent.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boundsOf } from '../ships/ship-pen.js';
import { type Point, type PointList, readPoints } from '../ships/ship-surfaces.js';

/** Part des taches qui sont sombres. */
const DARK_BLOTCH_SHARE = 0.55;

/** Dessine à l'intérieur d'une forme lissée, celle que trace `pen.shape` avec les mêmes points. */
export function insideShape(pen: SettlementPen, points: PointList, draw: () => void, steps = 6) {
  const corners = readPoints(points);
  pen.clipTo(smoothCurve([...corners, corners[0]], steps), draw);
}

/** Tache ronde qui se fond de `color` à la transparence. */
export function drawSoftSpot(pen: SettlementPen, [x, y]: Point, radius: number, color: string) {
  const { context } = pen,
    spot = context.createRadialGradient(x, y, 0, x, y, radius);
  spot.addColorStop(0, color);
  spot.addColorStop(1, color.replace(/[^,]+\)$/, '0)'));
  context.fillStyle = spot;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Taches fondues, claires en haut à gauche et sombres en bas à droite. */
export function drawMottling(pen: SettlementPen, points: PointList, count: number, size: number) {
  const { left, right, top, bottom } = boundsOf(readPoints(points));
  insideShape(pen, points, () => {
    for (let i = 0; i < count; i++) {
      const isDark = pen.random() < DARK_BLOTCH_SHARE,
        across = isDark ? pen.random(0.3, 1) : pen.random(0, 0.7),
        down = isDark ? pen.random(0.25, 1) : pen.random(0, 0.7),
        place: Point = [left + (right - left) * across, top + (bottom - top) * down];
      drawSoftSpot(pen, place, size * pen.random(0.5, 1.2), isDark ? pen.shadeColor(0.55) : pen.light(0.2));
    }
  });
}
