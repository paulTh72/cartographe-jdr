/**
 * storage.service
 * Moment des sauvegardes, et sauvegarde sur le compte. L'enregistrement dans le navigateur est dans `map-storage/`.
 */
import { renderMapList } from '../components/dialogs/maps-dialog/maps-dialog.component.js';
import { renderSaveAlert } from '../components/save-alert/save-alert.component.js';
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain, toPlain } from '../models/map.model.js';
import { markMapChanged, saveLocal, unsavedWork } from './map-storage/map-saver.js';
import { openMap } from './maps.service.js';
import { scheduleRoadDecorRefresh } from './road-decor-refresh.service.js';
import { toast } from '../shared/toast.service.js';
import { offerSampleCity } from './sample-maps.service.js';

export { saveLocal };

/** Attente après la dernière modification avant d'enregistrer (ms), pour ne pas écrire pendant un geste. */
const SAVE_DELAY_MS = 900;

const writing = {},
  pendingW = {};

/** À appeler après chaque modification de la carte ouverte : elle sera enregistrée un peu plus tard. */
export function markMapModified() {
  if (!appState.currentMap) return;
  markMapChanged(appState.currentMap);
  scheduleRoadDecorRefresh();
  clearTimeout(appState.saveTimer);
  appState.saveTimer = setTimeout(() => {
    // une carte quittée juste après sa modification attend encore, elle aussi
    const changedMaps = unsavedWork();
    saveLocal();
    changedMaps.forEach(saveRemote);
  }, SAVE_DELAY_MS);
}

export async function saveRemote(m) {
  if (!appState.remoteDb || !appState.remoteUserId || !m) return;
  if (writing[m.id]) {
    pendingW[m.id] = true;
    return;
  }
  writing[m.id] = true;
  try {
    await appState.remoteDb
      .collection('data/users/' + appState.remoteUserId)
      .doc(m.id)
      .set(toPlain(m));
  } catch (err) {
    if (err && err.code === 'quota_exceeded') toast('Espace de stockage plein : supprimez une carte.');
    else if (err && (err.code === 'revoked' || err.code === 'invalid_argument')) {
      appState.remoteDb = null;
      updateSyncNote();
    }
  }
  writing[m.id] = false;
  if (pendingW[m.id]) {
    pendingW[m.id] = false;
    saveRemote(m);
  }
}

/** Dit dans « Mes cartes » où elles sont enregistrées. */
export function updateSyncNote() {
  renderSaveAlert();
  $('#syncNote').textContent = appState.remoteDb
    ? "Vos cartes sont enregistrées sur votre compte et vous suivent d'un appareil à l'autre."
    : 'Vos cartes sont enregistrées dans ce navigateur. Exportez-les toutes (menu Fichier) pour les garder en lieu sûr.';
}

export async function initRemote() {
  try {
    if (!window.claude || !window.claude.use) return;
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d || !u) return;
    const id = await u.id();
    if (!id) return;
    const snap = await Promise.race([
      d.collection('data/users/' + id).get(),
      new Promise((_, rj) => setTimeout(() => rj({ code: 'timeout' }), 10000)),
    ]);
    appState.remoteDb = d;
    appState.remoteUserId = id;
    const remote = snap.docs.map((s) => (s.exists ? fromPlain(s.data()) : null)).filter(Boolean);
    if (remote.length) {
      appState.savedMaps = appState.savedMaps.filter((m) => !(m.sample && !remote.some((r) => r.id === m.id)));
      offerSampleCity(false);
    }
    for (const r of remote) {
      const i = appState.savedMaps.findIndex((m) => m.id === r.id);
      if (i < 0) appState.savedMaps.push(r);
      else if (r.updated > appState.savedMaps[i].updated) appState.savedMaps[i] = r;
    }
    for (const m of appState.savedMaps) {
      const r = remote.find((x) => x.id === m.id);
      if (!r || m.updated > r.updated) saveRemote(m);
    }
    const cur = appState.currentMap && appState.savedMaps.find((m) => m.id === appState.currentMap.id);
    if (cur !== appState.currentMap) openMap(cur || appState.savedMaps[0]);
    saveLocal();
    updateSyncNote();
    renderMapList();
  } catch (_) {}
}
