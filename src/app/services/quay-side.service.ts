/**
 * quay-side.service
 * Met un quai dans le bon sens : son dessin (bordure, bittes, escalier) attend l'eau à droite quand on suit le tracé.
 */
import { appState } from '../core/state.js';
import { distToPolyline } from '../core/utils/math.util.js';
import type { MapData, MapPath } from '../models/map.model.js';
import { CITY_PATH_TYPES } from '../models/path.model.js';

/** Case d'eau d'un plan de ville (`isWater` ne connaît que les lettres de la carte du monde). */
const CITY_WATER = 'e';
/** On cherche l'eau à cette distance du milieu du quai, de chaque côté (en unités de dessin, épaisseur 1). */
const PROBE_DISTANCE = 18;

/** Y a-t-il de l'eau ici : case d'eau, ou lit d'une rivière ? */
function hasWaterAt(map: MapData, x: number, y: number): boolean {
  const column = Math.floor(x / appState.cellSize),
    row = Math.floor(y / appState.cellSize),
    isInMap = column >= 0 && row >= 0 && column < map.w && row < map.h;
  if (isInMap && map.cells[row * map.w + column] === CITY_WATER) return true;
  return map.paths.some(
    (path) => path.t === 'riviere' && distToPolyline(x, y, path.pts) < CITY_PATH_TYPES.riviere.hw * (path.w || 1),
  );
}

/** Retourne le tracé du quai si l'eau est à sa gauche ; ne fait rien si elle est à droite, ou introuvable. */
export function turnQuayTowardWater(quay: MapPath, map: MapData) {
  const reach = PROBE_DISTANCE * (quay.w || 1);
  let waterOnRight = 0;
  for (let i = 1; i < quay.pts.length; i++) {
    const [startX, startY] = quay.pts[i - 1],
      [endX, endY] = quay.pts[i],
      length = Math.hypot(endX - startX, endY - startY) || 1,
      rightX = (-(endY - startY) / length) * reach,
      rightY = ((endX - startX) / length) * reach,
      middleX = (startX + endX) / 2,
      middleY = (startY + endY) / 2;
    if (hasWaterAt(map, middleX + rightX, middleY + rightY)) waterOnRight++;
    if (hasWaterAt(map, middleX - rightX, middleY - rightY)) waterOnRight--;
  }
  if (waterOnRight < 0) quay.pts.reverse();
}
