/**
 * outline-depth
 * Sur une grille de petites cases, trouve celles qui sont dans un contour fermé et leur distance au bord.
 * C'est la mesure qui donne son arrondi à chaque volume. Chaque case retient le segment du bord le plus proche et
 * le propose à ses voisines : bien plus rapide que de mesurer tous les segments depuis chaque case.
 */
import { BeastPoint, distanceToSegment } from './beast-points.js';

/** Côté d'une case, en unités de dessin : plus petit, l'ombre est plus fine mais plus longue à calculer. */
export const CELL_SIZE = 0.25;

/** Rectangle de cases ; `left` et `top` comptent en cases depuis l'origine du dessin. */
export interface CellArea {
  left: number;
  top: number;
  columns: number;
  rows: number;
}

/** Cases d'un contour : leur position dans la grille, et leur profondeur sous le bord. */
export interface DepthMap {
  area: CellArea;
  /** Profondeur de chaque case, ou -1 en dehors du contour. */
  depths: Float32Array;
  deepest: number;
}

/** Une case, et pour elle la distance au segment retenu. */
interface NearestEdges {
  segments: Int32Array;
  distances: Float32Array;
}

/** Le plus petit rectangle de cases qui contient ces contours, avec `margin` cases en plus de chaque côté. */
export function areaAround(outlines: BeastPoint[][], margin: number): CellArea {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const outline of outlines)
    for (const [x, y] of outline) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  const left = Math.floor(minX / CELL_SIZE) - margin,
    top = Math.floor(minY / CELL_SIZE) - margin;
  return {
    left,
    top,
    columns: Math.ceil(maxX / CELL_SIZE) + margin - left + 1,
    rows: Math.ceil(maxY / CELL_SIZE) + margin - top + 1,
  };
}

/** Profondeur de toutes les cases à l'intérieur du contour. */
export function measureDepths(outline: BeastPoint[]): DepthMap {
  const area = areaAround([outline], 1),
    inside = cellsInside(outline, area),
    { distances } = nearestEdges(outline, area),
    depths = new Float32Array(distances.length).fill(-1);
  let deepest = 0;
  inside.forEach((isIn, cell) => {
    if (!isIn) return;
    depths[cell] = distances[cell];
    deepest = Math.max(deepest, distances[cell]);
  });
  return { area, depths, deepest };
}

/** 1 pour les cases dont le centre est dans le contour : chaque ligne est remplie entre deux traversées du bord. */
function cellsInside(outline: BeastPoint[], area: CellArea): Uint8Array {
  const inside = new Uint8Array(area.columns * area.rows);
  for (let row = 0; row < area.rows; row++) {
    const y = (area.top + row) * CELL_SIZE,
      crossings: number[] = [];
    outline.forEach(([endX, endY], i) => {
      const [startX, startY] = outline[(i + outline.length - 1) % outline.length];
      if (endY > y !== startY > y) crossings.push(((startX - endX) * (y - endY)) / (startY - endY) + endX);
    });
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const first = Math.ceil(crossings[i] / CELL_SIZE) - area.left,
        last = Math.floor(crossings[i + 1] / CELL_SIZE) - area.left;
      inside.fill(1, row * area.columns + first, row * area.columns + last + 1);
    }
  }
  return inside;
}

/** Le segment du bord le plus proche de chaque case, de proche en proche à partir du bord. */
function nearestEdges(outline: BeastPoint[], area: CellArea): NearestEdges {
  const count = area.columns * area.rows,
    nearest: NearestEdges = { segments: new Int32Array(count).fill(-1), distances: new Float32Array(count).fill(1e9) },
    propose = (cell: number, segment: number) => {
      if (segment < 0 || segment === nearest.segments[cell]) return;
      const x = (area.left + (cell % area.columns)) * CELL_SIZE,
        y = (area.top + Math.floor(cell / area.columns)) * CELL_SIZE,
        start = outline[(segment + outline.length - 1) % outline.length],
        distance = distanceToSegment(start, outline[segment], x, y);
      if (distance >= nearest.distances[cell]) return;
      nearest.distances[cell] = distance;
      nearest.segments[cell] = segment;
    };
  seedCellsAlongOutline(outline, area, propose);
  spreadToNeighbours(area, nearest, propose);
  return nearest;
}

/** Donne à chaque case traversée par le bord le segment qui la traverse. */
function seedCellsAlongOutline(
  outline: BeastPoint[],
  area: CellArea,
  propose: (cell: number, segment: number) => void,
) {
  outline.forEach((end, segment) => {
    const start = outline[(segment + outline.length - 1) % outline.length],
      steps = Math.ceil((Math.hypot(end[0] - start[0], end[1] - start[1]) / CELL_SIZE) * 2) + 1;
    for (let step = 0; step <= steps; step++) {
      const x = start[0] + ((end[0] - start[0]) * step) / steps,
        y = start[1] + ((end[1] - start[1]) * step) / steps,
        column = Math.round(x / CELL_SIZE) - area.left,
        row = Math.round(y / CELL_SIZE) - area.top;
      propose(row * area.columns + column, segment);
    }
  });
}

/** Deux passages, en descendant puis en remontant : chaque case essaie les segments de ses voisines déjà vues. */
function spreadToNeighbours(area: CellArea, nearest: NearestEdges, propose: (cell: number, segment: number) => void) {
  const { columns, rows } = area,
    seenBefore = [-1, -columns, -columns - 1, -columns + 1],
    visit = (row: number, column: number, direction: 1 | -1) => {
      const cell = row * columns + column;
      for (const offset of seenBefore) propose(cell, nearest.segments[cell + offset * direction] ?? -1);
    };
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) visit(row, column, 1);
    for (let column = columns - 1; column >= 0; column--)
      propose(row * columns + column, nearest.segments[row * columns + column + 1] ?? -1);
  }
  for (let row = rows - 1; row >= 0; row--) {
    for (let column = columns - 1; column >= 0; column--) visit(row, column, -1);
    for (let column = 0; column < columns; column++)
      propose(row * columns + column, nearest.segments[row * columns + column - 1] ?? -1);
  }
}
