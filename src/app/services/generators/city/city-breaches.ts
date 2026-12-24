/**
 * city-breaches
 * Génération d'une ville : les brèches dessinées d'un rempart en ruine. Chaque brèche tirée au sort se pose sur un
 * bout de mur presque droit, le plus près possible de sa direction ; le rempart y est coupé net, et le dessin de la
 * brèche (`drawing/wall-breaches/`) montre lui-même les bouts de mur cassés.
 * Se fait en dernier, quand le rempart est déjà ouvert au bord de l'eau et le long du ravin. Une palissade garde ses
 * ouvertures simples (`breakWalls`) : il n'y a pas de modèle de palissade éventrée.
 */
import { densify, distToPolyline, newUniqueId } from '../../../core/utils/math.util.js';
import type { MapPath } from '../../../models/map.model.js';
import { FORTIFICATIONS } from './city-buildings.js';
import type { CityGen } from './city-context.js';
import type { Breach } from './city-wall-variety.js';

/** Élément posé sur chaque brèche. */
const BREACH_TYPE = 'breche';
/** Le rempart s'arrête à cette distance du milieu de la brèche, juste sous les bouts de mur du dessin. */
const BREACH_HALF_LENGTH = 28;
/** Place gardée libre autour d'une brèche : ses pierres roulent des deux côtés du mur. */
const BREACH_FOOTPRINT = 26;
/** Nombre de modèles de brèche : deux brèches de suite n'ont jamais le même. */
const BREACH_MODEL_COUNT = 4;
/** Le mur restant de chaque côté d'une brèche est au moins aussi long. */
const SHORTEST_WALL_LEFT = 20;
/** Distance entre une brèche et une porte, ou un monument : ses pierres ne roulent pas dessus. */
const CLEARANCES: Record<string, number> = { porte: 56, eglise: 62, chateau: 60, temple: 52, tombes: 42 };
/** Les tours à moins de cette distance de la brèche sont tombées avec le mur. */
const FALLEN_TOWER_DISTANCE = 40;
/** Une brèche s'écarte au plus de cet angle (en radians) de sa direction tirée au sort. */
const FARTHEST_SHIFT = 0.8;
/** Le mur qui tombe s'écarte au plus d'autant d'une ligne droite, sinon le dessin ne le prolongerait pas. */
const MOST_BENT = 2.5;
/** Écart entre deux emplacements essayés. */
const TRIAL_STEP = 4;
/** Un mur à moins de cette distance de l'enceinte en fait partie : la vieille muraille intérieure n'est pas percée. */
const SAME_WALL_DISTANCE = 3;

/** Un emplacement possible : le mur, ses points, et ceux qui bordent la partie tombée. */
interface BreachSpot {
  wall: MapPath;
  points: number[][];
  firstFallen: number;
  lastFallen: number;
  /** Milieu de la brèche et direction du mur. */
  x: number;
  y: number;
  angle: number;
  /** Écart avec la direction tirée au sort (radians). */
  shift: number;
}

/** Perce le rempart en ruine de ses brèches. */
export function openBreaches(c: CityGen) {
  if (c.profile.walls !== 'rampart') return;
  let firstModel: number | null = null;
  c.breaches.forEach((breach, i) => {
    const spot = findBreachSpot(c, breach);
    if (!spot) return;
    cutWallAt(c, spot);
    const item = c.addItem(BREACH_TYPE, spot.x, spot.y, spot.angle, 1, BREACH_FOOTPRINT);
    firstModel ??= item.v;
    item.v = (firstModel + i / BREACH_MODEL_COUNT) % 1;
  });
}

/** Le meilleur emplacement d'une brèche sur ce qui reste du rempart, ou null s'il n'y en a pas. */
function findBreachSpot(c: CityGen, breach: Breach): BreachSpot | null {
  const obstacles = c.cityMap.objs.filter((item) => item.t in CLEARANCES),
    isFree = ({ x, y }: BreachSpot) =>
      obstacles.every((item) => Math.hypot(item.x - x, item.y - y) > CLEARANCES[item.t]),
    isOuterWall = (path: MapPath) =>
      path.t === 'rempart' && distToPolyline(path.pts[0][0], path.pts[0][1], c.wallPts) < SAME_WALL_DISTANCE;
  let best: BreachSpot | null = null;
  for (const wall of c.paths.filter(isOuterWall)) {
    for (const spot of spotsAlong(c, wall, breach)) {
      if (spot.shift < (best ? best.shift : FARTHEST_SHIFT) && isFree(spot)) best = spot;
    }
  }
  return best;
}

/** Tous les emplacements d'un mur où il est assez droit, et assez long de part et d'autre. */
function spotsAlong(c: CityGen, wall: MapPath, breach: Breach): BreachSpot[] {
  const points = densify(startFarFrom(c, wall.pts, breach.angle), TRIAL_STEP),
    distances = distancesAlong(points),
    lastStart = distances.at(-1) - SHORTEST_WALL_LEFT,
    spots: BreachSpot[] = [];
  points.forEach((from, firstFallen) => {
    if (distances[firstFallen] < SHORTEST_WALL_LEFT) return;
    const lastFallen = distances.findIndex((distance) => distance >= distances[firstFallen] + 2 * BREACH_HALF_LENGTH);
    if (lastFallen < 0 || distances[lastFallen] > lastStart) return;
    if (bendOf(points.slice(firstFallen, lastFallen + 1)) > MOST_BENT) return;
    const to = points[lastFallen],
      x = (from[0] + to[0]) / 2,
      y = (from[1] + to[1]) / 2;
    spots.push({
      wall,
      points,
      firstFallen,
      lastFallen,
      x,
      y,
      angle: Math.atan2(to[1] - from[1], to[0] - from[0]),
      shift: c.angleDiff(c.angleFromCenter(x, y), breach.angle),
    });
  });
  return spots;
}

/** Les points d'un mur ; s'il est fermé, il commence du côté opposé à la brèche, pour ne pas la couper en deux. */
function startFarFrom(c: CityGen, points: number[][], angle: number): number[][] {
  const [first, last] = [points[0], points.at(-1)];
  if (first[0] !== last[0] || first[1] !== last[1]) return points;
  const loop = points.slice(0, -1),
    shifts = loop.map(([x, y]) => c.angleDiff(c.angleFromCenter(x, y), angle)),
    farthest = shifts.indexOf(Math.max(...shifts));
  return [...loop.slice(farthest), ...loop.slice(0, farthest + 1)];
}

/** Distance de chaque point au début du mur, en suivant le mur. */
function distancesAlong(points: number[][]): number[] {
  const distances = [0];
  for (let i = 1; i < points.length; i++)
    distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return distances;
}

/** De combien ces points s'écartent au plus de la ligne droite entre leurs deux bouts. */
function bendOf(points: number[][]): number {
  const chord = [points[0], points.at(-1)];
  return Math.max(...points.map(([x, y]) => distToPolyline(x, y, chord)));
}

/** Coupe le mur de chaque côté de la brèche, et enlève les tours tombées avec lui. */
function cutWallAt(c: CityGen, { wall, points, firstFallen, lastFallen, x, y }: BreachSpot) {
  const before = points.slice(0, firstFallen + 1),
    after = points.slice(lastFallen),
    isLoop = points[0] === points.at(-1),
    pieces = isLoop ? [[...after, ...before.slice(1)]] : [before, after],
    walls = pieces.map((pts, i): MapPath => ({ ...wall, id: i ? newUniqueId() : wall.id, pts })),
    kept = c.cityMap.objs.filter(
      (item) => item.t !== FORTIFICATIONS.rampart.tower || Math.hypot(item.x - x, item.y - y) > FALLEN_TOWER_DISTANCE,
    );
  c.paths.splice(c.paths.indexOf(wall), 1, ...walls);
  c.cityMap.objs.splice(0, c.cityMap.objs.length, ...kept);
}
