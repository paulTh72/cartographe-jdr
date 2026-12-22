/**
 * grave-shapes
 * Les formes dont se servent les pièces d'un cimetière : arcs de cercle, contours symétriques et lignes découpées.
 */
import type { Point } from '../../city-houses/house-pen.js';
import { pointAround, pointBetween } from '../../trade-houses/hand-shapes.js';

/** Un contour complété par son reflet de l'autre côté de l'axe vertical. */
export const mirrored = (half: Point[]): Point[] => [
  ...half,
  ...half
    .slice()
    .reverse()
    .map(([x, y]): Point => [-x, y]),
];

/** Les points d'un arc de cercle, bouts compris. */
export const arcPoints = (
  [x, y]: Point,
  radius: number,
  startAngle: number,
  endAngle: number,
  steps: number,
): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) =>
    pointAround(x, y, startAngle + ((endAngle - startAngle) * i) / steps, radius),
  );

/** Une ligne droite découpée en morceaux égaux. */
export const linePoints = (from: Point, to: Point, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => pointBetween(from, to, i / steps));

/** Un segment vu de son milieu : sa longueur et son angle. */
export function segmentFrame(from: Point, to: Point) {
  return {
    middle: pointBetween(from, to, 0.5),
    length: Math.hypot(to[0] - from[0], to[1] - from[1]),
    angle: Math.atan2(to[1] - from[1], to[0] - from[0]),
  };
}
