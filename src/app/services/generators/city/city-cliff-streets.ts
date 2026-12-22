/**
 * city-cliff-streets
 * Génération d'une ville coupée par une falaise (#125) : les rues, ruelles et chemins s'arrêtent en haut et au
 * pied de la paroi, et un escalier les relie (dessiné de lui-même, voir cliff-stairs). Les grandes rues passent
 * toujours ; une autre rue ne descend la falaise que si aucun escalier n'est déjà tout près : sinon elle garde
 * son plus long morceau et s'arrête avant la paroi, pour ne pas aligner les escaliers les uns contre les autres.
 * Étapes : couper les rues (juste après leur tracé), puis à la fin les chemins des faubourgs.
 */
import { FOOTPATH } from '../../../models/city-automation.model.js';
import { densify, newUniqueId } from '../../../core/utils/math.util.js';
import { CLIFF, type CityRelief } from '../../../models/city-relief.model.js';
import { findCliffStairs, REACH_BEYOND_FACE } from '../../city-relief/cliff-stairs.js';
import { distanceBelowCrest, nearestOnLine } from '../../city-relief/relief-geometry.js';
import type { MapPath } from '../../../models/map.model.js';
import type { CityGen, CityStreet } from './city-context.js';

/** Une rue s'arrête à cette distance du haut et du pied de la paroi : l'escalier fait le reste. */
const STREET_STOP_MARGIN = 1.5;
/** Tracés que l'on arrête au bord de la paroi. */
const STOPPED_PATH_TYPES = ['rue', 'ruelle', 'route', 'chemin', FOOTPATH];
/** Deux escaliers de la falaise sont au moins à cette distance l'un de l'autre (sauf ceux des grandes rues). */
const STAIR_SPACING = 70;
/** Une rue sans escalier s'arrête à cette distance de la paroi, assez loin pour qu'aucun escalier n'y naisse. */
const DEAD_END_CLEARANCE = REACH_BEYOND_FACE + 4;

/** Le relief de la falaise et les escaliers déjà prévus, pendant qu'on coupe les tracés. */
interface CliffCut {
  relief: CityRelief;
  stairPoints: number[][];
}

/** Distance sous la crête (négative au-dessus), est-elle sur la paroi, marge comprise ? */
const isOnFace = (relief: CityRelief, point: number[], margin: number) => {
  const below = distanceBelowCrest(relief, point[0], point[1]);
  return below > -margin && below < relief.size + margin;
};

/** Les morceaux d'un tracé hors de la paroi (le tracé s'arrête en haut et au pied). */
function piecesOffCliffFace(relief: CityRelief, points: number[][]): number[][][] {
  const pieces: number[][][] = [];
  let piece: number[][] = [];
  for (const point of densify(points, 2)) {
    if (isOnFace(relief, point, STREET_STOP_MARGIN)) {
      if (piece.length > 1) pieces.push(piece);
      piece = [];
    } else piece.push(point);
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces;
}

/** Les points de la crête où des escaliers naîtront, au bout des morceaux qui touchent la paroi. */
function stairPointsOf(relief: CityRelief, pieces: number[][][]): number[][] {
  return pieces
    .flatMap((piece) => [piece[0], piece[piece.length - 1]])
    .filter((end) => isOnFace(relief, end, REACH_BEYOND_FACE))
    .map(([x, y]) => {
      const crest = nearestOnLine(relief.line, x, y);
      return [crest.x, crest.y];
    });
}

/**
 * Les morceaux gardés d'un tracé coupé par la falaise : tous, avec leurs escaliers, s'il y a la place
 * (ou si `alwaysStairs`) ; sinon le plus long, arrêté avant la paroi.
 */
function cutPathAtCliff(cut: CliffCut, points: number[][], alwaysStairs: boolean): number[][][] {
  const pieces = piecesOffCliffFace(cut.relief, points),
    stairs = stairPointsOf(cut.relief, pieces);
  const hasRoom = stairs.every(([x, y]) =>
    cut.stairPoints.every(([otherX, otherY]) => Math.hypot(otherX - x, otherY - y) >= STAIR_SPACING),
  );
  if (alwaysStairs || hasRoom) {
    cut.stairPoints.push(...stairs);
    return pieces;
  }
  if (!pieces.length) return [];
  const longest = pieces.reduce((best, piece) => (piece.length > best.length ? piece : best)),
    trimmed = longest.filter((point) => !isOnFace(cut.relief, point, DEAD_END_CLEARANCE));
  return trimmed.length > 1 ? [trimmed] : [];
}

/**
 * Coupe les rues au bord de la falaise. Chaque rue garde sa place dans la liste (les grandes rues d'abord) :
 * une grande rue garde son morceau du bout (celui qui passe la porte), une autre rue son premier morceau ;
 * les autres morceaux viennent à la fin. Une rue dont il ne reste rien disparaît.
 */
export function cutStreetsAtCliff(c: CityGen) {
  const relief = c.relief;
  if (!relief || relief.kind !== CLIFF) return;
  const cut: CliffCut = { relief, stairPoints: [] },
    extraPieces: CityStreet[] = [],
    removed = new Set<number[][]>();
  c.streets.forEach((street, index) => {
    const isMainStreet = index < c.axes.length,
      pieces = cutPathAtCliff(cut, street.pts, isMainStreet);
    if (!pieces.length) {
      if (!isMainStreet) removed.add(street.pts);
      return;
    }
    const kept = isMainStreet ? pieces.pop() : pieces.shift();
    // Les tracés de la carte partagent les points de la rue : on les remplace sur place.
    street.pts.splice(0, street.pts.length, ...kept);
    for (const piece of pieces) extraPieces.push({ t: street.t, pts: piece, w: street.w });
  });
  c.streets = c.streets.filter((street) => !removed.has(street.pts));
  c.paths.splice(0, c.paths.length, ...c.paths.filter((path) => !removed.has(path.pts)));
  for (const piece of extraPieces) {
    c.streets.push(piece);
    c.paths.push({ id: newUniqueId(), ...piece });
  }
}

/** Les chemins et ruelles des faubourgs, posés après les rues, s'arrêtent eux aussi au bord de la paroi. */
export function cutOutskirtPathsAtCliff(c: CityGen, relief: CityRelief) {
  // Les rues de la ville ont déjà été coupées : on compte leurs escaliers, sans les recouper.
  const isCityStreet = (path: MapPath) => c.streets.some((street) => street.pts === path.pts),
    cut: CliffCut = {
      relief,
      stairPoints: findCliffStairs(relief, c.paths.filter(isCityStreet)).map((flight) => [flight.x, flight.y]),
    };
  const paths = c.paths.flatMap((path) => {
    if (!STOPPED_PATH_TYPES.includes(path.t) || isCityStreet(path)) return [path];
    if (!densify(path.pts, 2).some((point) => isOnFace(relief, point, REACH_BEYOND_FACE))) return [path];
    return cutPathAtCliff(cut, path.pts, false).map((pts, index) =>
      index ? { ...path, id: newUniqueId(), pts } : { ...path, pts },
    );
  });
  c.paths.splice(0, c.paths.length, ...paths);
}
