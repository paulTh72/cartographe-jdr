/**
 * world-generator.service
 * Génération procédurale d'un monde. genWorld appelle les étapes dans l'ordre ; chaque étape
 * est dans le dossier world/ :
 *  1. raiseLand              le relief : des terres tirées d'un bruit, en grande île, en îlots, en continents ou en
 *                            région (world-landforms), à la côte faite de baies, de criques et de plages (world-coast)
 *     sinkSingleCellIslets   les îlots d'une seule case retournent à la mer
 *  2. fillInlandWaters       les flaques deviennent terre, les mares des lacs
 *  3. nameKingdom            le nom du royaume, qui est aussi celui de la carte
 *  4. applyFirstClimate      premiers biomes
 *  5. listLandCells          cases où poser des lieux
 *  6. placeCapital           la capitale
 *  7. placeTownsAndVillages  villes (et leurs navires), villages
 *  8. placeLandmarks         château, ruines, tour, antre, temple, campement
 *  9–13. noms du royaume (sauf dans un monde sans royaume), de la mer, des montagnes, de la forêt, rose des vents
 * 14. addRiversAndRoads      rivières et routes automatiques, vallées, biomes définitifs
 * 15. addSeaDepths           fonds marins
 * 16. addSeaWaves            grandes vagues au large, d'une seule famille
 * 17. addSeaMonsters         monstres marins gravés, si les vagues sont gravées
 * 18. writeWaterNames        une seconde mer, les golfes, les détroits et les grands lacs (world-water-names)
 * 19. sowFarmland            champs cultivés autour des lieux habités selon leur population, et fermes (world-farmland)
 * 20. settleMarshes       tourbières au frais, mangroves sur les côtes chaudes, cyprès au chaud (world-marshes)
 * 21. spreadNamesApart       les noms écrits s'écartent des icônes et des autres noms (label-spacing, sans tirage)
 * 22. spreadPackIce          la banquise des mers du nord, dans un monde sur deux (world-pack-ice, sans tirage)
 *
 * L'ordre compte : chaque étape tire des nombres au hasard, et une même graine doit donner le même monde.
 */
import { appState } from '../../core/state.js';
import { newMap } from '../../models/map.model.js';
import { nameWithDe, randomName } from '../names.service.js';
import { addSeaDepths, addRiversAndRoads } from './world/world-finishing.js';
import { addCompassRose, writeForestName, writeKingdomName, writeMountainRangeName } from './world/world-labels.js';
import { writeSeaName, writeWaterNames } from './world/world-water-names.js';
import { listLandCells, placeCapital, placeLandmarks, placeTownsAndVillages } from './world/world-places.js';
import { applyFirstClimate, fillInlandWaters, raiseLand } from './world/world-terrain.js';
import { addSeaWaves } from './world/world-waves.js';
import { sinkSingleCellIslets } from './world/world-coast.js';
import { addSeaMonsters } from './world/world-monsters.js';
import { sowFarmland } from './world/world-farmland.js';
import { settleMarshes } from './world/world-marshes.js';
import { spreadPackIce } from './world/world-pack-ice.js';
import { spreadNamesApart } from '../label-spacing.service.js';
import { ISLAND_NAME_PREFIX_WITHOUT_KINGDOM, MAP_NAME_PREFIX, type WorldLandform } from './world/world-landforms.js';
import type { WorldGen } from './world/world-context.js';

/** Taille d'une case par défaut, en pixels. */
const DEFAULT_CELL_SIZE = 8;
/** Taille de la case « de référence » sur laquelle les distances de la génération sont réglées. */
const REFERENCE_CELL_SIZE = 16;
/** Chance que le nom du royaume ait trois syllabes plutôt que deux. */
const LONG_KINGDOM_NAME_CHANCE = 0.4;

/**
 * Génère un monde de `width` × `height` cases (cases de `cellSize` pixels), aux terres de la forme `landform`.
 * Avec `hasKingdom` à faux, aucun nom de royaume n'est écrit, ni sur la carte ni dans son titre.
 */
export function genWorld(
  width: number,
  height: number,
  cellSize?: number,
  landform: WorldLandform = 'ile',
  hasKingdom = true,
) {
  cellSize = cellSize || DEFAULT_CELL_SIZE;
  // les étapes placent les lieux avec la taille de case du monde généré ; on remet celle de la carte ouverte à la fin
  const openMapCellSize = appState.cellSize;
  appState.cellSize = cellSize;
  const c = startWorldMap(width, height, cellSize, landform);
  raiseLand(c);
  sinkSingleCellIslets(c);
  fillInlandWaters(c);
  nameKingdom(c, hasKingdom);
  applyFirstClimate(c);
  listLandCells(c);
  placeCapital(c);
  placeTownsAndVillages(c);
  placeLandmarks(c);
  if (hasKingdom) writeKingdomName(c);
  writeSeaName(c);
  writeMountainRangeName(c);
  writeForestName(c);
  addCompassRose(c);
  addRiversAndRoads(c);
  addSeaDepths(c);
  addSeaWaves(c);
  addSeaMonsters(c);
  writeWaterNames(c);
  sowFarmland(c);
  settleMarshes(c);
  spreadNamesApart(c.worldMap);
  spreadPackIce(c);
  appState.cellSize = openMapCellSize;
  return c.worldMap;
}

/** Carte vide et données partagées par les étapes. */
function startWorldMap(width: number, height: number, cellSize: number, landform: WorldLandform): WorldGen {
  const worldMap = newMap('world', width, height, '', cellSize);
  return {
    worldMap,
    width,
    height,
    cellSize,
    scale: REFERENCE_CELL_SIZE / cellSize,
    seed: (Math.random() * 1e5) | 0,
    random: Math.random,
    landform,
    elevation: new Float32Array(width * height),
    cells: worldMap.cells,
    items: worldMap.objs,
    paths: worldMap.paths,
  };
}

/** Le nom du royaume, qui devient aussi le nom de la carte. Sans royaume, il ne nomme que les terres. */
function nameKingdom(c: WorldGen, hasKingdom: boolean) {
  c.kingdom = randomName(c.random() < LONG_KINGDOM_NAME_CHANCE ? 3 : 2);
  const isIslandWithoutKingdom = !hasKingdom && c.landform === 'ile',
    prefix = isIslandWithoutKingdom ? ISLAND_NAME_PREFIX_WITHOUT_KINGDOM : MAP_NAME_PREFIX[c.landform];
  c.worldMap.name = prefix + nameWithDe(c.kingdom);
}
