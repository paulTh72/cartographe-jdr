/**
 * building-draft
 * Prépare le brouillon où l'on pose des bâtiments : la ville telle qu'elle est (rues, murs, eau, quartiers peints),
 * et l'emprise de tout ce qui reste en place, pour que le générateur de villes bâtisse autour.
 */
import { CITY_MARKS, FOOTPATH, NO_DISTRICT, STREET_PATHS } from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { buildingRectanglesOf } from '../generators/city/city-building-footprints.js';
import { definePlacementRules } from '../generators/city/city-buildings.js';
import type { CityGen } from '../generators/city/city-context.js';
import { POPULATION_CHOICES, POPULATION_SETTINGS } from '../generators/city/city-population.js';
import { groundRadiusOf } from './city-draft.js';
import { readCity } from './city-outline.js';

/** Hors des murs, les maisons bordent les grandes rues jusqu'à cette part du rayon en plus (population normale). */
const ROADSIDE_SPRAWL = 0.2;
/** Rayon d'une ville de taille moyenne, en unités de dessin : une ville plus grande a plus d'essais de maisons. */
const MIDDLE_CITY_RADIUS = 285;

/** Le brouillon de la ville. `isIgnored` désigne les éléments qu'on va refaire ou qu'on peut remplacer. */
export function startBuildingDraft(cityMap: MapData, isIgnored: (item: MapItem) => boolean): CityGen {
  const { c, tracedWallRadius } = readCity(cityMap);
  c.population = POPULATION_SETTINGS[POPULATION_CHOICES[toolOptions.cityPopulationLevel - 1][0]];
  c.profile = {
    ...c.profile,
    houseFillAttempts: Math.round(c.profile.houseFillAttempts * (c.radius / MIDDLE_CITY_RADIUS)),
  };
  if (tracedWallRadius)
    c.outerRadius = (angle) => tracedWallRadius(angle) * (1 + ROADSIDE_SPRAWL * c.population.roadsideSprawlFactor);
  c.paths.push(...cityMap.paths.filter((path) => !STREET_PATHS.includes(path.t) || path.auto === CITY_MARKS.suburb));
  // une sente tracée à la main se borde de maisons, comme une rue
  for (const { t, pts, w } of c.paths) if (t === FOOTPATH) c.streets.push({ t, pts, w: w || 1 });
  definePlacementRules(c);
  c.districtAt = (x, y) =>
    cityMap.dist[Math.floor(y / cityMap.cs) * cityMap.w + Math.floor(x / cityMap.cs)] ?? NO_DISTRICT;
  for (const item of cityMap.objs) {
    if (item.t === 'text' || isIgnored(item)) continue;
    c.footprints.push([item.x, item.y, groundRadiusOf(item)]);
    c.footprintRectangles.push(buildingRectanglesOf(item));
  }
  return c;
}

/** Marque les bâtiments que le brouillon vient de poser, et les met sur la carte avec les sentes qui y mènent. */
export function mergeNewBuildings(c: CityGen, cityMap: MapData) {
  for (const item of c.items) item.auto ??= CITY_MARKS.building;
  cityMap.objs.push(...c.items);
  cityMap.paths.push(...c.paths.filter((path) => path.auto === CITY_MARKS.house && !cityMap.paths.includes(path)));
}
