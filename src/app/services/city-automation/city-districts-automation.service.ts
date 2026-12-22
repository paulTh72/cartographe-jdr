/**
 * city-districts-automation.service
 * Génération automatique de l'étape « Quartiers » d'un plan de ville existant : les quartiers, puis leurs noms.
 *
 * Étapes : effacer les quartiers automatiques, lire la ville (contour, monuments, eau, quartiers peints à la main),
 * répartir les quartiers (district-plan), les peindre là où rien n'est peint à la main, puis les nommer (district-names).
 */
import { appState } from '../../core/state.js';
import { type CityDistrictPart, NO_DISTRICT } from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData } from '../../models/map.model.js';
import { isSquarePaving } from '../../models/terrain.model.js';
import { toast } from '../../shared/toast.service.js';
import type { CityGen } from '../generators/city/city-context.js';
import { chooseMainAxes } from '../generators/city/city-streets.js';
import { copyMapIntoDraft, startCityDraft } from './city-draft.js';
import { shapeCity } from './city-outline.js';
import { isAutomaticName, nameDistricts } from './district-names.js';
import { chooseDistrictPlan, meanAngle, plannedDistrictAt } from './district-plan.js';

/** Lettre enregistrée de l'eau (voir CITY_TERRAINS). */
const WATER = 'e';
/** Un quartier s'arrête à cette distance du mur. */
const WALL_MARGIN = 6;
/** Sous ce nombre de cases peintes à la main, une couleur est une retouche, pas un quartier. */
const SMALLEST_HANDMADE_DISTRICT = 12;

/** Génère ces parties sur la carte ouverte. Renvoie faux si rien n'a changé. */
export function generateDistrictParts(parts: CityDistrictPart[]): boolean {
  const cityMap: MapData = appState.currentMap,
    hadNames = cityMap.objs.some(isAutomaticName);
  if (parts.includes('districts')) {
    clearDistricts(cityMap);
    paintAutomaticDistricts(cityMap);
  }
  if (!parts.includes('names') && !hadNames) return true;
  clearNames(cityMap);
  const nameCount = nameDistricts(cityMap);
  if (nameCount || parts.includes('districts')) return true;
  toast('Aucun quartier à nommer : créez ou peignez-en d’abord');
  return hadNames;
}

/** Efface ces parties automatiques de la carte ouverte. Renvoie faux s'il n'y avait rien à effacer. */
export function clearDistrictParts(parts: CityDistrictPart[]): boolean {
  const cityMap: MapData = appState.currentMap,
    clearedDistricts = parts.includes('districts') && clearDistricts(cityMap),
    // un nom sans son quartier ne voudrait plus rien dire
    clearedNames = clearNames(cityMap);
  if (!clearedDistricts && !clearedNames) toast("Rien d'automatique à effacer ici");
  return clearedDistricts || clearedNames;
}

/** Ôte la couleur des cases restées telles que la génération les a peintes. Renvoie faux s'il n'y en avait pas. */
function clearDistricts(cityMap: MapData): boolean {
  const { automaticDistricts } = cityMap;
  if (!automaticDistricts) return false;
  delete cityMap.automaticDistricts;
  let cleared = false;
  cityMap.dist = cityMap.dist.map((code, cell) => {
    if (code === NO_DISTRICT || code !== automaticDistricts[cell]) return code;
    cleared = true;
    return NO_DISTRICT;
  });
  return cleared;
}

/** Ôte les noms automatiques. Renvoie faux s'il n'y en avait pas. */
function clearNames(cityMap: MapData): boolean {
  const countBefore = cityMap.objs.length;
  cityMap.objs = cityMap.objs.filter((item) => !isAutomaticName(item));
  return cityMap.objs.length < countBefore;
}

/** Répartit et peint les quartiers, sur les cases de la ville que rien n'occupe : ni couleur, ni place, ni eau. */
function paintAutomaticDistricts(cityMap: MapData) {
  const c = readCity(cityMap),
    cellCenters = cityMap.cells.map((_, cell) => [
      ((cell % cityMap.w) + 0.5) * cityMap.cs,
      (Math.floor(cell / cityMap.w) + 0.5) * cityMap.cs,
    ]),
    isInCity = cellCenters.map(([x, y]) => c.insideWalls(x, y, WALL_MARGIN)),
    plan = chooseDistrictPlan(
      c,
      cityMap,
      toolOptions.cityDistrictCount,
      findHandmadeDistricts(c, cityMap, cellCenters, isInCity),
    );
  cityMap.automaticDistricts = cityMap.cells.map((soil, cell) => {
    if (!isInCity[cell] || cityMap.dist[cell] !== NO_DISTRICT) return NO_DISTRICT;
    // les places restent sans quartier : leurs dalles se voient mieux
    if (soil === WATER || isSquarePaving(soil) || c.squareCells.has(cell)) return NO_DISTRICT;
    return plannedDistrictAt(c, plan, cellCenters[cell][0], cellCenters[cell][1]) ?? NO_DISTRICT;
  });
  cityMap.dist = cityMap.dist.map((code, cell) => (code === NO_DISTRICT ? cityMap.automaticDistricts[cell] : code));
}

/** Lit le contour, les rues et les places de la ville, sans rien changer à la carte. */
function readCity(cityMap: MapData): CityGen {
  const draft = startCityDraft(cityMap);
  copyMapIntoDraft(draft, cityMap);
  if (!draft.c.axes.length) chooseMainAxes(draft.c);
  shapeCity(draft, false);
  return draft.c;
}

/** Les quartiers peints à la main dans la ville, et leur direction vue du centre. */
function findHandmadeDistricts(c: CityGen, cityMap: MapData, cellCenters: number[][], isInCity: boolean[]) {
  const anglesByCode = new Map<string, number[]>();
  cityMap.dist.forEach((code, cell) => {
    if (code === NO_DISTRICT || !isInCity[cell]) return;
    const [x, y] = cellCenters[cell];
    anglesByCode.set(code, [...(anglesByCode.get(code) || []), c.angleFromCenter(x, y)]);
  });
  return [...anglesByCode]
    .filter(([, angles]) => angles.length >= SMALLEST_HANDMADE_DISTRICT)
    .map(([code, angles]) => ({ code, angle: meanAngle(angles) }));
}
