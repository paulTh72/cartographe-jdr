/**
 * reef-rocks
 * Les rochers des récifs : ceux des grottes, avec en plus un pied mouillé couvert d'algues et de l'écume devant.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { boundsOf } from '../ships/ship-pen.js';
import { interpolate, type Point, type PointList, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { drawBoulder, drawCrag } from '../wild-places/rocks.js';
import { drawFoam } from './reef-water.js';

/** Algues au pied des rochers. */
const SEAWEED_COLOR = '#5f7d4c';
/** Les hachures d'une arête ne dépassent pas la silhouette de plus que cela. */
const OUTLINE_MARGIN = 1.1;
/** Hauteur mouillée d'un rocher, et largeur de son écume, sauf réglage du modèle. */
const WET_HEIGHT = 6;
const FOAM_WIDTH = 3;
/** Un bloc plus petit que cela n'a pas d'algues. */
const SMALLEST_BOULDER_WITH_SEAWEED = 3;
/** Silhouette d'un bloc, la même que celle de `drawBoulder`. */
const BOULDER_OUTLINE = '-1,0 -0.92,-0.5 -0.5,-0.98 0.2,-1.08 0.76,-0.66 1,-0.1 0.8,0.12 -0.6,0.14';

/** Un rocher : son contour, du pied gauche au pied droit, ses arêtes, et la largeur de son écume (0 : aucune). */
export interface ReefRock {
  outline: string;
  ridges: string[];
  color: string;
  foam?: number;
  wetHeight?: number;
}

/** Rocher à arêtes, pied mouillé et écume devant. */
export function drawReefRock(pen: SettlementPen, rock: ReefRock) {
  const { ridges, color, foam = FOAM_WIDTH, wetHeight = WET_HEIGHT } = rock,
    outline = readPoints(rock.outline),
    [left, leftY] = outline[0],
    [right, rightY] = outline[outline.length - 1],
    bottom = Math.max(leftY, rightY),
    clip: Point[] = [...widened(outline), [right + 1.2, bottom + 4], [left - 1.2, bottom + 4]];
  pen.clipTo(clip, () => drawCrag(pen, { outline, ridges, color }, 0));
  drawWetFoot(pen, [...outline, [right, bottom + 2], [left, bottom + 2]], wetHeight, true);
  if (!foam) return;
  const waterline: Point[] = [
    [left - 2.2, leftY - 1],
    [interpolate(left, right, 0.28), bottom + 1.4],
    [interpolate(left, right, 0.7), bottom + 1.5],
    [right + 2.4, rightY - 1],
  ];
  drawFoam(pen, waterline, foam);
}

/** Silhouette un peu élargie, pour garder le contour d'encre entier. */
function widened(outline: Point[]): Point[] {
  const { top, bottom } = boundsOf(outline),
    centerX = outline.reduce((sum, [x]) => sum + x, 0) / outline.length,
    centerY = (top + bottom) / 2;
  return outline.map(([x, y]): Point => {
    const distance = Math.hypot(x - centerX, y - centerY);
    return [x + ((x - centerX) / distance) * OUTLINE_MARGIN, y + ((y - centerY) / distance) * OUTLINE_MARGIN];
  });
}

/** Bas mouillé de la roche, plus sombre, avec une frange d'algues. */
function drawWetFoot(pen: SettlementPen, outline: Point[], height: number, hasSeaweed: boolean) {
  const { left, right, bottom } = boundsOf(outline),
    { context } = pen;
  pen.clipTo(outline, () => {
    const wetness = context.createLinearGradient(0, bottom - height, 0, bottom);
    wetness.addColorStop(0, pen.shadeColor(0));
    wetness.addColorStop(0.5, pen.shadeColor(0.9));
    wetness.addColorStop(1, pen.shadeColor(1.5));
    context.fillStyle = wetness;
    context.fillRect(left, bottom - height, right - left, height + 3);
    if (!hasSeaweed) return;
    const fringe: Point[] = [];
    for (let x = left; x <= right + 2; x += 1.7) fringe.push([x, bottom - height * pen.random(0.3, 0.62)]);
    context.globalAlpha = 0.6;
    pen.fill([...smoothCurve(fringe, 3), [right, bottom + 3], [left, bottom + 3]], pen.color(SEAWEED_COLOR));
    context.globalAlpha = 1;
  });
  if (!hasSeaweed) return;
  for (let i = 0; i < (right - left) * 0.35; i++) {
    const x = pen.random(left + 2, right - 2),
      frond: Point[] = [
        [x, bottom - height * 0.45],
        [x + 0.4, bottom - height * 0.25],
        [x - 0.1, bottom - 0.6],
      ];
    pen.line(frond, 0.4, 0.55, 3);
  }
}

/** Bloc isolé qui affleure, son pied en (x, y). */
export function drawReefBoulder(pen: SettlementPen, [x, y]: Point, size: number, color: string, foam = 1.6) {
  const waterline: PointList = pointsAround(
    [x, y],
    [
      [-1.15, 0],
      [-0.3, 0.16],
      [0.4, 0.16],
      [1.15, 0],
    ],
    size,
  );
  waterline[0][1] -= 0.3;
  waterline[3][1] -= 0.3;
  drawBoulder(pen, x, y, size, color);
  drawWetFoot(pen, pointsAround([x, y], BOULDER_OUTLINE, size), size * 0.5, size > SMALLEST_BOULDER_WITH_SEAWEED);
  drawFoam(pen, waterline, foam, 0.65);
}
