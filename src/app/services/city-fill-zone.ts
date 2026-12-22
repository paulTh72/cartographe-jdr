/**
 * city-fill-zone
 * Les limites que le pot de peinture ne passe pas sur un plan de ville : les murailles (et leurs ouvertures, hors
 * des quartiers) et le bord des quartiers. Quand on peint le sol, ce sont les quartiers tels qu'on les voit colorés,
 * avec leur bord au milieu des rues, pas tels que leurs cases sont enregistrées.
 */
import { computeDistrictGrid, DISTRICT_GRID_STEPS_PER_CELL } from '../drawing/city-ground/city-district-areas.js';
import { WALL_PATHS } from '../models/city-automation.model.js';
import type { MapData } from '../models/map.model.js';
import { findWallGaps } from './city-wall-gaps.js';

/** Vrai si la zone à remplir s'arrête entre deux cases voisines. */
export type ZoneLimit = (cell: number, neighbor: number) => boolean;

/** Les limites des zones d'un plan de ville, pour qui peint le sol ou, sinon, les quartiers. */
export function cityZoneLimit(cityMap: MapData, cellSize: number, paintsGround: boolean): ZoneLimit {
  const walls = cityMap.paths.filter((path) => WALL_PATHS.includes(path.t)).map((path) => path.pts),
    wallCrossings = findCrossings(walls, cityMap, cellSize),
    gapCrossings = findCrossings(findWallGaps(walls), cityMap, cellSize),
    districts = paintsGround ? readVisibleDistricts(cityMap, cellSize) : cityMap.dist!.map(Number);
  return (cell, neighbor) => {
    const crossing = crossingKey(cell, neighbor);
    return (
      wallCrossings.has(crossing) ||
      districts[cell] !== districts[neighbor] ||
      // là où un quartier est coloré, son bord suffit : l'ouverture d'une muraille ne le coupe pas en deux
      (!districts[cell] && gapCrossings.has(crossing))
    );
  };
}

/** Le quartier affiché au milieu de chaque case. */
function readVisibleDistricts(cityMap: MapData, cellSize: number): Uint8Array {
  const grid = computeDistrictGrid(cityMap, cellSize),
    steps = DISTRICT_GRID_STEPS_PER_CELL,
    middle = Math.floor(steps / 2);
  return Uint8Array.from(cityMap.cells, (_, cell) => {
    const x = (cell % cityMap.w) * steps + middle,
      y = Math.floor(cell / cityMap.w) * steps + middle;
    return grid.codes[y * grid.width + x];
  });
}

/** Nom du passage entre deux cases voisines, le même dans les deux sens. */
const crossingKey = (cell: number, neighbor: number) => `${Math.min(cell, neighbor)}-${Math.max(cell, neighbor)}`;

/** Les passages entre deux cases voisines que coupent des lignes brisées. */
function findCrossings(lines: number[][][], cityMap: MapData, cellSize: number): Set<string> {
  const crossings = new Set<string>();
  for (const points of lines)
    for (let i = 1; i < points.length; i++) addSegmentCrossings(crossings, cityMap, cellSize, points[i - 1], points[i]);
  return crossings;
}

/** Ajoute les passages, d'un milieu de case à l'autre, que coupe un segment. */
function addSegmentCrossings(
  crossings: Set<string>,
  cityMap: MapData,
  cellSize: number,
  start: number[],
  end: number[],
) {
  // on compte en cases, avec le milieu de la case (x, y) au point (x, y)
  const [startX, startY] = start.map((coordinate) => coordinate / cellSize - 0.5),
    [endX, endY] = end.map((coordinate) => coordinate / cellSize - 0.5),
    { w: columns, h: rows } = cityMap;
  for (let x = Math.ceil(Math.min(startX, endX)); x < Math.max(startX, endX); x++) {
    const y = Math.floor(startY + ((x - startX) / (endX - startX)) * (endY - startY));
    if (x >= 0 && x < columns && y >= 0 && y < rows - 1)
      crossings.add(crossingKey(y * columns + x, (y + 1) * columns + x));
  }
  for (let y = Math.ceil(Math.min(startY, endY)); y < Math.max(startY, endY); y++) {
    const x = Math.floor(startX + ((y - startY) / (endY - startY)) * (endX - startX));
    if (y >= 0 && y < rows && x >= 0 && x < columns - 1)
      crossings.add(crossingKey(y * columns + x, y * columns + x + 1));
  }
}
