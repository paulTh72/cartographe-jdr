/**
 * city-old-wall
 * Génération d'une ville qui a débordé de son ancienne muraille (#121) : la vieille enceinte reste debout au
 * milieu de la ville, plus petite que la nouvelle, ouverte là où passent les rues, avec une tour de chaque côté
 * de ses anciennes portes. Les ruelles, elles, s'arrêtent contre le vieux mur. Les maisons de la ville neuve
 * l'entourent.
 * Une seule étape, juste après les rues : tracer la vieille enceinte et ses tours, puis couper les ruelles.
 */
import { TAU } from '../../../core/constants.js';
import { densify, distToPolyline, newUniqueId, round1 } from '../../../core/utils/math.util.js';
import type { CityGen, CityStreet } from './city-context.js';
import { OLD_WALL_SHARE, OVERFLOWED } from './city-layouts.js';

/** Nombre de points de la vieille enceinte, avant d'être resserrés. */
const OLD_WALL_POINTS = 36;
/** Écart entre deux points de la vieille enceinte, pour la couper au ras des rues. */
const OLD_WALL_STEP = 4;
/** La vieille enceinte s'ouvre à cette distance d'une rue (en plus de la demi-largeur de la rue). */
const STREET_CLEARANCE = 7;
/** Demi-largeur d'une rue de largeur 1 (comme STREET_HALF_WIDTH dans city-buildings). */
const STREET_HALF_WIDTH = 8.5;
/** Une ruelle s'arrête à cette distance du vieux mur. */
const LANE_STOP_DISTANCE = 9;
/** La vieille enceinte reste à cette distance de l'eau. */
const SHORE_CLEARANCE = 20;
/** Un morceau de mur plus court que ce nombre de points n'est pas gardé. */
const SHORTEST_PIECE = 4;
/** Les vieilles tours sont un peu plus petites que celles de la nouvelle enceinte. */
const OLD_TOWER_SCALE = 0.7;
const OLD_TOWER_FOOTPRINT = 8;
/** Épaisseur de la vieille enceinte (1 : celle de la nouvelle). */
const OLD_WALL_WIDTH = 0.8;

/** Trace la vieille enceinte d'une ville qui a débordé (seulement si la ville a un rempart de pierre). */
export function buildOldWall(c: CityGen) {
  if (c.layout !== OVERFLOWED || c.profile.walls !== 'rampart') return;
  const ring: number[][] = [];
  for (let i = 0; i <= OLD_WALL_POINTS; i++) {
    const angle = -Math.PI + (i * TAU) / OLD_WALL_POINTS,
      distance = c.wallRadius(angle) * OLD_WALL_SHARE;
    ring.push([c.centerX + Math.cos(angle) * distance, c.centerY + Math.sin(angle) * distance]);
  }
  const pieces = piecesBetweenStreets(c, densify(ring, OLD_WALL_STEP));
  for (const piece of pieces) {
    c.paths.push({ id: newUniqueId(), t: 'rempart', pts: piece, w: OLD_WALL_WIDTH });
    for (const [x, y] of [piece[0], piece[piece.length - 1]])
      c.addItem('tour', x, y, 0, OLD_TOWER_SCALE, OLD_TOWER_FOOTPRINT);
  }
  cutLanesAtOldWall(c, pieces);
}

/**
 * Les ruelles qui passent le vieux mur s'y arrêtent : chacune garde sa place dans la liste avec son premier
 * morceau, les autres morceaux viennent à la fin. Une ruelle dont il ne reste rien disparaît.
 */
function cutLanesAtOldWall(c: CityGen, wallPieces: number[][][]) {
  const nearWall = ([x, y]: number[]) => wallPieces.some((piece) => distToPolyline(x, y, piece) < LANE_STOP_DISTANCE),
    removed = new Set<number[][]>(),
    extraPieces: CityStreet[] = [];
  for (const street of c.streets) {
    if (street.t !== 'ruelle') continue;
    const pieces: number[][][] = [];
    let piece: number[][] = [];
    for (const point of densify(street.pts, 3)) {
      if (!nearWall(point)) piece.push(point);
      else {
        if (piece.length > 1) pieces.push(piece);
        piece = [];
      }
    }
    if (piece.length > 1) pieces.push(piece);
    if (pieces.length === 1 && pieces[0].length === densify(street.pts, 3).length) continue;
    if (!pieces.length) {
      removed.add(street.pts);
      continue;
    }
    // Les tracés de la carte partagent les points de la rue : on les remplace sur place.
    street.pts.splice(0, street.pts.length, ...pieces.shift());
    for (const rest of pieces) extraPieces.push({ t: street.t, pts: rest, w: street.w });
  }
  c.streets = c.streets.filter((street) => !removed.has(street.pts));
  c.paths.splice(0, c.paths.length, ...c.paths.filter((path) => !removed.has(path.pts)));
  for (const piece of extraPieces) {
    c.streets.push(piece);
    c.paths.push({ id: newUniqueId(), ...piece });
  }
}

/** Les morceaux de la vieille enceinte entre les rues (et hors de l'eau). */
function piecesBetweenStreets(c: CityGen, ring: number[][]): number[][][] {
  const isOpen = ([x, y]: number[]) =>
    c.shoreDistance(x, y) < SHORE_CLEARANCE ||
    c.streets.some(
      (street) =>
        street.t === 'rue' && distToPolyline(x, y, street.pts) < STREET_HALF_WIDTH * street.w + STREET_CLEARANCE,
    );
  // On part d'une ouverture, pour qu'aucun morceau ne fasse le tour de la boucle.
  const start = Math.max(0, ring.findIndex(isOpen)),
    loop = [...ring.slice(start), ...ring.slice(0, start)],
    pieces: number[][][] = [];
  let piece: number[][] = [];
  for (const point of loop) {
    if (isOpen(point)) {
      if (piece.length >= SHORTEST_PIECE) pieces.push(piece);
      piece = [];
    } else piece.push([round1(point[0]), round1(point[1])]);
  }
  if (piece.length >= SHORTEST_PIECE) pieces.push(piece);
  return pieces;
}
