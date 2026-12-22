/**
 * city-harbor-automation
 * Le port automatique d'une ville existante : le quai suit la vraie rive de la carte (city-harbor-spot), puis le
 * générateur y bâtit ses pontons, ses bateaux et ses entrepôts, avec la matière choisie pour l'outil Quai.
 */
import { CITY_MARKS, isReplaceable } from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem, MapPath } from '../../models/map.model.js';
import { QUAY_PATH_TYPES } from '../../models/quay.model.js';
import type { CityGen } from '../generators/city/city-context.js';
import { addBoatsAndCrates, furnishHarbor } from '../generators/city/city-harbor.js';
import { joinPiersToQuays } from '../generators/city/city-quay-kinds.js';
import { startBuildingDraft } from './building-draft.js';
import { findHarborSite, readSmoothShoreDistance } from './city-harbor-spot.js';
import { removeBuildingsInTheWay, removeBuildingsUnder } from './street-obstacles.js';

/** Un quai ou une jetée tracés à la main : la ville a déjà son port. */
export const hasHandmadeQuay = (cityMap: MapData) =>
  cityMap.paths.some((path) => QUAY_PATH_TYPES.includes(path.t) && path.auto !== CITY_MARKS.harbor);

/** Bâtit un port de la taille choisie, ou plus petit s'il ne tient pas. Renvoie faux s'il n'y a pas de rive pour lui. */
export function buildAutomaticHarbor(cityMap: MapData): boolean {
  const c = startBuildingDraft(cityMap, isReplaceable),
    keptItems = cityMap.objs.filter((item) => item.t !== 'text' && !isReplaceable(item)),
    pathCountBefore = c.paths.length;
  c.shoreDistance = readSmoothShoreDistance(cityMap);
  const site = findHarborSite(c, toolOptions.cityHarborSize);
  if (!site) return false;
  // un bateau s'écarte des éléments de la carte : le générateur lit leur emprise dans le même ordre qu'eux
  c.items.push(...keptItems);
  furnishHarbor(c, site);
  // « lac » : des barques au mouillage là où l'eau est assez profonde, quelle que soit sa forme
  c.water = 'lac';
  addBoatsAndCrates(c);
  mergeHarbor(c, cityMap, { itemCountBefore: keptItems.length, pathCountBefore });
  return true;
}

/** Efface le port automatique. Renvoie faux s'il n'y en avait pas. */
export function clearHarbor(cityMap: MapData): boolean {
  const isHarborPart = (part: MapItem | MapPath) => part.auto === CITY_MARKS.harbor,
    hadHarbor = cityMap.objs.some(isHarborPart) || cityMap.paths.some(isHarborPart);
  cityMap.objs = cityMap.objs.filter((item) => !isHarborPart(item));
  cityMap.paths = cityMap.paths.filter((path) => !isHarborPart(path));
  return hadHarbor;
}

/** Pose sur la carte ce que le brouillon a de nouveau, et ôte les maisons et les arbres automatiques qui gênent. */
function mergeHarbor(c: CityGen, cityMap: MapData, before: { itemCountBefore: number; pathCountBefore: number }) {
  const items = c.items.slice(before.itemCountBefore),
    paths = c.paths.slice(before.pathCountBefore),
    quays = paths.filter((path) => path.t === 'quai'),
    piers = paths.filter((path) => path.t === 'ponton');
  for (const part of [...items, ...paths]) part.auto = CITY_MARKS.harbor;
  for (const path of paths) path.quayKind = toolOptions.quayKinds[path.t];
  joinPiersToQuays(cityMap, quays, piers);
  removeBuildingsInTheWay(cityMap, paths, new Set());
  removeBuildingsUnder(cityMap, items);
  cityMap.paths.push(...paths);
  cityMap.objs.push(...items);
}
