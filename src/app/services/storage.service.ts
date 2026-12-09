/**
 * storage.service
 * Sauvegarde locale et sur le compte.
 */
import { renderList } from '../components/dialogs/maps-dialog/maps-dialog.component.js';
import { STORAGE_KEY } from '../core/constants.js';
import { state } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain, toPlain } from '../models/map.model.js';
import { openMap } from './maps.service.js';
import { toast } from '../shared/toast.service.js';

const writing = {},
  pendingW = {};

export function markModified() {
  if (!state.map) return;
  const m = state.map;
  m.updated = Date.now();
  m.sample = false;
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    saveLocal();
    saveRemote(m);
  }, 900);
}

export function saveLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.maps.map(toPlain)));
    localStorage.setItem(STORAGE_KEY + '.last', state.map ? state.map.id : '');
  } catch (_) {}
}

export async function saveRemote(m) {
  if (!state.remoteDb || !state.remoteUserId || !m) return;
  if (writing[m.id]) {
    pendingW[m.id] = true;
    return;
  }
  writing[m.id] = true;
  try {
    await state.remoteDb
      .collection('data/users/' + state.remoteUserId)
      .doc(m.id)
      .set(toPlain(m));
  } catch (err) {
    if (err && err.code === 'quota_exceeded') toast('Espace de stockage plein : supprimez une carte.');
    else if (err && (err.code === 'revoked' || err.code === 'invalid_argument')) {
      state.remoteDb = null;
      syncNote();
    }
  }
  writing[m.id] = false;
  if (pendingW[m.id]) {
    pendingW[m.id] = false;
    saveRemote(m);
  }
}

export function syncNote() {
  $('#syncNote').textContent = state.remoteDb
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
    state.remoteDb = d;
    state.remoteUserId = id;
    const remote = snap.docs.map((s) => (s.exists ? fromPlain(s.data()) : null)).filter(Boolean);
    if (remote.length) state.maps = state.maps.filter((m) => !(m.sample && !remote.some((r) => r.id === m.id)));
    for (const r of remote) {
      const i = state.maps.findIndex((m) => m.id === r.id);
      if (i < 0) state.maps.push(r);
      else if (r.updated > state.maps[i].updated) state.maps[i] = r;
    }
    for (const m of state.maps) {
      const r = remote.find((x) => x.id === m.id);
      if (!r || m.updated > r.updated) saveRemote(m);
    }
    const cur = state.map && state.maps.find((m) => m.id === state.map.id);
    if (cur !== state.map) openMap(cur || state.maps[0]);
    saveLocal();
    syncNote();
    renderList();
  } catch (_) {}
}
