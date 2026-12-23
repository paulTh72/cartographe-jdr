/**
 * generation-actions
 * Boutons qui génèrent ou effacent automatiquement une partie de la carte
 */
import { nameRanges } from '../../../services/labels.service.js';
import { appState } from '../../../core/state.js';
import { fractalNoise } from '../../../core/utils/math.util.js';
import type { MapItem } from '../../../models/map.model.js';
import { isWater } from '../../../models/terrain.model.js';
import {
  generateTerrain,
  distanceField,
  generateLandShape,
  smoothTerrainByMajority,
  editMapWithUndo,
  roughenCoasts,
} from '../../../services/editing.service.js';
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
import { markMapModified } from '../../../services/storage.service.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { toast } from '../../../shared/toast.service.js';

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

/**
 * Boutons qui génèrent ou effacent automatiquement une partie de la carte : forme, relief, rivières, routes, lieux…
 * Renvoie true pour redessiner le panneau et la carte, false si c’est déjà fait, undefined si le bouton n’est pas de cette famille.
 */
export function generationButtons(a: string, v: string): boolean | undefined {
  switch (a) {
    case 'nameranges': {
      pushUndo();
      const n = nameRanges();
      if (n) {
        markMapModified();
        toast(
          n +
            ' chaîne' +
            (n > 1 ? 's' : '') +
            ' de montagnes nommée' +
            (n > 1 ? 's' : '') +
            ' (renommez-les d’un toucher)',
        );
      } else {
        appState.undoStack.pop();
        toast('Aucune chaîne assez grande : peignez des montagnes plus larges');
      }
      return true;
    }
    case 'relief':
      pushUndo();
      appState.currentMap.relief = v === 'plat' ? 'plat' : '';
      renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
      markMapModified();
      return true;
    case 'autopont':
      appState.selectedItem = null;
      editMapWithUndo(() => generateInfrastructure('pont'), null);
      return true;
    case 'autoposte':
      appState.selectedItem = null;
      editMapWithUndo(() => generateInfrastructure('poste'), null);
      return true;
    case 'citystreets':
      appState.selectedItem = null;
      editMapWithUndo(() => generateStreetParts(streetPartsOf(v)), null);
      return true;
    case 'clearcitystreets':
      appState.selectedItem = null;
      editMapWithUndo(() => clearStreetParts(streetPartsOf(v)), null);
      return true;
    case 'cityground':
      appState.selectedItem = null;
      editMapWithUndo(() => generateGroundParts(groundPartsOf(v)), null);
      return true;
    case 'clearcityground':
      appState.selectedItem = null;
      editMapWithUndo(() => clearGroundParts(groundPartsOf(v)), null);
      return true;
    case 'citydistricts':
      appState.selectedItem = null;
      editMapWithUndo(() => generateDistrictParts(districtPartsOf(v)), null);
      return true;
    case 'clearcitydistricts':
      appState.selectedItem = null;
      editMapWithUndo(() => clearDistrictParts(districtPartsOf(v)), null);
      return true;
    case 'citybuildings':
      appState.selectedItem = null;
      editMapWithUndo(() => generateBuildingParts(buildingPartsOf(v)), null);
      return true;
    case 'clearcitybuildings':
      appState.selectedItem = null;
      editMapWithUndo(() => clearBuildingParts(buildingPartsOf(v)), null);
      return true;
    case 'autosettle':
      appState.selectedItem = null;
      editMapWithUndo(autoSettlements, null);
      return true;
    case 'clearsettle':
      appState.selectedItem = null;
      editMapWithUndo(clearAutoSettlements, 'Lieux automatiques effacés');
      return true;
    case 'o-fields':
      changeAroundSelectedPlace(addFieldsAroundPlace);
      return true;
    case 'o-roads':
      changeAroundSelectedPlace(linkPlaceByRoad);
      return true;
    case 'autoroads':
      appState.selectedItem = null;
      editMapWithUndo(autoRoads, null);
      return true;
    case 'clearauto':
      appState.selectedItem = null;
      editMapWithUndo(() => {
        const n = appState.currentMap.paths.length;
        appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== true);
        return appState.currentMap.paths.length < n;
      }, 'Routes automatiques effacées');
      return true;
    case 'rough':
      editMapWithUndo(roughenCoasts, 'Côtes redécoupées');
      return true;
    case 'smooth':
      editMapWithUndo(() => smoothTerrainByMajority(true), 'Côtes adoucies');
      return true;
    case 'gshape':
      editMapWithUndo(generateLandShape, 'Nouvelle forme : retouchez-la', true);
      return true;
    case 'clear':
      editMapWithUndo(
        () => {
          appState.currentMap.cells.fill('o');
          return true;
        },
        'Tout est en mer. Annuler pour revenir.',
        true,
      );
      return true;
    case 'rivers':
      appState.selectedItem = null;
      editMapWithUndo(() => autoRivers(false), null);
      return true;
    case 'clearriv':
      appState.selectedItem = null;
      editMapWithUndo(() => clearAutoRivers(), 'Rivières automatiques effacées');
      return true;
    case 'shallow':
      editMapWithUndo(() => {
        const dl = distanceField((c2) => !isWater(c2)),
          f = 16 / appState.cellSize,
          W = appState.currentMap.w,
          C = appState.currentMap.cells,
          sd = (Math.random() * 1e5) | 0,
          base = 0.8 + Math.random() * 0.8,
          shoals = 0.66 + Math.random() * 0.08;
        // un nouveau tirage remplace les hauts-fonds côtiers précédents
        for (let i = 0; i < C.length; i++) if (C[i] === 'e' && dl[i] > 0 && dl[i] <= 7 * f) C[i] = 'o';
        let ch = false;
        for (let i = 0; i < C.length; i++) {
          if (C[i] !== 'o' || dl[i] <= 0) continue;
          const x = i % W,
            y = (i / W) | 0,
            // largeur de la bande qui varie le long de la côte
            w = (base + fractalNoise(x / (6 * f), y / (6 * f), sd) * 3) * f,
            // bancs de sable isolés un peu plus au large
            bank = dl[i] <= 7 * f && fractalNoise(x / (3 * f), y / (3 * f), sd + 41) > shoals;
          if (dl[i] <= w || bank) {
            C[i] = 'e';
            ch = true;
          }
        }
        return ch;
      }, 'Hauts-fonds tirés au hasard le long des côtes');
      return true;
    case 'depths':
      editMapWithUndo(
        () => autoDepths(appState.currentMap.cells, appState.currentMap.w, appState.currentMap.h, appState.cellSize),
        'Profondeurs tirées : océan, haute mer, abysses',
      );
      return true;
    case 'auto':
      editMapWithUndo(generateTerrain, 'Relief généré : repeignez ce qui ne vous plaît pas');
      return true;
  }
  return undefined;
}
