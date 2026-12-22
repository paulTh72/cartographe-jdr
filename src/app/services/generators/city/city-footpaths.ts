/**
 * city-footpaths
 * Génération d'une ville : les sentes, petits chemins de terre qui desservent les terrains loin des rues.
 * Elles sont tracées avant les maisons, qui les bordent ensuite comme les rues. Tant qu'un terrain à bâtir est trop loin
 * de tout chemin :
 * 1. on mesure la distance à pied de chaque case libre au chemin le plus proche (distances, footpath-distances) ;
 * 2. une sente part du point le plus éloigné vers ce chemin et, le plus souvent, continue de l'autre côté jusqu'à
 *    un autre chemin, pour ne pas finir en cul-de-sac ;
 * 3. sa ligne est adoucie, et raccordée au milieu des deux chemins.
 */
import { newUniqueId, round1 } from '../../../core/utils/math.util.js';
import { CITY_MARKS, FOOTPATH } from '../../../models/city-automation.model.js';
import { halfWidthOfPath } from './city-buildings.js';
import type { CityGen } from './city-context.js';
import { cellCenter, findBlockGround, GROUND_STEP } from './blocks/block-ground.js';
import { nearestPointOn } from './city-street-network.js';
import { addPathToDistances, measureDistances, routeToStreet, type StreetDistances } from './footpath-distances.js';

/** Un terrain plus loin que ça du bord d'un chemin a droit à une sente : une seule rangée de maisons tient avant elle. */
const FARTHEST_WITHOUT_PATH = 27;
/** Au plus tant de sentes, pour qu'une génération s'arrête toujours. */
const MOST_FOOTPATHS = 80;
/** Chance qu'une sente traverse le pâté jusqu'à un autre chemin, au lieu de finir en cul-de-sac. */
const THROUGH_CHANCE = 0.85;
/** Pour traverser, on cherche l'autre chemin depuis une case à moins de ce nombre de cases du point éloigné… */
const OTHER_SIDE_REACH = 5;
/** … et l'on n'y va que si la suite part à l'opposé : cosinus de l'angle entre les deux moitiés, au plus. */
const OTHER_SIDE_MAX_COSINE = -0.2;
/** Écart entre deux points gardés d'une sente, en cases, et décalage au hasard de chacun, en unités de dessin. */
const POINT_SPACING = 7;
const POINT_JITTER = 3;

/** Trace les sentes d'une ville aux maisons séparées, et les ajoute à ses rues. */
export function traceFootpaths(c: CityGen) {
  const distances = measureDistances(findBlockGround(c), c.streets);
  for (let count = 0; count < MOST_FOOTPATHS; count++) {
    const start = findFarthestCell(c, distances);
    if (start < 0) return;
    const points = traceFootpath(c, distances, start),
      footpath = { t: FOOTPATH, pts: points, w: 1 };
    c.streets.push(footpath);
    c.paths.push({ id: newUniqueId(), ...footpath, auto: CITY_MARKS.house });
    addPathToDistances(distances, footpath);
  }
}

/** La case libre dans la ville la plus éloignée d'un chemin, ou −1 si toutes en sont assez près. */
function findFarthestCell(c: CityGen, { distance, ground }: StreetDistances): number {
  let farthest = -1,
    farthestDistance = FARTHEST_WITHOUT_PATH;
  distance.forEach((cellDistance, cell) => {
    if (cellDistance === Infinity || cellDistance <= farthestDistance) return;
    if (!c.insideWalls(...cellCenter(ground, cell))) return;
    farthest = cell;
    farthestDistance = cellDistance;
  });
  return farthest;
}

/** Les points d'une sente qui passe par la case `start`. */
function traceFootpath(c: CityGen, distances: StreetDistances, start: number): number[][] {
  const { ground } = distances,
    firstHalf = routeToStreet(distances, start),
    otherSide = c.rand() < THROUGH_CHANCE ? findOtherSide(distances, start, firstHalf) : [],
    cells = [...firstHalf.reverse(), ...otherSide],
    kept = cells.filter((_, i) => i % POINT_SPACING === 0 || i === cells.length - 1),
    points = kept.map((cell) => cellCenter(ground, cell).map((position) => position + (c.rand() - 0.5) * POINT_JITTER));
  points.unshift(joinToStreet(c, cellCenter(ground, cells[0])));
  if (otherSide.length) points.push(joinToStreet(c, cellCenter(ground, cells[cells.length - 1])));
  return points.map(([x, y]) => [round1(x), round1(y)]);
}

/** La suite de la sente, d'une case voisine de `start` vers un chemin du côté opposé ; vide s'il n'y en a pas. */
function findOtherSide(distances: StreetDistances, start: number, firstHalf: number[]): number[] {
  const { ground, distance } = distances,
    [startX, startY] = cellCenter(ground, start),
    directionTo = (cell: number) => {
      const [x, y] = cellCenter(ground, cell),
        length = Math.hypot(x - startX, y - startY) || 1;
      return [(x - startX) / length, (y - startY) / length];
    },
    [firstX, firstY] = directionTo(firstHalf[firstHalf.length - 1]);
  let best: number[] = [],
    bestCosine = OTHER_SIDE_MAX_COSINE;
  for (let row = -OTHER_SIDE_REACH; row <= OTHER_SIDE_REACH; row++)
    for (let column = -OTHER_SIDE_REACH; column <= OTHER_SIDE_REACH; column++) {
      const cell = start + row * ground.columns + column;
      if (!Number.isFinite(distance[cell])) continue;
      const route = routeToStreet(distances, cell),
        [x, y] = directionTo(route[route.length - 1]),
        cosine = x * firstX + y * firstY;
      if (cosine >= bestCosine) continue;
      best = route;
      bestCosine = cosine;
    }
  return best;
}

/** Le point du chemin le plus proche où la sente se raccorde : au milieu de sa chaussée, qui recouvre le raccord. */
function joinToStreet(c: CityGen, [x, y]: number[]): number[] {
  const nearest = c.streets
    .map((street) => {
      const point = nearestPointOn(street.pts, x, y);
      return { ...point, fromEdge: point.distance - halfWidthOfPath(street) };
    })
    .reduce((best, point) => (point.fromEdge < best.fromEdge ? point : best));
  return nearest.distance < GROUND_STEP / 2 ? [x, y] : [nearest.x, nearest.y];
}
