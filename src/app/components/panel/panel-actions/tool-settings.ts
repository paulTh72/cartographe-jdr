/**
 * tool-settings
 * Boutons qui changent un réglage de l’outil actif (type de terrain, de tracé, de lieu, mode de la gomme…).
 */
import type { BlockRoofColor, CityFabricChoice } from '../../../models/city-block.model.js';
import { openCatalogue } from '../../dialogs/catalogue-dialog/catalogue-dialog.component.js';
import { chooseEntry } from '../../dialogs/catalogue-dialog/choose-entry.js';
import { toggleToolSettings } from '../panel-ui.js';
import { setEditStep } from '../../toolbar/toolbar.component.js';
import { appState } from '../../../core/state.js';
import { type RealmDrawMode, type ShipNaming, toolOptions } from '../../../models/editor.model.js';
import type {
  AutomaticWallKind,
  AutomaticWaterKind,
  HarborSize,
  WaterSide,
} from '../../../models/city-automation.model.js';
import type { CityReliefKind } from '../../../models/city-relief.model.js';
import type { DecorationPlacing } from '../../../models/deco.model.js';
import type { QuayKind } from '../../../models/quay.model.js';
import type { CrossingKind } from '../../../models/sea-crossing.model.js';
import type { StreetKind } from '../../../models/street-kind.model.js';
import { findEntry } from '../../../services/catalogue/catalogue.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { DEFAULT_UNKNOWN_LANDS_EDGE, isUnknownLandsEdge } from '../../../models/unknown-lands.model.js';
import { markMapModified } from '../../../services/storage.service.js';
import { chooseCityRoof, chooseDistrictRoof } from './house-roof-actions.js';
import { paintAllBlockRoofs } from './selection-actions.js';
import { toast } from '../../../shared/toast.service.js';

/**
 * Boutons qui changent un réglage de l’outil actif (type de terrain, de tracé, de lieu, mode de la gomme…).
 * Renvoie true pour redessiner le panneau et la carte, false si c’est déjà fait, undefined si le bouton n’est pas de cette famille.
 */
export function toolSettingButtons(a: string, v: string): boolean | undefined {
  switch (a) {
    case 'fill':
      toolOptions.bucketFill = v === '1';
      return true;
    case 'open-catalogue':
      openCatalogue();
      return false;
    case 'entry': {
      const entry = findEntry(v);
      if (entry) chooseEntry(entry);
      return true;
    }
    case 'tool-settings':
      toggleToolSettings();
      return true;
    case 'place-several':
      toolOptions.placeSeveral = !toolOptions.placeSeveral;
      return true;
    case 'unknown-edge':
      pushUndo();
      if (v === DEFAULT_UNKNOWN_LANDS_EDGE) delete appState.currentMap.unknownLandsEdge;
      else if (isUnknownLandsEdge(v)) appState.currentMap.unknownLandsEdge = v;
      markMapModified();
      return true;
    case 'dist':
      toolOptions.cityDistrict = v;
      return true;
    case 'path':
      appState.currentMap.kind === 'world' ? (toolOptions.worldPathType = v) : (toolOptions.cityPathType = v);
      return true;
    case 'quay-kind':
      toolOptions.quayKinds[toolOptions.cityPathType] = v as QuayKind;
      return true;
    case 'street-kind':
      toolOptions.streetKinds[toolOptions.cityPathType] = v as StreetKind | '';
      return true;
    case 'crossing-kind':
      toolOptions.crossingKind = v as CrossingKind | '';
      return true;
    case 'shipnaming':
      toolOptions.shipNaming = v as ShipNaming;
      return true;
    case 'tfont':
      toolOptions.textFont = v;
      return true;
    case 'tcol':
      toolOptions.textColor = v;
      return true;
    case 'citywaterkind':
      toolOptions.cityWaterKind = v as AutomaticWaterKind;
      return true;
    case 'citywaterside':
      toolOptions.cityWaterSide = v as WaterSide;
      return true;
    case 'cityreliefkind':
      toolOptions.cityReliefKind = v as 'hasard' | CityReliefKind;
      return true;
    case 'citywallkind':
      toolOptions.cityWallKind = v as AutomaticWallKind;
      return true;
    case 'cityfabric':
      toolOptions.cityFabric = v as CityFabricChoice;
      return true;
    case 'cityroofs':
      pushUndo();
      paintAllBlockRoofs(v as BlockRoofColor);
      markMapModified();
      return true;
    case 'city-house-roof':
      chooseCityRoof(v);
      return true;
    case 'district-roof':
      chooseDistrictRoof(v);
      return true;
    case 'cityharborsize':
      toolOptions.cityHarborSize = v as HarborSize;
      return true;
    case 'fillk':
      toolOptions.cityFillKind = v;
      return true;
    case 'fillz':
      toolOptions.cityFillMode = !toolOptions.cityFillMode;
      if (toolOptions.cityFillMode) toast('Entourez la zone à remplir');
      return true;
    case 'region':
      toolOptions.regionDrawMode = !toolOptions.regionDrawMode;
      if (toolOptions.regionDrawMode) {
        appState.selectedItem = null;
        toast('Tracez un cadre autour de la région à détailler');
      }
      return true;
    case 'realm-mode':
      toolOptions.realmDrawMode = v as RealmDrawMode;
      return true;
    case 'rpick':
      toolOptions.realmCode = v;
      toolOptions.realmEraseMode = false;
      return true;
    case 'rerase':
      toolOptions.realmEraseMode = !toolOptions.realmEraseMode;
      return true;
    case 'annt':
      toolOptions.annotationType = v;
      return true;
    case 'ancol':
      toolOptions.annotationColor = v;
      return true;
    case 'multi':
      toolOptions.multiSelect = v === '1';
      appState.selectedItem = null;
      return true;
    case 'paste':
      toolOptions.pasteMode = !toolOptions.pasteMode;
      if (toolOptions.pasteMode) toast("Touchez la carte à l'endroit où coller");
      return true;
    case 'settledens':
      toolOptions.settleDensity = +v;
      return true;
    case 'emode':
      toolOptions.eraserTarget = v;
      return true;
    case 'tmode':
      toolOptions.pathSmoothMode = v === 'smooth';
      return true;
    case 'eall':
      toolOptions.eraserAllLegacy = v === '1';
      return true;
    case 'smode':
      toolOptions.landShapeMode = v;
      return true;
    case 'sadd':
      toolOptions.landShapeAdds = v === '1';
      return true;
    case 'decoplacing':
      toolOptions.decorPlacing = v as DecorationPlacing;
      return true;
    case 'next':
      setEditStep(v);
      return false;
  }
  return undefined;
}
