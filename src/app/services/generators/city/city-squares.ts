/**
 * city-squares
 * Génération d'une ville organique : les places en plus de la grande place du marché.
 *
 * Les places se posent aux carrefours des rues déjà tracées, loin de la grande place et les unes des autres :
 * d'abord le parvis de l'église (près du centre), puis les autres grandes places (place aux Herbes,
 * place du Change…), puis les petites places de quartier. Chacune a une forme irrégulière et son propre
 * aménagement : marché, statue, fontaine, puits ou arbre. Leur nombre dépend du type de lieu.
 *
 * La ville ronde garde sa seule place centrale.
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { round1, shuffle } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';
import { furnishPlaza } from './city-plaza.js';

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

/** Rayon d'une grande place, du parvis et d'une petite place, en cases. */
const LARGE_SQUARE_CELLS = 3;
const PARVIS_CELLS = 2.4;
const SMALL_SQUARE_CELLS = 1.9;
/** Distance minimale entre deux places, et entre une place et la grande place, en part du rayon de la ville. */
const SQUARE_SPACING = 0.32;
/** Le parvis est cherché à moins de cette distance du centre, en part du rayon de la ville. */
const PARVIS_MAX_DISTANCE = 0.65;
/** Nombre de sommets du contour d'une place (plus un tirage), et irrégularité de ce contour. */
const SQUARE_MIN_CORNERS = 5;
const SQUARE_EXTRA_CORNERS = 3;
const SQUARE_IRREGULARITY = 0.5;
/** Part du rayon d'une grande place où l'on pose ses étals et ses fontaines (le bord est irrégulier). */
const MARKET_SQUARE_USABLE_SHARE = 0.75;
/** Noms des grandes places en plus de celle du marché. */
const MARKET_SQUARE_NAMES = ['Place aux Herbes', 'Place du Change', 'Place aux Blés', 'Place des Drapiers'];

/** Parvis, grandes places et petites places aux carrefours, selon le type de lieu (ville organique seulement). */
export function addSquares(c: CityGen) {
  const { organic, profile } = c;
  c.squares = [];
  if (!organic) return;
  const spots = findCrossroads(c);
  if (profile.hasChurch && profile.hasChurchSquare) placeSquare(c, spots, 'parvis', PARVIS_MAX_DISTANCE);
  const marketNames = shuffle(MARKET_SQUARE_NAMES.slice());
  for (let i = 0; i < profile.largeSquareCount; i++)
    placeSquare(c, spots, 'market', 1, marketNames[i % marketNames.length]);
  for (let i = 0; i < profile.smallSquareCount; i++) placeSquare(c, spots, 'small', 1);
}

/** Carrefours de la ville : départs et arrivées des rues secondaires, et fourches des grandes routes, dans le désordre. */
function findCrossroads(c: CityGen): number[][] {
  const spots = c.streets.flatMap((street, index) =>
    index < c.axes.length ? [street.pts[0]] : [street.pts[0], street.pts[street.pts.length - 1]],
  );
  return shuffle(spots);
}

/** Pose une place de cette sorte au premier carrefour qui convient, à moins de `maxDistance` (part du rayon) du centre. */
function placeSquare(c: CityGen, spots: number[][], kind: CitySquareKind, maxDistance: number, name = '') {
  const { centerX, centerY, insideWalls, plaza, radius, shoreDistance, squares } = c;
  const squareRadius =
    appState.cellSize * (kind === 'small' ? SMALL_SQUARE_CELLS : kind === 'parvis' ? PARVIS_CELLS : LARGE_SQUARE_CELLS);
  const plazaX = (plaza.x0 + plaza.x1) / 2,
    plazaY = (plaza.y0 + plaza.y1) / 2,
    spacing = radius * SQUARE_SPACING;
  const spot = spots.find(
    ([x, y]) =>
      insideWalls(x, y, squareRadius + 16) &&
      shoreDistance(x, y) > squareRadius + 24 &&
      Math.hypot(x - centerX, y - centerY) < radius * maxDistance &&
      Math.hypot(x - plazaX, y - plazaY) > spacing + squareRadius &&
      squares.every((square) => Math.hypot(x - square.x, y - square.y) > spacing),
  );
  if (!spot) return;
  const square = { x: spot[0], y: spot[1], radius: squareRadius, kind, name };
  squares.push(square);
  paveSquare(c, square);
  furnishSquare(c, square);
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

/** Aménagement d'une place : marché, statue, ou pour une petite place un puits, une fontaine, un arbre ou une statue. */
function furnishSquare(c: CityGen, square: CitySquare) {
  const { addItem, rand } = c,
    { x, y } = square;
  if (square.kind === 'market') {
    const half = square.radius * MARKET_SQUARE_USABLE_SHARE;
    furnishPlaza(c, { x, y, halfWidth: half, halfHeight: half });
  } else if (square.kind === 'parvis') addItem('statue', x, y, 0, 0.9, 7);
  else {
    const choice = rand();
    if (choice < 0.35) addItem('puits', x, y, 0, 1, 7);
    else if (choice < 0.6) addItem('fontaine', x, y, 0, 0.9, 10);
    else if (choice < 0.85) addItem('arbre', x, y, rand() * TAU, 1.1, 9);
    else addItem('statue', x, y, 0, 0.9, 7);
  }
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
