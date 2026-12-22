/**
 * stone-cells
 * Découpe d'une bande en pierres irrégulières qui s'emboîtent (cellules de Voronoï), en coordonnées déroulées.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { StripArea } from './quay-strip.js';

/** Écart entre deux rangs de pierres, en part de leur taille : les rangs s'imbriquent. */
const ROW_SPACING = 0.88;
/** Une pierre n'est taillée que par ses voisines à moins de cette distance, en tailles de pierre. */
const NEIGHBOR_REACH = 2.6;
/** Une pierre rentrée garde au moins cette part de son rayon. */
const SMALLEST_INSET = 0.3;

/** Garde la partie du polygone plus proche de `kept` que de `other`. */
function cutTowardNeighbor(polygon: Point[], kept: Point, other: Point): Point[] {
  const sideOf = ([x, y]: Point) =>
      (x - (kept[0] + other[0]) / 2) * (other[0] - kept[0]) + (y - (kept[1] + other[1]) / 2) * (other[1] - kept[1]),
    cut: Point[] = [];
  polygon.forEach((point, i) => {
    const next = polygon[(i + 1) % polygon.length],
      side = sideOf(point),
      nextSide = sideOf(next),
      share = side / (side - nextSide);
    if (side <= 0) cut.push(point);
    if (side * nextSide < 0)
      cut.push([point[0] + (next[0] - point[0]) * share, point[1] + (next[1] - point[1]) * share]);
  });
  return cut;
}

/** Milieux des pierres : des rangs décalés, dérangés de `irregularity` (en part de leur taille). */
function stoneCenters(area: StripArea, size: number, irregularity: number, random: () => number): Point[] {
  const [alongStart, acrossStart, alongEnd, acrossEnd] = area,
    centers: Point[] = [];
  let row = 0;
  for (let across = acrossStart + size * 0.45; across < acrossEnd; across += size * ROW_SPACING, row++)
    for (let along = alongStart - size + (row % 2) * size * 0.5; along < alongEnd + size; along += size)
      centers.push([
        along + (random() - 0.5) * size * irregularity,
        across + (random() - 0.5) * size * irregularity * 0.8,
      ]);
  return centers;
}

/**
 * Les milieux rangés par tranches de `reach` le long du quai ou de la rue ; chaque tranche a aussi ceux de ses deux
 * voisines. Une longue rue a des milliers de pierres : on ne compare chacune qu'à celles qui peuvent la toucher.
 */
function groupNearbyCenters(centers: Point[], reach: number): Map<number, Point[]> {
  const slices = new Map<number, Point[]>();
  for (const center of centers) {
    const slice = Math.floor(center[0] / reach);
    for (const near of [slice - 1, slice, slice + 1]) {
      if (!slices.has(near)) slices.set(near, []);
      slices.get(near).push(center);
    }
  }
  return slices;
}

/** Pierres irrégulières qui remplissent le rectangle, chacune par ses coins. */
export function stoneCells(area: StripArea, size: number, irregularity: number, random: () => number): Point[][] {
  const [alongStart, acrossStart, alongEnd, acrossEnd] = area,
    centers = stoneCenters(area, size, irregularity, random),
    reach = size * NEIGHBOR_REACH,
    nearbyCenters = groupNearbyCenters(centers, reach);
  return centers
    .map((center) => {
      let cell: Point[] = [
        [alongStart, acrossStart],
        [alongEnd, acrossStart],
        [alongEnd, acrossEnd],
        [alongStart, acrossEnd],
      ];
      for (const other of nearbyCenters.get(Math.floor(center[0] / reach)))
        if (other !== center && Math.hypot(center[0] - other[0], center[1] - other[1]) < reach)
          cell = cutTowardNeighbor(cell, center, other);
      return cell;
    })
    .filter((cell) => cell.length > 2);
}

/** Pierre rentrée de `gap` vers son milieu, pour laisser voir le joint. */
export function insetCell(cell: Point[], gap: number): Point[] {
  const centerX = cell.reduce((sum, point) => sum + point[0], 0) / cell.length,
    centerY = cell.reduce((sum, point) => sum + point[1], 0) / cell.length;
  return cell.map(([x, y]) => {
    const share = Math.max(SMALLEST_INSET, 1 - gap / (Math.hypot(x - centerX, y - centerY) || 1));
    return [centerX + (x - centerX) * share, centerY + (y - centerY) * share];
  });
}
