/**
 * maps.service
 * Ouverture d’une carte.
 */
import { modernizeWorldBridges } from '../models/bridge.model.js';
import { loadLetteringFonts } from '../core/map-fonts.js';
import { LETTERINGS } from '../models/lettering.model.js';
import { hideFiche } from '../components/fiche/fiche.component.js';
import { renderOptionsPanel } from '../components/panel/panel.component.js';
import { applyStep, setTool } from '../components/toolbar/toolbar.component.js';
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { toolOptions } from '../models/editor.model.js';
import { isWater } from '../models/terrain.model.js';
import { chooseCityStep, isBlankCity } from './city-step.service.js';
import { rememberOpenedMap } from './map-storage/map-saver.js';
import { undoHistoryByMap, updateUndoButtons } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { keepOpenTerrain } from './kept-terrains.js';
import { setupTerrainCanvas } from './terrain-render.service.js';
import { fitView } from './view.service.js';
import { keepCompassClearOfLegend } from './legend.service.js';
import type { MapData } from '../models/map.model.js';
import { runBehindLoadingScreen } from '../shared/loading-screen.service.js';

/** Affiche une carte à la place de celle qui est ouverte. */
export function openMap(m) {
  if (!m) return;
  if (appState.currentMap) undoHistoryByMap[appState.currentMap.id] = [appState.undoStack, appState.redoStack];
  keepOpenTerrain(m.id);
  modernizeWorldBridges(m);
  appState.currentMap = m;
  appState.cellSize = m.cs || 16;
  hideFiche();
  $('#backBtn').hidden = !(m.parent && appState.savedMaps.some((x) => x.id === m.parent));
  appState.selectedItem = null;
  // le cadre « carte de région » se trace sur la carte du monde où on l'a demandé, pas sur la carte qu'on ouvre
  toolOptions.regionDrawMode = false;
  [appState.undoStack, appState.redoStack] = undoHistoryByMap[m.id] || [[], []];
  updateUndoButtons();
  setupTerrainCanvas();
  keepCompassClearOfLegend();
  if (m.kind === 'world' && m.cells.every(isWater)) {
    toolOptions.isPlaying = false;
    toolOptions.worldBuildStep = 'forme';
    applyStep();
    setTool('shape');
  } else if (m.kind === 'city' && isBlankCity(m)) {
    toolOptions.isPlaying = false;
    chooseCityStep('ground');
    applyStep();
    setTool('paint');
  } else applyStep();
  $('#mapKind').textContent = m.kind === 'world' ? 'Monde' : 'Ville';
  $('#mapName').textContent = m.name;
  renderOptionsPanel();
  // une fois la barre et le panneau remplis : ils prennent de la place à la carte sur téléphone
  fitView();
  if (LETTERINGS[m.lettering]) loadLetteringFonts([LETTERINGS[m.lettering]]).then(requestMapRedraw);
  rememberOpenedMap();
}

/** Ouvre une carte derrière l'écran de chargement, puis fait `afterOpening` avant de le retirer. */
export const openMapBehindLoadingScreen = (map: MapData, afterOpening?: () => void) =>
  runBehindLoadingScreen('Ouverture de la carte…', () => {
    openMap(map);
    afterOpening?.();
  });
