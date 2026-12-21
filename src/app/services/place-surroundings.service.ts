/**
 * place-surroundings.service
 * Ce qu'on ajoute automatiquement autour d'un seul lieu habité, depuis sa fiche : des champs, et des routes
 * vers les villes et les bourgs voisins. Mêmes règles que « Peupler la carte » et « Relier les lieux habités »,
 * sans toucher au reste de la carte.
 */
import { appState } from '../core/state.js';
import { TOWN_RANK } from '../models/asset.model.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapItem, MapPath } from '../models/map.model.js';
import { toast } from '../shared/toast.service.js';
import { FIELDS, fieldCellsNeededBy } from './generators/world/world-farmland.js';
import { generateInfrastructure } from './placement.service.js';
import { addToNetwork, startRoadNetwork, traceRoadLink, type RoadNetwork } from './road-tracing.service.js';
import { windAutomaticRoads } from './road-windiness.service.js';
import { sowFieldsAround } from './settlement-fields.service.js';
import { AUTO_SETTLEMENT, pathMask } from './settlements.service.js';

/** Un lieu a déjà ses champs quand cette part de ce qu'il lui faut est cultivée autour de lui. */
const ENOUGH_FIELDS_SHARE = 0.5;
/** On compte les champs jusqu'à tant de fois le rayon du disque qu'ils rempliraient (ils contournent l'eau et le relief). */
const FIELD_SEARCH_REACH = 1.5;
/** Taille de la case « de référence » sur laquelle les quantités de champs sont réglées, en pixels. */
const REFERENCE_CELL_SIZE = 16;

/** Rang à partir duquel un lieu est relié par une route (bourgs et villes) et non par un chemin. */
const ROAD_RANK = 2;
/** Une ville est reliée à un second voisin s'il n'est pas plus de tant de fois plus loin que le premier. */
const SECOND_NEIGHBOR_DISTANCE_FACTOR = 1.5;
/** Nombre de voisins essayés quand les plus proches sont de l'autre côté de la mer. */
const MAX_NEIGHBORS_TRIED = 6;
/** Tracés auxquels une nouvelle route se raccorde, même tracés à la main. */
const ROAD_TYPES = ['route', 'chemin'];

/** Sème des champs autour de ce lieu, s'il n'en a pas déjà assez. Renvoie true si la carte a changé. */
export function addFieldsAroundPlace(place: MapItem): boolean {
  if (hasEnoughFields(place)) {
    toast('Ce lieu a déjà ses champs');
    return false;
  }
  // les champs d'un lieu automatique partent avec lui ; ceux d'un lieu posé à la main restent
  const hasFields = sowFieldsAround([place], place.auto === AUTO_SETTLEMENT ? AUTO_SETTLEMENT : undefined);
  toast(hasFields ? 'Champs semés autour du lieu' : 'Plus de terre à cultiver autour de ce lieu');
  return hasFields;
}

/** Y a-t-il déjà assez de cases cultivées autour du lieu, pour sa taille ? */
function hasEnoughFields(place: MapItem): boolean {
  const { cells, w: width } = appState.currentMap,
    needed = fieldCellsNeededBy(place.t, REFERENCE_CELL_SIZE / appState.cellSize),
    reach = Math.sqrt(needed / Math.PI) * FIELD_SEARCH_REACH,
    isAround = (index: number) =>
      Math.hypot(
        (index % width) + 0.5 - place.x / appState.cellSize,
        Math.floor(index / width) + 0.5 - place.y / appState.cellSize,
      ) <= reach;
  return cells.filter((terrain, index) => terrain === FIELDS && isAround(index)).length >= needed * ENOUGH_FIELDS_SHARE;
}

/**
 * Relie ce lieu par la route aux villes et aux bourgs les plus proches (un village : au plus proche lieu plus grand),
 * en se raccordant aux routes déjà là. Renvoie true si la carte a changé.
 */
export function linkPlaceByRoad(place: MapItem): boolean {
  const network = networkOfExistingRoads(),
    newRoads: MapPath[] = [],
    linkedNeighbors: MapItem[] = [],
    maxLinks = TOWN_RANK[place.t] >= ROAD_RANK ? 2 : 1;
  for (const neighbor of neighborsToLink(place).slice(0, MAX_NEIGHBORS_TRIED)) {
    const isTooFar =
      linkedNeighbors.length > 0 &&
      distanceBetween(place, neighbor) >= distanceBetween(place, linkedNeighbors[0]) * SECOND_NEIGHBOR_DISTANCE_FACTOR;
    if (linkedNeighbors.length >= maxLinks || isTooFar) break;
    const areBothTowns = Math.min(TOWN_RANK[place.t], TOWN_RANK[neighbor.t]) >= ROAD_RANK,
      link = traceRoadLink(network, place, neighbor, areBothTowns ? 'route' : 'chemin');
    if (link.kind === 'impossible') continue;
    linkedNeighbors.push(neighbor);
    if (link.followsNetwork) removeRoads(link.newRoads);
    else newRoads.push(...link.newRoads);
  }
  if (newRoads.length) {
    windAutomaticRoads(toolOptions.roadWindiness, newRoads);
    generateInfrastructure('pont', true);
  }
  toast(roadMessage(linkedNeighbors, newRoads.length > 0));
  return newRoads.length > 0;
}

/** Le réseau formé par les routes et les chemins de la carte, automatiques ou tracés à la main. */
function networkOfExistingRoads(): RoadNetwork {
  const { w: width, h: height } = appState.currentMap,
    network = startRoadNetwork((path) => ROAD_TYPES.includes(path.t)),
    roadCells = pathMask(ROAD_TYPES, width, height, appState.cellSize);
  addToNetwork(
    network,
    [...roadCells.keys()].filter((cell) => roadCells[cell]),
  );
  return network;
}

/** Les voisins auxquels relier le lieu, du plus proche au plus loin : les villes et les bourgs, ou un lieu plus grand pour un village. */
function neighborsToLink(place: MapItem): MapItem[] {
  const others = appState.currentMap.objs.filter((item) => item.t in TOWN_RANK && item !== place),
    lowestRank = Math.min(ROAD_RANK, TOWN_RANK[place.t] + 1),
    larger = others.filter((item) => TOWN_RANK[item.t] >= lowestRank);
  return (larger.length ? larger : others).sort(
    (first, second) => distanceBetween(place, first) - distanceBetween(place, second),
  );
}

/** Distance à vol d'oiseau entre deux lieux. */
function distanceBetween(first: MapItem, second: MapItem): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

/** Retire de la carte les bouts de route d'une liaison qui existait déjà. */
function removeRoads(roads: MapPath[]) {
  appState.currentMap.paths = appState.currentMap.paths.filter((path) => !roads.includes(path));
}

/** Le message qui dit à qui le lieu est relié. */
function roadMessage(neighbors: MapItem[], hasNewRoads: boolean): string {
  if (!neighbors.length) return 'Aucun lieu à rejoindre par la terre';
  const names = neighbors.map((neighbor) => neighbor.label || 'un lieu voisin').join(' et ');
  return hasNewRoads ? `Relié par la route à ${names}` : `Déjà relié à ${names}`;
}
