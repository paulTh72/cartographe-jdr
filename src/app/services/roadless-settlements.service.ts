/**
 * roadless-settlements.service
 * Dernière étape du réseau de routes automatique : un lieu dont toutes les liaisons prévues ont été abandonnées
 * (elles passaient par la mer) est relié à un autre lieu de la même terre.
 * Un lieu seul sur son île reste sans route.
 */
import { appState } from '../core/state.js';
import { TOWN_RANK } from '../models/asset.model.js';
import type { MapItem } from '../models/map.model.js';
import { findLandmasses } from './generators/world/world-water-shapes.js';
import { traceRoadLink, type RoadNetwork } from './road-tracing.service.js';

/** Rang à partir duquel deux lieux sont reliés par une route (bourgs et villes) et non par un chemin. */
const ROAD_RANK = 2;

/** Relie par la terre les lieux absents de `linkedPlaces`, et les y ajoute. Renvoie le nombre de liaisons tracées. */
export function linkRoadlessSettlements(
  network: RoadNetwork,
  settlements: MapItem[],
  linkedPlaces: Set<MapItem>,
): number {
  const { cells, w: width, h: height } = appState.currentMap,
    { landmassOfCell } = findLandmasses({ cells, width, height }),
    landmassOf = ({ x, y }: MapItem) =>
      landmassOfCell[Math.floor(y / appState.cellSize) * width + Math.floor(x / appState.cellSize)] ?? -1,
    // les villages d'abord : ils rejoignent la ville de leur île, qui n'est alors plus isolée
    roadless = settlements
      .filter((place) => !linkedPlaces.has(place) && landmassOf(place) >= 0)
      .sort((first, second) => TOWN_RANK[first.t] - TOWN_RANK[second.t]);
  let linkCount = 0;
  for (const place of roadless) {
    if (linkedPlaces.has(place)) continue;
    const neighbors = settlements.filter((other) => other !== place && landmassOf(other) === landmassOf(place)),
      neighbor = byPreference(place, neighbors).find((candidate) => tracesLink(network, place, candidate));
    if (!neighbor) continue;
    linkedPlaces.add(place).add(neighbor);
    linkCount++;
  }
  return linkCount;
}

/** Trace la route (entre deux villes) ou le chemin entre deux lieux ; false si elle devrait passer par la mer. */
function tracesLink(network: RoadNetwork, place: MapItem, neighbor: MapItem): boolean {
  const areBothTowns = Math.min(TOWN_RANK[place.t], TOWN_RANK[neighbor.t]) >= ROAD_RANK;
  return traceRoadLink(network, place, neighbor, areBothTowns ? 'route' : 'chemin').kind === 'traced';
}

/** Les voisins dans l'ordre où les essayer : les lieux plus grands d'abord, et du plus proche au plus loin. */
function byPreference(place: MapItem, neighbors: MapItem[]): MapItem[] {
  const isLarger = (other: MapItem) => TOWN_RANK[other.t] > TOWN_RANK[place.t],
    distanceTo = (other: MapItem) => Math.hypot(other.x - place.x, other.y - place.y);
  return [...neighbors].sort(
    (first, second) => Number(isLarger(second)) - Number(isLarger(first)) || distanceTo(first) - distanceTo(second),
  );
}
