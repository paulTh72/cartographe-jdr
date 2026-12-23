/**
 * tab-sync
 * Tient cet onglet à jour quand un autre enregistre ou supprime une carte.
 *
 * Une carte modifiée ici et pas encore enregistrée n'est jamais remplacée : `map-saver` gardera les deux versions.
 */
import { renderMapList } from '../../components/dialogs/maps-dialog/maps-dialog.component.js';
import { appState } from '../../core/state.js';
import type { MapData } from '../../models/map.model.js';
import { toast } from '../../shared/toast.service.js';
import { undoHistoryByMap } from '../history.service.js';
import { openMap } from '../maps.service.js';
import { requestMapRedraw } from '../scene.service.js';
import { readStoredMap } from './map-database.js';
import { parseStoredMap, savedDates, unsavedMaps } from './map-saver.js';
import { listenToOtherTabs } from './tab-announcements.js';

/** La carte est-elle en train de changer dans cet onglet ? */
const isBeingEdited = (map: MapData) =>
  unsavedMaps().includes(map) || (map === appState.currentMap && !!appState.pointerGesture);

/** Rouvre la carte affichée dans sa nouvelle version, sans bouger la vue. */
function reopenCurrentMap(map: MapData) {
  const viewport = { ...appState.viewport };
  // annuler reviendrait à un état d'avant les changements de l'autre onglet, et les effacerait
  appState.undoStack = [];
  appState.redoStack = [];
  openMap(map);
  delete undoHistoryByMap[map.id];
  Object.assign(appState.viewport, viewport);
  requestMapRedraw();
}

/** Prend la version que l'autre onglet vient d'enregistrer. */
async function refreshMap(id: string) {
  const storedMap = await readStoredMap(id);
  if (!storedMap || savedDates.get(id) === storedMap.updated) return;
  const freshMap = parseStoredMap(storedMap);
  const index = appState.savedMaps.findIndex((map) => map.id === id);
  const localMap = appState.savedMaps[index];
  if (!freshMap || (localMap && isBeingEdited(localMap))) return;
  savedDates.set(id, storedMap.updated);
  if (!localMap) {
    appState.savedMaps.push(freshMap);
    return;
  }
  appState.savedMaps[index] = freshMap;
  if (localMap === appState.currentMap) reopenCurrentMap(freshMap);
  else delete undoHistoryByMap[id];
}

/** Retire de la liste une carte supprimée dans l'autre onglet, sauf si on la modifie ici. */
function removeMap(id: string) {
  const localMap = appState.savedMaps.find((map) => map.id === id);
  if (!localMap || isBeingEdited(localMap)) return;
  const remainingMaps = appState.savedMaps.filter((map) => map !== localMap);
  if (!remainingMaps.length) return;
  appState.savedMaps = remainingMaps;
  savedDates.delete(id);
  if (localMap !== appState.currentMap) return;
  openMap(remainingMaps[0]);
  toast('Carte supprimée dans un autre onglet');
}

/** Commence à suivre les autres onglets. */
export function followOtherTabs() {
  listenToOtherTabs(async (announcement) => {
    try {
      if (announcement.type === 'deleted') removeMap(announcement.id);
      else for (const id of announcement.ids) await refreshMap(id);
      renderMapList();
    } catch (_) {
      // carte pas relue : si on la modifie ici, les deux versions seront gardées
    }
  });
}
