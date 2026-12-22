/**
 * heraldry-shapes
 * Les formes des blasons et des bannières : tracés écrits en texte, contours symétriques, copies tournées ou
 * retournées, et contour décalé vers l'intérieur (bordures, galons, rangs de rivets).
 */
import { TAU } from '../../../core/constants.js';
import { pointInPolygon } from '../../../core/utils/math.util.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';

export type { Point };

/** Points ajoutés entre deux points d'une courbe. */
const CURVE_STEPS = 7;
/** Deux points plus proches que cela n'en font qu'un. */
const SAME_POINT_DISTANCE = 0.05;
/** Écart des points d'un contour décalé, et marge sous laquelle un point est dans une boucle. */
const INSET_STEP = 0.8;
const INSET_TOLERANCE = 0.32;

/** Tracé écrit « x,y x,y » : les points sont lissés, et un « | » marque un angle vif. */
export function smoothPath(written: string, steps = CURVE_STEPS): Point[] {
  const outline: Point[] = [];
  for (const part of written.split('|')) {
    const corners = part
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number) as Point);
    for (const point of corners.length < 3 ? corners : smoothCurve(corners, steps)) {
      const last = outline[outline.length - 1];
      if (!last || Math.hypot(last[0] - point[0], last[1] - point[1]) > SAME_POINT_DISTANCE) outline.push(point);
    }
  }
  return outline;
}

/** Points retournés de gauche à droite. */
export const mirrored = (points: Point[]): Point[] => points.map(([x, y]) => [-x, y]);

/** Points gardés à droite (`side` à 1) ou retournés à gauche (-1). */
export const onSide = (points: Point[], side: number): Point[] => (side < 0 ? mirrored(points) : points);

/** Fait un dessin à droite, puis à gauche. */
export function onBothSides(draw: (side: number) => void) {
  draw(1);
  draw(-1);
}

/** Tracé à segments droits, écrit « x,y x,y ». */
export function straightPath(written: string): Point[] {
  return written.split(' ').map((pair) => pair.split(',').map(Number) as Point);
}

/** Contour symétrique, écrit par sa moitié droite, de haut en bas. */
export function symmetricPath(written: string): Point[] {
  const rightHalf = smoothPath(written);
  return [...rightHalf, ...mirrored(rightHalf).reverse()];
}

/** Points tournés, agrandis puis posés en (x, y). */
export function moved(points: Point[], x: number, y: number, scale = 1, angle = 0): Point[] {
  const cosine = Math.cos(angle),
    sine = Math.sin(angle);
  return points.map(([dx, dy]) => [x + (dx * cosine - dy * sine) * scale, y + (dx * sine + dy * cosine) * scale]);
}

/** Cercle, ou ovale si `radiusY` est donné. */
export const circlePoints = (x: number, y: number, radius: number, count = 36, radiusY = radius): Point[] =>
  Array.from({ length: count }, (_, i) => [
    x + Math.cos((i / count) * TAU) * radius,
    y + Math.sin((i / count) * TAU) * radiusY,
  ]);

/** Rectangle centré en (x, y). */
export const boxPoints = (x: number, y: number, width: number, height: number): Point[] => [
  [x - width / 2, y - height / 2],
  [x + width / 2, y - height / 2],
  [x + width / 2, y + height / 2],
  [x - width / 2, y + height / 2],
];

/** Ajoute des points le long des côtés, pour que la toile puisse les faire onduler. */
export function densePoints(points: Point[], isClosed: boolean, step = 2.5): Point[] {
  const dense: Point[] = [];
  points.forEach((point, i) => {
    if (!isClosed && i === points.length - 1) return dense.push(point);
    const next = points[(i + 1) % points.length],
      count = Math.max(1, Math.ceil(Math.hypot(next[0] - point[0], next[1] - point[1]) / step));
    for (let part = 0; part < count; part++)
      dense.push([point[0] + ((next[0] - point[0]) * part) / count, point[1] + ((next[1] - point[1]) * part) / count]);
  });
  return dense;
}

/** Sens d'un contour : 1 s'il tourne comme les aiguilles d'une montre à l'écran, -1 sinon. */
export function turnOf(outline: Point[]): number {
  const doubleArea = outline.reduce((sum, point, i) => {
    const next = outline[(i + 1) % outline.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0);
  return doubleArea > 0 ? 1 : -1;
}

/** Contour décalé vers l'intérieur ; les boucles qui naissent dans les angles vifs sont retirées. */
export function insetOutline(outline: Point[], depth: number): Point[] {
  const edge = densePoints(outline, true, INSET_STEP),
    turn = turnOf(edge),
    insetPoints: Point[] = [],
    // au carré : on compare des centaines de distances, sans calculer de racine
    loopDistance = (depth - INSET_TOLERANCE) ** 2;
  edge.forEach((point, i) => {
    const next = edge[(i + 1) % edge.length],
      length = Math.hypot(next[0] - point[0], next[1] - point[1]);
    if (!length) return;
    const x = (point[0] + next[0]) / 2 - ((next[1] - point[1]) / length) * turn * depth,
      y = (point[1] + next[1]) / 2 + ((next[0] - point[0]) / length) * turn * depth,
      isInLoop = edge.some(([edgeX, edgeY]) => (edgeX - x) ** 2 + (edgeY - y) ** 2 < loopDistance);
    if (!isInLoop && pointInPolygon(x, y, outline)) insetPoints.push([x, y]);
  });
  return insetPoints;
}
