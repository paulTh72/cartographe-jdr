/**
 * clear-street-parts
 * Efface une partie automatique de l'étape « Rues et rempart » : l'enceinte, les rues, les places ou les ponts.
 * Ce qui a été fait à la main reste en place.
 */
import { CITY_MARKS, type CityStreetPart, isStreetMark, NO_SQUARE } from '../../models/city-automation.model.js';
import type { MapData } from '../../models/map.model.js';
import { BEATEN_EARTH, isSquarePaving } from '../../models/terrain.model.js';
import { findPavedAreas } from './city-surroundings.js';

/** Une rue coupée au bord d'une place a son bout à moins de cette distance d'une de ses cases, en cases. */
const STREET_END_REACH = 1.3;

/** La carte a-t-elle cette partie, posée automatiquement ? */
export function hasAutomaticPart(cityMap: MapData, part: CityStreetPart): boolean {
  if (part === 'streets') return cityMap.paths.some(isStreetMark);
  if (part === 'squares') return !!cityMap.terrainUnderSquares?.some((soil) => soil !== NO_SQUARE);
  const mark = part === 'wall' ? CITY_MARKS.wall : CITY_MARKS.bridge;
  return cityMap.objs.some((item) => item.auto === mark) || cityMap.paths.some((path) => path.auto === mark);
}

/** Efface cette partie de la carte. Renvoie faux s'il n'y avait rien à effacer. */
export function clearAutomaticPart(cityMap: MapData, part: CityStreetPart): boolean {
  if (!hasAutomaticPart(cityMap, part)) return false;
  if (part === 'streets') cityMap.paths = cityMap.paths.filter((path) => !isStreetMark(path));
  else if (part === 'squares') clearSquares(cityMap);
  else {
    const mark = part === 'wall' ? CITY_MARKS.wall : CITY_MARKS.bridge;
    cityMap.objs = cityMap.objs.filter((item) => item.auto !== mark);
    cityMap.paths = cityMap.paths.filter((path) => path.auto !== mark);
  }
  return true;
}

/** Rend leur sol aux places automatiques, ôte ce qui y est posé, et raccorde les rues qui s'arrêtaient à leur bord. */
function clearSquares(cityMap: MapData) {
  const { terrainUnderSquares, cells, w } = cityMap;
  for (const area of findPavedAreas(terrainUnderSquares, w, (soil) => soil !== NO_SQUARE))
    joinStreetsAcross(cityMap, area);
  terrainUnderSquares.forEach((soil, cell) => {
    // une case repeinte à la main depuis (de l'eau, par exemple) garde son nouveau sol
    if (soil !== NO_SQUARE && (isSquarePaving(cells[cell]) || cells[cell] === BEATEN_EARTH)) cells[cell] = soil;
  });
  cityMap.objs = cityMap.objs.filter((item) => item.auto !== CITY_MARKS.square);
  delete cityMap.terrainUnderSquares;
}

/** Prolonge jusqu'au milieu de l'ancienne place les rues automatiques coupées à son bord : elles y font un carrefour. */
function joinStreetsAcross(cityMap: MapData, area: number[]) {
  const { cs, w } = cityMap,
    centers = area.map((cell) => [((cell % w) + 0.5) * cs, (Math.floor(cell / w) + 0.5) * cs]),
    middle = [0, 1].map((axis) => centers.reduce((sum, center) => sum + center[axis], 0) / centers.length),
    isAtEdge = ([endX, endY]: number[]) =>
      centers.some(([x, y]) => Math.hypot(endX - x, endY - y) < STREET_END_REACH * cs);
  // seules les rues se rejoignent : des ruelles en plus feraient un éventail au milieu du carrefour
  for (const path of cityMap.paths.filter((street) => isStreetMark(street) && street.t === 'rue')) {
    if (isAtEdge(path.pts[0])) path.pts.unshift(middle.slice());
    if (isAtEdge(path.pts[path.pts.length - 1])) path.pts.push(middle.slice());
  }
}
