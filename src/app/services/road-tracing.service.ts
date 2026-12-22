/**
 * road-tracing.service
 * Trace une liaison entre deux lieux de la carte, en suivant le terrain :
 * 1. findCheapestWay     les cases les moins coûteuses entre les deux lieux (recherche A*), en profitant des routes déjà là
 * 2. splitOffNetwork     seules les parties hors des routes déjà là sont à tracer
 * 3. simplifyStretch     quelques points par partie, sans couper l'eau
 * Sert au réseau automatique (roads.service) et à la fiche d'un lieu (place-surroundings.service).
 */
import { appState } from '../core/state.js';
import { CostQueue } from '../core/utils/cost-queue.util.js';
import { newUniqueId, randomAt, round1 } from '../core/utils/math.util.js';
import type { MapItem, MapPath } from '../models/map.model.js';
import { NEIGHBORS_8, isWater, withSingleSpeciesForests } from '../models/terrain.model.js';
import { riverMask } from './generators/climate.js';

/** Coût d'une case de route selon son terrain : plus il est fort, plus la route l'évite. */
const COST_BY_TERRAIN: Record<string, number> = withSingleSpeciesForests({
  o: 60,
  e: 60,
  l: 60,
  r: 60,
  g: 60,
  b: 1.3,
  p: 1,
  c: 1.1,
  s: 1.2,
  u: 1.6,
  f: 2,
  t: 2.2,
  j: 3,
  h: 2.6,
  m: 7,
  a: 14,
  v: 20,
  k: 3,
  d: 1.8,
  n: 2.6,
  w: 3.2,
});

/**
 * Coût d'une case d'eau pour le tracé automatique : assez fort pour qu'une route
 * fasse le tour d'une baie ou d'un lac par la terre plutôt que de la traverser
 * (et d'y poser un pont). Elle ne traverse que si aucun détour raisonnable n'existe.
 */
const WATER_STEP_COST = 400;

/**
 * Surcoût d'une case de rivière : une route franchit la rivière d'un coup, par un pont,
 * au lieu de suivre son lit (et d'enchaîner les ponts).
 */
const RIVER_STEP_COST = 6;

/** Coût d'une case dont le terrain n'est pas dans la liste. */
const DEFAULT_TERRAIN_COST = 1.5;
/** Remise sur une case déjà desservie par une route : une nouvelle route la rejoint au lieu de la longer. */
const NETWORK_DISCOUNT = 0.5;
/** Longueur d'un pas en diagonale. */
const DIAGONAL_STEP = 1.414;
/** Poids de la distance qui reste, pour chercher d'abord dans la bonne direction. */
const HEURISTIC_WEIGHT = 0.5;
/** Une liaison qui passe sur plus de tant de cases d'eau (de 16 pixels) est abandonnée. */
const MAX_WATER_CELLS = 3;
/**
 * Largeur d'eau la plus grande qu'un seul pont peut franchir, d'une rive à l'autre (en cases de 16 pixels).
 * Au-delà, c'est un bras de mer ou un détroit : le pont paraît démesuré, et la liaison est abandonnée.
 */
const MAX_BRIDGE_CELLS = 2;
/** Un point de route toutes les tant de cases (de 16 pixels). */
const CELLS_BETWEEN_POINTS = 3;
/** Une nouvelle route se raccorde à une route qui passe à moins de tant de cases (de 16 pixels). */
const JOIN_DISTANCE = 4;
/** Décalage au hasard des points dans leur case, en part de sa taille : sans lui, la route suit la grille. */
const POINT_JITTER = 0.6;
/** Épaisseur des routes et des chemins tracés. */
const ROAD_WIDTH = 1.1;
const TRACK_WIDTH = 1;
/** Taille de la case sur laquelle ces distances sont réglées, en pixels. */
const REFERENCE_CELL_SIZE = 16;

/** Un point de la carte [x, y], en unités de dessin. */
type MapPoint = number[];

/** Les routes déjà là, telles que les voit une nouvelle liaison. */
export interface RoadNetwork {
  /** 1 pour chaque case desservie par une route (et ses voisines). */
  servedCells: Uint8Array;
  /** Cases de rivière. */
  riverCells: Uint8Array;
  /** Cases par « case de référence » de 16 pixels. */
  scale: number;
  /** Une nouvelle route peut-elle se raccorder à ce tracé ? */
  canJoin: (path: MapPath) => boolean;
}

/** Une liaison : les routes ajoutées à la carte, ou rien si elle est déjà faite ou s'il faudrait traverser la mer. */
export type RoadLink = { kind: 'traced'; newRoads: MapPath[]; followsNetwork: boolean } | { kind: 'impossible' };

/** Un réseau vide sur la carte ouverte, où l'on peut se raccorder aux tracés acceptés par `canJoin`. */
export function startRoadNetwork(canJoin: (path: MapPath) => boolean): RoadNetwork {
  const { w: width, h: height, paths } = appState.currentMap;
  return {
    servedCells: new Uint8Array(width * height),
    riverCells: riverMask(paths, width, height, appState.cellSize),
    scale: Math.max(1, Math.round(REFERENCE_CELL_SIZE / appState.cellSize)),
    canJoin,
  };
}

/** Marque ces cases, et celles autour, comme desservies par une route. */
export function addToNetwork(network: RoadNetwork, cells: Iterable<number>) {
  const { w: width, h: height } = appState.currentMap,
    { scale, servedCells } = network;
  for (const cell of cells) {
    const x = cell % width,
      y = Math.floor(cell / width);
    for (let dy = -scale; dy <= scale; dy++)
      for (let dx = -scale; dx <= scale; dx++)
        if (x + dx >= 0 && y + dy >= 0 && x + dx < width && y + dy < height) servedCells[(y + dy) * width + x + dx] = 1;
  }
}

/** Trace la liaison entre deux lieux et l'ajoute à la carte et au réseau. `type` : 'route' ou 'chemin'. */
export function traceRoadLink(network: RoadNetwork, from: MapItem, to: MapItem, type: string): RoadLink {
  const { cells, paths } = appState.currentMap,
    way = findCheapestWay(network, cellOf(from), cellOf(to));
  if (!way || way.filter((cell) => isWater(cells[cell])).length > MAX_WATER_CELLS * network.scale)
    return { kind: 'impossible' };
  if (needsTooLongBridge(network, way)) return { kind: 'impossible' };
  // les deux lieux compris : une route qui passe seulement à côté d'un lieu ne le relie pas encore
  const followsNetwork = way.every((cell) => network.servedCells[cell]),
    newRoads: MapPath[] = [];
  for (const stretch of splitOffNetwork(network, way)) {
    if (stretch.length < 2) continue;
    const last = stretch[stretch.length - 1],
      start = stretch[0] === way[0] ? [from.x, from.y] : joinNearestRoad(network, pointInCell(stretch[0])),
      end = last === way[way.length - 1] ? [to.x, to.y] : joinNearestRoad(network, pointInCell(last)),
      road: MapPath = {
        id: newUniqueId(),
        t: type,
        pts: [start, ...simplifyStretch(network, stretch), end],
        w: type === 'route' ? ROAD_WIDTH : TRACK_WIDTH,
        auto: true,
      };
    paths.push(road);
    newRoads.push(road);
  }
  addToNetwork(network, way);
  return { kind: 'traced', newRoads, followsNetwork };
}

/** La case où se trouve un lieu. */
function cellOf(item: MapItem): number {
  const { w: width, h: height } = appState.currentMap,
    column = Math.min(width - 1, Math.max(0, Math.floor(item.x / appState.cellSize))),
    row = Math.min(height - 1, Math.max(0, Math.floor(item.y / appState.cellSize)));
  return row * width + column;
}

/** Ce que coûte le pas de la case (x, y) à sa voisine (x + dx, y + dy). */
function stepCost(network: RoadNetwork, x: number, y: number, dx: number, dy: number): number {
  const { cells, w: width } = appState.currentMap,
    next = (y + dy) * width + x + dx,
    // un pas en diagonale entre deux cases d'eau coupe la côte : il compte comme une traversée
    cutsCoast = dx && dy && isWater(cells[y * width + x + dx]) && isWater(cells[(y + dy) * width + x]),
    // l'eau ne profite pas de la remise des routes déjà tracées
    cost =
      isWater(cells[next]) || cutsCoast
        ? WATER_STEP_COST
        : (COST_BY_TERRAIN[cells[next]] || DEFAULT_TERRAIN_COST) * (network.servedCells[next] ? NETWORK_DISCOUNT : 1) +
          (network.riverCells[next] ? RIVER_STEP_COST : 0);
  return cost * (dx && dy ? DIAGONAL_STEP : 1);
}

/** Les cases du trajet le moins coûteux de la case `start` à la case `goal` (recherche A*), ou null. */
function findCheapestWay(network: RoadNetwork, start: number, goal: number): number[] | null {
  const { w: width, h: height } = appState.currentMap,
    costSoFar = new Float32Array(width * height).fill(Infinity),
    cameFrom = new Int32Array(width * height).fill(-1),
    closed = new Uint8Array(width * height),
    frontier = new CostQueue(),
    distanceLeft = (cell: number) =>
      Math.hypot((cell % width) - (goal % width), Math.floor(cell / width) - Math.floor(goal / width)) *
      HEURISTIC_WEIGHT;
  costSoFar[start] = 0;
  frontier.push(start, distanceLeft(start));
  while (frontier.size) {
    const [cell] = frontier.pop();
    if (cell === goal) break;
    if (closed[cell]) continue;
    closed[cell] = 1;
    const x = cell % width,
      y = Math.floor(cell / width);
    for (const [dx, dy] of NEIGHBORS_8) {
      if (x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= height) continue;
      const next = (y + dy) * width + x + dx;
      if (closed[next]) continue;
      const cost = costSoFar[cell] + stepCost(network, x, y, dx, dy);
      if (cost >= costSoFar[next]) continue;
      costSoFar[next] = cost;
      cameFrom[next] = cell;
      frontier.push(next, cost + distanceLeft(next));
    }
  }
  return start !== goal && cameFrom[goal] < 0 ? null : walkBack(cameFrom, goal);
}

/** Le trajet franchit-il d'un coup plus d'eau qu'un pont ne peut en enjamber ? */
function needsTooLongBridge(network: RoadNetwork, way: number[]): boolean {
  const { cells, w: width } = appState.currentMap;
  let bankIndex = 0;
  for (let k = 1; k < way.length; k++) {
    if (isWater(cells[way[k]])) continue;
    const crossing = way.slice(bankIndex + 1, k),
      columns = (way[k] % width) - (way[bankIndex] % width),
      rows = Math.floor(way[k] / width) - Math.floor(way[bankIndex] / width),
      // de centre à centre des deux rives, moins une case : il reste la largeur de l'eau
      waterWidth = Math.hypot(columns, rows) - 1,
      // une route tracée à la main passe déjà là, avec son pont : la suivre n'en ajoute pas
      needsNewBridge = crossing.some((cell) => !network.servedCells[cell]);
    if (needsNewBridge && waterWidth > MAX_BRIDGE_CELLS * network.scale) return true;
    bankIndex = k;
  }
  return false;
}

/** Remonte le trajet depuis son arrivée. */
function walkBack(cameFrom: Int32Array, goal: number): number[] {
  const way: number[] = [];
  for (let cell = goal; cell !== -1; cell = cameFrom[cell]) way.push(cell);
  return way.reverse();
}

/** Les parties du trajet qui ne suivent pas une route déjà là ; chacune déborde d'une case sur le réseau pour s'y raccorder. */
function splitOffNetwork(network: RoadNetwork, way: number[]): number[][] {
  const stretches: number[][] = [];
  let current: number[] = [];
  for (let k = 0; k < way.length; k++) {
    const isOnNetwork = network.servedCells[way[k]] && k > 0 && k < way.length - 1;
    if (!isOnNetwork) {
      if (!current.length && k > 0) current.push(way[k - 1]);
      current.push(way[k]);
    } else if (current.length) {
      stretches.push([...current, way[k]]);
      current = [];
    }
  }
  if (current.length) stretches.push(current);
  return stretches;
}

/** Un point dans la case, un peu décalé de son centre. */
function pointInCell(cell: number): MapPoint {
  const { cellSize, currentMap } = appState,
    { w: width } = currentMap,
    jitter = (seed: number) => (randomAt(cell, 0, seed) - 0.5) * cellSize * POINT_JITTER;
  return [
    round1(((cell % width) + 0.5) * cellSize + jitter(3)),
    round1((Math.floor(cell / width) + 0.5) * cellSize + jitter(4)),
  ];
}

/** Le point le plus proche sur une route déjà là, ou le point lui-même si aucune ne passe à côté. */
function joinNearestRoad(network: RoadNetwork, point: MapPoint): MapPoint {
  let nearest = point,
    nearestDistance = appState.cellSize * network.scale * JOIN_DISTANCE;
  for (const { pts: points } of appState.currentMap.paths.filter(network.canJoin))
    for (let k = 1; k < points.length; k++) {
      const onSegment = nearestPointOnSegment(point, points[k - 1], points[k]),
        distance = Math.hypot(point[0] - onSegment[0], point[1] - onSegment[1]);
      if (distance >= nearestDistance) continue;
      nearestDistance = distance;
      nearest = [round1(onSegment[0]), round1(onSegment[1])];
    }
  return nearest;
}

/** Le point du segment `start`-`end` le plus proche de `point`. */
function nearestPointOnSegment(point: MapPoint, start: MapPoint, end: MapPoint): MapPoint {
  const dx = end[0] - start[0],
    dy = end[1] - start[1],
    squaredLength = dx * dx + dy * dy,
    share = squaredLength ? ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / squaredLength : 0,
    clampedShare = Math.max(0, Math.min(1, share));
  return [start[0] + dx * clampedShare, start[1] + dy * clampedShare];
}

/**
 * Les points intermédiaires d'une partie de route : un toutes les quelques cases, mais plus serrés là où la corde
 * couperait l'eau (une route qui longe une côte découpée ne doit pas traverser les anses), et un sur chaque rive
 * d'une traversée (sinon le pont, posé de travers, serait plus long que l'eau à franchir).
 */
function simplifyStretch(network: RoadNetwork, stretch: number[]): MapPoint[] {
  const step = CELLS_BETWEEN_POINTS * network.scale,
    lastIndex = stretch.length - 1,
    points: MapPoint[] = [];
  let from = 0;
  for (;;) {
    let to = Math.min(from + step, lastIndex);
    if (to >= lastIndex - step / 2) to = lastIndex;
    to = nextBank(stretch, from, to);
    while (to > from + 1 && cutsWater(stretch, from, to)) to--;
    if (to === lastIndex) return points;
    points.push(pointInCell(stretch[to]));
    from = to;
  }
}

/** La première rive (case de terre du trajet qui touche une traversée) entre `from`, non compris, et `to` ; `to` s'il n'y en a pas. */
function nextBank(stretch: number[], from: number, to: number): number {
  const { cells } = appState.currentMap,
    isWaterAt = (k: number) => k < stretch.length && isWater(cells[stretch[k]]);
  for (let k = from + 1; k < to; k++) if (!isWaterAt(k) && (isWaterAt(k - 1) || isWaterAt(k + 1))) return k;
  return to;
}

/**
 * La corde entre deux cases du trajet passe-t-elle sur l'eau alors que les cases entre elles sont toutes à terre ?
 * (sinon la traversée est voulue et le pont légitime)
 */
function cutsWater(stretch: number[], from: number, to: number): boolean {
  const { cells, w: width, h: height } = appState.currentMap,
    { cellSize } = appState;
  if (stretch.slice(from, to + 1).some((cell) => isWater(cells[cell]))) return false;
  const [startX, startY] = pointInCell(stretch[from]),
    [endX, endY] = pointInCell(stretch[to]),
    testCount = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / (cellSize / 4)));
  for (let i = 1; i < testCount; i++) {
    const x = Math.floor((startX + ((endX - startX) * i) / testCount) / cellSize),
      y = Math.floor((startY + ((endY - startY) * i) / testCount) / cellSize);
    if (x >= 0 && y >= 0 && x < width && y < height && isWater(cells[y * width + x])) return true;
  }
  return false;
}
