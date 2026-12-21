/**
 * plaza-geometry
 * Formes de base des éléments de place : rectangles, polygones réguliers, ronds tracés à la main. Une forme garde
 * son chemin, son milieu et son rayon, pour qu'on puisse la remplir, l'ombrer ou découper dedans.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Une forme prête à remplir : son chemin, son milieu et la moitié de son plus grand côté. */
export interface PlazaShape {
  path: Path2D;
  x: number;
  y: number;
  radius: number;
}

/** Nombre de points d'un rond tracé à la main, et son irrégularité en part du rayon. */
const HAND_ROUND_POINTS = 14;
const HAND_ROUND_WOBBLE = 0.03;

/** Point à `distance` du centre (x, y), dans la direction `angle`. */
export function polarPoint(angle: number, distance: number, x = 0, y = 0): Point {
  return [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
}

/** Point situé entre `from` (0) et `to` (1). */
export function pointBetween(from: Point, to: Point, share: number): Point {
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** Coins d'un rectangle centré sur (x, y). */
export function rectangleAt(x: number, y: number, width: number, height: number): Point[] {
  const left = x - width / 2,
    top = y - height / 2;
  return [
    [left, top],
    [left + width, top],
    [left + width, top + height],
    [left, top + height],
  ];
}

/** Coins d'un polygone régulier, le premier dans la direction `turn`. */
export function regularPolygon(x: number, y: number, radius: number, sides: number, turn = 0): Point[] {
  return Array.from({ length: sides }, (_, side) => polarPoint(turn + (side * TAU) / sides, radius, x, y));
}

/** Rond un peu irrégulier, fermé (le premier point est répété à la fin). */
export function handDrawnRound(
  x: number,
  y: number,
  radius: number,
  random: () => number,
  wobble = HAND_ROUND_WOBBLE,
  count = HAND_ROUND_POINTS,
): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < count; i++)
    points.push(polarPoint((i / count) * TAU, radius * (1 + (random() * 2 - 1) * wobble), x, y));
  return [...points, points[0]];
}

/** Forme d'un polygone. */
export function polygonShape(points: Point[]): PlazaShape {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, y);
  path.closePath();
  const horizontal = points.map((point) => point[0]),
    vertical = points.map((point) => point[1]),
    [left, right] = [Math.min(...horizontal), Math.max(...horizontal)],
    [top, bottom] = [Math.min(...vertical), Math.max(...vertical)];
  return { path, x: (left + right) / 2, y: (top + bottom) / 2, radius: Math.max(right - left, bottom - top) / 2 };
}

/** Forme d'un disque. */
export function discShape(x: number, y: number, radius: number): PlazaShape {
  const path = new Path2D();
  path.arc(x, y, radius, 0, TAU);
  return { path, x, y, radius };
}
