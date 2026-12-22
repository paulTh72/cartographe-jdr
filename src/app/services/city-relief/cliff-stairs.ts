/**
 * cliff-stairs
 * Escaliers posés d'eux-mêmes sur une falaise : là où une rue, une ruelle, une route ou un chemin passe sur la
 * paroi, ou s'arrête juste au bord, un escalier descend la paroi. Vaut pour les plans générés comme pour les
 * chemins tracés à la main dans l'éditeur. Les escaliers restent loin des murailles.
 * Étapes : suivre chaque chemin pas à pas, repérer les passages près de la paroi, un escalier par passage.
 */
import { CLIFF, type CityRelief } from '../../models/city-relief.model.js';
import { densify } from '../../core/utils/math.util.js';
import { cliffLowSide, distanceBelowCrest, nearestOnLine } from './relief-geometry.js';

/** Un escalier : départ sur la crête, sens de la descente (unité), demi-largeur et longueur. */
export interface StairFlight {
  x: number;
  y: number;
  directionX: number;
  directionY: number;
  halfWidth: number;
  length: number;
}

/** Un tracé de la carte, tel qu'enregistré : sorte, points, largeur. */
interface MapPathLike {
  t: string;
  pts: number[][];
  w?: number;
}

/** Demi-largeur d'un escalier selon le chemin qui y mène. */
const STAIR_HALF_WIDTH: Record<string, number> = { rue: 7.5, route: 4, chemin: 3, ruelle: 4, sente: 2.5 };
/** Pas de suivi le long d'un chemin. */
const PATH_STEP = 3;
/** Un chemin qui passe à moins de cette distance de la paroi (au-dessus ou au pied) la descend. */
export const REACH_BEYOND_FACE = 6;
/** L'escalier dépasse un peu la paroi en haut et en bas, pour bien raccorder les deux bouts du chemin. */
const STAIR_OVERHANG = 1;
/** Deux escaliers plus proches que ça n'en font qu'un. */
const STAIR_MIN_GAP = 8;
/** Écart gardé entre un escalier et une muraille, en plus de sa demi-largeur. */
const WALL_CLEARANCE = 10;
/** Écart entre les points d'une muraille vérifiés. */
const WALL_STEP = 3;

/** Les escaliers qui descendent la falaise du plan, d'après ses chemins. */
export function findCliffStairs(relief: CityRelief | undefined, paths: MapPathLike[]): StairFlight[] {
  if (!relief || relief.kind !== CLIFF) return [];
  const lowSide = cliffLowSide(relief),
    walls = paths
      .filter((path) => path.t === 'rempart' || path.t === 'palissade')
      .map((path) => densify(path.pts, WALL_STEP)),
    stairs: StairFlight[] = [];
  for (const path of paths) {
    const halfWidth = STAIR_HALF_WIDTH[path.t];
    if (!halfWidth || path.pts.length < 2) continue;
    for (const passage of findPassagesNearFace(relief, lowSide, densify(path.pts, PATH_STEP))) {
      const flight = stairAt(relief, lowSide, passage, halfWidth * (path.w || 1));
      if (stairs.some((other) => Math.hypot(other.x - flight.x, other.y - flight.y) < STAIR_MIN_GAP)) continue;
      if (isNearWall(flight, walls)) continue;
      stairs.push(flight);
    }
  }
  return stairs;
}

/**
 * Les passages d'un chemin près de la paroi : pour chacun, le point du milieu. Un passage compte s'il touche la
 * paroi ou s'il est au bout du chemin : un chemin qui longe la crête sans la descendre n'a pas d'escalier.
 */
function findPassagesNearFace(relief: CityRelief, lowSide: number, points: number[][]): number[][] {
  const passages: number[][] = [];
  let run: number[][] = [],
    runCounts = false;
  const closeRun = () => {
    if (run.length && runCounts) passages.push(run[Math.floor(run.length / 2)]);
    run = [];
    runCounts = false;
  };
  points.forEach((point, index) => {
    const below = distanceBelowCrest(relief, point[0], point[1], lowSide);
    if (below <= -REACH_BEYOND_FACE || below >= relief.size + REACH_BEYOND_FACE) return closeRun();
    run.push(point);
    if ((below >= 0 && below <= relief.size) || index === 0 || index === points.length - 1) runCounts = true;
  });
  closeRun();
  return passages;
}

/** L'escalier qui descend la paroi en face du point `near`. */
function stairAt(relief: CityRelief, lowSide: number, near: number[], halfWidth: number): StairFlight {
  const crest = nearestOnLine(relief.line, near[0], near[1]),
    directionX = -crest.tangentY * lowSide,
    directionY = crest.tangentX * lowSide;
  return {
    x: crest.x - directionX * STAIR_OVERHANG,
    y: crest.y - directionY * STAIR_OVERHANG,
    directionX,
    directionY,
    halfWidth,
    length: relief.size + 2 * STAIR_OVERHANG,
  };
}

/** L'escalier passe-t-il trop près d'une muraille (en haut, au milieu ou en bas) ? */
function isNearWall(flight: StairFlight, walls: number[][][]): boolean {
  return [0, 0.5, 1].some((share) => {
    const x = flight.x + flight.directionX * flight.length * share,
      y = flight.y + flight.directionY * flight.length * share;
    return walls.some((wall) =>
      wall.some(([wallX, wallY]) => Math.hypot(wallX - x, wallY - y) < flight.halfWidth + WALL_CLEARANCE),
    );
  });
}
