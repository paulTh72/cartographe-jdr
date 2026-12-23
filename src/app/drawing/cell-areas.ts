/**
 * cell-areas
 * Zones de cases d'un même terrain, partagées par les marais et la banquise : regrouper les cases voisines d'une même
 * lettre, et mesurer la distance d'un point au bord de sa zone.
 */

/** Une zone à dessiner : ses cases, et leur taille en unités de décor. */
export interface CellArea {
  /** Première colonne et première ligne de cases, puis leur nombre. */
  firstColumn: number;
  firstRow: number;
  columns: number;
  rows: number;
  cellUnits: number;
  contains: (cellX: number, cellY: number) => boolean;
}

/** Au-delà de cette distance, en unités de décor, le bord de la zone ne compte plus. */
const MAX_DEPTH = 24;

/** Numéros des cases de chaque zone d'un seul tenant (cases voisines par un côté, de même lettre). */
export function findCellAreas(
  { cells, width }: { cells: string[]; width: number },
  isWanted: (letter: string) => boolean,
): number[][] {
  const visited = new Set<number>(),
    areas: number[][] = [];
  cells.forEach((letter, start) => {
    if (!isWanted(letter) || visited.has(start)) return;
    visited.add(start);
    const area = [start];
    // la zone s'allonge pendant qu'on la parcourt, de voisine en voisine
    for (const index of area) {
      const column = index % width,
        neighbors = [index - width, index + width];
      if (column > 0) neighbors.push(index - 1);
      if (column < width - 1) neighbors.push(index + 1);
      for (const next of neighbors)
        if (cells[next] === letter && !visited.has(next)) {
          visited.add(next);
          area.push(next);
        }
    }
    areas.push(area.sort((first, second) => first - second));
  });
  return areas;
}

/** Prépare la distance au bord de la zone : mesurée au milieu des cases, puis fondue de l'une à l'autre. */
export function measureDepth(area: CellArea): (x: number, y: number) => number {
  const { firstColumn, firstRow, columns, rows, cellUnits } = area,
    // une case de plus tout autour, pour que la distance passe sous zéro dehors
    width = columns + 2,
    cellDepths = new Float32Array(width * (rows + 2));
  for (let row = -1; row <= rows; row++)
    for (let column = -1; column <= columns; column++)
      cellDepths[(row + 1) * width + column + 1] = cellDepth(area, firstColumn + column, firstRow + row);
  return (x, y) => {
    const gridX = Math.max(0, Math.min(columns + 0.999, x / cellUnits - firstColumn + 0.5)),
      gridY = Math.max(0, Math.min(rows + 0.999, y / cellUnits - firstRow + 0.5)),
      column = Math.floor(gridX),
      row = Math.floor(gridY),
      shareX = gridX - column,
      shareY = gridY - row,
      corner = row * width + column,
      above = cellDepths[corner] * (1 - shareX) + cellDepths[corner + 1] * shareX,
      below = cellDepths[corner + width] * (1 - shareX) + cellDepths[corner + width + 1] * shareX;
    return above * (1 - shareY) + below * shareY;
  };
}

/** Distance du milieu d'une case à la première case hors de la zone ; dehors, une demi-case en négatif. */
function cellDepth({ cellUnits, contains }: CellArea, cellX: number, cellY: number): number {
  if (!contains(cellX, cellY)) return -cellUnits / 2;
  const reach = Math.ceil(MAX_DEPTH / cellUnits);
  let nearest = MAX_DEPTH / cellUnits;
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) {
      const distance = Math.hypot(dx, dy) - 0.5;
      if (distance < nearest && !contains(cellX + dx, cellY + dy)) nearest = distance;
    }
  return nearest * cellUnits;
}
