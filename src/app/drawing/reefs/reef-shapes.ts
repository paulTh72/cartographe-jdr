/**
 * reef-shapes
 * Les formes de base des récifs : contours fermés et lissés, taches et disques irréguliers, bord avant d'une forme.
 */
import { TAU } from '../../core/constants.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, type PointList, readPoints } from '../ships/ship-surfaces.js';

/** Points gardés sur le bord avant d'une forme : un sur cinq suffit, la courbe est relissée ensuite. */
const FRONT_EDGE_STEP = 5;

/** Forme ronde irrégulière : son centre, ses rayons, l'écart de ses bosses et leur nombre. */
export interface BlobShape {
  center: Point;
  radiusX: number;
  radiusY: number;
  unevenness: number;
  bumps?: number;
}

/** Disque au bord ondulé, vu de biais : creux et bosses en part du rayon, hauteur en part de la largeur. */
export interface DiscShape {
  center: Point;
  radius: number;
  bumps: number;
  hollow: number;
  bump: number;
  flatness?: number;
}

/** Contour fermé et lissé qui passe par tous les points. */
export function closedCurve(points: PointList, steps = 8): Point[] {
  const corners = readPoints(points),
    count = corners.length,
    curve = smoothCurve([corners[count - 1], ...corners, corners[0], corners[1]], steps);
  return curve.slice(steps, steps * (count + 1));
}

/** Point d'une ellipse. */
export function pointOnEllipse([x, y]: Point, radiusX: number, radiusY: number, angle: number): Point {
  return [x + Math.cos(angle) * radiusX, y + Math.sin(angle) * radiusY];
}

/** Tache ronde irrégulière : un haut-fond, un rocher noyé. */
export function blob(pen: SettlementPen, { center, radiusX, radiusY, unevenness, bumps = 14 }: BlobShape): Point[] {
  return closedCurve(
    Array.from({ length: bumps }, (_, i) => {
      const reach = 1 + pen.random(-unevenness, unevenness);
      return pointOnEllipse(center, radiusX * reach, radiusY * reach, (i / bumps) * TAU);
    }),
  );
}

/** Disque au bord ondulé : un corail vu d'en haut. */
export function disc(pen: SettlementPen, shape: DiscShape): Point[] {
  const { center, radius, bumps, hollow, bump, flatness = 0.8 } = shape;
  return closedCurve(
    Array.from({ length: bumps }, (_, i) => {
      const reach = radius * (i % 2 ? hollow : bump * pen.random(0.95, 1.06));
      return pointOnEllipse(center, reach, reach * flatness, (i / bumps) * TAU);
    }),
    4,
  );
}

/** Bord avant (celui du bas) d'un contour fermé, de gauche à droite. */
export function frontEdge(outline: Point[]): Point[] {
  const xs = outline.map(([x]) => x),
    leftmost = xs.indexOf(Math.min(...xs)),
    rightmost = xs.indexOf(Math.max(...xs)),
    count = outline.length;
  const walk = (direction: 1 | -1): Point[] => {
    const length = (direction * (rightmost - leftmost) + count) % count;
    return Array.from({ length: length + 1 }, (_, i) => outline[(leftmost + direction * i + count) % count]);
  };
  const averageHeight = (points: Point[]) => points.reduce((sum, [, y]) => sum + y, 0) / points.length,
    [first, second] = [walk(1), walk(-1)],
    front = averageHeight(first) > averageHeight(second) ? first : second;
  return front.filter((_, i) => i % FRONT_EDGE_STEP === 0 || i === front.length - 1);
}

/** Déplace tous les points. */
export function shifted(points: Point[], dx: number, dy: number): Point[] {
  return points.map(([x, y]): Point => [x + dx, y + dy]);
}

/** Resserre des points vers un centre. */
export function shrunk(points: Point[], [x, y]: Point, scale: number): Point[] {
  return points.map(([pointX, pointY]): Point => [x + (pointX - x) * scale, y + (pointY - y) * scale]);
}

/** Contour refermé, pour le tracer d'un seul trait. */
export const ring = (outline: Point[]): Point[] => [...outline, outline[0]];
