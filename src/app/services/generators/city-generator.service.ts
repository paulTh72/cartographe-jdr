/**
 * city-generator.service
 * Génération procédurale d'une ville.
 *
 * La ville se construit en étapes, dans cet ordre (chacune dans city/) :
 * l'eau, les grandes rues, le relief (colline, pente, falaise, ravin ou plat), le contour et le rempart,
 * le ravin, les rues (coupées au bord de la falaise), les monuments, l'enceinte ouverte le long du ravin,
 * le port, les maisons ou les îlots serrés, les faubourgs, la campagne, la fin du relief (ponts, escaliers), puis les quartiers et les noms.
 * Enfin le plan est retourné, ou tourné pour que l'eau soit du même côté que sur la carte du monde,
 * les maisons reçoivent leurs métiers, puis le port sa matière, pierre ou bois (derniers tirages, pour ne déplacer
 * aucune maison),
 * et les noms écrits s'écartent des lieux nommés et des autres noms (label-spacing, sans tirage).
 *
 * L'ordre compte : chaque étape tire des nombres au hasard, et changer l'ordre
 * changerait toutes les villes générées (le test « npm run test:rendu » le vérifie).
 */
import { appState } from '../../core/state.js';
import { CITY_MARKS } from '../../models/city-automation.model.js';
import type { MapData } from '../../models/map.model.js';
import { chooseCityBasics, startCityMap, type CityGen, type CityOptions } from './city/city-context.js';
import { addPond, layOutWater } from './city/city-water.js';
import { buildRamparts, chooseMainAxes, shapeOutline, traceStreets } from './city/city-streets.js';
import { definePlacementRules, placeGatesAndTowers, placeLandmarks } from './city/city-buildings.js';
import { buildFabric } from './city/city-houses.js';
import { addBoatsAndCrates, addBridges, buildHarbor } from './city/city-harbor.js';
import { addFieldsAndTrees, buildFaubourgs, placeMill } from './city/city-outskirts.js';
import { buildMarkedPart, markGeneratedParts, rememberGroundAndCenter } from './city/city-automatic-marks.js';
import { thinPondPlants } from './city/city-pond-plants.js';
import { addLabels, maybeMirror, paintDistricts } from './city/city-finishing.js';
import { rememberGeneratedDecor } from '../pirate-city-decor.service.js';
import { spreadNamesApart } from '../label-spacing.service.js';
import { prepareTurn, turnTowardWater } from './city/city-orientation.js';
import { addSquares } from './city/city-squares.js';
import { assignTrades } from './city/city-trades.js';
import { chooseQuayKind } from './city/city-quay-kinds.js';
import { chooseStreetKinds } from './city/city-street-kinds.js';
import { chooseSides } from './city/city-layouts.js';
import { buildOldWall } from './city/city-old-wall.js';
import { openBreaches } from './city/city-breaches.js';
import { breakWalls, chooseWallState } from './city/city-wall-variety.js';
import { chooseRelief, finishRelief } from './city/city-relief.js';
import { cutStreetsAtCliff } from './city/city-cliff-streets.js';
import { openWallAlongRavine, traceRavine } from './city/city-ravine.js';

export type { CityShape, CityWater } from './city/city-context.js';

/** Génère une ville de W × H cases. */
export function genCity(W: number, H: number, name?: string, opts: CityOptions = {}): MapData {
  const c = { W, H, name, opts } as CityGen;
  chooseCityBasics(c);
  // Les plans de ville ont des cases de 16 : on règle la taille le temps de la génération.
  const previousCellSize = appState.cellSize;
  appState.cellSize = 16;
  prepareTurn(c);

  startCityMap(c);
  layOutWater(c);
  chooseMainAxes(c);
  chooseSides(c);
  addPond(c);
  chooseRelief(c);
  shapeOutline(c);
  chooseWallState(c);
  buildRamparts(c);
  traceRavine(c);
  traceStreets(c);
  cutStreetsAtCliff(c);
  buildOldWall(c);
  definePlacementRules(c);
  addSquares(c);
  placeLandmarks(c);
  placeGatesAndTowers(c);
  breakWalls(c);
  openWallAlongRavine(c);
  openBreaches(c);
  thinPondPlants(c.cityMap, c.paths);
  addBridges(c);
  buildMarkedPart(c, CITY_MARKS.harbor, buildHarbor, addBoatsAndCrates);
  buildMarkedPart(c, CITY_MARKS.countryside, placeMill);
  buildFabric(c);
  buildMarkedPart(c, CITY_MARKS.suburb, buildFaubourgs);
  buildMarkedPart(c, CITY_MARKS.countryside, addFieldsAndTrees);
  finishRelief(c);
  paintDistricts(c);
  addLabels(c);
  markGeneratedParts(c);
  // L'eau du côté où elle est sur la carte du monde, sinon à l'est ou à l'ouest au hasard.
  if (c.turn) turnTowardWater(c);
  else maybeMirror(c);
  assignTrades(c);
  chooseQuayKind(c);
  chooseStreetKinds(c);
  rememberGroundAndCenter(c);
  rememberGeneratedDecor(c.cityMap);
  spreadNamesApart(c.cityMap);

  appState.cellSize = previousCellSize;
  return c.cityMap;
}
