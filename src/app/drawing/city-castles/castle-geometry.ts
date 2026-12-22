/**
 * castle-geometry
 * Les contours d'un château vu du dessus : polygones décalés vers l'intérieur, bords irréguliers, sens d'un contour.
 */
import type { Point } from '../city-houses/house-pen.js';

/** En dessous, deux bords qui se suivent sont presque alignés : leur croisement serait trop loin. */
const NEARLY_ALIGNED = 1e-3;
/** Écart entre deux points d'un bord irrégulier. */
const WOBBLE_STEP = 2;

/** Rectangle d'un coin à l'autre. */
export const rectangleBetween = (left: number, top: number, right: number, bottom: number): Point[] => [
  [left, top],
  [right, top],
  [right, bottom],
  [left, bottom],
];

/** Une ligne droite d'un point à un autre. */
export const segment = (fromX: number, fromY: number, toX: number, toY: number): Point[] => [
  [fromX, fromY],
  [toX, toY],
];

/** Point à la part `share` du chemin de `from` à `to`. */
export const pointBetween = (from: Point, to: Point, share: number): Point => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
];

export const distanceBetween = (from: Point, to: Point): number => Math.hypot(to[0] - from[0], to[1] - from[1]);

/** Surface signée : positive quand le contour tourne dans le sens des aiguilles d'une montre à l'écran. */
export const signedArea = (outline: Point[]): number =>
  outline.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = outline[(i + 1) % outline.length];
    return sum + (x * nextY - nextX * y) / 2;
  }, 0);

/** Le même contour, tourné dans le sens des aiguilles d'une montre. */
export const clockwise = (outline: Point[]): Point[] => (signedArea(outline) < 0 ? [...outline].reverse() : outline);

/** Le contour décalé de `distance` vers l'intérieur (vers l'extérieur si elle est négative), bords parallèles. */
export function insetPolygon(outline: Point[], distance: number): Point[] {
  const side = Math.sign(signedArea(outline)),
    edges = outline.map((from, i) => {
      const to = outline[(i + 1) % outline.length],
        length = distanceBetween(from, to),
        along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
        start: Point = [from[0] - along[1] * distance * side, from[1] + along[0] * distance * side];
      return { along, start };
    });
  return edges.map(({ along, start }, i) => {
    const before = edges.at(i - 1),
      crossing = before.along[0] * along[1] - before.along[1] * along[0];
    if (Math.abs(crossing) < NEARLY_ALIGNED) return start;
    const reach = ((start[0] - before.start[0]) * along[1] - (start[1] - before.start[1]) * along[0]) / crossing;
    return [before.start[0] + before.along[0] * reach, before.start[1] + before.along[1] * reach];
  });
}

/** Le contour découpé en petits bords, chaque point écarté au hasard : une rive, un talus ou un rocher. */
export function wobblyOutline(outline: Point[], wobble: number, random: (from: number, to: number) => number): Point[] {
  return outline.flatMap((from, i) => {
    const to = outline[(i + 1) % outline.length],
      count = Math.max(1, Math.round(distanceBetween(from, to) / WOBBLE_STEP));
    return Array.from({ length: count }, (_, step): Point => {
      const [x, y] = pointBetween(from, to, step / count);
      return [x + random(-wobble / 2, wobble / 2), y + random(-wobble / 2, wobble / 2)];
    });
  });
}

/** Boîte qui entoure un contour. */
export function boundsOf(outline: Point[]): { left: number; top: number; right: number; bottom: number } {
  const xs = outline.map(([x]) => x),
    ys = outline.map(([, y]) => y);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}
