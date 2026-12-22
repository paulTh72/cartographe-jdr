/**
 * street-obstacles
 * Ce que les rues et les remparts automatiques rencontrent : ils s'interrompent devant un bâtiment à garder et au bord
 * d'un lac, et ôtent de leur chemin les maisons et les arbres automatiques.
 */
import { densify, distToPolyline, newUniqueId } from '../../core/utils/math.util.js';
import { CITY_MARKS, isReplaceable } from '../../models/city-automation.model.js';
import type { MapData, MapItem, MapPath } from '../../models/map.model.js';
import { CITY_PATH_TYPES } from '../../models/path.model.js';
import {
  buildingRectanglesOf,
  distanceToRectangle,
  rectanglesTouch,
  rectanglesTouchPaths,
} from '../generators/city/city-building-footprints.js';
import { type CityDraft, groundRadiusOf } from './city-draft.js';

/** Écart gardé entre un bâtiment et le bord d'une rue ou d'un mur. */
const BUILDING_GAP = 1;
/** Écart entre les points testés le long d'un tracé. */
const TEST_STEP = 4;
/** Une rue s'arrête à cette distance du bord d'un lac. */
const LAKE_STOP_DISTANCE = 8;
/** Un arbre ou un puits peut mordre sur le bord d'une rue de cette part de son rayon. */
const ROUND_ITEM_SHARE = 0.7;
/** Un morceau de rue plus court ne sert à rien. */
const SHORTEST_PIECE_POINTS = 5;

const halfWidthOf = (path: MapPath) => (CITY_PATH_TYPES[path.t]?.hw || 0) * (path.w || 1);

/** Distance d'un point au dessin d'un élément (ses rectangles pour un bâtiment, son cercle sinon). */
function distanceToItem(item: MapItem, x: number, y: number): number {
  const rectangles = buildingRectanglesOf(item);
  if (!rectangles) return Math.hypot(x - item.x, y - item.y) - groundRadiusOf(item) * ROUND_ITEM_SHARE;
  return Math.min(...rectangles.map((rectangle) => distanceToRectangle(rectangle, x, y)));
}

/** Les morceaux d'un tracé où l'on peut passer. Un tracé que rien ne gêne revient tel quel. */
export function piecesClearOfObstacles(
  draft: Pick<CityDraft, 'keptBuildings' | 'lakeDistance'>,
  path: MapPath,
): MapPath[] {
  const margin = halfWidthOf(path) + BUILDING_GAP,
    nearbyBuildings = draft.keptBuildings.filter(
      (item) => distToPolyline(item.x, item.y, path.pts) < margin + 2 * groundRadiusOf(item) + TEST_STEP,
    ),
    isInLake = ([x, y]: number[]) => draft.lakeDistance(x, y) < LAKE_STOP_DISTANCE,
    isBlocked = ([x, y]: number[]) =>
      isInLake([x, y]) || nearbyBuildings.some((item) => distanceToItem(item, x, y) < margin);
  const line = densify(path.pts, TEST_STEP),
    // une grande rue part du centre : elle s'arrête au premier lac au lieu de reprendre sur l'autre rive
    lakeStart = path.auto === CITY_MARKS.mainStreet ? line.findIndex(isInLake) : -1,
    points = lakeStart < 0 ? line : line.slice(0, lakeStart + 1);
  if (!points.some(isBlocked)) return [path];
  const pieces: number[][][] = [[]];
  for (const point of points) {
    if (isBlocked(point)) pieces.push([]);
    else pieces[pieces.length - 1].push(point);
  }
  return pieces
    .filter((piece) => piece.length >= SHORTEST_PIECE_POINTS)
    .map((pts, index) => ({ ...path, id: index ? newUniqueId() : path.id, pts }));
}

/** Ôte les maisons, arbres… automatiques qui sont sur les nouveaux tracés ou sur les cases des nouvelles places. */
export function removeBuildingsInTheWay(cityMap: MapData, newPaths: MapPath[], newSquareCells: Set<number>) {
  const isOnSquare = (x: number, y: number) =>
    newSquareCells.has(Math.floor(y / cityMap.cs) * cityMap.w + Math.floor(x / cityMap.cs));
  const isInTheWay = (item: MapItem) => {
    const radius = groundRadiusOf(item) * ROUND_ITEM_SHARE,
      around = [
        [0, 0],
        [radius, 0],
        [-radius, 0],
        [0, radius],
        [0, -radius],
      ];
    if (around.some(([dx, dy]) => isOnSquare(item.x + dx, item.y + dy))) return true;
    const rectangles = buildingRectanglesOf(item);
    return rectangles
      ? rectanglesTouchPaths(rectangles, newPaths, halfWidthOf, 0)
      : newPaths.some((path) => distToPolyline(item.x, item.y, path.pts) < halfWidthOf(path) + radius);
  };
  cityMap.objs = cityMap.objs.filter((item) => !isReplaceable(item) || !isInTheWay(item));
}

/** Ôte les maisons et les arbres automatiques qui sont à la place des nouveaux monuments. */
export function removeBuildingsUnder(cityMap: MapData, monuments: MapItem[]) {
  const isUnder = (item: MapItem, monument: MapItem) => {
    const rectangles = buildingRectanglesOf(item),
      monumentRectangles = buildingRectanglesOf(monument);
    if (rectangles && monumentRectangles)
      return rectangles.some((one) => monumentRectangles.some((other) => rectanglesTouch(one, other, BUILDING_GAP)));
    return rectangles
      ? distanceToItem(item, monument.x, monument.y) < groundRadiusOf(monument) * ROUND_ITEM_SHARE
      : distanceToItem(monument, item.x, item.y) < groundRadiusOf(item) * ROUND_ITEM_SHARE;
  };
  cityMap.objs = cityMap.objs.filter(
    (item) => !isReplaceable(item) || !monuments.some((monument) => isUnder(item, monument)),
  );
}
