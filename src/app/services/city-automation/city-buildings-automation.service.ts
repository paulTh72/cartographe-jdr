/**
 * city-buildings-automation.service
 * Génération automatique de l'étape « Bâtiments » d'un plan de ville existant : les monuments, les maisons, puis les
 * métiers. Refaire les maisons redonne des métiers s'il y en avait. Rien de ce qui est posé à la main n'est changé.
 */
import { appState } from '../../core/state.js';
import {
  CITY_MARKS,
  type CityBuildingPart,
  isAutomaticMonument,
  STREET_PATHS,
} from '../../models/city-automation.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { toast } from '../../shared/toast.service.js';
import { placeHouses } from '../generators/city/city-houses.js';
import { mergeNewBuildings, startBuildingDraft } from './building-draft.js';
import { placeMonuments } from './city-monuments.js';
import { closeShops, hasAutomaticTrade, openShops } from './city-shops.js';

/** Génère ces parties sur la carte ouverte. Renvoie faux si rien n'a changé. */
export function generateBuildingParts(parts: CityBuildingPart[]): boolean {
  const cityMap: MapData = appState.currentMap,
    hadShops = cityMap.objs.some(hasAutomaticTrade);
  let changed = false;
  if (parts.includes('monuments')) {
    changed = removeItems(cityMap, isAutomaticMonument);
    changed = placeMonuments(cityMap) > 0 || changed;
    if (!changed) toast('Aucun monument à placer : ils sont déjà là, ou décochés');
  }
  if (parts.includes('houses')) changed = buildHouses(cityMap) || changed;
  if (parts.includes('trades') || (parts.includes('houses') && hadShops)) {
    changed = closeShops(cityMap) || changed;
    const opened = openShops(cityMap);
    if (!opened && !changed) toast("Aucune maison automatique : bâtissez-les d'abord");
    changed = opened || changed;
  }
  return changed;
}

/** Efface ces parties automatiques de la carte ouverte. Renvoie faux s'il n'y avait rien à effacer. */
export function clearBuildingParts(parts: CityBuildingPart[]): boolean {
  const cityMap: MapData = appState.currentMap,
    clearPart: Record<CityBuildingPart, () => boolean> = {
      monuments: () => removeItems(cityMap, isAutomaticMonument),
      houses: () => removeItems(cityMap, isAutomaticHouse),
      trades: () => closeShops(cityMap),
    },
    cleared = parts.filter((part) => clearPart[part]());
  if (!cleared.length) toast("Rien d'automatique à effacer ici");
  return cleared.length > 0;
}

const isAutomaticHouse = (item: MapItem) => item.auto === CITY_MARKS.house;

/** Ôte de la carte les éléments choisis. Renvoie faux s'il n'y en avait pas. */
function removeItems(cityMap: MapData, isRemoved: (item: MapItem) => boolean): boolean {
  const countBefore = cityMap.objs.length;
  cityMap.objs = cityMap.objs.filter((item) => !isRemoved(item));
  return cityMap.objs.length < countBefore;
}

/** Remplace les maisons automatiques par d'autres, le long des rues et dans les îlots. */
function buildHouses(cityMap: MapData): boolean {
  if (!cityMap.paths.some((path) => STREET_PATHS.includes(path.t))) {
    toast("Aucune rue : tracez-en à l'étape 2 pour y bâtir des maisons");
    return false;
  }
  const removed = removeItems(cityMap, isAutomaticHouse),
    c = startBuildingDraft(cityMap, isAutomaticHouse);
  placeHouses(c);
  mergeNewBuildings(c, cityMap);
  return removed || c.items.length > 0;
}
