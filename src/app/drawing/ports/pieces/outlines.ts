/**
 * outlines
 * Contours communs aux pièces des ports.
 */
import { TAU } from '../../../core/constants.js';
import type { Point } from '../../ships/ship-surfaces.js';

const CIRCLE_POINTS = 14;

/** Contour fermé d'un cercle, ou d'une ellipse si les deux rayons diffèrent. */
export function circleAround([x, y]: Point, radiusX: number, radiusY = radiusX): Point[] {
  return Array.from({ length: CIRCLE_POINTS + 1 }, (_, i): Point => {
    const angle = (i * TAU) / CIRCLE_POINTS;
    return [x + Math.cos(angle) * radiusX, y + Math.sin(angle) * radiusY];
  });
}
