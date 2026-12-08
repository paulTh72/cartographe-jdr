/**
 * storage.service
 * Sauvegarde locale et sur le compte.
 */
import { renderList } from '../components/dialogs/maps-dialog/maps-dialog.component.js';
import { KEY } from '../core/constants.js';
import { st } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain, toPlain } from '../models/map.model.js';
import { openMap } from './maps.service.js';
import { toast } from '../shared/toast.service.js';

export const writing = {},
  pendingW = {};

export function touch() {
  if (!st.M) return;
  const m = st.M;
  m.updated = Date.now();
  m.sample = false;
  clearTimeout(st.saveT);
  st.saveT = setTimeout(() => {
    saveLocal();
    saveRemote(m);
  }, 900);
}

export function saveLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify(st.maps.map(toPlain)));
    localStorage.setItem(KEY + '.last', st.M ? st.M.id : '');
  } catch (_) {}
}

export async function saveRemote(m) {
  if (!st.db || !st.dbUid || !m) return;
  if (writing[m.id]) {
    pendingW[m.id] = true;
    return;
  }
  writing[m.id] = true;
  try {
    await st.db
      .collection('data/users/' + st.dbUid)
      .doc(m.id)
      .set(toPlain(m));
  } catch (err) {
    if (err && err.code === 'quota_exceeded') toast('Espace de stockage plein : supprimez une carte.');
    else if (err && (err.code === 'revoked' || err.code === 'invalid_argument')) {
      st.db = null;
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
  $('#syncNote').textContent = st.db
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
    st.db = d;
    st.dbUid = id;
    const remote = snap.docs.map((s) => (s.exists ? fromPlain(s.data()) : null)).filter(Boolean);
    if (remote.length) st.maps = st.maps.filter((m) => !(m.sample && !remote.some((r) => r.id === m.id)));
    for (const r of remote) {
      const i = st.maps.findIndex((m) => m.id === r.id);
      if (i < 0) st.maps.push(r);
      else if (r.updated > st.maps[i].updated) st.maps[i] = r;
    }
    for (const m of st.maps) {
      const r = remote.find((x) => x.id === m.id);
      if (!r || m.updated > r.updated) saveRemote(m);
    }
    const cur = st.M && st.maps.find((m) => m.id === st.M.id);
    if (cur !== st.M) openMap(cur || st.maps[0]);
    saveLocal();
    syncNote();
    renderList();
  } catch (_) {}
}
