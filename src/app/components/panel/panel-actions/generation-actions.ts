/**
 * generation-actions
 * Boutons qui génèrent ou effacent automatiquement une partie de la carte
 */
import { nameRanges } from '../../../services/labels.service.js';
import { appState } from '../../../core/state.js';
import type { MapItem } from '../../../models/map.model.js';
import { generateTerrain } from '../../../services/editing/relief-generator.service.js';
import { generateLandShape, smoothTerrainByMajority, roughenCoasts } from '../../../services/editing/land-shape.service.js';
import { editMapWithUndo } from '../../../services/editing/map-edit.service.js';
import { pushUndo } from '../../../services/history.service.js';
import {
  CITY_BUILDING_PARTS,
  CITY_DISTRICT_PARTS,
  CITY_GROUND_PARTS,
  CITY_STREET_PARTS,
  type CityBuildingPart,
  type CityDistrictPart,
  type CityGroundPart,
  type CityStreetPart,
} from '../../../models/city-automation.model.js';
import {
  clearBuildingParts,
  generateBuildingParts,
} from '../../../services/city-automation/city-buildings-automation.service.js';
import {
  clearDistrictParts,
  generateDistrictParts,
} from '../../../services/city-automation/city-districts-automation.service.js';
import {
  clearGroundParts,
  generateGroundParts,
} from '../../../services/city-automation/city-ground-automation.service.js';
import {
  clearStreetParts,
  generateStreetParts,
} from '../../../services/city-automation/city-streets-automation.service.js';
import { generateInfrastructure } from '../../../services/placement.service.js';
import { addFieldsAroundPlace, linkPlaceByRoad } from '../../../services/place-surroundings.service.js';
import { autoRivers, clearAutoRivers } from '../../../services/rivers.service.js';
import { autoRoads } from '../../../services/roads.service.js';
import { autoSettlements, clearAutoSettlements } from '../../../services/settlements.service.js';
import { autoDepths } from '../../../services/sea.service.js';
import { autoShoals } from '../../../services/shoals.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { toast } from '../../../shared/toast.service.js';
import { type PanelButtonFamily, type PanelButtonTable, runPanelButton } from './panel-button.js';

/** Ajoute quelque chose autour du lieu sélectionné, qui reste sélectionné. */
function changeAroundSelectedPlace(addAround: (place: MapItem) => boolean) {
  const selection = appState.selectedItem;
  if (!selection || selection.kind !== 'obj') return;
  editMapWithUndo(() => addAround(selection.item), null);
  // la retouche suivante du lieu aura sa propre étape d'annulation
  selection.pushed = false;
}

/** Les parties de l'étape « Rues et rempart » que désigne un bouton : une seule, ou toutes. */
const streetPartsOf = (buttonValue: string) =>
  buttonValue === 'all' ? CITY_STREET_PARTS : [buttonValue as CityStreetPart];

/** Les parties de l'étape « Quartiers » que désigne un bouton : une seule, ou toutes. */
const districtPartsOf = (buttonValue: string) =>
  buttonValue === 'all' ? CITY_DISTRICT_PARTS : [buttonValue as CityDistrictPart];

/** Les parties de l'étape « Terrain » que désigne un bouton : une seule, ou toutes. */
const groundPartsOf = (buttonValue: string) =>
  buttonValue === 'all' ? CITY_GROUND_PARTS : [buttonValue as CityGroundPart];

/** Les parties de l'étape « Bâtiments » que désigne un bouton : une seule, ou toutes. */
const buildingPartsOf = (buttonValue: string) =>
  buttonValue === 'all' ? CITY_BUILDING_PARTS : [buttonValue as CityBuildingPart];

/** Referme la sélection, qui pourrait disparaître, puis change la carte (une étape d'annulation). */
function regenerate(change: () => unknown, message: string | null = null) {
  appState.selectedItem = null;
  editMapWithUndo(change, message);
}

/** Nomme les chaînes de montagnes et dit combien l'ont été. */
function nameMountainRanges() {
  pushUndo();
  const namedCount = nameRanges();
  if (!namedCount) {
    appState.undoStack.pop();
    toast('Aucune chaîne assez grande : peignez des montagnes plus larges');
    return;
  }
  markMapModified();
  const plural = namedCount > 1 ? 's' : '';
  toast(`${namedCount} chaîne${plural} de montagnes nommée${plural} (renommez-les d’un toucher)`);
}

/** Dessine le relief à plat, ou normalement. */
function setReliefStyle(style: string) {
  pushUndo();
  const map = appState.currentMap;
  map.relief = style === 'plat' ? 'plat' : '';
  renderRegion(0, 0, map.w - 1, map.h - 1);
  markMapModified();
}

/** Efface les routes automatiques ; renvoie false s'il n'y en avait pas. */
function clearAutomaticRoads(): boolean {
  const map = appState.currentMap,
    pathCount = map.paths.length;
  map.paths = map.paths.filter((path) => path.auto !== true);
  return map.paths.length < pathCount;
}

/** Met toute la carte en mer. */
function floodMap(): boolean {
  appState.currentMap.cells.fill('o');
  return true;
}

/** Côtes, relief et mer d'une carte du monde. */
const TERRAIN_BUTTONS: PanelButtonTable = {
  nameranges: () => nameMountainRanges(),
  relief: (style) => setReliefStyle(style),
  rough: () => editMapWithUndo(roughenCoasts, 'Côtes redécoupées'),
  smooth: () => editMapWithUndo(() => smoothTerrainByMajority(true), 'Côtes adoucies'),
  gshape: () => editMapWithUndo(generateLandShape, 'Nouvelle forme : retouchez-la', true),
  clear: () => editMapWithUndo(floodMap, 'Tout est en mer. Annuler pour revenir.', true),
  auto: () => editMapWithUndo(generateTerrain, 'Relief généré : repeignez ce qui ne vous plaît pas'),
  shallow: () => editMapWithUndo(() => autoShoals(), 'Hauts-fonds tirés au hasard le long des côtes'),
  depths: () =>
    editMapWithUndo(
      () => autoDepths(appState.currentMap.cells, appState.currentMap.w, appState.currentMap.h, appState.cellSize),
      'Profondeurs tirées : océan, haute mer, abysses',
    ),
};

/** Rivières, routes et lieux. */
const NETWORK_BUTTONS: PanelButtonTable = {
  rivers: () => regenerate(() => autoRivers(false)),
  clearriv: () => regenerate(clearAutoRivers, 'Rivières automatiques effacées'),
  autoroads: () => regenerate(() => autoRoads(false)),
  clearauto: () => regenerate(clearAutomaticRoads, 'Routes automatiques effacées'),
  autopont: () => regenerate(() => generateInfrastructure('pont')),
  autoposte: () => regenerate(() => generateInfrastructure('poste')),
  autosettle: () => regenerate(autoSettlements),
  clearsettle: () => regenerate(clearAutoSettlements, 'Lieux automatiques effacés'),
  'o-fields': () => changeAroundSelectedPlace(addFieldsAroundPlace),
  'o-roads': () => changeAroundSelectedPlace(linkPlaceByRoad),
};

/** Étapes d'un plan de ville : une partie de l'étape, ou toutes. */
const CITY_BUTTONS: PanelButtonTable = {
  cityground: (part) => regenerate(() => generateGroundParts(groundPartsOf(part))),
  clearcityground: (part) => regenerate(() => clearGroundParts(groundPartsOf(part))),
  citystreets: (part) => regenerate(() => generateStreetParts(streetPartsOf(part))),
  clearcitystreets: (part) => regenerate(() => clearStreetParts(streetPartsOf(part))),
  citydistricts: (part) => regenerate(() => generateDistrictParts(districtPartsOf(part))),
  clearcitydistricts: (part) => regenerate(() => clearDistrictParts(districtPartsOf(part))),
  citybuildings: (part) => regenerate(() => generateBuildingParts(buildingPartsOf(part))),
  clearcitybuildings: (part) => regenerate(() => clearBuildingParts(buildingPartsOf(part))),
};

const GENERATION_BUTTONS: PanelButtonFamily = {
  redrawing: { ...TERRAIN_BUTTONS, ...NETWORK_BUTTONS, ...CITY_BUTTONS },
  selfDrawing: {},
};

/** Applique un bouton de génération ; undefined si le bouton n’est pas de cette famille (voir `runPanelButton`). */
export const generationButtons = (buttonName: string, value: string) =>
  runPanelButton(GENERATION_BUTTONS, buttonName, value);
