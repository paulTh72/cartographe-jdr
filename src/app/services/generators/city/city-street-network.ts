/**
 * city-street-network
 * Génération d'une ville organique : le réseau de rues.
 *
 * 1. Les grandes routes partent de la grande place vers le bord de la carte, en serpentant.
 *    Une route dont la direction est proche d'une route déjà tracée part de celle-ci (fourche en Y)
 *    au lieu de partir de la place : la ville n'est plus une étoile.
 *    Une route s'écarte d'une autre qui passe trop près, et du rempart une fois sortie des murs.
 * 2. Les rues secondaires poussent comme des branches : chacune part d'une rue existante, à peu près
 *    de travers, serpente, et s'arrête quand elle rejoint ou coupe une autre rue (carrefour en T),
 *    l'enceinte, l'eau ou une place.
 *
 * La ville ronde garde son ancien plan régulier (city-streets.ts).
 */
import { densify, round1 } from '../../../core/utils/math.util.js';
import type { CityGen, CityStreet } from './city-context.js';
import { findFirstCrossing } from './city-street-crossings.js';
import { distanceToPond } from './city-water.js';

/** Longueur d'un pas quand on trace une grande route ou une rue secondaire, en unités de dessin. */
const MAIN_ROAD_STEP = 28;
const SIDE_STREET_STEP = 22;
/** Écart maximal (radians) d'une grande route avec sa direction générale : plus grand, elle serpente plus. */
const MAIN_ROAD_MAX_DEVIATION = 0.55;
/** Force des virages à chaque pas, et part du virage précédent qui continue : les rues tournent en douceur. */
const MAIN_ROAD_TURN = 0.24;
const SIDE_STREET_TURN = 0.32;
const TURN_MEMORY = 0.7;
/** Une grande route part d'une route déjà tracée (en Y) si leurs directions ont moins que cet écart (radians)… */
const FORK_MAX_ANGLE = 1.1;
/** … avec cette chance, et à cette distance de la place (en part du rayon de la ville, plus un tirage). */
const FORK_CHANCE = 0.75;
const FORK_MIN_DISTANCE = 0.22;
const FORK_EXTRA_DISTANCE = 0.3;
/** Deux grandes routes s'écartent l'une de l'autre en dessous de cette distance, sauf juste après leur fourche. */
const ROAD_SEPARATION = 44;
/** Pas d'une route après sa fourche pendant lesquels elle peut encore longer la route dont elle part. */
const FREE_STEPS_AFTER_FORK = 2;
/** Hors des murs, une grande route s'écarte du rempart en dessous de cette distance. */
const WALL_CLEARANCE = 34;
/** Une grande route s'écarte de l'étang en dessous de cette distance de sa rive. */
const POND_CLEARANCE = 40;
/** Virage au plus, à chaque pas, pour s'écarter d'une route ou du rempart (radians). */
const ROAD_REPULSION_TURN = 0.35;
/** Une rue secondaire s'arrête à cette distance du contour idéal du rempart (le mur dessiné en diffère un peu). */
const SIDE_STREET_WALL_MARGIN = 18;
/** Une rue secondaire s'arrête et se raccorde quand elle passe à moins de cette distance d'une autre rue. */
const STREET_JOIN_DISTANCE = 28;
/** Nombre de pas au plus d'une rue secondaire. */
const SIDE_STREET_MAX_STEPS = 14;
/** Essais pour chaque rue secondaire voulue (beaucoup échouent : trop près d'une autre rue, de l'eau…). */
const SIDE_STREET_ATTEMPTS = 5;
/** Évite de diviser par zéro quand une route part tout droit vers un côté de la place. */
const SMALLEST_COSINE = 0.001;
/** Écart entre les points gardés pour repérer les rues proches. */
const NEARBY_POINT_SPACING = 8;

/** Un point de rue déjà tracée, et le numéro de cette rue. */
interface StreetPoint {
  x: number;
  y: number;
  street: number;
}

/** Grandes routes en fourches puis rues secondaires en branches (ville organique). */
export function traceOrganicStreets(c: CityGen) {
  const streets: CityStreet[] = [];
  for (const direction of c.axes) streets.push({ t: 'rue', pts: traceMainRoad(c, streets, direction), w: 1 });
  growSideStreets(c, streets);
  c.streets = streets;
}

/** Une grande route qui serpente jusqu'au bord de la carte, depuis la place ou depuis une route déjà tracée. */
function traceMainRoad(c: CityGen, earlierRoads: CityStreet[], direction: number): number[][] {
  const { heightPx, rand, widthPx } = c;
  const [startX, startY] = findForkPoint(c, earlierRoads, direction) || plazaExit(c, direction);
  const points = [[round1(startX), round1(startY)]];
  let x = startX,
    y = startY,
    heading = direction,
    turn = 0;
  for (let step = 0; x > -20 && y > -20 && x < widthPx + 20 && y < heightPx + 20; step++) {
    turn = turn * TURN_MEMORY + (rand() - 0.5) * MAIN_ROAD_TURN;
    heading = steerAwayFromRoadsAndWall(c, x, y, heading + turn, step >= FREE_STEPS_AFTER_FORK ? earlierRoads : []);
    // Trop loin de sa direction : la route revient doucement vers elle.
    if (c.angleDiff(heading, direction) > MAIN_ROAD_MAX_DEVIATION) {
      heading = direction + Math.sign(Math.sin(heading - direction)) * MAIN_ROAD_MAX_DEVIATION;
      turn = -turn / 2;
    }
    x += Math.cos(heading) * MAIN_ROAD_STEP;
    y += Math.sin(heading) * MAIN_ROAD_STEP;
    points.push([round1(x), round1(y)]);
  }
  return stopAtShore(c, points);
}

/** Le point le plus proche d'une ligne brisée. */
export function nearestPointOn(points: number[][], x: number, y: number): { x: number; y: number; distance: number } {
  let best = { x: points[0][0], y: points[0][1], distance: Infinity };
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      length = (bx - ax) ** 2 + (by - ay) ** 2 || 1,
      along = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length)),
      px = ax + (bx - ax) * along,
      py = ay + (by - ay) * along,
      distance = Math.hypot(x - px, y - py);
    if (distance < best.distance) best = { x: px, y: py, distance };
  }
  return best;
}

/** Tourne `heading` d'au plus `amount` vers la direction `target` (radians). */
function turnToward(heading: number, target: number, amount: number): number {
  const difference = Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
  return heading + Math.max(-amount, Math.min(amount, difference));
}

/**
 * Une grande route s'écarte d'une route déjà tracée qui passe trop près (deux routes ne restent pas collées
 * en parallèle), contourne l'étang, et, hors des murs, s'écarte du rempart au lieu de le longer.
 */
function steerAwayFromRoadsAndWall(c: CityGen, x: number, y: number, heading: number, roads: CityStreet[]): number {
  for (const road of roads) {
    const nearest = nearestPointOn(road.pts, x, y);
    if (nearest.distance < ROAD_SEPARATION)
      heading = turnToward(heading, Math.atan2(y - nearest.y, x - nearest.x), ROAD_REPULSION_TURN);
  }
  if (c.pond) {
    const pondDistance = distanceToPond(c.pond, x, y);
    if (pondDistance < POND_CLEARANCE)
      heading = turnToward(heading, Math.atan2(y - c.pond.y, x - c.pond.x), ROAD_REPULSION_TURN * 2);
  }
  if (c.wallPts && !c.insideWalls(x, y)) {
    const nearest = nearestPointOn(c.wallPts, x, y);
    if (nearest.distance < WALL_CLEARANCE)
      heading = turnToward(heading, Math.atan2(y - nearest.y, x - nearest.x), ROAD_REPULSION_TURN);
  }
  return heading;
}

/** Le bord du rectangle de la grande place, dans une direction. */
function plazaExit(c: CityGen, direction: number): number[] {
  const { plaza } = c,
    centerX = (plaza.x0 + plaza.x1) / 2,
    centerY = (plaza.y0 + plaza.y1) / 2,
    distance = Math.min(
      (plaza.x1 - plaza.x0) / 2 / Math.max(Math.abs(Math.cos(direction)), SMALLEST_COSINE),
      (plaza.y1 - plaza.y0) / 2 / Math.max(Math.abs(Math.sin(direction)), SMALLEST_COSINE),
    );
  return [centerX + Math.cos(direction) * distance, centerY + Math.sin(direction) * distance];
}

/** Un point d'une route déjà tracée qui part à peu près dans la même direction, pour y faire une fourche (ou null). */
function findForkPoint(c: CityGen, earlierRoads: CityStreet[], direction: number): number[] | null {
  const { angleDiff, insideWalls, radius, rand } = c;
  const directionOf = (road: CityStreet) => {
    const far = road.pts[Math.min(road.pts.length - 1, 6)];
    return Math.atan2(far[1] - road.pts[0][1], far[0] - road.pts[0][0]);
  };
  const closest = earlierRoads
    .filter((road) => road.pts.length > 4 && angleDiff(directionOf(road), direction) < FORK_MAX_ANGLE)
    .sort((a, b) => angleDiff(directionOf(a), direction) - angleDiff(directionOf(b), direction))[0];
  if (!closest || rand() > FORK_CHANCE) return null;
  const distance = radius * (FORK_MIN_DISTANCE + rand() * FORK_EXTRA_DISTANCE),
    point = closest.pts[Math.min(closest.pts.length - 1, Math.round(distance / MAIN_ROAD_STEP))];
  return insideWalls(point[0], point[1], STREET_JOIN_DISTANCE) ? point : null;
}

/** Mer ou lac : la rue s'arrête sur le quai. */
export function stopAtShore(c: CityGen, points: number[][]): number[][] {
  const { shoreDistance, water } = c;
  if (water !== 'mer' && water !== 'lac') return points;
  const k = points.findIndex((q) => shoreDistance(q[0], q[1]) < 14);
  if (k < 0) return points;
  const q = points[Math.max(0, k - 1)],
    r2 = points[k],
    l = Math.hypot(r2[0] - q[0], r2[1] - q[1]) || 1;
  let ex = q[0],
    ey = q[1];
  for (let d = 0; d < l && shoreDistance(ex, ey) > 11; d += 2) {
    ex = q[0] + ((r2[0] - q[0]) * d) / l;
    ey = q[1] + ((r2[1] - q[1]) * d) / l;
  }
  points.length = Math.max(1, k);
  points.push([round1(ex), round1(ey)]);
  return points;
}

/** Rues secondaires : des branches qui partent des rues existantes, jusqu'au nombre voulu par le type de lieu. */
export function growSideStreets(c: CityGen, streets: CityStreet[]) {
  const { axes, insideWalls, profile, rand } = c;
  const nearbyPoints: StreetPoint[] = [];
  streets.forEach((street, index) => addNearbyPoints(nearbyPoints, street, index));
  for (let attempt = 0, added = 0; attempt < profile.sideStreetCount * SIDE_STREET_ATTEMPTS; attempt++) {
    if (added >= profile.sideStreetCount) break;
    const parentIndex = Math.floor(rand() * streets.length),
      parent = streets[parentIndex].pts,
      segment = 1 + Math.floor(rand() * (parent.length - 1)),
      along = rand(),
      [ax, ay] = parent[segment - 1],
      [bx, by] = parent[segment],
      startX = ax + (bx - ax) * along,
      startY = ay + (by - ay) * along;
    if (!insideWalls(startX, startY, STREET_JOIN_DISTANCE)) continue;
    const side = rand() < 0.5 ? -1 : 1,
      heading = Math.atan2(by - ay, bx - ax) + side * (Math.PI / 2 + (rand() - 0.5) * 0.5);
    const points = growSideStreet(c, [startX, startY], heading, { nearbyPoints, streets, parentIndex });
    if (points.length < 3) continue;
    // Une rue qui part d'une grande route est une rue ; une rue qui part d'une rue est une ruelle.
    const street = parentIndex < axes.length ? { t: 'rue', pts: points, w: 0.75 } : { t: 'ruelle', pts: points, w: 1 };
    streets.push(street);
    addNearbyPoints(nearbyPoints, street, streets.length - 1);
    added++;
  }
}

/** Une rue secondaire qui serpente depuis un point, et se raccorde à la première rue qu'elle rencontre ou coupe. */
function growSideStreet(
  c: CityGen,
  start: number[],
  heading: number,
  network: { nearbyPoints: StreetPoint[]; streets: CityStreet[]; parentIndex: number },
): number[][] {
  const { insideWalls, rand, shoreDistance } = c,
    { nearbyPoints, streets, parentIndex } = network,
    lines = streets.map((street) => street.pts);
  const points = [[round1(start[0]), round1(start[1])]];
  let [x, y] = start,
    turn = 0;
  for (let step = 0; step < SIDE_STREET_MAX_STEPS; step++) {
    turn = turn * TURN_MEMORY + (rand() - 0.5) * SIDE_STREET_TURN;
    heading += turn;
    const previous = [x, y];
    x += Math.cos(heading) * SIDE_STREET_STEP;
    y += Math.sin(heading) * SIDE_STREET_STEP;
    if (!insideWalls(x, y, SIDE_STREET_WALL_MARGIN) || shoreDistance(x, y) < 18 || isOnPlaza(c, x, y)) break;
    // Le pas coupe une rue : la rue s'arrête dessus, en T.
    const crossing = findFirstCrossing(previous, [x, y], lines);
    if (crossing) {
      if (step === 0) return [];
      points.push([round1(crossing[0]), round1(crossing[1])]);
      break;
    }
    // Au début, la rue est forcément près de celle dont elle part : on ne regarde que les autres.
    const nearest = findNearestStreetPoint(nearbyPoints, x, y, step < 2 ? parentIndex : -1);
    if (nearest && nearest.distance < STREET_JOIN_DISTANCE) {
      if (step === 0) return [];
      points.push([round1(nearest.x), round1(nearest.y)]);
      break;
    }
    points.push([round1(x), round1(y)]);
  }
  return points;
}

/** Le point est-il sur la grande place (avec une petite marge) ? */
function isOnPlaza(c: CityGen, x: number, y: number): boolean {
  const { plaza } = c,
    margin = SIDE_STREET_STEP / 2;
  return x > plaza.x0 - margin && x < plaza.x1 + margin && y > plaza.y0 - margin && y < plaza.y1 + margin;
}

/** Ajoute les points d'une rue à la liste des points de rues déjà tracées. */
function addNearbyPoints(nearbyPoints: StreetPoint[], street: CityStreet, index: number) {
  for (const [x, y] of densify(street.pts, NEARBY_POINT_SPACING)) nearbyPoints.push({ x, y, street: index });
}

/** Le point de rue le plus proche, sans compter la rue `ignoredStreet`. */
function findNearestStreetPoint(nearbyPoints: StreetPoint[], x: number, y: number, ignoredStreet: number) {
  let nearest: { x: number; y: number; distance: number } | null = null;
  for (const point of nearbyPoints) {
    if (point.street === ignoredStreet) continue;
    const distance = Math.hypot(point.x - x, point.y - y);
    if (!nearest || distance < nearest.distance) nearest = { x: point.x, y: point.y, distance };
  }
  return nearest;
}
