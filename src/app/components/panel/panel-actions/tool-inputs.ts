/**
 * tool-inputs
 * Réglages des outils : ils servent au prochain geste ou à la prochaine génération, sans toucher à la carte.
 */
import { toolOptions } from '../../../models/editor.model.js';
import type { PanelInputTable } from './panel-input.js';

/** Tracés, pinceaux et brouillard. */
const BRUSH_INPUTS: PanelInputTable = {
  size: ({ number }) => (toolOptions.brushSize = number),
  'fog-radius': ({ number }) => (toolOptions.fogRadius = number),
  pw: ({ number }) => (toolOptions.pathWidth = number / 100),
  smartTrace: ({ checked }) => (toolOptions.autoConnectPaths = checked),
  landOnly: ({ checked }) => (toolOptions.paintLandOnly = checked),
  mountains: ({ number }) => (toolOptions.mountainAmount = number),
  ddens: ({ number }) => (toolOptions.decorDensity = number),
  dsc: ({ number }) => (toolOptions.decorScale = number / 100),
  'natural-borders': ({ checked }) => (toolOptions.followNaturalBorders = checked),
  realmcount: ({ number }) => (toolOptions.realmCount = number),
};

/** Lieux, textes et annotations à poser. */
const PLACING_INPUTS: PanelInputTable = {
  rot: ({ number }) => (toolOptions.placeRotation = number),
  sc: ({ number }) => (toolOptions.placeScale = number / 100),
  jit: ({ checked }) => (toolOptions.placeRandomAngle = checked),
  cul: ({ text }) => (toolOptions.placeNameCulture = text),
  label: ({ text }) => (toolOptions.placeName = text),
  settletowns: ({ checked }) => (toolOptions.settleTowns = checked),
  settleroads: ({ checked }) => (toolOptions.settleRoads = checked),
  settlefields: ({ checked }) => (toolOptions.settleFields = checked),
  txt: ({ text }) => (toolOptions.textToPlace = text),
  tsize: ({ number }) => (toolOptions.textSize = number),
  tcurve: ({ number }) => (toolOptions.textCurve = number),
  anntext: ({ text }) => (toolOptions.annotationText = text),
};

/** Génération automatique d'un plan de ville. */
const CITY_INPUTS: PanelInputTable = {
  citysize: ({ number }) => (toolOptions.citySize = number),
  citystreetamount: ({ number }) => (toolOptions.cityStreetAmount = number),
  citysquareamount: ({ number }) => (toolOptions.citySquareAmount = number),
  citydistrictcount: ({ number }) => (toolOptions.cityDistrictCount = number),
  citypopulation: ({ number }) => (toolOptions.cityPopulationLevel = number),
  cityshopamount: ({ number }) => (toolOptions.cityShopAmount = number),
  citysuburbcount: ({ number }) => (toolOptions.citySuburbCount = number),
  cityfieldamount: ({ number }) => (toolOptions.cityFieldAmount = number),
  citycastle: ({ checked }) => (toolOptions.cityHasCastle = checked),
  citychurch: ({ checked }) => (toolOptions.cityHasChurch = checked),
  citytemple: ({ checked }) => (toolOptions.cityHasTemple = checked),
  citywallruined: ({ checked }) => (toolOptions.cityWallRuined = checked),
};

export const TOOL_INPUTS: PanelInputTable = { ...BRUSH_INPUTS, ...PLACING_INPUTS, ...CITY_INPUTS };
