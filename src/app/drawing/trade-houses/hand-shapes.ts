/**
 * hand-shapes
 * Les formes tracées à main levée des tavernes et des forges : ronds bosselés, lignes courbes et barres de bois.
 */
import { type HousePen, type Point, roundPoints } from '../city-houses/house-pen.js';

/** Un rond ou un ovale bosselé ; `roughness` est la part dont chaque point s'écarte. */
export const roughRound = (
  pen: HousePen,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  count: number,
  roughness: number,
): Point[] =>
  roundPoints(0, 0, 1, count).map(([dx, dy]): Point => {
    const reach = 1 + pen.random(-roughness, roughness);
    return [x + dx * radiusX * reach, y + dy * radiusY * reach];
  });

/** Des points placés dans un repère tourné de `angle` autour de (x, y). */
export const movedPoints = (points: Point[], x: number, y: number, angle: number): Point[] =>
  points.map(([dx, dy]) => [
    x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y + dx * Math.sin(angle) + dy * Math.cos(angle),
  ]);

/** Le point à cette part du chemin entre deux autres. */
export const pointBetween = (from: Point, to: Point, share: number): Point => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
];

/** Une ligne qui passe par tous les points. */
export function strokeLine(pen: HousePen, points: Point[], width: number, color = pen.ink()) {
  for (let i = 1; i < points.length; i++) pen.stroke(points[i - 1], points[i], width, color, 0.01, 0.85);
}

/** Une barre droite cernée d'encre ; `edge` est la largeur ajoutée par le contour. */
export function strokeBar(pen: HousePen, from: Point, to: Point, width: number, color: string, edge = 0.42) {
  pen.stroke(from, to, width + edge, pen.ink(), 0, 0.95);
  pen.stroke(from, to, width, color, 0, 0.95);
}

/** Point à cette distance du centre, dans cette direction. */
export const pointAround = (x: number, y: number, angle: number, distance: number): Point => [
  x + Math.cos(angle) * distance,
  y + Math.sin(angle) * distance,
];
