/**
 * roof-shape
 * La géométrie d'un toit vu du dessus, dans son repère : le faîte est sur l'axe x. Donne son contour, un peu irrégulier
 * selon la matière, et ses pans.
 */
import type { RoofTexture } from './house-looks.js';
import type { RoofEnd, RoofPart } from './house-parts.js';
import type { HousePen, Point } from './house-pen.js';

/** Un pan : son contour, la direction de sa pente, et le point du faîte d'où elle part. */
export interface RoofSlope {
  outline: Point[];
  down: Point;
  top: Point;
}

/** Le faîte et les pans d'un toit. */
export interface RoofShape {
  halfWidth: number;
  halfHeight: number;
  ridgeStart: Point;
  ridgeEnd: Point;
  slopes: RoofSlope[];
}

/** De combien le bout du faîte rentre, en part de la demi-profondeur (une noue avance dans le toit voisin). */
const RIDGE_INSET: Record<RoofEnd, number> = { gable: 0, hip: 1, halfHip: 0.55, valley: -1 };
/** Demi-largeur de la petite croupe à la gouttière, en part de la demi-profondeur. */
const HALF_HIP_WIDTH = 0.5;
/** Arrondi des coins, et irrégularité des bords, selon la matière. */
const CORNER_RADIUS: Partial<Record<RoofTexture, number>> = { thatch: 1.5, palms: 0.6 };
const EDGE_WOBBLE: Partial<Record<RoofTexture, number>> = { thatch: 0.13, palms: 0.5, shingles: 0.13, planks: 0.13 };
const NEAT_EDGE_WOBBLE = 0.05;
/** Écart entre deux points d'un bord : serré pour les dents des palmes. */
const EDGE_STEP = 1.6;
const PALM_EDGE_STEP = 0.7;
const CORNER_STEPS = 4;

/** Demi-largeur d'une croupe à la gouttière. */
export const hipReach = (end: RoofEnd, halfHeight: number): number =>
  end === 'hip' ? halfHeight : end === 'halfHip' ? halfHeight * HALF_HIP_WIDTH : 0;

/** Le faîte et les pans d'un toit. */
export function roofShapeOf({ width, height, start, end }: RoofPart): RoofShape {
  const halfWidth = width / 2,
    halfHeight = height / 2,
    ridgeStart: Point = [-halfWidth + RIDGE_INSET[start] * halfHeight, 0],
    ridgeEnd: Point = [halfWidth - RIDGE_INSET[end] * halfHeight, 0],
    startHip = hipReach(start, halfHeight),
    endHip = hipReach(end, halfHeight);
  const longSlope = (side: 1 | -1): RoofSlope => ({
    outline: [
      ridgeStart,
      ridgeEnd,
      [halfWidth, side * endHip],
      [halfWidth, side * halfHeight],
      [-halfWidth, side * halfHeight],
      // une noue va droit au faîte du toit voisin : passer par l'axe lui ôterait sa matière
      ...(start === 'valley' ? [] : [[-halfWidth, side * startHip] as Point]),
    ],
    down: [0, side],
    top: [0, 0],
  });
  const hipSlope = (side: 1 | -1, reach: number, top: Point): RoofSlope => ({
    outline: [[side * halfWidth, -reach], [side * halfWidth, reach], top],
    down: [side, 0],
    top,
  });
  return {
    halfWidth,
    halfHeight,
    ridgeStart,
    ridgeEnd,
    slopes: [
      longSlope(-1),
      longSlope(1),
      ...(startHip ? [hipSlope(-1, startHip, ridgeStart)] : []),
      ...(endHip ? [hipSlope(1, endHip, ridgeEnd)] : []),
    ],
  };
}

/** Le contour du toit : coins arrondis et bords irréguliers selon la matière ; une noue finit en pointe. */
export function roofOutline(pen: HousePen, { halfWidth, halfHeight, ridgeStart }: RoofShape, start: RoofEnd): Point[] {
  const { texture } = pen.roofLook,
    corners: Point[] = [
      [-halfWidth, -halfHeight],
      [halfWidth, -halfHeight],
      [halfWidth, halfHeight],
      [-halfWidth, halfHeight],
    ];
  return roughenEdges(
    pen,
    start === 'valley' ? [...corners, ridgeStart] : roundCorners(corners, CORNER_RADIUS[texture] || 0),
    texture === 'palms' ? PALM_EDGE_STEP : EDGE_STEP,
    EDGE_WOBBLE[texture] ?? NEAT_EDGE_WOBBLE,
  );
}

/** Remplace chaque coin par une petite courbe. */
function roundCorners(points: Point[], radius: number): Point[] {
  if (!radius) return points;
  const towards = (from: Point, to: Point): Point => {
    const share = radius / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1);
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
  };
  return points.flatMap((corner, i) => {
    const from = towards(corner, points[(i + points.length - 1) % points.length]),
      to = towards(corner, points[(i + 1) % points.length]);
    return Array.from({ length: CORNER_STEPS + 1 }, (_, step): Point => {
      const t = step / CORNER_STEPS,
        at = (axis: 0 | 1) => (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * corner[axis] + t * t * to[axis];
      return [at(0), at(1)];
    });
  });
}

/** Ajoute des points le long de chaque côté, un peu à l'écart de la ligne droite. */
function roughenEdges(pen: HousePen, points: Point[], step: number, wobble: number): Point[] {
  return points.flatMap((from, i) => {
    const to = points[(i + 1) % points.length],
      dx = to[0] - from[0],
      dy = to[1] - from[1],
      length = Math.hypot(dx, dy) || 1,
      count = Math.max(1, Math.round(length / step));
    return Array.from({ length: count }, (_, k): Point => {
      const offset = k ? pen.random(-wobble, wobble) : 0;
      return [from[0] + (dx * k) / count + (dy / length) * offset, from[1] + (dy * k) / count - (dx / length) * offset];
    });
  });
}
