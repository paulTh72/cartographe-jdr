/**
 * city-suburbs
 * Les faubourgs automatiques d'une ville existante : ceux du générateur, le long des grandes rues à leur sortie de la
 * ville. Ils remplacent les champs et les arbres automatiques, et bâtissent autour de tout le reste.
 */
import { CITY_MARKS, STREET_PATHS } from '../../models/city-automation.model.js';
import { CLIFF } from '../../models/city-relief.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem, MapPath } from '../../models/map.model.js';
import { BEATEN_EARTH } from '../../models/terrain.model.js';
import { cutOutskirtPathsAtCliff } from '../generators/city/city-cliff-streets.js';
import type { CityGen } from '../generators/city/city-context.js';
import { nameFaubourgs } from '../generators/city/city-finishing.js';
import { buildFaubourgs } from '../generators/city/city-outskirts.js';
import { spreadNamesApart } from '../label-spacing.service.js';
import { matchStreetKinds } from './automatic-street-kinds.js';
import { startBuildingDraft } from './building-draft.js';
import { groundWithoutCrops, paintGround, restoreGround } from './painted-ground.js';
import { removeBuildingsInTheWay, removeBuildingsUnder } from './street-obstacles.js';

/** Essais pour qu'au moins un faubourg trouve sa place. */
const SUBURB_ATTEMPTS = 8;

/** Un élément d'un faubourg automatique ; un nom réécrit à la main n'en est plus un. */
const isInSuburb = (item: MapItem) => item.auto === CITY_MARKS.suburb && !item.hand;

/** Bâtit des faubourgs, autant que choisi dans le panneau s'il y a la place. Renvoie faux si aucun ne tient. */
export function buildSuburbs(cityMap: MapData): boolean {
  if (!cityMap.paths.some((path) => STREET_PATHS.includes(path.t))) return false;
  const c = startBuildingDraft(cityMap, (item) => item.auto === CITY_MARKS.countryside),
    pathCountBefore = c.paths.length;
  // le générateur peint le sol et le quartier : sur des copies
  Object.assign(c.cityMap, { cells: groundWithoutCrops(cityMap), dist: cityMap.dist.slice() });
  c.population = { ...c.population, forcesFaubourgs: true };
  leadMainStreetsOutward(c);
  // la taille est tirée au hasard : un faubourg trop grand pour la place peut tenir au tirage suivant
  for (let attempt = 0; attempt < SUBURB_ATTEMPTS && !c.faubourgs?.length; attempt++)
    buildFaubourgs(c, toolOptions.citySuburbCount);
  if (!c.faubourgs.length) return false;
  nameFaubourgs(c);
  for (const part of [...c.items, ...c.paths.slice(pathCountBefore)]) part.auto = CITY_MARKS.suburb;
  if (c.relief?.kind === CLIFF) cutOutskirtPathsAtCliff(c, c.relief);
  mergeSuburbs(c, cityMap);
  return true;
}

/** Efface les faubourgs automatiques, et remet le sol d'avant. Renvoie faux s'il n'y en avait pas. */
export function clearSuburbs(cityMap: MapData): boolean {
  const isLane = (path: MapPath) => path.auto === CITY_MARKS.suburb,
    hadSuburbs = cityMap.objs.some(isInSuburb) || cityMap.paths.some(isLane);
  cityMap.objs = cityMap.objs.filter((item) => !isInSuburb(item));
  cityMap.paths = cityMap.paths.filter((path) => !isLane(path));
  return restoreGround(cityMap, 'terrainUnderFields', [BEATEN_EARTH]) || hadSuburbs;
}

/** Une rue tracée à la main peut venir du bord de la carte : le générateur suit les siennes en partant du centre. */
function leadMainStreetsOutward(c: CityGen) {
  const distance = ([x, y]: number[]) => Math.hypot(x - c.centerX, y - c.centerY);
  c.streets = c.streets.map((street, index) =>
    index < c.axes.length && distance(street.pts[0]) > distance(street.pts[street.pts.length - 1])
      ? { ...street, pts: street.pts.slice().reverse() }
      : street,
  );
}

/** Pose les faubourgs du brouillon sur la carte, et ôte les champs et les arbres automatiques qu'ils recouvrent. */
function mergeSuburbs(c: CityGen, cityMap: MapData) {
  const existingIds = new Set(cityMap.paths.map((path) => path.id)),
    lanes = c.paths.filter((path) => path.auto === CITY_MARKS.suburb && !existingIds.has(path.id)),
    names = new Set(c.items.filter((item) => item.t === 'text')),
    buildings = c.items.filter((item) => !names.has(item));
  paintGround(cityMap, 'terrainUnderFields', c.cityMap.cells, [BEATEN_EARTH]);
  removeBuildingsInTheWay(cityMap, lanes, new Set());
  removeBuildingsUnder(cityMap, buildings);
  matchStreetKinds(lanes, cityMap.paths);
  cityMap.paths.push(...lanes);
  cityMap.objs.push(...c.items);
  spreadNamesApart(cityMap, (item) => names.has(item));
}
