/**
 * known-terrain
 * Ce qu'on peint sous le bord du parchemin des terres inconnues : le terrain connu le plus proche, prolongé dessous.
 * Sans cela, une côte ou une frontière se dessinerait le long du parchemin, et le fondu du bord montrerait un trou.
 */
import { appState } from '../../core/state.js';
import { UNKNOWN_LAND } from '../../models/terrain.model.js';

/** Terrain sous le parchemin d'une carte où plus rien n'est connu. */
const OCEAN = 'o';

/** Pour chaque case, la case connue la plus proche (elle-même si elle est connue) ; -1 si toute la carte est inconnue. */
function nearestKnownCells(cells: string[], width: number): Int32Array {
  const nearest = new Int32Array(cells.length).fill(-1),
    queue: number[] = [];
  cells.forEach((cell, index) => {
    if (cell === UNKNOWN_LAND) return;
    nearest[index] = index;
    queue.push(index);
  });
  // la file s'allonge pendant qu'on la parcourt : le connu gagne sous le parchemin, de voisine en voisine
  for (const index of queue) {
    const column = index % width,
      neighbors = [index - width, index + width];
    if (column > 0) neighbors.push(index - 1);
    if (column < width - 1) neighbors.push(index + 1);
    for (const next of neighbors)
      if (nearest[next] === -1) {
        nearest[next] = nearest[index];
        queue.push(next);
      }
  }
  return nearest;
}

/** Les cases de la carte, où chaque terre inconnue est remplacée par le terrain connu le plus proche. */
export function terrainUnderUnknownLands(cells: string[], width: number): string[] {
  if (!cells.includes(UNKNOWN_LAND)) return cells;
  return Array.from(nearestKnownCells(cells, width), (nearest) => cells[nearest] ?? OCEAN);
}

/** Appelle `paint` avec le terrain et les royaumes connus prolongés sous le parchemin, puis remet la carte. */
export function withTerrainUnderUnknownLands(paint: () => void) {
  const map = appState.currentMap,
    { cells, realm } = map;
  if (map.kind !== 'world' || !cells.includes(UNKNOWN_LAND)) return paint();
  const nearest = nearestKnownCells(cells, map.w);
  map.cells = Array.from(nearest, (cell) => cells[cell] ?? OCEAN);
  if (realm) map.realm = Array.from(nearest, (cell) => realm[cell] ?? '0');
  try {
    paint();
  } finally {
    map.cells = cells;
    map.realm = realm;
  }
}
