/**
 * city-buildings-automation.service
 * Génération automatique de l'étape « Bâtiments » d'un plan de ville existant : les monuments, le port, les maisons,
 * les faubourgs, la campagne, puis les métiers. Refaire les maisons redonne des métiers s'il y en avait. Rien de ce qui est
 * posé à la main n'est changé.
 */
import { appState } from '../../core/state.js';
import {
  CITY_MARKS,
  type CityBuildingPart,
  isAutomaticMonument,
  STREET_PATHS,
} from '../../models/city-automation.model.js';
import { chooseCityFabric } from '../../models/city-block.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { toast } from '../../shared/toast.service.js';
import { buildFabric } from '../generators/city/city-houses.js';
import { mergeNewBuildings, startBuildingDraft } from './building-draft.js';
import { clearCountryside, sowCountryside } from './city-countryside.js';
import { buildAutomaticHarbor, clearHarbor, hasHandmadeQuay } from './city-harbor-automation.js';
import { placeMonuments } from './city-monuments.js';
import { closeShops, hasAutomaticTrade, openShops } from './city-shops.js';
import { buildSuburbs, clearSuburbs } from './city-suburbs.js';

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
  if (parts.includes('harbor')) changed = rebuildHarbor(cityMap) || changed;
  if (parts.includes('houses')) changed = buildHouses(cityMap) || changed;
  if (parts.includes('suburbs')) changed = rebuildSuburbs(cityMap) || changed;
  if (parts.includes('countryside'))
    changed = [clearCountryside(cityMap), sowCountryside(cityMap)].some(Boolean) || changed;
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
      harbor: () => clearHarbor(cityMap),
      houses: () => clearHouses(cityMap),
      suburbs: () => clearSuburbs(cityMap),
      countryside: () => clearCountryside(cityMap),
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

/** Remplace le port automatique par un autre. */
function rebuildHarbor(cityMap: MapData): boolean {
  if (hasHandmadeQuay(cityMap)) {
    toast('Votre quai tracé à la main est gardé : effacez-le pour bâtir un autre port');
    return false;
  }
  const cleared = clearHarbor(cityMap),
    built = buildAutomaticHarbor(cityMap);
  if (!built) toast("Pas de port : il faut de l'eau au bord de la ville, et de la place le long de la rive");
  return cleared || built;
}

/** Remplace les faubourgs automatiques par d'autres. */
function rebuildSuburbs(cityMap: MapData): boolean {
  const cleared = clearSuburbs(cityMap),
    built = buildSuburbs(cityMap);
  if (!built) toast('Pas de faubourg : il faut une grande rue qui sort de la ville, et de la place le long');
  return cleared || built;
}

/** Ôte les maisons automatiques et leurs sentes. Renvoie faux s'il n'y en avait pas. */
function clearHouses(cityMap: MapData): boolean {
  const pathCountBefore = cityMap.paths.length;
  cityMap.paths = cityMap.paths.filter((path) => path.auto !== CITY_MARKS.house);
  return removeItems(cityMap, isAutomaticHouse) || cityMap.paths.length < pathCountBefore;
}

/** Remplace les maisons automatiques par d'autres, séparées ou en îlots serrés selon le réglage. */
function buildHouses(cityMap: MapData): boolean {
  if (!cityMap.paths.some((path) => STREET_PATHS.includes(path.t))) {
    toast("Aucune rue : tracez-en à l'étape 2 pour y bâtir des maisons");
    return false;
  }
  const removed = clearHouses(cityMap),
    c = startBuildingDraft(cityMap, isAutomaticHouse);
  c.fabric = chooseCityFabric(toolOptions.cityFabric, c.rand);
  buildFabric(c);
  mergeNewBuildings(c, cityMap);
  return removed || c.items.length > 0;
}
