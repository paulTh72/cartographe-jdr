/**
 * realm-seats
 * Génération des royaumes, étape 1 : choisir leurs sièges.
 *  - les terres libres sont partagées en zones de tailles proches (centres poussés loin les uns des autres,
 *    puis ramenés plusieurs fois au milieu de leur zone) ;
 *  - dans chaque zone, le siège est le lieu habité le plus important, de préférence près du milieu.
 */
import { TOWN_RANK } from '../../../models/asset.model.js';
import { connectedLand } from './realm-fragments.js';
import type { RealmGen, RealmSeat } from './realm-context.js';

/** Un royaume a au moins cette surface, en cases de référence : une petite île n'est pas partagée en dix. */
const MIN_REALM_AREA = 40;
/** Passes qui ramènent chaque centre au milieu de sa zone : au-delà, les zones ne bougent presque plus. */
const CENTERING_PASSES = 12;
/** Un rang de plus (ville au lieu de bourg) vaut ce détour depuis le milieu de la zone, en cases de référence. */
const DISTANCE_PER_TOWN_RANK = 6;
/** Rang donné à un siège en pleine campagne. */
const NO_TOWN = -1;
/** Vitesse d'extension : un rang de plus et la chance font les grands et les petits royaumes. */
const POWER_PER_TOWN_RANK = 0.05;
const RANDOM_POWER_SPREAD = 0.4;

/** Un point de la carte, en cases. */
interface GridPoint {
  x: number;
  y: number;
}

/** Une zone des terres libres : son milieu et ses cases. */
interface LandZone {
  center: GridPoint;
  cells: number[];
}

/** Choisit au plus `count` sièges ; moins si les terres libres sont trop petites. */
export function chooseSeats(c: RealmGen, count: number) {
  const land = landForSeats(c),
    roomFor = Math.floor(land.length / (MIN_REALM_AREA * c.scale * c.scale)),
    zoneCount = land.length ? Math.max(0, Math.min(count, Math.max(1, roomFor))) : 0;
  c.seats = divideLand(c, land, zoneCount).map((zone) => seatOfZone(c, zone));
}

/** Les terres où un siège a sa place : pas les îlots, trop petits pour un royaume, sauf s'il n'y a qu'eux. */
function landForSeats(c: RealmGen): number[] {
  const largeLands = connectedLand(c, () => true).filter((land) => land.length >= MIN_REALM_AREA * c.scale * c.scale);
  return largeLands.length ? largeLands.flat() : c.freeLand;
}

const cellPoint = (c: RealmGen, cell: number): GridPoint => ({
  x: cell % c.grid.width,
  y: Math.floor(cell / c.grid.width),
});

const distanceBetween = (first: GridPoint, second: GridPoint) => Math.hypot(first.x - second.x, first.y - second.y);

/** Partage les terres libres en `zoneCount` zones de tailles proches. */
function divideLand(c: RealmGen, land: number[], zoneCount: number): LandZone[] {
  if (!zoneCount) return [];
  let zones = zonesAround(c, land, spreadCenters(c, land, zoneCount));
  for (let pass = 0; pass < CENTERING_PASSES; pass++)
    zones = zonesAround(
      c,
      land,
      zones.map((zone) => middleOf(c, zone.cells)),
    );
  return zones;
}

/** Des centres de départ : le premier au hasard, chacun des suivants le plus loin possible des précédents. */
function spreadCenters(c: RealmGen, land: number[], zoneCount: number): GridPoint[] {
  const centers = [cellPoint(c, land[Math.floor(c.random() * land.length)])];
  while (centers.length < zoneCount) {
    let farthest = centers[0],
      farthestDistance = -1;
    for (const cell of land) {
      const point = cellPoint(c, cell),
        distance = Math.min(...centers.map((center) => distanceBetween(center, point)));
      if (distance <= farthestDistance) continue;
      farthest = point;
      farthestDistance = distance;
    }
    centers.push(farthest);
  }
  return centers;
}

/** Donne chaque case libre au centre le plus proche. Un centre sans aucune case disparaît. */
function zonesAround(c: RealmGen, land: number[], centers: GridPoint[]): LandZone[] {
  const zones: LandZone[] = centers.map((center) => ({ center, cells: [] }));
  for (const cell of land) nearestZone(zones, cellPoint(c, cell)).cells.push(cell);
  return zones.filter((zone) => zone.cells.length);
}

function nearestZone(zones: LandZone[], point: GridPoint): LandZone {
  return zones.reduce((nearest, zone) =>
    distanceBetween(zone.center, point) < distanceBetween(nearest.center, point) ? zone : nearest,
  );
}

function middleOf(c: RealmGen, cells: number[]): GridPoint {
  const points = cells.map((cell) => cellPoint(c, cell));
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

/** Le siège d'une zone : son meilleur lieu habité, sinon sa case la plus proche du milieu. */
function seatOfZone(c: RealmGen, zone: LandZone): RealmSeat {
  const distanceToMiddle = (cell: number) => distanceBetween(cellPoint(c, cell), zone.center),
    ranks = townRanksIn(c, zone),
    appeal = (cell: number) =>
      (ranks.get(cell) ?? NO_TOWN) * DISTANCE_PER_TOWN_RANK * c.scale - distanceToMiddle(cell),
    candidates = ranks.size ? [...ranks.keys()] : zone.cells,
    cell = candidates.reduce((best, candidate) => (appeal(candidate) > appeal(best) ? candidate : best)),
    townRank = ranks.get(cell) ?? NO_TOWN;
  return { cell, townRank, power: 1 + townRank * POWER_PER_TOWN_RANK + c.random() * RANDOM_POWER_SPREAD };
}

/** Les cases de la zone qui portent un lieu habité, avec son rang. */
function townRanksIn(c: RealmGen, zone: LandZone): Map<number, number> {
  const zoneCells = new Set(zone.cells),
    ranks = new Map<number, number>();
  for (const place of c.worldMap.objs) {
    const rank: number | undefined = TOWN_RANK[place.t];
    if (rank === undefined) continue;
    const cell = Math.floor(place.y / c.grid.cellSize) * c.grid.width + Math.floor(place.x / c.grid.cellSize);
    if (zoneCells.has(cell)) ranks.set(cell, Math.max(rank, ranks.get(cell) ?? NO_TOWN));
  }
  return ranks;
}
