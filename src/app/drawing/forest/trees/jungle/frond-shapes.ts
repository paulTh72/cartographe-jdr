/**
 * frond-shapes
 * Géométrie des palmes et des frondes de la jungle : la nervure qui retombe, le contour dentelé et les folioles,
 * sans rien peindre. Chaque style les peint ensuite à sa manière (`frond-painters`).
 */
import { type Point, smoothCurve } from '../../../sea-waves/wave-brush.js';

/** Points calculés entre deux points d'une nervure. */
const AXIS_STEPS = 6;
/** Écart au hasard de la direction d'une palme, en radians. */
const ANGLE_SPREAD = 0.16;

/** Une palme de la couronne : `side` va de -1 (à gauche) à 1 (à droite), `length` varie autour de 1. */
export interface CrownFrond {
  side: number;
  angle: number;
  length: number;
}

/** Palmes en éventail au sommet du tronc ; `spread` est l'ouverture : 1 va d'un côté à l'autre à l'horizontale. */
export function crownFronds(random: () => number, count: number, spread: number): CrownFrond[] {
  const fronds: CrownFrond[] = [];
  for (let i = 0; i < count; i++) {
    const side = (i / (count - 1)) * 2 - 1,
      angle = -Math.PI / 2 + side * spread * (Math.PI / 2) + (random() - 0.5) * ANGLE_SPREAD;
    fronds.push({ side, angle, length: 0.88 + random() * 0.24 });
  }
  // les palmes dressées sont derrière, celles des côtés passent devant
  return fronds.sort((a, b) => Math.abs(a.side) - Math.abs(b.side));
}

/** Nervure d'une palme partie de `base` : elle retombe de `droop` à son bout, et `wind` la pousse vers la droite. */
export function frondAxis([x, y]: Point, angle: number, length: number, droop: number, wind = 0): Point[] {
  const points = [0, 0.25, 0.5, 0.75, 1].map(
    (t): Point => [
      x + Math.cos(angle) * length * t * (1 - t * t * 0.12) + wind * t * t,
      y + Math.sin(angle) * length * t + droop * t * t,
    ],
  );
  return smoothCurve(points, AXIS_STEPS);
}

/** Directions de la courbe au point `index` : le long, et en travers. */
export function directionsAt(curve: Point[], index: number): { along: Point; across: Point } {
  const before = curve[Math.max(0, index - 1)],
    after = curve[Math.min(curve.length - 1, index + 1)],
    dx = after[0] - before[0],
    dy = after[1] - before[1],
    length = Math.hypot(dx, dy) || 1;
  return { along: [dx / length, dy / length], across: [-dy / length, dx / length] };
}

/** Largeur d'une palme le long de sa nervure, en part de sa plus grande largeur. */
export function frondWidthAt(t: number): number {
  return Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)), 0.75);
}

/** Point à côté de la nervure : `acrossOffset` en travers, `alongOffset` vers le bout. */
export function besideAxis(axis: Point[], index: number, acrossOffset: number, alongOffset = 0): Point {
  const { along, across } = directionsAt(axis, index),
    [x, y] = axis[index];
  return [x + across[0] * acrossOffset + along[0] * alongOffset, y + across[1] * acrossOffset + along[1] * alongOffset];
}

/** Dents d'une palme : leur nombre de chaque côté, et leur profondeur en part de la largeur. */
export interface FrondTeeth {
  count: number;
  depth: number;
}

/** Contour d'une palme aux folioles pointues, couchées vers le bout. */
export function toothedOutline(axis: Point[], width: number, teeth: FrondTeeth, random: () => number): Point[] {
  const edge = (side: number) => {
    const points: Point[] = [];
    for (let i = 0; i <= teeth.count; i++) {
      const t = i / (teeth.count + 0.6),
        index = Math.round(t * (axis.length - 1)),
        halfWidth = width * frondWidthAt(t),
        reach = halfWidth * (0.9 + random() * 0.25);
      points.push(besideAxis(axis, index, side * halfWidth * (1 - teeth.depth)));
      points.push(besideAxis(axis, index, side * reach, halfWidth * 0.75));
    }
    return points;
  };
  return [axis[0], ...edge(1), axis[axis.length - 1], ...edge(-1).reverse()];
}

/** Contour d'une fronde au bord en festons arrondis. */
export function scallopedOutline(axis: Point[], width: number): Point[] {
  const last = axis.length - 1;
  const edge = (side: number) => {
    const points: Point[] = [];
    for (let i = 0; i <= 8; i++)
      for (const [shift, reach] of [
        [0, 0.72],
        [0.4, 1.12],
      ]) {
        const t = Math.min(1, (i + shift) / 8.4);
        points.push(besideAxis(axis, Math.round(t * last), side * width * frondWidthAt(t) * reach));
      }
    return smoothCurve(points, 3);
  };
  return [...edge(1), axis[last], ...edge(-1).reverse()];
}

/** Forme d'une foliole, en part de la largeur de la palme : son milieu et son bout, le long puis en travers. */
export interface LeafletShape {
  middle: Point;
  tip: Point;
  /** De combien le bout retombe. */
  drop?: number;
}

/** Ligne d'une foliole partie de la nervure, du côté `side`. */
export function leafletLine(axis: Point[], index: number, side: number, width: number, shape: LeafletShape): Point[] {
  const { middle, tip, drop = 0 } = shape,
    [tipX, tipY] = besideAxis(axis, index, side * width * tip[1], width * tip[0]);
  return [
    axis[index],
    besideAxis(axis, index, side * width * middle[1], width * middle[0]),
    [tipX, tipY + width * drop],
  ];
}
