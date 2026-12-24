/**
 * garden-shape
 * Outils de forme des jardins : points réguliers le long d'un contour fermé, et place libre autour d'un point.
 */
import { distToPolyline, pointInPolygon } from '../../core/utils/math.util.js';
import { pointBetween } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Points espacés d'environ `spacing` le long d'un contour fermé, dont le premier point n'est pas répété. */
export function pointsAround(outline: Point[], spacing: number): Point[] {
  const sides = outline.map((from, i) => {
      const to = outline[(i + 1) % outline.length];
      return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
    }),
    perimeter = sides.reduce((sum, { length }) => sum + length, 0),
    count = Math.max(3, Math.round(perimeter / spacing)),
    points: Point[] = [];
  let walked = 0;
  for (const { from, to, length } of sides) {
    while (points.length < count && (points.length * perimeter) / count < walked + length)
      points.push(pointBetween(from, to, ((points.length * perimeter) / count - walked) / length));
    walked += length;
  }
  return points;
}

/** Distance d'un point au bord du contour fermé ; négative dehors. */
export function clearanceIn(outline: Point[], [x, y]: Point): number {
  const distance = distToPolyline(x, y, [...outline, outline[0]]);
  return pointInPolygon(x, y, outline) ? distance : -distance;
}

/** Le contour rapproché du point `center` : 1 le laisse en place, 0 le réduit à ce point. */
export const shrinkToward = (outline: Point[], center: Point, share: number): Point[] =>
  outline.map((point) => pointBetween(center, point, share));

/** Le rectangle qui contient le contour. */
export function frameOf(outline: Point[]) {
  const horizontal = outline.map((point) => point[0]),
    vertical = outline.map((point) => point[1]);
  return {
    left: Math.min(...horizontal),
    right: Math.max(...horizontal),
    top: Math.min(...vertical),
    bottom: Math.max(...vertical),
  };
}
