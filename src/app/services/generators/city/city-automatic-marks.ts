/**
 * city-automatic-marks
 * Génération d'une ville : marque ce que le générateur a posé, pour que les boutons « Faire automatiquement »
 * puissent le remplacer sans toucher à ce qui est ajouté à la main ensuite. Aucun tirage au hasard.
 * Étapes : marquer le port, les faubourgs et la campagne quand on les pose, puis les autres éléments et tracés (avant
 * de retourner le plan), et retenir à la fin le sol des places, des faubourgs et des champs, et le centre.
 */
import {
  CITY_MARKS,
  NO_FIELD,
  NO_SQUARE,
  STREET_PATHS,
  WALL_ITEMS,
  WALL_PATHS,
} from '../../../models/city-automation.model.js';
import type { MapItem } from '../../../models/map.model.js';
import { BEATEN_EARTH, CROPS, isSquarePaving, WATER_AND_SAND } from '../../../models/terrain.model.js';
import { findPavedAreas } from '../../city-automation/city-surroundings.js';
import type { CityGen } from './city-context.js';
import { findPavedCells } from './city-square-streets.js';

/** Sol remis à la place d'un pavage effacé : l'herbe (voir CITY_TERRAINS). */
const GRASS = 'g';

/** La pièce du milieu est au centre de la place, à l'arrondi près. */
const CENTERPIECE_TOLERANCE = 0.1;

/** Fait ces étapes, et donne cette marque à tout ce qu'elles posent. */
export function buildMarkedPart(c: CityGen, mark: string, ...steps: ((c: CityGen) => void)[]) {
  const itemCountBefore = c.items.length,
    pathCountBefore = c.paths.length;
  for (const step of steps) step(c);
  for (const item of c.items.slice(itemCountBefore)) item.auto = mark;
  for (const path of c.paths.slice(pathCountBefore)) path.auto = mark;
}

/** Marques posées avant `markGeneratedParts`, qui les garde. */
const EARLY_MARKS: MapItem['auto'][] = [CITY_MARKS.house, CITY_MARKS.harbor, CITY_MARKS.suburb, CITY_MARKS.countryside];

/** Marque les rues, l'enceinte, les ponts, l'aménagement des places et les bâtiments. Les textes le sont déjà. */
export function markGeneratedParts(c: CityGen) {
  const pavedCells = findPavedCells(c),
    { plaza } = c,
    mainStreetPoints = new Set(c.streets.slice(0, c.axes.length).map((street) => street.pts));
  for (const path of c.paths) {
    if (EARLY_MARKS.includes(path.auto)) continue;
    if (WALL_PATHS.includes(path.t)) path.auto = CITY_MARKS.wall;
    else if (path.t === 'riviere') path.auto = CITY_MARKS.water;
    else if (STREET_PATHS.includes(path.t))
      path.auto = mainStreetPoints.has(path.pts) ? CITY_MARKS.mainStreet : CITY_MARKS.street;
  }
  for (const item of c.cityMap.objs)
    if (item.t !== 'text' && !EARLY_MARKS.includes(item.auto)) item.auto = markOfItem(c, item, pavedCells);
  // retenu par la pièce du milieu de la grande place, qui suit le plan quand il est tourné ou retourné
  c.plazaCenterpiece = c.items.find(
    (item) =>
      Math.abs(item.x - (plaza.x0 + plaza.x1) / 2) <= CENTERPIECE_TOLERANCE &&
      Math.abs(item.y - (plaza.y0 + plaza.y1) / 2) <= CENTERPIECE_TOLERANCE,
  );
}

/** La marque d'un élément, selon sa sorte et l'endroit où il est. */
function markOfItem(c: CityGen, item: MapItem, pavedCells: Set<number>): string {
  if (WALL_ITEMS.includes(item.t)) return CITY_MARKS.wall;
  if (item.t === 'pont') return CITY_MARKS.bridge;
  const cell = Math.floor(item.y / c.cityMap.cs) * c.W + Math.floor(item.x / c.cityMap.cs);
  return pavedCells.has(cell) ? CITY_MARKS.square : CITY_MARKS.building;
}

/**
 * Retient le centre de la ville, et les cases des places, des faubourgs, des champs et de l'eau, une fois le plan dans son sens
 * définitif : dessous, il y avait de l'herbe.
 */
export function rememberGroundAndCenter(c: CityGen) {
  const { cityMap } = c,
    cellOf = (item: MapItem) => Math.floor(item.y / cityMap.cs) * cityMap.w + Math.floor(item.x / cityMap.cs),
    furnishedCells = new Set(
      cityMap.objs.filter((item) => item.auto === CITY_MARKS.square && item.t !== 'text').map(cellOf),
    ),
    // une petite place peut être en terre battue, comme un faubourg : celle-ci a quelque chose de posé dessus
    beatenEarthSquares = findPavedAreas(cityMap.cells, cityMap.w, (soil) => soil === BEATEN_EARTH).filter((area) =>
      area.some((cell) => furnishedCells.has(cell)),
    ),
    squareCells = new Set(beatenEarthSquares.flat());
  cityMap.terrainUnderSquares = cityMap.cells.map((soil, cell) =>
    isSquarePaving(soil) || squareCells.has(cell) ? GRASS : NO_SQUARE,
  );
  cityMap.terrainUnderFields = cityMap.cells.map((soil, cell) =>
    CROPS.includes(soil) || (soil === BEATEN_EARTH && !squareCells.has(cell)) ? GRASS : NO_FIELD,
  );
  cityMap.terrainUnderWater = cityMap.cells.map((soil) => (WATER_AND_SAND.includes(soil) ? GRASS : NO_FIELD));
  if (c.plazaCenterpiece) c.cityMap.cityCenter = [c.plazaCenterpiece.x, c.plazaCenterpiece.y];
}
