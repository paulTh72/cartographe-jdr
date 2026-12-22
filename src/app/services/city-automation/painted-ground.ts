/**
 * painted-ground
 * Le sol que peignent l'eau, les faubourgs et les champs automatiques d'un plan de ville : il est posé sur l'herbe,
 * jamais sur un sol ou un quartier peint à la main, et ce qu'il recouvre est retenu dans la carte pour le remettre.
 */
import { NO_DISTRICT, NO_FIELD } from '../../models/city-automation.model.js';
import type { MapData } from '../../models/map.model.js';
import { BEATEN_EARTH, CROPS } from '../../models/terrain.model.js';

/** Champ de la carte où l'on retient le sol recouvert : par l'eau, ou par les champs et les faubourgs. */
type GroundMemory = 'terrainUnderWater' | 'terrainUnderFields';

/** Le seul sol que la génération a le droit de recouvrir (voir CITY_TERRAINS). */
const GRASS = 'g';
/** Quartier peint sous un faubourg : populaire. */
const SUBURB_DISTRICT = '4';

/** La case porte-t-elle un champ automatique, pas repeint depuis ? */
const isAutomaticCrop = ({ cells, terrainUnderFields }: MapData, cell: number) =>
  !!terrainUnderFields && terrainUnderFields[cell] !== NO_FIELD && CROPS.includes(cells[cell]);

/** Les sols de la carte sans ses champs automatiques : un faubourg peut les prendre. */
export const groundWithoutCrops = (cityMap: MapData): string[] =>
  cityMap.cells.map((soil, cell) => (isAutomaticCrop(cityMap, cell) ? cityMap.terrainUnderFields[cell] : soil));

/** Pose sur la carte les cases de ces sols que le brouillon a peintes, et retient ce qu'il y avait dessous. */
export function paintGround(cityMap: MapData, memory: GroundMemory, draftCells: string[], soils: string[]) {
  const before = groundWithoutCrops(cityMap),
    remembered = cityMap[memory] || cityMap.cells.map(() => NO_FIELD);
  draftCells.forEach((soil, cell) => {
    if (!soils.includes(soil) || before[cell] !== GRASS || cityMap.dist[cell] !== NO_DISTRICT) return;
    remembered[cell] = GRASS;
    cityMap.cells[cell] = soil;
    if (soil === BEATEN_EARTH) cityMap.dist[cell] = SUBURB_DISTRICT;
  });
  cityMap[memory] = remembered;
}

/** Remet ce qu'il y avait sous ces sols automatiques, sauf là où l'on a repeint depuis. Renvoie vrai si une case a changé. */
export function restoreGround(cityMap: MapData, memory: GroundMemory, soils: string[]): boolean {
  const { cells, dist } = cityMap,
    remembered = cityMap[memory];
  if (!remembered) return false;
  let hasChanged = false;
  remembered.forEach((soilBefore, cell) => {
    if (soilBefore === NO_FIELD || !soils.includes(cells[cell])) return;
    if (cells[cell] === BEATEN_EARTH && dist[cell] === SUBURB_DISTRICT) dist[cell] = NO_DISTRICT;
    cells[cell] = soilBefore;
    remembered[cell] = NO_FIELD;
    hasChanged = true;
  });
  return hasChanged;
}
