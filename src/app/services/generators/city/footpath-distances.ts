/**
 * footpath-distances
 * Distance à pied de chaque case libre d'une ville au chemin le plus proche, en contournant l'eau, les murs et les
 * monuments ; et le trajet d'une case jusqu'à ce chemin.
 */
import { halfWidthOfPath } from './city-buildings.js';
import type { CityStreet } from './city-context.js';
import { type BlockGround, clearPath, GROUND_STEP, paintAlong } from './blocks/block-ground.js';

/** Une case libre à moins de cette distance du bord d'un chemin donne dessus. */
const STREET_REACH = 5;
/** Pas en diagonale, comparé à un pas droit. */
const DIAGONAL = Math.SQRT2;

/** Pour chaque case : sa distance au chemin le plus proche (en unités de dessin, Infinity si on n'y va pas), et la case d'après. */
export interface StreetDistances {
  ground: BlockGround;
  distance: Float32Array;
  next: Int32Array;
}

/** Mesure la distance de chaque case libre au plus proche de ces chemins. */
export function measureDistances(ground: BlockGround, streets: CityStreet[]): StreetDistances {
  const cellCount = ground.free.length,
    distances = {
      ground,
      distance: new Float32Array(cellCount).fill(Infinity),
      next: new Int32Array(cellCount).fill(-1),
    };
  spreadFrom(distances, streets);
  return distances;
}

/** Tient compte d'un chemin de plus : lui seul raccourcit des distances, on ne refait pas toute la mesure. */
export function addPathToDistances(distances: StreetDistances, path: CityStreet) {
  const { ground, distance } = distances;
  clearPath(ground, path);
  ground.free.forEach((isFree, cell) => {
    if (!isFree) distance[cell] = Infinity;
  });
  spreadFrom(distances, [path]);
}

/** Les cases au bord de ces chemins sont à distance 0 ; leurs voisines en héritent de proche en proche. */
function spreadFrom({ ground, distance, next }: StreetDistances, streets: CityStreet[]) {
  const { free, columns } = ground,
    besideStreet = new Uint8Array(free.length),
    steps = neighborSteps(columns);
  for (const street of streets)
    if (street.pts.length > 1) paintAlong(ground, besideStreet, street.pts, halfWidthOfPath(street) + STREET_REACH, 1);
  let reached: number[] = [];
  besideStreet.forEach((isBeside, cell) => {
    if (!isBeside || !free[cell]) return;
    distance[cell] = 0;
    next[cell] = -1;
    reached.push(cell);
  });
  // chaque tour repart des cases qui viennent d'être rapprochées, jusqu'à ce que plus rien ne change
  while (reached.length) {
    const changed = new Set<number>();
    for (const cell of reached)
      for (const { offset, column, length } of steps) {
        const neighbor = cell + offset,
          neighborColumn = (cell % columns) + column,
          neighborDistance = Math.fround(distance[cell] + length);
        if (neighborColumn < 0 || neighborColumn >= columns || !free[neighbor]) continue;
        if (neighborDistance >= distance[neighbor]) continue;
        distance[neighbor] = neighborDistance;
        next[neighbor] = cell;
        changed.add(neighbor);
      }
    reached = [...changed];
  }
}

/** Les huit pas possibles depuis une case. */
function neighborSteps(columns: number): { offset: number; column: number; length: number }[] {
  return [-1, 0, 1].flatMap((row) =>
    [-1, 0, 1]
      .filter((column) => row || column)
      .map((column) => ({
        offset: row * columns + column,
        column,
        length: GROUND_STEP * (row && column ? DIAGONAL : 1),
      })),
  );
}

/** Les cases de `start` jusqu'au bord du chemin le plus proche. */
export function routeToStreet({ next }: StreetDistances, start: number): number[] {
  const route = [start];
  while (next[route[route.length - 1]] >= 0) route.push(next[route[route.length - 1]]);
  return route;
}
