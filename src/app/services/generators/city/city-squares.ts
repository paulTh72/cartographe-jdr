/**
 * city-squares
 * Génération d'une ville : les places en plus de la grande place du marché.
 *
 * Les places se posent sur les rues déjà tracées (aux carrefours d'abord), à l'écart de la grande place et les unes
 * des autres : d'abord le parvis de l'église (près du centre), puis les autres grandes places (place aux Herbes,
 * place du Change…), puis les petites places de quartier. Chacune a sa taille, une forme irrégulière et son propre
 * aménagement : marché, statue, fontaine, puits ou arbre. Leur nombre dépend du type de lieu.
 * À la fin, les rues s'arrêtent au bord des places (city-square-streets) : elles ne passent plus par-dessus.
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { distToPolyline, round1, shuffle } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';
import { castleDistanceShare, TEMPLE_DISTANCE_SHARE } from './city-landmark-spots.js';
import { furnishPlaza } from './city-plaza.js';
import { cutStreetsAtSquares } from './city-square-streets.js';
import { distanceToPond } from './city-water.js';
import { isOnReliefObstacle } from '../../city-relief/relief-geometry.js';

/** Sorte de place : son aménagement et son nom en dépendent. */
export type CitySquareKind = 'parvis' | 'market' | 'small';

/** Une place posée : centre, rayon (unités de dessin), sorte et nom (vide pour une petite place). */
export interface CitySquare {
  x: number;
  y: number;
  radius: number;
  kind: CitySquareKind;
  name: string;
}

/** Où chercher la place : les endroits possibles, et ceux gardés pour le château et le temple. */
interface SquareSearch {
  spots: number[][];
  reservedSpots: number[][];
}

/** Rayon le plus petit et le plus grand de chaque sorte de place, en cases : chaque place tire le sien. */
const SQUARE_RADIUS_CELLS: Record<CitySquareKind, [number, number]> = {
  market: [3.6, 6],
  parvis: [2.8, 4],
  small: [2.2, 3.6],
};
/** Une place qui ne tient nulle part est réduite de cette part, ce nombre de fois au plus. */
const SQUARE_SHRINK = 0.8;
const SQUARE_SHRINK_ATTEMPTS = 3;
/** Rues et maisons gardées entre les bords de deux places, en part du rayon de la ville. */
const SQUARE_GAP = 0.17;
/** Distance gardée entre une place et l'enceinte, l'eau, la falaise ou le ravin, en unités de dessin. */
const WALL_CLEARANCE = 16;
const WATER_CLEARANCE = 24;
const RELIEF_CLEARANCE = 12;
/** Place gardée libre pour le château et pour le temple, posés après les places : rayon, en unités de dessin. */
const RESERVED_LANDMARK_RADIUS = 42;
/** Le parvis est cherché à moins de cette distance du centre, en part du rayon de la ville. */
const PARVIS_MAX_DISTANCE = 0.65;
/** Nombre de sommets du contour d'une place (plus un tirage), et irrégularité de ce contour. */
const SQUARE_MIN_CORNERS = 5;
const SQUARE_EXTRA_CORNERS = 3;
const SQUARE_IRREGULARITY = 0.5;
/** Part du rayon d'une place où l'on pose ses étals et ses fontaines (le bord est irrégulier). */
const SQUARE_USABLE_SHARE = 0.7;
/** Noms des grandes places en plus de celle du marché. */
const MARKET_SQUARE_NAMES = ['Place aux Herbes', 'Place du Change', 'Place aux Blés', 'Place des Drapiers'];

/** Parvis, grandes places et petites places le long des rues, selon le type de lieu. */
export function addSquares(c: CityGen) {
  const { profile } = c;
  c.squares = [];
  const search = { spots: findSquareSpots(c), reservedSpots: findReservedSpots(c) };
  if (profile.hasChurch && profile.hasChurchSquare) placeSquare(c, search, 'parvis', PARVIS_MAX_DISTANCE);
  const marketNames = shuffle(MARKET_SQUARE_NAMES.slice());
  for (let i = 0; i < profile.largeSquareCount; i++)
    placeSquare(c, search, 'market', 1, marketNames[i % marketNames.length]);
  for (let i = 0; i < profile.smallSquareCount; i++) placeSquare(c, search, 'small', 1);
  cutStreetsAtSquares(c);
}

/**
 * Où une place peut se poser : les carrefours (départs et arrivées des rues secondaires, fourches des grandes
 * routes) dans le désordre, puis les autres points des rues, dans le désordre aussi.
 */
function findSquareSpots(c: CityGen): number[][] {
  const crossroads = c.streets.flatMap((street, index) =>
      index < c.axes.length ? [street.pts[0]] : [street.pts[0], street.pts[street.pts.length - 1]],
    ),
    alongStreets = c.streets.flatMap((street) => street.pts.slice(1, -1));
  return [...shuffle(crossroads), ...shuffle(alongStreets)];
}

/**
 * Pose une place de cette sorte au premier endroit qui convient, à moins de `maxDistance` (part du rayon) du centre.
 * Si elle ne tient nulle part, elle est réduite, puis abandonnée.
 */
function placeSquare(c: CityGen, search: SquareSearch, kind: CitySquareKind, maxDistance: number, name = '') {
  const [smallest, largest] = SQUARE_RADIUS_CELLS[kind];
  let squareRadius = appState.cellSize * (smallest + c.rand() * (largest - smallest));
  for (let attempt = 0; attempt <= SQUARE_SHRINK_ATTEMPTS; attempt++, squareRadius *= SQUARE_SHRINK) {
    const spot = search.spots.find(
      ([x, y]) =>
        Math.hypot(x - c.centerX, y - c.centerY) < c.radius * maxDistance && squareFits(c, search, x, y, squareRadius),
    );
    if (!spot) continue;
    const square = { x: spot[0], y: spot[1], radius: squareRadius, kind, name };
    c.squares.push(square);
    paveSquare(c, square);
    furnishSquare(c, square);
    return;
  }
}

/** Une place de ce rayon tient-elle ici : dans les murs, loin de l'eau, du relief et des autres places ? */
function squareFits(c: CityGen, search: SquareSearch, x: number, y: number, squareRadius: number): boolean {
  const { insideWalls, paths, plaza, pond, radius, relief, shoreDistance, squares } = c,
    gap = radius * SQUARE_GAP;
  const plazaDistance = Math.hypot(Math.max(plaza.x0 - x, 0, x - plaza.x1), Math.max(plaza.y0 - y, 0, y - plaza.y1));
  return (
    insideWalls(x, y, squareRadius + WALL_CLEARANCE) &&
    shoreDistance(x, y) > squareRadius + WATER_CLEARANCE &&
    (!pond || distanceToPond(pond, x, y) > squareRadius + WATER_CLEARANCE) &&
    !isOnReliefObstacle(relief, x, y, squareRadius + RELIEF_CLEARANCE) &&
    plazaDistance > gap + squareRadius &&
    search.reservedSpots.every(
      ([spotX, spotY]) =>
        Math.hypot(x - spotX, y - spotY) > squareRadius + RESERVED_LANDMARK_RADIUS * c.profile.landmarkScale,
    ) &&
    squares.every((square) => Math.hypot(x - square.x, y - square.y) > gap + squareRadius + square.radius) &&
    // la vieille enceinte au milieu d'une ville qui a débordé
    paths.every((path) => path.t !== 'rempart' || distToPolyline(x, y, path.pts) > squareRadius + WALL_CLEARANCE)
  );
}

/** Où le château et le temple se poseront, s'il y en a : les places leur laissent ces endroits. */
function findReservedSpots(c: CityGen): number[][] {
  const { centerX, centerY, profile, sides, wallRadius } = c,
    spotToward = (angle: number, share: number) => [
      centerX + Math.cos(angle) * wallRadius(angle) * share,
      centerY + Math.sin(angle) * wallRadius(angle) * share,
    ],
    spots = [];
  if (profile.hasCastle) spots.push(spotToward(sides.castle, castleDistanceShare(c)));
  if (profile.hasTemple) spots.push(spotToward(sides.temple, TEMPLE_DISTANCE_SHARE));
  return spots;
}

/** Pave les cases d'une place au contour irrégulier : dalles pour les grandes, dalles ou terre battue pour les petites. */
function paveSquare(c: CityGen, square: CitySquare) {
  const { W, H, cityMap, rand, squareCells } = c;
  const cornerCount = SQUARE_MIN_CORNERS + Math.floor(rand() * SQUARE_EXTRA_CORNERS),
    turn = rand() * TAU,
    corners = [];
  for (let i = 0; i < cornerCount; i++) {
    const a = turn + (i * TAU) / cornerCount,
      d = square.radius * (1 - SQUARE_IRREGULARITY / 2 + rand() * SQUARE_IRREGULARITY);
    corners.push([square.x + Math.cos(a) * d, square.y + Math.sin(a) * d]);
  }
  const paving = square.kind === 'small' && rand() < 0.5 ? 'd' : 'q';
  const cellSize = appState.cellSize,
    reach = Math.ceil((square.radius * 1.3) / cellSize);
  const column0 = Math.floor(square.x / cellSize),
    row0 = Math.floor(square.y / cellSize);
  for (let row = row0 - reach; row <= row0 + reach; row++)
    for (let column = column0 - reach; column <= column0 + reach; column++) {
      if (column < 0 || row < 0 || column >= W || row >= H) continue;
      if (!isInsidePolygon((column + 0.5) * cellSize, (row + 0.5) * cellSize, corners)) continue;
      cityMap.cells[row * W + column] = paving;
      squareCells.add(row * W + column);
    }
}

/** Le point est-il dans le polygone ? (on compte les côtés croisés par une demi-droite horizontale) */
function isInsidePolygon(x: number, y: number, corners: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [xi, yi] = corners[i],
      [xj, yj] = corners[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Aménagement d'une place : étals et décor pour une grande place, une statue sur le parvis, le décor seul sinon. */
function furnishSquare(c: CityGen, square: CitySquare) {
  const { x, y } = square;
  if (square.kind === 'parvis') {
    c.addItem('statue', x, y, 0, 0.9, 7);
    return;
  }
  const half = square.radius * SQUARE_USABLE_SHARE;
  furnishPlaza(c, { x, y, halfWidth: half, halfHeight: half }, square.kind === 'market');
}

/** Le parvis de l'église, s'il y en a un. */
export function findParvis(c: CityGen): CitySquare | undefined {
  return c.squares.find((square) => square.kind === 'parvis');
}

/** Positions autour d'une place, à une distance donnée de son centre (huit directions, en commençant au nord). */
export function pointsAroundSquare(square: CitySquare, distance: number): number[][] {
  const points = [];
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 8;
    points.push([round1(square.x + Math.cos(a) * distance), round1(square.y + Math.sin(a) * distance)]);
  }
  return points;
}
