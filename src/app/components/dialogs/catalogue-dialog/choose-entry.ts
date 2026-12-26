/**
 * choose-entry
 * Prendre une entrée du catalogue ou de l'étagère : la carte passe à l'étape et à l'outil qui s'en servent.
 */
import { appState } from '../../../core/state.js';
import { ENTRY_KIND_TOOLS } from '../../../models/catalogue.model.js';
import { CITY_STEPS } from '../../../models/city-step.model.js';
import type { DecorationType } from '../../../models/deco.model.js';
import { DECORATION_STEP, RIVERS_STEP, toolOptions } from '../../../models/editor.model.js';
import {
  currentStep,
  openMapKind,
  stepFor,
  type CatalogueEntry,
} from '../../../services/catalogue/catalogue.service.js';
import { toast } from '../../../shared/toast.service.js';
import { setEditStep, setTool } from '../../toolbar/toolbar.component.js';

/** Noms des étapes d'une carte du monde où mène le catalogue. */
const WORLD_STEP_NAMES: Record<string, string> = {
  terrain: 'Relief',
  [RIVERS_STEP]: 'Rivières',
  details: 'Lieux et routes',
  [DECORATION_STEP]: 'Décoration',
};

/** Règle l'outil sur cette entrée. */
function setToolChoice({ key, family }: CatalogueEntry) {
  const isWorld = openMapKind() === 'world';
  if (family.kind === 'decoration') toolOptions.decorType = key as DecorationType;
  else if (family.kind === 'asset') toolOptions[isWorld ? 'worldAssetType' : 'cityAssetType'] = key;
  else if (family.kind === 'terrain') toolOptions[isWorld ? 'worldTerrain' : 'cityTerrain'] = key;
  else toolOptions[isWorld ? 'worldPathType' : 'cityPathType'] = key;
}

/** Prend cette entrée, en changeant d'étape et d'outil s'il le faut. */
export function chooseEntry(entry: CatalogueEntry) {
  const isWorld = openMapKind() === 'world',
    step = stepFor(entry),
    changesStep = step !== currentStep(),
    tool = ENTRY_KIND_TOOLS[entry.family.kind];
  if (changesStep) {
    setEditStep(step);
    toast(`${entry.name} : étape ${isWorld ? WORLD_STEP_NAMES[step] : CITY_STEPS[step].name}`);
  }
  // après l'étape, qui remet les choix qu'elle ne propose pas
  setToolChoice(entry);
  if (tool === 'trace') toolOptions.pathSmoothMode = false;
  if (tool !== appState.activeTool || changesStep) setTool(tool);
}
