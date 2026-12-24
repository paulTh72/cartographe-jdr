/**
 * block-ground
 * Îlots d'une ville, étape 1 : le sol à bâtir. La ville est quadrillée finement ; une case est libre si elle est dans les
 * murs (ou au bord d'une grande route), hors de l'eau, des places, des rues et des bâtiments déjà posés.
 */
import { TAU } from '../../../../core/constants.js';
import { distToSegment, pointInPolygon } from '../../../../core/utils/math.util.js';
import { distanceToRectangle } from '../city-building-footprints.js';
import { halfWidthOfPath, isInBuildableArea } from '../city-buildings.js';
import type { CityGen } from '../city-context.js';

/** Côté d'une case, en unités de dessin : la moitié d'une ruelle entre deux îlots. */
export const GROUND_STEP = 2;
/** Écart gardé entre un îlot et le bord d'une rue, ou un autre bâtiment. */
const STREET_GAP = 1.5;
const BUILDING_GAP = 3;
/** Un élément rond (tour, arbre…) garde libre cette part de son rayon. */
const ROUND_ITEM_SHARE = 0.8;
/** Les îlots restent à cette distance de l'enceinte, ou de la limite d'une ville ouverte. */
const WALL_GAP = 13;
/** Distance gardée au bord de l'eau et des places. */
const EDGE_GAP = 3;
/** Hors des murs, on bâtit jusqu'à cette distance du bord d'une grande route (population normale). */
const ROADSIDE_DEPTH = 26;
/** Nombre de directions où le rayon de la ville est calculé d'avance : le calculer pour chaque case est lent. */
const DIRECTION_COUNT = 720;

/** Le quadrillage : 1 pour une case libre, 0 sinon, ligne par ligne. */
export interface BlockGround {
  free: Uint8Array;
  columns: number;
  rows: number;
  /** Coin du quadrillage sur la carte. */
  left: number;
  top: number;
}

/** Le sol où l'on peut bâtir des îlots. */
export function findBlockGround(c: CityGen): BlockGround {
  const ground = startGround(c),
    roadside = markRoadsides(c, ground);
  keepBuildableCells(c, ground, roadside);
  clearObstacles(c, ground);
  return ground;
}

/** Le sol libre d'un faubourg, dans ce cadre (gauche, haut, droite, bas) et là où `contains` le dit. */
export function findFaubourgGround(
  c: CityGen,
  frame: number[],
  contains: (x: number, y: number) => boolean,
): BlockGround {
  const ground = groundInFrame(c, frame);
  for (let cell = 0; cell < ground.free.length; cell++) {
    const [x, y] = cellCenter(ground, cell);
    if (contains(x, y) && isInBuildableArea(c, x, y, EDGE_GAP)) ground.free[cell] = 1;
  }
  clearObstacles(c, ground);
  return ground;
}

/** Retire du sol la place des tracés et des éléments déjà posés. */
function clearObstacles(c: CityGen, ground: BlockGround) {
  for (const path of c.paths) {
    if (path.t === 'riviere') continue;
    clearPath(ground, path);
  }
  c.footprints.forEach((_, i) => clearFootprint(c, ground, i));
}

/** Milieu d'une case sur la carte. */
export const cellCenter = ({ columns, left, top }: BlockGround, cell: number): [number, number] => [
  left + ((cell % columns) + 0.5) * GROUND_STEP,
  top + (Math.floor(cell / columns) + 0.5) * GROUND_STEP,
];

/** Quadrillage vide autour de la ville, faubourgs des grandes routes compris. */
function startGround(c: CityGen): BlockGround {
  const angles = Array.from({ length: DIRECTION_COUNT }, (_, i) => (i / DIRECTION_COUNT) * TAU),
    reach = Math.max(...angles.map((angle) => Math.max(c.wallRadius(angle), c.outerRadius(angle))));
  return groundInFrame(c, [c.centerX - reach, c.centerY - reach, c.centerX + reach, c.centerY + reach]);
}

/** Quadrillage vide sur ce cadre (gauche, haut, droite, bas), sans dépasser de la carte. */
function groundInFrame(c: CityGen, [frameLeft, frameTop, frameRight, frameBottom]: number[]): BlockGround {
  const left = Math.max(0, frameLeft),
    top = Math.max(0, frameTop),
    columns = Math.ceil((Math.min(c.widthPx, frameRight) - left) / GROUND_STEP),
    rows = Math.ceil((Math.min(c.heightPx, frameBottom) - top) / GROUND_STEP);
  return { free: new Uint8Array(columns * rows), columns, rows, left, top };
}

/** Les cases au bord des grandes routes. */
function markRoadsides(c: CityGen, ground: BlockGround): Uint8Array {
  const roadside = new Uint8Array(ground.free.length),
    depth = ROADSIDE_DEPTH * Math.min(1, c.population.outsideWallsHouseFactor);
  if (!depth) return roadside;
  for (const street of c.streets.slice(0, c.axes.length)) {
    const halfWidth = (c.STREET_HALF_WIDTH[street.t] || 0) * (street.w || 1);
    paintAlong(ground, roadside, street.pts, halfWidth + depth, 1);
  }
  return roadside;
}

/** Rayon de la ville dans toutes les directions, calculé d'avance et lu entre les deux directions voisines. */
function tabulateRadius(radiusAt: (angle: number) => number): (angle: number) => number {
  const radii = Array.from({ length: DIRECTION_COUNT + 1 }, (_, i) => radiusAt((i / DIRECTION_COUNT) * TAU));
  return (angle) => {
    const position = ((angle / TAU + 1) % 1) * DIRECTION_COUNT,
      before = Math.floor(position);
    return radii[before] + (radii[before + 1] - radii[before]) * (position - before);
  };
}

/** Libère les cases constructibles dans les murs, et au bord des grandes routes hors des murs. */
function keepBuildableCells(c: CityGen, ground: BlockGround, roadside: Uint8Array) {
  // l'enceinte va droit d'une tour à l'autre : elle coupe un peu les arrondis du contour de la ville
  const isWithinRampart = (x: number, y: number) => !(c.wallPts?.length > 2) || pointInPolygon(x, y, c.wallPts),
    wallRadius = tabulateRadius(c.wallRadius),
    outerRadius = tabulateRadius(c.outerRadius);
  for (let cell = 0; cell < ground.free.length; cell++) {
    const [x, y] = cellCenter(ground, cell),
      distance = Math.hypot(x - c.centerX, y - c.centerY),
      angle = Math.atan2(y - c.centerY, x - c.centerX),
      wall = wallRadius(angle),
      isInside = distance < wall - WALL_GAP && isWithinRampart(x, y),
      isAlongRoad = roadside[cell] && distance > wall + WALL_GAP && distance < outerRadius(angle);
    if ((isInside || isAlongRoad) && isInBuildableArea(c, x, y, EDGE_GAP)) ground.free[cell] = 1;
  }
}

/** Passe `visit` sur les cases d'un cadre de la carte. */
function visitCells(
  ground: BlockGround,
  [x0, y0, x1, y1]: number[],
  visit: (cell: number, x: number, y: number) => void,
) {
  const { columns, rows, left, top } = ground,
    firstColumn = Math.max(0, Math.floor((x0 - left) / GROUND_STEP)),
    lastColumn = Math.min(columns - 1, Math.floor((x1 - left) / GROUND_STEP)),
    firstRow = Math.max(0, Math.floor((y0 - top) / GROUND_STEP)),
    lastRow = Math.min(rows - 1, Math.floor((y1 - top) / GROUND_STEP));
  for (let row = firstRow; row <= lastRow; row++)
    for (let column = firstColumn; column <= lastColumn; column++) {
      const cell = row * columns + column;
      visit(cell, ...cellCenter(ground, cell));
    }
}

/** Retire du sol la place d'un tracé (rue, sente, rempart…). */
export function clearPath(ground: BlockGround, path: { t: string; pts: number[][]; w?: number }) {
  paintAlong(ground, ground.free, path.pts, halfWidthOfPath(path) + STREET_GAP, 0);
}

/** Écrit `mark` dans les cases à moins de `reach` d'un tracé. */
export function paintAlong(ground: BlockGround, cells: Uint8Array, points: number[][], reach: number, mark: number) {
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      frame = [Math.min(ax, bx) - reach, Math.min(ay, by) - reach, Math.max(ax, bx) + reach, Math.max(ay, by) + reach];
    visitCells(ground, frame, (cell, x, y) => {
      if (distToSegment(x, y, ax, ay, bx, by) < reach) cells[cell] = mark;
    });
  }
}

/** Retire du sol la place d'un élément déjà posé. */
function clearFootprint(c: CityGen, ground: BlockGround, index: number) {
  const [itemX, itemY, radius] = c.footprints[index],
    rectangles = c.footprintRectangles[index];
  if (!rectangles) {
    const reach = radius * ROUND_ITEM_SHARE + GROUND_STEP;
    visitCells(ground, [itemX - reach, itemY - reach, itemX + reach, itemY + reach], (cell, x, y) => {
      if (Math.hypot(x - itemX, y - itemY) < reach) ground.free[cell] = 0;
    });
    return;
  }
  for (const rectangle of rectangles) {
    const reach = Math.hypot(rectangle.halfWidth, rectangle.halfHeight) + BUILDING_GAP,
      frame = [rectangle.x - reach, rectangle.y - reach, rectangle.x + reach, rectangle.y + reach];
    visitCells(ground, frame, (cell, x, y) => {
      if (distanceToRectangle(rectangle, x, y) < BUILDING_GAP) ground.free[cell] = 0;
    });
  }
}
