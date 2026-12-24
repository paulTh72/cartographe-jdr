/**
 * city-pond-plants
 * Génération d'une ville : éclaircit les plantes des rives de l'étang, une fois l'enceinte bâtie. L'étang est posé
 * avant le rempart, sans savoir où il passera : on ôte ensuite, sans nouveau tirage, les plantes qu'il recouvrirait
 * et les quenouilles trop serrées.
 */
import { distToPolyline } from '../../../core/utils/math.util.js';
import { WALL_PATHS } from '../../../models/city-automation.model.js';
import type { PlacedDecoration } from '../../../models/deco.model.js';
import type { MapData, MapPath } from '../../../models/map.model.js';

/** Quenouilles (valeur enregistrée dans les cartes). */
export const REEDS = 'roseaux';
/** Plantes de la rive d'un étang (valeurs enregistrées dans les cartes). */
const BANK_PLANTS = [REEDS, 'herbes'];
/** Écart entre deux touffes de quenouilles. Plus petit, elles forment une haie tout autour de l'eau. */
const REED_SPACING = 30;
/** Distance entre le milieu d'une plante et l'axe d'un mur : au-dessous, le mur ou une de ses tours la couvre. */
const WALL_CLEARANCE = 24;
/** Le milieu du dessin d'une plante est à cette hauteur au-dessus de son pied. */
const PLANT_MIDDLE_HEIGHT = 9;

/** Ôte les plantes de rive qu'une muraille du plan recouvrirait, même en partie. */
export function clearPlantsUnderWalls(cityMap: MapData, paths: MapPath[] = cityMap.paths) {
  const walls = paths.filter((path) => WALL_PATHS.includes(path.t));
  if (!walls.length) return;
  cityMap.deco = cityMap.deco?.filter(
    ([type, x, y]) =>
      !BANK_PLANTS.includes(type) ||
      walls.every((wall) => distToPolyline(x, y - PLANT_MIDDLE_HEIGHT, wall.pts) > WALL_CLEARANCE),
  );
}

/** Ne garde autour de l'étang que des touffes de quenouilles espacées, à l'écart des murailles. */
export function thinPondPlants(cityMap: MapData, paths: MapPath[]) {
  clearPlantsUnderWalls(cityMap, paths);
  const keptReeds: PlacedDecoration[] = [];
  cityMap.deco = cityMap.deco?.filter((plant) => {
    const [type, x, y] = plant;
    if (type !== REEDS) return true;
    if (keptReeds.some(([, keptX, keptY]) => Math.hypot(keptX - x, keptY - y) < REED_SPACING)) return false;
    keptReeds.push(plant);
    return true;
  });
}
