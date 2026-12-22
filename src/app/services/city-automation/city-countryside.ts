/**
 * city-countryside
 * La campagne automatique d'une ville existante : un moulin, des champs, des granges et des arbres hors les murs,
 * et quelques arbres dans la haute ville. Les champs ne recouvrent que l'herbe.
 */
import { CITY_MARKS } from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { CROPS } from '../../models/terrain.model.js';
import { addFieldsAndTrees, placeMill } from '../generators/city/city-outskirts.js';
import { startBuildingDraft } from './building-draft.js';
import { paintGround, restoreGround } from './painted-ground.js';

/** Nombre de champs essayés pour chaque quantité (1 à 5) ; une ville générée en entier en a 14. */
const FIELD_COUNTS = [5, 9, 14, 24, 40];

const isInCountryside = (item: MapItem) => item.auto === CITY_MARKS.countryside;

/** Sème les champs et plante les arbres. Renvoie faux si rien n'a trouvé de place. */
export function sowCountryside(cityMap: MapData): boolean {
  const c = startBuildingDraft(cityMap, isInCountryside);
  c.profile = { ...c.profile, fieldCount: FIELD_COUNTS[toolOptions.cityFieldAmount - 1] };
  if (!cityMap.objs.some((item) => item.t === 'moulin')) placeMill(c);
  addFieldsAndTrees(c);
  paintGround(cityMap, 'terrainUnderFields', c.cityMap.cells, CROPS);
  for (const item of c.items) item.auto = CITY_MARKS.countryside;
  cityMap.objs.push(...c.items);
  return c.items.length > 0;
}

/** Efface la campagne automatique, et remet l'herbe. Renvoie faux s'il n'y en avait pas. */
export function clearCountryside(cityMap: MapData): boolean {
  const hadItems = cityMap.objs.some(isInCountryside);
  cityMap.objs = cityMap.objs.filter((item) => !isInCountryside(item));
  return restoreGround(cityMap, 'terrainUnderFields', CROPS) || hadItems;
}
