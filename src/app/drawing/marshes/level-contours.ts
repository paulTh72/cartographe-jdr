/**
 * level-contours
 * Lignes de niveau d'un champ de nombres posé sur une grille (« marching squares ») : des contours fermés et lissés,
 * avec le côté haut du champ toujours du même côté du trait.
 */
import type { Point } from '../sea-waves/wave-brush.js';

/** Un champ de nombres : ses colonnes, ses lignes, le coin de sa première valeur et l'écart entre deux valeurs. */
export interface FieldGrid {
  columns: number;
  rows: number;
  left: number;
  top: number;
  step: number;
}

/** Passes de lissage, quand on n'en demande pas d'autres. */
const SMOOTHING_PASSES = 5;
/** Un point de contour ne s'approche pas plus d'un point de la grille, en part de l'écart : évite les points confondus. */
const EDGE_MARGIN = 0.02;
/** Hors de la grille, le champ est tout en bas : les contours se ferment au bord. */
const OUTSIDE = -99;

/** Les quatre côtés d'une case de la grille. */
type Side = 'top' | 'right' | 'bottom' | 'left';
/**
 * Segments à tracer dans une case, d'un côté à l'autre, selon ceux de ses coins qui sont au-dessus du niveau
 * (1 en haut à gauche, 2 en haut à droite, 4 en bas à droite, 8 en bas à gauche).
 */
// prettier-ignore
const SEGMENTS_BY_CORNERS: [Side, Side][][] = [
  [], [['top', 'left']], [['right', 'top']], [['right', 'left']],
  [['bottom', 'right']], [['top', 'left'], ['bottom', 'right']], [['bottom', 'top']], [['bottom', 'left']],
  [['left', 'bottom']], [['top', 'bottom']], [['right', 'top'], ['left', 'bottom']], [['right', 'bottom']],
  [['left', 'right']], [['top', 'right']], [['left', 'top']], [],
];

/**
 * Contours où le champ vaut `level`. Ceux dont la longueur est sous `minLength` sont oubliés ;
 * `smoothingPasses` : plus grand, les contours sont plus ronds et perdent leurs petits détails.
 */
export function levelContours(
  values: Float32Array,
  grid: FieldGrid,
  level: number,
  minLength: number,
  smoothingPasses = SMOOTHING_PASSES,
): Point[][] {
  const heightAt = (column: number, row: number) =>
      column <= 0 || row <= 0 || column >= grid.columns - 1 || row >= grid.rows - 1
        ? OUTSIDE
        : values[row * grid.columns + column] - level,
    nextEdge = linkEdges(grid, heightAt),
    contours: Point[][] = [];
  while (nextEdge.size) {
    const edges: number[] = [];
    let edge: number = nextEdge.keys().next().value;
    while (nextEdge.has(edge)) {
      edges.push(edge);
      const following = nextEdge.get(edge);
      nextEdge.delete(edge);
      edge = following;
    }
    if (edges.length * grid.step * 0.8 < minLength) continue;
    contours.push(
      smoothLoop(
        edges.map((crossedEdge) => crossingPoint(crossedEdge, grid, heightAt)),
        smoothingPasses,
      ),
    );
  }
  return contours;
}

/** Relie chaque côté de case traversé par le niveau au suivant. Un côté a pour numéro 2 × son point, + 1 s'il est vertical. */
function linkEdges(grid: FieldGrid, heightAt: (column: number, row: number) => number) {
  const nextEdge = new Map<number, number>(),
    { columns, rows } = grid;
  for (let row = 0; row < rows - 1; row++)
    for (let column = 0; column < columns - 1; column++) {
      const corners =
        (heightAt(column, row) > 0 ? 1 : 0) +
        (heightAt(column + 1, row) > 0 ? 2 : 0) +
        (heightAt(column + 1, row + 1) > 0 ? 4 : 0) +
        (heightAt(column, row + 1) > 0 ? 8 : 0);
      if (corners === 0 || corners === 15) continue;
      const corner = 2 * (row * columns + column),
        edges: Record<Side, number> = {
          top: corner,
          left: corner + 1,
          bottom: corner + 2 * columns,
          right: corner + 3,
        };
      for (const [from, to] of SEGMENTS_BY_CORNERS[corners]) nextEdge.set(edges[from], edges[to]);
    }
  return nextEdge;
}

/** Place exacte du niveau le long d'un côté de case. */
function crossingPoint(edge: number, grid: FieldGrid, heightAt: (column: number, row: number) => number): Point {
  const isVertical = edge % 2 === 1,
    corner = Math.floor(edge / 2),
    column = corner % grid.columns,
    row = Math.floor(corner / grid.columns),
    start = heightAt(column, row),
    end = isVertical ? heightAt(column, row + 1) : heightAt(column + 1, row),
    share = Math.max(EDGE_MARGIN, Math.min(1 - EDGE_MARGIN, start / (start - end)));
  return [
    grid.left + (column + (isVertical ? 0 : share)) * grid.step,
    grid.top + (row + (isVertical ? share : 0)) * grid.step,
  ];
}

/** Lisse un contour fermé : chaque point va vers le milieu de ses voisins. */
function smoothLoop(loop: Point[], passes: number): Point[] {
  let points = loop;
  for (let pass = 0; pass < passes; pass++)
    points = points.map(([x, y], i): Point => {
      const before = points[(i + points.length - 1) % points.length],
        after = points[(i + 1) % points.length];
      return [(before[0] + 2 * x + after[0]) / 4, (before[1] + 2 * y + after[1]) / 4];
    });
  return points;
}
