/**
 * storage.service
 * Sauvegarde locale et sur le compte.
 */
import { renderMapList } from '../components/dialogs/maps-dialog/maps-dialog.component.js';
import { STORAGE_KEY } from '../core/constants.js';
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain, toPlain } from '../models/map.model.js';
import { openMap } from './maps.service.js';
import { scheduleRoadDecorRefresh } from './road-decor-refresh.service.js';
import { toast } from '../shared/toast.service.js';

const writing = {},
  pendingW = {};

export function markMapModified() {
  if (!appState.currentMap) return;
  const m = appState.currentMap;
  m.updated = Date.now();
  m.sample = false;
  scheduleRoadDecorRefresh();
  clearTimeout(appState.saveTimer);
  appState.saveTimer = setTimeout(() => {
    saveLocal();
    saveRemote(m);
  }, 900);
}

export function saveLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.savedMaps.map(toPlain)));
    localStorage.setItem(STORAGE_KEY + '.last', appState.currentMap ? appState.currentMap.id : '');
  } catch (_) {}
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

export function updateSyncNote() {
  $('#syncNote').textContent = appState.remoteDb
    ? "Vos cartes sont enregistrées sur votre compte et vous suivent d'un appareil à l'autre."
    : 'Vos cartes sont enregistrées dans ce navigateur. Exportez-les en .json pour les garder en lieu sûr.';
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
    if (remote.length) appState.savedMaps = appState.savedMaps.filter((m) => !(m.sample && !remote.some((r) => r.id === m.id)));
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
