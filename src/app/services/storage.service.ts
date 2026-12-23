/**
 * storage.service
 * Moment des sauvegardes. L'enregistrement dans le navigateur est dans `map-storage/`.
 */
import { appState } from '../core/state.js';
import { markMapChanged, saveLocal } from './map-storage/map-saver.js';
import { scheduleRoadDecorRefresh } from './road-decor-refresh.service.js';

export { saveLocal };

/** Attente après la dernière modification avant d'enregistrer (ms), pour ne pas écrire pendant un geste. */
const SAVE_DELAY_MS = 900;

/** À appeler après chaque modification de la carte ouverte : elle sera enregistrée un peu plus tard. */
export function markMapModified() {
  if (!appState.currentMap) return;
  markMapChanged(appState.currentMap);
  scheduleRoadDecorRefresh();
  clearTimeout(appState.saveTimer);
  appState.saveTimer = setTimeout(saveLocal, SAVE_DELAY_MS);
}
