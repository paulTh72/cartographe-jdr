/**
 * realm-lattice
 * La grille de coins sur laquelle passent les frontières : un « nœud » est un coin de case, une « arête » relie deux
 * nœuds voisins et sépare deux cases. Une frontière est une suite de nœuds.
 * Numéros : nœud = y × (largeur + 1) + x ; arête = nœud × 2 (vers la droite) ou nœud × 2 + 1 (vers le bas).
 */
import { appState } from '../../core/state.js';
import { isKnownLand } from '../../models/terrain.model.js';

/** Code d'une case qui n'appartient à aucun royaume. */
export const NO_REALM = '0';

/** La carte vue par les frontières. */
export interface RealmGrid {
  width: number;
  height: number;
  cellSize: number;
  /** Une lettre de terrain par case. */
  cells: string[];
  /** Un code de royaume par case. */
  realm: string[];
  /** Nœuds par ligne : largeur + 1. */
  nodesPerRow: number;
  nodeCount: number;
}

/** La grille de la carte ouverte (sans royaume peint, toutes les cases sont libres). */
export function currentRealmGrid(): RealmGrid {
  const { w: width, h: height, cells, realm } = appState.currentMap;
  return {
    width,
    height,
    cellSize: appState.cellSize,
    cells,
    realm: realm || Array(width * height).fill(NO_REALM),
    nodesPerRow: width + 1,
    nodeCount: (width + 1) * (height + 1),
  };
}

/** Vrai si la case existe et n'est pas de l'eau. */
export const isLandAt = (grid: RealmGrid, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < grid.width && y < grid.height && isKnownLand(grid.cells[y * grid.width + x]);

/** Position d'un nœud sur la carte [x, y]. */
export const nodePoint = (grid: RealmGrid, node: number): number[] => [
  (node % grid.nodesPerRow) * grid.cellSize,
  Math.floor(node / grid.nodesPerRow) * grid.cellSize,
];

/** Passes d'adoucissement d'une frontière : plus il y en a, moins on voit les marches des cases. */
const SOFTENING_PASSES = 4;

/** Les points d'une ligne de nœuds, marches adoucies ; ses deux bouts ne bougent pas. */
export function softenedLine(grid: RealmGrid, nodes: number[]): number[][] {
  let points = nodes.map((node) => nodePoint(grid, node));
  for (let pass = 0; pass < SOFTENING_PASSES; pass++)
    points = points.map(([x, y], index) => {
      const before = points[index - 1],
        after = points[index + 1];
      return before && after ? [(before[0] + 2 * x + after[0]) / 4, (before[1] + 2 * y + after[1]) / 4] : [x, y];
    });
  return points;
}

/** Le nœud le plus proche d'un point de la carte. */
export function nearestNode(grid: RealmGrid, x: number, y: number): number {
  const column = Math.max(0, Math.min(grid.width, Math.round(x / grid.cellSize))),
    row = Math.max(0, Math.min(grid.height, Math.round(y / grid.cellSize)));
  return row * grid.nodesPerRow + column;
}

/** Les nœuds voisins (4 au plus). */
export function neighborNodes(grid: RealmGrid, node: number): number[] {
  const x = node % grid.nodesPerRow,
    neighbors: number[] = [];
  if (x < grid.width) neighbors.push(node + 1);
  if (x > 0) neighbors.push(node - 1);
  if (node + grid.nodesPerRow < grid.nodeCount) neighbors.push(node + grid.nodesPerRow);
  if (node >= grid.nodesPerRow) neighbors.push(node - grid.nodesPerRow);
  return neighbors;
}

/** L'arête entre deux nœuds voisins. */
export const edgeBetween = (start: number, end: number): number =>
  Math.min(start, end) * 2 + (Math.abs(start - end) === 1 ? 0 : 1);

/** Les deux cases séparées par une arête, en coordonnées [x, y] (elles peuvent être hors de la carte). */
export function cellsBesideEdge(grid: RealmGrid, edge: number): [number[], number[]] {
  const node = edge >> 1,
    x = node % grid.nodesPerRow,
    y = Math.floor(node / grid.nodesPerRow);
  return edge % 2
    ? [
        [x - 1, y],
        [x, y],
      ]
    : [
        [x, y - 1],
        [x, y],
      ];
}

/** Une case voisine, et l'arête qui l'en sépare. */
export interface NeighborCell {
  cell: number;
  edge: number;
}

/** Les cases voisines d'une case (4 au plus), dans la carte. */
export function neighborCells(grid: RealmGrid, cell: number): NeighborCell[] {
  const x = cell % grid.width,
    y = Math.floor(cell / grid.width),
    corner = y * grid.nodesPerRow + x,
    neighbors: NeighborCell[] = [];
  if (x > 0) neighbors.push({ cell: cell - 1, edge: corner * 2 + 1 });
  if (x < grid.width - 1) neighbors.push({ cell: cell + 1, edge: (corner + 1) * 2 + 1 });
  if (y > 0) neighbors.push({ cell: cell - grid.width, edge: corner * 2 });
  if (y < grid.height - 1) neighbors.push({ cell: cell + grid.width, edge: (corner + grid.nodesPerRow) * 2 });
  return neighbors;
}

/** Vrai si l'arête est une frontière : de la terre des deux côtés, et deux royaumes différents. */
export function isBorderEdge(grid: RealmGrid, edge: number): boolean {
  const [[x0, y0], [x1, y1]] = cellsBesideEdge(grid, edge);
  return (
    isLandAt(grid, x0, y0) &&
    isLandAt(grid, x1, y1) &&
    grid.realm[y0 * grid.width + x0] !== grid.realm[y1 * grid.width + x1]
  );
}

/** Vrai si l'arête est un bout de côte : de la terre d'un seul côté (le bord de la carte compte comme une côte). */
export function isShoreEdge(grid: RealmGrid, edge: number): boolean {
  const [[x0, y0], [x1, y1]] = cellsBesideEdge(grid, edge);
  return isLandAt(grid, x0, y0) !== isLandAt(grid, x1, y1);
}
