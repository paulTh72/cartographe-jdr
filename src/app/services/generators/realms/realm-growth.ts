/**
 * realm-growth
 * Génération des royaumes, étape 2 : étendre les territoires depuis leurs sièges, tous en même temps.
 * Chaque case revient au royaume qui l'atteint avec le moins d'effort. Les montagnes ralentissent, et passer un
 * fleuve ou prendre la mer coûte cher : c'est là que deux voisins se rencontrent, donc que passent les frontières.
 */
import { fractalNoise } from '../../../core/utils/math.util.js';
import { UNKNOWN_LAND, isWater, withTerrainVariants } from '../../../models/terrain.model.js';
import { naturalLines } from '../../realm-borders/natural-lines.js';
import { cellsBesideEdge, NO_REALM } from '../../realm-borders/realm-lattice.js';
import type { RealmGen } from './realm-context.js';

/** Effort pour traverser une case, selon son terrain (absent = 1, comme la prairie). */
const TERRAIN_EFFORT: Record<string, number> = withTerrainVariants({
  f: 1.3,
  t: 1.4,
  j: 1.6,
  h: 1.4,
  k: 1.8,
  w: 1.8,
  d: 1.5,
  n: 1.8,
  m: 4,
  a: 6,
  v: 6,
});
/** Effort sur l'eau : les îles proches rejoignent un royaume de la côte. */
const WATER_EFFORT = 1.5;
/** Effort en plus pour passer un fleuve, en cases de référence : plus il est grand, plus les fleuves font frontière. */
const RIVER_CROSSING_EFFORT = 9;
/** Effort en plus pour embarquer, en cases de référence : sans lui, un royaume sauterait par-dessus une baie. */
const EMBARKING_EFFORT = 12;
/** Les irrégularités du terrain font varier l'effort d'une case de cette part, en plus ou en moins. */
const ROUGHNESS = 0.6;
/** Finesse de ces irrégularités : plus elle est grande, plus les frontières de plaine serpentent. */
const ROUGHNESS_FREQUENCY = 0.22;
/** Les efforts sont comptés en nombres entiers, à cette précision. */
const EFFORT_PRECISION = 10;
/** Case atteinte par aucun royaume. */
const UNCLAIMED = -1;

const NEIGHBOR_OFFSETS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy])).filter(([dx, dy]) => dx || dy);

/** Partage les terres libres entre les sièges. Renvoie, pour chaque case, le numéro du siège, ou -1. */
export function growTerritories(c: RealmGen): Int8Array {
  const { grid, seats } = c,
    owner = new Int8Array(grid.cells.length).fill(UNCLAIMED),
    bestEffort = new Float64Array(grid.cells.length).fill(Infinity),
    cellEffort = effortOfCells(c),
    crossings = riverCrossings(c),
    // une liste de cases par effort remplace une file triée
    cellsByEffort: number[][] = [seats.map((seat) => seat.cell)];
  seats.forEach((seat, index) => {
    owner[seat.cell] = index;
    bestEffort[seat.cell] = 0;
  });
  for (let effort = 0; effort < cellsByEffort.length; effort++)
    for (const cell of cellsByEffort[effort] || []) {
      if (bestEffort[cell] !== effort) continue;
      for (const [dx, dy] of NEIGHBOR_OFFSETS) {
        const x = (cell % grid.width) + dx,
          y = Math.floor(cell / grid.width) + dy,
          neighbor = y * grid.width + x;
        if (x < 0 || y < 0 || x >= grid.width || y >= grid.height || !Number.isFinite(cellEffort[neighbor])) continue;
        const stepEffort =
            cellEffort[neighbor] * Math.hypot(dx, dy) +
            (isRiverBetween(c, crossings, cell, dx, dy) ? RIVER_CROSSING_EFFORT * c.scale : 0) +
            (isWater(grid.cells[neighbor]) && !isWater(grid.cells[cell]) ? EMBARKING_EFFORT * c.scale : 0),
          reached = effort + Math.max(1, Math.round((stepEffort / seats[owner[cell]].power) * EFFORT_PRECISION));
        if (reached >= bestEffort[neighbor]) continue;
        bestEffort[neighbor] = reached;
        owner[neighbor] = owner[cell];
        (cellsByEffort[reached] ||= []).push(neighbor);
      }
    }
  return owner;
}

/** L'effort de chaque case ; infini sur un royaume gardé et sur l'inconnu, qu'on ne traverse pas. */
function effortOfCells(c: RealmGen): Float64Array {
  const { cells, realm, width } = c.grid,
    frequency = ROUGHNESS_FREQUENCY / c.scale;
  return Float64Array.from(cells, (terrain, cell) => {
    if (realm[cell] !== NO_REALM || terrain === UNKNOWN_LAND) return Infinity;
    if (isWater(terrain)) return WATER_EFFORT;
    const roughness = fractalNoise((cell % width) * frequency, Math.floor(cell / width) * frequency, c.seed);
    return (TERRAIN_EFFORT[terrain] ?? 1) * (1 + ROUGHNESS * (2 * roughness - 1));
  });
}

/** Les paires de cases voisines séparées par un fleuve. */
function riverCrossings(c: RealmGen): Set<number> {
  const { river } = naturalLines(c.grid),
    crossings = new Set<number>();
  river.forEach((isRiver, edge) => {
    if (!isRiver) return;
    const [[x0, y0], [x1, y1]] = cellsBesideEdge(c.grid, edge);
    crossings.add(pairKey(c, y0 * c.grid.width + x0, y1 * c.grid.width + x1));
  });
  return crossings;
}

/** Un numéro unique pour deux cases, dans un ordre ou dans l'autre. */
const pairKey = (c: RealmGen, first: number, second: number) =>
  Math.min(first, second) * c.grid.cells.length + Math.max(first, second);

/** Vrai si un fleuve barre le pas (dx, dy). En diagonale, il faut qu'il barre les deux chemins qui tournent le coin. */
function isRiverBetween(c: RealmGen, crossings: Set<number>, cell: number, dx: number, dy: number): boolean {
  const target = cell + dy * c.grid.width + dx,
    isBarred = (from: number, to: number) => crossings.has(pairKey(c, from, to));
  if (!dx || !dy) return isBarred(cell, target);
  return [cell + dx, cell + dy * c.grid.width].every((corner) => isBarred(cell, corner) || isBarred(corner, target));
}
